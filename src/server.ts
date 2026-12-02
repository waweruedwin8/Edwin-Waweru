import "./lib/error-capture";

import { Buffer } from "node:buffer";
import { createHash, timingSafeEqual } from "node:crypto";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (
    request: Request,
    env: unknown,
    ctx: unknown,
  ) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

const editorPath = "/blog/write";
const contentSecurityPolicy = [
  "default-src 'self'",
  // TanStack's streamed hydration and the pre-paint theme bootstrap use inline scripts.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

function isEditorPath(pathname: string): boolean {
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  const segments: string[] = [];
  for (const segment of decodedPath.toLowerCase().split(/[\\/]+/)) {
    if (segment === "..") segments.pop();
    else if (segment && segment !== ".") segments.push(segment);
  }

  const normalizedPath = `/${segments.join("/")}`;
  return normalizedPath === editorPath || normalizedPath === "/write";
}

function hasOwnerCredentials(request: Request, password: string): boolean {
  const credentials = request.headers
    .get("Authorization")
    ?.match(/^Basic +([A-Za-z0-9+/]+={0,2})$/i)?.[1];
  if (!credentials) return false;

  const supplied = createHash("sha256")
    .update(Buffer.from(credentials, "base64"))
    .digest();
  const expected = createHash("sha256")
    .update(`owner:${password}`, "utf8")
    .digest();
  return timingSafeEqual(supplied, expected);
}

function editorAccessResponse(
  request: Request,
  url: URL,
): Response | undefined {
  const password = process.env["BLOG_OWNER_PASSWORD"];
  if (!password) return new Response("Not found.", { status: 404 });
  if (!hasOwnerCredentials(request, password)) {
    return new Response(null, {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Portfolio editor", charset="UTF-8"',
      },
    });
  }
  if (url.pathname !== editorPath) {
    return new Response(null, {
      status: 307,
      headers: { Location: `${editorPath}${url.search}` },
    });
  }
  return undefined;
}

function isPortfolioHost(hostname: string) {
  return hostname === "edwinwaweru.dev" || hostname === "www.edwinwaweru.dev";
}

function isCacheableDocument(request: Request, url: URL, response: Response) {
  return (
    !import.meta.env.DEV &&
    (request.method === "GET" || request.method === "HEAD") &&
    !url.search &&
    (url.pathname === "/" || /^\/blog(?:\/[^/]+)?\/?$/.test(url.pathname)) &&
    response.status === 200 &&
    response.headers.get("Content-Type")?.startsWith("text/html") &&
    !response.headers.has("Cache-Control") &&
    !response.headers.has("Set-Cookie") &&
    !request.headers.has("Authorization") &&
    !request.headers.has("Cookie")
  );
}

function finalizeResponse(
  request: Request,
  url: URL,
  response: Response,
  isEditorRequest: boolean,
): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  if (!import.meta.env.DEV) {
    const framePolicy = isPortfolioHost(url.hostname)
      ? "; frame-ancestors 'none'"
      : "";
    headers.set(
      "Content-Security-Policy",
      `${contentSecurityPolicy}${framePolicy}`,
    );
  }
  if (isPortfolioHost(url.hostname) && url.protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000");
  }

  headers.delete("CDN-Cache-Control");
  headers.delete("Cloudflare-CDN-Cache-Control");
  if (isEditorRequest) {
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (isCacheableDocument(request, url, response)) {
    headers.set("Cache-Control", "public, max-age=0, s-maxage=3600");
    headers.set(
      "Cloudflare-CDN-Cache-Control",
      "public, max-age=3600, stale-while-revalidate=86400",
    );
    headers.append("Vary", "Authorization, Cookie");
  } else {
    headers.set("Cache-Control", "no-store");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  response: Response,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(
    consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`),
  );
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as {
      unhandled?: unknown;
      message?: unknown;
    };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    const isEditorRequest = isEditorPath(url.pathname);
    let response: Response;

    try {
      if (isPortfolioHost(url.hostname) && url.protocol === "http:") {
        const secureUrl = new URL(url.href);
        secureUrl.protocol = "https:";
        response = Response.redirect(secureUrl, 308);
      } else {
        const deniedOrRedirected = isEditorRequest
          ? editorAccessResponse(request, url)
          : undefined;
        if (deniedOrRedirected) {
          response = deniedOrRedirected;
        } else if (isEditorRequest && request.method === "POST") {
          const { publishBlogRequest } = await import("./blog/publish.server");
          response = await publishBlogRequest(request);
        } else {
          const handler = await getServerEntry();
          response = await normalizeCatastrophicSsrResponse(
            await handler.fetch(request, env, ctx),
          );
        }
      }
    } catch (error) {
      console.error(error);
      response = new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    return finalizeResponse(request, url, response, isEditorRequest);
  },
};
