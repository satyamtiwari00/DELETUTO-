"""Exercise the landing motion and same-origin font notices."""
import os
from playwright.sync_api import expect, sync_playwright

url = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4192")
options = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
if os.environ.get("CHROMIUM_PATH"):
    options["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**options)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 850}, device_scale_factor=2)
        errors, fonts = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: fonts.append(req.url) if req.resource_type == "font" else None)
        page.goto(url, wait_until="networkidle")
        expect(page.get_by_role("heading", level=1)).to_contain_text("Start building.")
        no_intro = page.locator('#doloop-opening, video.opening-film')
        expect(no_intro).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert fonts and all(f.startswith(url + "/") for f in fonts), fonts
        card = page.locator("#how-it-works li").first
        def tilt():
            page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            return card.evaluate("el=>parseFloat(el.style.getPropertyValue('--land-tilt'))")
        start = tilt()
        card.evaluate("el=>el.scrollIntoView({block:'start', behavior:'instant'})")
        assert start > tilt() == 0, start
        page.emulate_media(reduced_motion="reduce")
        assert card.evaluate("el=>getComputedStyle(el).transform") == "none"
        page.get_by_role("link", name="Font licenses", exact=True).click()
        expect(page.get_by_role("heading", name="Font licenses")).to_be_visible()
        for role in ("Inter SIL Open Font License 1.1","JetBrains Mono SIL Open Font License 1.1"):
            link = page.get_by_role("link", name=f"Read the {role}")
            href = link.get_attribute("href")
            response = page.request.get(url + href)
            assert response.ok and "SIL OPEN FONT LICENSE" in response.text().upper(), href
        page.goto(url + "/settings#your-data")
        expect(page.get_by_text("Signing in does not copy your work.", exact=False)).to_be_visible()
        assert not errors, errors
        page.close()
    print("Phone and desktop: reversible curve, zero scroll-time layout measurements, reduced motion, both font licenses and browser-only notice passed.")

