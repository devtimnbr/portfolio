import { getCollection, type CollectionEntry } from 'astro:content'

export type Post = CollectionEntry<'blog'>

/** Published posts, newest first. Drafts stay visible in `astro dev`. */
export async function getPosts(): Promise<Post[]> {
	const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft)
	return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function formatDate(date: Date): string {
	return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** Rough reading time at ~220 words per minute, without code blocks. */
export function readingTime(markdown: string): number {
	const prose = markdown.replace(/```[\s\S]*?```/g, '')
	const words = prose.split(/\s+/).filter(Boolean).length
	return Math.max(1, Math.round(words / 220))
}

/** Share image of a post, rendered as PNG by src/pages/og/[slug].png.ts. */
export function ogImagePath(post: Post): string {
	return `/og/${post.id}.png`
}
