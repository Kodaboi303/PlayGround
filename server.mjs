import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { extname, resolve, join } from 'node:path'

const root = resolve(process.argv[2] || 'dist')
const port = Number(process.argv[3] || process.env.PORT || 3000)
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
}

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid PORT: ${port}`)
if (!statSync(root).isDirectory() || !statSync(join(root, 'index.html')).isFile()) {
  throw new Error(`Static directory ${root} must contain index.html`)
}

createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const candidate = resolve(root, `.${pathname}`)
    if (candidate !== root && !candidate.startsWith(`${root}/`)) {
      res.writeHead(403).end('Forbidden')
      return
    }
    let file = candidate
    try {
      if (statSync(file).isDirectory()) file = join(file, 'index.html')
      if (!statSync(file).isFile()) throw new Error('not file')
    } catch {
      file = join(root, 'index.html')
    }
    const body = readFileSync(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
    res.end(body)
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Unable to serve this page')
  }
}).listen(port, '0.0.0.0', () => console.log(`Static app serving ${root} on port ${port}`))
