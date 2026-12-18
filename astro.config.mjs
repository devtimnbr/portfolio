// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import icon from 'astro-icon'
import sitemap from '@astrojs/sitemap'

// https://astro.build/config
export default defineConfig({
	site: 'https://timneubauer.dev',
	trailingSlash: 'ignore',
	devToolbar: { enabled: false },
	integrations: [icon(), sitemap()],
	markdown: {
		shikiConfig: { theme: 'vesper' },
	},
	vite: {
		plugins: [tailwindcss()],
	},
})
