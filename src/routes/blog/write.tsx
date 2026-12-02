import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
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

const editorViews = ["Source", "Preview", "Both"] as const;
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
  const [view, setView] = useState<(typeof editorViews)[number]>("Both");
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
    <main className="blog-page" data-owner-studio="">
      <div className="blog-shell blog-studio">
        <Link className="blog-inline-link" to="/blog">
          All articles
        </Link>
        <header className="blog-studio-heading">
          <div>
            <h1>Write in Markdown</h1>
            <p>Preview your article and export the source file for GitHub.</p>
          </div>
          <div className="blog-actions">
            <button
              className="blog-button"
              type="button"
              onClick={() => void copyMarkdown()}
            >
              <Copy aria-hidden="true" /> Copy Markdown
            </button>
            <button
              className="blog-button blog-button-primary"
              disabled={!parsed.exportable}
              type="button"
              onClick={download}
            >
              <Download aria-hidden="true" /> Download Markdown
            </button>
          </div>
        </header>

        <div className="blog-studio-toolbar">
          <div
            className="blog-studio-modes"
            aria-label="Editor view"
            role="group"
          >
            {editorViews.map((mode) => (
              <button
                aria-pressed={mode === view}
                key={mode}
                type="button"
                onClick={() => setView(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
          <p role="status">
            {status ||
              (storageAvailable
                ? "Draft saves in this browser."
                : "Browser storage is unavailable. Download or copy your draft to keep it.")}
          </p>
        </div>
        {parsed.error && (
          <p className="blog-studio-warning">
            YAML frontmatter could not be read. {parsed.error}
          </p>
        )}
        {!parsed.error && !parsed.exportable && (
          <p className="blog-studio-warning">
            Add a title and a valid YYYY-MM-DD date to download.
          </p>
        )}

        <div className="blog-studio-workspace" data-view={view.toLowerCase()}>
          <section
            aria-labelledby="markdown-source"
            className="blog-studio-pane"
            hidden={view === "Preview"}
          >
            <header className="blog-studio-pane-heading">
              <h2 id="markdown-source">Markdown source</h2>
              <code>{parsed.filename}</code>
            </header>
            <textarea
              aria-labelledby="markdown-source"
              onChange={(event) => updateDraft(event.target.value)}
              spellCheck={false}
              value={source}
            />
            <div className="blog-studio-images">
              <label htmlFor="article-image-input">
                Preview images from your device
              </label>
              <input
                accept={IMAGE_TYPES}
                id="article-image-input"
                multiple
                onChange={(event) => addImages(event.target.files)}
                type="file"
                aria-describedby="article-image-instructions"
              />
              <p id="article-image-instructions">
                The preview uses local files. Commit the images to{" "}
                <code>public/blog/</code> with your article.
              </p>
              {images.size > 0 && (
                <ul
                  className="blog-studio-image-paths"
                  aria-label="Markdown for local images"
                >
                  {[...images.keys()].map((path) => (
                    <li key={path}>
                      <code>{`![Image description](${path})`}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section
            aria-labelledby="reader-preview"
            className="blog-studio-pane"
            hidden={view === "Source"}
          >
            <header className="blog-studio-pane-heading">
              <h2 id="reader-preview">Reader preview</h2>
              {parsed.post && (
                <span>
                  {parsed.post.draft ? "Draft" : "Public when committed"}
                </span>
              )}
            </header>
            {parsed.post ? (
              <article className="blog-studio-preview">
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
              <p className="blog-studio-preview">
                Fix the frontmatter to restore the preview.
              </p>
            )}
          </section>
        </div>

        <details className="blog-publish-guide">
          <summary>Publishing steps</summary>
          <ol>
            <li>
              Set <code>draft: false</code> when the post is ready.
            </li>
            <li>
              Commit <code>src/blog/posts/{parsed.filename}</code> and any
              images in <code>public/blog/</code> to GitHub.
            </li>
            <li>
              Open the article on <Link to="/blog">the blog</Link> after
              deployment.
            </li>
          </ol>
        </details>
      </div>
    </main>
  );
}
