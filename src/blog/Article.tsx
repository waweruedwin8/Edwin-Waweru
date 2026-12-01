import { useMemo } from "react";
import { renderPostMarkdown } from "./markdown";
import type { BlogPost } from "./types";

type ArticleHeading = Pick<
  BlogPost,
  | "date"
  | "updated"
  | "title"
  | "summary"
  | "tags"
  | "coverImage"
  | "coverAlt"
  | "readingMinutes"
>;

export function PostHeading({
  post,
  heading: Heading = "h1",
  coverSource,
}: {
  post: ArticleHeading;
  heading?: "h1" | "h3";
  coverSource?: string;
}) {
  const src = coverSource ?? post.coverImage;
  return (
    <header>
      <p className="panel-label text-muted-foreground">
        {post.date && (
          <>
            <time dateTime={post.date}>{post.date}</time> ·{" "}
          </>
        )}
        {post.readingMinutes} min read
        {post.updated && post.updated !== post.date && (
          <>
            {" "}
            · Updated <time dateTime={post.updated}>{post.updated}</time>
          </>
        )}
      </p>
      <Heading className="mt-3 font-display text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
        {post.title}
      </Heading>
      {post.summary && (
        <p className="mt-5 text-base leading-relaxed text-secondary-foreground">
          {post.summary}
        </p>
      )}
      {post.tags.length > 0 && (
        <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <li key={tag} className="tech-tag">
              {tag}
            </li>
          ))}
        </ul>
      )}
      {src && (
        <img
          alt={post.coverAlt}
          className="mt-6 h-auto max-w-full rounded-sm border border-border"
          decoding="async"
          src={src}
        />
      )}
    </header>
  );
}

export function PostBody({
  markdown,
  images,
}: {
  markdown: string;
  images?: ReadonlyMap<string, string>;
}) {
  const html = useMemo(
    () => renderPostMarkdown(markdown, images),
    [images, markdown],
  );
  return (
    <div
      className="blog-prose mt-8"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
