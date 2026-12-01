// Versioned docs: each released line's docs kept at <base>v<version>/, built from its release tag and frozen. This
// file is the part with no I/O: the settings, which versions to archive, how an archived page is marked, and the
// navigation guards. versions-cli.js builds and fetches the archives; vite.js lists them for the version menu.
// @see https://clarusjs.com/guide/versioned-docs

/**
 * @typedef {object} Archived
 * @property {string} version as shown and in the URL (/v0.19/): '0.19' before 1.0, '1' from it
 * @property {string} tag the release tag it's built from
 * @property {boolean} [retired] taken down: not served or listed; its URLs redirect to the latest docs
 */
/**
 * @typedef {object} VersionsFile versions.json, next to the site's Vite config
 * @property {string} [tag] how releases are tagged, with {version}: 'v{version}' (the default), 'mylib@{version}'
 * @property {string} [from] the first release to archive ('0.19.0'): docs older than it may not build under a base
 * @property {string} [download] where archives are, with {tag} and {asset}; default: the repository's GitHub releases
 * @property {string} [name] the project's name, for the banner ("the docs for <name> 0.19")
 * @property {string} [out] the built site, from the site's folder (default dist/client)
 * @property {string} [install] the install command (default: from the lockfile)
 * @property {string} [build] the build command; {base} is the version's base path (default: from the lockfile)
 * @property {Archived[]} [versions] the archived versions, newest first
 */
/** @typedef {Required<Pick<VersionsFile, 'tag' | 'out'>> & VersionsFile & { repository?: string }} Settings */

/**
 * The settings with their defaults; `repository` (package.json's) for the default download address.
 * @param {VersionsFile} file
 * @param {string} [repository]
 * @returns {Settings}
 */
export function settingsOf(file, repository) {
  return { tag: 'v{version}', out: 'dist/client', ...file, repository }
}

/** The archive's file name. @param {string} version */
export const assetName = (version) => `docs-v${version}.tar.gz`

/**
 * Where an archive downloads from.
 * @param {Settings} s
 * @param {Archived} entry
 */
export function downloadUrl(s, entry) {
  let pattern = s.download
  if (!pattern) {
    const repo = /github\.com[/:]([^/]+\/[^/.]+)/.exec(s.repository ?? '')?.[1]
    if (!repo) throw new Error('versions.json: set "download" (with {tag} and {asset}); no GitHub repository in package.json to default to')
    pattern = `https://github.com/${repo}/releases/download/{tag}/{asset}`
  }
  return pattern.replace('{tag}', encodeURIComponent(entry.tag)).replace('{asset}', assetName(entry.version))
}

/** The line a version belongs to: '0.19' before 1.0, '1' from it. @param {string} v */
export function lineOf(v) {
  const [major, minor] = v.split('.')
  return major === '0' ? `0.${minor}` : /** @type {string} */ (major)
}

/** @param {number[]} a @param {number[]} b */
const cmp = (a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0) || (a[2] ?? 0) - (b[2] ?? 0)

/**
 * The versions to archive that aren't listed yet, newest first: the latest patch of each line from `from`, except the
 * newest release's line (the live docs).
 * @param {string[]} tags the repository's tags
 * @param {Settings} s
 * @param {Archived[]} listed
 * @returns {Archived[]}
 */
export function toArchive(tags, s, listed) {
  const [before, after] = s.tag.split('{version}')
  /** @type {Map<string, { tag: string, v: number[] }>} */
  const latest = new Map()
  /** @type {number[]} */
  let newest = []
  const from = (s.from ?? '0.0.0').split('.').map(Number)
  for (const tag of tags) {
    if (!tag.startsWith(/** @type {string} */ (before)) || !tag.endsWith(/** @type {string} */ (after))) continue
    const version = tag.slice(before?.length, tag.length - (after?.length ?? 0))
    if (!/^\d+\.\d+\.\d+$/.test(version)) continue
    const v = version.split('.').map(Number)
    if (cmp(v, newest) > 0) newest = v
    if (cmp(v, from) < 0) continue
    const line = lineOf(version)
    const seen = latest.get(line)
    if (!seen || cmp(v, seen.v) > 0) latest.set(line, { tag, v })
  }
  const skip = new Set([lineOf(newest.join('.')), ...listed.map((a) => a.version)])
  return [...latest]
    .filter(([line]) => !skip.has(line))
    .sort(([, a], [, b]) => cmp(b.v, a.v))
    .map(([version, { tag }]) => ({ version, tag }))
}

// Each version is its own build with its own runtime: a navigation between two must load the page, not swap it in.
// clarusjs takes over same-origin navigations (the Navigation API's navigate event); a listener registered before it,
// by an inline script in <head> (module scripts run after), stops the event reaching it for these.
// ponytail: relies on listener order; a framework opt-out (a navigation scope) would replace it.
/** @param {string} leaves the condition, on `p` (the destination's path) */
const guard = (leaves) =>
  `window.navigation&&navigation.addEventListener('navigate',function(e){var p=new URL(e.destination.url).pathname;` +
  `if(${leaves})e.stopImmediatePropagation()})`

/** An archived version's pages: navigations leaving its prefix (/v0.19/, under the base) load the page. @param {string} prefix */
export const archivedGuard = (prefix) => guard(`p.indexOf(${JSON.stringify(prefix)})!==0`)

/**
 * The latest docs' pages: navigations into an archived version (a /v0.19/ or /v1/ segment, under any base) load the
 * page. A page of the site's own with such a segment would load instead of swap: slower, never wrong.
 */
export const LATEST_GUARD = guard(String.raw`/\/v\d+(\.\d+)?\//.test(p)`)

const BANNER = 'old-version-banner'
// Inline, so it doesn't depend on the archived site's stylesheet; its colour tokens when it has them
const STYLE =
  'padding:8px 16px;text-align:center;font-size:14px;background:var(--surface,#f4f4f5);color:var(--fg,#18181b);' +
  'border-bottom:1px solid var(--rule,#d4d4d8)'

/**
 * An archived page's HTML, marked: a banner after `<body…>` saying which version it is, with a link to the same page in
 * the latest docs; in a full document, the navigation guard first in <head>, its canonical link pointed at the latest
 * page, and noindex. Insertions only: built under its own base, its links already stay inside it.
 * @param {string} html
 * @param {{ version: string, path: string, base: string, name?: string }} o the page's path without the base
 */
export function markSnapshot(html, { version, path, base, name }) {
  if (html.includes(`class="${BANNER}"`)) return html
  const latest = base.replace(/\/$/, '') + path || '/'
  const banner =
    `<div class="${BANNER}" role="note" style="${STYLE}">You're reading the docs for ${name ?? 'version'} ${version}. ` +
    `<a href="${latest}">Same page in the latest docs</a></div>`
  let out = html.replace(/<body\b[^>]*>/, (tag) => tag + banner)
  if (!/<\/head>/.test(out)) return out
  out = out.replace(/<head\b[^>]*>/, (tag) => `${tag}<script>${archivedGuard(`${base}v${version}/`)}</script>`)
  out = out.replace(/<link rel="canonical" href="([^"]*)">/, (_, href) => `<link rel="canonical" href="${href.replace(`${base}v${version}/`, base).replace(/\/$/, path === '/' ? '/' : '')}">`)
  return out.replace('</head>', '<meta name="robots" content="noindex"></head>')
}

/** A page's path from its file in the built site: 'guide/lists/index.html' → '/guide/lists'. @param {string} file */
export function pagePath(file) {
  const p = file.replace(/(^|\/)index(\.frag)?\.html$/, '').replace(/\.html$/, '')
  return /^(404|500)$/.test(p) ? '/' : '/' + p
}
