// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import icon from 'astro-icon'
import sitemap from '@astrojs/sitemap'
import svelte from '@astrojs/svelte'
import c15t, { hosted } from 'c15t/astro'

// Self-hosted c15t backend, shared with ahoiweb.de. Static output: the browser resolves consent from its /init.
const consentBackendURL = process.env.PUBLIC_C15T_BACKEND_URL || 'https://consent.ahoiweb.de'

// c15t ships its Astro components as TypeScript. Bundle them, otherwise Node tries to load .ts from node_modules while prerendering.
const C15T_PACKAGES = ['c15t', /^@c15t\//]

// https://astro.build/config
export default defineConfig({
	site: 'https://timneubauer.dev',
	trailingSlash: 'ignore',
	// German visitors often type the German names.
	redirects: { '/impressum': '/imprint/', '/datenschutz': '/privacy/' },
	devToolbar: { enabled: false },
	integrations: [
		icon(),
		// Imprint and privacy policy are noindex, so they stay out of the sitemap too.
		sitemap({ filter: (page) => !/\/(imprint|privacy)\/$/.test(page) }),
		// Svelte only renders c15t's preference dialog, loaded when a visitor opens it.
		svelte(),
		c15t({
			mode: hosted({ backendURL: consentBackendURL }),
			colorScheme: 'dark',
			consentCategories: ['necessary', 'measurement'],
			vendors: [
				{
					id: 'rybbit-analytics',
					name: 'Rybbit (self-hosted)',
					category: 'measurement',
					description: 'Privacy-friendly visitor statistics with Rybbit, self-hosted at analytics.ahoiweb.de.',
					homepageUrl: 'https://timneubauer.dev',
					privacyPolicyUrl: '/privacy/',
				},
			],
			presentation: { prompt: { variant: 'bar', position: 'bottom' } },
			i18n: {
				locale: 'en',
				messages: {
					en: {
						cookieBanner: {
							title: 'Privacy',
							description: 'May I count your visit? Privacy-friendly statistics on my own server, no ads, no tracking across sites. You can change this any time.',
						},
						common: {
							acceptAll: 'Allow statistics',
							rejectAll: 'Only necessary',
							customize: 'Settings',
							save: 'Save choice',
						},
						consentTypes: {
							necessary: {
								title: 'Necessary',
								description: 'Needed to run the site and remember your choice. Always on.',
							},
							measurement: {
								title: 'Statistics',
								description: 'Page views with self-hosted Rybbit, so I can see which posts people read. No ads, no profiles.',
							},
						},
					},
				},
			},
			theme: {
				colors: {
					primary: '#ff7a4d',
					primaryHover: '#ffb08f',
					textOnPrimary: '#0c0d10',
					surface: '#121318',
					surfaceHover: '#191a20',
					text: '#ececf1',
					textMuted: '#80838f',
					border: '#23242b',
					borderHover: '#34353e',
					overlay: 'rgba(12, 13, 16, 0.7)',
					switchTrack: '#34353e',
					switchTrackActive: '#ff7a4d',
					switchThumb: '#ececf1',
				},
				typography: {
					fontFamily: "'Geist Variable', ui-sans-serif, system-ui, -apple-system, sans-serif",
				},
				radius: { sm: '6px', md: '12px', lg: '16px', full: '9999px' },
				consentActions: {
					accept: { variant: 'primary', mode: 'filled' },
					reject: { variant: 'neutral', mode: 'stroke' },
					customize: { variant: 'neutral', mode: 'stroke' },
				},
			},
		}),
	],
	markdown: {
		shikiConfig: { theme: 'vesper' },
	},
	vite: {
		plugins: [tailwindcss()],
		ssr: { noExternal: C15T_PACKAGES },
		environments: { prerender: { resolve: { noExternal: C15T_PACKAGES } } },
	},
})
