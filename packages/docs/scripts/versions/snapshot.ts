// Archives the docs of a released version (#129): builds them from the release's tag under /v<version>/, marks every
// page (mark.ts), checks no link leaves the snapshot, and packs it as docs-v<version>.tar.gz. The live site unpacks
// the ones in versions.json (fetch.ts).
//
//   node packages/docs/scripts/versions/snapshot.ts clarusjs@0.19.1     one tag, into packages/docs/.versions/
//   node packages/docs/scripts/versions/snapshot.ts --missing --upload   every version not archived yet (pick.ts):
//     attach each to its GitHub release (gh) and add it to versions.json. The release workflow runs this.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { markSnapshot, pagePath } from './mark.ts'
import { lineOf, toArchive, type Archived } from './pick.ts'

const docs = resolve(import.meta.dirname, '../..')
const repo = resolve(docs, '../..')
const listFile = join(docs, 'versions.json')
const out = join(docs, '.versions')
const ORIGIN = 'https://clarusjs.com'

const run = (cmd: string, args: string[], cwd = repo) => execFileSync(cmd, args, { cwd, stdio: 'inherit' })
const read = (cmd: string, args: string[]) => execFileSync(cmd, args, { cwd: repo, encoding: 'utf8' })

export const assetName = (version: string) => `docs-v${version}.tar.gz`

/** Builds, marks, checks and packs one version; returns the archive's path. */
function snapshot({ version, tag }: Archived): string {
  const base = `/v${version}/`
  const tree = mkdtempSync(join(tmpdir(), 'clarusjs-docs-'))
  try {
    run('git', ['worktree', 'add', '--detach', tree, tag])
    run('pnpm', ['install', '--frozen-lockfile'], tree)
    run('pnpm', ['--filter', '@clarusjs/docs', 'build', '--base', base], tree)
    const site = join(tree, 'packages/docs/dist/client')
    const escaping = new Set<string>()
    for (const file of htmlFiles(site)) {
      const rel = relative(site, file)
      const html = markSnapshot(readFileSync(file, 'utf8'), { version, path: pagePath(rel), origin: ORIGIN })
      // Every root-relative link must stay in the snapshot, except the banner's (to the latest docs)
      const banner = /<div class="old-version-banner"[\s\S]*?<\/div>/
      for (const [, url] of html.replace(banner, '').matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        if (!url!.startsWith(base) && !url!.startsWith('//')) escaping.add(`${rel}: ${url}`)
      }
      writeFileSync(file, html)
    }
    if (escaping.size) {
      throw new Error(`${tag}: ${escaping.size} links leave ${base}, e.g.\n  ${[...escaping].slice(0, 5).join('\n  ')}`)
    }
    mkdirSync(out, { recursive: true })
    const archive = join(out, assetName(version))
    run('tar', ['-czf', archive, '-C', site, '.'])
    return archive
  } finally {
    rmSync(tree, { recursive: true, force: true })
    run('git', ['worktree', 'prune'])
  }
}

function* htmlFiles(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* htmlFiles(p)
    else if (e.name.endsWith('.html')) yield p
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const upload = args.includes('--upload')
  const list: Archived[] = JSON.parse(readFileSync(listFile, 'utf8'))
  const current = JSON.parse(readFileSync(join(repo, 'packages/clarusjs/package.json'), 'utf8')).version as string
  const tag = args.find((a) => !a.startsWith('--'))
  const todo = args.includes('--missing')
    ? toArchive(read('git', ['tag', '-l', 'clarusjs@*']).split('\n'), current, list)
    : tag ? [{ version: lineOf(tag.replace('clarusjs@', '')), tag }] : []
  if (!todo.length) console.log(tag || args.includes('--missing') ? 'Nothing to archive.' : 'Usage: snapshot.ts <tag> | --missing [--upload]')
  for (const v of todo) {
    const archive = snapshot(v)
    console.log(`${v.tag}: ${relative(repo, archive)}`)
    if (!upload) continue
    run('gh', ['release', 'upload', v.tag, archive, '--clobber'])
    const next = [v, ...list.filter((a) => a.version !== v.version)]
    list.splice(0, list.length, ...next.sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true })))
    writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n')
  }
}
