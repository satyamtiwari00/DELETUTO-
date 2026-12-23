"""Exercise the 10 supplied Stitch design screens through the actual app."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173')
S=Path(os.getenv('STITCH_SCREEN_DIR','/tmp/stitch-screen-qa'));S.mkdir(parents=True,exist_ok=True)
routes=[
 ('/','Beyond tutorials.', 'landing'),('/account','Welcome back','account'),
 ('/app','Ready to build something today?','overview'),('/explore','Learning Paths','paths'),
 ('/challenges','Challenge Catalog','catalog'),('/mentor','AI Mentor','mentor'),('/portfolio','My Evidence','evidence'),
 ('/progress','Progress','progress'),('/settings','Settings','settings')]
with sync_playwright() as p:
 opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
 if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 b=p.chromium.launch(headless=True,args=['--no-sandbox'],**opts)
 for w in (390,768,1440):
  for theme in ('light','dark'):
   ctx=b.new_context(viewport={'width':w,'height':900},reduced_motion='reduce',ignore_https_errors=BASE.startswith('https://') and bool(os.getenv('HTTPS_PROXY')))
   page=ctx.new_page();errors=[];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda r:external.append(r.url) if r.url.startswith('http') and not r.url.startswith(BASE) else None)
   # Set only the existing appearance key, in a fresh test browser.
   page.add_init_script("if (!localStorage.getItem('doloop:appearance:v1')) localStorage.setItem('doloop:appearance:v1', "+json.dumps(theme)+")")
   def visit(path,heading,screen):
    response=page.goto(BASE+path,wait_until='domcontentloaded',timeout=30000);assert response.status==200
    expect(page.get_by_role('heading',level=1).first).to_contain_text(heading)
    expect(page.locator('html')).to_have_attribute('data-theme',theme)
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(w,theme,path,page.evaluate('document.documentElement.scrollWidth'))
    if w in (390,1440):page.screenshot(path=str(S/f'{w}-{theme}-{screen}.png'))
   for path,heading,screen in routes: visit(path,heading,screen)
   page.goto(BASE+'/app');expect(page.get_by_role('region',name='Quick actions')).to_be_visible()
   page.goto(BASE+'/explore'); expect(page.get_by_label('Practice levels').get_by_role('heading',level=2)).to_have_count(3)
   expect(page.get_by_text('Free learning path',exact=True)).to_have_count(3)
   expect(page.get_by_text('Coming Soon',exact=True)).to_have_count(8)
   page.get_by_role('link',name='Browse intermediate challenges').click()
   expect(page.locator('#st-level')).to_have_value('Intermediate')
   page.goto(BASE+'/challenges/study-checklist-web');page.get_by_role('button',name='Start challenge').click()
   expect(page.get_by_role('heading',level=1)).to_be_visible()
   if w<760: page.get_by_role('button',name='Workspace',exact=True).click()
   code=page.get_by_role('textbox',name='HTML code')
   code.fill('<main><h1>My real practice</h1><ul><li>Review notes</li></ul></main>')
   page.get_by_role('button',name='Save draft').click()
   page.get_by_role('button',name='Check work').click()
   expect(page.get_by_text('Local HTML checks',exact=False)).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
   if w in (390,1440):page.screenshot(path=str(S/f'{w}-{theme}-workspace.png'))
   page.reload()
   if w<760:page.get_by_role('button',name='Workspace',exact=True).click()
   expect(page.get_by_role('textbox',name='HTML code')).to_have_value('<main><h1>My real practice</h1><ul><li>Review notes</li></ul></main>')
   page.goto(BASE+'/progress');expect(page.get_by_role('heading',name='Attempt and revision history')).to_be_visible()
   assert not errors,errors
   assert not [u for u in external if 'supabase.co' not in u],external
   print(json.dumps({'width':w,'theme':theme,'screens':10,'levels':True,'saved_draft_and_checks':True,'overflow':False,'page_errors':errors}),flush=True)
   ctx.close()
 b.close()
