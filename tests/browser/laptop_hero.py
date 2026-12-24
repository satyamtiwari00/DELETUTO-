"""Entry laptop film, circular reveal, static mockup and accessibility/failure."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path(os.getenv('HERO_SCREEN_DIR','/tmp/deletuto-entry'))
OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=14000)
with sync_playwright() as p:
    opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
    if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'): opts['proxy']={'server':os.environ['HTTPS_PROXY']}
    for width,height in ((320,640),(390,844),(768,1024),(1440,900)):
        for reduced in ('no-preference','reduce'):
            browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'],**opts)
            ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion=reduced,ignore_https_errors=BASE.startswith('https://'))
            page=ctx.new_page(); errors=[]; req=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:req.append(r.url))
            page.goto(BASE+'/',wait_until='commit')
            overlay=page.locator('#deletuto-entry'); film=overlay.locator('video')
            if reduced=='reduce':
                expect(overlay).to_be_hidden()
            else:
                expect(overlay).to_be_visible()
                expect(overlay).to_have_text('')
                expect(film).to_have_attribute('playsinline','')
                assert film.evaluate('el=>el.muted')
                page.wait_for_function("document.querySelector('#deletuto-entry video').currentTime > .35")
                page.screenshot(path=str(OUT/f'{width}-opening.png'))
                page.wait_for_function("document.querySelector('#deletuto-entry video').currentTime > 1.6")
                page.screenshot(path=str(OUT/f'{width}-opened.png'))
                expect(page.locator('html')).to_have_attribute('data-entry-intro','revealing')
                page.wait_for_timeout(180)
                page.screenshot(path=str(OUT/f'{width}-wave.png'))
                expect(overlay).to_be_hidden()
                assert not any('laptop-opening.' in u for u in req),req
            before_scroll = len([u for u in req if 'laptop-opening.' in u])
            expect(page.get_by_role('heading',level=1)).to_contain_text('Beyond tutorials.')
            expect(page.get_by_role('link',name='Start practicing',exact=True)).to_be_visible()
            assert not page.locator('#root').evaluate('el=>el.inert')
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            still=page.locator('.land-laptop-stage img')
            still.scroll_into_view_if_needed()
            expect(still).to_be_visible()
            assert still.evaluate('el=>el.complete && el.naturalWidth===960')
            expect(page.locator('.land-laptop video,.land-laptop button')).to_have_count(0)
            expect(still).to_have_css('transform','none')
            assert len([u for u in req if 'laptop-opening.' in u]) == before_scroll
            if reduced=='reduce': assert not any('laptop-opening.' in u for u in req)
            page.screenshot(path=str(OUT/f'{width}-{reduced}-mockup.png'))
            page.get_by_role('button',name='Revision',exact=True).click()
            expect(page.locator('.draft-note')).to_contain_text('What changed')
            page.get_by_role('button',name='Toggle color theme').click()
            expect(page.locator('.land-root')).to_have_css('background-color','rgb(255, 255, 255)')
            assert not errors,errors
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
            ctx.close();browser.close()
            print('Entry and static mockup OK',width,reduced,flush=True)
    browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'],**opts)
    for path in ('/account','/app','/#skills'):
        ctx=browser.new_context(viewport={'width':390,'height':844},ignore_https_errors=BASE.startswith('https://'))
        page=ctx.new_page();req=[]
        page.on('request',lambda r:req.append(r.url))
        page.goto(BASE+path)
        expect(page.locator('#deletuto-entry')).to_be_hidden()
        assert not any('laptop-opening.' in u for u in req)
        ctx.close()
    ctx=browser.new_context(viewport={'width':390,'height':844},ignore_https_errors=BASE.startswith('https://'))
    def without_embedded(route):
        response=route.fetch()
        import re
        body=re.sub(r'(<template id="deletuto-entry-media">)[^<]*(</template>)',r'\1\2',response.text())
        route.fulfill(response=response,body=body)
    ctx.route(BASE+'/',without_embedded)
    ctx.route('**/hero/laptop-opening.*',lambda route:route.abort())
    page=ctx.new_page();page.goto(BASE+'/')
    expect(page.locator('#deletuto-entry')).to_be_hidden()
    expect(page.get_by_role('link',name='Start practicing',exact=True)).to_be_visible()
    assert not page.locator('#root').evaluate('el=>el.inert')
    ctx.close()
    ctx=browser.new_context(viewport={'width':390,'height':844},ignore_https_errors=BASE.startswith('https://'))
    page=ctx.new_page();page.goto(BASE+'/',wait_until='commit')
    expect(page.locator('#deletuto-entry')).to_be_visible()
    page.keyboard.press('Tab')
    expect(page.locator('#deletuto-entry')).to_be_hidden()
    assert not page.locator('#root').evaluate('el=>el.inert')
    ctx.close();browser.close()
    print('Deep links, private routes, failed playback, and keyboard escape passed.')
