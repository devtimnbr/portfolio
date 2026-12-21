import type { ImageMetadata } from 'astro'
import ahoiweb from '../assets/projects/ahoiweb.webp'
import filz from '../assets/projects/filz.webp'
import coinfeedpro from '../assets/projects/coinfeedpro.webp'
import bitcoinIsComplex from '../assets/projects/bitcoin-is-complex.webp'
import zaehlApp from '../assets/projects/zaehl-app.webp'

export interface Project {
	title: string
	label: string
	year: string
	img: ImageMetadata
	imgAlt: string
	stack: string[]
	description: string
	links: string[]
	/** Shown instead of links when a project has no public URL. */
	note?: string
	/** Full-width card. The first and the last project are always full width. */
	featured?: boolean
	/** Kept in the data but left off the site. Remove the flag to show the project again. */
	hidden?: boolean
}

const allProjects: Project[] = [
	{
		title: 'Ahoi Web',
		label: 'My studio',
		year: '2026',
		img: ahoiweb,
		imgAlt: 'Ahoi Web homepage with the headline "Ihre Website. Klar geplant." next to a lighthouse illustration',
		stack: ['Astro 7', 'Tailwind CSS 4', 'Svelte', 'Cloudflare Workers'],
		description:
			'Ahoi Web is how I work with clients: websites, web apps and APIs for small businesses and freelancers, from the first call to hosting after launch. The site is static Astro on Cloudflare Workers with a hand-drawn SVG harbour, self-hosted fonts and analytics that only run after consent. The contact form delivers mail server-side, is rate-limited at the edge and works without JavaScript.',
		links: ['https://dev.ahoiweb.de'],
	},
	{
		title: 'Zähl-App',
		label: 'Private app',
		year: '2026',
		img: zaehlApp,
		imgAlt: 'Four screens of the Zähl-App: the start screen in light mode, a result of 363 vials with a dot on every cap, the correction mode with "Punkt hinzugefügt", and the review of an uncertain hit at 350 % zoom in light mode',
		stack: ['Expo', 'React Native', 'ONNX Runtime', 'Hono', 'SQLite', 'PyTorch'],
		description:
			'A phone app that counts objects in a photo, starting with vials seen from above. It marks every vial it finds with a dot, and a correction mode with a loupe adds or removes dots and walks through uncertain hits. Counting runs on the phone with a YOLOX-Nano model, no connection needed. Corrections go to my server, which retrains and only releases a model that counts better on a fixed test set, signed with Ed25519 and loaded without a store update. In cross-validation on eight photos with 49 to 363 vials it is off by 0.38 vials on average.',
		links: [],
		note: 'Not on the App Store or Google Play. I only use it privately.',
		featured: true,
		hidden: true,
	},
	{
		title: 'Filz',
		label: 'Side project',
		year: '2026',
		img: filz,
		imgAlt: 'Filz game library with the banner "Dein Tisch wartet." and tiles for Schwimmen, Mau Mau, Arschloch and Merkduell',
		stack: ['Svelte 5', 'Three.js', 'Colyseus', 'Node.js'],
		description:
			'A card table in the browser with twelve games, from Mau Mau and Schwimmen to Doppelkopf. Share a link or a table code and your friends sit down: no app, no account. A Colyseus server checks every move and keeps all seats in sync in real time, and bots fill empty seats if the table wants them. The table renders in WebGL and can be played entirely with the keyboard.',
		links: ['https://filz.ahoiweb.de', '/blog/multiplayer-card-games-with-colyseus/'],
	},
	{
		title: 'COINFEEDPRO',
		label: 'Side project, rebuilt',
		year: '2023 / 2026',
		img: coinfeedpro,
		imgAlt: 'COINFEEDPRO "Hot in crypto right now" feed with vote buttons, news sentiment and the most mentioned coins',
		stack: ['Astro', 'Cloudflare Workers', 'D1', 'TypeScript'],
		description:
			'It started as my CS50 final project in Python and Flask. I rebuilt it on Astro and Cloudflare: every ten minutes a cron job pulls 13 crypto news feeds, merges duplicate stories and ranks them by votes and freshness. Voting works without an account and is protected by signed cookies, rate limits and CSRF checks. When a feed fails, the site keeps running and retries it with backoff; a status page shows every source live.',
		links: ['https://coinfeedpro.com'],
	},
	{
		title: 'Bitcoin Is Complex',
		label: 'Essay, relaunched',
		year: '2023 / 2026',
		img: bitcoinIsComplex,
		imgAlt: 'Bitcoin Is Complex homepage: the headline "Bitcoin is complex." next to a circular rabbit-hole artwork, with 6 chapters, about 13 minutes reading time and the 21M supply cap',
		stack: ['Astro 7', 'Tailwind CSS 4', 'TypeScript'],
		description:
			'A short, free introduction to why Bitcoin works the way it does. Six chapters look at it through money history, economics, mathematics, computer science, physics and biology, about 13 minutes in total. It began as my CS50 project; the relaunch took it from Astro 3 to Astro 7 with a new design, tighter texts, a table of contents per chapter and reading progress.',
		links: ['https://bitcoin-is-complex.com', 'https://github.com/devtimnbr/bitcoin-is-complex'],
	},
]

/** Projects on the site. Cards, their numbering and the terminal ("ls", "open") all read this list. */
export const projects = allProjects.filter((p) => !p.hidden)

/** Smaller open-source tools, listed without screenshots. */
export const smallProjects = [
	{
		title: 'siom',
		description: 'Microservice that resizes images on the fly and converts them to WebP.',
		stack: 'Node.js, Sharp, Docker',
		href: 'https://github.com/devtimnbr/siom',
	},
	{
		title: 'cloudflare-formdata-mailer',
		description: 'Cloudflare Worker that turns a form submission into an email.',
		stack: 'Cloudflare Workers, TypeScript',
		href: 'https://github.com/devtimnbr/cloudflare-formdata-mailer',
	},
	{
		title: 'race-fuel-calculator',
		description: 'How much fuel do I need for this sim race? An afternoon PWA that answers exactly that.',
		stack: 'SvelteKit, Tailwind, PWA',
		href: 'https://race-fuel-calculator.pages.dev',
	},
	{
		title: 'crypto-dca-bot',
		description: 'Scheduled dollar-cost averaging buys on crypto exchanges via the CCXT library.',
		stack: 'TypeScript, CCXT, Docker',
		href: 'https://github.com/devtimnbr/crypto-dca-bot',
	},
]

export const stack = [
	{ group: 'Frontend', items: ['TypeScript', 'React', 'Next.js', 'Svelte', 'Astro', 'Tailwind CSS'] },
	{ group: 'Backend', items: ['Node.js', 'PHP', 'Go', 'PostgreSQL', 'WordPress'] },
	{ group: 'Platform', items: ['Cloudflare', 'Docker', 'Nix', 'Linux'] },
]
