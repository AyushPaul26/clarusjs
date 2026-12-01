// @vitest-environment happy-dom
// #686: swipe gestures. The element follows the pointer along its axis (only in allowed directions); released past the
// threshold, or fast, it's swiped (onSwipe with the direction); short of it, it goes back.
import { afterEach, expect, test, vi } from 'vitest'
import { swipe, swipeToClose } from '../src/swipe.js'

afterEach(() => { document.body.innerHTML = '' })
const box = (width = 200, height = 100) => {
  document.body.innerHTML = '<div id="t"><button>Act</button></div>'
  const el = document.getElementById('t')!
  Object.defineProperty(el, 'offsetWidth', { value: width })
  Object.defineProperty(el, 'offsetHeight', { value: height })
  return el
}
const ptr = (el: Element, type: string, x: number, y = 0, timeStamp = 0) => {
  const e = new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 })
  Object.defineProperty(e, 'timeStamp', { value: timeStamp })
  el.dispatchEvent(e)
}

test('past the threshold: swiped in that direction; the element follows the pointer meanwhile', () => {
  const el = box(), onSwipe = vi.fn()
  swipe(el, { onSwipe })
  expect(el.dataset.swipe).toBe('x')
  ptr(el, 'pointerdown', 100, 0, 0)
  ptr(el, 'pointermove', 150, 0, 500)
  expect(el.hasAttribute('data-swiping')).toBe(true)
  expect(el.style.transform).toBe('translateX(50px)')
  ptr(el, 'pointermove', 200, 0, 1000)
  ptr(el, 'pointerup', 200, 0, 1000) // 100 of 200 px, slowly: past 40%
  expect(onSwipe).toHaveBeenCalledWith('right')
  expect(el.hasAttribute('data-swiping')).toBe(false)
  expect(el.style.transform).toBe('')
})

test('short and slow: back where it was; fast: swiped even when short', () => {
  const el = box(), onSwipe = vi.fn()
  swipe(el, { onSwipe })
  ptr(el, 'pointerdown', 100, 0, 0)
  ptr(el, 'pointermove', 70, 0, 400)
  ptr(el, 'pointerup', 70, 0, 400) // 30 px in 400 ms
  expect(onSwipe).not.toHaveBeenCalled()
  ptr(el, 'pointerdown', 100, 0, 1000)
  ptr(el, 'pointermove', 60, 0, 1040)
  ptr(el, 'pointerup', 60, 0, 1050) // 40 px in 50 ms
  expect(onSwipe).toHaveBeenCalledWith('left')
})

test('only the allowed directions move it; a press on a button is a click, not a swipe', () => {
  const el = box(), onSwipe = vi.fn()
  swipe(el, { axis: 'y', directions: ['down'], onSwipe })
  ptr(el, 'pointerdown', 0, 50, 0)
  ptr(el, 'pointermove', 0, 0, 500)
  expect(el.style.transform).toBe('')
  ptr(el, 'pointerup', 0, 0, 500)
  expect(onSwipe).not.toHaveBeenCalled()
  ptr(el.querySelector('button')!, 'pointerdown', 0, 0, 0)
  ptr(el, 'pointermove', 0, 90, 10)
  ptr(el, 'pointerup', 0, 90, 10)
  expect(onSwipe).not.toHaveBeenCalled()
})

test('swipeToClose: a sheet dragged toward its side closes', () => {
  document.body.innerHTML = '<dialog data-side="right" open>Sheet</dialog>'
  const dialog = document.querySelector('dialog')!
  Object.defineProperty(dialog, 'offsetWidth', { value: 300 })
  dialog.close = vi.fn()
  swipeToClose(dialog)
  ptr(dialog, 'pointerdown', 10, 0, 0)
  ptr(dialog, 'pointermove', -100, 0, 500) // away from its side: doesn't move
  expect(dialog.style.transform).toBe('')
  ptr(dialog, 'pointermove', 200, 0, 1000)
  ptr(dialog, 'pointerup', 200, 0, 1000)
  expect(dialog.close).toHaveBeenCalled()
})
