import type { APIRoute, GetStaticPaths } from 'astro'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { getPosts, type Post } from '../../lib/blog'

/**
 * Share images for blog posts: /og/<post-id>.png, 1200 × 630.
 *
 * The covers in public/blog/ are WebP, which LinkedIn and several messengers
 * don't show as a link preview. This renders a PNG from the same cover at
 * build time, so a new post only needs its WebP cover.
 */
export const getStaticPaths = (async () => {
	const posts = await getPosts()
	return posts.map((post) => ({ params: { slug: post.id }, props: { post } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ post: Post }> = async ({ props }) => {
	const cover = await readFile(join(process.cwd(), 'public', props.post.data.img))
	const png = await sharp(cover)
		.resize(1200, 630, { fit: 'cover' })
		.png({ compressionLevel: 9, palette: true, quality: 90 })
		.toBuffer()
	return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
