export interface GpuRate {
  id: string
  gpu: string
  provider: string
  offer: string
  vram: number
  usd: number
  bundle: number
  approx?: boolean
  last_updated: string
  source_url: string
}

export interface LlmRate {
  id: string
  model: string
  provider: string
  input: number
  output: number
  note: string
  max_base_input?: number
  context_window?: number
  max_output?: number
  limits_source_url?: string
  last_updated: string
  source_url: string
}

export const workload = {
  count: { default: 1, min: 1, max: 10000, step: 1 },
  hours: { default: 8, min: 0, max: 24, step: 0.25 },
  days: { default: 30, min: 0, max: 3650, step: 1 },
  requests: { default: 10000, min: 0, max: 100000000, step: 1 },
  input: { default: 1000, min: 0, max: 1000000, step: 1 },
  output: { default: 500, min: 0, max: 1000000, step: 1 },
} as const

export function readWorkload(key: keyof typeof workload, raw: string | null) {
  const { min, max, step, default: initial } = workload[key]
  if (raw == null) return initial
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim())) return null
  const value = Number(raw)
  return value >= min && value <= max && Number.isInteger((value - min) / step) ? value : null
}

export function gpuQuote(rate: GpuRate, count: number, hours: number, days: number) {
  const billed = Math.ceil(count / rate.bundle) * rate.bundle
  return { rate, billed, total: billed * hours * days * rate.usd }
}

export function gpuAlternatives(rates: GpuRate[], selected: GpuRate, count: number, hours: number, days: number) {
  return rates.filter(rate => rate.id !== selected.id && rate.gpu === selected.gpu)
    .map(rate => gpuQuote(rate, count, hours, days))
    .sort((a, b) => a.total - b.total)
}

export function llmLimit(rate: LlmRate, input: number, output: number) {
  if (rate.max_base_input != null && input > rate.max_base_input)
    return { label: 'base-price input threshold', tokens: rate.max_base_input }
  if (rate.max_output != null && output > rate.max_output)
    return { label: 'maximum output', tokens: rate.max_output }
  if (rate.context_window != null && input + output > rate.context_window)
    return { label: 'combined context window', tokens: rate.context_window }
}

export function llmQuotes(rates: LlmRate[], requests: number, input: number, output: number) {
  const tokenCost = (rate: LlmRate) => input || output ? input * rate.input + output * rate.output : rate.input + rate.output
  return rates.filter(rate => !llmLimit(rate, input, output))
    .map(rate => ({ rate, total: requests * 30 * (input * rate.input + output * rate.output) / 1e6 }))
    .sort((a, b) => a.total - b.total || tokenCost(a.rate) - tokenCost(b.rate) || a.rate.id.localeCompare(b.rate.id))
}
