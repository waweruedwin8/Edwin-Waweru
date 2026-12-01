import { createFileRoute, Link } from "@tanstack/react-router";
import { getAllPosts } from "@/blog/posts";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog | Edwin Waweru" },
      {
        name: "description",
        content:
          "Technical writing by Edwin Waweru on software engineering, backend systems, AI, and product building.",
      },
    ],
    links: [{ rel: "canonical", href: "https://edwinwaweru.dev/blog" }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const posts = getAllPosts();
  return (
    <main className="min-h-[100dvh] bg-background px-5 py-10 text-foreground sm:px-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/"
              className="text-sm font-semibold text-signal hover:underline"
            >
              ← Back to portfolio
            </Link>
            <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">
              Technical Notes
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Writing about backend systems, cloud, AI, operations tooling, and
              building products.
            </p>
          </div>
          <a href="/blog/write" className="project-control">
            Owner sign-in
          </a>
        </div>

        <div className="mt-10 grid gap-4">
          {posts.map((post) => (
            <article key={post.slug} className="console-panel p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {post.date && (
                  <>
                    <time dateTime={post.date}>{post.date}</time> ·{" "}
                  </>
                )}
                {post.readingMinutes} min read
              </p>
              <h2 className="mt-2 font-display text-4xl leading-none text-foreground">
                <Link
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="hover:text-signal"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-secondary-foreground">
                {post.summary}
              </p>
              {post.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span key={tag} className="tech-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
