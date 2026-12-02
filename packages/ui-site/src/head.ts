// Runs on every page's <head> after the title template and site tags (see the head option in vite.config.ts).
import { SIDEBAR_SCRIPT } from '@clarusjs/ui-primitives/sidebar.js'

// The same Tag Manager container as the docs site (clarusjs.com); reports tell the two apart by hostname.
// Google Tag Manager: fragment navigation keeps the head, so it loads once per full page load. Left out of the build
// the browser tests run (NO_ANALYTICS): they don't depend on the network or count as visits.
const gtm = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-T4LNFLW4"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`

// A collapsed sidebar, remembered, applied before the first paint. Here and not in vite.config.ts's head.tags:
// @clarusjs/ui-primitives is TypeScript source, which Vite compiles for the site, but Node won't for a config.
const sidebar = `<script id="ui-sidebar-apply">${SIDEBAR_SCRIPT}</script>`

export function transformHead(head: string): string {
  return `${head}${sidebar}${process.env.NO_ANALYTICS ? '' : gtm}`
}
