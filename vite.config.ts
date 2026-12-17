import { defineConfig } from 'vite'
import gpuRates from './data/gpu.json' with { type: 'json' }
import llmRates from './data/llm.json' with { type: 'json' }
import { gpuRows, llmRows, sponsorshipContact } from './src/views.ts'
import { robots, setSiteMetadata, sitemap, siteOrigin } from './scripts/site.mjs'

const origin = siteOrigin(process.env.SITE_URL)

export default defineConfig({
  plugins: [{
    name: 'render-price-snapshot',
    transformIndexHtml(html) {
      const updated = [...gpuRates, ...llmRates].map(rate => rate.last_updated).sort().at(-1)!
      const readable = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(updated))
      return setSiteMetadata(html, origin)
        .replace('<!-- gpu-rows -->', () => gpuRows([...gpuRates].sort((a, b) => a.usd - b.usd)))
        .replace('<!-- llm-rows -->', () => llmRows([...llmRates].sort((a, b) => a.input - b.input)))
        .replace('<!-- gpu-count -->', String(gpuRates.length))
        .replace('<!-- llm-count -->', String(llmRates.length))
        .replace('<!-- snapshot-date -->', `<time datetime="${updated}">${readable}</time>`)
        .replace('<!-- gpu-sponsorship-contact -->', () => sponsorshipContact(process.env.SPONSORSHIP_EMAIL, 'GPU featured listing'))
        .replace('<!-- llm-sponsorship-contact -->', () => sponsorshipContact(process.env.SPONSORSHIP_EMAIL, 'API featured listing'))
    },
    generateBundle() {
      if (origin) {
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots(origin) })
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(origin) })
      }
    },
  }],
})
