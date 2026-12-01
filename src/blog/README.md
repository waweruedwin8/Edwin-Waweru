# Blog posts

The [published blog](https://edwinwaweru.dev/blog) is the canonical copy. Keep the Markdown source in `src/blog/posts/`.

Draft in `/blog/write` and check the live reader preview. Download the `.md` file, place it in `src/blog/posts/`, and commit it with any image files. The filename `2026-12-01-my-post-title.md` publishes at `/blog/2026-12-01-my-post-title`. Keep the filename when editing an existing article so its URL remains stable.

## Owner sign-in

Open [Owner sign-in](https://edwinwaweru.dev/blog/write) or use `/write`. Enter `owner` as the username. In the Cloudflare Worker, set `BLOG_OWNER_PASSWORD` under **Settings → Variables and Secrets** with type **Secret**. For local previews, set the same variable in the ignored `.dev.vars` file.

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
coverImage: /blog/my-post-cover.png # optional, put the image in public/blog/
coverAlt: Description of cover image # optional
draft: false
devtoId: 123456 # optional, only to link an existing owned DEV article
---
```

## Images and diagrams

- Commit post images in `public/blog/` and reference them as `/blog/<file>.png`.
- Export diagrams from Mermaid, Excalidraw or Figma as PNG or SVG and give each one descriptive alt text in Markdown, for example `![Request path through the API](/blog/diagram.svg)`.
- The DEV workflow resolves relative Markdown image and cover URLs against the canonical article URL.

## DEV.to auto-publish

1. Create an API key under DEV **Settings → Extensions → DEV Community API Keys** and store it as the GitHub repository secret `DEVTO_API_KEY`.
2. Push a post or its assets to `main`, or run **Publish blog posts to DEV** manually in GitHub Actions.
3. The workflow waits until the canonical site serves the current Markdown revision before writing to DEV. It matches the account’s existing article by canonical URL, publishes new posts, and skips copies that are already current.
4. To adopt an owned DEV article that predates syndication, add its numeric `devtoId` to the matching Markdown file. The workflow checks ownership and canonical URL conflicts before updating it.

Run `node scripts/publish-devto.mjs --dry-run` to verify the local Markdown and generated article URLs without credentials. Keep `draft: true` while drafting. To withdraw a previously syndicated article, unpublish it in DEV as well.

## Share to other platforms

Each article links to the X and LinkedIn share tools, the Medium and DEV editors, and a button to copy its canonical URL. Use the canonical URL when sharing on other platforms.
