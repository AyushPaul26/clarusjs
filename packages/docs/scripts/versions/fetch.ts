// Adds the archived docs versions (#129) to the built site: each one in versions.json, downloaded from its GitHub
// release (snapshot.ts attached it), unpacked into dist/client/v<version>/, with its own 404 page. Run after the build:
//
//   node packages/docs/scripts/versions/fetch.ts                 from the releases (the Netlify build)
//   node packages/docs/scripts/versions/fetch.ts --from <dir>    from local archives (snapshot.ts writes .versions/)
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Archived } from './pick.ts'

const docs = resolve(import.meta.dirname, '../..')
const site = join(docs, 'dist/client')
const list: Archived[] = JSON.parse(readFileSync(join(docs, 'versions.json'), 'utf8'))
const from = process.argv.includes('--from') ? resolve(process.argv[process.argv.indexOf('--from') + 1]!) : null

if (!existsSync(site)) throw new Error(`${site} doesn't exist: build the docs first`)
for (const { version, tag, retired } of list) {
  if (retired) {
    // Old links and bookmarks go on to the same page in the latest docs
    appendFileSync(join(site, '_redirects'), `/v${version}/* /:splat 301\n`)
    console.log(`v${version}: retired, redirected to the latest docs`)
    continue
  }
  const name = `docs-v${version}.tar.gz`
  const archive = from ? join(from, name) : join(docs, '.versions', name)
  if (!from) {
    const url = `https://github.com/forinda/clarusjs/releases/download/${encodeURIComponent(tag)}/${name}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: ${res.status}`)
    mkdirSync(join(docs, '.versions'), { recursive: true })
    writeFileSync(archive, Buffer.from(await res.arrayBuffer()))
  }
  const dir = join(site, `v${version}`)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  execFileSync('tar', ['-xzf', archive, '-C', dir])
  // A page that didn't exist yet in that version: its own 404 (Netlify serves files first, so only missing ones)
  appendFileSync(join(site, '_redirects'), `/v${version}/* /v${version}/404.html 404\n`)
  console.log(`v${version} (${tag})`)
}
