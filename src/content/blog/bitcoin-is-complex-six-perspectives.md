---
title: 'Six Ways to Look at Bitcoin: Notes on Building Bitcoin Is Complex'
description: 'Bitcoin Is Complex explains Bitcoin through money history, economics, mathematics, computer science, physics and biology. Why I chose that structure, how the site is built with Astro content collections, and what I learned from writing it.'
metaDescription: 'Bitcoin through money history, economics, mathematics, computer science, physics and biology: why Bitcoin Is Complex is built that way, and how.'
author: 'Tim Neubauer'
date: '2024-02-18'
block: 830989
img: '/blog/bitcoin-is-complex-six-perspectives.webp'
imgAlt: 'Title graphic: "Six ways to look at Bitcoin."'
tags: ['bitcoin', 'astro', 'writing']
draft: false
---

Most introductions to Bitcoin start with the technology: blocks, hashes, mining. That is correct, but it skips the question most people actually have: *why* would anyone build money like this?

[Bitcoin Is Complex](https://bitcoin-is-complex.com) is my attempt at a different entry point. I built it in autumn 2023 as part of the CS50 course. The idea came after watching a video by [derHelper](https://www.youtube.com/@derHelper): if Bitcoin touches so many fields, why not explain it through each of them?

## One Topic, Six Disciplines

The site has six chapters. Each one looks at Bitcoin through one discipline and has a subtitle that sums up its angle:

1. **Money History: From Rai Stones to Bitcoin.** Barter, commodity money, the stone money of Yap, gold, paper, and where Bitcoin fits in.
2. **Economics: The Perversity of Fiat Money.** Inflation, debt and the incentives a money supply without limits creates.
3. **Mathematics: The Security Foundation.** Public-key cryptography, digital signatures and proof of work.
4. **Informatics: The Technical Foundation.** Blocks, nodes, consensus and why double spending does not work.
5. **Physics: Bitcoin as a Black Hole.** Energy use, and why the cost of mining is what makes the history hard to change.
6. **Biology: The Decentralized Nature.** Parallels between a network without a centre and ecosystems that have no single point of failure.

The order matters. History and economics come first because they answer the *why*. Without them, the mathematics and the computer science explain a solution to a problem the reader does not know yet. Physics and biology come last because they only make sense once you know what proof of work and a decentralised network are.

Each chapter stands on its own, though. Someone who only cares about the energy debate can start with physics.

## Built with Astro Content Collections

Technically, the site is small: Astro 3 and Tailwind CSS, with every chapter as a Markdown file in a content collection. The schema makes sure that each chapter has everything the layout needs:

```ts
const infoPages = defineCollection({
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			subtitle: z.string(),
			description: z.string(),
			order: z.number().optional(),
			heroImg: image(),
			heroImgSrc: z.string(),
		}),
})
```

Two fields are worth pointing out.

`order` decides the position in the navigation. Without it, chapters would be sorted by file name, and "biology" would come first. Chapters without an `order` go to the end:

```ts
const pages = posts.sort(
	(a, b) => (a.data.order ?? Number.MAX_SAFE_INTEGER) - (b.data.order ?? Number.MAX_SAFE_INTEGER),
)
```

`heroImg` uses the `image()` helper, so Astro checks at build time that the image file exists and optimises it. `heroImgSrc` is a required string with the source of each image. Making it required means I cannot add a chapter image and forget to credit it.

Adding a seventh chapter would be one Markdown file plus a one-line description on the start page. No template changes.

## What Writing It Taught Me

The code was the small part. The texts were the real work.

**Every discipline has its own vocabulary.** "Inflation" means something specific in economics, "work" means something specific in physics. Writing for people who know neither field means either explaining every term or avoiding it. I tried to do the first, and it is harder than it sounds: it is easy to write a sentence that only makes sense if you already know the answer.

**Analogies help, until they don't.** "Bitcoin as a black hole" and "Bitcoin as an ecosystem" are good hooks. But an analogy carries the reader only so far, and at some point the chapter has to say what is actually happening. The physics chapter works best where it leaves the image behind and talks about energy and cost.

**Short beats complete.** Every one of these fields could fill a book. Each chapter has a few sections with one idea each instead. It is still possible to go deeper, and the site says so: it is "a first look down the rabbit hole", not the whole hole.

## Who It Is For

Bitcoin Is Complex is not for people who already run a node. It is for the friend who asks "but what is it actually backed by?", for the colleague who only knows the price chart, and for anyone who suspects there is more to it than either the hype or the criticism suggests.

If that is you, start with [money history](https://bitcoin-is-complex.com/money-history/). If you find a mistake or have a better explanation, the [repository is public](https://github.com/devtimnbr/bitcoin-is-complex) and pull requests are welcome.
