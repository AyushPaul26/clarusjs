// effect() in a <script> needs no import, like state() and derived(): it's the runtime's effect() on both sides, so it
// keeps its contract (it runs on the server too, once, when the script runs). An explicit import still works.
import { expect, test } from 'vitest'
import { compile } from '../../src/compiler/index.ts'
import { generateTs } from '../../src/check/generate.ts'
import { importCode } from '../helpers.ts'

const island = (head = '', fn = '') => `<script>\n${head}  let n = state(0)\n${fn}  function wire(el) { return effect(() => { el.textContent = String(n) }) }\n</script>\n<p [use]="wire" (click)="n++">x</p>\n`
const firstLine = (code: string) => code.split('\n')[0]!

test('a script that calls effect() without importing it gets it from the runtime', () => {
  const client = compile(island(), { file: 'a.tscl', target: 'client' }).code
  expect(firstLine(client)).toMatch(/^import \{ state, effect, /)
  // Imported by the script itself: once, as written
  const own = compile(island("  import { effect } from 'clarusjs/runtime'\n"), { file: 'a.tscl', target: 'client' }).code
  expect(own.match(/\beffect\b(?=[,} ])/g)?.length).toBeGreaterThan(0)
  expect(firstLine(own)).not.toMatch(/\beffect\b/)
  expect(own).toContain("import { effect } from 'clarusjs/runtime'")
  // A function of its own named effect: that one
  expect(firstLine(compile(island('', '  function effect(f) { return f }\n'), { file: 'a.tscl', target: 'client' }).code)).not.toMatch(/\beffect\b/)
})

test('on the server it runs once, as an imported effect() does: what it sets is in the page', async () => {
  const src = '<script>\n  let n = state(1)\n  effect(() => { n = n + 1 })\n</script>\n<p (click)="n++">{{ n }}</p>\n'
  const server = await importCode(compile(src, { file: 'b.tscl', target: 'server', clientUrl: '/b.js' }).code, 'auto-effect')
  expect(await server.render({})).toContain('>2<')
  const imported = await importCode(compile(src.replace('<script>\n', "<script>\n  import { effect } from 'clarusjs/runtime'\n"), { file: 'c.tscl', target: 'server', clientUrl: '/c.js' }).code, 'auto-effect-imported')
  expect(await imported.render({})).toContain('>2<') // the same as written out
})

test('the type checker declares effect() only where the script doesn\'t import it', () => {
  expect(generateTs(island(), 'a.tscl').code).toContain('declare function effect(')
  expect(generateTs(island("  import { effect } from 'clarusjs/runtime'\n"), 'a.tscl').code).not.toContain('declare function effect(')
})
