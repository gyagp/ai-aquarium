import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
}
export function serve(port = 5174) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
      const local = file.slice(root.length).split(sep)
      if (!file.startsWith(root) || !['src', 'public', 'vendor', 'docs', 'index.html'].includes(local[0]))
        throw Error()
      const data = await readFile(file)
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  return new Promise((done, reject) =>
    server.once('error', reject).listen(port, 'localhost', () => done(server)),
  )
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve()
  console.log('Aquarium  http://localhost:' + server.address().port + '/')
}
