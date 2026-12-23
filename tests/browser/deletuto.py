"""Brand and navigation smoke checks. No account or student data required."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (320, 390, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.set_default_timeout(5000)
        page.goto(base)
        page.locator(".draft-sheet").wait_for()
        page.evaluate("document.fonts.ready")
        assert "DELETUTO" in page.title()
        assert page.locator("html").get_attribute("data-theme") == "light"
        assert page.evaluate("document.querySelector('.land-bar').scrollWidth <= innerWidth")
        page.get_by_role("button", name="Revision", exact=True).click()
        expect(page.locator("blockquote")).to_contain_text("Friday")
        page.get_by_role("button", name="First draft").click()
        expect(page.locator("blockquote")).to_contain_text("my project")
        page.locator(".land-bar .land-text-link").click()
        page.locator(".auth-home").wait_for()
        page.locator(".auth-home").click()
        page.locator(".land-actions a").first.click()
        expect(page).to_have_url(base + "/app")
        page.goto(base + "/level-1")
        page.locator("h1").first.wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("localStorage.setItem('doloop:appearance:v1','dark')")
        page.goto(base)
        page.locator(".land-bar .logo-dark").wait_for()
        assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
        print(width, "passed")
        page.close()
    browser.close()
