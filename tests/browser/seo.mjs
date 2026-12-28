import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from '../../.ci-tools/node_modules/playwright/index.mjs'
const base = 'http://127.0.0.1:8788'
const browser = await chromium.launch()
await mkdir('.browser-results', { recursive: true })
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const path of ['/', '/web-pilot', '/free-path/communication', '/free-path/design', '/explore', '/challenges/clear-action-email', '/guides/escape-tutorial-hell', '/compare/frontend-mentor']) {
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
      await page.screenshot({path:'.browser-results/'+width+'-'+(path.slice(1).replaceAll('/','-')||'home')+'.png'})
    }
    await page.goto(base + '/web-pilot/structure')
    await page.locator('textarea').first().waitFor()
    await page.getByRole('link',{name:'← Free Web Development Path'}).click()
    await page.locator('details').first().waitFor()
    assert.ok((await page.locator('.seo-content').innerText()).includes('The checker does not render'))
    const schemas = await page.locator('script[data-seo-schema]').allTextContents()
    assert.equal(schemas.length,1)
    assert.ok(JSON.parse(schemas[0])['@graph'].some(s=>s['@type']==='Course'))
    await page.goto(base + '/does-not-exist')
    assert.equal(await page.locator('h1').innerText(),'Page not found')
    assert.deepEqual(errors, [], 'browser errors at ' + width)
    await context.close()
  }
  console.log('Browser checks passed at 390px and 1280px: content, FAQs, navigation, schemas, no overflow and inactive GA4.')
} finally { await browser.close() }
