// Drag and drop (#684): items into zones, with the pointer (touch too) and the keyboard, announced as it goes. Pointer
// Events, not HTML drag and drop (no touch, no keyboard). It moves nothing itself: onDrop says where an item went, and
// the app's state (a @for) puts it there. Not in the package's index, to keep that small: import
// '@clarusjs/ui-primitives/drag-drop.js'.

/**
 * @typedef {object} DragDropOptions
 * @property {string} [items] The draggable items (a selector). Default '[data-drag]'.
 * @property {string} [zones] The drop zones (a selector). Default '[data-drop]'.
 * @property {(item: HTMLElement, zone: HTMLElement) => boolean} [accept] Whether a zone takes an item. Default: all.
 * @property {(move: { item: HTMLElement; from: HTMLElement; to: HTMLElement; index: number }) => void} onDrop Where it
 *   went: its zone before and after, and its index among the zone's other items.
 * @property {(message: string) => void} [announce] Says each step; default: a status region inside `root`.
 */

/**
 * Items (`[data-drag]`) dragged between zones (`[data-drop]`) inside `root`. The pointer drags after 4 px; the item
 * follows it, the zone under it gets data-over and the item it would land before data-drop-before. On the keyboard:
 * Space or Enter picks the focused item up, ↑ ↓ move its place, ← → the zone, Space drops, Escape cancels. A zone's
 * name is its aria-label.
 * @param {HTMLElement} root
 * @param {DragDropOptions} options
 * @returns {() => void} Stops it.
 */
export function dragDrop(root, options) {
  const { items = '[data-drag]', zones = '[data-drop]', accept = () => true, onDrop } = options
  /** @type {HTMLElement | null} */
  let status = null
  const say = options.announce ?? ((/** @type {string} */ m) => {
    if (!status) { status = document.createElement('div'); status.setAttribute('role', 'status'); status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; root.append(status) }
    status.textContent = m
  })
  /** @type {{ item: HTMLElement; from: HTMLElement; to: HTMLElement; index: number } | null} */
  let drag = null
  /** @param {Element} el */
  const name = (el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? ''
  /** @param {Element} zone */
  const others = (zone) => /** @type {HTMLElement[]} */ ([...zone.querySelectorAll(items)]).filter((i) => i !== drag?.item)
  /** The zones the dragged item can go: its own, and those that accept it. */
  const open = () => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(zones)]).filter((z) => drag && (z === drag.from || accept(drag.item, z)))
  const place = () => (drag ? `${name(drag.to)}, position ${drag.index + 1} of ${others(drag.to).length + 1}` : '')
  const mark = () => {
    for (const el of root.querySelectorAll('[data-over],[data-drop-before]')) el.removeAttribute('data-over'), el.removeAttribute('data-drop-before')
    if (!drag) return
    drag.to.setAttribute('data-over', '')
    others(drag.to)[drag.index]?.setAttribute('data-drop-before', '')
  }
  /** @param {HTMLElement} item */
  const start = (item) => {
    const from = /** @type {HTMLElement} */ (item.closest(zones))
    drag = { item, from, to: from, index: [...from.querySelectorAll(items)].indexOf(item) }
    item.setAttribute('data-grabbed', '')
    mark()
    say(`Picked up ${name(item)}. Arrow keys move it, Space drops it, Escape cancels. ${place()}`)
  }
  /** @param {boolean} dropped */
  const end = (dropped) => {
    const d = drag
    if (!d) return
    const at = place()
    drag = null
    mark()
    d.item.removeAttribute('data-grabbed')
    d.item.style.transform = ''
    if (!dropped) return say(`Cancelled. ${name(d.item)} is back where it was.`)
    say(`Dropped ${name(d.item)} in ${at}`)
    onDrop({ item: d.item, from: d.from, to: d.to, index: d.index })
  }
  /** @param {Event} event */
  const itemOf = (event) => /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest?.(items))

  let x0 = 0, y0 = 0
  /** @type {HTMLElement | null} */
  let pending = null
  /** @type {[EventTarget, string, (event: any) => void][]} */
  const on = [
    [root, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const item = itemOf(event), k = event.key
      if (!item || !root.contains(item)) return
      if (!drag) {
        if (k === ' ' || k === 'Enter') event.preventDefault(), start(item)
        return
      }
      if (k === ' ' || k === 'Enter' || k === 'Escape') return event.preventDefault(), end(k !== 'Escape')
      const list = open(), at = list.indexOf(drag.to)
      if (k === 'ArrowUp' || k === 'ArrowDown') drag.index = Math.max(0, Math.min(others(drag.to).length, drag.index + (k === 'ArrowDown' ? 1 : -1)))
      else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        // Right to left (the nearest dir), the next zone is to the left
        const to = list[at + ((k === 'ArrowRight') === (root.closest('[dir]')?.getAttribute('dir') !== 'rtl') ? 1 : -1)]
        if (!to) return
        drag.to = to
        drag.index = Math.min(drag.index, others(to).length)
      } else return
      event.preventDefault()
      mark()
      say(place())
    }],
    [root, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      const item = itemOf(event)
      if (item && !drag && !event.button) pending = item, x0 = event.clientX, y0 = event.clientY
    }],
    [root, 'pointermove', (/** @type {PointerEvent} */ event) => {
      if (pending && !drag && Math.hypot(event.clientX - x0, event.clientY - y0) > 4) pending.setPointerCapture?.(event.pointerId), start(pending)
      if (!drag) return
      drag.item.style.transform = `translate(${event.clientX - x0}px,${event.clientY - y0}px)`
      // What's under the pointer, past the dragged item itself (it follows the pointer, so it's always on top)
      const zone = document.elementsFromPoint(event.clientX, event.clientY).filter((el) => !drag?.item.contains(el)).map((el) => el.closest(zones)).find((z) => z && open().includes(/** @type {HTMLElement} */ (z)))
      if (!zone) return
      drag.to = /** @type {HTMLElement} */ (zone)
      const rest = others(zone), after = rest.findIndex((i) => { const r = i.getBoundingClientRect(); return event.clientY < r.top + r.height / 2 })
      drag.index = after < 0 ? rest.length : after
      mark()
    }],
    [root, 'pointerup', () => { pending = null; end(true) }],
    [root, 'pointercancel', () => { pending = null; end(false) }],
    [document, 'keydown', (/** @type {KeyboardEvent} */ event) => { if (pending && event.key === 'Escape') pending = null, end(false) }],
  ]
  for (const [t, type, fn] of on) t.addEventListener(type, fn)
  return () => {
    for (const [t, type, fn] of on) t.removeEventListener(type, fn)
    status?.remove()
  }
}
