# MRK SEO implementation report

## Scope and baseline

Branch: `seo/mrk-organic-growth`, based on clean `main` at `5f58d64`. Vite/React, React SSR prerender at build time, and Vercel hosting/serverless quotes. Production before changes: custom apex resolved to Ready deployment `dpl_FCNqvYsQ8G7J8GuLBUhNmUGShhMa`. The branch is not deployed to production.

Verified 38 clicks / 471 impressions, 8.07% CTR, position 55.45. The previous 28-day window is missing, so no percentage growth is reported. See [GSC baseline](MRK_SEO_BASELINE.md) for the device diagnosis. Office was the strongest impression opportunity (273 impressions, zero clicks).

## Before and after

| Scope | Before | After on branch |
|---|---|---|
| Technical | 21 healthy sitemap routes and real unknown-path 404; build checks focused on robots/canonicals | All canonical routes preserved; build checks sitemap structure and URL coverage, unique metadata, SSR headings, schema syntax and reachable internal routes |
| Home | Brand-first title and generic service-link wording | “Removalists Adelaide \| House & Office Movers \| MRK Removals”; moving types in hero copy and clearer service/pricing links |
| Office | Generic relocations title and limited logistics guidance | “Office Removalists Adelaide \| Commercial Relocations \| MRK”; equipment scope, loading windows, sequencing, checklist, four FAQs, and links to the CBD guide, pricing and preselected quote |
| Other service pages | Metadata generated from generic title/summary patterns | Unique commercial-intent titles and descriptions for house, apartment, furniture, packing and bulky moves; canonicals unchanged |
| Local | Regional, multi-suburb marketing copy | Distinct CBD, coastal and Hills metadata and access guidance linked to relevant services and pricing; no new suburb URLs |
| Pricing and quote | Hourly guidance and forms | Adelaide-intent headings, two indicative GST-inclusive pricing examples with explicit call-out assumptions, and clearer access guidance; form logic unchanged |
| Schema | MovingCompany, Service and breadcrumbs; an unnecessary homepage breadcrumb | Website entity on home, stable service IDs, canonically identified publisher/provider, absolute business assets, no fabricated property data |
| Image delivery | Full 59.7 KB wordmark on every viewport | Responsive WebP derivatives (10.2 / 25.2 / 42.7 KB), original retained; layout and accessibility preserved |

## Files

- Route schema/metadata and tests: `src/lib/seo.ts`, `src/lib/seo.test.ts`, `src/lib/seo-indexing.test.ts`, `src/config/business.test.ts`, `scripts/verify-seo.ts`.
- Content and landing pages: `src/content/services.ts`, `src/content/service-areas.ts`, `src/pages/HomePage.tsx`, `src/pages/ServiceDetailPage.tsx`, `src/pages/ServiceAreaDetailPage.tsx`, `src/pages/PricingPage.tsx`, `src/pages/QuotePage.tsx`.
- Assets and regression: `index.html`, `scripts/prerender.ts`, `e2e/hero-loading.spec.ts`, `scripts/optimize-images.mjs`, `src/components/brand/MRKLogo.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`, `e2e/wordmark.spec.ts`, `public/assets/brand/mrk-logo-horizontal-{192,384,576}.webp`.
- Reporting: all seven MRK reports under `docs/seo/`; use the private export workflow in [the 90-day plan](MRK_90_DAY_GROWTH_PLAN.md).

## Release boundaries

Quote validation and provider routing unchanged. Tests intercept submissions; they verify UI and provider acceptance handling, not inbox delivery. Web3Forms browser submission, guarded receipts, provider fallbacks and server-side Redis remain untouched. An empty `VITE_MRK_GA_MEASUREMENT_ID` placeholder exists in `.env.example`, but no GA tag or measurement-ID consumer was found in source. No tracking or advertising changes.

Production release is separately gated. Do not merge this branch until review and preview verification. Live sitemap checks did not establish Google indexation. External structured data validation and Search Console URL Inspection should be repeated against the reviewed release before considering indexing requests. Confirm pricing examples and specialist service scope with Moe; Google Business Profile, review outreach, directory edits and consent-compliant conversion tracking are owner decisions. No external business accounts were changed. The GitHub draft PR triggers the existing protected Vercel Preview workflow.

## Lighthouse and responsive QA

Live Lighthouse 13.7.0 lab baseline (performance score / LCP in seconds / TBT in ms / CLS):

| Page | Mobile | Desktop |
|---|---|---|
| Home | 68 / 1.45 / 3850 / 0 | 79 / 0.40 / 454 / 0 |
| Office | 95 / 2.56 / 166 / 0 | 100 / 0.46 / 0 / 0 |
| Quote | 99 / 1.68 / 65 / 0 | 100 / 0.27 / 0 / 0 |

Same-machine local homepage, before → after: mobile LCP 1.93 → 1.83s and CLS 0 → 0; desktop LCP 0.49 → 0.68s and CLS 0 → 0.0024. Lighthouse observed wordmark transfer drop from 59,698 to 25,164 bytes on mobile and 10,220 on desktop (58% and 83% reductions). Timing variance and concurrent browser work prevent attributing a speedup; home TBT was noisy and merits an idle retest. TBT is not INP. The PSI API returned a quota error; no CrUX field pass is claimed. Retest office mobile LCP and profile home main-thread work before increasing animations or adding scripts.

Focused local visual/interaction checks covered home, office, quote, pricing and Hills at 320, 375, 430, 768, 1024 and 1440px. No horizontal overflow or page errors, one H1 and visible call links. Mobile floating Call and Quote worked without a submission.

Office and quote previously loaded an unrelated homepage image: 44,006 transferred bytes on mobile and 48,106 on desktop per route in the lab trace. The final prerender scopes those preloads to the homepage and prioritises the office image. Neither page fetched the unrelated home image after the fix.

| Local final lab | Mobile LCP / CLS | Desktop LCP / CLS |
|---|---|---|
| Office | 2.67s / 0 | 0.59s / 0.001 |
| Quote | 1.03s / 0.001 | 0.27s / 0.001 |

Office mobile remains above the 2.5-second lab LCP target. The results above are lab runs, not field measurements.

## Tests and Git

- Before: type check, 65 unit/integration tests passed, four real Redis cases skipped without a test Redis environment; preview build passed.
- After: type check, both preview/noindex and production/indexable builds passed (24 prerendered routes), 69 unit/integration tests passed and four real Redis cases skipped. The post-prerender crawl verified all 21 canonical routes.
- Browser checks: full Chrome desktop and Android run passed 87 tests with 17 convention-driven skips before the final preload change. The final branch passed all 40 focused asset, prerender and mocked quote tests across Chromium, Firefox, WebKit, iPhone and Android. The standalone final Firefox/WebKit/iPhone run passed 141 tests with 18 skips after an earlier overlapping run lost its shared preview server.
- Schema Markup Validator: locally generated office markup produced three detected items with no errors or warnings. Google Rich Results Test returned “Log in and try again” for the code sample; no eligibility result was obtained. Real Google indexing is also a separate check.
- Commits: `cac18a0` crawl guard; `359fa07` sitemap syntax regression; `03244f6` commercial and local content; `96d124d` wordmarks; `4692010` relative links and pricing consistency; `a7ce733` hero preload scoping. [Draft PR #13](https://github.com/abubakerasif202/MKRemovals/pull/13) is for review only.

## Deployment verification

Protected Preview `dpl_EjpbNka5Dpgx9jubLmQbh2fjZ7Dk` (implementation at `963adc5`) was Ready. Unauthenticated requests returned a sign-in redirect and `X-Robots-Tag: noindex`. Authenticated inspection of home, office, pricing, quote and Hills confirmed unique intended titles, one prerendered H1, `noindex, nofollow` and correct homepage-only preload scoping. Preview robots served `Disallow: /`. Live production was rechecked and still pointed to `dpl_FCNqvYsQ8G7J8GuLBUhNmUGShhMa`; no merge or production deployment was performed.
