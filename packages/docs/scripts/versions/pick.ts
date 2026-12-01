// Which released versions get an archived copy of the docs (#129): one per minor before 1.0 (one per major from
// 1.0), its latest patch, from 0.19 (the first release whose docs build under a base path), except the current one.

export interface Archived {
  /** As shown and in the URL (/v0.19/): '0.19', or '1' from 1.0. */
  version: string
  /** The release tag it's built from: 'clarusjs@0.19.1'. */
  tag: string
  /** Taken down: not served or listed; its URLs redirect to the same page in the latest docs (fetch.ts). */
  retired?: boolean
}

const FIRST = [0, 19]

/** The line a version belongs to: '0.19' before 1.0, '1' from it. */
export const lineOf = (v: string) => {
  const [major, minor] = v.split('.')
  return major === '0' ? `0.${minor}` : major!
}

/** The versions to archive that aren't yet, newest first. */
export function toArchive(tags: string[], current: string, archived: Archived[]): Archived[] {
  const now = current.split('.').map(Number)
  const latest = new Map<string, { tag: string; v: number[] }>()
  for (const tag of tags) {
    const m = /^clarusjs@(\d+)\.(\d+)\.(\d+)$/.exec(tag)
    if (!m) continue
    const v = m.slice(1).map(Number)
    if (v[0]! < FIRST[0]! || (v[0] === FIRST[0] && v[1]! < FIRST[1]!) || cmp(v, now) > 0) continue
    const line = lineOf(v.join('.'))
    const seen = latest.get(line)
    if (!seen || cmp(v, seen.v) > 0) latest.set(line, { tag, v })
  }
  const skip = new Set([lineOf(current), ...archived.map((a) => a.version)])
  return [...latest]
    .filter(([line]) => !skip.has(line))
    .sort(([, a], [, b]) => cmp(b.v, a.v))
    .map(([version, { tag }]) => ({ version, tag }))
}

const cmp = (a: number[], b: number[]) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!
