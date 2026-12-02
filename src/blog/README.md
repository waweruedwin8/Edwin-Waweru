# Blog posts

The [published blog](https://edwinwaweru.dev/blog) is the canonical copy. Keep the Markdown source in `src/blog/posts/`.

## Write and publish from the site

1. Sign in at [`/blog/write`](https://edwinwaweru.dev/blog/write) as `owner` using your blog password.
2. Enter the title and date, then write the article body in Markdown. The reader preview uses the same renderer as the public article.
3. Attach PNG, JPEG, GIF, WebP, or AVIF files. The editor inserts Markdown image links and shows the images in the preview. Edit each image's alt text in the source. Each draft can hold up to five images, up to 3 MiB per file and 10 MiB combined.
4. Select **Publish** when the new article is ready. The Worker commits the Markdown and its attachments to `main` together. The post and images appear online after Cloudflare deploys that commit.

The browser keeps the draft and its local attachments on the current device. You can also download the Markdown and image files and commit them manually. The filename `2026-12-01-my-post-title.md` publishes at `/blog/2026-12-01-my-post-title`. Edit existing articles in `src/blog/posts/` and keep their filenames so their URLs remain stable.

## Owner sign-in

In the production Worker `edwin-waweru`, add these encrypted entries under **Settings → Runtime variables and secrets**.

| Secret | Purpose |
| --- | --- |
| `BLOG_OWNER_PASSWORD` | The password for the `owner` account at `/blog/write`. |
| `BLOG_GITHUB_TOKEN` | A fine-grained GitHub token scoped to `waweruedwin8/Edwin-Waweru` with **Contents: Read and write**. |

For local previews, set the owner password in the ignored `.dev.vars` file. The GitHub token is needed for in-browser publishing.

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

- In-browser publishing stores attachments in `public/blog/` and uses stable `/blog/` URLs in the article. Use the image filenames supplied by the editor when committing the exported files manually.
- Existing SVG diagrams can be committed directly to `public/blog/`. Export diagrams as PNG when attaching them in the browser. Use descriptive alt text, for example `![Request path through the API](/blog/diagram.svg)`.
- The DEV workflow resolves relative Markdown image and cover URLs against the canonical article URL.

## DEV.to auto-publish

1. Create an API key under DEV **Settings → Extensions → DEV Community API Keys** and store it as the GitHub repository secret `DEVTO_API_KEY`.
2. Push a post or its assets to `main`, or run **Publish blog posts to DEV** manually in GitHub Actions.
3. The workflow waits until the canonical site serves the current Markdown revision before writing to DEV. It matches the account’s existing article by canonical URL, publishes new posts, and skips copies that are already current.
4. To adopt an owned DEV article that predates syndication, add its numeric `devtoId` to the matching Markdown file. The workflow checks ownership and canonical URL conflicts before updating it.

Run `node scripts/publish-devto.mjs --dry-run` to verify the local Markdown and generated article URLs without credentials. Keep `draft: true` while drafting. To withdraw a previously syndicated article, unpublish it in DEV as well.

## Share to other platforms

Each article links to the X and LinkedIn share tools, the Medium and DEV editors, and a button to copy its canonical URL. Use the canonical URL when sharing on other platforms.
