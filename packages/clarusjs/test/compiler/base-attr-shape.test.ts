// #659: under a base, a URL attribute's IR node keeps its shape ({ parts } or { expr }); the base is a field of its own,
// as for spreads, so nothing reading the IR depends on whether there's a base. Output is unchanged (fixtures, base tests).
import { expect, test } from 'vitest'
import { parse } from '../../src/compiler/parse.ts'
import { lower } from '../../src/compiler/ir.ts'

const attrs = (source: string, base?: string) => {
  const ir = lower(parse(source, 'a.tscl'), 'a.tscl', source, base ? { base } : {})
  const out: unknown[] = []
  const walk = (nodes: unknown[]) => { for (const n of nodes as { kind: string; children?: unknown[]; name?: string }[]) { if (n.kind === 'attr' && n.name !== '...') out.push(n); for (const k of Object.values(n)) if (Array.isArray(k)) walk(k) } }
  walk(ir.nodes as unknown[])
  return out as { name: string; value: unknown; base?: string }[]
}

test('an interpolated or bound URL attribute has the same value with a base, plus the base', () => {
  const src = '<script>\n  let slug = state("x")\n</script>\n<a href="/posts/{{ slug }}">a</a><a [href]="\'/b/\' + slug">b</a><b [title]="slug">t</b>\n'
  const plain = attrs(src)
  const based = attrs(src, '/docs/')
  expect(based.map((a) => a.value)).toEqual(plain.map((a) => a.value))
  expect(based.map((a) => a.base)).toEqual(['/docs/', '/docs/', undefined]) // title isn't a URL attribute
  expect(plain.every((a) => a.base === undefined)).toBe(true)
})
