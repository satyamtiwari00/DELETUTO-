"""Visual scroll-chapter and prompt composer regression checks."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE = os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT = Path('/tmp/deletuto-taste-v2'); OUT.mkdir(exist_ok=True)
opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'): opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'], **opts)
 for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
  for theme in ['dark','light']:
   ctx=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=BASE.startswith('https://'))
   page=ctx.new_page(); page.add_init_script("localStorage.setItem('doloop:appearance:v1',"+repr(theme)+")")
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(BASE+'/'); expect(page.locator('#how-it-works')).to_have_attribute('data-enhanced','true')
   page.screenshot(path=str(OUT/f'{w}-{theme}-hero.png'))
   story=page.locator('#how-it-works')
   for i in [0,1,2,3,4,0]:
    story.evaluate("(el,i)=>window.scrollTo({top:el.offsetTop-64+(el.offsetHeight-el.querySelector('.land-story-stage').offsetHeight)*(i===0?.025:(i+.2)/5),behavior:'instant'})", i)
    expect(story.locator('.land-story-cards li[data-active=true]')).to_contain_text('Step '+str(i+1))
    expect(story.locator('.land-story-index')).to_have_text(str(i+1).zfill(2))
    assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
    if i in [0,2,4]:
     page.wait_for_timeout(420)
     page.screenshot(path=str(OUT/f'{w}-{theme}-step{i+1}.png'))
     a=story.locator('.land-story-cards li[data-active=true]').bounding_box()
     assert 0 <= a['x'] and a['x']+a['width'] <= w+1 and a['y']>=63 and a['y']+a['height']<=h-75,(w,i,a)
   page.emulate_media(reduced_motion='reduce')
   expect(story).not_to_have_attribute('data-enhanced','true')
   assert story.locator('li').count()==5
   assert story.locator('li').first.evaluate('el=>getComputedStyle(el).transform')=='none'
   page.emulate_media(reduced_motion='no-preference')
   page.goto(BASE+'/mentor')
   expect(page.get_by_role('heading',name='What are you building?')).to_be_visible()
   box=page.locator('.mentor-composer')
   expect(box).to_be_visible()
   mode=page.get_by_role('combobox',name='Mentor mode')
   mode.select_option('debug')
   expect(page.get_by_role('textbox',name='Message to the mentor')).to_have_attribute('placeholder','Paste your error and the code around it…')
   page.get_by_role('textbox',name='Message to the mentor').fill('My sample')
   send=page.get_by_role('button',name='Send',exact=True)
   expect(page.locator(".mentor-form input[type=checkbox]")).to_have_count(0)
   expect(send).to_be_enabled()
   assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
   page.screenshot(path=str(OUT/f'{w}-{theme}-mentor.png'))
   expect(page.locator('footer[aria-label="Workspace support"]')).to_have_count(0)
   page.locator('.stitch-mentor input[type=file]').set_input_files(str(OUT/f'{w}-{theme}-mentor.png'))
   expect(page.get_by_role('button',name='Remove image')).to_be_visible()
   page.get_by_role('button',name='Remove image').click()
   assert not errors,errors
   ctx.close()
   print(w,theme,'5 reversible chapters, reduced motion, mentor mode and send passed',flush=True)
 b.close()
