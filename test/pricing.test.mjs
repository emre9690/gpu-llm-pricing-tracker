import test from 'node:test'
import assert from 'node:assert/strict'
import gpu from '../data/gpu.json' with { type: 'json' }
import llm from '../data/llm.json' with { type: 'json' }
import { gpuAlternatives, gpuQuote, llmLimit, llmQuotes, readWorkload } from '../src/pricing.ts'
import { gpuRows, llmRows } from '../src/views.ts'

test('all pricing rows identify their source and update date', () => {
  for (const rows of [gpu, llm]) {
    assert.equal(new Set(rows.map(row => row.id)).size, rows.length)
    for (const row of rows) {
      assert.equal(new URL(row.source_url).protocol, 'https:')
      assert.match(row.last_updated, /^\d{4}-\d{2}-\d{2}$/)
      assert.ok('gpu' in row ? row.usd > 0 && row.bundle >= 1 : row.input > 0 && row.output > 0)
    }
  }
  assert.match(gpuRows(gpu), /Approximately/)
  assert.match(llmRows(llm), /OpenAI/)
})

test('GPU estimates bill whole instances and alternatives rank by total, not unit price', () => {
  const selected = { id: 'selected', gpu: 'H100', bundle: 8, usd: 3 }
  assert.deepEqual(gpuQuote(selected, 9, 6, 2), { rate: selected, billed: 16, total: 576 })
  const rates = [selected, { id: 'bundle', gpu: 'H100', bundle: 8, usd: 1 }, { id: 'single', gpu: 'H100', bundle: 1, usd: 2 }, { id: 'other', gpu: 'H200', bundle: 1, usd: 1 }]
  assert.deepEqual(gpuAlternatives(rates, selected, 1, 2, 3).map(quote => [quote.rate.id, quote.total]), [['single', 12], ['bundle', 48]])
})

test('GPU rows show the full hourly charge only when there is a bundle', () => {
  assert.match(gpuRows(gpu.filter(rate => rate.id === 'together-h100')), /8 GPUs min · \$31\.92\/instance-hr/)
  assert.doesNotMatch(gpuRows(gpu.filter(rate => rate.id === 'vast-h100')), /instance-hr/)
})

test('API estimates combine input and output over 30 days, ranking applicable base rates', () => {
  const rates = [{ id: 'a', input: 4, output: 2 }, { id: 'b', input: 1, output: 10 }, { id: 'c', input: 0.01, output: 0.02, max_base_input: 500 }]
  assert.deepEqual(llmQuotes(rates, 1000, 1000, 2000).map(quote => [quote.rate.id, quote.total]), [['a', 240], ['b', 630]])
  assert.equal(llmQuotes(rates, 0, 500, 0).length, 3)
})

test('retired Groq rates are not listed', () => {
  assert.ok(llm.every(rate => rate.provider !== 'Groq'))
})

test('DeepSeek estimates exclude workloads beyond the published context or output limit', () => {
  const rates = llm.filter(rate => rate.provider === 'DeepSeek')
  assert.equal(rates.length, 2)
  assert.equal(llmQuotes(rates, 1000, 616000, 384000).length, 2)
  assert.equal(llmQuotes(rates, 1000, 616001, 384000).length, 0)
  assert.equal(llmQuotes(rates, 1000, 1000, 384001).length, 0)
  assert.deepEqual(llmLimit(rates[0], 616001, 384000), { label: 'combined context window', tokens: 1000000 })
  assert.deepEqual(llmLimit(rates[0], 1000, 384001), { label: 'maximum output', tokens: 384000 })
})

test('query inputs handle blank or invalid values and constrain numeric limits', () => {
  assert.equal(readWorkload('requests', null), 10000)
  assert.equal(readWorkload('requests', 'Infinity'), 10000)
  assert.equal(readWorkload('hours', '7.25'), 7.25)
  assert.equal(readWorkload('hours', '90'), 24)
  assert.equal(readWorkload('count', '-2'), 1)
  assert.equal(readWorkload('days', '0'), 0)
})
