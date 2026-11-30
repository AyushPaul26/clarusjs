// JSDoc types in a <script> (JavaScript), for type checking, which reads it as TypeScript where JSDoc types don't count.

/** The balanced `{type}` at `from`. */
function braced(text: string, from: number): { type: string; end: number } | undefined {
  const open = text.indexOf('{', from)
  if (open === -1 || /\S/.test(text.slice(from, open))) return undefined
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++
    else if (text[i] === '}' && --depth === 0) return { type: text.slice(open + 1, i).replace(/^\s*\*\s?/gm, ' ').trim(), end: i + 1 }
  }
  return undefined
}

/** A JSDoc type as TypeScript (`*`, `?T`, `Array.<T>`). ponytail: Closure's `function(a): b` and `!T` stay as written. */
export function tsType(type: string): string {
  let t = type.trim()
  if (t === '*' || t === '?') return 'any'
  if (t.startsWith('?')) return `(${tsType(t.slice(1))}) | null`
  t = t.replace(/\bArray\.</g, 'Array<').replace(/\bObject\.</g, 'Record<')
  return t
}

type Tag = { tag: string; type?: string; name?: string; optional?: boolean }

/** A doc comment's tags: {type}, then a name (`[name]`: optional). */
export function tags(comment: string): Tag[] {
  const out: Tag[] = []
  for (const m of comment.matchAll(/@([a-zA-Z]+)/g)) {
    const tag: Tag = { tag: m[1]! }
    let at = m.index! + m[0].length
    const b = braced(comment, at)
    if (b) { tag.type = tsType(b.type); at = b.end }
    const name = /^\s+(\[\s*([\w$.]+)(?:\s*=[^\]]*)?\]|[\w$.]+)/.exec(comment.slice(at))
    if (name) {
      tag.optional = name[1]!.startsWith('[')
      tag.name = name[2] ?? name[1]
    }
    out.push(tag)
  }
  return out
}

/** `@typedef` (with `@property`) → `type Name = …;`. */
export function typedefs(comment: string): string {
  const all = tags(comment)
  return all.map((t, i) => {
    if (t.tag !== 'typedef' || !t.name) return ''
    let type = t.type ?? 'any'
    const props: string[] = []
    for (const p of all.slice(i + 1)) {
      if (p.tag === 'typedef') break
      if ((p.tag === 'property' || p.tag === 'prop') && p.name && p.type) props.push(`${p.name}${p.optional ? '?' : ''}: ${p.type}`)
    }
    if (props.length && /^(Object|object)$/.test(type)) type = `{ ${props.join('; ')} }`
    return `type ${t.name} = ${type};`
  }).join(' ')
}

/** `@import { A } from './x'` → `import type { A } from "./x"`, for the file's top (generics keep their parameters). */
export function jsdocImports(comment: string): string[] {
  return [...comment.matchAll(/@import\s+(\{[^}]*\}|\*\s+as\s+[\w$]+|[\w$]+)\s+from\s+(['"])(.+?)\2/g)].map((m) => `import type ${m[1]!.trim()} from ${JSON.stringify(m[3])}`)
}
