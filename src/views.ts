import { gpuQuote } from './pricing.ts'
import type { GpuRate, LlmRate } from './pricing.ts'
import { readWorkload, workload } from './pricing.ts'

export const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format
export const rateMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }).format
export const number = new Intl.NumberFormat('en-US').format

export function html(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function sponsorshipContact(email: string | undefined, subject: string) {
  const mailbox = email?.trim()
  if (!mailbox || !/^[\w.'+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(mailbox) || /(?:@|\.)example\.(?:com|net|org)$/i.test(mailbox)) {
    return '<span class="slot-note">Not accepting sponsorship inquiries yet</span>'
  }
  const recipient = encodeURIComponent(mailbox).replaceAll("'", '%27').replace('%40', '@')
  return `<a href="mailto:${recipient}?subject=${encodeURIComponent(subject)}" rel="sponsored noopener">Advertise here (email)</a>`
}

export function workloadInput(key: keyof typeof workload, label: string, raw: string | null) {
  const { min, max, step } = workload[key]
  return `<label>${html(label)}<input id="${key}" name="${key}" type="number" inputmode="${step === 1 ? 'numeric' : 'decimal'}" min="${min}" max="${max}" step="${step}" value="${readWorkload(key, raw) ?? ''}"></label>`
}

function source(rate: GpuRate | LlmRate) {
  return `<a class="source" href="${html(rate.source_url)}" target="_blank" rel="noopener" aria-label="Pricing source for ${html(rate.provider)}: ${html('gpu' in rate ? rate.gpu : rate.model)}">Source ↗</a>`
}

export function gpuRows(rates: GpuRate[]) {
  return rates.map(rate => `<tr>
    <th scope="row">${html(rate.gpu)}<small>${rate.vram} GB</small></th>
    <td>${html(rate.provider)}<small>${html(rate.offer)}</small>${rate.bundle > 1
      ? `<small>${rate.bundle} GPUs min · ${rate.approx ? '≈ ' : ''}${rateMoney(gpuQuote(rate, 1, 1, 1).total)}/instance-hr</small>` : ''}</td>
    <td class="numeric rate">${rate.approx ? '<span aria-label="Approximately">≈ </span>' : ''}${rateMoney(rate.usd)}</td>
    <td>${source(rate)}</td>
  </tr>`).join('')
}

export function llmRows(rates: LlmRate[]) {
  return rates.map(rate => `<tr>
    <th scope="row">${html(rate.model)}<small>${html(rate.note)}</small></th>
    <td>${html(rate.provider)}</td>
    <td class="numeric rate">${rateMoney(rate.input)}</td>
    <td class="numeric rate">${rateMoney(rate.output)}</td>
    <td>${source(rate)}</td>
  </tr>`).join('')
}
