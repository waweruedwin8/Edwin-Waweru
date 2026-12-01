import { marked, Renderer, type Tokens } from "marked";

const SITE_ORIGIN = "https://edwinwaweru.dev";

export function postUrl(slug: string) {
  return `${SITE_ORIGIN}/blog/${encodeURIComponent(slug)}`;
}

function safeUrl(href: string, allowMail: boolean) {
  const source = href.trim();
  if (
    !source ||
    source.startsWith("//") ||
    Array.from(source).some(
      (character) =>
        character <= " " || character === "\\" || character === "\x7f",
    )
  ) {
    return null;
  }
  try {
    const protocol = new URL(source, SITE_ORIGIN).protocol;
    if (
      protocol === "https:" ||
      protocol === "http:" ||
      (allowMail && protocol === "mailto:")
    ) {
      return source;
    }
  } catch {
    return null;
  }
  return null;
}

export function imageUrl(value: string) {
  if (value.startsWith("#") || value.startsWith("?")) return null;
  return safeUrl(value, false);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

class BlogRenderer extends Renderer {
  constructor(private readonly images: ReadonlyMap<string, string>) {
    super();
  }

  override html({ text }: Tokens.HTML | Tokens.Tag) {
    return escapeHtml(text);
  }

  override link({ href, title, tokens }: Tokens.Link) {
    const content = this.parser.parseInline(tokens);
    const url = safeUrl(href, true);
    if (!url) return content;
    const tooltip = title ? ` title="${escapeHtml(title)}"` : "";
    return `<a href="${escapeHtml(url)}"${tooltip}>${content}</a>`;
  }

  override image({ href, title, tokens }: Tokens.Image) {
    const alt = escapeHtml(
      this.parser.parseInline(tokens, this.parser.textRenderer),
    );
    const url = imageUrl(href);
    if (!url) return alt;
    const tooltip = title ? ` title="${escapeHtml(title)}"` : "";
    const source = this.images.get(url) ?? url;
    return `<img src="${escapeHtml(source)}" alt="${alt}" loading="lazy" decoding="async"${tooltip}>`;
  }
}

const noLocalImages = new Map<string, string>();

export function renderPostMarkdown(
  markdown: string,
  images: ReadonlyMap<string, string> = noLocalImages,
) {
  return marked.parse(markdown, {
    async: false,
    renderer: new BlogRenderer(images),
    gfm: true,
  });
}
