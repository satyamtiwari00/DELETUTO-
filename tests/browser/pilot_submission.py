"""Previously checked projects appear in both reports without another attempt."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv('DOLOOP_TEST_URL', 'http://127.0.0.1:4173')
key = 'doloop:web-pilot:v1'
attempt = dict(html='<meta name="viewport" content="width=device-width"><main><h1>Club</h1><p>Welcome</p><a href="#features">Join</a><ul id="features"><li>A</li><li>B</li></ul></main>', css='main{padding:1rem;display:grid}@media(max-width:600px){main{display:block}}', url='', at='2026-01-02T00:00:00Z')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (360, 1440):
        page = browser.new_page(viewport={'width':width,'height':900})
        page.goto(base + '/web-pilot')
        page.evaluate('([key,data])=>localStorage.setItem(key,JSON.stringify(data))', [key,{'landing-page':dict(first=attempt,latest=attempt,count=1)}])
        page.goto(base + '/portfolio')
        expect(page.get_by_text('Build your first landing page',exact=True)).to_be_visible()
        page.get_by_text('Review and submit').click()
        page.get_by_role('button',name='Submit to Evidence').click()
        page.reload()
        expect(page.get_by_role('button', name='Submitted',exact=True)).to_be_disabled()
        page.goto(base + '/progress')
        expect(page.get_by_text('1 of 6 completed',exact=False)).to_be_visible()
        expect(page.locator('.st-stat').last).to_contain_text('1')
        expect(page.locator('#progress-empty')).to_have_count(0)
        page.evaluate("""key=>{
          const data=JSON.parse(localStorage.getItem(key)), row=data['landing-page']
          row.latest={...row.latest,html:'<main>Changed</main>',at:'2026-01-03T00:00:00Z'}
          row.count++
          localStorage.setItem(key,JSON.stringify(data))
        }""",key)
        page.goto(base + '/portfolio')
        page.get_by_text('View saved code').click()
        expect(page.locator('pre')).to_contain_text('Welcome')
        page.close()
        print(width, 'passed')
