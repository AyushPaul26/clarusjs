// The checkbox group's context (#674): its name and value, read by each <checkbox-item> as the server renders it.
import { contextKey, type ContextKey } from 'clarusjs/runtime'

/** The checkbox group's context: its name and checked values, for the checkboxes inside it. */
export const checkboxGroupKey: ContextKey<{ name: string; value: readonly string[] }> = contextKey('checkbox-group')
