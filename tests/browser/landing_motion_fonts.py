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
        section = page.locator("#how-it-works")
        initial = section.evaluate("""el => {
            const rect = el.getBoundingClientRect();
            const height = document.querySelector('.land-viewport-measure').offsetHeight;
            window.__curveStart = rect.top + scrollY - Math.min(rect.top + scrollY, 0.92*height);
            window.__curveHeight = height;
            let count = 0;
            const original = Element.prototype.getBoundingClientRect;
            Element.prototype.getBoundingClientRect = function() {
               if (this.classList.contains('land-reveal')) count++;
               return original.call(this);
            };
            window.__measureReads = () => count;
            return parseFloat(el.style.getPropertyValue('--land-y'));
        }""")
        def stage(point):
            page.evaluate("""p=>window.scrollTo({top:window.__curveStart + window.__curveHeight*0.29*p, behavior:'instant'})""", point)
            page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            return section.evaluate("el=>[parseFloat(el.style.getPropertyValue('--land-y')),parseFloat(el.style.getPropertyValue('--land-opacity'))]")
        first, middle, last, back = [stage(i) for i in (.1,.45,.82,.45)]
        assert initial >= first[0] > middle[0] > last[0] >= 0, (first,middle,last)
        assert 0.88 <= first[1] < middle[1] < last[1] <= 1, (first,middle,last)
        assert abs(middle[0]-back[0]) <= 1 and abs(middle[1]-back[1]) < .005, (middle,back)
        assert page.evaluate("window.__measureReads()") == 0
        assert section.locator(".land-reveal-content").evaluate("el=>getComputedStyle(el).transform") == "none"
        assert section.locator(".land-loop li").nth(1).evaluate("el=>getComputedStyle(el).translate") != "0px"
        page.emulate_media(reduced_motion="reduce")
        assert section.locator(".land-reveal-content").evaluate("el=>getComputedStyle(el).translate") == "none"
        assert section.locator(".land-reveal-content").evaluate("el=>getComputedStyle(el).opacity") == "1"
        assert section.locator(".land-loop li").nth(1).evaluate("el=>getComputedStyle(el).translate") == "none"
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

