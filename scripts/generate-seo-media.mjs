// Optional authoring tool; requires the same Playwright installation as browser tests.
// Captures the real public workspace and renders original typographic share cards.
import { writeFile } from 'node:fs/promises'
import { chromium } from '../.ci-tools/node_modules/playwright/index.mjs'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await page.goto((process.argv[2] || 'https://deletuto.pages.dev') + '/web-pilot/structure')
  await page.locator('textarea').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  const session = await page.context().newCDPSession(page)
  const capture = await session.send('Page.captureScreenshot', { format: 'webp', quality: 82, captureBeyondViewport: false })
  await writeFile('public/media/web-pilot-workspace.webp', Buffer.from(capture.data, 'base64'))
  const cards = [
    { slug: 'web-development', title: 'Build it yourself.', subtitle: 'Free HTML & CSS practice', detail: 'Five tasks. One landing page. Your own solution.', tag: 'WEB DEVELOPMENT', accent: '#bbd5ff' },
    { slug: 'communication', title: 'Make your message clear.', subtitle: 'Free communication practice', detail: 'Write, recommend, rehearse and revise.', tag: 'COMMUNICATION', accent: '#dcc9ff' },
    { slug: 'design', title: 'Design with a purpose.', subtitle: 'Free UI/UX practice', detail: 'Flows, hierarchy, accessible information and forms.', tag: 'UI/UX DESIGN', accent: '#b3e6ce' },
  ]
  await page.close()
  const cardPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  for (const card of cards) {
    await cardPage.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#101216;color:#f4f5f7;font-family:Arial,sans-serif;padding:64px 76px;display:flex;flex-direction:column;border-top:8px solid ${card.accent}}header{font-size:27px;font-weight:700;letter-spacing:4px;display:flex;justify-content:space-between}header span{font-size:15px;color:${card.accent};letter-spacing:2px;padding-top:9px}h1{font-size:64px;letter-spacing:-2px;line-height:1.05;max-width:920px;margin:70px 0 18px}h2{font-size:28px;color:${card.accent};font-weight:400;margin:0 0 18px}p{font-size:22px;color:#b9bec8;margin:0}footer{margin-top:auto;display:flex;justify-content:space-between;font-size:18px;color:#b9bec8}.steps{color:${card.accent}}</style></head><body><header>DELETUTO<span>${card.tag}</span></header><h1>${card.title}</h1><h2>${card.subtitle}</h2><p>${card.detail}</p><footer><span class="steps">Attempt → Check → Feedback → Revise → Save proof</span><span>deletuto.pages.dev</span></footer></body></html>`)
    await cardPage.screenshot({ path: 'public/brand/og-' + card.slug + '.png' })
  }
} finally { await browser.close() }
