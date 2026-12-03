// Text between tags: the parser takes runs of plain characters at once (a page of highlighted code is millions of
// them), stopping only where something can start: <, {, @, } and /. These pin what text is around those characters.
import { expect, test } from 'vitest'
import { parse } from '../../src/compiler/parse.ts'

type Node = ReturnType<typeof parse>['nodes'][number]
const shape = (nodes: Node[]): unknown[] => nodes.map((n) =>
  n.type === 'text' ? ['text', n.value, n.start]
    : n.type === 'expr' ? ['expr', n.expr, n.start]
      : n.type === 'element' ? [n.tag, shape(n.children)]
        : n.type === 'if' ? ['if', n.branches.map((b) => shape(b.children))]
          : [n.type])

test('@ inside prose is text: mail addresses, handles, a word starting with a directive name', () => {
  expect(shape(parse('<p>mail a@b.com or @someone; @iffy @format @slotted</p>', '/x.tscl').nodes))
    .toEqual([['p', [['text', 'mail a@b.com or @someone; @iffy @format @slotted', 3]]]])
})

test('{, }, / and - in text stay text, with the text starting where it does', () => {
  expect(shape(parse('<code>fn() { return 1/2 } -- a-b</code>', '/x.tscl').nodes))
    .toEqual([['code', [['text', 'fn() { return 1/2 } -- a-b', 6]]]])
})

test('a hole ends the text before it and starts the next', () => {
  expect(shape(parse('<p>a { b {{ x }} c } d</p>', '/x.tscl').nodes))
    .toEqual([['p', [['text', 'a { b ', 3], ['expr', 'x', 9], ['text', ' c } d', 16]]]])
})

test('} ends a block, after the text before it', () => {
  expect(shape(parse('@if (x) {a/b @c}', '/x.tscl').nodes)).toEqual([['if', [[['text', 'a/b @c', 9]]]]])
})

test('an HTML comment joins the text around it; a {{-- comment --}} ends it', () => {
  expect(shape(parse('<p>a <!-- c --> b {{-- gone --}}d</p>', '/x.tscl').nodes))
    .toEqual([['p', [['text', 'a <!-- c --> b ', 3], ['text', 'd', 32]]]])
})

test('directives after text in a long run are still found', () => {
  const long = 'x'.repeat(10_000)
  expect(shape(parse(`<div>${long}@if (y) {z}</div>`, '/x.tscl').nodes))
    .toEqual([['div', [['text', long, 5], ['if', [[['text', 'z', 10_014]]]]]]])
})

// PARSE_TIMING=1: how long a large page of highlighted code takes (a Markdown site's lesson with its project's files).
test.skipIf(!process.env.PARSE_TIMING)('timing: 4 MB of highlighted code', () => {
  const span = '<span style="--shiki-light:#1F2328;--shiki-dark:#E6EDF3">const</span><span style="--shiki-light:#CF222E;--shiki-dark:#FF7B72"> value = a / b;</span>'
  const page = `<pre><code>${`<span class="line">${span.repeat(4)}</span>\n`.repeat(7000)}</code></pre>`
  parse(page, '/x.tscl')
  const t = performance.now()
  for (let k = 0; k < 5; k++) parse(page, '/x.tscl')
  console.log(`parse ${(page.length / 1e6).toFixed(1)} MB: ${((performance.now() - t) / 5).toFixed(0)} ms`)
})
