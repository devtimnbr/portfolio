import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blog = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		// Optional overrides for search results and link previews. The title tag
		// falls back to "<title> | Tim Neubauer", the description to `description`.
		metaTitle: z.string().max(65).optional(),
		metaDescription: z.string().max(160).optional(),
		author: z.string().default('Tim Neubauer'),
		date: z.coerce.date(),
		// Bitcoin block height at publication, shown next to the date.
		block: z.number().optional(),
		img: z.string(),
		imgAlt: z.string().optional(),
		tags: z.array(z.string()).default([]),
		draft: z.boolean().default(false),
	}),
})

export const collections = { blog }
