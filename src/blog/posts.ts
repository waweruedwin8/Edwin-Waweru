import { splitFrontmatter } from "./frontmatter.mjs";
import { postMetadata, readingMinutes, validDate } from "./metadata";
import type { BlogPost } from "./types";

const rawPosts = import.meta.glob("./posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const allPosts = Object.entries(rawPosts)
  .flatMap(([path, raw]) => {
    const slug = path.split("/").pop()?.replace(/\.md$/, "") ?? "";
    try {
      const { data, content } = splitFrontmatter(raw);
      const meta = postMetadata(data);
      if (meta.draft) return [];

      const post: BlogPost = {
        ...meta,
        slug,
        title: meta.title || slug,
        date: meta.date || validDate(slug.slice(0, 10)),
        body: content.trim(),
        readingMinutes: readingMinutes(content),
      };
      return [{ post, raw }];
    } catch {
      console.error(`Invalid blog frontmatter in ${path}`);
      return [];
    }
  })
  .sort(
    (a, b) =>
      b.post.date.localeCompare(a.post.date) ||
      a.post.slug.localeCompare(b.post.slug),
  );

export function getAllPosts() {
  return allPosts.map(({ post }) => post);
}

export async function getPostBySlug(slug: string) {
  const entry = allPosts.find(({ post }) => post.slug === slug);
  if (!entry) return undefined;

  const bytes = new TextEncoder().encode(entry.raw);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const revision = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return { ...entry.post, revision };
}
