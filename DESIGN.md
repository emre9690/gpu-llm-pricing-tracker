# Compute Ledger design system

## 1. Atmosphere
An operative, quantitative price sheet for choosing AI infrastructure. Tables are the product, not a demo beneath a marketing hero. The approved reference world is a clean financial terminal: compact, legible, factual, and calm. Preserve all snapshot data, source links, filters, sorting, bundle-aware estimates, input validation, sponsorship disclosure, and shareable URL state.

## 2. Color palette
| Token | Value | Role |
| --- | --- | --- |
| Canvas | `#F8FAFC` | Cool slate page |
| Surface | `#FFFFFF` | Data sheets and inputs |
| Ink | `#0B1220` | Primary text |
| Muted | `#475569` | Labels and secondary text |
| Rule | `#CBD5E1` | Non-interactive hairlines |
| Control border | `#64748B` | Input boundaries |
| Action | `#1E40AF` | Links, focus, active controls |
| Action hover | `#1E3A8A` | Hover and pressed actions |
| Action wash | `#EFF6FF` | Selected workload region |
| Value | `#047857` | Lowest-cost figures only |
| Value wash | `#ECFDF5` | Lowest-cost result only |
| Error | `#B91C1C` | Validation text and borders |

Body text must meet 4.5:1 contrast; large text and active UI boundaries 3:1. Emerald never decorates the masthead or every price.

## 3. Typography
Self-host Google Fonts' IBM Plex Sans, weights 400–700, for UI and headings. Self-host IBM Plex Mono, weights 400 and 500, for prices, workload quantities, VRAM, dates, and counts. Use `font-display: swap` and tabular numerals on all measurements. UI scale: 12/13/14/16px; section headings 22px; page heading 28px. Sentence case; no tracked uppercase labels.

## 4. Elevation and geometry
No shadows, gradients, glows, decorative blur, or floating cards. One-pixel rules, 4px controls and 6px sheet corners. Data rows use white surfaces and a quiet slate hover. Numeric columns align right; table headers and row labels stay pinned within their scroll region.

## 5. Components
Compact typographic wordmark and a custom tabular ledger icon. Navigation links reach GPU, API, and methodology sections. Each market has a scoped filter bar, sortable data sheet, source links, counts, and an adjacent estimator. GPU filters keep their existing URL parameters. Add API model/provider search with a clear empty state. Best-value highlighting is computed from displayed data and monthly estimates, never a sponsored placement. Sponsorship remains explicit in a quiet disclosure row below the data.

## 6. Layout
Maximum width 1360px; 32px desktop gutters. A two-line utility introduction replaces the hero. Plain `Updated YYYY-MM-DD · USD` metadata replaces status pills. At wide sizes, price sheets occupy the flexible left column and estimators a 340px right column. The first viewport shows filters, real rates, and an active calculator. All price caveats and provenance remain available.

## 7. Motion and interaction
No entrance choreography or pulsing dots. Immediate recalculation and URL state are functional feedback. Native selects, search, number inputs, disclosure summaries, buttons, and tables retain familiar behavior. Provide visible focus, hover, disabled, invalid, empty, copy-success, and clipboard-fallback states. Static pre-rendered tables need no artificial loading state.

## 8. Responsive behavior
At 980px stack the work areas. On narrow screens place the estimator disclosure directly above its table, initially collapsed to keep rates in the first viewport; activating a shared estimate link opens it. Users can expand it in place without a jump. At 390px use 16px gutters and a two-column filter grid. Tables scroll internally with a visible hint, sticky first column, keyboard access, and no page overflow. Touch controls stay at least 44px high.

## 9. Agent prompt guide
Keep the site in Operate mode. Prioritize useful data density, clear scoping, units, source provenance, and transparent assumptions. Banned: warm cream/forest/lime palette, SaaS hero, oversized metric blocks, numbered eyebrows, status dots, italic headline gimmicks, equal feature-card grids, fake charts, initial avatars, and decorative badges. Review changes with Impeccable, deterministic anti-slop checks, and full-page 1440px/390px browser screenshots. This system follows the supplied per-site playbook and the nine-part awesome-design-md structure, not a borrowed brand skin.
