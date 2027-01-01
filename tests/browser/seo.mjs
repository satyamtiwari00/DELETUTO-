import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from '../../.ci-tools/node_modules/playwright/index.mjs'
const base = 'http://127.0.0.1:8788'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
await mkdir('.browser-results', { recursive: true })
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    const failedAssets = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (['image', 'stylesheet', 'font', 'script'].includes(response.request().resourceType()) && response.status() >= 400) failedAssets.push(response.url())
    })
    for (const path of ['/', '/web-pilot', '/free-path/communication', '/free-path/design', '/explore', '/challenges/clear-action-email', '/challenges/accessible-navigation-drawer', '/guides/escape-tutorial-hell', '/compare/frontend-mentor']) {
      const response = await page.goto(base + path)
      assert.equal(response.status(), 200, path)
      await page.locator('h1').first().waitFor()
      if (['/web-pilot','/free-path/communication','/free-path/design'].includes(path)) {
        await page.locator('details').first().waitFor()
        await page.locator('details summary').first().click()
        assert.ok(await page.locator('details').first().evaluate(el=>el.open), path + ' FAQ interaction')
      }
      assert.equal(await page.locator('h1').count(), 1, path + ' heading count')
      const overflow = await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth + 2)
      assert.equal(overflow, false, path + ' overflow at ' + width)
      assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0,'GA4 must remain inactive without ID')
      if (path === '/') {
        for (const src of ['/media/web-pilot-workspace.webp', '/brand/og-web-development.png', '/brand/og-communication.png', '/brand/og-design.png']) {
          const dimensions = await page.evaluate(async src => {
            const image = new Image()
            image.src = src
            await image.decode()
            return [image.naturalWidth, image.naturalHeight]
          }, src)
          assert.deepEqual(dimensions, src.endsWith('.webp') ? [1440, 1000] : [1200, 630], src + ' decodes fully')
        }
      }
      await page.screenshot({path:'.browser-results/'+width+'-'+(path.slice(1).replaceAll('/','-')||'home')+'.png'})
    }
    await page.goto(base + '/web-pilot/structure')
    await page.getByRole('textbox',{name:'HTML code'}).waitFor()
    await page.getByRole('link',{name:'← Free Web Development Path'}).click()
    await page.locator('details').first().waitFor()
    assert.ok((await page.locator('.seo-content').innerText()).includes('isolated preview renders HTML and CSS only'))
    const schemas = await page.locator('script[data-seo-schema]').allTextContents()
    assert.equal(schemas.length,1)
    assert.ok(JSON.parse(schemas[0])['@graph'].some(s=>s['@type']==='Course'))
    await page.goto(base + '/challenges?level=Advanced')
    await page.getByRole('button', { name: /All available/ }).waitFor()
    await page.waitForFunction(() => {
      const schema = document.querySelector('script[data-seo-schema]')
      return schema && !JSON.parse(schema.textContent)['@graph'].some(n => n['@type'] === 'ItemList')
    })
    await page.goto(base + '/does-not-exist')
    assert.equal(await page.locator('h1').innerText(),'Page not found')
    assert.deepEqual(errors, [], 'browser errors at ' + width)
    assert.deepEqual(failedAssets, [], 'failed assets at ' + width)
    await context.close()
  }
  console.log('Browser checks passed at 390px and 1280px: content, FAQs, navigation, schemas, no overflow and inactive GA4.')
} finally { await browser.close() }
