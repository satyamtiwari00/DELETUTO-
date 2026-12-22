# Search visibility

Production canonical origin: https://doloopskill.pages.dev.

The build generates robots.txt, sitemap.xml and route-specific initial HTML metadata from src/seo-pages.json. Only the homepage and three genuine free paths are listed. Add a public route to that manifest only when its content is ready for search; the React route must exist. Website content is still rendered by React. Private and practice-specific routes are excluded; Cloudflare headers and client-side metadata discourage indexing without blocking access. Noindex is not authorization.

The supplied Google verification file is preserved at its exact canonical URL by a dedicated Pages Function. Verify in the user's Search Console account, submit sitemap.xml and request homepage indexing. Google determines crawl timing and ranking independently.
