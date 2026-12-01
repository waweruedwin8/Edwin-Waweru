import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPostBySlug, renderPostMarkdown } from "@/blog/posts";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPostBySlug(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) return { meta: [{ title: "Post not found | Edwin Waweru" }] };
    const url = `https://edwinwaweru.dev/blog/${post.slug}`;
    return {
      meta: [
        { title: `${post.title} | Edwin Waweru` },
        { name: "description", content: post.summary },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.summary },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: post.canonicalUrl ?? url }],
    };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const html = renderPostMarkdown(post.body);
  const url = `https://edwinwaweru.dev/blog/${post.slug}`;
  const shareText = encodeURIComponent(`${post.title} by Edwin Waweru`);
  const shareUrl = encodeURIComponent(url);

  return (
    <main className="min-h-[100dvh] bg-background px-5 py-10 text-foreground sm:px-10">
      <article className="mx-auto max-w-3xl">
        <Link to="/blog" className="text-sm font-semibold text-signal hover:underline">
          ← Back to blog
        </Link>
        <p className="panel-label mt-8 text-muted-foreground">
          {post.date} · {post.readingMinutes} min read
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[0.95] sm:text-7xl">
          {post.title}
        </h1>
        <p className="mt-5 text-base leading-relaxed text-secondary-foreground">
          {post.summary}
        </p>
        {post.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span key={tag} className="tech-tag">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.14em]">
          <a className="project-control" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noreferrer">Share on X</a>
          <a className="project-control" href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noreferrer">Share on LinkedIn</a>
          <a className="project-control" href={`https://medium.com/new-story`} target="_blank" rel="noreferrer">Draft on Medium</a>
          <a className="project-control" href={`https://dev.to/new`} target="_blank" rel="noreferrer">DEV editor</a>
          <button className="project-control" type="button" onClick={() => void navigator.clipboard.writeText(url)}>Copy link</button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Source of truth: this page on edwinwaweru.dev. DEV can auto-publish from repo commits; use share/copy for X, LinkedIn, Medium, and IG captions.
        </p>

        <div
          className="blog-prose mt-10"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </article>
    </main>
  );
}
