export function siteOrigin(value) {
  if (!value) return undefined
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password
      || !/^(?:[\w.-]+|\[[\da-f:]+\])$/i.test(url.hostname)
      || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('SITE_URL must be an HTTP(S) site origin')
  }
  return url.origin
}

export function setSiteMetadata(html, origin) {
  if (!origin) return html
  const image = `${origin}/social-card.png`
  return html.replace(/<!-- site-metadata -->[\s\S]*?<!-- \/site-metadata -->/, () => `<!-- site-metadata -->
  <link rel="canonical" href="${origin}/">
  <meta property="og:url" content="${origin}/">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Compute Ledger: GPU cloud and LLM API pricing with workload calculators.">
  <!-- /site-metadata -->`)
}

export function robots(origin) {
  return `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
}

export function sitemap(origin) {
  const safeOrigin = origin.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${safeOrigin}/</loc></url></urlset>\n`
}
