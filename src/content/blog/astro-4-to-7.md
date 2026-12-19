---
title: 'Three Major Versions Later: Moving This Site from Astro 4 to Astro 7'
description: 'This site sat on Astro 4 and Tailwind 3 for almost two years. Here is what changed on the way to Astro 7 and Tailwind 4, and the one-line fix that had quietly broken every deploy.'
metaDescription: 'What changed moving this site from Astro 4 and Tailwind 3 to Astro 7 and Tailwind 4, and the one-line Node fix that had quietly broken every deploy.'
author: 'Tim Neubauer'
date: '2026-11-15'
block: 975958
img: '/blog/astro-4-to-7.webp'
imgAlt: 'Title graphic: "Astro 4 → Astro 7: three major versions, one red build."'
tags: ['astro', 'tailwind', 'cloudflare']
draft: false
---

The last time I touched the code of this site was in early 2025. Before that, the last real upgrade had been "migrate to astro v4" in January 2024. In the meantime I built several other projects on newer Astro versions, and my own homepage became the oldest code I still had running.

The trigger for the upgrade was not a new feature. It was a red build: the last deployment on Cloudflare Pages had failed, and nobody had noticed because the previous version was still online.

## The Build That Failed Quietly

The Pages log ended with this:

```text
Detected the following tools from environment: nodejs@18.16.1, pnpm@10.11.1
WARNING: node-v18.16.1-linux-x64 is past its end of life and is now unsupported.
Type Error: URL.canParse is not a function
Failed: build command exited with code: 1
```

The `.nvmrc` in the repository still said `v18.16.1`. Cloudflare's build image honours that file, installs exactly that Node version, and then runs a current Corepack to set up pnpm. That Corepack needs a newer Node and fails before the build starts.

Nothing in my code had changed. The platform had moved on around a pinned version. The fix was one line:

```text
24
```

I also added an `engines` field and a `packageManager` entry to `package.json`, so the Node and pnpm versions are written down in the place tools actually read.

```json
{
	"packageManager": "pnpm@11.27.0",
	"engines": { "node": ">=22.12.0" }
}
```

A pinned runtime that nobody updates does not keep a project stable. It turns into a problem that shows up on some random later day.

## Content Collections Now Use Loaders

The biggest change between Astro 4 and 7 is the content layer. In Astro 4, collections were defined in `src/content/config.ts`, and every Markdown file in the folder automatically belonged to one. Now a collection says where its entries come from through a loader, and the config file moves to `src/content.config.ts`:

```ts
import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blog = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		block: z.number().optional(),
		img: z.string(),
		draft: z.boolean().default(false),
	}),
})

export const collections = { blog }
```

Three things changed in practice.

1. **`slug` became `id`.** Entries from the `glob` loader have an `id` derived from the file name. Every `post.slug` in my templates became `post.id`.
2. **`entry.render()` became `render(entry)`.** Rendering is a function imported from `astro:content` now, not a method on the entry.
3. **Dates are dates.** My posts stored dates as strings like `'05 Jul 2023'` and sorted them with `new Date(...)` in the template. With `z.coerce.date()` the schema does that once, and the rest of the code works with real `Date` objects.

## The Layout Frontmatter Was Never Doing Anything

Every post had a line like `layout: ../../layouts/BlogPostLayout.astro` in its frontmatter. That works for Markdown files in `src/pages/`, but not for collection entries. My `[...slug].astro` page rendered `<Content />` on its own, so the layout key did nothing.

Now the page passes the entry to the layout explicitly, including the neighbouring posts for the "older / newer" links at the bottom:

```astro
---
import { render } from 'astro:content'
import BlogPostLayout from '../../layouts/BlogPostLayout.astro'
import { getPosts } from '../../lib/blog'

export async function getStaticPaths() {
	const posts = await getPosts()
	return posts.map((post, i) => ({
		params: { slug: post.id },
		props: { post, newer: posts[i - 1], older: posts[i + 1] },
	}))
}

const { post, newer, older } = Astro.props
const { Content, headings } = await render(post)
---

<BlogPostLayout post={post} headings={headings} newer={newer} older={older}>
	<Content />
</BlogPostLayout>
```

The old layout also wrote its own `<head>` element outside of `<html>`. Browsers forgive that. Search engines and link previews are less reliable about it. All meta tags now go through one `BaseLayout` with props for title, description, image and article data.

## Tailwind 4: Configuration Moves into CSS

`@astrojs/tailwind` is gone. Tailwind 4 runs as a Vite plugin, and `tailwind.config.cjs` is replaced by a CSS file:

```js
// astro.config.mjs
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
	vite: { plugins: [tailwindcss()] },
})
```

```css
@import 'tailwindcss';

@theme {
	--font-sans: 'Geist Variable', ui-sans-serif, system-ui, sans-serif;
	--font-mono: 'Geist Mono Variable', ui-monospace, monospace;
	--color-ink: #0c0d10;
	--color-line: #23242b;
	--color-accent: #ff7a4d;
}
```

Moving the colours into `@theme` was the most useful part. The old markup was full of arbitrary values like `bg-[#232339]` and `border-[#1E2D3D]`. Every token in `@theme` becomes a utility automatically, so the markup now says `bg-ink`, `border-line` and `text-accent`, and changing a colour means changing one line.

Small reusable patterns, like the mono labels above each section, are defined with the new `@utility` directive. Unlike a class in a components layer, they then work with variants such as `hover:` or `lg:`, just like built-in utilities.

A few defaults changed in v4 and needed a look:

- `rounded-sm` is larger than before; the old size is now called `rounded-xs`.
- Buttons get `cursor: default`, so I added `cursor: pointer` back in the base layer.
- `bg-gradient-to-r` is now `bg-linear-to-r`.
- Utilities sit in a later cascade layer than base and component styles, so a utility now always wins, regardless of selector specificity. That is usually what you want, but it surprised me once: a component class that set `flex-direction` for every second card lost against `md:flex-row` on the same element.

## View Transitions Became the Client Router

`<ViewTransitions />` is now `<ClientRouter />`. The rename takes a minute; the scripts are where the actual work is. With client-side navigation, a script that runs once on load does not run again on the next page. My navbar and the copy-code buttons already listened to `astro:page-load`. The contact form did not: its script sat in a `<head>` inside the component and only worked on the first page you opened.

Every script now uses the same pattern: one setup function, called on `astro:page-load`, that does nothing if the element is already set up.

```ts
function setupContactForm() {
	const form = document.querySelector<HTMLFormElement>('#contact-form')
	if (!form || form.dataset.ready) return
	form.dataset.ready = 'true'
	// ...
}

document.addEventListener('astro:page-load', setupContactForm)
```

The form also checks `response.ok` now. The old version showed "Email sent successfully!" for any response that did not throw, including a 500.

## Smaller Things That Came Along

- **Sitemap and RSS.** `@astrojs/sitemap` and an `rss.xml` endpoint, both a few lines each.
- **Alt texts and headings.** Every image has an alt text, and the section headings form a real outline instead of starting at `h3`.
- **A dead analytics script.** The page was loading a self-hosted Umami script that has returned 404 for a while. It is gone until I set up analytics again.
- **Optimised images.** Project screenshots moved from `public/` to `src/assets/`, so Astro's `<Image>` component generates responsive sizes for them, and the new portrait uses the same component.

## And Then a New Design

The first plan was to keep the old look: navy background, Fira Code everywhere, the hero written as JavaScript variables. After the upgrade, it looked dated next to the new content. So the site got a new design as well: a near-black background, Geist with Geist Mono for labels, one accent colour, and a real photo instead of the cartoon avatar.

Tailwind 4 made that part quick. Most of the redesign happened in the `@theme` block and in a handful of components, not in hundreds of class names.

## Was It Worth It?

Under the hood the site now uses the same stack as my other projects, the build is green again, and a dependency update is back to being a normal afternoon job.

Next time I will not wait three major versions.
