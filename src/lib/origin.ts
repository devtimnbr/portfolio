/**
 * Where this build will be served from.
 *
 * Canonical URLs always point at the production domain. Share previews are
 * different: og:image needs an absolute URL that actually serves this
 * build's images, otherwise a preview deploy shows no picture (or, before the
 * domain switch, the old site's HTML) when someone shares a link.
 *
 * Workers Builds sets WORKERS_CI_BRANCH. Non-production branches get a preview
 * alias at https://<branch>-portfolio.timnbr99.workers.dev; Cloudflare lowercases
 * the branch name and replaces everything except letters and digits with "-".
 * PUBLIC_SITE_ORIGIN overrides the guess if that ever changes.
 */
export const productionOrigin = 'https://timneubauer.dev'

const branch = process.env.WORKERS_CI_BRANCH
const productionBranch = 'main'

export const isPreview = Boolean(branch && branch !== productionBranch)

const previewOrigin = () => {
	const alias = branch!
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
	return `https://${alias}-portfolio.timnbr99.workers.dev`
}

export const buildOrigin = process.env.PUBLIC_SITE_ORIGIN || (isPreview ? previewOrigin() : productionOrigin)
