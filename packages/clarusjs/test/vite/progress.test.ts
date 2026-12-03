// A long build says what it's doing: a phase that takes a while reports its progress (one line rewritten in place on a
// terminal, a line every tenth or every few seconds in CI logs) and how long it took. A quick one says nothing.
import { expect, test } from 'vitest'
import { duration, progress } from '../../src/vite/output.ts'

const setup = (tty: boolean) => {
  let now = 0
  const lines: string[] = []
  const writes: string[] = []
  const opts = { logger: { info: (m: string) => lines.push(m) }, tty, now: () => now, write: (s: string) => writes.push(s) }
  return { opts, lines, writes, at: (ms: number) => { now = ms } }
}

test('a quick phase prints nothing', () => {
  const { opts, lines, writes, at } = setup(false)
  const p = progress('prerendering', 3, opts)
  for (const r of ['/a', '/b', '/c']) { at(100); p.tick(r) }
  p.done()
  expect(lines).toEqual([])
  expect(writes).toEqual([])
})

test('CI: a slow phase prints a line once it is slow, then every tenth, then how long it took', () => {
  const { opts, lines, at } = setup(false)
  const p = progress('prerendering', 100, opts)
  for (let k = 1; k <= 100; k++) { at(k * 50); p.tick(`/p${k}`) }
  p.done()
  // slow after 1s (tick 20); then at 30, 40, … 100; then the summary
  expect(lines[0]).toBe('clarusjs ▸ prerendering 20/100 /p20')
  expect(lines.slice(1, -1)).toEqual([30, 40, 50, 60, 70, 80, 90, 100].map((k) => `clarusjs ▸ prerendering ${k}/100 /p${k}`))
  expect(lines.at(-1)).toBe('clarusjs ✓ prerendering 100 in 5.0s')
})

test('CI: a long stretch without a tenth still prints a line every 5 seconds', () => {
  const { opts, lines, at } = setup(false)
  const p = progress('compiling pages', 1000, opts)
  at(2000); p.tick('/a')
  at(4000); p.tick('/b')
  at(7500); p.tick('/c')
  expect(lines).toEqual(['clarusjs ▸ compiling pages 1/1000 /a', 'clarusjs ▸ compiling pages 3/1000 /c'])
})

test('terminal: one line rewritten in place (at most every 100 ms), cleared before the summary', () => {
  const { opts, lines, writes, at } = setup(true)
  const p = progress('prerendering', 4, opts)
  at(1200); p.tick('/a')
  at(1250); p.tick('/b') // within 100 ms: not drawn
  at(1400); p.tick('/c')
  at(1600); p.tick('/d')
  p.done()
  expect(writes).toEqual([
    '\r\x1b[2Kclarusjs ▸ prerendering 1/4 /a',
    '\r\x1b[2Kclarusjs ▸ prerendering 3/4 /c',
    '\r\x1b[2Kclarusjs ▸ prerendering 4/4 /d',
    '\r\x1b[2K',
  ])
  expect(lines).toEqual(['clarusjs ✓ prerendering 4 in 1.6s'])
})

test('terminal, not live: no line drawn (another writer owns it), only the summary', () => {
  const { opts, lines, writes, at } = setup(true)
  const p = progress('compiling pages', 2, { ...opts, live: false })
  at(1500); p.tick('/a')
  at(3000); p.tick('/b')
  p.done()
  expect(writes).toEqual([])
  expect(lines).toEqual(['clarusjs ✓ compiling pages 2 in 3.0s'])
})

test('a phase whose size is not known up front (a walk that finds files as it goes) counts without a total', () => {
  const { opts, lines, at } = setup(false)
  const p = progress('reading components', 0, opts)
  at(1500); p.tick('src/pages/a.md')
  at(7000); p.tick('src/pages/b.md')
  p.done()
  expect(lines).toEqual(['clarusjs ▸ reading components 1 src/pages/a.md', 'clarusjs ▸ reading components 2 src/pages/b.md', 'clarusjs ✓ reading components 2 in 7.0s'])
})

test('done() returns how long the phase took, and a summary can replace the count', () => {
  const { opts, lines, at } = setup(false)
  const p = progress('scanning components', 5, opts)
  at(2500)
  expect(p.done('198 pages, 12 islands')).toBe(2500)
  expect(lines).toEqual(['clarusjs ✓ scanning components: 198 pages, 12 islands in 2.5s'])
})

test('durations read like Vite\'s', () => {
  expect(duration(350)).toBe('350ms')
  expect(duration(4200)).toBe('4.2s')
  expect(duration(64_000)).toBe('1m 4s')
})
