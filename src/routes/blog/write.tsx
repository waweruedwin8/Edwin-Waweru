import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import matter from "gray-matter";
import { marked } from "marked";

export const Route = createFileRoute("/blog/write")({
  head: () => ({
    meta: [
      { title: "Write Blog Post | Edwin Waweru" },
      {
        name: "description",
        content:
          "Draft a Markdown blog post, preview it as readers will see it, then download and commit it to the repo.",
      },
    ],
  }),
  component: BlogWritePage,
});

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

const starter = (date: string) => `---
title: My New Tech Post
summary: A short summary of what this post covers.
date: ${date}
tags:
  - engineering
coverImage: /blog/my-post-cover.png
coverAlt: Describe the cover image
draft: false
---

Write your post here in **Markdown**.

## Section heading

You can include code:

\`\`\`ts
export function hello(name: string) {
  return \`Hello, \${name}\`;
}
\`\`\`

You can include images/diagrams committed to \`public/blog/\`:

![Architecture diagram](/blog/my-diagram.png)
`;

function BlogWritePage() {
  const [markdown, setMarkdown] = useState(() => starter(today()));
  const [copied, setCopied] = useState("");

  const parsed = useMemo(() => {
    try {
      const { data, content } = matter(markdown);
      const html = marked.parse(content, { async: false }) as string;
      const title = typeof data.title === "string" ? data.title : "Untitled post";
      const slug = slugify(title) || "new-post";
      const date = typeof data.date === "string" ? data.date : today();
      return { data, content, html, title, slug, date, error: "" };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid markdown/frontmatter";
      return {
        data: {} as Record<string, unknown>,
        content: markdown,
        html: "",
        title: "Untitled post",
        slug: "new-post",
        date: today(),
        error: message,
      };
    }
  }, [markdown]);

  const filename = `${parsed.date}-${parsed.slug}.md`;

  async function copyText(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 1500);
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-[100dvh] bg-background px-5 py-10 text-foreground sm:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link to="/blog" className="text-sm font-semibold text-signal hover:underline">
              ← Back to blog
            </Link>
            <p className="panel-label mt-6 text-signal">Blog Editor</p>
            <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">
              Write in Markdown
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Draft here, preview as readers will see it, then download the{" "}
              <code className="bg-signal/10 px-1 py-0.5 text-signal">.md</code> file and commit it to{" "}
              <code className="bg-signal/10 px-1 py-0.5 text-signal">src/blog/posts/</code>. Images/diagrams
              should be committed to <code className="bg-signal/10 px-1 py-0.5 text-signal">public/blog/</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="project-control" onClick={() => void copyText(markdown, "Markdown copied")}>
              Copy Markdown
            </button>
            <button type="button" className="project-control" onClick={download}>
              Download {filename}
            </button>
          </div>
        </div>

        {copied && <p className="mt-4 text-sm font-semibold text-signal">{copied}</p>}
        {parsed.error && (
          <p className="mt-4 border border-hot/50 bg-hot/10 px-3 py-2 text-sm text-hot">
            Frontmatter/Markdown error: {parsed.error}
          </p>
        )}

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section className="console-panel min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="panel-label text-muted-foreground">Markdown source</h2>
              <span className="text-[11px] text-muted-foreground">{filename}</span>
            </div>
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              className="mt-4 min-h-[60dvh] w-full resize-y border border-border bg-background p-4 font-mono text-sm leading-relaxed text-foreground outline-none focus:border-signal"
              spellCheck={false}
              aria-label="Markdown blog post source"
            />
          </section>

          <section className="console-panel min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="panel-label text-muted-foreground">Reader preview</h2>
              <span className="text-[11px] text-muted-foreground">Displays as normal text</span>
            </div>
            <div className="mt-4 border border-border bg-background p-5 sm:p-6">
              <p className="panel-label text-muted-foreground">{String(parsed.data.date ?? parsed.date)}</p>
              <h1 className="mt-3 font-display text-5xl leading-[0.95] text-foreground sm:text-6xl">
                {String(parsed.data.title ?? parsed.title)}
              </h1>
              {typeof parsed.data.summary === "string" && parsed.data.summary && (
                <p className="mt-4 text-base leading-relaxed text-secondary-foreground">{parsed.data.summary}</p>
              )}
              <div className="blog-prose mt-8" dangerouslySetInnerHTML={{ __html: parsed.html }} />
            </div>
          </section>
        </div>

        <section className="console-panel mt-4 p-5">
          <h2 className="panel-label text-muted-foreground">Publish workflow</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-secondary-foreground">
            <li>Write your post in Markdown here. Put images/diagrams in <code className="bg-signal/10 px-1 py-0.5 text-signal">public/blog/</code> and reference them as <code className="bg-signal/10 px-1 py-0.5 text-signal">/blog/filename.png</code>.</li>
            <li>Download the file and commit it to <code className="bg-signal/10 px-1 py-0.5 text-signal">src/blog/posts/{filename}</code>.</li>
            <li>Push to <code className="bg-signal/10 px-1 py-0.5 text-signal">main</code>. The site rebuilds and the post goes live on <code className="bg-signal/10 px-1 py-0.5 text-signal">edwinwaweru.dev/blog</code>.</li>
            <li>If <code className="bg-signal/10 px-1 py-0.5 text-signal">DEVTO_API_KEY</code> is configured in GitHub secrets, the DEV publish workflow can create/update the post on DEV.to. Add <code className="bg-signal/10 px-1 py-0.5 text-signal">devtoId</code> after first publish.</li>
          </ol>
        </section>
      </div>
    </main>
  );
}
