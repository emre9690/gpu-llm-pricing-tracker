import test from 'node:test'
import assert from 'node:assert/strict'
import gpu from '../data/gpu.json' with { type: 'json' }
import llm from '../data/llm.json' with { type: 'json' }
import { gpuAlternatives, gpuQuote, llmQuotes, readWorkload } from '../src/pricing.ts'
import { gpuRows, llmRows, sponsorshipContact, workloadInput } from '../src/views.ts'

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

test('query inputs handle blank or invalid values and constrain numeric limits', () => {
  assert.equal(readWorkload('requests', null), 10000)
  assert.equal(readWorkload('requests', 'Infinity'), 10000)
  assert.equal(readWorkload('hours', '7.25'), 7.25)
  assert.equal(readWorkload('hours', '90'), 24)
  assert.equal(readWorkload('count', '-2'), 1)
  assert.equal(readWorkload('days', '0'), 0)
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
