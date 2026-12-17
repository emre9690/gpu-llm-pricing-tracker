import test from 'node:test'
import assert from 'node:assert/strict'
import gpu from '../data/gpu.json' with { type: 'json' }
import llm from '../data/llm.json' with { type: 'json' }
import { gpuAlternatives, gpuQuote, llmLimit, llmQuotes, readWorkload } from '../src/pricing.ts'
import { gpuRows, llmRows, sponsorshipContact, workloadInput } from '../src/views.ts'

test('all pricing rows identify their source and update date', () => {
  for (const rows of [gpu, llm]) {
    assert.equal(new Set(rows.map(row => row.id)).size, rows.length)
    for (const row of rows) {
      assert.equal(new URL(row.source_url).protocol, 'https:')
      assert.match(row.last_updated, /^\d{4}-\d{2}-\d{2}$/)
      assert.ok('gpu' in row ? row.usd > 0 && row.bundle >= 1 : row.input > 0 && row.output > 0)
      if ('model' in row) {
        assert.ok(row.context_window > 0 && row.max_output > 0 && row.max_output <= row.context_window, row.id)
        assert.equal(new URL(row.limits_source_url ?? row.source_url).protocol, 'https:')
      }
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

test('Groq estimates exclude workloads over the combined context window', () => {
  const atLimit = llmQuotes(llm, 1000, 120000, 11072).filter(quote => quote.rate.provider === 'Groq')
  assert.equal(atLimit.length, 2)
  const overLimit = llmQuotes(llm, 1000, 120000, 11073).map(quote => quote.rate.provider)
  assert.ok(!overLimit.includes('Groq'))
  assert.ok(overLimit.includes('OpenAI'))
})

test('retired Groq rates are not listed', () => {
  assert.ok(llm.filter(rate => rate.provider === 'Groq').every(rate => rate.id.startsWith('groq-gpt-oss-')))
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

test('query inputs default only when omitted and reject invalid values without clamping', () => {
  assert.equal(readWorkload('requests', null), 10000)
  assert.equal(readWorkload('requests', ''), null)
  assert.equal(readWorkload('requests', 'Infinity'), null)
  assert.equal(readWorkload('hours', '7.25'), 7.25)
  assert.equal(readWorkload('hours', '90'), null)
  assert.equal(readWorkload('hours', '7.10'), null)
  assert.equal(readWorkload('count', '-2'), null)
  assert.equal(readWorkload('days', '0'), 0)
  assert.match(workloadInput('hours', 'Hours / day', '90'), /value=""/)
})

test('zero-cost ties are ranked by the requested token mix or equal input and output when empty', () => {
  const rates = [{ id: 'expensive', input: 10, output: 10 }, { id: 'cheap-input', input: 1, output: 8 }, { id: 'cheap-output', input: 2, output: 1 }]
  const ids = (requests, input, output) => llmQuotes(rates, requests, input, output).map(quote => [quote.rate.id, quote.total])
  assert.deepEqual(ids(0, 10, 0), [['cheap-input', 0], ['cheap-output', 0], ['expensive', 0]])
  assert.deepEqual(ids(25, 0, 0), [['cheap-output', 0], ['cheap-input', 0], ['expensive', 0]])
})

test('sponsorship inquiries use the configured mailbox and placement-specific subject', () => {
  for (const subject of ['GPU featured listing', 'API featured listing']) {
    const link = sponsorshipContact(' vendor+ads@compute-ledger.test ', subject)
    assert.match(link, /rel="sponsored noopener"/)
    const target = new URL(link.match(/href="([^"]+)"/)[1])
    assert.equal(target.protocol, 'mailto:')
    assert.equal(decodeURIComponent(target.pathname), 'vendor+ads@compute-ledger.test')
    assert.equal(target.searchParams.get('subject'), subject)
  }
})

test('sponsorship inquiry links percent-encode apostrophes in the mailbox', () => {
  const link = sponsorshipContact("o'brien@compute-ledger.test", 'GPU featured listing')
  assert.match(link, /href="mailto:o%27brien@compute-ledger\.test\?subject=GPU%20featured%20listing"/)
})

test('sponsorship inquiries do not render a link without a usable address', () => {
  for (const email of [undefined, ' ', 'advertise@example.com', 'ads@vendor.test?bcc=other@vendor.test']) {
    assert.equal(sponsorshipContact(email, 'GPU featured listing'), '<span class="slot-note">Not accepting sponsorship inquiries yet</span>')
  }
})

test('workload fields request numeric keyboards and preserve fractional GPU hours', () => {
  assert.match(workloadInput('hours', 'Hours / day', '7.25'), /^<label>Hours \/ day<input .*type="number" inputmode="decimal".*step="0.25" value="7.25"><\/label>$/)
  for (const key of ['count', 'days', 'requests', 'input', 'output']) {
    assert.match(workloadInput(key, key, null), /type="number" inputmode="numeric".*step="1"/)
  }
})
