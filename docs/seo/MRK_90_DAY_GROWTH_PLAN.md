# MRK 90-day growth and monitoring

Day 0: preserve baseline and raw data privately; after approved release verify live redirects, page status, prerendered copy, metadata, robots/sitemap and preview noindex. Check priority URLs using Search Console inspection read-only before considering any requests to index.

Every 28 days: from the existing private Downloads/gsc-exporter directory run:
```powershell
python gsc_export.py --site https://mrkremovalsadelaide.com.au/ --out ./gsc-reports
```
For the frozen baseline add `--end-date 2026-12-04`. Use the same Web/final filters, complete windows and timezone convention. Compare last_28 with previous_28 only when both have observations; track last_90 for trend. Use totals.csv for overall clicks, impressions, CTR and position; devices/countries for mix; pages for newly visible or declining URLs; keywords and keyword_page for office/local intent, repeat query overlap and landing-page mismatch; sitemaps.csv for errors and warnings; manifest for dates, filters and coverage. For diagnosis, pull matching query/page/device dimensions read-only and note omissions. Store exports outside Git and deployments. Capture a private dated table; flag persistent declines after comparing impressions and query mix, not position alone.

Days 28/56/84: review office, Hills, coast, pricing and non-branded query visibility. Where consent-compliant conversion tracking becomes approved, compare successful provider-accepted quotes and calls against organic traffic without capturing PII; no tracking installed as part of this work.

Stretch goals, not promises: toward 5,000 impressions, 150 clicks and property average position 30 over 28 days; priority Hills/coast queries toward page one, office toward top 30, more measurable non-branded clicks and qualified enquiries. Maintain technically indexable commercial URLs.
