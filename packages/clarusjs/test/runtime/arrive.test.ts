// @vitest-environment happy-dom
// #121: after a fragment swap or client render, focus moves to the new content and the title is announced.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import '../../src/runtime/loader.ts'

const navigated = (root: ParentNode) => (globalThis as { __clAttach?: (root: ParentNode, navigated?: 1) => void }).__clAttach!(root, 1)
// Fake timers throughout: a navigation announces the title 50 ms later, and a real timer could fire after the test
// environment is gone (#311). Each test's timers run while its DOM is still here, and none are left over.
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  vi.runOnlyPendingTimers()
  expect(vi.getTimerCount()).toBe(0)
  document.body.innerHTML = ''
  history.replaceState(null, '', '/')
  vi.useRealTimers()
})

test('focus goes to the page heading, which can take focus without becoming a tab stop', () => {
  document.body.innerHTML = '<header><a href="/">x</a></header><main id="content"><h1>New page</h1><p>…</p></main>'
  navigated(document.body)
  const h1 = document.querySelector('h1')!
  expect(document.activeElement).toBe(h1)
  expect(h1.getAttribute('tabindex')).toBe('-1')
})

test('without a heading, focus goes to <main>; with a #hash, to its target', () => {
  document.body.innerHTML = '<main><p>no heading</p></main>'
  navigated(document.body)
  expect(document.activeElement).toBe(document.querySelector('main'))
  history.replaceState(null, '', '/page#install')
  document.body.innerHTML = '<main><h1>T</h1><h2 id="install">Install</h2></main>'
  navigated(document.body)
  expect(document.activeElement).toBe(document.getElementById('install'))
})

test('the new title is announced in one polite live region, kept across navigations', async () => {
  vi.useFakeTimers()
  document.title = 'First · Site'
  document.body.innerHTML = '<main><h1>First</h1></main>'
  navigated(document.body)
  const live = document.querySelector('[aria-live="polite"]')!
  vi.runAllTimers()
  expect(live.textContent).toBe('First · Site')
  document.title = 'Second · Site'
  navigated(document.body)
  vi.runAllTimers()
  expect(document.querySelectorAll('[aria-live]')).toHaveLength(1)
  expect(live.textContent).toBe('Second · Site')
})

test('a plain attach (initial load, an @if branch) moves nothing and announces nothing', () => {
  document.body.innerHTML = '<main><h1>Page</h1></main>'
  ;(globalThis as { __clAttach?: (root: ParentNode) => void }).__clAttach!(document.body)
  expect(document.activeElement).not.toBe(document.querySelector('h1'))
  expect(document.querySelector('[aria-live]')).toBeNull()
})

test('review: the new page heading in <main> wins over a heading kept in the shell', () => {
  document.body.innerHTML = '<header><h1>Brand</h1></header><main><h1>Page</h1></main>'
  navigated(document.body)
  expect(document.activeElement).toBe(document.querySelector('main h1'))
})

test('review: a #hash target that reports tabIndex 0 but cannot take focus (<a> without href) still gets focus', () => {
  history.replaceState(null, '', '/page#install')
  document.body.innerHTML = '<main><h1>T</h1><a id="install">Install</a></main>'
  navigated(document.body)
  expect(document.activeElement).toBe(document.getElementById('install'))
  expect(document.getElementById('install')!.getAttribute('tabindex')).toBe('-1') // what makes it focusable in browsers
})

test('review: a natively focusable target keeps its tab order (no tabindex added)', () => {
  history.replaceState(null, '', '/page#go')
  document.body.innerHTML = '<main><h1>T</h1><a id="go" href="/x">Go</a></main>'
  navigated(document.body)
  expect(document.activeElement).toBe(document.getElementById('go'))
  expect(document.getElementById('go')!.hasAttribute('tabindex')).toBe(false)
})

test('#802: setSearch() (and navigate with focus: false) leaves focus where it is and announces nothing', async () => {
  vi.stubGlobal('location', new URL('http://x/search'))
  // A navigation swaps the results (the field is data-cl-persist: kept) and attaches, as fragment navigation does.
  vi.stubGlobal('navigation', { addEventListener() {}, navigate: () => ({ finished: Promise.resolve().then(() => { document.querySelector('ul')!.innerHTML = '<li>a</li>'; navigated(document.body) }) }) })
  const { navigate, setSearch } = await import('../../src/runtime/navigation.ts')
  document.body.innerHTML = '<main><h1>Search</h1><input data-cl-persist="q"><ul></ul></main>'
  const input = document.querySelector('input')!
  input.focus()
  await setSearch({ q: 'a' })
  vi.runAllTimers()
  expect(document.activeElement).toBe(input)
  expect(document.querySelector('[aria-live]')?.textContent ?? '').toBe('')
  await navigate('/search?q=b', { focus: false })
  expect(document.activeElement).toBe(input)
  // A page change still moves focus to the heading; so does setSearch() when asked to
  await navigate('/other')
  expect(document.activeElement).toBe(document.querySelector('h1'))
  input.focus()
  await setSearch({ q: 'c' }, { focus: true })
  expect(document.activeElement).toBe(document.querySelector('h1'))
  // A navigation the page didn't start (a link click) after one of these: the flag is gone
  input.focus()
  navigated(document.body)
  expect(document.activeElement).toBe(document.querySelector('h1'))
  vi.unstubAllGlobals()
})
