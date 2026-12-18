# timneubauer.dev

Personal site of Tim Neubauer: about, projects, blog and contact form.

Static [Astro 7](https://astro.build) site with Tailwind CSS 4 (Geist, Geist Mono, Instrument Serif), deployed on Cloudflare Pages.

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
- `src/lib/origin.ts`: production vs. preview origin. Preview builds (Workers Builds or Pages, branch other than `main`) point share URLs at their own branch alias (workers.dev or pages.dev) and set `noindex`.
- `src/layouts/`: `BaseLayout` (meta tags, nav, footer) and `BlogPostLayout`.
- `src/styles.css`: Tailwind 4 theme (colours, fonts), custom utilities (`container-x`, `label`, `display`, `serif-accent`) and article prose styles.
- `src/pages/rss.xml.ts`: RSS feed. The sitemap comes from `@astrojs/sitemap`.

## Contact form

The form posts `FormData` to the URL in `PUBLIC_MAILER_API` (a separate Cloudflare Worker, see [cloudflare-formdata-mailer](https://github.com/devtimnbr/cloudflare-formdata-mailer)). Set it in `.env` locally and as an environment variable in the Pages project.

## Deployment

The Cloudflare Pages project `portfolio` builds every push: `main` goes to production (timneubauer.dev), every other branch gets a preview URL `<branch>.portfolio-29i.pages.dev`.
