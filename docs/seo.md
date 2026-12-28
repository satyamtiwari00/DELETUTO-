# Public discovery and verification

The canonical site remains https://deletuto.pages.dev. The owner has no custom domain and no GA4 Measurement ID yet. Do not invent domain bindings, verification tokens, properties or social profiles.

## Source of truth

- src/seo-pages.json: landing and curriculum copy, FAQs, editorial pages, legal document metadata and content-change dates.
- src/lib/publicSeo.ts: available challenge metadata, breadcrumbs and JSON-LD.
- src/components/PublicPageContent.tsx: the same visible prose used by prerendering and the client.
- Existing challenge data/free-path availability determine which briefs are indexable.
- public legal documents retain their policy text; About and Pricing explain the current pilot.
- scripts/build-seo.mjs generates HTML, sitemap.xml, robots.txt, llms.txt and explicit app rewrites.

Update lastmod only when public content changes, not on every deployment. Preview builds (CF_PAGES=1, non-production branch) emit noindex and block crawlers. Do not claim indexing or AI citations are guaranteed. llms.txt is supplemental; crawler support varies. FAQ and Course schema do not guarantee rich results.

## Validation

npm test
npm run build
python3 tests/sitemap.py
node scripts/verify-seo.mjs https://deletuto.pages.dev

The live check is for the deployed production revision. It checks MIME types, real 404s, known app routes, headers and canonical metadata. GitHub Actions also runs the HTTP checks against the Cloudflare Pages runtime. Existing CSP restrictions are preserved; no unsafe-inline script permission is added.

## Domain and webmaster setup

Use a Search Console URL-prefix property for https://deletuto.pages.dev/ and the existing google67333f37e23e2b1c.html verification file. Its presence is not proof that ownership has been verified. Submit the sitemap only after the production change is deployed. Bing ownership must also be completed in the owner's account.

If a domain is later purchased, bind and test its TLS, update the single origin in src/seo-pages.json and any site-specific app allowlists, then configure a path-preserving permanent redirect from the old production hostname. Review browser-local data and account redirect URLs during the migration. Do not redirect to an unowned example domain.

## GA4 (prepared, inactive)

Create a GA4 property and Web data stream for the canonical site. Supply its public G-... Measurement ID as VITE_GA_MEASUREMENT_ID in production build variables and redeploy. This is not an API secret. No ID means no tracking script or consent prompt.

The optional integration loads Google only after opt-in. It sends public page views after client navigation, strips query strings/fragments, excludes private workspace routes and disables advertising signals. Visitors can decline or withdraw consent. Review the privacy policy and the GA4 property's retention/enhanced-measurement settings before enabling. Turn off form interaction and other enhanced measurement that could collect unintended user input; the application itself sends only page_view events. Verify in DebugView/Realtime with a consenting test session before claiming data is flowing.

## IndexNow (prepared, inactive)

Choose an IndexNow key and set INDEXNOW_KEY for the production build. The build publishes its matching text file. After the canonical production deployment succeeds, run npm run submit:indexnow with the same key. The script verifies the live key and sitemap before submitting. Submission is a crawl hint, not an indexing guarantee. Never submit preview hosts.

## Launch work

The implementation does not publish community messages, create a Wikidata entity, invent backlinks or enable paid rank tracking. Use only verified official profile URLs. Keep future tracks out of public challenge listings until they are available. See seo-blueprint-status.md for the audit-to-change mapping and remaining external work.
