# Blog posts

Write posts as Markdown files in `src/blog/posts/`.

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

- Put images in `public/blog/` and reference them as `/blog/<file>.png`.
- For diagrams, export Mermaid/Excalidraw/Figma diagrams as PNG/SVG and include them in Markdown: `![Alt text](/blog/diagram.svg)`.
- DEV.to will receive the Markdown body. Use absolute image URLs (`https://edwinwaweru.dev/blog/...`) if you want images to render reliably on DEV.

## DEV.to auto-publish

1. Create a DEV.to API key: DEV Settings > Extensions > DEV Community API Keys.
2. Add it as GitHub repo secret: `DEVTO_API_KEY`.
3. Push a new/updated Markdown post to `main`.
4. The GitHub Action `.github/workflows/publish-devto.yml` publishes/updates on DEV.
5. After first publish, copy the DEV article ID into frontmatter as `devtoId` so future pushes update the same article.

## Share to other platforms

The site is the source of truth. Each post page includes share links/copy-link for X, LinkedIn, and DEV. For Medium/Instagram, post the link or adapt content manually (their automation APIs are limited/restricted for typical personal workflows).
