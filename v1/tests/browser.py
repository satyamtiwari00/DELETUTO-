from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,mimetypes
dist=Path(__file__).resolve().parent.parent/'dist'
screens=Path(__file__).resolve().parent/'screenshots';screens.mkdir(exist_ok=True)
# Route the locally built static artifact through a local test origin. This applies the
# exact Cloudflare response CSP without a real deployment or external network requests.
csp="default-src 'self'; img-src 'self' data:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-src 'self' about:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'"
def serve(route):
 path=route.request.url.split('doloop.test',1)[-1].split('?',1)[0].lstrip('/') or 'index.html'
 file=dist/path
 if not file.is_file(): route.fulfill(status=404,body='Not found');return
 typ=mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
 route.fulfill(status=200,body=file.read_bytes(),headers={'Content-Type':typ,'Content-Security-Policy':csp if typ=='text/html' else "default-src 'none'"})
with sync_playwright() as pw:
 launch={'headless':True}
 if os.getenv('CHROMIUM_PATH'):launch['executable_path']=os.environ['CHROMIUM_PATH']
 browser=pw.chromium.launch(**launch)
 for width in [390,768,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':844 if width==390 else 1000},permissions=['clipboard-read','clipboard-write'])
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('https://doloop.test/**',serve)
  page.goto('https://doloop.test');page.get_by_role('button',name='Check my work').wait_for()
  assert page.title().startswith("DELETUTO |")
  assert page.get_by_role("link",name="DELETUTO home").is_visible()
  assert page.locator(".brand img").first.evaluate("(e)=>e.complete && e.naturalWidth>0")
  expect(page.locator(".measurement b")).to_contain_text("474px")
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth'), (width,page.evaluate('document.documentElement.scrollWidth'))
  page.screenshot(path=str(screens/f'{width}-hero.png'))
  if width==390:
   page.get_by_role('button',name='Open menu').click();assert page.get_by_role('navigation',name='Main').is_visible();page.get_by_role('navigation',name='Main').get_by_role('link',name='FAQ').click();assert not page.get_by_role('navigation',name='Main').is_visible()
  page.locator('#faq summary').first.click();assert page.locator('#faq details').first.get_attribute('open') is not None;page.locator('#faq summary').first.click()
  page.locator('.hero-actions a').first.focus();assert page.locator('.hero-actions a').first.evaluate('(e)=>e===document.activeElement')
  page.locator('.hero-actions a').first.click();page.get_by_role('button',name='Check my work').click()
  assert '474px' in page.locator('.feedback').inner_text()
  assert page.locator('.criterion.failed').count()==2
  page.screenshot(path=str(screens/f'{width}-failure.png'),full_page=True)
  page.get_by_role('button',name='Show a hint').click();assert 'Fixed pixel columns' in page.get_by_test_id('hint').inner_text()
  page.get_by_role('button',name='Next hint').click();assert '1fr 1fr' in page.get_by_test_id('hint').inner_text()
  editor=page.get_by_test_id('css-editor');starter=editor.input_value();editor.fill(starter.replace('220px 220px','1fr 1fr'))
  page.get_by_role('button',name='Check my work').click();assert page.locator('.criterion.passed').count()==3, page.locator('.feedback').inner_text();assert 'Fits the screen' in page.locator('.feedback').inner_text()
  assert page.get_by_test_id('attempt-count').inner_text()=='2'
  page.get_by_test_id('save-proof').click();page.locator('#proof').wait_for();assert 'Fixed mobile overflow' in page.locator('#proof').inner_text();assert page.locator('#proof .brand img').get_attribute('alt')=='DELETUTO'
  page.screenshot(path=str(screens/f'{width}-success.png'),full_page=True)
  page.get_by_role('button',name='Copy proof text').click()
  expect(page.locator("#proof [role=status]")).not_to_have_text("")
  assert 'Proof text copied' in page.locator('#proof').inner_text() or 'Clipboard is unavailable' in page.locator('#proof').inner_text()
  page.reload();page.locator('#proof').wait_for();assert page.get_by_test_id('attempt-count').inner_text()=='2';assert '1fr 1fr' in page.get_by_test_id('css-editor').input_value()
  page.locator('#email').fill('not-email');page.get_by_role('button',name='Join waitlist').click();assert 'valid email address' in page.locator('#waitlist').inner_text()
  page.locator('#email').fill('test@example.test');page.get_by_role('button',name='Join waitlist').click();assert 'You are on the list' in page.locator('#waitlist').inner_text();page.reload();assert 'test@example.test' in page.locator('#waitlist').inner_text()
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
  page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Try again').click();assert page.get_by_test_id('attempt-count').inner_text()=='0'
  assert page.evaluate("JSON.parse(localStorage.getItem('doloop:v1:gallery:1')).proofs.length") ==1
  editor=page.get_by_test_id('css-editor');editor.fill(starter.replace('220px 220px','1fr'));page.get_by_role('button',name='Check my work').click();assert page.locator('.criterion.passed').count()==3,page.locator('.feedback').inner_text()
  editor.fill(starter.replace('220px 220px','1fr 1fr').replace('16px','8px'));page.get_by_role('button',name='Check my work').click();assert page.locator('.criterion.failed').count()==1,page.locator('.feedback').inner_text()
  editor.fill(starter.replace('220px 220px','240px 240px'));page.get_by_role('button',name='Check my work').click();assert '514px' in page.locator('.feedback').inner_text();assert 'Your rendered cards' in page.locator('.feedback').inner_text()
  editor.fill('.gallery {display:none}');page.get_by_role('button',name='Check my work').click();assert page.locator('.criterion.failed').count()==3
  assert not errors,errors
  print(json.dumps({'width':width,'branding':True,'failure':True,'success':True,'proof':True,'reload':True,'waitlist':True,'one_column':True,'gap_check':True,'hidden_cards_rejected':True,'no_page_overflow':True,'navigation_and_faq':True,'keyboard_focus':True,'page_errors':errors}))
  ctx.close()
 browser.close()
