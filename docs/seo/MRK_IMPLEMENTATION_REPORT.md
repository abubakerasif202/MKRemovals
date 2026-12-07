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
- Assets and regression: `scripts/optimize-images.mjs`, `src/components/brand/MRKLogo.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`, `e2e/wordmark.spec.ts`, `public/assets/brand/mrk-logo-horizontal-{192,384,576}.webp`.
- Reporting: all seven MRK reports under `docs/seo/`; use the private export workflow in [the 90-day plan](MRK_90_DAY_GROWTH_PLAN.md).

## Release boundaries

Quote validation and provider routing unchanged. Tests intercept submissions; they verify UI and provider acceptance handling, not inbox delivery. Web3Forms browser submission, guarded receipts, provider fallbacks and server-side Redis remain untouched. No analytics tags found in the site source; no new tracking or advertising changes.

Production release is separately gated. Do not merge this branch until review and preview verification. Live sitemap checks did not establish Google indexation. External structured data validation and Search Console URL Inspection should be repeated against the reviewed release before considering indexing requests. Confirm pricing examples and specialist service scope with Moe; Google Business Profile, review outreach, directory edits and consent-compliant conversion tracking are owner decisions. No external accounts were changed except the GitHub review workflow if linked from this report.
