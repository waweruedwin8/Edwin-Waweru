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
const privateEditorHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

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

function withPrivateEditorHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(privateEditorHeaders))
    headers.set(name, value);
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
    const { pathname, search } = new URL(request.url);
    const isEditorRequest = isEditorPath(pathname);
    try {
      if (isEditorRequest) {
        const password = process.env["BLOG_OWNER_PASSWORD"];
        if (!password) {
          return new Response("Editor unavailable.", {
            status: 503,
            headers: privateEditorHeaders,
          });
        }
        if (!hasOwnerCredentials(request, password)) {
          return new Response(null, {
            status: 401,
            headers: {
              ...privateEditorHeaders,
              "WWW-Authenticate":
                'Basic realm="Portfolio editor", charset="UTF-8"',
            },
          });
        }
        if (pathname !== editorPath) {
          return new Response(null, {
            status: 307,
            headers: {
              ...privateEditorHeaders,
              Location: `${editorPath}${search}`,
            },
          });
        }
      }

      const handler = await getServerEntry();
      const response = await normalizeCatastrophicSsrResponse(
        await handler.fetch(request, env, ctx),
      );
      return isEditorRequest ? withPrivateEditorHeaders(response) : response;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: {
          "content-type": "text/html; charset=utf-8",
          ...(isEditorRequest && privateEditorHeaders),
        },
      });
    }
  },
};
