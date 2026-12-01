// Virtual list (#687): a long list renders only the rows in view. This works out which rows those are; the app renders
// that slice with @for and pads the list by the space before and after it. Not in the package's index: import
// '@clarusjs/ui-primitives/virtual-list.js'.
import { effect } from 'clarusjs/runtime'

/** @typedef {{ start: number; end: number; before: number; after: number }} Range */

/**
 * @typedef {object} VirtualListOptions
 * @property {() => number} count How many rows (read in an effect: a signal read here updates the range).
 * @property {(range: Range) => void} onRange The rows to render, start to end (exclusive), and the px before and after.
 * @property {number} [size] A row's height until it's measured, in px. Default 40.
 * @property {number} [overscan] Rows rendered past each edge. Default 4.
 */

/**
 * `viewport` scrolls; inside it, rows carry data-index (their index in the whole list) and are measured as they render,
 * so rows of different heights work. ↑ ↓ PageUp PageDown Home End move focus by row (rows need tabindex="-1"),
 * scrolling the next one into view; a focused row scrolled out of the range hands focus to the viewport.
 * @param {HTMLElement} viewport
 * @param {VirtualListOptions} options
 * @returns {() => void} Stops it.
 */
export function virtualList(viewport, options) {
  const { count, onRange, size = 40, overscan = 4 } = options
  /** @type {Map<number, number>} */
  const sizes = new Map()
  /** @param {number} i */
  const at = (i) => sizes.get(i) ?? size
  // ponytail: sums rows from the top on each update (O(n)); a prefix-sum tree if lists reach hundreds of thousands
  /** @param {number} a @param {number} b */
  const sum = (a, b) => { let y = 0; for (let i = a; i < b; i++) y += at(i); return y }
  let n = 0, key = '', focused = -1
  const update = () => {
    const top = viewport.scrollTop, bottom = top + viewport.clientHeight
    let first = 0, y = 0
    while (first < n && y + at(first) <= top) y += at(first++)
    let last = first
    while (last < n && y < bottom) y += at(last++)
    const start = Math.max(0, first - overscan), end = Math.min(n, last + overscan)
    const range = { start, end, before: sum(0, start), after: sum(end, n) }
    const now = Object.values(range).join()
    if (now === key) return
    key = now
    if (focused >= 0 && (focused < start || focused >= end) && viewport.contains(document.activeElement)) viewport.focus({ preventScroll: true })
    onRange(range)
    // The rows it renders, measured once they're in
    requestAnimationFrame(() => { for (const row of viewport.querySelectorAll('[data-index]')) measure.observe(row) })
  }
  const measure = new ResizeObserver((entries) => {
    for (const e of entries) { const row = /** @type {HTMLElement} */ (e.target); if (row.offsetHeight) sizes.set(Number(row.dataset.index), row.offsetHeight) }
    update()
  })
  const stop = effect(() => { n = count(); update() })
  const STEP = /** @type {Record<string, (i: number, page: number) => number>} */ ({
    ArrowDown: (i) => i + 1, ArrowUp: (i) => i - 1, PageDown: (i, p) => i + p, PageUp: (i, p) => i - p, Home: () => 0, End: () => n - 1,
  })
  /** @param {KeyboardEvent} event */
  const key_ = (event) => {
    const step = STEP[event.key]
    if (!step || !n) return
    event.preventDefault()
    const row = /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest('[data-index]'))
    const i = Math.max(0, Math.min(n - 1, step(row ? Number(row.dataset.index) : focused, Math.max(1, Math.floor(viewport.clientHeight / size)))))
    const y = sum(0, i)
    if (y < viewport.scrollTop) viewport.scrollTop = y
    else if (y + at(i) > viewport.scrollTop + viewport.clientHeight) viewport.scrollTop = y + at(i) - viewport.clientHeight
    focused = i
    update()
    requestAnimationFrame(() => /** @type {HTMLElement | null} */ (viewport.querySelector(`[data-index="${i}"]`))?.focus())
  }
  /** @param {FocusEvent} event */
  const focusin = (event) => {
    const row = /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest('[data-index]'))
    if (row) focused = Number(row.dataset.index)
  }
  /** @type {[string, (event: any) => void][]} */
  const on = [['scroll', update], ['keydown', key_], ['focusin', focusin]]
  for (const [type, fn] of on) viewport.addEventListener(type, fn)
  return () => {
    stop(); measure.disconnect()
    for (const [type, fn] of on) viewport.removeEventListener(type, fn)
  }
}
