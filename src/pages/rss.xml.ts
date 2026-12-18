import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { getPosts } from '../lib/blog'
import { site } from '../constants/socials'

export async function GET(context: APIContext) {
	const posts = await getPosts()
	return rss({
		title: `Writing by ${site.name}`,
		description: 'Articles on building websites and web apps with Astro and Cloudflare Workers, real-time multiplayer games, self-hosting with Nix, and Bitcoin.',
		site: context.site!,
		items: posts.map((post) => ({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.date,
			link: `/blog/${post.id}/`,
			categories: post.data.tags,
		})),
		customData: '<language>en</language>',
	})
}
