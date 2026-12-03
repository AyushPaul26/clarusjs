// A large Markdown site (198 pages, each a few MB of highlighted code) spent three minutes before Vite printed
// anything: Vite's builder resolves the config again for each environment, so the plugin's config hook ran three
// times, and each run parsed and client-compiled every page again (reachable components, layouts, the stateful
// check). One page was parsed 32 times in one build. Each file's parse and its stateful check are done once per
// source text, however many times the config is resolved.
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { createBuilder } from 'vite'
import { expect, test, vi } from 'vitest'
import { compile } from '../../src/compiler/index.ts'
import { parse } from '../../src/compiler/parse.ts'

vi.mock('../../src/compiler/index.ts', async (original) => {
  const m = await original<typeof import('../../src/compiler/index.ts')>()
  return { ...m, compile: vi.fn(m.compile) }
})
vi.mock('../../src/compiler/parse.ts', async (original) => {
  const m = await original<typeof import('../../src/compiler/parse.ts')>()
  return { ...m, parse: vi.fn(m.parse) }
})
import clarusjs, { type Source } from '../../src/vite/plugin.ts'

test('build: each page is parsed and checked for state once per source, though the config hook runs per environment', async () => {
  const root = mkdtempSync(resolve(tmpdir(), 'clarus-build-work-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(root, path, '..'), { recursive: true }); writeFileSync(resolve(root, path), text) }
  const note: Source = { extension: '.note', toTscl: (code) => `<p>${code.trim()}</p>\n` }
  for (const n of ['a', 'b', 'c']) w(`src/pages/${n}.note`, `Page ${n}.`)
  w('src/pages/+layout.tscl', '<main><slot /></main>\n')
  w('src/components/counter.tscl', '<script lang="ts">\nlet n = state(0)\n</script>\n<button (click)="n++">{{ n }}</button>\n')
  w('src/pages/index.tscl', '@import Counter from "../components/counter.tscl"\n<Counter />\n')
  mkdirSync(resolve(root, 'node_modules'))
  symlinkSync(resolve(import.meta.dirname, '../..'), resolve(root, 'node_modules/clarusjs'), 'junction')
  vi.mocked(parse).mockClear()
  vi.mocked(compile).mockClear()
  await (await createBuilder({ root, configFile: false, logLevel: 'silent', plugins: [clarusjs({ sources: [note] })] })).buildApp()
  const name = (file: string) => file.replace(/\\/g, '/').split('/src/')[1]
  const count = (calls: string[]) => calls.reduce((m, f) => m.set(f, (m.get(f) ?? 0) + 1), new Map<string, number>())
  // Client compiles, for the stateful check: none for a page without a <script> (its parse says it can't be an island,
  // and every Markdown page is one). A component with a script: the check, and its island's own build.
  const client = count(vi.mocked(compile).mock.calls.filter(([, o]) => o.target === 'client').map(([, o]) => name(o.file)!))
  expect(client.get('pages/a.note') ?? 0).toBe(0)
  expect(client.get('components/counter.tscl')).toBe(2)
  // Parses: one shared by the page graph, reachable components, layouts and the stateful check; the transform's import
  // check and its server compile.
  const parses = count(vi.mocked(parse).mock.calls.map(([, file]) => name(file ?? '')!))
  expect(parses.get('pages/a.note')).toBeLessThanOrEqual(3)
}, 60_000)

test('build: a project reached through another name for its folder (a symlink; on Windows backslashes or a short name) still parses each page once per use', async () => {
  const real = mkdtempSync(resolve(tmpdir(), 'clarus-build-work-real-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(real, path, '..'), { recursive: true }); writeFileSync(resolve(real, path), text) }
  w('src/pages/a.note', 'Page a.')
  w('src/pages/b.note', 'Page b.')
  mkdirSync(resolve(real, 'node_modules'))
  symlinkSync(resolve(import.meta.dirname, '../..'), resolve(real, 'node_modules/clarusjs'), 'junction')
  const root = `${real}-link`
  symlinkSync(real, root, 'junction')
  const note: Source = { extension: '.note', toTscl: (code) => `<p>${code.trim()}</p>\n` }
  vi.mocked(parse).mockClear()
  await (await createBuilder({ root, configFile: false, logLevel: 'silent', plugins: [clarusjs({ sources: [note] })] })).buildApp()
  // the disk walk names the page by the link, Vite by the real path: one file, one cached parse
  const parses = vi.mocked(parse).mock.calls.filter(([, file]) => (file ?? '').replace(/\\/g, '/').endsWith('/src/pages/a.note'))
  expect(parses.length).toBeLessThanOrEqual(3)
}, 60_000)

test('build: a page is converted once, though Vite loads the config again (a new plugin, a new source) for each environment', async () => {
  const root = mkdtempSync(resolve(tmpdir(), 'clarus-build-convert-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(root, path, '..'), { recursive: true }); writeFileSync(resolve(root, path), text) }
  for (const n of ['a', 'b']) w(`src/pages/${n}.note`, `Page ${n}.`)
  const calls: string[] = []
  // What Vite does with a config file: evaluates it again for each environment, so each run has its own plugin and source.
  const load = () => clarusjs({ sources: [{ extension: '.note', toTscl: (code, file) => { calls.push(file); return `<p>${code.trim()}</p>\n` } }] })
  const env = { command: 'build' as const, mode: 'production', isSsrBuild: false, isPreview: false }
  for (let k = 0; k < 3; k++) await (load().config as (c: object, e: typeof env) => unknown)({ root, logLevel: 'silent' }, env)
  expect(calls.map((f) => f.replace(/\\/g, '/').split('/src/')[1]).sort()).toEqual(['pages/a.note', 'pages/b.note'])
  // A source that converts differently is its own: its pages are converted again.
  const other = clarusjs({ sources: [{ extension: '.note', toTscl: (code, file) => { calls.push(file); return `<div>${code.trim()}</div>\n` } }] })
  await (other.config as (c: object, e: typeof env) => unknown)({ root, logLevel: 'silent' }, env)
  expect(calls).toHaveLength(4)
})
