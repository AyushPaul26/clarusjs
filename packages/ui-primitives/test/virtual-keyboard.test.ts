// @vitest-environment happy-dom
// #690: the on-screen keyboard on phones. The visual viewport shrinks when it opens; keyboardInset() turns that into
// --ui-keyboard-inset and data-keyboard on <html> (the styles lift sheets and toasts above it) and keeps the focused
// field in view.
import { afterEach, expect, test, vi } from 'vitest'
import { keyboardInset } from '../src/virtual-keyboard.ts'

const vv = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 })
Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })
Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
const root = document.documentElement
afterEach(() => { document.body.innerHTML = ''; vv.height = 800; root.removeAttribute('style'); root.removeAttribute('data-keyboard') })

test('the keyboard opening: the inset it covers, data-keyboard; closing: back to 0', () => {
  const stop = keyboardInset()
  expect(root.style.getPropertyValue('--ui-keyboard-inset')).toBe('0px')
  vv.height = 500
  vv.dispatchEvent(new Event('resize'))
  expect(root.style.getPropertyValue('--ui-keyboard-inset')).toBe('300px')
  expect(root.hasAttribute('data-keyboard')).toBe(true)
  vv.height = 800
  vv.dispatchEvent(new Event('resize'))
  expect(root.style.getPropertyValue('--ui-keyboard-inset')).toBe('0px')
  expect(root.hasAttribute('data-keyboard')).toBe(false)
  stop()
  vv.height = 500
  vv.dispatchEvent(new Event('resize'))
  expect(root.style.getPropertyValue('--ui-keyboard-inset')).toBe('')
})

test('a focused field the keyboard would cover is scrolled into view; pinch zoom is not a keyboard', () => {
  keyboardInset()
  document.body.innerHTML = '<input id="f" />'
  const field = document.getElementById('f') as HTMLInputElement
  field.getBoundingClientRect = () => ({ top: 600, bottom: 640, left: 0, right: 100, width: 100, height: 40, x: 0, y: 600, toJSON() {} }) as DOMRect
  field.scrollIntoView = vi.fn()
  field.focus()
  vv.height = 500
  vv.dispatchEvent(new Event('resize'))
  expect(field.scrollIntoView).toHaveBeenCalledWith({ block: 'center' })
  vv.scale = 2
  vv.height = 400
  vv.dispatchEvent(new Event('resize'))
  expect(root.style.getPropertyValue('--ui-keyboard-inset')).toBe('0px')
  vv.scale = 1
})
