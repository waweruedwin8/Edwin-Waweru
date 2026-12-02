import { imageUrl } from "./markdown";

const defaultSocialImage = "https://edwinwaweru.dev/og.png";
const defaultSocialAlt =
  "Edwin Waweru’s interactive software engineering portfolio";

export function getSocialImageMeta(coverImage?: string, coverAlt?: string) {
  const image = coverImage
    ? new URL(coverImage, "https://edwinwaweru.dev/blog/").href
    : defaultSocialImage;
  const alt = coverImage ? coverAlt || "Article cover" : defaultSocialAlt;

  return [
    { property: "og:image", content: image },
    { property: "og:image:alt", content: alt },
    ...(image === defaultSocialImage
      ? [
          { property: "og:image:type", content: "image/png" },
          { property: "og:image:width", content: "1200" },
          { property: "og:image:height", content: "630" },
        ]
      : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validDate(value: unknown) {
  const date = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const instant = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(instant.valueOf()) &&
    instant.toISOString().slice(0, 10) === date
    ? date
    : "";
}

export function readingMinutes(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function postMetadata(data: Record<string, unknown>) {
  const rawTags = Array.isArray(data["tags"])
    ? data["tags"]
    : text(data["tags"]).split(",");
  const tags = [...new Set(rawTags.map(text).filter(Boolean))];
  return {
    title: text(data["title"]),
    summary: text(data["summary"]),
    date: validDate(data["date"]),
    updated: validDate(data["updated"]),
    tags,
    coverImage: imageUrl(text(data["coverImage"])) ?? "",
    coverAlt: text(data["coverAlt"]),
    draft: data["draft"] === true,
  };
}
