// The navigation menu's context (#683): its id, which names the bar its panels are anchored to.
import { contextKey } from 'clarusjs/runtime'

/** @type {import('clarusjs/runtime').ContextKey<{ id: string }>} */
export const navMenuKey = contextKey('nav-menu')
