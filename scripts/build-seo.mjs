import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
const { origin, pages } = JSON.parse(await readFile('src/seo-pages.json', 'utf8'))
const template = await readFile('dist/index.html', 'utf8')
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
      sameAs: ['https://www.instagram.com/doloop.tech/']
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
    <meta property="og:image" content="${escape(logo)}">
    <meta property="og:image:alt" content="DELETUTO logo">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${escape(logo)}">
    ${path === '/' ? '<script type="application/ld+json">' + jsonLd + '</script>' : ''}
    </head>`)
    .replace('<div id="root"></div>', `<div id="root"><main style="max-width:58rem;margin:auto;padding:8vh 6vw;font:1.1rem/1.6 system-ui">
      <strong>DELETUTO</strong>
      <h1>${escape(heading)}</h1>
      <p>${escape(description)}</p>
      <h2>${escape(sectionHeading)}</h2>
      <ul>${points.map(point => `<li>${escape(point)}</li>`).join('')}</ul>
      <nav aria-label="Practice paths">${links}</nav>
    </main></div>`)
  if (!html.includes('<h1>')) throw new Error('Missing static page content for ' + path)
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(({path}) => `  <url><loc>${escape(origin + path)}</loc></url>`).join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
