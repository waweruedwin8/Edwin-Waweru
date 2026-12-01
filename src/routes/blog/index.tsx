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
            <p className="panel-label text-signal">Blog</p>
            <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">
              Technical Notes
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Writing about backend systems, cloud, AI, operations tooling, and lessons
              from building real products. Source of truth: <span className="text-foreground">edwinwaweru.dev/blog</span>.
            </p>
          </div>
          <Link to="/blog/write" className="project-control">
            Write a post
          </Link>
        </div>

        <div className="mt-10 grid gap-4">
          {posts.map((post) => (
            <article key={post.slug} className="console-panel p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {post.date} · {post.readingMinutes} min read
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
