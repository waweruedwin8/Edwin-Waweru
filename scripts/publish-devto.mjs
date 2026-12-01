#!/usr/bin/env node
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { marked } from "marked";
import { splitFrontmatter } from "../src/blog/frontmatter.mjs";

const POSTS_DIR = new URL("../src/blog/posts/", import.meta.url);
const SITE_ORIGIN = "https://edwinwaweru.dev";
const API_KEY = process.env.DEVTO_API_KEY;
const DRY_RUN = process.argv.includes("--dry-run");
const PAGE_SIZE = 30;

function digest(text) {
  return createHash("sha256").update(text).digest("hex");
}

async function devApi(path, options = {}) {
  const response = await fetch(`https://dev.to/api${path}`, {
    ...options,
    headers: {
      accept: "application/vnd.forem.api-v1+json",
      "api-key": API_KEY,
      "content-type": "application/json",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(
      `DEV.to ${options.method ?? "GET"} ${path} returned ${response.status}: ${await response.text()}`,
    );
  }
  return response.json();
}

function imageUrl(href, canonicalUrl) {
  const url = new URL(href, canonicalUrl);
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error(`Unsupported image URL: ${href}`);
  }
  return url.href;
}

function endOfCode(markdown, raw, cursor) {
  // Marked removes outer quote markers and indentation from nested code tokens.
  const lines = raw
    .trimEnd()
    .split("\n")
    .map((line) => line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(lines.join("\n[ \\t>]*"), "g");
  pattern.lastIndex = cursor;
  return pattern.exec(markdown) ? pattern.lastIndex : cursor;
}

function rewriteImageUrls(markdown, canonicalUrl) {
  const tokens = marked.lexer(markdown);
  const imageDestinations = new Set();
  marked.walkTokens(tokens, (token) => {
    if (token.type === "image") imageDestinations.add(token.href);
  });

  const replacements = [];
  let cursor = 0;
  marked.walkTokens(tokens, (token) => {
    if (
      !["image", "def", "code", "codespan", "html", "escape"].includes(
        token.type,
      )
    )
      return;
    if (token.type === "code" && token.raw.includes("\n")) {
      cursor = endOfCode(markdown, token.raw, cursor);
      return;
    }
    const start = markdown.indexOf(token.raw, cursor);
    if (start < 0) return;
    cursor = start + token.raw.length;
    if (
      !["image", "def"].includes(token.type) ||
      !imageDestinations.has(token.href)
    )
      return;
    if (/^https?:\/\//i.test(token.href)) return;

    const opening = token.type === "image" ? /\]\(\s*<?/ : /\]:\s*<?/;
    const delimiter = opening.exec(token.raw);
    if (!delimiter) return; // Reference images are handled at their definition.
    const urlOffset = delimiter.index + delimiter[0].length;
    const original = token.raw.slice(urlOffset, urlOffset + token.href.length);
    if (original !== token.href) return;
    replacements.push({
      start: start + urlOffset,
      original,
      absolute: imageUrl(original, canonicalUrl),
    });
  });

  return replacements
    .reverse()
    .reduce(
      (body, { start, original, absolute }) =>
        body.slice(0, start) + absolute + body.slice(start + original.length),
      markdown,
    );
}

function preparePost(filename, raw) {
  const slug = filename.slice(0, -3);
  const { data, content } = splitFrontmatter(raw);
  if (data.draft === true) return null;
  const canonicalUrl = `${SITE_ORIGIN}/blog/${encodeURIComponent(slug)}`;
  const rawId = data.devtoId;
  const configuredId =
    typeof rawId === "string" && /^\d+$/.test(rawId)
      ? Number(rawId)
      : (rawId ?? undefined);
  if (
    configuredId !== undefined &&
    (!Number.isSafeInteger(configuredId) || configuredId < 1)
  ) {
    throw new Error(`${filename} has an invalid devtoId.`);
  }

  const sourceTags = Array.isArray(data.tags)
    ? data.tags
    : String(data.tags ?? "").split(",");
  const tags = [
    ...new Set(
      sourceTags.map((tag) =>
        String(tag)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ""),
      ),
    ),
  ];
  const article = {
    title: String(data.title ?? slug).trim(),
    published: true,
    body_markdown: rewriteImageUrls(
      content.trim().replace(/\r\n?/g, "\n"),
      canonicalUrl,
    ),
    description: String(data.summary ?? "")
      .trim()
      .slice(0, 140),
    tags: tags.filter(Boolean).slice(0, 4),
    canonical_url: canonicalUrl,
    main_image: data.coverImage
      ? imageUrl(String(data.coverImage), canonicalUrl)
      : null,
  };
  const fingerprint = digest(JSON.stringify(article));
  article.body_markdown += `\n\n<!-- edwinwaweru.dev syndication: ${fingerprint} -->`;
  return { filename, configuredId, article, revision: digest(raw) };
}

function normalizeUrl(value) {
  return typeof value === "string" ? value.trim().replace(/\/$/, "") : "";
}

async function ownDevArticles() {
  const articles = [];
  const seenIds = new Set();
  for (let page = 1; ; page += 1) {
    const results = await devApi(
      `/articles/me/all?page=${page}&per_page=${PAGE_SIZE}`,
    );
    if (!Array.isArray(results))
      throw new Error("DEV.to did not return a list of owned articles.");
    for (const article of results) {
      if (!Number.isSafeInteger(article.id) || seenIds.has(article.id)) {
        throw new Error(
          "DEV.to pagination returned an invalid or repeated article ID.",
        );
      }
      seenIds.add(article.id);
      articles.push(article);
    }
    if (results.length < PAGE_SIZE) return articles;
  }
}

function findExistingPost(post, articles) {
  const canonical = post.article.canonical_url;
  const sameCanonical = articles.filter(
    (article) => normalizeUrl(article.canonical_url) === canonical,
  );
  if (sameCanonical.length > 1)
    throw new Error(
      `${post.filename}: multiple DEV articles use ${canonical}.`,
    );
  if (post.configuredId === undefined) return sameCanonical[0];

  const linked = articles.find(({ id }) => id === post.configuredId);
  if (!linked)
    throw new Error(
      `${post.filename}: DEV article ${post.configuredId} is not owned by this API key.`,
    );
  const linkedCanonical = normalizeUrl(linked.canonical_url);
  if (
    (sameCanonical[0] && sameCanonical[0].id !== linked.id) ||
    (linkedCanonical &&
      linkedCanonical !== canonical &&
      linkedCanonical !== normalizeUrl(linked.url))
  ) {
    throw new Error(
      `${post.filename}: devtoId ${linked.id} conflicts with an existing canonical URL.`,
    );
  }
  return linked;
}

function isCurrent(existing, article) {
  return (
    existing?.published === true &&
    normalizeUrl(existing.canonical_url) === article.canonical_url &&
    existing.title === article.title &&
    existing.body_markdown?.trim() === article.body_markdown &&
    (!article.description || existing.description === article.description) &&
    Boolean(existing.cover_image) === Boolean(article.main_image) &&
    [...(existing.tag_list ?? [])].sort().join(",") ===
      [...article.tags].sort().join(",")
  );
}

async function canonicalIsLive({ article, revision }) {
  try {
    const response = await fetch(article.canonical_url, {
      headers: { accept: "text/html", "cache-control": "no-cache" },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return false;
    }
    const document = await response.text();
    const head = document.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const metaTags = head.match(/<meta\b[^>]*>/gi) ?? [];
    const linkTags = head.match(/<link\b[^>]*>/gi) ?? [];
    return (
      metaTags.some(
        (tag) =>
          /\bname=["']blog-revision["']/i.test(tag) &&
          tag.includes(`content="${revision}"`),
      ) &&
      linkTags.some(
        (tag) =>
          /\brel=["']canonical["']/i.test(tag) &&
          tag.includes(`href="${article.canonical_url}"`),
      )
    );
  } catch {
    return false;
  }
}

async function waitForCanonicalPosts(changes) {
  let pending = changes;
  for (let attempt = 1; attempt <= 25; attempt += 1) {
    const ready = await Promise.all(pending.map(canonicalIsLive));
    pending = pending.filter((_, index) => !ready[index]);
    if (!pending.length) return;
    if (attempt < 25) await delay(10_000);
  }
  throw new Error(
    `The current Markdown revision is not live for: ${pending.map(({ article }) => article.canonical_url).join(", ")}.`,
  );
}

async function main() {
  const filenames = (await fs.readdir(POSTS_DIR))
    .filter((file) => file.endsWith(".md"))
    .sort();
  const posts = [];
  for (const filename of filenames) {
    const raw = await fs.readFile(
      new URL(encodeURIComponent(filename), POSTS_DIR),
      "utf8",
    );
    const post = preparePost(filename, raw);
    if (post) posts.push(post);
    else console.log(`Skipped draft: ${filename}`);
  }
  if (DRY_RUN || !posts.length) {
    for (const { filename, article } of posts)
      console.log(`Dry run: ${filename} → ${article.canonical_url}`);
    return;
  }
  if (!API_KEY) throw new Error("Missing DEVTO_API_KEY.");

  const articles = await ownDevArticles();
  const existingIds = new Set();
  const changes = [];
  for (const post of posts) {
    const existing = findExistingPost(post, articles);
    if (existing) {
      if (existingIds.has(existing.id))
        throw new Error(
          `DEV article ${existing.id} matches more than one Markdown file.`,
        );
      existingIds.add(existing.id);
    }
    if (isCurrent(existing, post.article))
      console.log(`Already current: ${post.filename}`);
    else changes.push({ ...post, existing });
  }
  if (!changes.length) return;

  await waitForCanonicalPosts(changes);
  for (const { article, existing } of changes) {
    const result = await devApi(
      existing ? `/articles/${existing.id}` : "/articles",
      {
        method: existing ? "PUT" : "POST",
        body: JSON.stringify({ article }),
      },
    );
    console.log(
      `${existing ? "Updated" : "Created"} DEV article ${result.id}: ${result.url}`,
    );
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
