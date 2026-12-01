// A big site includes the same code many times (lesson steps copy unchanged files): each distinct block is highlighted
// once. Keyed by the language the block resolves to, so a grammar added later highlights a block that was plain text.
import { expect, test, vi } from 'vitest'
import type { LanguageRegistration } from 'shiki/core'
import { addLanguages, highlight } from '../src/highlight.ts'

const highlighted = vi.hoisted(() => ({ count: 0 }))
vi.mock('shiki/core', async (original) => {
  const m = await original<typeof import('shiki/core')>()
  return {
    ...m,
    createHighlighterCoreSync: (...args: Parameters<typeof m.createHighlighterCoreSync>) => {
      const hl = m.createHighlighterCoreSync(...args)
      const codeToHtml = hl.codeToHtml.bind(hl)
      hl.codeToHtml = (...a: Parameters<typeof codeToHtml>) => { highlighted.count++; return codeToHtml(...a) }
      return hl
    },
  }
})

test('the same code, language and info are highlighted once; anything different is highlighted again', () => {
  const first = highlight('const a = 1\n', 'ts', '')
  expect(highlight('const a = 1\n', 'ts', '')).toBe(first)
  expect(highlighted.count).toBe(1)
  highlight('const a = 1\n', 'ts', '{1}')
  highlight('const a = 2\n', 'ts', '')
  highlight('const a = 1\n', 'js', '')
  expect(highlighted.count).toBe(4)
})

test('a block in a language added later is highlighted then, not served from its plain-text result', () => {
  const plain = highlight('x = 1\n', 'cl-test-lang', '')
  addLanguages([{ name: 'cl-test-lang', scopeName: 'source.cl-test', patterns: [{ match: 'x', name: 'keyword.cl-test' }], repository: {} } as LanguageRegistration])
  expect(highlight('x = 1\n', 'cl-test-lang', '')).not.toBe(plain)
})

test('a grammar registered later that injects into a language already used: that language\'s blocks are highlighted again', () => {
  addLanguages([{ name: 'cl-host', scopeName: 'source.cl-host', patterns: [], repository: {} } as LanguageRegistration])
  const before = highlight('x\n', 'cl-host', '')
  expect(before).not.toContain('--shiki-light:#CF222E') // nothing coloured: x is plain in the host
  addLanguages([{ name: 'cl-inject', scopeName: 'source.cl-inject', injectTo: ['source.cl-host'], injectionSelector: 'L:source.cl-host', patterns: [{ match: 'x', name: 'keyword.cl' }], repository: {} } as LanguageRegistration])
  expect(highlight('x\n', 'cl-host', '')).not.toBe(before)
})
