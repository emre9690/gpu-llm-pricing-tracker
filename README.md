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

For public deployments, set `SITE_URL` to the same public HTTPS origin at build and at startup. The build emits canonical and Open Graph URLs, `robots.txt` and `sitemap.xml`; the server uses the configured origin for those URLs even if built without it. Keep private previews gated, and verify anonymous GETs, the canonical, sitemap, and social card from the public hostname before submitting to Search Console. The Node server negotiates Brotli/gzip and validates snapshot freshness with ETags; preserve these headers or apply equivalent compression and caching at the public edge. `BUILD_DIR` can override `dist/` when running an alternate build without replacing one already being served. No database, keys, or service worker are needed.

## Update pricing data

- Edit `data/gpu.json` and `data/llm.json` using the linked public rate sheets. Use ISO YYYY-MM-DD for each `last_updated` and retain unique IDs so shared links keep working.
- GPU prices are on-demand USD per GPU-hour. For a multi-GPU VM or node, divide the hourly node rate by its GPU count and put that count in `bundle`. Label a representative US region or configuration in `offer`. Mark indicative prices such as marketplace medians with `approx: true`.
- API prices use uncached text inputs and standard text outputs in USD per million tokens. Use `max_base_input` for base-price input thresholds, `context_window` for combined input and output limits and `max_output` for generation limits. Set `limits_source_url` when pricing and model limits have separate sources. Where the host does not publish a separate output limit, use the underlying model's published or documented serving limit as a conservative estimate, and confirm it with the host before buying. Identify any time-sensitive or tiered rate in `note`.
- Run `npm test` and `npm run build`, then redeploy.

## Sponsorship inquiries

Set `SPONSORSHIP_EMAIL` to a monitored email address when building (for example, `SPONSORSHIP_EMAIL="$YOUR_ADS_MAILBOX" npm run build`) to enable email inquiries for both slots. This address is public. When no contact is configured, both slots say inquiries are not open and show no email link. Paid outbound placement links must keep `rel="sponsored noopener"`.

GPU alternatives use the same GPU family and sort by total cost after rounding up to whole GPU bundles. Compute rates exclude storage, data transfer, plan fees, and taxes. API estimates use a 30-day month and do not account for caching, batch discounts, tools, or long-context surcharges.
