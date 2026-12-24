"""Exercise real navigation, focus, hover motion, touch sizing and theme."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173').rstrip('/')
OUT=Path(os.getenv('DOCK_SCREEN_DIR','/tmp/deletuto-dock'))
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    options={'executable_path':os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
    if BASE.startswith('https://') and os.getenv('HTTPS_PROXY'):options['proxy']={'server':os.environ['HTTPS_PROXY']}
    browser=p.chromium.launch(args=['--no-sandbox'],**options)
    for width,height in ((320,640),(390,844),(768,1024),(1440,900)):
        ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=width<600,is_mobile=width<600,ignore_https_errors=BASE.startswith('https://'))
        page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE+'/#main-content')
        expect(page.locator('#deletuto-entry')).to_be_hidden()
        dock=page.get_by_role('navigation',name='Primary',exact=True)
        expect(dock).to_be_visible()
        expect(dock.locator('a')).to_have_count(4)
        assert dock.bounding_box()["y"]>height/2
        for link in dock.locator('a').all():
            b=link.bounding_box();assert b['width']>=44 and b['height']>=44,b
        hero=page.get_by_role('link',name='Start practicing',exact=True)
        expect(hero).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        if width>=900:
            skills=dock.get_by_role('link',name='Skills',exact=True)
            before=page.locator('.land-bar').bounding_box()
            skills.hover();page.wait_for_timeout(500)
            icon=skills.locator('.deletuto-dock-icon')
            expect(skills.locator('.deletuto-dock-label')).to_have_css('opacity','1')
            assert skills.bounding_box()["width"]>56, "Dock tile did not magnify"
            after=page.locator('.land-bar').bounding_box()
            assert abs(after['height']-before['height'])<1
            page.screenshot(path=str(OUT/f'{width}-dock-hover.png'))
            hero.hover();page.wait_for_timeout(350)
            expect(hero.locator('.hover-action-active')).to_have_css('opacity','1')
            page.screenshot(path=str(OUT/f'{width}-cta-hover.png'))
            hero.focus();expect(hero.locator('.hover-action-active')).to_have_css('opacity','1')
            page.emulate_media(reduced_motion='reduce')
            expect(skills).to_have_css('width','44px')
            page.emulate_media(reduced_motion='no-preference')
        else:
            expect(dock.locator('.deletuto-dock-label').first).to_have_css('opacity','1')
            page.screenshot(path=str(OUT/f'{width}-touch.png'))
        for label,anchor in [('How it works','how-it-works'),('Skills','skills'),('Example','demonstration')]:
            dock.get_by_role('link',name=label,exact=True).click()
            expect(page).to_have_url(BASE+'/#'+anchor)
            page.wait_for_timeout(150)
            section=page.locator('#'+anchor).bounding_box()
            header=page.locator('.land-header').bounding_box()
            assert section['y'] >= header['height']-12,(width,anchor,section,header)
        dock.get_by_role('link',name='Home',exact=True).click()
        page.get_by_role('button',name='Toggle color theme').click()
        expect(page.locator('.land-root')).to_have_css('background-color','rgb(255, 255, 255)')
        assert page.locator('.land-actions .land-button-secondary').evaluate("el=>getComputedStyle(el).backgroundImage.includes('linear-gradient')")
        page.screenshot(path=str(OUT/f'{width}-light.png'))
        hero.click();expect(page).to_have_url(BASE+'/app')
        expect(page.get_by_role('heading',name='Ready to build something today?')).to_be_visible()
        assert not errors,errors
        ctx.close();print('Dock and hover CTA OK',width,flush=True)
    browser.close()
