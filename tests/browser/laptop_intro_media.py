"""Verify the laptop intro, skip, reduced-motion and media-error fallback."""
import os
from playwright.sync_api import expect, sync_playwright

url = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
options = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
if os.environ.get("CHROMIUM_PATH"):
    options["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**options)
    for width, height in ((360, 800), (1440, 900)):
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="domcontentloaded")
        expect(page.get_by_role("button", name="Skip intro")).to_be_visible()
        page.wait_for_function("document.querySelector('.opening-film').currentTime > 0.08")
        assert page.evaluate("document.querySelector('.opening-film').muted")
        assert page.evaluate("Boolean(document.querySelector('#root').inert)")
        if width > 400:
            page.wait_for_function("document.querySelector('.opening-film').currentTime > 2.4")
        else:
            page.get_by_role("button", name="Skip intro").click()
        expect(page.get_by_role("heading", name="Stop watching. Start building.")).to_be_visible()
        expect(page.get_by_role("button", name="Skip intro")).to_be_hidden()
        assert page.evaluate("!document.querySelector('#root').inert")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not errors, errors
        page.close()

    page = browser.new_page(reduced_motion="reduce")
    requested_media = []
    page.on("request", lambda req: requested_media.append(req.url) if "doloop-opening-" in req.url else None)
    page.goto(url)
    expect(page.get_by_role("heading", name="Stop watching. Start building.")).to_be_visible()
    assert not requested_media
    page.close()

    page = browser.new_page()
    page.route("**/doloop-opening-flow.*", lambda route: route.abort())
    page.goto(url, wait_until="domcontentloaded")
    expect(page.locator("#doloop-opening")).to_have_attribute("data-fallback", "")
    expect(page.get_by_role("heading", name="Stop watching. Start building.")).to_be_visible()
    assert page.evaluate("!document.querySelector('#root').inert")
    print("Laptop playback desktop, mobile Skip, reduced motion, and network fallback passed.")
