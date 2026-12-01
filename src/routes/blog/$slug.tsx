import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { PostBody, PostHeading } from "@/blog/Article";
import { getPostBySlug } from "@/blog/posts";
import { postUrl } from "@/blog/markdown";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const post = await getPostBySlug(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) return { meta: [{ title: "Post not found | Edwin Waweru" }] };
    const url = postUrl(post.slug);
    return {
      meta: [
        { title: `${post.title} | Edwin Waweru` },
        { name: "description", content: post.summary },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.summary },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "blog-revision", content: post.revision },
        {
          name: "twitter:card",
          content: post.coverImage ? "summary_large_image" : "summary",
        },
        ...(post.coverImage
          ? [
              {
                property: "og:image",
                content: new URL(post.coverImage, url).href,
              },
              { property: "og:image:alt", content: post.coverAlt },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const [copyStatus, setCopyStatus] = useState("");
  const url = postUrl(post.slug);
  const shareText = encodeURIComponent(`${post.title} by Edwin Waweru`);
  const shareUrl = encodeURIComponent(url);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus(url);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-background px-5 py-10 text-foreground sm:px-10">
      <article className="mx-auto max-w-3xl">
        <Link
          to="/blog"
          className="text-sm font-semibold text-signal hover:underline"
        >
          ← Back to blog
        </Link>
        <div className="mt-8">
          <PostHeading post={post} />
        </div>
        <PostBody markdown={post.body} />

        <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.14em]">
          <a
            className="project-control"
            href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
            target="_blank"
            rel="noreferrer"
          >
            Share on X
          </a>
          <a
            className="project-control"
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
            target="_blank"
            rel="noreferrer"
          >
            Share on LinkedIn
          </a>
          <a
            className="project-control"
            href={`https://medium.com/new-story`}
            target="_blank"
            rel="noreferrer"
          >
            Draft on Medium
          </a>
          <a
            className="project-control"
            href={`https://dev.to/new`}
            target="_blank"
            rel="noreferrer"
          >
            DEV editor
          </a>
          <button
            className="project-control"
            type="button"
            onClick={() => void copyLink()}
          >
            Copy link
          </button>
        </div>
        <p
          role="status"
          className="mt-3 break-all text-sm text-muted-foreground"
        >
          {copyStatus}
        </p>
      </article>
    </main>
  );
}
