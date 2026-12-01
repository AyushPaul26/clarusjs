// clarusjs migrate over files: the .tscl files under the given paths, each through migrate(). Node only.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { migrate } from './migrate.ts'

const tsclUnder = (path: string): string[] =>
  statSync(path).isDirectory()
    ? readdirSync(path).filter((n) => n !== 'node_modules' && !n.startsWith('.')).flatMap((n) => tsclUnder(join(path, n)))
    : path.endsWith('.tscl') ? [path] : []

/** Each .tscl file under `paths` that migrate() would change (written with `write`), and its notes. */
export function migrateFiles(paths: string[], write: boolean): { changed: string[]; notes: string[] } {
  const changed: string[] = []
  const notes: string[] = []
  for (const file of paths.flatMap(tsclUnder)) {
    const source = readFileSync(file, 'utf8')
    const name = relative(process.cwd(), file)
    const out = migrate(source, name)
    notes.push(...out.notes)
    if (out.code === source) continue
    changed.push(name)
    if (write) writeFileSync(file, out.code)
  }
  return { changed, notes }
}
