"""Verify identical palette on marketing, account, practice and information pages."""
import os
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv("DOLOOP_TEST_URL","http://127.0.0.1:4173").rstrip('/')
PATHS=['/','/account','/app','/explore','/challenges','/mentor','/settings','/portfolio','/progress','/journey','/level-1','/web-pilot','/free-path/communication','/free-path/design','/admin','/about.html','/contact.html','/pricing.html','/privacy.html','/terms.html','/refunds.html','/delete-account.html','/font-licenses.html']
with sync_playwright() as p:
    opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    b=p.chromium.launch(**opts)
    for width in (390,1440):
        for theme in ('dark','light'):
            ctx=b.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',ignore_https_errors=BASE.startswith('https://'))
            page=ctx.new_page()
            if theme=='light':page.add_init_script("if (!localStorage.getItem('doloop:appearance:v1')) localStorage.setItem('doloop:appearance:v1','light')")
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            expected=['10 10 11','139 157 255'] if theme=='dark' else ['255 255 255','68 87 179']
            for path in PATHS:
                page.goto(BASE+path,wait_until='domcontentloaded')
                expect(page.locator('html')).to_have_attribute('data-theme',theme)
                expect(page.locator('h1').first).to_be_visible(timeout=15000)
                tokens=page.evaluate("['--surface-canvas','--brand-action'].map(v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim())")
                assert tokens==expected,(path,tokens,expected)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(path,width)
                if path in ['/', '/account', '/app','/explore','/settings','/admin','/contact.html']:
                    page.screenshot(path=f'/tmp/theme-{width}-{theme}-{path.strip("/").replace("/","-") or "landing"}.png')
            assert not errors,errors
            print(width,theme,len(PATHS),'pages passed',flush=True)
            ctx.close()
    b.close()
