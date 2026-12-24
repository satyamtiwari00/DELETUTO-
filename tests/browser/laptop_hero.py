"""Actual responsive hero, inline video, native scroll, accessibility and fallback."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path(os.getenv('HERO_SCREEN_DIR','/tmp/deletuto-laptop-hero'))
OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=20000)
with sync_playwright() as p:
    opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
    if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'): opts['proxy']={'server':os.environ['HTTPS_PROXY']}
    browser=p.chromium.launch(args=['--no-sandbox'],**opts)
    for width in (320,390,768,1440):
        for reduced in ('no-preference','reduce'):
            ctx=browser.new_context(viewport={'width':width,'height':900},reduced_motion=reduced,ignore_https_errors=BASE.startswith('https://'))
            page=ctx.new_page()
            errors=[]; req=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:req.append(r.url))
            page.goto(BASE+'/')
            expect(page.get_by_role('heading',level=1)).to_contain_text('Beyond tutorials.')
            expect(page.get_by_role('link',name='Start practicing',exact=True)).to_be_visible()
            expect(page.locator('.land-root')).to_have_css('background-color','rgb(10, 10, 11)')
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            assert not page.evaluate("document.querySelector('#root').inert")
            expect(page.locator('.land-laptop-stage')).to_be_visible()
            page.locator('.land-laptop-stage').scroll_into_view_if_needed()
            video=page.locator('.land-laptop-film')
            if reduced=='reduce':
                expect(video).to_be_hidden()
                assert not any('laptop-opening.' in u for u in req)
                expect(page.locator('.land-laptop-motion')).to_have_css('transform','none')
            else:
                page.wait_for_function("document.querySelector('.land-laptop-film').currentTime > 0.1 || document.querySelector('.land-laptop-motion img').src.includes('laptop-open.webp')")
                page.wait_for_function("document.querySelector('.land-laptop-film').ended && document.querySelector('.land-laptop-film').currentTime > 2")
                assert any('laptop-opening.' in u for u in req)
                expect(video).to_have_attribute('playsinline','')
                assert video.evaluate('el=>el.muted')
                page.evaluate('window.scrollTo(0, 280)')
                page.wait_for_function("parseFloat(document.querySelector('.land-laptop-motion').style.getPropertyValue('--laptop-x')) > 0")
            page.evaluate('window.scrollTo(0,0)')
            page.evaluate('document.fonts.ready')
            page.screenshot(path=str(OUT/f'{width}-{reduced}.png'),full_page=True)
            page.get_by_role('button',name='Revision',exact=True).click()
            expect(page.locator('.draft-note')).to_contain_text('What changed')
            page.get_by_role('button',name='Toggle color theme').click()
            expect(page.locator('.land-root')).to_have_css('background-color','rgb(255, 255, 255)')
            assert not errors,errors
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
            ctx.close()
            print('Hero OK',width,reduced,flush=True)
    ctx=browser.new_context(viewport={'width':390,'height':800},ignore_https_errors=BASE.startswith('https://'))
    ctx.route('**/hero/laptop-opening.*',lambda route:route.abort())
    page=ctx.new_page();page.goto(BASE+'/')
    page.locator('.land-laptop-stage').scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('.land-laptop-motion img').src.includes('laptop-open.webp')")
    expect(page.get_by_role('link',name='Start practicing',exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    ctx.close();browser.close()
    print('Failed media is nonblocking and falls back to open laptop.')
