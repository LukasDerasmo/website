// Serves a built folder the way GitHub Pages does, so tests see what visitors will see.
// /foo/ -> foo/index.html, /foo -> 301 to /foo/ when that folder exists, anything missing -> 404.html with status 404.
// Usage: node scripts/serve.mjs [dir=dist] [port=4174]
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
}

export function serve(dir = 'dist', port = 4174) {
  const root = resolve(dir)
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://x')
    let path = normalize(decodeURIComponent(url.pathname)).replace(/\\/g, '/')
    if (path.includes('..')) {
      res.writeHead(400).end()
      return
    }
    let file = join(root, path)
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(301, { Location: path + '/' + url.search }).end()
        return
      }
      file = join(file, 'index.html')
    }
    let status = 200
    if (!existsSync(file) || statSync(file).isDirectory()) {
      status = 404
      file = join(root, '404.html')
    }
    const body = existsSync(file) ? readFileSync(file) : Buffer.from('Not found')
    res.writeHead(status, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' })
    res.end(req.method === 'HEAD' ? undefined : body)
  })
  return new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, () => ok(server))
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir = 'dist', port = '4174'] = process.argv.slice(2)
  await serve(dir, Number(port))
  console.log(`Serving ${dir} at http://localhost:${port}/`)
}
