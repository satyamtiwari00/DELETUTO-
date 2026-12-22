import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
const { origin, pages } = JSON.parse(await readFile('src/seo-pages.json', 'utf8'))
const template = await readFile('dist/index.html', 'utf8')
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
for (const { path, title, description } of pages) {
  const output = path === '/' ? 'dist/index.html' : join('dist', path.slice(1) + '.html')
  const html = template.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?\s*>/, `<meta name="description" content="${escape(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/, `<link rel="canonical" href="${escape(origin + path)}" />`)
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(({path}) => `  <url><loc>${escape(origin + path)}</loc></url>`).join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
