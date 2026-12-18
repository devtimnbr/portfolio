/**
 * Where this build will be served from.
 *
 * Canonical URLs always point at the production domain. Share previews are
 * different: og:image needs an absolute URL that actually serves this
 * build's images, otherwise a preview deploy shows no picture (or, before the
 * domain switch, the old site's HTML) when someone shares a link.
 *
 * Two Cloudflare builds run for every branch push:
 * - Workers Builds sets WORKERS_CI_BRANCH. Previews live at
 *   https://<branch>-portfolio.timnbr99.workers.dev.
 * - The Pages project sets CF_PAGES_BRANCH and CF_PAGES_URL (the URL of this
 *   one deployment, https://<hash>.portfolio-29i.pages.dev). Previews are also
 *   reachable at the branch alias https://<branch>.portfolio-29i.pages.dev.
 * In both, the branch alias is the branch name lowercased, with everything
 * except letters and digits replaced by "-".
 *
 * PUBLIC_SITE_ORIGIN overrides the guess if any of this changes.
 */
export const productionOrigin = 'https://timneubauer.dev'

const productionBranch = 'main'
const workersBranch = process.env.WORKERS_CI_BRANCH
const pagesBranch = process.env.CF_PAGES_BRANCH
const pagesUrl = process.env.CF_PAGES_URL

const branch = workersBranch ?? pagesBranch
export const isPreview = Boolean(branch && branch !== productionBranch)

const alias = (name: string) =>
	name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

function previewOrigin(): string {
	if (workersBranch) return `https://${alias(workersBranch)}-portfolio.timnbr99.workers.dev`
	if (!pagesUrl) return productionOrigin
	// Pages: swap the deployment hash for the branch alias, keep the project host.
	const host = new URL(pagesUrl).host.split('.').slice(1).join('.')
	return `https://${alias(pagesBranch!)}.${host}`
}

export const buildOrigin = process.env.PUBLIC_SITE_ORIGIN || (isPreview ? previewOrigin() : productionOrigin)
