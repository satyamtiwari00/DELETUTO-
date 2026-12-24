"""Contact actions on public, account and workspace surfaces; no email sent."""
import os
from playwright.sync_api import expect, sync_playwright
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173')
opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.getenv('CHROMIUM_PATH')
EMAIL='satyamtiwari100221@gmail.com'
with sync_playwright() as p:
    browser=p.chromium.launch(**opts)
    for width in (320,390,1440):
        page=browser.new_page(viewport={'width':width,'height':850})
        page.goto(BASE+'/')
        footer=page.get_by_role('contentinfo',name='DELETUTO footer')
        expect(footer.get_by_role('link',name=EMAIL)).to_have_attribute('href','mailto:'+EMAIL)
        for label,subject in [('Help and support','help request'),('Send feedback','feedback'),('Report a bug','bug report'),('Partnership inquiries','partnership inquiry')]:
            expect(footer.get_by_role('link',name=label)).to_have_attribute('href','mailto:'+EMAIL+'?subject=DELETUTO%20'+subject.replace(' ','%20'))
        expect(footer.get_by_role('link',name='Font licenses')).to_have_attribute('href','/font-licenses.html')
        expect(footer.get_by_role('link',name='Data and privacy controls')).to_have_attribute('href','/settings#your-data')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        if os.getenv('DOLOOP_INSTAGRAM_URL'):
            social=footer.get_by_role('link',name='Instagram')
            expect(social).to_have_attribute('href',os.getenv('DOLOOP_INSTAGRAM_URL'))
            expect(social.locator('svg')).to_be_visible()
        for theme in ['dark','light']:
            page.evaluate('(theme) => document.documentElement.dataset.theme=theme',theme)
            footer.scroll_into_view_if_needed()
            expect(footer).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,theme)
        page.goto(BASE+'/account')
        expect(page.get_by_role('link',name='Need help signing in?')).to_have_attribute('href','mailto:'+EMAIL+'?subject=DELETUTO%20sign-in%20help')
        page.goto(BASE+'/app')
        expect(page.get_by_role('contentinfo',name='Workspace support').get_by_role('link',name='Contact support')).to_have_attribute('href','mailto:'+EMAIL+'?subject=DELETUTO%20help%20request')
        if os.getenv('DOLOOP_INSTAGRAM_URL'):
            expect(page.get_by_role('contentinfo',name='Workspace support').get_by_role('link',name='Instagram').locator('svg')).to_be_visible()
        if width<1024:
            page.get_by_role('button',name='Open menu').click()
        page.get_by_role('button',name='Help and feedback').click()
        dialog=page.get_by_role('dialog',name='Help and feedback')
        expect(dialog.get_by_role('link',name=EMAIL)).to_have_attribute('href','mailto:'+EMAIL)
        expect(dialog.get_by_role('link',name='Send feedback')).to_have_attribute('href','mailto:'+EMAIL+'?subject=DELETUTO%20feedback')
        expect(dialog.get_by_role('link',name='Report a bug')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
    print('Public footer, contact/feedback/bug links, sign-in help and workspace support passed at 320, 390 and 1440px.')
