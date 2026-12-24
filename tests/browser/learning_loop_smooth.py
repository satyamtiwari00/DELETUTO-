"""Smooth story pacing, real gradual scroll, reversibility, and idle stability."""
import os
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
opts={'args':['--no-sandbox']}
if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as p:
 b=p.chromium.launch(**opts)
 for w,h in [(390,844),(1440,900)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,ignore_https_errors=BASE.startswith('https://'))
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/')
  story=page.locator('.land-story')
  expect(story).to_have_attribute('data-enhanced','true')
  travel=story.evaluate("el=>el.offsetHeight-el.querySelector('.land-story-stage').offsetHeight")
  assert travel>=1600,travel
  def jump(x):
   story.evaluate("(el,x)=>window.scrollTo({top:el.offsetTop-64+(el.offsetHeight-el.querySelector('.land-story-stage').offsetHeight)*x,behavior:'instant'})",x)
   page.wait_for_function("(x)=>Math.abs(parseFloat(document.querySelector('.land-story').style.getPropertyValue('--story-progress'))-x)<.002",arg=x)
  jump(.04)
  # Capture the real RAF progress during a 1.8-second, 450 px swipe.
  if w<500:
   cdp=ctx.new_cdp_session(page);cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
  samples=story.evaluate('''el=>new Promise(resolve=>{
   const start=performance.now(), initial=window.scrollY, samples=[];
   const tick=(now)=>{const t=Math.min(1,(now-start)/1800);
     if(t<1)window.scrollTo({top:initial+450*t,behavior:'instant'});
     samples.push([now,parseFloat(el.style.getPropertyValue('--story-progress')),el.querySelector('.land-story-index').textContent,el.querySelector('.land-story-stage').getBoundingClientRect().top]);
     if(t<1)requestAnimationFrame(tick);else resolve(samples)
   };requestAnimationFrame(tick);
  })''')
  if w<500:cdp.send('Emulation.setCPUThrottlingRate',{'rate':1})
  assert len(samples)>12
  assert all(b[1]>=a[1]-.001 for a,b in zip(samples,samples[1:]))
  assert max(abs(b[1]-a[1]) for a,b in zip(samples,samples[1:]))<.08
  assert all(abs(s[3]-64)<3 for s in samples),[s for s in samples if abs(s[3]-64)>=3][:5]
  # Small back/forward movement near a chapter boundary must not chatter.
  jump(.17);jump(.195)
  for x in [.201,.199,.203,.198,.204]:
   jump(x);expect(story.locator('.land-story-index')).to_have_text('01')
  jump(.22);expect(story.locator('.land-story-index')).to_have_text('02')
  jump(.199);expect(story.locator('.land-story-index')).to_have_text('02')
  jump(.18);expect(story.locator('.land-story-index')).to_have_text('01')
  jump(.5)
  expect(story.locator('.land-story-index')).to_have_text('03')
  assert story.locator('li[data-visible=true]').count()==1
  assert story.locator('li[data-active=true]').evaluate("el=>getComputedStyle(el).opacity")== '1'
  page.wait_for_timeout(500);idle_before=story.get_attribute('style');page.wait_for_timeout(350)
  assert story.get_attribute('style')==idle_before
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
  assert not errors,errors
  page.screenshot(path=f'/tmp/deletuto-smooth-{w}.png')
  print(w,'scroll travel',travel,'px; monotonic progress, pinned position, threshold hysteresis, idle passed; sampled frames',len(samples),flush=True)
  ctx.close()
 b.close()
