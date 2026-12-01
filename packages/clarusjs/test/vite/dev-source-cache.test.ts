// A large Markdown site timed out on its first dev request: the server entry converted every page with its source
// (markdown → .tscl) several times over (page graph, layouts, reachable components, styles). Once per file and content.
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { expect, test, vi } from 'vitest'
import { compile } from '../../src/compiler/index.ts'

// Counts compiles by file: writeStyles compiled every page for its CSS, though only a <style> block gives one.
vi.mock('../../src/compiler/index.ts', async (original) => {
  const m = await original<typeof import('../../src/compiler/index.ts')>()
  return { ...m, compile: vi.fn(m.compile) }
})
import clarusjs, { type Source } from '../../src/vite/plugin.ts'

test('dev: the first request converts each source page once, and again only when it changes', async () => {
  const root = mkdtempSync(resolve(tmpdir(), 'clarus-dev-source-cache-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(root, path, '..'), { recursive: true }); writeFileSync(resolve(root, path), text) }
  const calls = new Map<string, number>()
  const note: Source = {
    extension: '.note',
    // "include: x" pulls in another file's text, as Markdown's <<< snippets do.
    toTscl: (code, file, { root: dir, addDependency }) => {
      const name = file.replace(/\\/g, '/').split('/src/pages/')[1]!
      calls.set(name, (calls.get(name) ?? 0) + 1)
      const text = code.replace(/include: (\S+)/, (_, f: string) => { addDependency(resolve(dir, f)); return readFileSync(resolve(dir, f), 'utf8').trim() })
      return `<p>${text.trim()}</p>\n`
    },
  }
  for (const n of ['a', 'b']) w(`src/pages/${n}.note`, `Page ${n}.`)
  w('snippets/c.txt', 'Snippet one.')
  w('src/pages/c.note', 'Page c. include: snippets/c.txt')
  mkdirSync(resolve(root, 'node_modules'))
  symlinkSync(resolve(import.meta.dirname, '../..'), resolve(root, 'node_modules/clarusjs'), 'junction')
  const server = await createServer({ root, configFile: false, logLevel: 'silent', server: { port: 0 }, plugins: [clarusjs({ sources: [note] })] })
  await server.listen()
  try {
    const url = server.resolvedUrls!.local[0]!
    expect(await (await fetch(new URL('/a', url))).text()).toContain('Page a.')
    expect(Object.fromEntries(calls)).toEqual({ 'a.note': 1, 'b.note': 1, 'c.note': 1 })
    // Pages not requested yet, with no <style>: never compiled (not even for the stylesheet)
    const compiled = vi.mocked(compile).mock.calls.map(([, o]) => o.file.replace(/\\/g, '/').split('/src/')[1])
    expect(compiled.filter((f) => f === 'pages/b.note' || f === 'pages/c.note')).toEqual([])
    expect(await (await fetch(new URL('/b', url))).text()).toContain('Page b.')
    expect(calls.get('b.note')).toBe(1)
    // An edited page is converted again
    w('src/pages/b.note', 'Page b, edited.')
    await expect.poll(async () => (await fetch(new URL('/b', url))).text(), { timeout: 10_000 }).toContain('Page b, edited.')
    expect(calls.get('b.note')).toBeGreaterThan(1)
    // So is a page whose included file changed, though its own text didn't
    expect(await (await fetch(new URL('/c', url))).text()).toContain('Snippet one.')
    w('snippets/c.txt', 'Snippet two.')
    utimesSync(resolve(root, 'snippets/c.txt'), new Date(), new Date(Date.now() + 5000)) // a new mtime, whatever the clock
    await expect.poll(async () => (await fetch(new URL('/c', url))).text(), { timeout: 10_000 }).toContain('Snippet two.')
  } finally {
    await server.close()
  }
}, 60_000)

test('dev: a project reached through another name for its folder (a symlink; on Windows a short name, RUNNER~1) still converts each page once', async () => {
  const real = mkdtempSync(resolve(tmpdir(), 'clarus-dev-source-real-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(real, path, '..'), { recursive: true }); writeFileSync(resolve(real, path), text) }
  const calls = new Map<string, number>()
  const note: Source = { extension: '.note', toTscl: (code, file) => { const n = file.replace(/\\/g, '/').split('/src/pages/')[1]!; calls.set(n, (calls.get(n) ?? 0) + 1); return `<p>${code.trim()}</p>\n` } }
  for (const n of ['a', 'b']) w(`src/pages/${n}.note`, `Page ${n}.`)
  mkdirSync(resolve(real, 'node_modules'))
  symlinkSync(resolve(import.meta.dirname, '../..'), resolve(real, 'node_modules/clarusjs'), 'junction')
  const root = `${real}-link`
  symlinkSync(real, root, 'junction')
  const server = await createServer({ root, configFile: false, logLevel: 'silent', server: { port: 0 }, plugins: [clarusjs({ sources: [note] })] })
  await server.listen()
  try {
    expect(await (await fetch(new URL('/a', server.resolvedUrls!.local[0]!))).text()).toContain('Page a.')
    expect(Object.fromEntries(calls)).toEqual({ 'a.note': 1, 'b.note': 1 })
  } finally {
    await server.close()
  }
}, 60_000)
