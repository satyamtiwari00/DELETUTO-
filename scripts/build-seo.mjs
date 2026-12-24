import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { build } from 'vite'
const { origin, pages } = JSON.parse(await readFile('src/seo-pages.json', 'utf8'))
const template = await readFile('dist/index.html', 'utf8')
// Build the same landing component for Node; CSS is supplied by the client entry.
// Keep the temporary SSR entry outside dist so only browser assets are deployed.
await build({ build: { ssr: 'src/prerenderLanding.tsx', outDir: '.prerender', emptyOutDir: true, copyPublicDir: false } })
const { renderLanding } = await import('../.prerender/prerenderLanding.js')
const landing = renderLanding()
// The lightweight intro must not wait on a separate video round trip.
// Embed the existing silent clip only in the generated homepage document.
const introWebm = (await readFile('public/hero/laptop-opening.webm')).toString('base64')
const introPoster = (await readFile('public/hero/laptop-closed.webp')).toString('base64')
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
// Deliver readable public content before React takes over.
const links = pages.map(({path, linkLabel}) =>
  `<a href="${escape(path)}">${escape(linkLabel)}</a>`
).join(' · ')
const startup = template.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1]
const home = origin + '/'
const logo = origin + '/brand/deletuto-512.png'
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
  const pageTemplate = path === '/' ? template
    .replace('<template id="deletuto-entry-media"></template>', '<template id="deletuto-entry-media">' + introWebm + '</template>')
    .replace('<video class="entry-film"', '<video poster="data:image/webp;base64,' + introPoster + '" class="entry-film"')
    : template
  const html = pageTemplate.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?\s*>/, `<meta name="description" content="${escape(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/, `<link rel="canonical" href="${escape(origin + path)}" />`)
    .replace('</head>', `${startup ? '<link rel="modulepreload" href="' + escape(startup) + '">' : ''}
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${escape(origin + path)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="DELETUTO">
    <meta property="og:image" content="${escape(logo)}">
    <meta property="og:image:alt" content="DELETUTO logo">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${escape(logo)}">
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
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(({path}) => `  <url><loc>${escape(origin + path)}</loc></url>`).join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
