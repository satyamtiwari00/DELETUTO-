"""The CSS laptop is a native scroll-driven, reversible product preview."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path('/tmp/deletuto-laptop-reference');OUT.mkdir(exist_ok=True)
opts={'args':['--no-sandbox']}
if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as p:
 b=p.chromium.launch(**opts)
 for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
  for theme in ['dark','light']:
   c=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=BASE.startswith('https://'))
   page=c.new_page();page.add_init_script("localStorage.setItem('doloop:appearance:v1',"+repr(theme)+")")
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(BASE+'/')
   figure=page.locator('.land-preview')
   expect(figure).to_be_visible()
   page.wait_for_function("()=>!!document.querySelector('.land-preview').style.getPropertyValue('--lid-angle')")
   def get():
    return figure.evaluate("el=>[parseFloat(el.style.getPropertyValue('--lid-angle')),parseFloat(el.style.getPropertyValue('--preview-reveal'))]")
   start=get()
   assert start[0]>=17 and start[1]==0,start
   page.wait_for_timeout(250);assert get()==start,'Autoplay must not start at entry'
   page.screenshot(path=str(OUT/f'{w}-{theme}-entry.png'))
   metrics=figure.evaluate("el=>{let top=0;for(let n=el;n;n=n.offsetParent)top+=n.offsetTop;const h=document.querySelector('.land-viewport-measure').offsetHeight;return [Math.max(0,top-h*.58),Math.max(180,Math.min(h*.43,360))]}")
   page.evaluate('([origin,travel])=>window.scrollTo({top:origin+travel*.5,behavior:"instant"})',metrics)
   page.wait_for_function("()=>{let a=parseFloat(document.querySelector('.land-preview').style.getPropertyValue('--lid-angle'));return a>1&&a<23}")
   page.wait_for_timeout(450);mid=get();assert 0<mid[0]<start[0],(w,mid)
   page.screenshot(path=str(OUT/f'{w}-{theme}-mid.png'))
   page.evaluate('([origin,travel])=>window.scrollTo({top:origin+travel*.88,behavior:"instant"})',metrics)
   page.wait_for_function("()=>parseFloat(document.querySelector('.land-preview').style.getPropertyValue('--preview-reveal'))>.98")
   page.wait_for_timeout(300);end=get();assert end[0]<mid[0] and end[1]>.98,(w,end)
   expect(page.locator('.land-preview-after')).to_contain_text('Example fix: return focus')
   # Both photo apertures must render from a locally delivered image. Verify
   # that the HTML screen and check remain inside the lid, with no gap at hinge.
   assert page.evaluate("""async()=>{const im=new Image;im.src=getComputedStyle(document.querySelector('.land-preview-lid'),'::before').backgroundImage.split('"')[1];await im.decode();return im.naturalWidth===1280}""")
   geom=figure.evaluate("""el=>{const rect=s=>el.querySelector(s).getBoundingClientRect();const l=rect('.land-preview-lid'),s=rect('.land-preview-screen'),d=rect('.land-preview-deck'),check=rect('.land-preview-after .land-preview-check');return {inside:s.left>=l.left&&s.right<=l.right&&s.top>=l.top&&s.bottom<=l.bottom,joined:Math.abs(l.bottom-d.top)<6,base:d.width>l.width,check:check.bottom<=s.bottom+1}}""")
   assert all(geom.values()),(w,theme,geom)
   page.screenshot(path=str(OUT/f'{w}-{theme}-revised.png'))
   page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
   page.wait_for_function("()=>parseFloat(document.querySelector('.land-preview').style.getPropertyValue('--preview-reveal'))<.001")
   page.wait_for_function("(angle)=>Math.abs(parseFloat(document.querySelector('.land-preview').style.getPropertyValue('--lid-angle'))-angle)<.5",arg=start[0])
   assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
   page.emulate_media(reduced_motion='reduce')
   expect(page.locator('.land-preview-lid')).to_have_css('transform','matrix(1, 0, 0, 1, 0, 0)')
   expect(page.locator('.land-preview-after')).to_have_css('clip-path','none')
   assert not errors,errors
   c.close();print(w,theme,'scroll-only hinge, real example revision, reversible, reduced motion passed',flush=True)
 b.close()
