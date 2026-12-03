// A store's signals hover by name (Signal<T>, ReadSignal<T>), as Vue's refs show Ref<T>, not as { get(): T; … }.
import ts from 'typescript6'
import { resolve } from 'node:path'
import { expect, test, vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000 })

const signals = resolve(import.meta.dirname, '../../src/runtime/signals.ts')
const context = resolve(import.meta.dirname, '../../src/runtime/context.ts')
const store = `import { derived, shared, state } from ${JSON.stringify(signals)}
export const items = state<string[]>([])
export const mine = shared(items)
export const count = derived(() => items.get().length)
import { contextKey } from ${JSON.stringify(context)}
export const tabsKey = contextKey<{ value: string }>('tabs')
export const themeKey = contextKey<'light' | 'dark'>('theme', { public: true })
`

function hover(name: string): string {
  const files = new Map([['/app/store.ts', store]])
  const host: ts.LanguageServiceHost = {
    getScriptFileNames: () => ['/app/store.ts'],
    getScriptVersion: () => '1',
    getScriptSnapshot: (f) => { const t = files.get(f) ?? ts.sys.readFile(f); return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t) },
    getCurrentDirectory: () => '/app',
    getCompilationSettings: () => ({ strict: true, target: ts.ScriptTarget.ES2023, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'], types: [], module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, allowImportingTsExtensions: true, noEmit: true }),
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: (f) => files.has(f) || ts.sys.fileExists(f),
    readFile: (f) => files.get(f) ?? ts.sys.readFile(f),
  }
  const info = ts.createLanguageService(host).getQuickInfoAtPosition('/app/store.ts', store.indexOf(name))
  return ts.displayPartsToString(info?.displayParts)
}

test('a state and a shared store are Signal<T> on hover, a derived value ReadSignal<T>', () => {
  expect(hover('items')).toBe('const items: Signal<string[]>')
  expect(hover('mine')).toBe('const mine: Signal<string[]>')
  expect(hover('count')).toBe('const count: ReadSignal<number>')
})

test('a context key is ContextKey<T> on hover, a public one PublicContextKey<T>', () => {
  expect(hover('tabsKey')).toBe('const tabsKey: ContextKey<{\n    value: string;\n}>')
  expect(hover('themeKey')).toBe('const themeKey: PublicContextKey<"light" | "dark">')
})
