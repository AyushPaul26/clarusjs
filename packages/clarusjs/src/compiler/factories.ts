// A component's API declared in <script lang="ts"> with three factories, each one concern:
//   const props = props<Props>(() => ({ age: 0 }))   inputs: one per member of Props (type, JSDoc), defaults by callback
//   let open = model<boolean>(() => false)            a two-way input named like the variable
//   const emit = events<{ pick: string }>()           events: one per member
//   const theme = context(themeKey, () => fallback)    a context, through a public typed key (contextKey<T>(name, { public: true }))
// They become the same declarations @input, @model and @event make, so everything after the parser is unchanged. The
// statements themselves are turned to spaces (the parser emits what they stand for). Positions are into the script.
import { Parser } from 'acorn'
import { tsPlugin } from '@sveltejs/acorn-typescript'
import { StripError } from './strip-types.ts'

type N = { type: string; start: number; end: number; [k: string]: any }
const TS = Parser.extend(tsPlugin() as never)

export type FactoryInput = { name: string; type: string; nameStart: number; typeStart: number; default?: string; /** The default as written (TypeScript), for type checking. */ defaultTs?: string; defaultStart?: number; model?: true; optional?: true; doc?: string; start: number }
export type FactoryEvent = { name: string; type: string; nameStart: number; typeStart: number; start: number }
export type FactoryContext = Omit<FactoryInput, 'model'> & { key?: string }
export type Factories = { inputs: FactoryInput[]; events: FactoryEvent[]; contexts: FactoryContext[]; props?: { name: string; keys: string[] }; blank: [number, number][]; /** The names their arguments use at runtime (a key, a default's import): not type members. */ refs: string[] }

/** The names an expression reads (not property names, object keys, or what's inside a type). */
function identifiers(n: N | null | undefined): string[] {
  if (!n || typeof n !== 'object' || typeof n.type !== 'string') return []
  // an assertion wraps a runtime expression (size as number, x!, y satisfies T, <T>z): follow it; other TS nodes are types
  if (['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'].includes(n.type)) return identifiers(n.expression)
  if (n.type.startsWith('TS')) return []
  if (n.type === 'Identifier') return [n.name]
  const out: string[] = []
  for (const [k, v] of Object.entries(n)) {
    if (k === 'loc' || k === 'typeAnnotation' || k === 'typeArguments' || k === 'typeParameters' || k === 'returnType') continue
    if (n.type === 'MemberExpression' && k === 'property' && !n.computed) continue
    if (n.type === 'Property' && k === 'key' && !n.computed) continue
    for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c === 'object') out.push(...identifiers(c as N))
  }
  return out
}

/** The factories in `code` (TypeScript, as written). */
export function factories(code: string, js: string = code): Factories {
  const comments: { text: string; end: number }[] = []
  const ast = TS.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, onComment: (block: boolean, text: string, _s: number, end: number) => { if (block && text.startsWith('*')) comments.push({ text: `/*${text}*/`, end }) } } as never) as unknown as N
  const docBefore = (start: number) => {
    let found: string | undefined
    for (const c of comments) if (c.end <= start) found = /\S/.test(code.slice(c.end, start)) ? undefined : c.text
    return found
  }
  const out: Factories = { inputs: [], events: [], contexts: [], blank: [], refs: [] }
  const body = ast.body as N[]
  let seenProps = false
  const imported = new Set(body.filter((s) => s.type === 'ImportDeclaration').flatMap((s) => (s.specifiers as N[]).map((x) => x.local.name as string)))
  const fail = (message: string, at: number): never => { throw new StripError(message, at) }
  // The members of a type the compiler can read: written inline, or an interface / object type alias in this script.
  const members = (t: N | undefined, what: string): N[] => {
    if (!t) return fail(`${what}<T>() needs its type: ${what}<{ … }>(), or the name of an interface in this script`, 0)
    if (t.type === 'TSTypeLiteral') return t.members
    if (t.type === 'TSTypeReference' && t.typeName.type === 'Identifier') {
      const generic = () => fail(`${what}<${t.typeName.name}<…>>(): a generic type isn't read (its members would name its parameters); write the members here, or declare a non-generic interface`, t.start)
      if (t.typeArguments?.params?.length || t.typeParameters?.params?.length) generic()
      for (const s of body) {
        const d = s.type === 'ExportNamedDeclaration' && s.declaration ? s.declaration : s
        if ((d.type === 'TSInterfaceDeclaration' || d.type === 'TSTypeAliasDeclaration') && d.id.name === t.typeName.name && d.typeParameters?.params?.length) generic()
        if (d.type === 'TSInterfaceDeclaration' && d.id.name === t.typeName.name) {
          if (d.extends?.length) fail(`${what}<${d.id.name}>(): an interface that extends another isn't read (write its members here)`, d.start)
          return d.body.body
        }
        if (d.type === 'TSTypeAliasDeclaration' && d.id.name === t.typeName.name && d.typeAnnotation.type === 'TSTypeLiteral') return d.typeAnnotation.members
      }
    }
    return fail(`${what}<T>(): the compiler reads T's members, so T is written here (${what}<{ … }>()) or declared in this script as an interface or object type, not imported`, t.start)
  }
  const named = (m: N, what: string) => {
    if (m.type !== 'TSPropertySignature' || m.computed || !(m.key.type === 'Identifier' || (m.key.type === 'Literal' && typeof m.key.value === 'string'))) fail(`${what}: each member is a name and its type (name: Type)`, m.start)
    const type = m.typeAnnotation?.typeAnnotation as N | undefined
    return { name: String(m.key.name ?? m.key.value), nameStart: m.key.start, type: type ? code.slice(type.start, type.end) : 'any', typeStart: type?.start ?? m.key.start }
  }
  // () => value, or () => ({ … }): the value's source text.
  const returned = (fn: N | undefined, what: string): N | undefined => {
    if (!fn) return undefined
    if (fn.type !== 'ArrowFunctionExpression' || fn.params.length || fn.body.type === 'BlockStatement') fail(`${what}: the default is a function returning it, () => value`, fn.start)
    return fn.body
  }
  for (const stmt of body) {
    if (stmt.type !== 'VariableDeclaration') continue
    const d = stmt.declarations[0] as N
    const call = d?.init as N | undefined
    if (!call || call.type !== 'CallExpression' || call.callee.type !== 'Identifier' || !['props', 'model', 'events', 'context'].includes(call.callee.name)) continue
    const kind = call.callee.name as 'props' | 'model' | 'events' | 'context'
    if (stmt.declarations.length > 1) fail(`${kind}(): one declaration per statement`, stmt.start)
    const t = (call.typeArguments ?? call.typeParameters)?.params?.[0] as N | undefined
    out.blank.push([stmt.start, stmt.end])
    for (const arg of call.arguments as N[]) out.refs.push(...identifiers(arg))
    if (kind === 'props') {
      // const props = props<T>() (read props.name), or const { name, size = 'sm' } = props<T>() (read name: the compiler
      // binds it, reactive, as it does an @input's name)
      const pattern = d.id.type === 'ObjectPattern' ? (d.id as N) : undefined
      if (d.id.type !== 'Identifier' && !pattern) fail('props(): const props = props<Props>(…) and read props.name, or const { name } = props<Props>(…)', d.id.start)
      if (seenProps) fail('props(): one per component', stmt.start)
      seenProps = true
      const defaults = returned(call.arguments[0], 'props()')
      if (defaults && defaults.type !== 'ObjectExpression') fail('props(): the defaults are an object, () => ({ name: value })', defaults.start)
      const given = new Map<string, N>()
      for (const p of (defaults?.properties ?? []) as N[]) {
        if (p.type !== 'Property' || p.computed || p.key.type !== 'Identifier') fail('props(): each default is name: value', p.start)
        given.set(p.key.name, p.value)
      }
      // the pattern's names, each a prop by its own name, with an optional default (= value)
      const bound = new Map<string, N | undefined>()
      for (const p of (pattern?.properties ?? []) as N[]) {
        if (p.type === 'RestElement') fail('props(): a ...rest element isn\'t supported: name each prop, or read props.name from const props = props<T>()', p.start)
        const local = p.value.type === 'AssignmentPattern' ? p.value.left : p.value
        if (p.computed || p.key.type !== 'Identifier' || local.type !== 'Identifier' || local.name !== p.key.name) fail(`props(): a prop is read by its own name; renaming it (${code.slice(p.start, p.end)}) isn't supported`, p.start)
        if (p.value.type === 'AssignmentPattern' && given.has(p.key.name)) fail(`props(): "${p.key.name}" has a default twice (in the pattern and in the callback): keep one`, p.value.right.start)
        bound.set(p.key.name, p.value.type === 'AssignmentPattern' ? p.value.right : undefined)
      }
      // In the pattern's order (a default may read an earlier name, as in JavaScript), then the type's other members
      const order = [...bound.keys()]
      const rank = (m: N) => { const i = order.indexOf(named(m, 'props').name); return i === -1 ? order.length : i }
      const list = [...members(t, 'props')].sort((a, b) => rank(a) - rank(b)) // stable: the rest keep the type's order
      const keys = new Set(list.map((m) => named(m, 'props').name))
      for (const [name] of bound) if (!keys.has(name)) fail(`props(): "${name}" isn't a prop`, (pattern!.properties as N[]).find((p) => p.key?.name === name)!.start)
      for (const m of list) {
        const decl = named(m, 'props')
        const value = given.get(decl.name) ?? bound.get(decl.name)
        if (value && !m.optional) fail(`props(): "${decl.name}" is required, so it takes no default (make it optional: ${decl.name}?:)`, value.start)
        given.delete(decl.name)
        const doc = docBefore(m.start)
        out.inputs.push({ ...decl, start: m.start, ...(value ? { default: js.slice(value.start, value.end).trim(), defaultTs: code.slice(value.start, value.end), defaultStart: value.start } : m.optional ? { optional: true as const } : {}), ...(doc ? { doc } : {}) })
      }
      for (const [name, value] of given) fail(`props(): "${name}" isn't a prop`, value.start)
      if (!pattern) out.props = { name: d.id.name, keys: [...keys] }
    } else if (kind === 'model') {
      if (stmt.kind !== 'let' || d.id.type !== 'Identifier') fail('model(): let name = model<Type>(() => default); the variable is the model, written to update the parent', stmt.start)
      const value = returned(call.arguments[0], 'model()')
      const doc = docBefore(stmt.start)
      out.inputs.push({ name: d.id.name, nameStart: d.id.start, type: t ? code.slice(t.start, t.end) : 'any', typeStart: t?.start ?? d.id.start, start: stmt.start, model: true, ...(value ? { default: js.slice(value.start, value.end).trim(), defaultTs: code.slice(value.start, value.end), defaultStart: value.start } : {}), ...(doc ? { doc } : {}) })
    } else if (kind === 'context') {
      if (stmt.kind !== 'const' || d.id.type !== 'Identifier') fail('context(): const name = context<Type>(() => fallback), or context(key, () => fallback)', stmt.start)
      // context(tabsKey, …): a typed key (an imported name, or a.b); context<T>(…): the variable's name is the context's
      const [first, second] = call.arguments as N[]
      const keyed = first && (first.type === 'Identifier' || first.type === 'MemberExpression')
      // A script makes an island, whose context is written into the page: only through a key made public for that.
      // An imported key (or a.b on an imported namespace): the lookup runs before the script, where a local isn't set yet.
      // keys.themeKey or keys['themeKey']; keys[which] would read a script variable before the script runs
      const root = (n: N): N | undefined => (n.type !== 'MemberExpression' ? n : n.computed && !(n.property.type === 'Literal' && typeof n.property.value === 'string') ? undefined : root(n.object))
      if (keyed && !imported.has(root(first)?.name)) fail(`context(${code.slice(first.start, first.end)}): the key is imported from a .ts module (it's read before this script runs), e.g. import { themeKey } from './context.ts'`, first.start)
      if (!keyed) fail("context() reads through a typed key: context(themeKey, () => fallback), with themeKey = contextKey<T>('theme', { public: true }) in a .ts module (an island's context is written into the page, so the key says it may be)", call.start)
      const value = returned(keyed ? second : first, 'context()')
      const doc = docBefore(stmt.start)
      out.contexts.push({ name: d.id.name, nameStart: d.id.start, type: keyed ? `__cl_ContextOf<typeof ${code.slice(first.start, first.end)}>` : t ? code.slice(t.start, t.end) : 'any', typeStart: keyed ? first.start : t?.start ?? d.id.start, start: stmt.start, ...(keyed ? { key: code.slice(first.start, first.end) } : {}), ...(value ? { default: js.slice(value.start, value.end).trim(), defaultTs: code.slice(value.start, value.end), defaultStart: value.start } : {}), ...(doc ? { doc } : {}) })
    } else {
      if (d.id.type !== 'Identifier' || d.id.name !== 'emit') fail('events(): const emit = events<{ name: Type }>(), then emit(\'name\', value)', d.id.start)
      for (const m of members(t, 'events')) out.events.push({ ...named(m, 'events'), start: m.start })
    }
  }
  return out
}
