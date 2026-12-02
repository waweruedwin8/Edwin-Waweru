import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Copy, Download, ImagePlus } from "lucide-react";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";
import { PostBody, PostHeading } from "@/blog/Article";
import {
  attachmentPath,
  IMAGE_ACCEPT,
  loadDraftImages,
  prepareDraftImages,
  saveDraftImages,
  type DraftImage,
} from "@/blog/editor-images";
import { splitFrontmatter } from "@/blog/frontmatter.mjs";
import { postMetadata, readingMinutes, validDate } from "@/blog/metadata";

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
        content: "Draft and preview a Markdown blog post, then publish it.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BlogWritePage,
});

const editorViews = ["Source", "Preview", "Both"] as const;
const LEGACY_DRAFT_KEY = "edwin-waweru-blog-draft-v1";
const DRAFT_KEY = "edwin-waweru-blog-draft-v2";
const MAX_MARKDOWN_BYTES = 256 * 1024;

type DraftFields = {
  title: string;
  summary: string;
  date: string;
  tags: string;
  coverImage: string;
  coverAlt: string;
  draft: boolean;
};

type Draft = {
  body: string;
  fields: DraftFields;
  namespace: string;
  extra: Record<string, unknown>;
};

function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date());
}

function postId(fields: DraftFields) {
  const slug = fields.title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 72)
    .replace(/^-|-$/g, "");

  return `${validDate(fields.date) || today()}-${slug || "new-post"}`;
}

function blankDraft(): Draft {
  const fields = {
    title: "",
    summary: "",
    date: today(),
    tags: "",
    coverImage: "",
    coverAlt: "",
    draft: true,
  };
  return { body: "", fields, namespace: postId(fields), extra: {} };
}

function parseDocument(source: string): Draft | undefined {
  try {
    const { data, content } = splitFrontmatter(source);
    const extra = { ...data };
    const fields = blankDraft().fields;
    if (!Object.keys(fields).some((key) => Object.hasOwn(data, key))) return;

    const metadata = postMetadata(data);
    fields.title = metadata.title;
    fields.summary = metadata.summary;
    fields.date = typeof data["date"] === "string" ? data["date"] : fields.date;
    fields.tags = metadata.tags.join(", ");
    fields.coverImage = metadata.coverImage;
    fields.coverAlt = metadata.coverAlt;
    fields.draft = data["draft"] !== false;
    for (const key of Object.keys(fields)) delete extra[key];

    return { body: content, fields, namespace: postId(fields), extra };
  } catch {
    return;
  }
}

function storedDraft() {
  const saved = localStorage.getItem(DRAFT_KEY);
  if (saved) {
    try {
      const value = JSON.parse(saved) as Draft | null;
      if (
        typeof value?.body === "string" &&
        value.fields &&
        /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(value.namespace)
      )
        return value;
    } catch {
      // Retry the previous draft format if the newer record was damaged.
    }
  }

  const legacy = localStorage.getItem(LEGACY_DRAFT_KEY);
  if (legacy === null) return blankDraft();
  return parseDocument(legacy) ?? { ...blankDraft(), body: legacy };
}

function serializeMarkdown(draft: Draft, publish = false) {
  const metadata = postMetadata({ ...draft.extra, ...draft.fields });
  const fields = {
    ...draft.extra,
    title: metadata.title,
    summary: metadata.summary,
    date: metadata.date,
    tags: metadata.tags,
    ...(metadata.coverImage && { coverImage: metadata.coverImage }),
    ...(metadata.coverImage &&
      metadata.coverAlt && { coverAlt: metadata.coverAlt }),
    draft: publish ? false : metadata.draft,
  };

  const frontmatter = Object.entries(fields).map(([key, value]) => {
    const field = /^[a-z][a-z\d_-]*$/i.test(key) ? key : JSON.stringify(key);
    return `${field}: ${JSON.stringify(value)}`;
  });

  return ["---", ...frontmatter, "---", "", draft.body.trimEnd(), ""].join(
    "\n",
  );
}

function updateNamespace(draft: Draft, images: readonly DraftImage[]): Draft {
  const namespace = postId(draft.fields);
  if (namespace === draft.namespace) return draft;

  let { body } = draft;
  const fields = { ...draft.fields };
  for (const image of images) {
    const previous = attachmentPath(draft.namespace, image);
    const next = attachmentPath(namespace, image);
    body = body.replaceAll(previous, next);
    if (fields.coverImage === previous) fields.coverImage = next;
  }

  return { ...draft, namespace, body, fields };
}

function imageMarkdown(namespace: string, image: DraftImage) {
  return `![${image.alt}](${attachmentPath(namespace, image)})`;
}

function insertImageMarkdown(body: string, position: number, markup: string) {
  const previous = body.slice(0, position);
  const next = body.slice(position);
  const before =
    previous && !previous.endsWith("\n\n")
      ? previous.endsWith("\n")
        ? "\n"
        : "\n\n"
      : "";
  const after =
    next && !next.startsWith("\n\n")
      ? next.startsWith("\n")
        ? "\n"
        : "\n\n"
      : "";
  const middle = `${before}${markup}${after || (!next ? "\n" : "")}`;
  return {
    body: `${previous}${middle}${next}`,
    caret: position + middle.length,
  };
}

function missingAttachments(draft: Draft, images: readonly DraftImage[]) {
  const reference = new RegExp(
    `/blog/${draft.namespace}-[a-f0-9]{8}-[a-z0-9-]+\\.(?:avif|gif|jpe?g|png|webp)\\b`,
    "g",
  );
  const files = new Set(
    images.map((image) => attachmentPath(draft.namespace, image)),
  );
  const paths =
    `${draft.body}\n${draft.fields.coverImage}`.match(reference) ?? [];
  return paths.some((path) => !files.has(path));
}

function BlogWritePage() {
  const [draft, setDraft] = useState(blankDraft);
  const [view, setView] = useState<(typeof editorViews)[number]>("Both");
  const [attachments, setAttachments] = useState<DraftImage[]>([]);
  const [objectUrls, setObjectUrls] = useState<ReadonlyMap<string, string>>(
    new Map(),
  );
  const [restored, setRestored] = useState(false);
  const [storageIssue, setStorageIssue] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const publishLock = useRef(false);
  const previewBody = useDeferredValue(draft.body);

  const post = useMemo(() => {
    const metadata = postMetadata({ ...draft.extra, ...draft.fields });
    return {
      ...metadata,
      title: metadata.title || "Untitled post",
      readingMinutes: readingMinutes(previewBody),
    };
  }, [draft.extra, draft.fields, previewBody]);
  const images = useMemo(() => {
    const current = new Map<string, string>();
    for (const image of attachments) {
      const url = objectUrls.get(image.suffix);
      if (url) current.set(attachmentPath(draft.namespace, image), url);
    }
    return current;
  }, [attachments, draft.namespace, objectUrls]);

  const filename = `${draft.namespace}.md`;
  const articlePath = `/blog/${draft.namespace}`;
  const title = draft.fields.title.trim();
  const invalidTitle =
    title.length > 160 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(title);
  const canExport = restored && Boolean(title && validDate(draft.fields.date));
  const hasMissingImages = restored && missingAttachments(draft, attachments);
  const canPublish =
    canExport &&
    Boolean(draft.body.trim()) &&
    !hasMissingImages &&
    !invalidTitle &&
    !publishing &&
    publishedUrl !== articlePath;

  useEffect(() => {
    let active = true;
    let initial = blankDraft();
    try {
      initial = storedDraft();
    } catch {
      setStorageIssue("Browser draft storage is unavailable.");
    }

    setDraft(initial);
    void loadDraftImages()
      .then((files) => {
        if (!active) return;
        setAttachments(files);
        setDraft((current) => updateNamespace(current, files));
      })
      .catch(() => {
        if (active)
          setStorageIssue(
            "This browser cannot restore saved image attachments.",
          );
      })
      .finally(() => {
        if (active) setRestored(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      setStorageIssue("Browser draft storage is unavailable.");
    }
  }, [draft, restored]);

  useEffect(() => {
    const urls = new Map(
      attachments.map((image) => [
        image.suffix,
        URL.createObjectURL(image.file),
      ]),
    );
    setObjectUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [attachments]);

  function changeField<Key extends keyof DraftFields>(
    key: Key,
    value: DraftFields[Key],
  ) {
    setDraft((current) =>
      updateNamespace(
        {
          ...current,
          fields: { ...current.fields, [key]: value },
        },
        attachments,
      ),
    );
  }

  function replaceAttachments(next: DraftImage[]) {
    setAttachments(next);
    void saveDraftImages(next).catch(() => {
      setStorageIssue(
        "Image attachments will be lost when you leave this page.",
      );
    });
  }

  function attachImages(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    try {
      const added = prepareDraftImages(Array.from(files), attachments);
      const position = textarea.current?.selectionEnd ?? draft.body.length;
      const markup = added
        .map((image) => imageMarkdown(draft.namespace, image))
        .join("\n\n");
      const inserted = insertImageMarkdown(draft.body, position, markup);
      replaceAttachments([...attachments, ...added]);
      setDraft({ ...draft, body: inserted.body });
      setStatus(
        added.length === 1
          ? "Image added to the article."
          : "Images added to the article.",
      );
      window.requestAnimationFrame(() => {
        textarea.current?.focus();
        textarea.current?.setSelectionRange(inserted.caret, inserted.caret);
      });
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "The images could not be attached.",
      );
    }
  }

  function removeImage(image: DraftImage) {
    const path = attachmentPath(draft.namespace, image);
    replaceAttachments(
      attachments.filter(({ suffix }) => suffix !== image.suffix),
    );
    setDraft((current) => ({
      ...current,
      body: current.body.replaceAll(
        imageMarkdown(current.namespace, image),
        "",
      ),
      fields:
        current.fields.coverImage === path
          ? { ...current.fields, coverImage: "", coverAlt: "" }
          : current.fields,
    }));
    setStatus("Image attachment removed.");
  }

  function setAsCover(image: DraftImage) {
    const coverImage = attachmentPath(draft.namespace, image);
    setDraft((current) => ({
      ...current,
      fields: { ...current.fields, coverImage, coverAlt: image.alt },
    }));
    setStatus("Cover image selected.");
  }

  function pasteDocument(event: ClipboardEvent<HTMLTextAreaElement>) {
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (selectionStart !== 0 || selectionEnd !== draft.body.length) return;
    if (attachments.length) return;
    const imported = parseDocument(event.clipboardData.getData("text/plain"));
    if (!imported) return;
    event.preventDefault();
    setDraft(imported);
    setStatus("Article metadata imported.");
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(serializeMarkdown(draft));
      setStatus("Markdown copied.");
    } catch {
      setError("Copying was unavailable. Download the Markdown file instead.");
    }
  }

  function download() {
    const file = new Blob([serializeMarkdown(draft)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Downloaded ${filename}.`);
  }

  async function publish() {
    if (!canPublish || publishLock.current) return;
    setError("");
    setStatus("");
    setPublishedUrl("");
    const markdown = serializeMarkdown(draft, true);
    if (new TextEncoder().encode(markdown).length > MAX_MARKDOWN_BYTES) {
      setError("The Markdown file must be 256 KiB or smaller to publish.");
      return;
    }

    const payload = new FormData();
    payload.set("filename", filename);
    payload.set("markdown", markdown);
    for (const image of attachments) {
      payload.append(
        "images",
        image.file,
        attachmentPath(draft.namespace, image).slice("/blog/".length),
      );
    }

    publishLock.current = true;
    setPublishing(true);
    try {
      const response = await fetch("/blog/write", {
        body: payload,
        credentials: "same-origin",
        method: "POST",
      });
      const result = (await response.json().catch(() => null)) as {
        error?: string;
        url?: string;
        commitSha?: string;
      } | null;
      if (
        response.status !== 201 ||
        typeof result?.url !== "string" ||
        typeof result.commitSha !== "string"
      ) {
        throw new Error(
          result?.error ||
            (response.status === 401
              ? "Your owner session has expired. Reopen the editor and sign in."
              : "Could not submit the commit. Your draft is still here."),
        );
      }
      setPublishedUrl(articlePath);
      setStatus(
        "Commit submitted to GitHub. The article appears after Cloudflare deploys it.",
      );
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Publishing failed. Your draft is still here.",
      );
    } finally {
      publishLock.current = false;
      setPublishing(false);
    }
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
            <p>Draft an article, preview it, and publish to your blog.</p>
          </div>
          <div className="blog-actions">
            <button
              className="blog-button"
              disabled={!restored}
              type="button"
              onClick={() => void copyMarkdown()}
            >
              <Copy aria-hidden="true" /> Copy Markdown
            </button>
            <button
              className="blog-button"
              disabled={!canExport}
              type="button"
              onClick={download}
            >
              <Download aria-hidden="true" /> Download Markdown
            </button>
            <button
              className="blog-button blog-button-primary"
              disabled={!canPublish}
              type="button"
              onClick={() => void publish()}
            >
              {publishing ? "Submitting commit…" : "Publish to blog"}
            </button>
          </div>
        </header>

        <section aria-labelledby="post-details" className="blog-studio-details">
          <header className="blog-studio-pane-heading">
            <h2 id="post-details">Post details</h2>
            <code>{filename}</code>
          </header>
          <div className="blog-studio-fields">
            <label>
              Title
              <input
                disabled={!restored}
                maxLength={160}
                onChange={(event) => changeField("title", event.target.value)}
                placeholder="What is this article about?"
                value={draft.fields.title}
              />
            </label>
            <label>
              Publish date
              <input
                disabled={!restored}
                onChange={(event) => changeField("date", event.target.value)}
                type="date"
                value={draft.fields.date}
              />
            </label>
            <label>
              Summary
              <input
                disabled={!restored}
                maxLength={300}
                onChange={(event) => changeField("summary", event.target.value)}
                placeholder="One sentence for the archive and social preview"
                value={draft.fields.summary}
              />
            </label>
            <label>
              Topics
              <input
                disabled={!restored}
                onChange={(event) => changeField("tags", event.target.value)}
                placeholder="cloud, react, engineering"
                value={draft.fields.tags}
              />
            </label>
          </div>
          <details className="blog-studio-cover-fields">
            <summary>Cover image and export options</summary>
            <div className="blog-studio-fields">
              <label>
                Cover image URL
                <input
                  disabled={!restored}
                  onChange={(event) =>
                    changeField("coverImage", event.target.value)
                  }
                  placeholder="/blog/cover.png"
                  value={draft.fields.coverImage}
                />
              </label>
              <label>
                Cover image description
                <input
                  disabled={!restored}
                  onChange={(event) =>
                    changeField("coverAlt", event.target.value)
                  }
                  placeholder="Describe the cover for screen readers"
                  value={draft.fields.coverAlt}
                />
              </label>
              <label className="blog-draft-toggle">
                <input
                  checked={draft.fields.draft}
                  disabled={!restored}
                  onChange={(event) =>
                    changeField("draft", event.target.checked)
                  }
                  type="checkbox"
                />
                Mark exported Markdown as a draft
              </label>
            </div>
          </details>
        </section>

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
              storageIssue ||
              (restored ? "Draft saves in this browser." : "Restoring draft…")}
            {publishedUrl && (
              <>
                {" "}
                <a className="blog-inline-link" href={publishedUrl}>
                  Article URL
                </a>
              </>
            )}
          </p>
        </div>
        {(error || hasMissingImages || invalidTitle) && (
          <p className="blog-studio-warning" role="alert">
            {error ||
              (invalidTitle
                ? "Use a single-line title of 160 characters or fewer to publish."
                : "An attached image is missing. Reattach it or remove its reference before publishing.")}
          </p>
        )}

        <div className="blog-studio-workspace" data-view={view.toLowerCase()}>
          <section
            aria-labelledby="markdown-source"
            className="blog-studio-pane"
            hidden={view === "Preview"}
          >
            <header className="blog-studio-pane-heading">
              <h2 id="markdown-source">Markdown body</h2>
              <label className="blog-button blog-file-button">
                <ImagePlus aria-hidden="true" /> Attach images
                <input
                  accept={IMAGE_ACCEPT}
                  aria-label="Attach images"
                  disabled={!restored}
                  multiple
                  onChange={(event) => {
                    attachImages(event.target.files);
                    event.target.value = "";
                  }}
                  type="file"
                />
              </label>
            </header>
            <textarea
              aria-labelledby="markdown-source"
              disabled={!restored}
              onChange={(event) =>
                setDraft({ ...draft, body: event.target.value })
              }
              onPaste={pasteDocument}
              placeholder="Start with a paragraph or a Markdown heading."
              ref={textarea}
              spellCheck={false}
              value={draft.body}
            />
            <div className="blog-studio-images">
              <p>
                Attach up to five PNG, JPEG, WebP, GIF, or AVIF images. Each
                file can be up to 3 MiB.
              </p>
              {storageIssue && status && <p>{storageIssue}</p>}
              {attachments.length > 0 && (
                <ul
                  className="blog-studio-image-paths"
                  aria-label="Image attachments"
                >
                  {attachments.map((image) => (
                    <li key={image.suffix}>
                      <span title={image.file.name}>{image.file.name}</span>
                      <span className="blog-image-actions">
                        <button
                          className="blog-button"
                          disabled={
                            draft.fields.coverImage ===
                            attachmentPath(draft.namespace, image)
                          }
                          onClick={() => setAsCover(image)}
                          type="button"
                        >
                          {draft.fields.coverImage ===
                          attachmentPath(draft.namespace, image)
                            ? "Cover image"
                            : "Use as cover"}
                        </button>
                        <button
                          aria-label={`Remove ${image.file.name}`}
                          className="blog-button"
                          onClick={() => removeImage(image)}
                          type="button"
                        >
                          Remove
                        </button>
                      </span>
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
            </header>
            <article className="blog-studio-preview">
              <PostHeading
                coverSource={images.get(post.coverImage) ?? post.coverImage}
                heading="h3"
                post={post}
              />
              {previewBody.trim() ? (
                <PostBody images={images} markdown={previewBody} />
              ) : (
                <p>Start writing to preview your article.</p>
              )}
            </article>
          </section>
        </div>

        <details className="blog-publish-guide">
          <summary>Publish manually with GitHub</summary>
          <ol>
            <li>
              Uncheck the draft export option when the post is ready, then
              download the Markdown.
            </li>
            <li>
              Commit <code>src/blog/posts/{filename}</code> and the image files
              in <code>public/blog/</code>.
            </li>
            {attachments.map((image) => {
              const path = attachmentPath(draft.namespace, image);
              const url = objectUrls.get(image.suffix);
              return (
                url && (
                  <li key={image.suffix}>
                    <a download={path.slice("/blog/".length)} href={url}>
                      Download {image.file.name}
                    </a>
                    <code className="blog-asset-export-path">public{path}</code>
                  </li>
                )
              );
            })}
          </ol>
        </details>
      </div>
    </main>
  );
}
