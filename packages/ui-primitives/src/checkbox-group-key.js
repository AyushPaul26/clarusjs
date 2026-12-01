// The checkbox group's context (#674): its name and value, read by each <checkbox-item> as the server renders it.
import { contextKey } from 'clarusjs/runtime'

/** @type {import('clarusjs/runtime').ContextKey<{ name: string; value: readonly string[] }>} */
export const checkboxGroupKey = contextKey('checkbox-group')
