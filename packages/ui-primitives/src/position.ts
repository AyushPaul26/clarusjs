// position: place a floating element (a popover, a menu, a tooltip) next to its anchor, inside the window. Sets Base
// UI's data-side and data-align and CSS variables for styling: --anchor-width, --anchor-height, --available-width,
// --available-height, --transform-origin.
// ponytail: JavaScript always; CSS anchor positioning (position-anchor, position-try) where supported would need none.
// Add it when a part can say all it needs in CSS.

/** Where position() places the floating element, relative to its anchor. */
export interface PositionOptions {
  /** Which side of the anchor. Default 'bottom'. */
  side?: 'top' | 'bottom' | 'left' | 'right'
  /** Along that side. Default 'center'. */
  align?: 'start' | 'center' | 'end'
  /** Gap from the anchor, in px. Default 4. */
  offset?: number
  /** The other side when there's no room on this one. Default true. */
  flip?: boolean
}

/**
 * Position `floating` (fixed) by `anchor`, now and on scroll and resize.
 * @returns Stops following.
 * @example
 * @if (open) { <div [use]="(el) => position(el, trigger)">…</div> }
 * @see https://clarusjs.com/guide/ui-primitives#position
 */
export function position(floating: HTMLElement, anchor: Element, options: PositionOptions = {}): () => void {
  const { align = 'center', offset = 4, flip = true } = options
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const
  const place = () => {
    const a = anchor.getBoundingClientRect()
    const f = floating.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const room = { top: a.top - offset, bottom: vh - a.bottom - offset, left: a.left - offset, right: vw - a.right - offset }
    let side = options.side ?? 'bottom'
    const size = side === 'top' || side === 'bottom' ? f.height : f.width
    if (flip && room[side] < size && room[opposite[side]] > room[side]) side = opposite[side]
    const vertical = side === 'top' || side === 'bottom'
    const along = (at: string, start = 0, length = 0, own = 0) => (at === 'start' ? start : at === 'end' ? start + length - own : start + (length - own) / 2)
    // Along a top or bottom side, start is the line's start: the right edge right to left (the nearest dir)
    const rtl = (floating.closest('[dir]') as HTMLElement | null)?.dir === 'rtl'
    const x = rtl && align !== 'center' ? (align === 'start' ? 'end' : 'start') : align
    const top = side === 'bottom' ? a.bottom + offset : side === 'top' ? a.top - offset - f.height : along(align, a.top, a.height, f.height)
    const left = side === 'right' ? a.right + offset : side === 'left' ? a.left - offset - f.width : along(x, a.left, a.width, f.width)
    const s = floating.style
    s.position = 'fixed'
    s.top = `${Math.round(top)}px`
    s.left = `${Math.round(Math.min(Math.max(left, 0), Math.max(vw - f.width, 0)))}px`
    floating.dataset.side = side
    floating.dataset.align = align
    s.setProperty('--anchor-width', `${a.width}px`)
    s.setProperty('--anchor-height', `${a.height}px`)
    s.setProperty('--available-height', `${Math.max(vertical ? room[side] : vh, 0)}px`)
    s.setProperty('--available-width', `${Math.max(vertical ? vw : room[side], 0)}px`)
    s.setProperty('--transform-origin', vertical ? `${x === 'start' ? 'left' : x === 'end' ? 'right' : 'center'} ${opposite[side]}` : `${opposite[side]} center`)
  }
  place()
  const options_ = { passive: true, capture: true }
  window.addEventListener('scroll', place, options_)
  window.addEventListener('resize', place, options_)
  return () => {
    window.removeEventListener('scroll', place, options_)
    window.removeEventListener('resize', place, options_)
  }
}
