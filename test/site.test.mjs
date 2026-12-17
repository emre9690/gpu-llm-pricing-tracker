import test from 'node:test'
import assert from 'node:assert/strict'
import { robots, setSiteMetadata, sitemap, siteOrigin } from '../scripts/site.mjs'

test('canonical, social and crawl metadata use the same production origin', () => {
  const origin = siteOrigin('https://compute.example/')
  const template = '<head><!-- site-metadata --><!-- /site-metadata --></head>'
  const html = setSiteMetadata(template, origin)
  assert.match(html, /rel="canonical" href="https:\/\/compute\.example\/"/)
  assert.match(html, /property="og:image" content="https:\/\/compute\.example\/social-card\.png"/)
  const updated = setSiteMetadata(html, 'https://new.example')
  assert.equal(updated.match(/rel="canonical"/g).length, 1)
  assert.doesNotMatch(updated, /compute\.example/)
  assert.match(robots(origin), /Sitemap: https:\/\/compute\.example\/sitemap\.xml/)
  assert.match(sitemap(origin), /<loc>https:\/\/compute\.example\/<\/loc>/)
  assert.throws(() => siteOrigin('https://compute.example/preview'), /site origin/)
})
