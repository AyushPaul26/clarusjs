// This site's own touches to the docs theme (#373), filled into its slots and replaced parts: the versions for the
// version menu, and the project's links for the footer and the phone drawer.
import pkg from '../../../clarusjs/package.json' with { type: 'json' }
import archived from '../../versions.json' with { type: 'json' }

/**
 * The versions the menu lists, newest first, each at the page being read: these docs, then the archived ones
 * (versioned docs, #129: versions.json, unpacked under /v<version>/ by scripts/versions/fetch.ts).
 */
export const versions = (path: string): { label: string; href: string; current?: boolean }[] => [
  { label: `v${pkg.version} (latest)`, href: path, current: true },
  ...archived.filter((a) => !('retired' in a && a.retired)).map((a) => ({ label: `v${a.version}`, href: `/v${a.version}${path === '/' ? '/' : path}` })),
]
export const version = `v${pkg.version}`

/** The project's links: the site footer has them all, the phone drawer those its links row doesn't. */
export const projectLinks = [
  { label: 'GitHub', href: 'https://github.com/forinda/clarusjs' },
  { label: 'npm', href: 'https://www.npmjs.com/package/clarusjs' },
  { label: 'Releases', href: '/releases' },
  { label: 'For AI agents', href: '/guide/ai-coding' },
]
