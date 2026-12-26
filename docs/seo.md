# Search visibility

Use the Google Search Console URL-prefix property `https://deletuto.pages.dev/`. Submit `sitemap.xml` in the field that already shows this prefix. The full URL is https://deletuto.pages.dev/sitemap.xml. The old doloopskill property is separate.

The build generates robots.txt, sitemap.xml and public HTML from src/seo-pages.json. Only the homepage and three public learning paths are listed. Add a public route only after its content and React route are ready. Keep private and practice-specific pages out of the sitemap. Noindex does not control access.

Cloudflare Pages serves the XML as a static asset. The redirects in public/_redirects keep common sitemap URL variants out of the HTML fallback. The Google verification file uses a dedicated Pages Function.

Run `npm run build` and `python3 tests/sitemap.py` before publishing. After deployment run `python3 tests/sitemap.py --live`. Preview deployments intentionally discourage indexing. Check the last read time and error details in the production property's Sitemaps report. Use URL Inspection for the homepage separately. Google controls crawling and indexing.
