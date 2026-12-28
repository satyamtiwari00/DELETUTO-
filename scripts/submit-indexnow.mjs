// Run only after deploying the canonical production site.
import { readFile } from 'node:fs/promises'
const { origin } = JSON.parse(await readFile('src/seo-pages.json','utf8'))
const key = process.env.INDEXNOW_KEY
if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error('Set the same valid INDEXNOW_KEY used for the production build.')
const keyLocation = origin + '/' + key + '.txt'
const verification = await fetch(keyLocation)
if (!verification.ok || (await verification.text()).trim() !== key) throw new Error('Production key file is not deployed.')
const response = await fetch(origin + '/sitemap.xml')
if (!response.ok || !response.headers.get('content-type')?.includes('xml')) throw new Error('Production sitemap is unavailable.')
const xml = await response.text()
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
if (!urlList.length || urlList.some(url=>new URL(url).origin !== origin)) throw new Error('Invalid sitemap URLs.')
const result = await fetch('https://api.indexnow.org/indexnow', {method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({host:new URL(origin).host,key,keyLocation,urlList})})
if (![200,202].includes(result.status)) throw new Error('IndexNow returned HTTP '+result.status)
console.log('IndexNow accepted '+urlList.length+' URLs. Acceptance does not guarantee indexing.')
