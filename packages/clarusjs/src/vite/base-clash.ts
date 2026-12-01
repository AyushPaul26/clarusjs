import { readdirSync } from 'node:fs'
import { sep } from 'node:path'
import { basePath } from '../server/head.ts'

/**
 * Paths that start with the base itself (base `/about/`: the route `/about`, the public file `/about/logo.png`): their
 * links can't be told from links under the base, so one of them is rewritten or left wrong (#659). A route whose first
 * segment is a parameter (`/[lang]/guide`, base `/en/`) does for the value that equals the base's first segment.
 * Routes may be concrete (`/about/team`) or patterns; a CDN base (a full URL) has no path, so nothing clashes.
 */
export function baseClashes(base: string, routes: readonly string[], publicFiles: readonly string[], redirects: readonly string[] = []): string[] {
  const prefix = basePath(base).replace(/\/$/, '')
  if (!prefix) return []
  const first = prefix.split('/')[1]!
  const under = (path: string) => path === prefix || path.startsWith(prefix + '/')
  const out: string[] = []
  for (const route of routes) {
    if (under(route)) { out.push(`route ${route} starts with the base ${base}`); continue }
    const param = /^\/\[(\.\.\.)?([^\]]+)\](?=\/|$)/.exec(route)
    if (!param) continue
    if (param[1]) out.push(`route ${route} starts with the base ${base} when ${param[2]} starts with "${prefix.slice(1)}"`)
    else if (under(route.replace(param[0], `/${first}`))) out.push(`route ${route} starts with the base ${base} when ${param[2]} is "${first}"`)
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
