// Typed context keys: one name and one type shared by the components that provide a value and those that read it.

/**
 * A context's name, with its value's type (type checking only). Provide with it, `provide(tabs, { value })`, and read
 * with it, `const tabs = context(tabsKey)`; a value of another shape is a type error on either side.
 * @see https://clarusjs.com/guide/context#typed-keys
 */
export type ContextKey<T> = { readonly name: string; /** The value's type, for type checking (never set). */ readonly __clContext?: T }

/**
 * A typed context key, to export from a `.ts` module that the providing and the reading components both import.
 * @example
 * ```ts
 * // src/context.ts
 * import { contextKey } from 'clarusjs/runtime'
 * export const tabsKey = contextKey<{ value: string }>('tabs')
 * ```
 * @see https://clarusjs.com/guide/context#typed-keys
 */
export function contextKey<T>(name: string): ContextKey<T> {
  return { name }
}
