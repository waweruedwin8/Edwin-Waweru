import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { BlogPostDate } from "@/blog/Article";
import { getSocialImageMeta } from "@/blog/metadata";
import { getAllPosts } from "@/blog/posts";
import type { BlogPost } from "@/blog/types";

const blogUrl = "https://edwinwaweru.dev/blog";
const blogDescription =
  "Notes on backend systems, cloud infrastructure, applied AI, and building software people use.";

type ArchiveSearch = { q?: string; tag?: string };

function archiveSearch(input: Record<string, unknown>): ArchiveSearch {
  const q =
    typeof input["q"] === "string" ? input["q"].trim().slice(0, 160) : "";
  const tag = typeof input["tag"] === "string" ? input["tag"].trim() : "";
  return { ...(q && { q }), ...(tag && { tag }) };
}

export const Route = createFileRoute("/blog/")({
  validateSearch: archiveSearch,
  head: () => ({
    meta: [
      { title: "Technical Notes | Edwin Waweru" },
      { name: "description", content: blogDescription },
      { property: "og:title", content: "Technical Notes | Edwin Waweru" },
      { property: "og:description", content: blogDescription },
      { property: "og:url", content: blogUrl },
      ...getSocialImageMeta(),
    ],
    links: [{ rel: "canonical", href: blogUrl }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const posts = getAllPosts();
  const { q = "", tag = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const topics = [...new Set(posts.flatMap((post) => post.tags))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const articles = posts.filter((post) => {
    if (tag && !post.tags.includes(tag)) return false;
    if (!terms.length) return true;
    const searchable = [post.title, post.summary, ...post.tags, post.body]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  const filtering = Boolean(q || tag);
  const topicSearch = q ? { q } : {};

  return (
    <main className="blog-page">
      <div className="blog-shell">
        <header className="blog-archive-heading">
          <h1>Technical Notes</h1>
          <p>{blogDescription}</p>
        </header>

        <div className="blog-archive">
          <aside className="blog-archive-filters" aria-label="Article filters">
            <form
              action="/blog"
              method="get"
              onSubmit={(event) => {
                event.preventDefault();
                const values = new FormData(event.currentTarget);
                void navigate({
                  search: archiveSearch({ q: values.get("q"), tag }),
                  resetScroll: false,
                });
              }}
              role="search"
            >
              <label htmlFor="article-search">Search articles</label>
              <div className="blog-search-field">
                <input
                  defaultValue={q}
                  id="article-search"
                  key={q}
                  maxLength={160}
                  name="q"
                  placeholder="Title, topic, or keyword"
                  type="search"
                />
                {tag && <input name="tag" type="hidden" value={tag} />}
                <button
                  aria-label="Search articles"
                  className="blog-button"
                  type="submit"
                >
                  <Search aria-hidden="true" />
                </button>
              </div>
            </form>

            {topics.length > 0 && (
              <nav aria-labelledby="blog-archive-topics">
                <h2 id="blog-archive-topics">Topics</h2>
                <ul className="blog-topic-filters">
                  <li>
                    <Link
                      aria-current={tag ? undefined : "true"}
                      search={topicSearch}
                      to="/blog"
                      resetScroll={false}
                    >
                      All topics
                    </Link>
                  </li>
                  {topics.map((topic) => (
                    <li key={topic}>
                      <Link
                        aria-current={tag === topic ? "true" : undefined}
                        search={{ ...topicSearch, tag: topic }}
                        to="/blog"
                        resetScroll={false}
                      >
                        {topic}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>

          <section
            className="blog-archive-articles"
            aria-labelledby="blog-archive-title"
          >
            <div className="blog-archive-results">
              <div>
                <h2 id="blog-archive-title">
                  {filtering ? "Search results" : "Articles"}
                </h2>
                <p role="status">
                  {articles.length}{" "}
                  {articles.length === 1 ? "article" : "articles"}
                  {tag ? ` in ${tag}` : ""}
                  {q ? ` matching “${q}”` : ""}
                </p>
              </div>
              {filtering && (
                <Link
                  className="blog-inline-link"
                  search={{}}
                  to="/blog"
                  resetScroll={false}
                >
                  Clear filters
                </Link>
              )}
            </div>

            {articles.length ? (
              <div className="blog-article-list">
                {articles.map((post, position) => (
                  <ArticleCard
                    featured={!filtering && position === 0}
                    key={post.slug}
                    post={post}
                  />
                ))}
              </div>
            ) : (
              <p className="blog-archive-empty">
                {filtering
                  ? "Try a different keyword or choose another topic."
                  : "No articles have been published yet."}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function ArticleCard({
  featured,
  post,
}: {
  featured: boolean;
  post: BlogPost;
}) {
  const id = `article-${post.slug}`;

  return (
    <article
      className={
        featured ? "blog-article-card is-featured" : "blog-article-card"
      }
    >
      <Link aria-labelledby={id} params={{ slug: post.slug }} to="/blog/$slug">
        <div className="blog-article-card-content">
          <p className="blog-post-meta">
            {post.date && (
              <>
                <BlogPostDate date={post.date} />
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{post.readingMinutes} min read</span>
          </p>
          <h3 id={id}>{post.title}</h3>
          {post.summary && <p className="blog-post-summary">{post.summary}</p>}
          {post.tags.length > 0 && (
            <ul aria-label="Topics" className="blog-topics">
              {post.tags.map((topic) => (
                <li key={topic}>
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {post.coverImage && (
          <img
            alt={post.coverAlt}
            decoding="async"
            loading="lazy"
            src={post.coverImage}
          />
        )}
      </Link>
    </article>
  );
}
