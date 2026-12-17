import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { robots, setSiteMetadata, sitemap, siteOrigin } from './site.mjs'

const root = resolve(process.env.BUILD_DIR || fileURLToPath(new URL('../dist/', import.meta.url)))
const site = siteOrigin(process.env.SITE_URL)
const port = Number(process.env.PORT || 4100)
const files = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
}
const index = setSiteMetadata(await readFile(resolve(root, 'index.html'), 'utf8'), site)

function encoding(header) {
  const accepted = new Map(String(header ?? '').split(',').map(item => {
    const [name, ...params] = item.trim().toLowerCase().split(';')
    const weight = params.map(param => param.trim()).find(param => param.startsWith('q='))
    return [name, weight ? Number(weight.slice(2)) : 1]
  }))
  const weight = name => accepted.get(name) ?? accepted.get('*') ?? 0
  const brotli = weight('br')
  const gzip = weight('gzip')
  if (brotli > 0 && brotli >= gzip) return 'br'
  if (gzip > 0) return 'gzip'
}

createServer(async (request, response) => {
  const reply = (status, body, type = 'text/plain; charset=utf-8', cache = 'no-cache') => {
    const headers = { 'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' }
    if (status === 200) {
      headers.ETag = `W/"${createHash('sha256').update(body).digest('base64url')}"`
      const compressible = !type.startsWith('image/') || type === 'image/svg+xml'
      if (compressible) headers.Vary = 'Accept-Encoding'
      const tags = request.headers['if-none-match']?.split(',').map(tag => tag.trim())
      if (tags?.includes('*') || tags?.some(tag => tag.replace(/^W\//, '') === headers.ETag.slice(2))) {
        response.writeHead(304, headers)
        return response.end()
      }
      const selected = compressible && Buffer.byteLength(body) >= 1024 ? encoding(request.headers['accept-encoding']) : undefined
      if (selected === 'br') body = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
      if (selected === 'gzip') body = gzipSync(body)
      if (selected) headers['Content-Encoding'] = selected
      headers['Content-Length'] = Buffer.byteLength(body)
    }
    response.writeHead(status, headers)
    response.end(request.method === 'HEAD' ? undefined : body)
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD')
    return reply(405, 'Method not allowed')
  }
  let path, origin, url
  try {
    url = new URL(request.url, 'http://localhost')
    path = decodeURIComponent(url.pathname)
    const protocol = request.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'
    const host = request.headers.host
    origin = site ?? new URL(`${protocol}://${host || 'localhost'}`).origin
  } catch {
    return reply(400, 'Bad request')
  }
  if (path === '/robots.txt') return reply(200, robots(origin))
  if (path === '/sitemap.xml') return reply(200, sitemap(origin), 'application/xml; charset=utf-8')
  if (path === '/index.html') {
    response.setHeader('Location', `/${url.search}`)
    return reply(308, '')
  }
  if (path === '/') {
    if (site) response.setHeader('Link', `<${site}/>; rel="canonical"`)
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
