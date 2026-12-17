import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist/', import.meta.url)).replace(new RegExp(`${sep}$`), '')
const address = new URL(process.env.SITE_URL || 'http://localhost')
const port = Number(process.env.PORT || 4100)
const files = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
}
const index = await readFile(resolve(root, 'index.html'))

createServer(async (request, response) => {
  const reply = (status, body, type = 'text/plain; charset=utf-8', cache = 'no-cache') => {
    response.writeHead(status, { 'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' })
    response.end(request.method === 'HEAD' ? undefined : body)
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD')
    return reply(405, 'Method not allowed')
  }
  let path, origin
  try {
    path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const protocol = request.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'
    const host = request.headers.host
    origin = process.env.SITE_URL ? address.origin : new URL(`${protocol}://${host || 'localhost'}`).origin
  } catch {
    return reply(400, 'Bad request')
  }
  if (path === '/robots.txt') return reply(200, `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
  if (path === '/sitemap.xml') {
    const safeOrigin = origin.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return reply(200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${safeOrigin}/</loc></url></urlset>\n`, 'application/xml; charset=utf-8')
  }
  if (path === '/' || path === '/index.html') {
    if (process.env.SITE_URL) response.setHeader('Link', `<${origin}/>; rel="canonical"`)
    return reply(200, index, files['.html'])
  }
  const file = resolve(root, `.${path}`)
  const type = files[extname(file)]
  if (!file.startsWith(root + sep) || !type) return reply(404, 'Not found')
  try {
    return reply(200, await readFile(file), type, path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache')
  } catch (error) {
    return error.code === 'ENOENT' || error.code === 'ENOTDIR' ? reply(404, 'Not found') : reply(500, 'Internal server error')
  }
}).listen(port, '0.0.0.0', () => console.log(`Compute Ledger listening on http://localhost:${port}`))
