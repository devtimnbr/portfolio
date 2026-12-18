import { rybbitAnalytics } from '@c15t/integrations/rybbit-analytics'
import type { C15tClientOptionsExtension } from 'c15t/astro'

export default {
	// Self-hosted Rybbit, loaded only after `measurement` consent and removed again when it is withdrawn.
	scripts: import.meta.env.PROD
		? [
				rybbitAnalytics({
					siteId: '7154f1782ed9',
					scriptUrl: 'https://analytics.ahoiweb.de/api/script.js',
				}),
			]
		: [],
} satisfies C15tClientOptionsExtension
