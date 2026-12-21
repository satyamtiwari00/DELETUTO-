"""Keep DOLOOP accent colors neutral throughout both themes."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
options = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
if os.environ.get("CHROMIUM_PATH"):
    options["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**options)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        for route in ('/', '/account', '/app', '/settings', '/challenges',
                      '/workspace/accessible-navigation-drawer', '/mentor', '/progress', '/portfolio'):
            page.goto(base + route)
            if route.startswith('/workspace/'):
                page.get_by_role('button', name='Start challenge', exact=True).click()
                expect(page.get_by_text('Working notes', exact=True)).to_be_visible()
            expect(page.get_by_role('heading').first).to_be_visible()
            for theme, accent, ink in [('dark','245 245 245','10 10 11'),('light','24 24 27','255 255 255')]:
                color = page.evaluate("""(theme) => {
                    document.documentElement.dataset.theme = theme;
                    const root = getComputedStyle(document.documentElement);
                    const account = document.querySelector('.auth-page');
                    return {accent:root.getPropertyValue('--brand-action').trim(),
                            ink:root.getPropertyValue('--brand-ink').trim(),
                            account:account ? getComputedStyle(account).getPropertyValue('--auth-accent').trim() : null};
                }""", theme)
                assert color['accent'] == accent and color['ink'] == ink, (route, theme, color)
                if route == '/account':
                    assert color['account'].replace(',','') == f'rgb({accent})', (theme, color)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (route, width)
        assert not errors, errors
    print('Neutral accents and light/dark contrast tokens verified across 9 routes at 360 and 1440 pixels.')
