import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { build } from 'vite'
const { origin, pages } = JSON.parse(await readFile('src/seo-pages.json', 'utf8'))
// Inline the small theme stylesheet to avoid a render-blocking request.
const theme = await readFile('dist/theme.css', 'utf8')
if (/<\/style/i.test(theme)) throw new Error('Unexpected theme stylesheet content')
const inlineTheme = html => html.replace(/<link rel="stylesheet" href="\/theme\.css"\s*\/?>/, () => '<style>' + theme + '</style>')
const template = inlineTheme(await readFile('dist/index.html', 'utf8'))
// Build the same landing component for Node; CSS is supplied by the client entry.
// Keep the temporary SSR entry outside dist so only browser assets are deployed.
await build({ build: { ssr: 'src/prerenderLanding.tsx', outDir: '.prerender', emptyOutDir: true, copyPublicDir: false } })
const { renderLanding } = await import('../.prerender/prerenderLanding.js')
const landing = renderLanding()
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
// Deliver readable public content before React takes over.
const links = pages.map(({path, linkLabel}) =>
  `<a href="${escape(path)}">${escape(linkLabel)}</a>`
).join(' · ')
const startup = template.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1]
const home = origin + '/'
const logo = origin + '/brand/deletuto-512.png'
const share = origin + '/brand/deletuto-share.png'
const brand = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': home + '#organization',
      name: 'DELETUTO', url: home, logo,
      sameAs: ['https://www.instagram.com/deletuto.in/']
    },
    {
      '@type': 'WebSite', '@id': home + '#website',
      name: 'DELETUTO', url: home, inLanguage: 'en',
      publisher: { '@id': home + '#organization' }
    }
  ]
}
const jsonLd = JSON.stringify(brand).replaceAll('<', '\\u003c')
for (const { path, title, description, heading, sectionHeading, points } of pages) {
  const output = path === '/' ? 'dist/index.html' : join('dist', path.slice(1) + '.html')
  const html = template.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?\s*>/, `<meta name="description" content="${escape(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/, `<link rel="canonical" href="${escape(origin + path)}" />`)
    .replace('</head>', `${startup ? '<link rel="modulepreload" href="' + escape(startup) + '">' : ''}
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${escape(origin + path)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="DELETUTO">
    <meta property="og:image" content="${escape(share)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="DELETUTO: Beyond tutorials. Build it yourself.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${escape(share)}">
    ${path === '/' ? '<script type="application/ld+json">' + jsonLd + '</script>' : ''}
    </head>`)
    .replace('<div id="root"></div>', path === '/' ? `<div id="root"><div class="startup-home">${landing}</div></div>` : `<div id="root"><main class="startup-summary">
      <a href="/" aria-label="DELETUTO home"><span class="deletuto-logo"><img class="logo-light" src="/brand/deletuto-primary.svg" width="152" height="39" alt="DELETUTO"><img class="logo-dark" src="/brand/deletuto-dark.svg" width="152" height="39" alt="DELETUTO"></span></a>
      <h1>${escape(heading)}</h1>
      <p>${escape(description)}</p>
      <h2>${escape(sectionHeading)}</h2>
      <ul>${points.map(point => `<li>${escape(point)}</li>`).join('')}</ul>
      <nav aria-label="Practice paths">${links}</nav>
    </main></div>`)
  if (!/<h1(?:\s|>)/.test(html)) throw new Error('Missing static page content for ' + path)
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
// Static documents live outside React Router. Keep private routes out of this list.
const documents = [
  { path: '/about', description: 'Learn how DELETUTO helps beginners practise web development, communication and UI/UX design with tasks, feedback and revisions.' },
  { path: '/pricing', description: 'See what the current DELETUTO pilot includes, which practice paths are available and how AI feedback limits apply.' }
]
for (const { path, description } of documents) {
  const file = 'dist' + path + '.html'
  const source = await readFile(file, 'utf8')
  const html = inlineTheme(source).replace('</head>', `<link rel="canonical" href="${escape(origin + path)}">
<meta name="description" content="${escape(description)}">
</head>`)
  await writeFile(file, html)
}
const entries = [...pages, ...documents]
const seen = new Set()
for (const { path } of entries) {
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path) || seen.has(path)) throw new Error('Invalid or duplicate sitemap path ' + path)
  seen.add(path)
  const html = await readFile(path === '/' ? 'dist/index.html' : 'dist' + path + '.html', 'utf8')
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)]
  if (canonical.length !== 1 || canonical[0][1] !== origin + path || /<meta[^>]+noindex/i.test(html)) throw new Error('Check indexing metadata for ' + path)
}
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.map(({path}) => `  <url><loc>${escape(origin + path)}</loc></url>`).join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
