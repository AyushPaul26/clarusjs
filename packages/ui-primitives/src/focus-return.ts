// focusReturn: when a popup, menu or dialog goes, focus goes back to where it was when it opened (its trigger).

/**
 * Remember what has focus now; the returned function puts focus back there, if it's still on the page and focus is in
 * `el` or nowhere (a click elsewhere keeps its own focus).
 * @example
 * @if (open) { <div [use]="focusReturn">…</div> }
 * @see https://clarusjs.com/guide/ui-primitives#focusreturn
 */
export function focusReturn(el: HTMLElement): () => void {
  const before = document.activeElement as HTMLElement | null
  return () => {
    const now = document.activeElement
    if (before?.isConnected && (!now || now === document.body || el.contains(now))) before.focus()
  }
}
