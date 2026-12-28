# SEO blueprint implementation status

Source: owner's Google Doc, "DELETUTO Complete SEO Fix Blueprint", supplied 2026-12-28. This records implementation scope, not a new ranking score. The audit's indexing, traffic and backlink claims have not been independently reproduced.

## Website changes

| Audit modules | Implementation |
| --- | --- |
| 1 seo, 2 seo-audit, 3 seo-technical | Real 404 document; explicit HTML for known SPA routes; public/private indexing separation; corrected referrer policy; existing security headers retained. |
| 4 seo-page, 5 seo-content, 6 seo-schema | Shared visible content for three paths and Explore; expanded About/Pricing; Course, BreadcrumbList, Article, WebApplication and visible FAQ schema; route metadata updates after client navigation. |
| 7 seo-images, 29 seo-image-gen | Primary logo alt text; actual Web Pilot screenshot in WebP (1440x1000, under 100 KB, lazy loaded); three distinct 1200x630 PNG cards. |
| 8 seo-sitemap | 29 public canonical URLs including legal/contact pages, guide, comparisons and available challenge briefs; explicit content-modification dates. |
| 9 seo-geo, 10 seo-agentic | Accurate entity definition and brand disambiguation; plain-text llms.txt; explicit crawler groups with private-route exclusions. No invented LinkedIn/Reddit profiles. |
| 12 seo-sxo | Real task descriptions, criteria, limitations and direct links into practice. |
| 17 seo-programmatic | Public challenge briefs are generated from actual available curriculum records using existing /challenges/:id URLs; upcoming tracks stay excluded. |
| 18 seo-competitor-pages, 19 seo-cluster, 20 seo-content-brief | Foundational practice guide, two qualified workflow comparisons and internal linking to current paths. |
| 21 seo-drift | Build validation for metadata, schema, visible words, sitemap, crawler assets, media and shared CSS; HTTP checks against Cloudflare Pages; browser checks for desktop/mobile content and routing. |
| 22 seo-plan, 23 seo-flow | Critical technical work implemented first, then content and discovery; remaining external dependencies below. |
| 24 seo-google | Existing Google verification file retained. Optional GA4 integration is prepared and inactive without the owner's Measurement ID. |
| 25 seo-bing | Optional key-file generation and production-only IndexNow submission helper; ownership setup still external. |
| 30 seo-publish | Editorial content now publishes deterministically through the existing git/Vite build. No separate CMS is needed for these pages. |

CSS change: landing-only rules move to public/landing.css, loaded only on the landing route. Shared CSS has a 60 KB raw build budget. The landing page still needs its own stylesheet; this is not a claim that all homepage CSS totals under 60 KB. Latin font assets match the current English interface.

## External or intentionally excluded work

- Custom domain/301 migration: owner confirmed no purchased domain; keep deletuto.pages.dev canonical.
- GA4: owner selected GA4 but has no property/Measurement ID yet. No analytics traffic is sent until configured and a visitor opts in.
- Google Search Console, Bing Webmaster Tools: owner must complete account ownership and sitemap submission. The verification file alone does not prove account verification.
- IndexNow: choose/configure the verification key, deploy it, then run the helper against production.
- 11 seo-backlinks and launch distribution: no outreach, community posting, directory submission or claimed backlinks. Such publishing requires explicit instruction and valid profiles. Launch drafts are in seo-launch-drafts.md.
- 26 seo-dataforseo: optional paid ranking service, not enabled.
- 27 seo-posthog: not added because owner chose GA4.
- 13 local, 14 maps, 16 ecommerce, 28 Shopify: not applicable to this online practice platform.
- 15 hreflang: English only; do not add invented language variants.
- Custom-domain reputation, Wikidata eligibility, rich-result eligibility, rankings and AI citations are not guaranteed by this patch.

## Corrections to the blueprint

The actual Web Pilot is HTML/CSS structure checking, not an in-browser visual renderer or JavaScript runtime. Communication and design tasks use self-assessment; they do not automatically score voice, contrast or usability. Curriculum copy describes existing tasks rather than the blueprint's proposed, unavailable projects.

robots.txt is advisory crawler policy, not access control. A no-referrer response policy concerns outbound referrer disclosure; changing it cannot retroactively restore inbound attribution. Use real content-change dates rather than a freshly generated timestamp on every build. FAQ schema does not promise FAQ rich snippets, and llms.txt is not a guaranteed citation mechanism.

## Release verification

Run the checks documented in seo.md. Check production after the reviewed change is deployed, including unknown URLs and direct account/workspace links. Review the browser artifacts and compare the PR head to the deployed commit. Keep the PR's validation notes current.
