import { readdirSync } from 'node:fs'
import { sep } from 'node:path'
import { basePath } from '../server/head.ts'

/**
 * Paths that start with the base itself (base `/about/`: the route `/about`, the public file `/about/logo.png`): their
 * links can't be told from links under the base, so one of them is rewritten or left wrong (#659). A route whose first
 * segments are parameters (`/[lang]/guide`, base `/en/`) does for the values that equal the base's segments.
 * Routes may be concrete (`/about/team`) or patterns; a CDN base (a full URL) has no path, so nothing clashes.
 */
export function baseClashes(base: string, routes: readonly string[], publicFiles: readonly string[], redirects: readonly string[] = []): string[] {
  const prefix = basePath(base).replace(/\/$/, '')
  if (!prefix) return []
  const baseSegments = prefix.split('/').slice(1)
  const under = (path: string) => path === prefix || path.startsWith(prefix + '/')
  const out: string[] = []
  for (const route of routes) {
    if (under(route)) { out.push(`route ${route} starts with the base ${base}`); continue }
    // Segment by segment against the base: a literal must equal its base segment, a [param] takes it as its value, a
    // [...rest] takes all the rest
    const segments = route.split('/').slice(1)
    const when: string[] = []
    let clashes = true
    for (let i = 0; i < baseSegments.length; i++) {
      const seg = segments[i]
      const rest = seg && /^\[\.\.\.([^\]]+)\]$/.exec(seg)
      if (rest) { when.push(`${rest[1]} starts with "${baseSegments.slice(i).join('/')}"`); break }
      const param = seg && /^\[([^\]]+)\]$/.exec(seg)
      if (param) when.push(`${param[1]} is "${baseSegments[i]}"`)
      else if (seg !== baseSegments[i]) { clashes = false; break }
    }
    if (clashes && when.length) out.push(`route ${route} starts with the base ${base} when ${when.join(' and ')}`)
  }
  for (const file of publicFiles) if (under(file)) out.push(`public file ${file} starts with the base ${base}`)
  for (const from of redirects) if (under(from)) out.push(`redirect from ${from} starts with the base ${base}`)
  return out
}

/** The files in Vite's public folder, as the root-relative paths they're served at. */
export function publicFiles(dir: string | false): string[] {
  if (!dir) return []
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `/${`${e.parentPath}${sep}${e.name}`.slice(dir.length + 1).split(sep).join('/')}`)
  } catch {
    return [] // no public folder
  }
}
