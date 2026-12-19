# timneubauer.dev

Personal site of Tim Neubauer: about, projects, blog and contact form.

Static [Astro 7](https://astro.build) site with Tailwind CSS 4 (Geist, Geist Mono, Instrument Serif), served by a Cloudflare Worker with static assets (`wrangler.jsonc`).

## Development

Requires Node 24 (see `.nvmrc`) and pnpm 11 (`packageManager` in `package.json`, Corepack picks it up).

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm check     # type and template diagnostics
pnpm build     # static output in dist/
pnpm preview
```

## Structure

- `src/pages/index.astro`: home page (hello, about, projects, blog teaser, contact).
- `src/data/projects.ts`: project cards, the smaller open-source list and the stack list. Screenshots live in `src/assets/projects/`.
- `src/content/blog/*.md`: blog posts. Schema in `src/content.config.ts`. `draft: true` hides a post in production builds; `block` is the Bitcoin block height at publication.
- Share images: every post gets `/og/<id>.png`, rendered at build time from its WebP cover in `public/blog/` (`src/pages/og/[slug].png.ts`). Home and blog index use `public/og/home.jpg` and `public/og/blog.jpg`. Long post titles or descriptions can be shortened for search and previews with `metaTitle` (max 65) and `metaDescription` (max 160).
- `src/lib/origin.ts`: production vs. preview origin. Preview builds (branch other than `main`) point share URLs at their own branch alias (workers.dev, or pages.dev for the old Pages project) and set `noindex`.
- `src/layouts/`: `BaseLayout` (meta tags, nav, footer) and `BlogPostLayout`.
- `src/styles.css`: Tailwind 4 theme (colours, fonts), custom utilities (`container-x`, `label`, `display`, `serif-accent`) and article prose styles.
- `src/pages/rss.xml.ts`: RSS feed. The sitemap comes from `@astrojs/sitemap`.

## Contact form

The form posts to `/api/contact` on the same Worker (`worker/index.ts`, the only path that runs the Worker before assets). It sends the message with Cloudflare Email Service (`send_email` binding) from `CONTACT_FROM` to `CONTACT_TO`, which must be a verified Email Routing destination address. A rate limit of 5 messages per minute per IP and a honeypot field keep spam out. Without JavaScript the form still works: the Worker answers with a redirect back to `/?contact=sent#contact`.

## Deployment

Workers Builds builds every push to the Worker `portfolio`: `main` runs `wrangler deploy` to production (timneubauer.dev, custom domain on the Worker), every other branch runs `wrangler versions upload` and gets a preview URL `<branch>-portfolio.timnbr99.workers.dev` with `noindex`.

`www.timneubauer.dev` redirects to the apex with a Cloudflare Redirect Rule (301, path and query kept).
