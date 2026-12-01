// Marks a page of an archived docs version (#129): a banner saying which version it is, with a link to the same page
// in the latest docs; a canonical link to that page; and noindex, so search engines send people to the latest docs.
// Insertions only: the snapshot was built under its own base, so its links already stay inside it.

export interface MarkOptions {
  /** The archived minor, as shown: '0.19'. */
  version: string
  /** The page's path in the latest docs: '/guide/lists'. */
  path: string
  /** The site's origin, for the canonical link: 'https://clarusjs.com'. */
  origin: string
}

const BANNER = 'old-version-banner'
// Inline, so it doesn't depend on the archived site's stylesheet; its colour tokens when they're there
const STYLE =
  'padding:8px 16px;text-align:center;font-size:14px;background:var(--surface,#f4f4f5);color:var(--fg,#18181b);' +
  'border-bottom:1px solid var(--rule,#d4d4d8)'

// Each version is its own site with its own runtime: a navigation between two must load the page, not swap it in.
// clarusjs takes over same-origin navigations (the Navigation API's navigate event); a listener registered before it,
// by an inline script first in <head> (module scripts run after), stops that event reaching it for these.
// ponytail: relies on listener order; a framework opt-out (a navigation scope or data-cl-reload) would replace it.
const guard = (leaves: string) =>
  `window.navigation&&navigation.addEventListener('navigate',function(e){` +
  `if(${leaves})e.stopImmediatePropagation()})`

/** For an archived version's pages: navigations leaving /v<version>/ load normally. */
export const archivedGuard = (version: string) =>
  guard(`new URL(e.destination.url).pathname.indexOf('/v${version}/')!==0`)

/** For the latest docs' pages: navigations into an archived version (/v0.19/, /v1/) load normally. */
export const latestGuard = guard(String.raw`/^\/v\d+(\.\d+)?\//.test(new URL(e.destination.url).pathname)`)

/** The page's HTML with the banner after `<body…>` and, in a full document, the canonical link and noindex. */
export function markSnapshot(html: string, { version, path, origin }: MarkOptions): string {
  if (html.includes(`class="${BANNER}"`)) return html
  const banner =
    `<div class="${BANNER}" role="note" style="${STYLE}">You're reading the docs for clarusjs ${version}. ` +
    `<a href="${path}">Same page in the latest docs</a></div>`
  let out = html.replace(/<body\b[^>]*>/, (tag) => tag + banner)
  if (!/<\/head>/.test(out)) return out
  out = out.replace(/<head\b[^>]*>/, (tag) => `${tag}<script>${archivedGuard(version)}</script>`)
  const canonical = `<link rel="canonical" href="${origin}${path === '/' ? '' : path}">`
  out = /<link rel="canonical"[^>]*>/.test(out)
    ? out.replace(/<link rel="canonical"[^>]*>/, canonical)
    : out.replace('</head>', canonical + '</head>')
  return out.replace('</head>', '<meta name="robots" content="noindex"></head>')
}

/** A page's path from its file in the built site: 'guide/lists/index.html' → '/guide/lists'. */
export function pagePath(file: string): string {
  const p = file.replace(/(^|\/)index(\.frag)?\.html$/, '').replace(/\.html$/, '')
  return /^(404|500)$/.test(p) ? '/' : '/' + p
}
