// vite build ends with one line saying what was built and where the time went, so a slow build shows which phase to
// look at (a large site spent three minutes reading its components before Vite printed anything).
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { createBuilder } from 'vite'
import { expect, test } from 'vitest'
import clarusjs from '../../src/vite/plugin.ts'

test('vite build: a closing line counts the pages and splits the time by phase', async () => {
  const root = mkdtempSync(resolve(tmpdir(), 'clarus-build-progress-'))
  const w = (path: string, text: string) => { mkdirSync(resolve(root, path, '..'), { recursive: true }); writeFileSync(resolve(root, path), text) }
  w('src/pages/index.tscl', '<h1>Home</h1>\n')
  w('src/pages/about.tscl', '<h1>About</h1>\n')
  w('src/pages/docs/intro.tscl', '<h1>Intro</h1>\n')
  mkdirSync(resolve(root, 'node_modules'))
  symlinkSync(resolve(import.meta.dirname, '../..'), resolve(root, 'node_modules/clarusjs'), 'junction')
  const info: string[] = []
  const logger = { info: (m: string) => { info.push(m) }, warn() {}, warnOnce() {}, error() {}, clearScreen() {}, hasErrorLogged: () => false, hasWarned: false }
  await (await createBuilder({ root, configFile: false, customLogger: logger, plugins: [clarusjs()] })).buildApp()
  const summary = info.filter((m) => m.startsWith('clarusjs ✓ built'))
  expect(summary).toHaveLength(1)
  expect(summary[0]).toMatch(/^clarusjs ✓ built 3 pages in \S+ — reading \S+ · client \S+ · server \S+ · prerender \S+ · checks \S+$/)
}, 60_000)
