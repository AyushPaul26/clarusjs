// JSDoc in a script, as the type checker sees it: the annotations scriptAnnotations() writes into the script.
import { expect, test } from 'vitest'
import { scriptAnnotations } from '../../src/compiler/script.ts'
import { generateTs } from '../../src/check/generate.ts'

const annotate = (code: string) => {
  let out = code
  for (const e of [...scriptAnnotations(code)].reverse()) out = out.slice(0, e.at) + e.text + out.slice(e.at)
  return out
}

test('review (#670): a quoted brace inside a JSDoc type doesn\'t end it', () => {
  expect(annotate("/** @type {'}' | 'x'} */\nlet v = state('x')")).toContain("let v: '}' | 'x' = state('x')")
})

test('review (#670): nested @property paths become nested members', () => {
  const out = annotate('/**\n * @typedef {Object} Config\n * @property {object} options\n * @property {string} options.label\n * @property {number} [options.size]\n * @property {boolean} [on]\n */\nlet c = 1')
  expect(out).toContain('type Config = { options: { label: string; size?: number }; on?: boolean };')
})

test('review (#670): an optional JSDoc parameter ([name]) stays optional; one with a default keeps its default', () => {
  expect(annotate('/** @param {string} [name] */\nfunction greet(name) { return name }')).toContain('function greet(name?: string)')
  expect(annotate("/** @param {string} [name] */\nfunction hi(name = 'x') { return name }")).toContain("function hi(name: string = 'x')")
})

test('review (#670): @returns on an arrow without parentheses is kept', () => {
  expect(annotate('/** @returns {number} */\nconst label = (value) => 1')).toContain('const label = (value: any): number => 1')
  expect(annotate('/** @returns {number} */\nconst label = value => 1')).toContain('const label = (value: any): number => 1')
  expect(annotate('/**\n * @param {string} value\n * @returns {number}\n */\nconst len = value => value.length')).toContain('const len = (value: string): number => value.length')
})

test('review (#670): a JSDoc @import in <script server> reaches the checked file', () => {
  const src = "<script server>\n  /** @import { Item } from './types.ts' */\n  /** @param {Item} item */\n  function show(item) { return item }\n</script>\n<p></p>\n"
  expect(generateTs(src, '/app/a.tscl').code).toContain('import type { Item } from "./types.ts"')
})

test('review (#670): an undeclared middle of a nested path is an object, so its members print', () => {
  const out = annotate('/**\n * @typedef {Object} Config\n * @property {object} options\n * @property {string} options.ui.label\n * @property {number} [options.ui.size]\n */\nlet c = 1')
  expect(out).toContain('type Config = { options: { ui: { label: string; size?: number } } };')
})
