import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Link2 } from "lucide-react";
import { useState } from "react";
import { PostBody, PostHeading } from "@/blog/Article";
import { postUrl } from "@/blog/markdown";
import { getSocialImageMeta } from "@/blog/metadata";
import { getPostBySlug } from "@/blog/posts";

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
        { property: "article:published_time", content: post.date },
        ...(post.updated
          ? [{ property: "article:modified_time", content: post.updated }]
          : []),
        { name: "blog-revision", content: post.revision },
        ...getSocialImageMeta(post.coverImage, post.coverAlt),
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
      setCopyStatus("Link copied.");
    } catch {
      setCopyStatus(url);
    }
  }

  return (
    <main className="blog-page">
      <article className="blog-shell blog-reading">
        <Link className="blog-inline-link" to="/blog">
          All articles
        </Link>
        <PostHeading post={post} publicArticle />
        <PostBody markdown={post.body} showContents />

        <footer className="blog-share">
          <h2>Share this article</h2>
          <div className="blog-actions">
            <button
              className="blog-button"
              type="button"
              onClick={() => void copyLink()}
            >
              <Link2 aria-hidden="true" /> Copy link
            </button>
            <a
              className="blog-button"
              href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
              target="_blank"
              rel="noreferrer"
            >
              Share on X
            </a>
            <a
              className="blog-button"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
              target="_blank"
              rel="noreferrer"
            >
              Share on LinkedIn
            </a>
            <a
              className="blog-inline-link"
              href="https://medium.com/new-story"
              target="_blank"
              rel="noreferrer"
            >
              Draft on Medium
            </a>
            <a
              className="blog-inline-link"
              href="https://dev.to/new"
              target="_blank"
              rel="noreferrer"
            >
              DEV editor
            </a>
          </div>
          <p className="blog-copy-status" role="status">
            {copyStatus}
          </p>
        </footer>
      </article>
    </main>
  );
}
