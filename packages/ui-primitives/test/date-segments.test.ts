// #678/#679: the date and time fields' segments: their order by locale, stepping, typing digits.
import { expect, test } from 'vitest'
import { dateOrder, daysIn, step, timeOrder, typeDigit } from '../src/date-segments.ts'

const shape = (parts: { type: string; text?: string }[]) => parts.map((p) => (p.type === 'literal' ? p.text : p.type)).join('')

test('the segments in the locale\'s order, with its separators', () => {
  expect(shape(dateOrder('en-US'))).toBe('month/day/year')
  expect(shape(dateOrder('de-DE'))).toBe('day.month.year')
  expect(shape(dateOrder('ja-JP'))).toBe('year/month/day')
  expect(shape(timeOrder('en-US', false))).toBe('hour:minute dayPeriod')
  expect(shape(timeOrder('en-GB', true))).toBe('hour:minute:second')
})

test('days in a month: a leap February when the year is unknown, so the 29th can be typed first', () => {
  expect(daysIn(2023, 2)).toBe(28)
  expect(daysIn(2024, 2)).toBe(29)
  expect(daysIn(null, 2)).toBe(29)
  expect(daysIn(2024, null)).toBe(31)
})

test('a step wraps within the segment\'s range; an empty segment starts at an end', () => {
  expect(step(12, 1, 1, 12)).toBe(1)
  expect(step(1, -1, 1, 12)).toBe(12)
  expect(step(null, 1, 1, 12)).toBe(1)
  expect(step(null, -1, 1, 12)).toBe(12)
  expect(step(5, 10, 0, 59)).toBe(15)
})

test('typing: digits build the value; it\'s done when full or when another digit couldn\'t fit', () => {
  // month: "1" could still be 10–12, so it waits; "3" can't take another digit, so it's done
  expect(typeDigit('', '1', 1, 12, 2)).toEqual({ value: 1, buffer: '1', done: false })
  expect(typeDigit('1', '2', 1, 12, 2)).toEqual({ value: 12, buffer: '', done: true })
  expect(typeDigit('', '3', 1, 12, 2)).toEqual({ value: 3, buffer: '', done: true })
  // "0" isn't a month yet: no value, still typing
  expect(typeDigit('', '0', 1, 12, 2)).toEqual({ value: null, buffer: '0', done: false })
  // a digit that would go past the max starts over: "1" then "5" in a month is 5
  expect(typeDigit('1', '5', 1, 12, 2)).toEqual({ value: 5, buffer: '', done: true })
  // a year takes four digits
  expect(typeDigit('202', '4', 1, 9999, 4)).toEqual({ value: 2024, buffer: '', done: true })
})

test('#725: separators are the same whatever the ICU: a narrow no-break space (newer ICU, before AM/PM) is a plain space', () => {
  const real = Intl.DateTimeFormat.prototype.formatToParts
  Intl.DateTimeFormat.prototype.formatToParts = function (d) { return real.call(this, d).map((p) => (p.type === 'literal' ? { ...p, value: p.value.replace(' ', ' ') } : p)) }
  try {
    expect(timeOrder('en-US', false).map((p) => (p.type === 'literal' ? p.text : p.type)).join('')).toBe('hour:minute dayPeriod')
  } finally {
    Intl.DateTimeFormat.prototype.formatToParts = real
  }
})
