#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, "src/blog/posts");
const API_KEY = process.env.DEVTO_API_KEY;
const BASE_URL = (process.env.SITE_BASE_URL || "https://edwinwaweru.dev").replace(/\/$/, "");
const DRY_RUN = process.argv.includes("--dry-run");

if (!API_KEY) {
  console.error("Missing DEVTO_API_KEY");
  process.exit(1);
}

async function api(pathname, options = {}) {
  const res = await fetch(`https://dev.to/api${pathname}`, {
    ...options,
    headers: {
      "api-key": API_KEY,
      "content-type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return json;
}

function toDevArticle(file, data, content) {
  const slug = path.basename(file, ".md");
  const canonical = data.canonicalUrl || `${BASE_URL}/blog/${slug}`;
  const tags = (Array.isArray(data.tags) ? data.tags : String(data.tags || "").split(","))
    .map((t) => String(t).trim().toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
    .slice(0, 4);
  return {
    article: {
      title: String(data.title || slug),
      published: !data.draft,
      body_markdown: content.trim(),
      description: String(data.summary || "").slice(0, 140),
      tags,
      canonical_url: canonical,
      main_image: data.coverImage ? String(data.coverImage) : undefined,
    },
  };
}

async function main() {
  const files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith(".md")).sort();
  for (const fileName of files) {
    const file = path.join(POSTS_DIR, fileName);
    const raw = await fs.readFile(file, "utf8");
    const { data, content } = matter(raw);
    if (data.draft) {
      console.log(`skip draft: ${fileName}`);
      continue;
    }
    const payload = toDevArticle(file, data, content);
    if (DRY_RUN) {
      console.log(`dry-run ${fileName}:`, payload.article.title, payload.article.canonical_url);
      continue;
    }
    let result;
    if (data.devtoId) {
      result = await api(`/articles/${data.devtoId}`, { method: "PUT", body: JSON.stringify(payload) });
      console.log(`updated DEV ${data.devtoId}: ${result.url}`);
    } else {
      result = await api(`/articles`, { method: "POST", body: JSON.stringify(payload) });
      console.log(`created DEV ${result.id}: ${result.url}`);
      console.log(`Add devtoId: ${result.id} to ${fileName} to enable updates.`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
