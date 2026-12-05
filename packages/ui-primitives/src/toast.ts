// Toasts: short messages any island can send with toast('Saved'); <ui-toast-region> (once, in the layout) shows them.
// The list lives on globalThis, so every island's copy of this module shares it however the bundle is split.

/** A button in a toast. */
export interface ToastAction {
  /** The button's text. */
  label: string
  /** Runs when it's pressed; the toast is dismissed after. */
  onClick: () => void
}
/** A toast in the queue, as toasts() returns it. */
export interface Toast {
  /** Its number, unique in the queue: dismissToast(id). */
  id: number
  /** The text shown (as text, never markup). */
  message: string
  /** A button in the toast; a toast with one stays until dismissed. */
  action?: ToastAction
  /** Milliseconds shown (paused while hovered or focused); Infinity: until dismissed. */
  duration: number
  /** Its kind: styled by data-type, with an icon and the kind in words. */
  type?: 'success' | 'error' | 'info' | 'warning'
  /** false: no icon. */
  icon?: boolean
}
const store: { items: Toast[], listeners: Set<() => void>, next: number } = (globalThis as any).__clToasts ??= { items: [], listeners: new Set(), next: 1 }
const notify = () => { for (const listener of store.listeners) listener() }

/**
 * Show a message for `duration` ms (5000 by default; a toast with an action stays until dismissed, so there's time
 * to reach it), with at most one action. Polite: it never takes focus.
 * @returns its id, for dismissToast()
 */
export function toast(message: string, options: { action?: ToastAction, duration?: number, type?: 'success' | 'error' | 'info' | 'warning', icon?: boolean } = {}): number {
  const id = store.next++
  store.items = [...store.items, { id, message, action: options.action, type: options.type, icon: options.icon, duration: options.duration ?? (options.action ? Infinity : 5000) }]
  notify()
  return id
}

/** Removes a toast now (its action ran, or it was closed). */
export function dismissToast(id: number) {
  store.items = store.items.filter((t) => t.id !== id)
  notify()
}

/** Every toast, oldest first. */
export const toasts = (): Toast[] => store.items

/** Calls `listener` now and on every change; returns how to stop. @param listener */
export function subscribeToasts(listener: () => void) {
  store.listeners.add(listener)
  listener()
  return () => { store.listeners.delete(listener) }
}

/** Removes every toast (tests, or a page that resets). */
export function clearToasts() {
  store.items = []
  notify()
}
