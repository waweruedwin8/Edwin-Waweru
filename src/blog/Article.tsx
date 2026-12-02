import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { renderBlogArticle } from "./markdown";
import type { BlogPost } from "./types";
import "./blog.css";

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

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function BlogPostDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormatter.format(new Date(date))}</time>;
}

export function PostHeading({
  post,
  heading: Heading = "h1",
  coverSource,
  publicArticle = false,
}: {
  post: ArticleHeading;
  heading?: "h1" | "h3";
  coverSource?: string;
  publicArticle?: boolean;
}) {
  const src = coverSource ?? post.coverImage;
  return (
    <header className="blog-post-heading">
      <p className="blog-post-meta">
        {publicArticle && (
          <>
            <Link to="/">Edwin Waweru</Link>
            <span aria-hidden="true">·</span>
          </>
        )}
        {post.date && (
          <>
            <BlogPostDate date={post.date} />
            <span aria-hidden="true">·</span>
          </>
        )}
        <span>{post.readingMinutes} min read</span>
      </p>
      <Heading>{post.title}</Heading>
      {post.summary && <p className="blog-post-summary">{post.summary}</p>}
      {post.updated && post.updated !== post.date && (
        <p className="blog-post-meta">
          <span>
            Updated <BlogPostDate date={post.updated} />
          </span>
        </p>
      )}
      {post.tags.length > 0 && (
        <ul aria-label="Topics" className="blog-topics">
          {post.tags.map((tag) => (
            <li key={tag}>
              {publicArticle ? (
                <Link to="/blog" search={{ tag }}>
                  {tag}
                </Link>
              ) : (
                <span>{tag}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {src && (
        <img
          alt={post.coverAlt}
          className="blog-post-cover"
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
  showContents = false,
}: {
  markdown: string;
  images?: ReadonlyMap<string, string>;
  showContents?: boolean;
}) {
  const { html, sections } = useMemo(
    () => renderBlogArticle(markdown, images),
    [images, markdown],
  );
  const prose = (
    <div className="blog-prose" dangerouslySetInnerHTML={{ __html: html }} />
  );
  if (!showContents || sections.length < 2) return prose;

  return (
    <div className="blog-reading-layout">
      <aside className="blog-reading-contents">
        <nav aria-label="On this page">
          <p>On this page</p>
          <ol>
            {sections.map(({ id, label, depth }) => (
              <li
                className={depth === 3 ? "blog-reading-subheading" : undefined}
                key={id}
              >
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
      {prose}
    </div>
  );
}
