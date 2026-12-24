"""Check the real learner shell, macOS-style dock and mobile-safe navigation."""
import os
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path(os.getenv('DOCK_SCREEN_DIR','/tmp/deletuto-glass-dock'))
OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=25000)
with sync_playwright() as p:
 opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
 if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 b=p.chromium.launch(args=['--no-sandbox'],**opts)
 for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600,ignore_https_errors=BASE.startswith('https://'))
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("localStorage.setItem('doloop:appearance:v1','dark')") # consistent visual QC theme
  page.goto(BASE+'/app')
  dock=page.get_by_role('navigation',name='Main',exact=True)
  expect(dock).to_be_visible()
  assert dock.bounding_box()['y']>h/2
  assert not page.locator('aside[aria-label="DELETUTO sidebar"]').count()
  for label in ['Overview','Learning Paths','Challenges','AI Mentor','Settings']:
   link=dock.get_by_role('link',name=label,exact=True);expect(link).to_be_visible()
   box=link.bounding_box();assert box['width']>=44 and box['height']>=44
   assert box['x']>=0 and box['x']+box['width']<=w+1
  expect(dock.get_by_role('link',name='Overview',exact=True)).to_have_attribute('aria-current','page')
  expect(page.locator('.app-glass-header')).to_have_css('backdrop-filter','blur(18px) saturate(1.25)')
  if w>=900:
   item=dock.get_by_role('link',name='Learning Paths',exact=True)
   item.hover();page.wait_for_timeout(550)
   assert item.bounding_box()['width']>55,item.bounding_box()
   page.screenshot(path=str(OUT/f'{w}-magnified.png'))
  else:page.screenshot(path=str(OUT/f'{w}-overview.png'))
  for label,path in [('Learning Paths','/explore'),('Challenges','/challenges'),('AI Mentor','/mentor'),('Settings','/settings'),('Overview','/app')]:
   dock.get_by_role('link',name=label,exact=True).click();expect(page).to_have_url(BASE+path)
   assert page.locator('body').evaluate('el=>document.documentElement.scrollWidth===innerWidth')
  more=dock.get_by_role('button',name='More navigation and actions')
  more.click()
  menu=page.get_by_role('dialog',name='More navigation and actions')
  expect(menu.get_by_role('button',name='Close menu')).to_be_focused()
  for label,path in [('My Evidence','/portfolio'),('Progress','/progress'),('My learning path','/journey'),('Settings','/settings'),('New Practice','/challenges')]:
   expect(menu.get_by_role('link',name=label,exact=True)).to_have_attribute('href',path)
  page.screenshot(path=str(OUT/f'{w}-more.png'))
  page.keyboard.press('Escape');expect(menu).to_have_count(0);expect(more).to_be_focused()
  dock.get_by_role('link',name='Settings',exact=True).click()
  page.get_by_role('radio',name='Light').click()
  expect(page.locator('html')).to_have_attribute('data-theme','light')
  page.screenshot(path=str(OUT/f'{w}-settings-light.png'))
  # Last support link remains above the fixed navigation after the user scrolls.
  footer=page.get_by_role('contentinfo',name='Workspace support')
  page.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
  footerbox=footer.bounding_box();dockbox=dock.locator('.deletuto-dock').bounding_box()
  assert footerbox['y']+footerbox['height']<=dockbox['y']+2,(footerbox,dockbox)
  assert not errors,errors
  print('Bottom glass dock and existing routes verified',w,flush=True);ctx.close()
 b.close()
