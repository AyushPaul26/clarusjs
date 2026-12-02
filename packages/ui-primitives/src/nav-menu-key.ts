// The navigation menu's context (#683): its id, which names the bar its panels are anchored to.
import { contextKey, type ContextKey } from 'clarusjs/runtime'

/** The navigation menu's context: its id, for the triggers and panels inside it. */
export const navMenuKey: ContextKey<{ id: string }> = contextKey('nav-menu')
