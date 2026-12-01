// The date and time fields' segments (#678, #679): their order and separators by locale, and the arithmetic of one
// segment: stepping (wrapping within its range) and typing digits. Pure functions, shared by date-field and time-field.

/** @typedef {'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod'} SegmentType */
/** @typedef {{ type: SegmentType } | { type: 'literal'; text: string }} Part */

/**
 * A format's parts as segments and separators. Formatted in UTC (no time zone shifts a sample day).
 * @param {string} locale
 * @param {Intl.DateTimeFormatOptions} options
 * @returns {Part[]}
 */
function parts(locale, options) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).formatToParts(Date.UTC(2001, 10, 22, 15, 4, 5)).map((p) =>
    // Spaces as plain spaces: ICU versions differ (newer ones put U+202F before AM/PM), and the server's and the
    // browser's must write the same text
    p.type === 'literal' ? { type: 'literal', text: p.value.replace(/\s/g, ' ') } : { type: /** @type {SegmentType} */ (p.type) })
}

/**
 * A date's segments in the locale's order: month/day/year for 'en-US', day.month.year for 'de-DE'.
 * @param {string} locale
 * @returns {Part[]}
 */
export const dateOrder = (locale) => parts(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })

/**
 * A time's segments in the locale's order, with AM/PM where it uses a 12-hour clock.
 * @param {string} locale
 * @param {boolean} seconds
 * @returns {Part[]}
 */
export const timeOrder = (locale, seconds) => parts(locale, { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) })

/**
 * Days in a month (1–12): a leap February while the year is unknown, so the 29th can be typed before the year.
 * @param {number | null} year
 * @param {number | null} month
 */
export const daysIn = (year, month) => (month === null ? 31 : new Date(Date.UTC(year ?? 2000, month, 0)).getUTCDate())

/**
 * A segment's value moved by `delta`, wrapping within min…max; an empty one starts at min (up) or max (down).
 * @param {number | null} value
 * @param {number} delta
 * @param {number} min
 * @param {number} max
 */
export function step(value, delta, min, max) {
  if (value === null) return delta > 0 ? min : max
  const range = max - min + 1
  return ((((value - min + delta) % range) + range) % range) + min
}

/**
 * A digit typed into a segment: its value so far (null while it isn't one yet, like a month's "0"), what's typed
 * (kept for the next digit), and whether it's done (full, or no digit more could fit) so focus moves on.
 * @param {string} buffer what was typed into this segment so far
 * @param {string} digit
 * @param {number} min
 * @param {number} max
 * @param {number} digits the segment's width
 * @returns {{ value: number | null; buffer: string; done: boolean }}
 */
export function typeDigit(buffer, digit, min, max, digits) {
  let typed = buffer + digit
  if (Number(typed) > max) typed = digit // past the max: start over with this digit
  const n = Number(typed)
  const done = typed.length >= digits || n * 10 > max
  return { value: n >= min ? n : null, buffer: done ? '' : typed, done }
}
