// Dev updates: what the browser gets after an edit. An edit that changed only a component's <style> updates just its
// stylesheet (#728); an island swaps itself in place (#53); anything else only the server sees reloads the page.
import { readFileSync } from 'node:fs'
import { isRunnableDevEnvironment, type EnvironmentModuleNode, type HotUpdateOptions } from 'vite'
import { ENTRY } from './shared.ts'

export type StyleEdits = {
  /** A component compiled from this source: the baseline its next edit is compared with. */
  compiled(file: string, source: string): void
  /** Did the file's latest edit change only the CSS inside its <style> blocks? Asked once per edit by each environment. */
  styleOnly(file: string): boolean
}

/** Tells an edit that only changed a component's styles from one that changed its markup. */
export function styleEdits(): StyleEdits {
  const compiledSource = new Map<string, string>()
  const verdicts = new Map<string, { text: string; styleOnly: boolean }>()
  const withoutStyles = (text: string) => text.replace(/<style[\s>][\s\S]*?<\/style>/gi, '')
  const hasStyle = (text: string) => /<style[\s>]/i.test(text)
  return {
    compiled: (file, source) => { compiledSource.set(file, source) },
    styleOnly(file) {
      let text: string
      try { text = readFileSync(file, 'utf8') } catch { return false }
      const known = verdicts.get(file)
      if (known?.text === text) return known.styleOnly
      const before = compiledSource.get(file)
      // A first <style>, or the last one gone: the pages' stylesheet links change, so it isn't style-only.
      const verdict = before !== undefined && hasStyle(before) && hasStyle(text) && withoutStyles(before) === withoutStyles(text)
      verdicts.set(file, { text, styleOnly: verdict })
      return verdict
    },
  }
}

/**
 * The plugin's hotUpdate, for the environment `environment`. A change only the server's modules see (a page, a layout,
 * a stateless component, a loader) is a full reload: the browser has nothing to update. Changes the browser has loaded
 * go through its own HMR (islands swap in place). Loaded means a module it imported (with an id): a stylesheet that only
 * watches the file (Tailwind scanning a template for classes) puts a file-only entry in the browser's graph, and updates
 * the CSS but not the markup.
 */
export function hotUpdate(environment: string, { file, modules, server }: HotUpdateOptions, isComponent: (file: string) => boolean, edits: StyleEdits): EnvironmentModuleNode[] | void {
  // Only the CSS in its <style> changed (#728): Vite's update of its stylesheet (note.tscl.css) is all the page needs.
  // No reload, no island swap; the server's compiled markup is unchanged. (The stylesheet watches the component: its
  // update comes from the file's watch entry, kept; an island's module isn't.)
  if (isComponent(file) && edits.styleOnly(file)) return environment === 'client' ? modules.filter((m) => !(m.id && m.type === 'js')) : []
  if (environment !== 'ssr' || !modules.length) return
  // Which components a page uses, and which have a <style>, may have changed: the server entry recomputes its
  // stylesheet links on the next request.
  const entry = '\0' + ENTRY
  const env = server.environments.ssr
  const mod = env.moduleGraph.getModuleById(entry)
  if (mod) env.moduleGraph.invalidateModule(mod)
  if (isRunnableDevEnvironment(env)) { const evaluated = env.runner.evaluatedModules.getModuleById(entry); if (evaluated) env.runner.evaluatedModules.invalidateModule(evaluated) }
  if ([...(server.environments.client.moduleGraph.getModulesByFile(file) ?? [])].some((m) => m.id && m.type === 'js')) return
  server.environments.client.hot.send({ type: 'full-reload' })
}
