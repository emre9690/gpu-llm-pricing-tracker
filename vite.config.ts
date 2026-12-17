import { defineConfig } from 'vite'
import gpuRates from './data/gpu.json' with { type: 'json' }
import llmRates from './data/llm.json' with { type: 'json' }
import { gpuRows, llmRows } from './src/views.ts'

export default defineConfig({
  plugins: [{
    name: 'render-price-snapshot',
    transformIndexHtml(html) {
      const updated = [...gpuRates, ...llmRates].map(rate => rate.last_updated).sort().at(-1)!
      const readable = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(updated))
      return html
        .replace('<!-- gpu-rows -->', () => gpuRows([...gpuRates].sort((a, b) => a.usd - b.usd)))
        .replace('<!-- llm-rows -->', () => llmRows([...llmRates].sort((a, b) => a.input - b.input)))
        .replace('<!-- gpu-count -->', String(gpuRates.length))
        .replace('<!-- llm-count -->', String(llmRates.length))
        .replace('<!-- snapshot-date -->', `<time datetime="${updated}">${readable}</time>`)
    },
  }],
})
