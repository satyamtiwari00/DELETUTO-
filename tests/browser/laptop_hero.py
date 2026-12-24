"""Verify the entry film or physical photo fallback, wave, and static mockup."""
import os,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path(os.getenv('HERO_SCREEN_DIR','/tmp/deletuto-entry-final'))
OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=25000)
with sync_playwright() as p:
    options={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
    if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):options['proxy']={'server':os.environ['HTTPS_PROXY']}
    for width,height in ((390,844),(1440,900)):
        for mode in ('normal','blocked','reduced'):
            browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'],**options)
            ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce' if mode=='reduced' else 'no-preference',ignore_https_errors=BASE.startswith('https://'))
            if mode=='blocked':ctx.route('**/hero/laptop-opening.*',lambda route:route.abort())
            page=ctx.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script("""window.entryTest={playing:false,ended:false,reveal:false,fallback:false};
              document.addEventListener('playing',e=>{if(e.target.matches?.('.entry-film'))window.entryTest.playing=true},true);
              document.addEventListener('ended',e=>{if(e.target.matches?.('.entry-film'))window.entryTest.ended=true},true);
              new MutationObserver(rs=>{for(const r of rs){
                if(r.target.id==='deletuto-entry'&&r.attributeName==='data-fallback')window.entryTest.fallback=true;
                if(r.target.id==='deletuto-entry'&&r.target.style.maskImage.includes('radial-gradient'))window.entryTest.reveal=true;
              }}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-fallback','style']});""")
            page.goto(BASE+'/',wait_until='commit')
            overlay=page.locator('#deletuto-entry')
            if mode!='reduced':
                expect(overlay).to_be_visible()
                expect(overlay).to_have_text('')
                if mode=='blocked':
                    expect(overlay).to_have_attribute('data-fallback','true')
                    page.screenshot(path=str(OUT/f'{width}-fallback.png'))
            expect(overlay).to_be_hidden()
            expect(page.locator('#root>.startup-home')).to_have_count(0)
            result=page.locator('html').evaluate('el=>window.entryTest')
            if mode=='normal':assert (result['ended'] or result['fallback']) and result['reveal'],result
            elif mode=='blocked':assert result['fallback'] and result['reveal'],result
            else:assert not any(result.values()),result
            expect(page.get_by_role('heading',level=1)).to_contain_text('Beyond tutorials.')
            expect(page.locator('.land-laptop-stage img')).to_be_visible()
            expect(page.locator('.land-laptop video,.land-laptop button')).to_have_count(0)
            assert not page.locator('#root').evaluate('el=>el.inert')
            assert page.locator('body').evaluate('el=>document.documentElement.scrollWidth===innerWidth')
            assert not errors,errors
            print(width,mode,result,flush=True)
            ctx.close();browser.close()
