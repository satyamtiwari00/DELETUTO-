import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { build } from 'vite'

const { origin } = JSON.parse(await readFile('src/seo-pages.json', 'utf8'))
const preview = process.env.CF_PAGES === '1' && process.env.CF_PAGES_BRANCH !== (process.env.SEO_PRODUCTION_BRANCH || 'main')
const gaId = process.env.VITE_GA_MEASUREMENT_ID || ''
if (gaId && !/^G-[A-Z0-9]+$/.test(gaId)) throw new Error('Invalid GA4 Measurement ID')
const analytics = !preview && gaId ? '<script defer src="/analytics.js" data-measurement-id="' + gaId + '"></script>' : ''
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const theme = await readFile('dist/theme.css', 'utf8')
if (/<\/style/i.test(theme)) throw new Error('Unexpected theme stylesheet content')
const inlineTheme = html => html.replace(/<link rel="stylesheet" href="\/theme\.css"\s*\/?>/, () => '<style>' + theme + '</style>')
let template = inlineTheme(await readFile('dist/index.html', 'utf8'))

await build({ build: { ssr: 'src/prerenderLanding.tsx', outDir: '.prerender', emptyOutDir: true, copyPublicDir: false } })
const { renderLanding, renderPublicContent, publicPages, documents, structuredData, webTasks, shareImage } =
  await import('../.prerender/prerenderLanding.js')
const challenges = JSON.parse(await readFile('src/data/challenges.json', 'utf8'))
const domains = JSON.parse(await readFile('src/data/domains.json', 'utf8'))
const entries = [...publicPages, ...documents]
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c')
function metadata(html, page) {
  const share = shareImage(page.path)
  if (!html.includes('href="/seo-content.css"')) html = html.replace('</head>', '<link rel="stylesheet" href="/seo-content.css">\n</head>')
  html = html.replace(/<title>[^<]*<\/title>/, '<title>' + escape(page.title) + '</title>')
    .replace(/<meta name="(?:description|robots)"[^>]*>/g, '')
    .replace(/<link rel="canonical"[^>]*>/g, '')
  return html.replace('</head>', analytics + '<meta name="description" content="' + escape(page.description) + '">\n' +
    '<meta name="robots" content="' + (preview ? 'noindex, follow' : 'index, follow') + '">\n' +
    '<meta name="deployment-indexing" content="' + (preview ? 'noindex' : 'index') + '">\n' +
    '<link rel="canonical" href="' + escape(origin + page.path) + '">\n' +
    Object.entries({ title: page.title, description: page.description, url: origin + page.path,
      type: page.kind === 'article' ? 'article' : 'website', site_name: 'DELETUTO',
      image: share, 'image:width': '1200', 'image:height': '630', 'image:alt': 'DELETUTO: Beyond tutorials. Build it yourself.'
    }).map(([key,value]) => '<meta property="og:' + key + '" content="' + escape(value) + '">').join('\n') + '\n' +
    '<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="' + escape(page.title) +
    '">\n<meta name="twitter:description" content="' + escape(page.description) + '">\n<meta name="twitter:image" content="' + escape(share) + '">\n' +
    '<script type="application/ld+json" data-seo-schema="true">' + json(structuredData(page)) + '</script>\n</head>')
}
const footer = '<nav aria-label="More information"><a href="/">Home</a><a href="/explore">Learning paths</a><a href="/challenges">Challenges</a><a href="/about">About</a><a href="/pricing">Pricing</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav>'
const logo = '<a href="/" aria-label="DELETUTO home"><span class="deletuto-logo"><img class="logo-light" src="/brand/deletuto-primary.svg" width="152" height="39" alt="DELETUTO"><img class="logo-dark" src="/brand/deletuto-dark.svg" width="152" height="39" alt="DELETUTO"></span></a>'
for (const page of publicPages) {
  const file = page.path === '/' ? 'dist/index.html' : join('dist', page.path.slice(1) + '.html')
  let body = page.path === '/' ? '<div class="startup-home">' + renderLanding() + '</div>'
    : '<div class="public-document">' + logo + '<main><h1>' + escape(page.heading) + '</h1>' +
      renderPublicContent(page.path) + '</main>' + footer + '</div>'
  let html = metadata(template, page).replace('<div id="root"></div>', '<div id="root">' + body + '</div>')
  if (page.kind === 'article') html = html.replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g, '')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
}
for (const page of documents) {
  const file = 'dist' + page.path + '.html'
  let html = inlineTheme(await readFile(file, 'utf8'))
  html = metadata(html, page)
  await writeFile(file, html)
}

// An explicit SPA shell is used only for recognised application routes.
// A top-level 404 disables Cloudflare's global SPA fallback.
let shell = template.replace(/<link rel="canonical"[^>]*>/g, '')
  .replace(/<title>[^<]*<\/title>/, '<title>Practice Workspace | DELETUTO</title>')
  .replace('</head>', '<meta name="robots" content="noindex, follow">\n</head>')
  .replace('<div id="root"></div>', '<div id="root"><main class="public-document"><h1>Practice workspace</h1><p>Enable JavaScript to use this workspace.</p><a href="/explore">Browse public learning paths</a></main></div>')
await writeFile('dist/app-shell.html', shell)
const appRoutes = new Set(['/account','/admin','/feedback','/app','/journey','/level-1','/data-path','/mentor','/portfolio','/progress','/settings'])
for (const d of domains) appRoutes.add('/explore/' + d.id)
for (const t of webTasks) appRoutes.add('/web-pilot/' + t.id)
const publicPaths = new Set(publicPages.map(p => p.path))
for (const c of challenges) {
  for (const prefix of ['/challenges/','/workspace/','/submit/','/evaluation/']) {
    const path = prefix + c.id
    if (!publicPaths.has(path)) appRoutes.add(path)
  }
}
const redirects = await readFile('public/_redirects', 'utf8')
for (const path of appRoutes) {
  const file = 'dist' + path + '.html'
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, shell)
}
await writeFile('dist/_redirects', redirects + '\n# Portfolio records use browser-generated IDs; other app routes have explicit HTML.\n/portfolio/* /app-shell 200\n')
let headers = await readFile('dist/_headers', 'utf8')
// Known unpublished briefs are recoverable but must not enter the search index.
for (const path of [...appRoutes].filter(p => p.startsWith('/challenges/'))) headers += '\n' + path + '\n  X-Robots-Tag: noindex, follow\n'
if (gaId && !preview) headers = headers.replace("script-src 'self'", "script-src 'self' https://www.googletagmanager.com").replace("connect-src 'self'", "connect-src 'self' https://*.google-analytics.com https://www.googletagmanager.com").replace("img-src 'self' data: blob:;", "img-src 'self' data: blob: https://*.google-analytics.com;")
if (preview) headers += '\n/*\n  X-Robots-Tag: noindex, follow\n'
await writeFile('dist/_headers', headers)

const seen = new Set()
for (const page of entries) {
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(page.path) || seen.has(page.path)) throw new Error('Invalid sitemap path ' + page.path)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(page.lastmod)) throw new Error('Missing content modification date ' + page.path)
  seen.add(page.path)
}
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map(p => '  <url><loc>' + escape(origin + p.path) + '</loc><lastmod>' + p.lastmod + '</lastmod></url>').join('\n') + '\n</urlset>\n')
const privatePaths = ['/account','/admin','/app','/journey','/level-1','/data-path','/workspace','/mentor','/submit','/evaluation','/portfolio','/progress','/settings','/feedback','/api/','/voice/']
const agents = ['*','OAI-SearchBot','GPTBot','ClaudeBot','Claude-SearchBot','Claude-User','PerplexityBot']
await writeFile('dist/robots.txt', agents.map(agent => 'User-agent: ' + agent + '\n' + (preview ? 'Disallow: /\n' :
  'Allow: /\n' + privatePaths.map(p => 'Disallow: ' + p).join('\n') + '\n')).join('\n') + '\nSitemap: ' + origin + '/sitemap.xml\n')
await writeFile('dist/llms.txt', '# DELETUTO\n\n> Independent, practice-first learning for beginners in web development, communication and UI/UX design.\n\n' +
  'DELETUTO is not affiliated with Deletutor or Spanish DELE examination preparation.\n\n' +
  '## How practice works\n\nAttempt a brief, check criteria, review feedback, revise and keep evidence. The current pilot costs ₹0. AI feedback is subject to availability and usage limits. Practice evidence is not an accredited certificate.\n\n' +
  'Web Pilot checks pasted HTML/CSS structure locally. It does not render pages, execute scripts or inspect project URLs. Communication and design use rubric-based self-assessment, not automatic visual or speech scoring. Keep independent backups of browser-local work.\n\n' +
  '## Public pages\n\n' + entries.map(p => '- [' + (p.linkLabel || p.title) + '](' + origin + p.path + '): ' + p.description).join('\n') +
  '\n\n## Availability\n\nOnly the three listed paths and their published challenge briefs are available. Other tracks are Coming Soon. Account, workspace and personal evidence routes are not public reference material.\n')
const key = process.env.INDEXNOW_KEY
if (key) {
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error('Invalid INDEXNOW_KEY format')
  if (!preview) await writeFile('dist/' + key + '.txt', key)
}
await writeFile('dist/seo-manifest.json', JSON.stringify({ origin, preview, pages: entries.map(p => ({path:p.path,kind:p.kind || 'document',lastmod:p.lastmod})), appRoutes:[...appRoutes] }, null, 2) + '\n')
console.log('Generated ' + entries.length + ' public pages, explicit app routes, sitemap, robots and llms.txt.')
