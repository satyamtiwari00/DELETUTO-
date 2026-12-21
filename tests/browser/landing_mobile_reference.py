"""Smoke-test the mobile landing and verify it never loads the laptop intro."""
import os
from playwright.sync_api import expect, sync_playwright

url = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
options = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
if os.environ.get("CHROMIUM_PATH"):
    options["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**options)
    for w in (320, 390, 1440):
        page = browser.new_page(viewport={"width": w, "height": 850})
        assets, errors = [], []
        page.on("request", lambda r: assets.append(r.url))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="domcontentloaded")
        expect(page.get_by_role("heading", name="Practice real tasks. Keep the proof.")).to_be_visible()
        assert page.evaluate("!document.querySelector('#root').inert")
        assert page.locator('#doloop-opening, video.opening-film').count() == 0
        assert not [u for u in assets if 'doloop-opening-' in u]
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not [u for u in assets if any(x in u for x in ['fonts.googleapis.com','cdn.tailwindcss.com'])]
        if w < 760:
            menu = page.get_by_role("button", name="Open navigation menu")
            menu.click()
            expect(page.get_by_role("navigation", name="Mobile primary")).to_be_visible()
            page.keyboard.press("Escape")
            expect(menu).to_be_focused()
            menu.click()
            page.get_by_role("navigation", name="Mobile primary").get_by_role("link", name="How it works").click()
            expect(page.get_by_role("navigation", name="Mobile primary")).to_be_hidden()
            assert page.url.endswith("#how-it-works")
        page.get_by_role("button", name="04 Check").click()
        expect(page.get_by_role("heading", name="Check the draft and revise it")).to_be_visible()
        page.get_by_role("button", name="05 Proof").click()
        expect(page.get_by_role("heading", name="Keep a record of your improvement")).to_be_visible()
        assert not errors, errors
        page.get_by_role("link", name="Open challenge", exact=True).click()
        expect(page.get_by_role("heading", name="Accessible Navigation Drawer", exact=True)).to_be_visible()
        page.goto(url)
        page.get_by_role("link", name="Start first challenge").first.click()
        expect(page).to_have_url(url + "/account")
        page.close()
    page = browser.new_page(reduced_motion="reduce")
    page.goto(url)
    expect(page.get_by_role("heading", name="Practice real tasks. Keep the proof.")).to_be_visible()
    assert page.locator(".land-reveal-content").first.evaluate("el=>getComputedStyle(el).transform") == "none"
    print("Mobile/desktop landing, menu, five-step selector, correct routes, reduced motion, and no intro passed.")

