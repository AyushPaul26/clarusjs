import { expect, test } from 'vitest'
import { markSnapshot, pagePath } from '../scripts/versions/mark.ts'

const page = (head: string, body = '<main>Lists</main>') =>
  `<!doctype html><html lang="en"><head><title>Lists</title>${head}</head><body class="x">${body}</body></html>`
const opts = { version: '0.19', path: '/guide/lists', origin: 'https://clarusjs.com' }

test('an archived page says which version it is and links to the same page in the latest docs, right after <body>', () => {
  const out = markSnapshot(page(''), opts)
  expect(out).toMatch(/<body class="x"><div class="old-version-banner" role="note"/)
  expect(out).toContain('the docs for clarusjs 0.19')
  expect(out).toContain('<a href="/guide/lists">Same page in the latest docs</a>')
})

test('its canonical link is the latest page (replacing its own), and search engines are told not to index it', () => {
  const out = markSnapshot(page('<link rel="canonical" href="https://clarusjs.com/v0.19/guide/lists">'), opts)
  expect(out.match(/rel="canonical"/g)).toHaveLength(1)
  expect(out).toContain('<link rel="canonical" href="https://clarusjs.com/guide/lists">')
  expect(out).toContain('<meta name="robots" content="noindex">')
  // Without one of its own, it gains one
  expect(markSnapshot(page(''), opts)).toContain('<link rel="canonical" href="https://clarusjs.com/guide/lists">')
})

test('a client-navigation fragment (a <body> without <head>) gets the banner too, and nothing else', () => {
  const out = markSnapshot('<title>Lists</title><link rel="stylesheet" href="/v0.19/a.css"><body><main></main>', opts)
  expect(out).toContain('<body><div class="old-version-banner"')
  expect(out).not.toContain('noindex')
})

test('marking twice changes nothing more', () => {
  const once = markSnapshot(page(''), opts)
  expect(markSnapshot(once, opts)).toBe(once)
})

test('a page\'s path comes from its file in the snapshot', () => {
  expect(pagePath('index.html')).toBe('/')
  expect(pagePath('guide/lists/index.html')).toBe('/guide/lists')
  expect(pagePath('guide/lists/index.frag.html')).toBe('/guide/lists')
  expect(pagePath('404.html')).toBe('/')
  expect(pagePath('releases.html')).toBe('/releases')
})

test('which versions to archive: the latest patch of each minor from 0.19, not the current one, not those archived', async () => {
  const { toArchive } = await import('../scripts/versions/pick.ts')
  const tags = ['clarusjs@0.18.0', 'clarusjs@0.19.0', 'clarusjs@0.19.1', 'clarusjs@0.20.0', 'clarusjs@0.21.0-beta.1', 'clarusjs@0.21.0', '@clarusjs/ui@0.3.0']
  expect(toArchive(tags, '0.21.0', [])).toEqual([
    { version: '0.20', tag: 'clarusjs@0.20.0' },
    { version: '0.19', tag: 'clarusjs@0.19.1' },
  ])
  expect(toArchive(tags, '0.21.0', [{ version: '0.19', tag: 'clarusjs@0.19.1' }])).toEqual([{ version: '0.20', tag: 'clarusjs@0.20.0' }])
  expect(toArchive(tags, '0.20.0', [])).toEqual([{ version: '0.19', tag: 'clarusjs@0.19.1' }])
  // 1.0 and on: by major
  expect(toArchive(['clarusjs@1.0.0', 'clarusjs@1.2.3', 'clarusjs@2.0.0'], '2.0.0', [])).toEqual([{ version: '1', tag: 'clarusjs@1.2.3' }])
})

// The inline script mark.ts puts first in <head>, run against a stand-in for the Navigation API: it must stop the
// site's own navigator (registered after it) from taking over a navigation that leaves the version.
const navigateWith = (script: string) => (url: string) => {
  const navigation = new EventTarget()
  let takenOver = false
  new Function('navigation', 'window', script)(navigation, { navigation })
  navigation.addEventListener('navigate', () => { takenOver = true }) // the runtime's listener, registered later
  const e = Object.assign(new Event('navigate'), { destination: { url: new URL(url, 'https://clarusjs.com').href } })
  navigation.dispatchEvent(e)
  return takenOver
}

test('an archived page loads pages outside its version normally: its navigator only takes over its own', () => {
  const html = markSnapshot(page(''), opts)
  const script = /<head><script>([\s\S]*?)<\/script>/.exec(html)?.[1]
  expect(script, 'first in <head>, before the site\'s module scripts').toBeTruthy()
  const takesOver = navigateWith(script!)
  expect(takesOver('/v0.19/guide/forms')).toBe(true)
  expect(takesOver('/guide/forms')).toBe(false) // the latest docs: a full page load
  expect(takesOver('/v0.20/guide/forms')).toBe(false)
})

test('the latest docs load archived versions normally too (the guard in their <head>)', async () => {
  const { latestGuard } = await import('../scripts/versions/mark.ts')
  const takesOver = navigateWith(latestGuard)
  expect(takesOver('/guide/forms')).toBe(true)
  expect(takesOver('/v0.19/guide/forms')).toBe(false)
  expect(takesOver('/v1/')).toBe(false)
  expect(takesOver('/versions')).toBe(true)
})
