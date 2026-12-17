import gpuData from '../data/gpu.json'
import llmData from '../data/llm.json'
import { gpuAlternatives, gpuQuote, llmLimit, llmQuotes, readWorkload, workload } from './pricing.ts'
import type { GpuRate, LlmRate } from './pricing.ts'
import { gpuRows, html, llmRows, money, number, rateMoney, workloadInput } from './views.ts'
import './style.css'

const gpuRates: GpuRate[] = gpuData
const llmRates: LlmRate[] = llmData
type WorkloadKey = keyof typeof workload
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const params = new URLSearchParams(location.search)
const models = [...new Set(gpuRates.map(rate => rate.gpu))].sort()
const providers = [...new Set(gpuRates.map(rate => rate.provider))].sort()

function options(values: string[]) {
  return values.map(value => `<option>${html(value)}</option>`).join('')
}

const gpuFilter = $<HTMLSelectElement>('gpu-filter')
const providerFilter = $<HTMLSelectElement>('gpu-provider')
const priceFilter = $<HTMLSelectElement>('gpu-price')
gpuFilter.insertAdjacentHTML('beforeend', options(models))
providerFilter.insertAdjacentHTML('beforeend', options(providers))
const gpuFilters = [['gpu-filter', gpuFilter], ['gpu-provider', providerFilter], ['gpu-price', priceFilter]] as const
for (const [param, filter] of gpuFilters) {
  const selected = params.get(param)
  if (selected && [...filter.options].some(option => option.value === selected)) filter.value = selected
  else if (selected !== null) updateUrlParams([[param, '']])
}

function updateUrlParams(values: [string, string][]) {
  const url = new URL(location.href)
  for (const [param, value] of values) {
    if (value) url.searchParams.set(param, value)
    else url.searchParams.delete(param)
  }
  if (url.href !== location.href) history.replaceState(null, '', url)
}

function sortable<T extends object>(
  name: 'gpu' | 'llm', initial: keyof T, rows: () => T[], render: (items: T[]) => string,
  update?: (count: number) => void,
) {
  let key = initial
  let direction = 1
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(`[data-table="${name}"] [data-sort]`)]
  const sortParam = `${name}-sort`
  const sharedSort = params.get(sortParam)
  const sharedKey = sharedSort?.replace(/^-/, '')
  if (buttons.some(button => button.dataset.sort === sharedKey)) {
    key = sharedKey as keyof T
    direction = sharedSort?.startsWith('-') ? -1 : 1
    if (key === initial && direction === 1) updateUrlParams([[sortParam, '']])
  } else if (sharedSort !== null) updateUrlParams([[sortParam, '']])
  const redraw = () => {
    for (const button of buttons) {
      const header = button.closest('th')
      if (button.dataset.sort === key) header?.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending')
      else header?.removeAttribute('aria-sort')
    }
    const items = rows().sort((a, b) => {
      const x = a[key]
      const y = b[key]
      return direction * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)))
    })
    $(`${name}-rows`).innerHTML = render(items) || `<tr><td colspan="${name === 'gpu' ? 4 : 5}">No offers match these filters.</td></tr>`
    update?.(items.length)
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const selected = button.dataset.sort as keyof T
      direction = selected === key ? -direction : 1
      key = selected
      updateUrlParams([[sortParam, key === initial && direction === 1 ? '' : `${direction === -1 ? '-' : ''}${String(key)}`]])
      redraw()
    })
  }
  redraw()
  return redraw
}

const clearGpuFilters = $<HTMLButtonElement>('gpu-clear')
const renderGpuTable = sortable('gpu', 'usd', () => gpuRates.filter(rate =>
  (!gpuFilter.value || gpuFilter.value === rate.gpu)
  && (!providerFilter.value || providerFilter.value === rate.provider)
  && (!priceFilter.value || rate.usd < Number(priceFilter.value))), gpuRows,
  count => {
    $('gpu-count').textContent = `${count} of ${gpuRates.length} offers · ≈ approximate`
    clearGpuFilters.hidden = !gpuFilters.some(([, filter]) => filter.value)
  })
function updateGpuFilters() {
  updateUrlParams(gpuFilters.map(([param, filter]) => [param, filter.value]))
  renderGpuTable()
}
for (const [, filter] of gpuFilters) filter.addEventListener('change', updateGpuFilters)
clearGpuFilters.addEventListener('click', () => {
  for (const [, filter] of gpuFilters) filter.value = ''
  updateGpuFilters()
  gpuFilter.focus()
})
sortable('llm', 'input', () => [...llmRates], llmRows)

for (const hint of document.querySelectorAll<HTMLElement>('.scroll-hint')) {
  const region = hint.nextElementSibling as HTMLElement
  const table = region.querySelector('table')!
  const pinnedHeader = table.querySelector('thead th')!
  region.addEventListener('focusin', ({ target }) => {
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return
    const cell = target.closest('th, td')
    if (!cell || cell === target || cell === pinnedHeader) return
    const overlap = pinnedHeader.getBoundingClientRect().right - target.getBoundingClientRect().left
    if (overlap > 0) region.scrollLeft -= overlap + 5
  })
  const observer = new ResizeObserver(() => {
    hint.hidden = region.scrollWidth <= region.clientWidth
    if (hint.hidden) region.removeAttribute('aria-describedby')
    else region.setAttribute('aria-describedby', hint.id)
  })
  observer.observe(region)
  observer.observe(table)
}

const gpuModel = $<HTMLSelectElement>('gpu-model')
const gpuOffer = $<HTMLSelectElement>('gpu-offer')
gpuModel.innerHTML = options(models)

function fillOffers(selected?: string) {
  const offers = gpuRates.filter(rate => rate.gpu === gpuModel.value)
    .sort((a, b) => a.usd - b.usd)
  gpuOffer.innerHTML = offers.map(rate => `<option value="${html(rate.id)}">${html(rate.provider)} · ${html(rate.offer)}</option>`).join('')
  if (selected && offers.some(rate => rate.id === selected)) gpuOffer.value = selected
}

const startOffer = gpuRates.find(rate => rate.id === params.get('offer'))
  ?? gpuRates.find(rate => rate.id === 'runpod-h100-pcie')
const sharedGpu = params.get('gpu')
gpuModel.value = sharedGpu && models.includes(sharedGpu) ? sharedGpu : startOffer?.gpu ?? models[0]
fillOffers(startOffer?.id)

const gpuFields = { count: 'GPUs', hours: 'Hours / day', days: 'Days' } as const
const llmFields = { requests: 'Requests / day', input: 'Avg. input tokens', output: 'Avg. output tokens' } as const
const allFields = [...Object.keys(gpuFields), ...Object.keys(llmFields)] as WorkloadKey[]

function addInputs(id: string, fields: Partial<Record<WorkloadKey, string>>) {
  $(id).innerHTML = (Object.entries(fields) as [WorkloadKey, string][])
    .map(([key, label]) => workloadInput(key, label, params.get(key))).join('')
  for (const key of Object.keys(fields)) {
    const input = $<HTMLInputElement>(key)
    input.required = true
    input.setAttribute('aria-describedby', `${key}-error`)
    input.insertAdjacentHTML('afterend', `<small class="field-error" id="${key}-error" hidden></small>`)
  }
}

addInputs('gpu-inputs', gpuFields)
addInputs('llm-inputs', llmFields)

const value = (key: WorkloadKey) => readWorkload(key, $<HTMLInputElement>(key).value)
function syncUrl(hash: string) {
  const url = new URL(location.href)
  url.hash = hash
  url.searchParams.set('gpu', gpuModel.value)
  url.searchParams.set('offer', gpuOffer.value)
  for (const key of allFields) url.searchParams.set(key, String(value(key) ?? ''))
  return url
}

function validateFields(fields: WorkloadKey[]) {
  let valid = true
  for (const key of fields) {
    const input = $<HTMLInputElement>(key)
    const feedback = $(`${key}-error`)
    const { min, max, step } = workload[key]
    const message = value(key) !== null ? '' : input.validity.badInput ? 'Enter a number.'
      : !input.value ? 'Enter a value.'
      : input.validity.rangeOverflow ? `Maximum: ${number(max)}.`
      : input.validity.rangeUnderflow ? `Minimum: ${number(min)}.`
      : step === 1 ? 'Enter a whole number.' : `Use increments of ${step}.`
    input.setAttribute('aria-invalid', String(Boolean(message)))
    feedback.textContent = message
    feedback.hidden = !message
    if (message) valid = false
  }
  return valid
}

function renderGpu() {
  const selected = gpuRates.find(rate => rate.id === gpuOffer.value)
  if (!selected) return
  const count = value('count')
  const hours = value('hours')
  const days = value('days')
  if (count === null || hours === null || days === null) {
    $('gpu-total').textContent = 'Enter valid values to see an estimate.'
    $('gpu-alts').replaceChildren()
    return
  }
  const { billed, total } = gpuQuote(selected, count, hours, days)
  $('gpu-total').innerHTML = `<span>Estimated compute cost</span><strong>${selected.approx ? '≈ ' : ''}${money(total)}</strong>
    <small>${number(billed)} billed GPU${billed === 1 ? '' : 's'} × ${number(hours * days)} hr × ${rateMoney(selected.usd)}/hr${billed > count ? ' · whole instances' : ''}</small>`
  const alternatives = gpuAlternatives(gpuRates, selected, count, hours, days).slice(0, 3)
  $('gpu-alts').innerHTML = `<h4>Lowest-cost ${html(selected.gpu)} alternatives</h4>` + (alternatives.length
    ? `<ol>${alternatives.map(({ rate, billed, total }) => `<li><span>${html(rate.provider)}<small>${html(rate.offer)} · ${billed} billed</small></span><b>${rate.approx ? '≈ ' : ''}${money(total)}</b></li>`).join('')}</ol>`
    : '<p class="caption">No other offers in this GPU family.</p>')
}

function renderLlm() {
  const requests = value('requests')
  const input = value('input')
  const output = value('output')
  if (requests === null || input === null || output === null) {
    $('llm-total').textContent = 'Enter valid values to see estimates.'
    return
  }
  const quotes = llmQuotes(llmRates, requests, input, output)
  const excluded = llmRates.flatMap(rate => {
    const limit = llmLimit(rate, input, output)
    return limit ? [`<li>${html(rate.model)} (${html(rate.provider)}): exceeds ${number(limit.tokens)}-token ${limit.label}.</li>`] : []
  })
  const zeroNote = requests === 0 || (!input && !output)
    ? `<p class="caption">All estimates are $0. Ranked by ${input || output ? 'this token mix' : 'equal input and output tokens'} at list rates.</p>` : ''
  $('llm-total').innerHTML = `<h4>Estimated monthly costs</h4>` + zeroNote + (quotes.length
    ? `<ol class="llm-quotes" tabindex="0" aria-label="Estimated monthly costs by model, cheapest first">${quotes.map(({ rate, total }) => `<li><span>${html(rate.model)}<small>${html(rate.provider)}</small></span><b>${total > 0 && total < 0.01 ? '&lt; $0.01' : money(total)}</b></li>`).join('')}</ol>`
    : '<p class="caption">No listed base rates for this workload.</p>')
    + (excluded.length ? `<details class="caption"><summary>${excluded.length} rates excluded by token limits</summary><ul>${excluded.join('')}</ul></details>` : '')
}

gpuModel.addEventListener('change', () => fillOffers())
const shareButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-share]')]
for (const [kind, fields, render] of [['gpu', gpuFields, renderGpu], ['llm', llmFields, renderLlm]] as const) {
  const form = $(`${kind}-form`)
  const share = shareButtons.find(button => button.dataset.share === kind)!
  const refresh = () => {
    share.disabled = !validateFields(Object.keys(fields) as WorkloadKey[])
    render()
  }
  form.addEventListener('submit', event => event.preventDefault())
  const update = (event: Event) => {
    if ((event.type === 'input') !== (event.target instanceof HTMLInputElement)) return
    refresh()
    const url = syncUrl(`#${kind}-calc-title`)
    if (url.href !== location.href) history.replaceState(null, '', url)
  }
  form.addEventListener('input', update)
  form.addEventListener('change', update)
  refresh()
}
if (['gpu', 'offer', ...allFields].some(key => params.has(key))) {
  const url = syncUrl(location.hash)
  if (url.href !== location.href) history.replaceState(null, '', url)
}

for (const button of shareButtons) {
  const label = button.textContent
  button.addEventListener('click', async () => {
    const url = syncUrl(button.dataset.share === 'gpu' ? '#gpu-calc-title' : '#llm-calc-title')
    history.replaceState(null, '', url)
    try {
      await navigator.clipboard.writeText(url.href)
      button.textContent = 'Link copied'
      $('announce').textContent = 'Estimate link copied.'
    } catch {
      button.textContent = 'Copy from address bar'
      $('announce').textContent = 'Estimate link is in the address bar.'
    }
    window.setTimeout(() => { button.textContent = label }, 2600)
  })
}
