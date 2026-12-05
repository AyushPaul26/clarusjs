// <script lang="ts">: types stripped to spaces, so the JavaScript keeps every position.
import { expect, test } from 'vitest'
import { stripTypes, StripError } from '../../src/compiler/strip-types.ts'

const strip = (code: string) => stripTypes(code).code

test('type-only syntax becomes spaces; the rest, and every position, stays', () => {
  const ts = "let x: number = 1\nfunction f<T>(a?: T, ...r: string[]): T { return a as T }\nconst y = g<string>(x)!\nconst w = <number>x\nconst s = {} satisfies object\nlet z!: string\ninterface I { a: 1 }\ntype K = 2\n"
  const js = strip(ts)
  expect(js).toHaveLength(ts.length)
  expect(js.split('\n').map((l) => l.trimEnd())).toEqual([
    'let x         = 1',
    'function f   (a    , ...r          )    { return a      }',
    'const y = g        (x)',
    'const w =         x',
    'const s = {}',
    'let z',
    '',
    '',
    '',
  ])
  expect(() => new Function(js.replace(/g\(/, '(()=>1)('))).not.toThrow()
})

test('a parenthesized expression keeps its parentheses: (a ?? []) as T[], (a) satisfies T, <T>(a)', () => {
  // Acorn's range for (a ?? []) is a ?? [], without the parentheses: blanking from it to the type took the `)` too.
  const ts = "const a = (b ?? []) as T[]\nconst c = ((d)) satisfies T\nconst e = <T>(f)\nconst g = (h) /* x */ as (A | B)\n"
  const js = strip(ts)
  expect(js).toHaveLength(ts.length)
  expect(js.split('\n').map((l) => l.trimEnd())).toEqual([
    'const a = (b ?? [])',
    'const c = ((d))',
    'const e =    (f)',
    'const g = (h) /* x */',
    '',
  ])
  expect(() => new Function(js)).not.toThrow()
})

test('a line comment in a type ends at any line terminator (\\r, U+2028, U+2029), not only \\n', () => {
  for (const eol of ['\r', '\u2028', '\u2029', '\r\n']) {
    const ts = `const a = <number // note${eol}>(1); const kept = 2\nconst b = (c) as T // why${eol}, d = 3`
    const js = strip(ts)
    expect(js).toHaveLength(ts.length)
    expect(js).toContain('(1); const kept = 2')
    expect(js).toContain(`${eol}, d = 3`)
    expect(() => new Function(js.replace('(c)', '(1)'))).not.toThrow()
  }
})

test('type imports go (and are kept for type checking); value imports stay', () => {
  const out = stripTypes("import type { A } from './a'\nimport { b, type C } from './b'\nexport type { A }\n")
  expect(out.code.split('\n').map((l) => l.trimEnd())).toEqual(['', "import { b         } from './b'", '', ''])
  expect(out.typeImports.map((i) => i.text)).toEqual(["import type { A } from './a'", "import type { C } from './b'"])
})

test('TypeScript that needs generated code is an error at its place', () => {
  for (const [code, what] of [['enum E { A }', /an enum/], ['namespace N { export const a = 1 }', /a namespace/], ['class C { constructor(private a: number) {} }', /class modifiers|parameter property/]] as const) {
    let err: unknown
    try { strip(code) } catch (e) { err = e }
    expect(err).toBeInstanceOf(StripError)
    expect((err as Error).message).toMatch(what)
  }
  expect(() => strip('let x: = 1')).toThrow(/script:/)
})
