"""Landing starts directly; original static CSS mockup and elevated dock."""
import os
from playwright.sync_api import sync_playwright,expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
expect.set_options(timeout=25000)
with sync_playwright() as p:
 opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
 if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 b=p.chromium.launch(args=['--no-sandbox'],**opts)
 for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
  ctx=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=BASE.startswith('https://'))
  page=ctx.new_page();req=[];errors=[]
  page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/',wait_until='domcontentloaded')
  expect(page.get_by_role('heading',level=1)).to_contain_text('Beyond tutorials.')
  expect(page.locator('#deletuto-entry,.entry-film,.land-laptop')).to_have_count(0)
  expect(page.locator('.land-preview')).to_be_visible()
  expect(page.locator('.land-preview')).to_contain_text('Example practice workspace')
  expect(page.locator('.land-preview video,.land-preview button')).to_have_count(0)
  box=page.get_by_role('navigation',name='Primary',exact=True).bounding_box()
  assert abs(h-(box['y']+box['height'])-(27 if w<900 else 29))<=3,(w,box)
  assert not any('/hero/laptop-' in u or 'entry-intro.' in u for u in req)
  assert not page.locator('#root').evaluate('el=>el.inert')
  assert page.locator('body').evaluate('el=>document.documentElement.scrollWidth===innerWidth')
  assert not errors,errors
  ctx.close();print(w,'direct landing, old static mockup, lifted dock OK',flush=True)
 b.close()
