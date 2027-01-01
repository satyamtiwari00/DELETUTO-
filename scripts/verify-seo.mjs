import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const manifest = JSON.parse(await readFile('dist/seo-manifest.json','utf8'))
const config = JSON.parse(await readFile('src/seo-pages.json','utf8'))
const remote = process.argv[2]?.replace(/\/$/, '')
const read = async (path, mime = 'text/html', status = 200) => {
  if (!remote) return readFile(path === '/' ? 'dist/index.html' : 'dist' + path + (mime === 'text/html' && !path.endsWith('.html') ? '.html' : ''),'utf8')
  const r = await fetch(remote + path, { redirect:'manual' })
  assert.equal(r.status, status, path + ' status')
  assert.ok((r.headers.get('content-type') || '').includes(mime), path + ' content type')
  if (manifest.pages.some(p=>p.path===path) && !manifest.preview) assert.ok(!/noindex/i.test(r.headers.get('x-robots-tag') || ''), path + ' header blocks indexing')
  return r.text()
}
const textOnly = html => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ').replace(/&[^;]+;/g,' ').replace(/\s+/g,' ').trim()
const canonical = html => [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1])
const sitemap = await read('/sitemap.xml','application/xml')
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
assert.equal(new Set(locs).size, locs.length)
assert.deepEqual(new Set(locs), new Set(manifest.pages.map(p=>manifest.origin+p.path)))
assert.equal([...sitemap.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)].length, locs.length)
const robots = await read('/robots.txt','text/plain')
for (const bot of ['OAI-SearchBot','GPTBot','ClaudeBot','Claude-SearchBot','Claude-User','PerplexityBot']) {
  const group = robots.split('User-agent: ' + bot + '\n')[1]?.split('\n\n')[0] || ''
  assert.ok(group.includes(manifest.preview ? 'Disallow: /' : 'Disallow: /account'), bot)
}
assert.ok(robots.includes('Sitemap: ' + manifest.origin + '/sitemap.xml'))
const llms = await read('/llms.txt','text/plain')
assert.ok(llms.startsWith('# DELETUTO'))
assert.ok(!/<(?:!doctype|html)/i.test(llms))
for(const page of manifest.pages) {
  const html = await read(page.path)
  assert.deepEqual(canonical(html), [manifest.origin + page.path],page.path + ' canonical')
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,page.path + ' h1')
  assert.ok(/<meta name="description" content="[^"]+"/.test(html),page.path + ' description')
  assert.ok(html.includes('name="robots" content="' + (manifest.preview ? 'noindex, follow' : 'index, follow')),page.path + ' robots')
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]))
  assert.equal(schemas.length,1,page.path + ' schema count')
  const types = schemas[0]['@graph'].map(s=>s['@type'])
  if(page.kind==='course') {
    for(const type of ['Course','WebPageElement','BreadcrumbList']) assert.ok(types.includes(type),page.path+' '+type)
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || ''
    const words = textOnly(main).split(/\s+/).length
    assert.ok(words>=500,page.path+' only '+words+' visible static words')
    const p = config.pages.find(p=>p.path===page.path)
    for(const faq of p.faqs) assert.ok(html.includes(faq.question),page.path+' visible FAQ')
    console.log(page.path + ': ' + words + ' static words')
  }
  const graph = schemas[0]['@graph']
  const doc = graph.find(n => n['@id'] === manifest.origin + page.path + '#page')
  const entity = graph.find(n => n['@id'] === doc.mainEntity?.['@id'])
  if (page.path !== '/') assert.equal(doc.breadcrumb['@id'], graph.find(n => n['@type'] === 'BreadcrumbList')['@id'])
  if (page.kind === 'article') {
    assert.equal(entity['@type'], 'Article')
    assert.ok(entity.datePublished <= entity.dateModified && html.includes(entity.datePublished))
    const image = new URL(entity.image).pathname
    assert.ok(html.includes('src="' + image + '"'))
    assert.ok((await stat('dist' + image)).size > 0)
  }
  if (page.kind === 'challenge') {
    assert.ok(entity['@type'].includes('LearningResource'))
    assert.match(entity.timeRequired, /^PT[1-9]\d*M$/)
    assert.ok(html.includes(entity.educationalLevel))
    assert.ok(manifest.appRoutes.includes(page.path.replace('/challenges/', '/workspace/')))
  }
  if (page.kind === 'collection') {
    const kind = page.path === '/explore' ? 'course' : 'challenge'
    const urls = manifest.pages.filter(p => p.kind === kind).map(p => manifest.origin + p.path)
    assert.deepEqual(entity.itemListElement.map(li => li.url), urls)
    assert.equal(entity.numberOfItems, urls.length)
    if (kind === 'challenge') assert.ok(urls.includes(manifest.origin + '/challenges/accessible-navigation-drawer'))
  }
  if(page.path!=='/') assert.ok(types.includes('BreadcrumbList'),page.path)
  assert.ok(llms.includes(manifest.origin+page.path),page.path+' missing llms reference')
}
const notFound = remote ? await read('/this-page-should-404-xyz','text/html',404) : await read('/404.html')
assert.ok(/name="robots" content="noindex, follow"/.test(notFound))
const headers = await readFile('dist/_headers','utf8')
assert.ok(headers.includes('Referrer-Policy: strict-origin-when-cross-origin'))
assert.ok(headers.includes("script-src 'self'"))
assert.ok(!headers.includes("script-src 'self' 'unsafe-inline'"))
const redirects = await readFile('dist/_redirects','utf8')
assert.ok(!/^\s*\/\*\s+\/(?:index|app-shell)\.html\s+200/m.test(redirects))
if(remote) {
  for(const path of ['/ai-catalog.json','/.well-known/ai-plugin.json','/free-path/not-a-path','/web-pilot/not-a-task','/challenges/not-a-challenge']) {
    const r=await fetch(remote+path,{redirect:'manual'});assert.equal(r.status,404,path)
  }
  for(const path of ['/account','/app','/web-pilot/structure','/workspace/clear-action-email','/explore/communication']) {
    const html=await read(path);assert.ok(/noindex/.test(html),path+' noindex')
  }
  const r=await fetch(remote+'/',{redirect:'manual'})
  assert.equal(r.headers.get('referrer-policy'),'strict-origin-when-cross-origin')
}
const index = await readFile('dist/index.html','utf8')
for(const href of [...index.matchAll(/<link[^>]*href="([^"]+\.css)"[^>]*>/g)].map(m=>m[1])) {
  const css=await readFile('dist'+href)
  if (href.startsWith('/assets/index-')) assert.ok(css.length < 60000, 'Shared CSS exceeds 60 KB')
  console.log(href+': '+(await stat('dist'+href)).size+' bytes raw, '+gzipSync(css).length+' gzip')
}
console.log('Verified '+manifest.pages.length+' public routes, schemas, sitemap, robots, llms and '+(remote?'HTTP routing.':'build assets.'));

for (const name of ['web-development','communication','design']) {
  const png = await readFile('dist/brand/og-' + name + '.png')
  assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16),1200)
  assert.equal(png.readUInt32BE(20),630)
  assert.equal(png.subarray(-12).toString('hex'), '0000000049454e44ae426082', name + ' complete PNG')
}
const workspaceImage = await readFile('dist/media/web-pilot-workspace.webp')
assert.equal(workspaceImage.readUInt32LE(4) + 8, workspaceImage.length, 'complete WebP')
assert.ok(workspaceImage.length < 100000)
