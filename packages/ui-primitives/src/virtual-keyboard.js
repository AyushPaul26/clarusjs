// Virtual keyboard (#690): the on-screen keyboard on phones. Where the browser resizes the page for it (Chrome on
// Android with <meta name="viewport" content="…, interactive-widget=resizes-content">) fixed and 100dvh things
// already move up; Safari on iOS only shrinks the visual viewport, and the keyboard covers what's fixed at the bottom.
// This measures that, the same everywhere. Not in the package's index: import
// '@clarusjs/ui-primitives/virtual-keyboard.js'.

/**
 * Follows the on-screen keyboard: <html> gets --ui-keyboard-inset (the px it covers at the bottom; 0 when it's closed)
 * and data-keyboard while it's open, for styles to lift sheets, toasts and dialogs above it; a focused field it would
 * cover is scrolled into view. Pinch zoom, which also shrinks the visual viewport, isn't taken for a keyboard. Call it
 * once (a layout's island, or [use] on any element).
 * @returns {() => void} Stops it.
 */
export function keyboardInset() {
  const vv = window.visualViewport
  if (!vv) return () => {}
  const root = document.documentElement
  const update = () => {
    const inset = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
    root.style.setProperty('--ui-keyboard-inset', `${inset}px`)
    root.toggleAttribute('data-keyboard', inset > 0)
    const field = /** @type {HTMLElement | null} */ (document.activeElement)
    if (!inset || !field?.matches('input, textarea, select, [contenteditable]')) return
    const r = field.getBoundingClientRect()
    if (r.bottom > vv.offsetTop + vv.height || r.top < vv.offsetTop) field.scrollIntoView({ block: 'center' })
  }
  update()
  vv.addEventListener('resize', update)
  vv.addEventListener('scroll', update)
  return () => {
    vv.removeEventListener('resize', update)
    vv.removeEventListener('scroll', update)
    root.style.removeProperty('--ui-keyboard-inset')
    root.removeAttribute('data-keyboard')
  }
}
