# Edwin Waweru Portfolio

A single-page music console with a playable 3D district, a changing soundtrack, a searchable project catalog, and a technical blog.

This project was built with [Lovable](https://lovable.dev).

## Blog

- Posts live in `src/blog/posts/*.md`.
- Blog index: `/blog`; post page: `/blog/<slug>`.
- New posts on `main` can auto-publish to DEV.to via `.github/workflows/publish-devto.yml`.
- Add GitHub repo secret `DEVTO_API_KEY` (DEV > Settings > Extensions > API Keys).
- After first DEV publish, add `devtoId` to the post frontmatter so updates go to the same DEV article.
- See `src/blog/README.md` for frontmatter, images/diagrams, and sharing workflow.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6276ed49-b9b3-426f-897e-0a7e62d2921d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm ci
npm run dev
```

## Cloudflare Workers

Use Node.js 22.12 or later. `npm run build` generates the Worker, browser assets, and Wrangler configuration through the existing Lovable and Nitro build. Run `npm run preview` after building to serve the production bundle locally.

Cloudflare Workers Builds uses the `main` branch and the `edwin-waweru` Worker. Set the build command to `npm ci`, the deploy command to `npm run deploy`, and the build variable `SKIP_DEPENDENCY_INSTALL` to `true` so npm uses the committed lockfile.

For a local deployment, authenticate with `npx --yes wrangler@4.119.0 login --device`, select the Cloudflare account that manages `edwinwaweru.dev`, and run `npm run deploy`.

The Worker serves `edwinwaweru.dev` and `www.edwinwaweru.dev` through the Cloudflare dashboard’s Domains tab. Those bindings are managed in the dashboard so routine code deployments can use the existing build token without DNS permissions. Name.com is the registrar, and Cloudflare manages DNS.
