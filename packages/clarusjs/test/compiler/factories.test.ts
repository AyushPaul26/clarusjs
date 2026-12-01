// props()/model()/events() in <script lang="ts">: a component's API declared in its script. They become the declarations
// @input, @model and @event make, so they render, attach and type-check the same way.
import { expect, test } from 'vitest'
import { compile, parse } from '../../src/compiler/index.ts'
import { importCode } from '../helpers.ts'

const card = `<script lang="ts">
  interface Props {
    /** The person's name. */
    name: string
    /** Age in years. */
    age?: number
    tags?: string[]
  }
  const props = props<Props>(() => ({ age: 0, tags: [] }))
  /** Whether the details show. */
  let open = model<boolean>(() => false)
  const emit = events<{ pick: string; close: void }>()
  const label = () => props.name + ' (' + props.age + ')'
</script>
<button (click)="open = !open; emit('pick', props.name)">{{ label() }} {{ props.tags.length }}</button>
`

test('they declare what @input, @model and @event declare, with types, defaults and docs', () => {
  const p = parse(card, 'card.tscl')
  expect(p.inputs.map((i) => [i.name, i.type, i.default, i.model ?? false, i.doc])).toEqual([
    ['name', 'string', undefined, false, "/** The person's name. */"],
    ['age', 'number', '0', false, '/** Age in years. */'],
    ['tags', 'string[]', '[]', false, undefined],
    ['open', 'boolean', 'false', true, '/** Whether the details show. */'],
  ])
  expect(p.events.map((e) => [e.name, e.type])).toEqual([['pick', 'string'], ['close', 'void']])
  expect(p.props).toEqual({ name: 'props', keys: ['name', 'age', 'tags'] })
  expect(p.script!.code).not.toMatch(/props<|model<|events</) // the statements are spaces
})

test('the server renders props.name, with defaults; the client reads props through getters (reactive)', async () => {
  const server = compile(card, { file: 'card.tscl', target: 'server', clientUrl: '/card.js' }).code
  const html = await (await importCode(server, 'factories-card')).render({ name: 'Ada' })
  expect(html).toContain('Ada (0)<!--]--> <!--[1-->0<!--]-->') // props.tags.length is a reactive hole too
  const client = compile(card, { file: 'card.tscl', target: 'client' }).code
  expect(client).toContain('const props = { get name() { return name.get() }, get age() { return age.get() }, get tags() { return tags.get() } }')
  expect(client).toContain('__cl_modelInput(__cl_root, "open"')
  expect(client).toContain('__cl_declare(__cl_root, ["pick","close"])')
})

test('mistakes are errors at their place', () => {
  const at = (script: string) => { try { compile(`<script lang="ts">\n${script}\n</script>\n<p></p>`, { file: 'a.tscl', target: 'client' }); return 'compiled' } catch (e) { return (e as Error).message } }
  expect(at('  const props = props<{ name: string }>(() => ({ name: "x" }))')).toMatch(/a\.tscl:2:\d+ props\(\): "name" is required, so it takes no default/)
  expect(at('  const props = props<{ name?: string }>(() => ({ nmae: "x" }))')).toMatch(/props\(\): "nmae" isn't a prop/)
  expect(at("  import type { P } from './p.ts'\n  const props = props<P>()")).toMatch(/a\.tscl:3:\d+ props<T>\(\): the compiler reads T's members/)
  expect(at('  const open = model<boolean>()')).toMatch(/model\(\): let name = model/)
  expect(at('  const send = events<{ a: 1 }>()')).toMatch(/events\(\): const emit = events/)
})

test('lint: a prop read as props.name is used; one never read is reported as a prop', async () => {
  const { lint } = await import('../../src/compiler/lint.ts')
  const src = '<script lang="ts">\n  const props = props<{ name?: string; spare?: number }>(() => ({ name: "x" }))\n</script>\n<p>{{ props.name }}</p>\n'
  expect(lint(src, 'a.tscl').filter((m) => m.rule === 'unused-input').map((m) => m.message)).toEqual(['prop spare is never used'])
  const passedOn = '<script lang="ts">\n  const props = props<{ name?: string; spare?: number }>()\n  const all = () => ({ ...props })\n</script>\n<p>{{ all() }}</p>\n'
  expect(lint(passedOn, 'a.tscl').filter((m) => m.rule === 'unused-input')).toEqual([])
})

test('context(): an island reads context through a public key; the value at render travels with its props', async () => {
  const keys = 'export const themeKey = { name: "theme", public: true }\nexport const secretKey = { name: "secret" }\n'
  const reader = `<script lang="ts">
  import { themeKey } from './keys.ts'
  const theme = context(themeKey, () => 'light')
  let n = state(0)
</script>
<p>{{ theme }} {{ n }}</p>
`
  const deps = { './keys.ts': keys }
  const server = compile(reader, { file: 'reader.tscl', target: 'server', clientUrl: '/r.js' }).code
  const r = await importCode(server, 'cx-reader', deps)
  const provided = await r.render({}, undefined, { cx: { theme: 'dark' } })
  expect(provided).toContain('dark')
  expect(provided).toMatch(/p="[^"]*__cl_cx[^"]*theme[^"]*dark/) // sent with its props
  expect(await r.render({})).toContain('light') // nothing provided: the fallback
  const client = compile(reader, { file: 'reader.tscl', target: 'client' }).code
  expect(client).toContain('const __cl_cx = __cl_props.__cl_cx')
  expect(client).toContain('__cl_cx[themeKey.name]')
  // a key that isn't public: rendering the island refuses to write the value into the page
  const secret = compile(reader.replace(/themeKey/g, 'secretKey'), { file: 'secret.tscl', target: 'server', clientUrl: '/s.js' }).code
  await expect((async () => (await importCode(secret, 'cx-secret', deps)).render({}, undefined, { cx: { secret: 'x' } }))()).rejects.toThrow(/<secret> is an island and reads context "secret" through a key that isn't public/)
})

test('option 1: an island reading context by name, or context() without a key, is a build error that says how', () => {
  const at = (src: string) => { try { compile(src, { file: 'a.tscl', target: 'client' }); return 'compiled' } catch (e) { return (e as Error).message } }
  expect(at('@context tabs: string\n<script>\n  let n = state(0)\n</script>\n<p>{{ tabs }}</p>')).toMatch(/a\.tscl:1:1 context "tabs" is read in an island.*contextKey<T>\('tabs', \{ public: true \}\)/)
  expect(at('<script lang="ts">\n  const tabs = context<string>(() => "")\n</script>\n<p></p>')).toMatch(/a\.tscl:2:\d+ context\(\) reads through a typed key/)
  expect(at('@context tabs: string\n<p>{{ tabs }}</p>')).toBe('compiled') // no script: not in the page, any context
})

test('provide(key, value) with a typed key; a context() without a fallback and no provider is a clear error', async () => {
  const provider = `<script lang="ts">\n  import { themeKey } from './keys.ts'\n  provide(themeKey, 'dark')\n  let n = state(0)\n</script>\n<slot />\n`
  const code = compile(provider, { file: 'p.tscl', target: 'server', clientUrl: '/p.js' }).code
  expect(code).toMatch(/provide\(themeKey, \(\) => \('dark'\)\)/)
  expect(code).toContain("typeof k === 'string' ? k : k.name")
  const strict = compile('<script lang="ts">\n  import { tabsKey } from \'./keys.ts\'\n  const tabs = context(tabsKey)\n  let n = state(0)\n</script>\n<p>{{ tabs.value }}</p>\n', { file: 'strict.tscl', target: 'server', clientUrl: '/s.js' }).code
  await expect((async () => (await importCode(strict, 'cx-strict', { './keys.ts': 'export const tabsKey = { name: "tabs", public: true }\n' })).render({}))()).rejects.toThrow(/<strict> reads context "tabs", which no component around it provides/)
})
