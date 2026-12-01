// The built output: what the sitemap reads from built pages, precompressed copies and serving them in preview, and
// rebuilding on changes (vite build --watch).
import type { IncomingMessage, ServerResponse } from 'node:http'
import { existsSync, readdirSync, readFileSync, watch as watchFs, writeFileSync } from 'node:fs'
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib'
import { resolve, sep } from 'node:path'
import { acceptsEncoding } from './node.ts'

/** An attribute of a built <meta> or <link> in any valid form: "x", 'x' or unquoted (transformHead output isn't normalized). */
export function metaAttr(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((v) => v !== undefined)
}

/**
 * A sitemap lastmod's time (ms), or NaN: a calendar date (2026-02-30 isn't one, though Date.parse rolls it over to
 * March 2), optionally with a time and a zone, as sitemaps allow.
 */
export function lastmodTime(value: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/.exec(value)
  if (!m) return NaN
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const day = new Date(Date.UTC(y, mo - 1, d))
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return NaN
  return Date.parse(m[4] ? value : `${value}T00:00:00Z`)
}

/**
 * vite preview serves a file's precompressed copy (`x.js.br`, `x.js.gz`, written by `compress`) when the browser
 * accepts it, as nginx gzip_static and production hosts do, so what preview measures is what ships. It only points
 * the request at the copy: Vite's static server (sirv) then sends it with `Content-Encoding` and the original's type.
 */
export function precompressed(req: IncomingMessage, res: ServerResponse, outDir: string, base: string): void {
  // A byte range is of the file as stored: the original.
  if ((req.method !== 'GET' && req.method !== 'HEAD') || req.headers.range) return
  const [path, query] = (req.url ?? '/').split('?') as [string, string | undefined]
  if (!path.startsWith(base)) return
  let file: string
  try {
    file = resolve(outDir, decodeURIComponent(path.slice(base.length)))
  } catch {
    return
  }
  if (!file.startsWith(outDir + sep) || !existsSync(file)) return
  const copies = (['br', 'gzip'] as const).filter((enc) => existsSync(file + (enc === 'br' ? '.br' : '.gz')))
  if (!copies.length) return
  // Which file answers depends on Accept-Encoding.
  res.setHeader('Vary', 'Accept-Encoding')
  const accept = String(req.headers['accept-encoding'] ?? '')
  const pick = copies.find((enc) => acceptsEncoding(accept, enc))
  if (pick) req.url = `${path}${pick === 'br' ? '.br' : '.gz'}${query === undefined ? '' : `?${query}`}`
}


/**
 * Precompressed copies for self-hosted servers that serve them directly (nginx gzip_static/brotli_static, Caddy
 * precompressed): `x.html.br` and `x.html.gz` next to each text file, kept only when smaller than the original.
 */
export function precompress(dir: string): void {
  for (const name of readdirSync(dir, { recursive: true }) as string[]) {
    if (!/\.(html|js|css|svg|json|xml)$/.test(name)) continue
    const file = resolve(dir, name)
    const data = readFileSync(file)
    const br = brotliCompressSync(data, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11, [zlibConstants.BROTLI_PARAM_SIZE_HINT]: data.length } })
    const gz = gzipSync(data, { level: 9 })
    if (br.length < data.length) writeFileSync(file + '.br', br)
    if (gz.length < data.length) writeFileSync(file + '.gz', gz)
  }
}

/**
 * vite build --watch: run `once` (the whole build) again after each change under src/ or public/, debounced and one
 * at a time. A failed rebuild is logged and the next change tries again. The watcher is on the builder (closable).
 */
export function watchApp(builder: { config: { root: string; logger: { info(m: string): void; error(m: string): void } } }, once: () => Promise<void>): void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = Promise.resolve()
  const rebuild = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      running = running.then(once).then(
        () => builder.config.logger.info('clarusjs: rebuilt'),
        (err) => builder.config.logger.error(`clarusjs: rebuild failed: ${(err as Error)?.message ?? err}`),
      )
    }, 100)
  }
  const watchers = ['src', 'public'].filter((d) => existsSync(resolve(builder.config.root, d))).map((d) => watchFs(resolve(builder.config.root, d), { recursive: true }, rebuild))
  ;(builder as { clarusjsWatcher?: { close(): Promise<void> } }).clarusjsWatcher = {
    async close() {
      clearTimeout(timer)
      for (const w of watchers) w.close()
      await running
    },
  }
}

