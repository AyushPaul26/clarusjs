// Direction (#689): right to left the way HTML does it. The nearest dir attribute is the provider: put dir="rtl" on
// <html> (or on any part of the page) and every part below follows: arrow keys swap, popovers line up from the right,
// and @clarusjs/ui's styles mirror (they use logical properties: margin-inline-start, not margin-left). These two
// helpers are for behaviours of your own.

export type Dir = 'ltr' | 'rtl'

/** The direction `el` is in: its nearest dir attribute's ('ltr' when there's none, the document's default). */
export const dirOf = (el: Element): Dir => (el.closest<HTMLElement>('[dir]')?.dir === 'rtl' ? 'rtl' : 'ltr')

/**
 * ← and → as the line's start and end: 'end' is → left to right and ← right to left. Other keys: null.
 * @example if (lineKey(event) === 'end') next()
 */
export function lineKey(event: KeyboardEvent): 'start' | 'end' | null {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return null
  return (event.key === 'ArrowRight') === (dirOf(event.target as Element) === 'ltr') ? 'end' : 'start'
}
