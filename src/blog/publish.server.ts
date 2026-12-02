import { Buffer } from "node:buffer";
import { splitFrontmatter } from "./frontmatter.mjs";
import { postUrl } from "./markdown";
import { validDate } from "./metadata";

const githubRepo = "https://api.github.com/repos/waweruedwin8/Edwin-Waweru";
const branchRef = "/git/ref/heads/main";
const branchUpdate = "/git/refs/heads/main";
const markdownLimit = 256 * 1024;
const imageLimit = 3 * 1024 * 1024;
const imagesLimit = 10 * 1024 * 1024;
const bodyLimit = imagesLimit + markdownLimit + 64 * 1024;

class PublishError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly url?: string,
  ) {
    super(message);
  }
}

async function readForm(request: Request) {
  const type = request.headers.get("Content-Type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(type) || !request.body) {
    throw new PublishError(
      415,
      "Submit a Markdown post as multipart form data.",
    );
  }
  if (Number(request.headers.get("Content-Length")) > bodyLimit) {
    throw new PublishError(413, "The post and images exceed the upload limit.");
  }

  const bytes = new Uint8Array(bodyLimit);
  const reader = request.body.getReader();
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > bytes.length) {
        await reader.cancel();
        throw new PublishError(
          413,
          "The post and images exceed the upload limit.",
        );
      }
      bytes.set(value, length);
      length += value.length;
    }
    return await new Response(bytes.subarray(0, length), {
      headers: { "Content-Type": type },
    }).formData();
  } catch (error) {
    if (error instanceof PublishError) throw error;
    throw new PublishError(400, "The multipart upload could not be read.");
  } finally {
    reader.releaseLock();
  }
}

function requiredField(form: FormData, name: string) {
  const values = form.getAll(name);
  const value = values[0];
  if (values.length !== 1 || typeof value !== "string") {
    throw new PublishError(400, `Provide one ${name} field.`);
  }
  return value;
}

function matchesImageType(bytes: Buffer, extension: string | undefined) {
  switch (extension) {
    case "png":
      return (
        bytes.length >= 33 &&
        bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
        bytes.readUInt32BE(8) === 13 &&
        bytes.toString("latin1", 12, 16) === "IHDR" &&
        bytes.readUInt32BE(16) > 0 &&
        bytes.readUInt32BE(20) > 0
      );
    case "jpg":
    case "jpeg":
      return (
        bytes.length >= 4 && bytes.subarray(0, 3).toString("hex") === "ffd8ff"
      );
    case "gif":
      return (
        bytes.length >= 13 && /^GIF8[79]a$/.test(bytes.toString("latin1", 0, 6))
      );
    case "webp":
      return (
        bytes.length >= 20 &&
        bytes.toString("latin1", 0, 4) === "RIFF" &&
        bytes.readUInt32LE(4) === bytes.length - 8 &&
        /^WEBPVP8[ LX]$/.test(bytes.toString("latin1", 8, 16))
      );
    case "avif": {
      if (bytes.length < 16 || bytes.toString("latin1", 4, 8) !== "ftyp")
        return false;
      const boxLength = bytes.readUInt32BE(0);
      if (boxLength < 16 || boxLength > bytes.length || boxLength % 4)
        return false;
      if (/^avi[fs]$/.test(bytes.toString("latin1", 8, 12))) return true;
      for (let index = 16; index < boxLength; index += 4) {
        if (/^avi[fs]$/.test(bytes.toString("latin1", index, index + 4)))
          return true;
      }
      return false;
    }
    default:
      return false;
  }
}

async function readPost(request: Request) {
  const form = await readForm(request);
  for (const field of form.keys()) {
    if (field !== "filename" && field !== "markdown" && field !== "images") {
      throw new PublishError(
        400,
        "The publishing form contains an unexpected field.",
      );
    }
  }

  const filename = requiredField(form, "filename");
  const submittedMarkdown = requiredField(form, "markdown");
  const date = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(
    filename,
  )?.[1];
  if (!date || filename.length > 124 || !validDate(date)) {
    throw new PublishError(
      400,
      "Use a dated filename such as YYYY-MM-DD-post-slug.md.",
    );
  }
  if (Buffer.byteLength(submittedMarkdown, "utf8") > markdownLimit) {
    throw new PublishError(413, "Markdown must be 256 KiB or smaller.");
  }
  const markdown = submittedMarkdown.replace(/\r\n?/g, "\n");

  let parsed: ReturnType<typeof splitFrontmatter>;
  try {
    parsed = splitFrontmatter(markdown);
  } catch {
    throw new PublishError(
      400,
      "The YAML frontmatter is invalid. Fix it and try again.",
    );
  }
  const title = parsed.data["title"];
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 160 ||
    /[\p{Cc}\p{Zl}\p{Zp}]/u.test(title)
  ) {
    throw new PublishError(
      400,
      "Give the post a single-line title of 160 characters or fewer.",
    );
  }
  if (validDate(parsed.data["date"]) !== date) {
    throw new PublishError(
      400,
      "The post date must match the date in its filename.",
    );
  }
  if (parsed.data["draft"] !== false || !parsed.content.trim()) {
    throw new PublishError(
      400,
      "Add some post content and set draft to false before publishing.",
    );
  }

  const slug = filename.slice(0, -3);
  const images = form.getAll("images");
  if (images.length > 5)
    throw new PublishError(413, "Attach at most five images.");

  let imageBytes = 0;
  const imageFiles = new Map<string, Buffer>();
  for (const image of images) {
    if (
      !(image instanceof File) ||
      image.name.length > 180 ||
      !image.name.startsWith(`${slug}-`) ||
      !/^[a-z0-9][a-z0-9-]*\.(?:png|jpe?g|webp|gif|avif)$/.test(image.name)
    ) {
      throw new PublishError(
        400,
        "Use post-prefixed PNG, JPEG, WebP, GIF, or AVIF file names.",
      );
    }
    imageBytes += image.size;
    if (image.size > imageLimit || imageBytes > imagesLimit) {
      throw new PublishError(
        413,
        "Each image can be at most 3 MiB, with 10 MiB across all images.",
      );
    }
    if (imageFiles.has(image.name))
      throw new PublishError(400, "Each image needs a unique filename.");
    const bytes = Buffer.from(await image.arrayBuffer());
    if (!matchesImageType(bytes, image.name.split(".").at(-1))) {
      throw new PublishError(
        415,
        "An image does not match its declared file extension.",
      );
    }
    imageFiles.set(image.name, bytes);
  }

  return { filename, slug, markdown, imageFiles };
}

function githubClient(token: string) {
  async function send(path: string, method = "GET", body?: object) {
    return fetch(`${githubRepo}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "Edwin-Waweru-Blog",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: "manual",
    });
  }

  return {
    send,
    async json<T>(path: string, method?: string, body?: object): Promise<T> {
      const response = await send(path, method, body);
      if (!response.ok) throw githubError(response);
      return response.json();
    },
  };
}

function githubError(response: Response) {
  if (
    response.status === 429 ||
    response.headers.has("Retry-After") ||
    response.headers.get("X-RateLimit-Remaining") === "0"
  ) {
    return new PublishError(
      429,
      "GitHub has rate-limited publishing. Wait a moment and try again.",
    );
  }
  if ([401, 403, 404, 422].includes(response.status)) {
    return new PublishError(
      502,
      "GitHub rejected publication. Check that the publishing token has Contents write access and that main accepts direct commits.",
    );
  }
  return new PublishError(
    502,
    "GitHub could not confirm publication. Check the post link before trying again.",
  );
}

function checkedSha(value: unknown) {
  if (typeof value !== "string" || !/^[a-f0-9]{40}$/.test(value)) {
    throw new PublishError(
      502,
      "GitHub returned an unexpected publishing response.",
    );
  }
  return value;
}

type TreeEntry = { path: string; mode: "100644"; type: "blob" } & (
  { sha: string } | { content: string }
);

async function publishPost(
  token: string,
  post: Awaited<ReturnType<typeof readPost>>,
) {
  const github = githubClient(token);
  const markdownPath = `src/blog/posts/${post.filename}`;
  const url = postUrl(post.slug);
  const imagePaths = Array.from(
    post.imageFiles,
    ([name, bytes]) => [`public/blog/${name}`, bytes] as const,
  );
  const newEntry = { mode: "100644", type: "blob" } as const;
  let entries: TreeEntry[] | undefined;
  const readHead = async () =>
    checkedSha(
      (await github.json<{ object?: { sha?: string } }>(branchRef)).object?.sha,
    );

  for (let attempt = 0; attempt < 3; attempt++) {
    const head = await readHead();
    const commit = await github.json<{ tree?: { sha?: string } }>(
      `/git/commits/${head}`,
    );
    const baseTree = checkedSha(commit.tree?.sha);
    const tree = await github.json<{
      truncated?: boolean;
      tree?: { path: string; type: string }[];
    }>(`/git/trees/${baseTree}?recursive=1`);
    if (tree.truncated !== false || !Array.isArray(tree.tree)) {
      throw new PublishError(
        502,
        "GitHub could not verify that the publishing paths are unused.",
      );
    }
    const paths = new Map(
      tree.tree.map((entry) => [entry.path.toLowerCase(), entry]),
    );
    if (paths.has(markdownPath)) {
      throw new PublishError(
        409,
        "A published post already uses this slug. Choose a new title or slug.",
        url,
      );
    }
    if (imagePaths.some(([path]) => paths.has(path))) {
      throw new PublishError(
        409,
        "An image already uses this publication filename. Remove it and attach it again.",
      );
    }
    if (
      ["src", "src/blog", "src/blog/posts", "public", "public/blog"].some(
        (path) => {
          const entry = paths.get(path);
          return entry && (entry.path !== path || entry.type !== "tree");
        },
      )
    ) {
      throw new PublishError(
        409,
        "A publishing folder conflicts with an existing GitHub path.",
      );
    }

    entries ??= [
      { ...newEntry, path: markdownPath, content: post.markdown },
      ...(await Promise.all(
        imagePaths.map(async ([path, bytes]) => ({
          ...newEntry,
          path,
          sha: checkedSha(
            (
              await github.json<{ sha?: string }>("/git/blobs", "POST", {
                content: bytes.toString("base64"),
                encoding: "base64",
              })
            ).sha,
          ),
        })),
      )),
    ];
    const newTree = checkedSha(
      (
        await github.json<{ sha?: string }>("/git/trees", "POST", {
          base_tree: baseTree,
          tree: entries,
        })
      ).sha,
    );
    const newCommit = checkedSha(
      (
        await github.json<{ sha?: string }>("/git/commits", "POST", {
          message: `Publish blog post ${post.slug}`,
          tree: newTree,
          parents: [head],
        })
      ).sha,
    );

    const update = await github.send(branchUpdate, "PATCH", {
      sha: newCommit,
      force: false,
    });
    if (update.ok) return { url, commitSha: newCommit };
    if (
      (update.status === 409 || update.status === 422) &&
      (await readHead()) !== head
    )
      continue;
    throw githubError(update);
  }
  throw new PublishError(
    409,
    "The main branch changed during publishing. Try again.",
  );
}

export async function publishBlogRequest(request: Request): Promise<Response> {
  const origin = request.headers.get("Origin");
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (
    origin !== new URL(request.url).origin ||
    (fetchSite !== null && fetchSite !== "same-origin")
  ) {
    return Response.json(
      { error: "Open the owner editor on this site to publish." },
      { status: 403 },
    );
  }

  const token = process.env["BLOG_GITHUB_TOKEN"];
  if (!token)
    return Response.json(
      {
        error:
          "Publishing is not configured. Set BLOG_GITHUB_TOKEN in the Worker secrets.",
      },
      { status: 503 },
    );

  try {
    return Response.json(await publishPost(token, await readPost(request)), {
      status: 201,
    });
  } catch (error) {
    if (error instanceof PublishError) {
      return Response.json(
        { error: error.message, ...(error.url ? { url: error.url } : {}) },
        { status: error.status },
      );
    }
    return Response.json(
      {
        error:
          "Publication could not be confirmed. Check the post link before trying again.",
      },
      { status: 502 },
    );
  }
}
