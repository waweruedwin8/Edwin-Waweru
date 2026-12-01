import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { PostBody, PostHeading } from "@/blog/Article";
import { splitFrontmatter } from "@/blog/frontmatter.mjs";
import { postMetadata, readingMinutes } from "@/blog/metadata";

export const Route = createFileRoute("/blog/write")({
  beforeLoad: () => {
    // Enter through the Worker so the browser can authenticate the document.
    if (
      typeof document !== "undefined" &&
      !document.querySelector("[data-owner-studio]")
    ) {
      throw redirect({ href: "/blog/write", reloadDocument: true });
    }
  },
  head: () => ({
    meta: [
      { title: "Write a blog post | Edwin Waweru" },
      {
        name: "description",
        content: "Draft and preview a Markdown blog post, then export it.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BlogWritePage,
});

const DRAFT_KEY = "edwin-waweru-blog-draft-v1";
const IMAGE_TYPES =
  "image/png,image/jpeg,image/gif,image/webp,image/avif,image/svg+xml";

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");
}

function starter() {
  const date = new Date().toISOString().slice(0, 10);
  return [
    "---",
    "title: My New Tech Post",
    "summary: A short summary of what this post covers.",
    `date: ${date}`,
    "tags:",
    "  - engineering",
    "# coverImage: /blog/publishing-workflow.svg",
    "# coverAlt: Diagram showing how a post moves from draft to publication",
    "draft: true",
    "---",
    "",
    "Write your post here in **Markdown**.",
    "",
    "## Example code",
    "",
    "```ts",
    "const message = 'Hello from the blog';",
    "```",
    "",
    "## Example image",
    "",
    "![Diagram showing how a post moves from draft to publication](/blog/publishing-workflow.svg)",
    "",
  ].join("\n");
}

function parseDraft(source: string) {
  try {
    const { data, content } = splitFrontmatter(source);
    const meta = postMetadata(data);
    const slug = slugify(meta.title) || "new-post";

    return {
      post: {
        ...meta,
        title: meta.title || "Untitled post",
        readingMinutes: readingMinutes(content),
      },
      content,
      filename: meta.date ? `${meta.date}-${slug}.md` : "new-post.md",
      exportable: Boolean(meta.title && meta.date),
      error: "",
    };
  } catch (error) {
    return {
      post: null,
      content: "",
      filename: "new-post.md",
      exportable: false,
      error:
        error instanceof Error ? error.message : "Invalid YAML frontmatter.",
    };
  }
}

function fileUrl(name: string) {
  const encoded = encodeURIComponent(name).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `/blog/${encoded}`;
}

function BlogWritePage() {
  const [source, setSource] = useState(starter);
  const [status, setStatus] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const imageObjects = useRef(new Map<string, string>());
  const [images, setImages] = useState<ReadonlyMap<string, string>>(
    imageObjects.current,
  );
  const parsed = useMemo(() => parseDraft(source), [source]);
  const previewBody = useDeferredValue(parsed.content);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved !== null) setSource(saved);
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  useEffect(() => {
    const urls = imageObjects.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function updateDraft(value: string) {
    setSource(value);
    try {
      localStorage.setItem(DRAFT_KEY, value);
    } catch {
      setStorageAvailable(false);
    }
  }

  function addImages(files: FileList | null) {
    if (!files) return;
    for (const file of files) {
      const path = fileUrl(file.name);
      const previous = imageObjects.current.get(path);
      if (previous) URL.revokeObjectURL(previous);
      imageObjects.current.set(path, URL.createObjectURL(file));
    }
    setImages(new Map(imageObjects.current));
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(source);
      setStatus("Markdown copied.");
    } catch {
      setStatus("Select the Markdown source to copy it manually.");
    }
  }

  function download() {
    const file = new Blob([source], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = parsed.filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Downloaded ${parsed.filename}.`);
  }

  return (
    <main
      className="min-h-[100dvh] bg-background px-5 py-10 text-foreground sm:px-10"
      data-owner-studio=""
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/blog"
              className="text-sm font-semibold text-signal hover:underline"
            >
              ← Back to blog
            </Link>
            <h1 className="mt-6 font-display text-6xl leading-none sm:text-7xl">
              Write in Markdown
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Edit the source and see how the post will look to readers.
              Download the Markdown file when you’re ready to commit it.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="project-control"
              onClick={() => void copyMarkdown()}
            >
              Copy Markdown
            </button>
            <button
              type="button"
              className="project-control disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!parsed.exportable}
              onClick={download}
            >
              Download Markdown
            </button>
          </div>
        </div>

        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {status ||
            (storageAvailable
              ? "Draft saves in this browser."
              : "Browser storage is unavailable. Download or copy your draft to keep it.")}
        </p>

        {parsed.error && (
          <p className="mt-4 border border-hot/50 bg-hot/10 px-3 py-2 text-sm text-hot">
            YAML frontmatter could not be read. {parsed.error}
          </p>
        )}
        {!parsed.error && !parsed.exportable && (
          <p className="mt-4 text-sm text-hot">
            Add a title and a valid YYYY-MM-DD date to download.
          </p>
        )}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section
            className="console-panel min-w-0 p-4 sm:p-5"
            aria-labelledby="markdown-source"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="panel-label" id="markdown-source">
                Markdown source
              </h2>
              <span className="break-all text-xs text-muted-foreground">
                {parsed.filename}
              </span>
            </div>
            <textarea
              aria-labelledby="markdown-source"
              className="mt-4 min-h-[60dvh] w-full resize-y border border-border bg-background p-4 font-mono text-sm leading-relaxed text-foreground outline-none focus:border-signal"
              onChange={(event) => updateDraft(event.target.value)}
              spellCheck={false}
              value={source}
            />
            <label className="mt-4 block text-sm font-semibold">
              Preview images from your device
              <input
                accept={IMAGE_TYPES}
                className="mt-2 block max-w-full text-sm text-muted-foreground"
                multiple
                onChange={(event) => addImages(event.target.files)}
                type="file"
              />
            </label>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Images stay on this device. Add the same files to{" "}
              <code>public/blog/</code> for publication.
            </p>
            {images.size > 0 && (
              <ul
                className="mt-2 space-y-1 text-xs text-signal"
                aria-label="Markdown for local images"
              >
                {[...images.keys()].map((path) => (
                  <li className="break-all" key={path}>
                    <code>{`![Image description](${path})`}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            className="console-panel min-w-0 p-4 sm:p-5"
            aria-labelledby="reader-preview"
          >
            <h2 className="panel-label" id="reader-preview">
              Reader preview
            </h2>
            {parsed.post ? (
              <article className="mt-4 border border-border bg-background p-5 sm:p-6">
                <PostHeading
                  coverSource={
                    images.get(parsed.post.coverImage) ?? parsed.post.coverImage
                  }
                  heading="h3"
                  post={parsed.post}
                />
                <PostBody images={images} markdown={previewBody} />
              </article>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Fix the frontmatter to restore the preview.
              </p>
            )}
          </section>
        </div>

        <section className="console-panel mt-4 p-5">
          <h2 className="panel-label">Publish a post</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-secondary-foreground">
            <li>
              Set <code>draft: false</code> when the post is ready.
            </li>
            <li>
              Commit{" "}
              <code className="break-all">
                src/blog/posts/{parsed.filename}
              </code>{" "}
              and any images in <code>public/blog/</code> to GitHub.
            </li>
            <li>
              Open the finished post on{" "}
              <Link className="text-signal underline" to="/blog">
                the blog
              </Link>{" "}
              after deployment.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
