"""Exercise real catalog controls and assert key dark-theme contrast pairs."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
ARGS = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    ARGS["executable_path"] = os.environ["CHROMIUM_PATH"]

def luminance(rgb):
    channels = [int(v) / 255 for v in rgb.split()]
    return sum(weight * (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
               for weight, v in zip([0.2126, 0.7152, 0.0722], channels))

with sync_playwright() as p:
    browser = p.chromium.launch(**ARGS)
    for width in (320, 390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce")
        page.goto(BASE + '/app')
        primary = page.get_by_role("link", name="Start Level 1")
        expect(primary).to_have_css("background-color", "rgb(126, 226, 188)")
        tokens = page.evaluate("""() => Object.fromEntries([
           'surface-inset', 'surface-canvas', 'surface-panel', 'surface-hover', 'surface-raised',
           'content-primary', 'content-secondary', 'content-tertiary', 'brand-ink',
           'brand-action', 'brand-hover', 'border-control', 'status-info', 'status-bad',
           'status-warn', 'status-ok'
        ].map(n => [n, getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim()]))""")
        def contrast(a, b):
            lo, hi = sorted([luminance(tokens[a]), luminance(tokens[b])])
            return (hi + .05) / (lo + .05)
        assert contrast("brand-ink", "brand-action") >= 4.5
        for surface in ("surface-inset", "surface-canvas", "surface-panel", "surface-hover", "surface-raised"):
            for label in ("content-primary", "content-secondary", "content-tertiary", "brand-hover",
                          "status-info", "status-bad", "status-warn", "status-ok"):
                assert contrast(label, surface) >= 4.5, (label, surface)
        assert contrast("border-control", "surface-panel") >= 3
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.get_by_role("link", name="Browse challenges").click()
        expect(page.get_by_role("heading", name="Find a challenge")).to_be_visible()
        search = page.get_by_role("textbox", name="Search")
        search.fill("nosuchchallenge123")
        expect(page.get_by_role("heading", name="No challenges match these filters")).to_be_visible()
        page.get_by_role("button", name="Clear filters").click()
        expect(search).to_have_value("")
        difficulty = page.get_by_role("radio", name="Beginner")
        difficulty.click()
        expect(difficulty).to_have_attribute("aria-checked", "true")
        difficulty.press("ArrowRight")
        intermediate = page.get_by_role("radio", name="Intermediate")
        expect(intermediate).to_have_attribute("aria-checked", "true")
        expect(intermediate).to_be_focused()
        intermediate.press("Tab")
        expect(page.locator(":focus-visible")).to_have_count(1)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        if os.environ.get("DOLOOP_SCREENSHOTS"):
            dest = Path(os.environ["DOLOOP_SCREENSHOTS"])
            dest.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(dest / f"catalog-{width}.png"))
        page.close()
    print("Theme, color contrast, keyboard focus, challenge filters and layout verified at 320px, 390px and 1440px.")
