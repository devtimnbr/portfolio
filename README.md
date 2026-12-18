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
- `src/layouts/`: `BaseLayout` (meta tags, nav, footer) and `BlogPostLayout`.
- `src/styles.css`: Tailwind 4 theme (colours, fonts), custom utilities (`container-x`, `label`, `display`, `serif-accent`) and article prose styles.
- `src/pages/rss.xml.ts`: RSS feed. The sitemap comes from `@astrojs/sitemap`.

## Contact form

The form posts `FormData` to the URL in `PUBLIC_MAILER_API` (a separate Cloudflare Worker, see [cloudflare-formdata-mailer](https://github.com/devtimnbr/cloudflare-formdata-mailer)). Set it in `.env` locally and as an environment variable in the Pages project.

## Deployment

The Cloudflare Pages project `portfolio` builds every push: `main` goes to production (timneubauer.dev), every other branch gets a preview URL `<branch>.portfolio-29i.pages.dev`.
