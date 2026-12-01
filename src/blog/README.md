# Blog posts

**Source of truth:** `https://edwinwaweru.dev/blog` (published from this repo).

Write posts as Markdown files in `src/blog/posts/`. You can draft in `/blog/write` (Markdown editor + normal reader preview), then download and commit the `.md` file.

## Frontmatter

```yaml
---
title: My post title
summary: One-sentence summary used on the blog index and social previews.
date: 2026-12-01
updated: 2026-12-02 # optional
tags:
  - backend
  - cloud
coverImage: /blog/my-post-cover.png # optional, put image in public/blog/
coverAlt: Description of cover image # optional
draft: false
devtoId: 123456 # optional, added after first DEV publish to enable updates
canonicalUrl: https://edwinwaweru.dev/blog/my-post-title # optional
---
```

## Images and diagrams

- Put images/diagrams in `public/blog/` (committed to repo) and reference them as `/blog/<file>.png`.
- For diagrams, export Mermaid/Excalidraw/Figma diagrams as PNG/SVG, commit them, and include in Markdown: `![Alt text](/blog/diagram.svg)`.
- DEV.to receives Markdown body. Use absolute image URLs (`https://edwinwaweru.dev/blog/...`) for reliable rendering on DEV and other platforms.

## DEV.to auto-publish

1. Create a DEV.to API key: DEV Settings > Extensions > DEV Community API Keys.
2. Add GitHub repo secret: `DEVTO_API_KEY`.
3. Push a new/updated Markdown post to `main`.
4. `.github/workflows/publish-devto.yml` publishes/updates on DEV.
5. After first publish, add returned article ID as `devtoId` in frontmatter so future pushes update the same DEV article.

## Share to other platforms

The site is the source of truth. Each post includes share/copy-link for X, LinkedIn, Medium draft, and DEV editor. Instagram/other social platforms are best handled by sharing the canonical link or adapting visuals manually; their publishing APIs are limited/restricted for typical personal workflows.
