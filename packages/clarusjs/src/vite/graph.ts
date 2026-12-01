// Which files make up each page: its layouts, the components it uses (transitively, packages too), the stylesheets
// they import, and their loaders. The dev server links and the build bundles from it.
import { existsSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { parse } from '../compiler/parse.ts'
import { autoImport, type ComponentNames } from '../compiler/components.ts'
import { resolvePackage } from './build.ts'
import type { RouteParts } from './manifest.ts'
import { resolveAlias, type Alias } from './aliases.ts'
import { modeFor, routeMatches, type ModeTable } from '../server/modes.ts'
import { isPageFile, routeFromFile } from '../server/handler.ts'
import { real } from './shared.ts'

/** How the plugin finds and reads component files: .tscl, plus the extensions of its page sources. */
export type Files = {
  find(dir: string): string[]
  /** The page files under src/pages: not the + files (layouts). */
  pages(root: string): string[]
  /** A page's folder and config layouts (#456), for compile(); undefined for other files. */
  layouts(file: string, root: string): string[] | undefined
  /** The automatic component names (#458), for compile(); undefined when off. */
  names(root: string): ComponentNames | undefined
  read(file: string, root: string): string
  /** Every component of the app: those under src/, and every .tscl their @imports reach, in packages too. */
  components(root: string): string[]
}

/** Each file's parse for the page graph, by its source (and the component names auto-imports read). */
const parsedForGraph = new Map<string, { text: string; names: string; parsed: ReturnType<typeof parse> }>()

/**
 * Each page's stylesheets (absolute paths), from its own `@import './x.css'` and its components', transitively.
 * Dependencies come first, so a layout's base CSS is linked before what the page adds.
 */
export function pageGraph(root: string, files: Files, aliases: Alias[] = []): Map<string, { css: string[]; components: string[] }> {
  const deps = new Map<string, { css: string[]; components: string[] }>()
  const names = files.names(root)
  const namesKey = JSON.stringify(names ?? null) // a new object each call: compared by content
  const read = (file: string) => {
    if (!deps.has(file)) {
      let parsed
      try {
        const text = files.read(file, root)
        // Parsed once per source: the dev server rebuilds this graph after edits (#728), and most files didn't change.
        const known = parsedForGraph.get(file)
        if (known?.text === text && known.names === namesKey) parsed = known.parsed
        else {
          parsed = parse(text, file)
          // Components used by their tag (automatic imports, libraries too) are the page's as well.
          if (names) autoImport(parsed, names, file, text)
          parsedForGraph.set(file, { text, names: namesKey, parsed })
        }
      } catch { parsed = null } // errors surface on compile
      // Relative to the file, or root-relative ('/src/layouts/docs.tscl', as Vite resolves it).
      const near = (from: string) => {
        const path = from.replace(/\?.*$/, '')
        return path.startsWith('/') ? resolve(root, `.${path}`) : resolve(dirname(file), path)
      }
      // A path alias (~/, tsconfig paths, Vite's resolve.alias), else a package specifier (from this file, then the app).
      const packageFile = (spec: string) => { const found = resolvePackage(root, file, spec); return found && realpathSync(found) }
      const bare = (from: string) => resolveAlias(from.replace(/\?.*$/, ''), aliases) ?? packageFile(from.replace(/\?.*$/, ''))
      deps.set(file, {
        css: parsed?.cssImports.map((c) => (/^[./]/.test(c.from) ? near(c.from) : bare(c.from))).filter((f): f is string => !!f) ?? [],
        // Components in packages too ('@clarusjs/theme-docs/layout.tscl'): their stylesheets are the page's as well.
        components: parsed?.imports.map((imp) => (/^[./]/.test(imp.from) ? near(imp.from) : bare(imp.from))).filter((f): f is string => !!f) ?? [],
      })
    }
    return deps.get(file)!
  }
  const collect = (file: string, out: string[], seen: Set<string>) => {
    if (seen.has(file)) return
    seen.add(file)
    const { css, components } = read(file)
    for (const c of components) if (existsSync(c)) collect(c, out, seen)
    for (const sheet of css) if (!out.includes(sheet)) out.push(sheet)
  }
  const pages = new Map<string, { css: string[]; components: string[] }>()
  for (const file of files.pages(root)) {
    const css: string[] = []
    const seen = new Set<string>()
    // Its folder and config layouts (#472) wrap it: their stylesheets, components and loaders are the page's too.
    for (const layout of pageLayouts(root, file, files)) collect(resolve(root, `.${layout}`), css, seen)
    collect(file, css, seen)
    seen.delete(file)
    pages.set(routeFromFile(`/${relative(root, file).split(sep).join('/')}`), { css, components: [...seen] })
  }
  return pages
}

/** A page's folder and config layouts as root paths, outermost first; none with `@layout none`. */
export function pageLayouts(root: string, file: string, files: Files): string[] {
  const layouts = files.layouts(file, root) ?? []
  try {
    return layouts.length && parse(files.read(file, root), file).layout === 'none' ? [] : layouts
  } catch {
    return layouts // compile reports it
  }
}

/** Each page's layouts and guards (#472), for the route manifest: what `clarusjs explain` lists. Paths from the root. */
export function routeParts(root: string, files: Files): RouteParts[] {
  return files.pages(root).map((file) => {
    const rel = relative(root, file).split(sep).join('/')
    const folders = rel.replace(/^src\/pages\//, '').split('/').slice(0, -1)
    const guards: string[] = []
    for (let i = 0; i <= folders.length; i++) {
      const guard = ['src/pages', ...folders.slice(0, i), '+guard.ts'].join('/')
      if (existsSync(resolve(root, guard))) guards.push(guard)
    }
    return { route: routeFromFile(`/${rel}`), layouts: pageLayouts(root, file, files).map((l) => l.replace(/^\//, '')), guards }
  })
}

/**
 * A page's layouts (#456), outermost first, as root paths: the config layouts whose patterns take its route, then each
 * +layout.tscl from src/pages down to its folder. None for a file that isn't a page.
 */
export function layoutsFor(root: string, file: string, config: { layout: string; include?: string[]; exclude?: string[] }[]): string[] | undefined {
  const pages = resolve(root, 'src/pages')
  const rel = relative(pages, file)
  if (rel.startsWith('..') || isAbsolute(rel) || !isPageFile(file.split(sep).join('/'))) return undefined
  const route = routeFromFile(`/src/pages/${rel.split(sep).join('/')}`)
  const out = config
    .filter((l) => (l.include ?? ['/*']).some((p) => routeMatches(route, p)) && !(l.exclude ?? []).some((p) => routeMatches(route, p)))
    .map((l) => l.layout)
  // In dev, adding or removing a +layout.tscl compiles the pages under it again (configureServer: relayout).
  const folders = dirname(rel) === '.' ? [] : dirname(rel).split(sep)
  for (let i = 0; i <= folders.length; i++) {
    const layout = resolve(pages, ...folders.slice(0, i), '+layout.tscl')
    if (existsSync(layout)) out.push(`/${relative(root, layout).split(sep).join('/')}`)
  }
  return out
}

/**
 * A component's loader (#97): a .load.ts next to a .tscl outside src/pages (there it's the page's data), or none. A
 * folder layout's is its +layout.load.ts (#472).
 */
export function componentLoaderOf(root: string, file: string): string | undefined {
  if (!file.endsWith('.tscl')) return undefined
  if (real(file).startsWith(real(resolve(root, 'src/pages')) + sep) && !file.endsWith(`${sep}+layout.tscl`) && !file.endsWith('/+layout.tscl')) return undefined
  const loader = file.replace(/\.tscl$/, '.load.ts')
  return existsSync(loader) ? loader : undefined
}

/** Client-mode pages: route (as the file names it) → absolute file. */
export function clientPages(appRoot: string, modes: ModeTable, files: Files): Map<string, string> {
  const pages = new Map<string, string>()
  for (const file of files.pages(appRoot)) {
    const route = routeFromFile(`/${relative(appRoot, file).split(sep).join('/')}`)
    if (modeFor(route, modes) === 'client') pages.set(route, file)
  }
  return pages
}
