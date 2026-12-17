# Compute Ledger

English-language comparison of cloud GPU and LLM API list prices, with calculators for GPU workloads and monthly text inference. The pricing tables are pre-rendered at build time; sorting, filters, and the shareable calculators run in the browser. Prices are a maintained snapshot, not a real-time feed.

## Run, build, and test

Requires Node.js 24+ and npm.

```sh
npm ci
npm run dev                 # Vite development server
npm test                    # built-in Node test runner
npm run build               # TypeScript check and static build in dist/
PORT=4100 npm start         # production static server, binds 0.0.0.0
```

For public deployments, set `SITE_URL` to the HTTPS site origin so the server emits a stable canonical URL, sitemap and robots link. Without it, the sitemap and robots use the incoming host. No database, keys, or service worker are needed.

## Update pricing data

- Edit `data/gpu.json` and `data/llm.json` using the linked public rate sheets. Use ISO YYYY-MM-DD for each `last_updated` and retain unique IDs so shared links keep working.
- GPU prices are on-demand USD per GPU-hour. For a multi-GPU VM or node, divide the hourly node rate by its GPU count and put that count in `bundle`. Label a representative US region or configuration in `offer`. Mark indicative prices such as marketplace medians with `approx: true`.
- API prices use uncached text inputs and standard text outputs in USD per million tokens. Specify context thresholds in `max_base_input` so models are excluded from quotes outside the scope of the listed rate. Identify any time-sensitive or tiered rate in `note`.
- Run `npm test` and `npm run build`, then redeploy. Replace the example mailto links before selling placements; paid outbound placement links must keep `rel="sponsored noopener"`.

GPU alternatives use the same GPU family and sort by total cost after rounding up to whole GPU bundles. Compute rates exclude storage, data transfer, plan fees, and taxes. API estimates use a 30-day month and do not account for caching, batch discounts, tools, or long-context surcharges.
