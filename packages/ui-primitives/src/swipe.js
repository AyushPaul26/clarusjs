// Swipe (#686): an element dragged along one axis by the pointer or a finger; released far enough (or fast), it's
// swiped. Dismiss a toast, reveal a row's actions, drag a sheet closed. A gesture is only a shortcut (WCAG 2.5.1):
// whatever a swipe does, a button or key must do too. Not in the package's index: import
// '@clarusjs/ui-primitives/swipe.js'.

/** @typedef {'left' | 'right' | 'up' | 'down'} Direction */

/**
 * @typedef {object} SwipeOptions
 * @property {(direction: Direction) => void} onSwipe Swiped: close it, remove it, mark it open.
 * @property {'x' | 'y'} [axis] Default 'x'.
 * @property {Direction[]} [directions] The ways it moves; default both ways along the axis.
 * @property {number} [threshold] How far, as a share of its size, counts as a swipe. Default 0.4.
 */

/**
 * `el` follows the pointer along `axis` (data-swipe = the axis, data-swiping while it moves) and, let go past the
 * threshold or faster than 0.5 px/ms, calls onSwipe; then it goes back to its place (the transform is cleared), so
 * onSwipe decides where it ends up. Presses on buttons, links and fields stay clicks.
 * @param {HTMLElement} el
 * @param {SwipeOptions} options
 * @returns {() => void} Stops it.
 */
export function swipe(el, options) {
  const { onSwipe, axis = 'x', threshold = 0.4 } = options
  const x = axis === 'x'
  const ways = options.directions ?? (x ? ['left', 'right'] : ['up', 'down'])
  /** @param {number} d */
  const way = (d) => /** @type {Direction} */ (x ? (d > 0 ? 'right' : 'left') : d > 0 ? 'down' : 'up')
  /** @type {number | null} */
  let start = null
  let t0 = 0, d = 0
  /** @param {PointerEvent} event */
  const at = (event) => (x ? event.clientX : event.clientY)
  el.dataset.swipe = axis
  /** @type {[string, (event: any) => void][]} */
  const on = [
    ['pointerdown', (/** @type {PointerEvent} */ event) => {
      if (event.button || /** @type {Element} */ (event.target).closest('button, a, input, select, textarea, label')) return
      start = at(event); t0 = event.timeStamp; d = 0
    }],
    ['pointermove', (/** @type {PointerEvent} */ event) => {
      if (start === null) return
      const v = at(event) - start
      d = v && ways.includes(way(v)) ? v : 0
      if (!el.hasAttribute('data-swiping')) {
        if (Math.abs(d) < 4) return
        el.setPointerCapture?.(event.pointerId)
        el.setAttribute('data-swiping', '')
      }
      el.style.transform = d ? `translate${x ? 'X' : 'Y'}(${d}px)` : ''
    }],
    ['pointerup', (/** @type {PointerEvent} */ event) => {
      if (start === null) return
      start = null
      const moved = el.hasAttribute('data-swiping')
      el.removeAttribute('data-swiping')
      const far = Math.abs(d) > (x ? el.offsetWidth : el.offsetHeight) * threshold
      const fast = Math.abs(d) / Math.max(1, event.timeStamp - t0) > 0.5
      if (moved && d && (far || fast)) onSwipe(way(d))
      el.style.transform = ''
    }],
    ['pointercancel', () => { start = null; el.removeAttribute('data-swiping'); el.style.transform = '' }],
  ]
  for (const [type, fn] of on) el.addEventListener(type, fn)
  return () => { for (const [type, fn] of on) el.removeEventListener(type, fn) }
}

/** The way each side's sheet is dragged closed. */
const AWAY = /** @type {const} */ ({ left: 'left', right: 'right', top: 'up', bottom: 'down' })

/**
 * A sheet (a dialog with data-side) dragged toward its side closes. Escape and its close button still do.
 * @param {HTMLDialogElement} dialog
 * @returns {() => void} Stops it.
 */
export function swipeToClose(dialog) {
  const side = /** @type {keyof typeof AWAY} */ (dialog.dataset.side ?? 'right')
  const away = AWAY[side] ?? 'right'
  return swipe(dialog, { axis: side === 'top' || side === 'bottom' ? 'y' : 'x', directions: [away], onSwipe: () => dialog.close() })
}
