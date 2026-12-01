// Virtual grid (#688): a big table or spreadsheet renders only the cells in view, rows and columns. Like
// virtual-list.js, it works out which ones and the app renders them; rows have one height and columns their widths
// (measured rows are VirtualList's). The keyboard is WAI-ARIA's grid. Not in the package's index: import
// '@clarusjs/ui-primitives/virtual-grid.js'.
import { effect } from 'clarusjs/runtime'

/** @typedef {{ start: number; end: number; before: number; after: number }} Span */
/** @typedef {{ rows: Span; cols: Span }} GridRange */

/**
 * @typedef {object} VirtualGridOptions
 * @property {() => number} rows How many rows (a signal read here updates the range).
 * @property {number} cols How many columns.
 * @property {(range: GridRange) => void} onRange The rows and columns to render, and the px before and after each.
 * @property {number} [rowSize] A row's height in px. Default 36.
 * @property {number | number[]} [colSize] A column's width in px, or each column's. Default 120.
 * @property {number} [overscan] Rows and columns rendered past each edge. Default 2.
 * @property {number} [stickyTop] The px a sticky header covers at the top, kept clear when scrolling a cell into view.
 */

/**
 * The cells from `start` to `end` (exclusive) of a run of `n` whose i-th starts at `off(i)`, in view from `from` for
 * `length` px; searching from `first`.
 * @param {(i: number) => number} off @param {number} n @param {number} from @param {number} length
 * @param {number} overscan @param {number} first
 * @returns {Span}
 */
function span(off, n, from, length, overscan, first) {
  first = Math.min(n, first)
  while (first < n && off(first + 1) <= from) first++
  let last = first
  while (last < n && off(last) < from + length) last++
  const start = Math.max(0, first - overscan), end = Math.min(n, last + overscan)
  return { start, end, before: off(start), after: off(n) - off(end) }
}

/**
 * `viewport` scrolls; cells inside it carry data-row and data-col (their place in the whole grid). ←→↑↓ move focus by
 * cell (← → swapped right to left, by the nearest dir), Home and End to the row's ends (with Ctrl, the grid's corners), PageUp and PageDown by a screen of rows.
 * Cells need tabindex="-1" and the viewport tabindex="0": focus on it goes to the current cell, one Tab stop.
 * @param {HTMLElement} viewport
 * @param {VirtualGridOptions} options
 * @returns {() => void} Stops it.
 */
export function virtualGrid(viewport, options) {
  const { rows, cols, onRange, rowSize = 36, colSize = 120, overscan = 2, stickyTop = 0 } = options
  let n = 0, key = '', row = 0, col = 0
  // Right to left (the nearest dir), columns run leftward: scrollLeft counts down from 0, and ← is the next column
  const sign = () => (/** @type {HTMLElement | null} */ (viewport.closest('[dir]'))?.dir === 'rtl' ? -1 : 1)
  const left = () => Math.abs(viewport.scrollLeft)
  const height = () => viewport.clientHeight - stickyTop
  const y = (/** @type {number} */ i) => i * rowSize
  // ponytail: per-column widths are summed from the first (O(columns²) per update); fine for hundreds of columns
  const x = (/** @type {number} */ i) => { if (typeof colSize === 'number') return i * colSize; let w = 0; for (let k = 0; k < i; k++) w += colSize[k] ?? 0; return w }
  const update = () => {
    const range = {
      rows: span(y, n, viewport.scrollTop, height(), overscan, Math.floor(viewport.scrollTop / rowSize)),
      cols: span(x, cols, left(), viewport.clientWidth, overscan, 0),
    }
    const now = JSON.stringify(range)
    if (now !== key) { key = now; onRange(range) }
  }
  const cell = () => /** @type {HTMLElement | null} */ (viewport.querySelector(`[data-row="${row}"][data-col="${col}"]`))
  /** The scroll that shows a..b in a view of `length` px from `from`. @param {number} a @param {number} b @param {number} from @param {number} length */
  const into = (a, b, from, length) => (a < from ? a : b > from + length ? b - length : from)
  const show = () => {
    viewport.scrollTop = into(y(row), y(row + 1), viewport.scrollTop, height())
    viewport.scrollLeft = sign() * into(x(col), x(col + 1), left(), viewport.clientWidth)
    update()
    requestAnimationFrame(() => cell()?.focus())
  }
  const stop = effect(() => { n = rows(); update() })
  /** @type {Record<string, (ctrl: boolean, page: number) => void>} */
  const KEYS = {
    ArrowDown: () => row++, ArrowUp: () => row--, ArrowRight: () => { col += sign() }, ArrowLeft: () => { col -= sign() },
    PageDown: (_, p) => { row += p }, PageUp: (_, p) => { row -= p },
    Home: (ctrl) => { col = 0; if (ctrl) row = 0 }, End: (ctrl) => { col = cols - 1; if (ctrl) row = n - 1 },
  }
  /** @type {[string, (event: any) => void][]} */
  const on = [
    ['scroll', update],
    ['keydown', (/** @type {KeyboardEvent} */ event) => {
      const move = KEYS[event.key]
      if (!move || !n) return
      event.preventDefault()
      move(event.ctrlKey, Math.max(1, Math.floor(height() / rowSize)))
      row = Math.max(0, Math.min(n - 1, row)); col = Math.max(0, Math.min(cols - 1, col))
      show()
    }],
    ['focusin', (/** @type {FocusEvent} */ event) => {
      const t = /** @type {HTMLElement} */ (event.target)
      if (t === viewport) show() // Tab into the grid: to its current cell
      else if (t.dataset.row) { row = Number(t.dataset.row); col = Number(t.dataset.col) }
    }],
  ]
  for (const [type, fn] of on) viewport.addEventListener(type, fn)
  return () => { stop(); for (const [type, fn] of on) viewport.removeEventListener(type, fn) }
}
