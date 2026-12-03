// The date and time fields' segments (#678, #679): their order and separators by locale, and the arithmetic of one
// segment: stepping (wrapping within its range) and typing digits. Pure functions, shared by date-field and time-field.

/** A segment of a date or time field, by Intl.DateTimeFormat's part types. */
export type SegmentType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod'
/** A format's piece: an editable segment, or the text between segments ("/", ", "). */
export type Part = { type: SegmentType } | { type: 'literal'; text: string }

/**
 * A format's parts as segments and separators. Formatted in UTC (no time zone shifts a sample day).
 */
function parts(locale: string, options: Intl.DateTimeFormatOptions): Part[] {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).formatToParts(Date.UTC(2001, 10, 22, 15, 4, 5)).map((p) =>
    // Spaces as plain spaces: ICU versions differ (newer ones put U+202F before AM/PM), and the server's and the
    // browser's must write the same text
    p.type === 'literal' ? { type: 'literal', text: p.value.replace(/\s/g, ' ') } : { type: p.type as SegmentType })
}

/**
 * A date's segments in the locale's order: month/day/year for 'en-US', day.month.year for 'de-DE'.
 */
export const dateOrder = (locale: string): Part[] => parts(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })

/**
 * A time's segments in the locale's order, with AM/PM where it uses a 12-hour clock.
 */
export const timeOrder = (locale: string, seconds: boolean): Part[] => parts(locale, { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) })

/**
 * Days in a month (1–12): a leap February while the year is unknown, so the 29th can be typed before the year.
 */
export const daysIn = (year: number | null, month: number | null) => (month === null ? 31 : new Date(Date.UTC(year ?? 2000, month, 0)).getUTCDate())

/**
 * A segment's value moved by `delta`, wrapping within min…max; an empty one starts at min (up) or max (down).
 */
export function step(value: number | null, delta: number, min: number, max: number) {
  if (value === null) return delta > 0 ? min : max
  const range = max - min + 1
  return ((((value - min + delta) % range) + range) % range) + min
}

/**
 * A digit typed into a segment: its value so far (null while it isn't one yet, like a month's "0"), what's typed
 * (kept for the next digit), and whether it's done (full, or no digit more could fit) so focus moves on.
 * @param buffer what was typed into this segment so far
 * @param digits the segment's width
 */
export function typeDigit(buffer: string, digit: string, min: number, max: number, digits: number): { value: number | null; buffer: string; done: boolean } {
  let typed = buffer + digit
  if (Number(typed) > max) typed = digit // past the max: start over with this digit
  const n = Number(typed)
  const done = typed.length >= digits || n * 10 > max
  return { value: n >= min ? n : null, buffer: done ? '' : typed, done }
}
