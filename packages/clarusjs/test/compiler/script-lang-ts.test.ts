// <script lang="ts">: TypeScript in a component's script. The compiler reads it with its types turned to spaces, so the
// output is JavaScript and every error keeps its place; type checking reads it as written.
import { expect, test } from 'vitest'
import { compile } from '../../src/compiler/index.ts'
import { importCode } from '../helpers.ts'

const src = `<script lang="ts">
  import type { Item } from './types.ts'
  interface Row { id: number; label: string }
  let rows = state<Row[]>([])
  const total = derived((): number => rows.length)
  function add(label: string): void {
    rows = [...rows, { id: rows.length, label } as Row]
  }
</script>
<button (click)="add('x')">{{ total }}</button>
`

test('a TypeScript script compiles to JavaScript: no types in the output, and it renders', async () => {
  const server = compile(src, { file: 'list.tscl', target: 'server', clientUrl: '/list.js' }).code
  const client = compile(src, { file: 'list.tscl', target: 'client' }).code
  for (const code of [server, client]) {
    expect(code).not.toMatch(/: number|: void|: string|interface Row|import type|<Row\\[\\]>| as Row/)
    expect(code).not.toContain('./types.ts') // a type-only import never reaches the browser
  }
  const mod = await importCode(server, 'lang-ts')
  expect(await mod.render({})).toContain('-->0<!--]--></button>')
})

test('a TypeScript error, and syntax that needs generated code, point at their place', () => {
  expect(() => compile('<script lang="ts">\n  let x: = 1\n</script>\n<p></p>', { file: 'a.tscl', target: 'client' })).toThrow(/a\.tscl:2:\d+ script:/)
  expect(() => compile('<script lang="ts">\n  enum E { A }\n</script>\n<p></p>', { file: 'a.tscl', target: 'client' })).toThrow(/a\.tscl:2:3 .*an enum/)
  expect(() => compile('<script lang="js">\n</script>\n<p></p>', { file: 'a.tscl', target: 'client' })).toThrow(/<script lang> takes "ts"/)
})

test('without lang, a script is JavaScript as before: TypeScript syntax is still the named error', () => {
  expect(() => compile('<script>\n  let x: number = 1\n</script>\n<p></p>', { file: 'a.tscl', target: 'client' })).toThrow(/TypeScript syntax in a <script>.*lang="ts"|TypeScript syntax in a <script>/)
})
