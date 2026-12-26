"""Check the real painted homepage before the client JS is allowed to execute."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173").rstrip("/")
OUT = Path(os.getenv("STARTUP_SCREEN_DIR", "/tmp/deletuto-first-paint"))
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    opts = {"args": ["--no-sandbox"]}
    if os.getenv("CHROMIUM_PATH"): opts["executable_path"] = os.environ["CHROMIUM_PATH"]
    if BASE.startswith("https://") and os.getenv("HTTPS_PROXY"): opts["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
    browser = p.chromium.launch(**opts)
    for width in (390, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": width, "height": 900}, ignore_https_errors=BASE.startswith("https://"), reduced_motion="reduce")
            page = ctx.new_page()
            page.add_init_script("localStorage.setItem('doloop:appearance:v1'," + repr(theme) + ")")
            pending = []
            holding = True
            def intercept(route):
                if holding: pending.append(route)
                else: route.continue_()
            page.route("**/assets/*.js", intercept)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE + "/", wait_until="commit")
            static = page.locator("#root > .startup-home")
            heading = page.get_by_role("heading", level=1)
            expect(heading).to_contain_text("Beyond tutorials.")
            expect(page.locator("html")).to_have_attribute("data-theme", theme)
            expect(static.locator(".land-hero")).to_be_visible()
            page.evaluate("document.fonts.ready")
            expect(page.locator(".land-root")).to_have_css("background-color", "rgb(255, 255, 255)" if theme == "light" else "rgb(10, 10, 11)")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            assert pending, "The script request should still be held, before React starts."
            before = heading.bounding_box()
            page.screenshot(path=str(OUT / f"{width}-{theme}-before.png"))
            holding = False
            for route in pending: route.continue_()
            expect(static).to_have_count(0)
            expect(page.get_by_role("heading", level=1)).to_contain_text("Beyond tutorials.")
            expect(page.locator("html")).to_have_attribute("data-theme", theme)
            page.evaluate("document.fonts.ready")
            after = heading.bounding_box()
            assert all(abs(before[key] - after[key]) <= 3 for key in ("x", "y", "width", "height")), (before, after)
            page.screenshot(path=str(OUT / f"{width}-{theme}-after.png"))
            page.get_by_role("button", name="Revision", exact=True).click()
            expect(page.locator(".draft-note")).to_contain_text("What changed")
            assert not errors, errors
            print("First paint matches interactive landing", width, theme, flush=True)
            ctx.close()

    # Keep the practice catalog and saved work off the initial landing path.
    ctx = browser.new_context(ignore_https_errors=BASE.startswith("https://"))
    page = ctx.new_page()
    page.add_init_script("""
        const read = Storage.prototype.getItem;
        window.workspaceReads = 0;
        Storage.prototype.getItem = function (key) {
            if (key === 'doloop:v1') window.workspaceReads++;
            return read.call(this, key);
        };
    """)
    page.goto(BASE + "/")
    expect(page.locator(".startup-home")).to_have_count(0)
    assert page.evaluate("window.workspaceReads") == 0
    initial_js = page.evaluate("""performance.getEntriesByType('resource')
        .filter(entry => new URL(entry.name).pathname.endsWith('.js'))
        .reduce((bytes, entry) => bytes + entry.decodedBodySize, 0)""")
    assert 0 < initial_js < 300_000, initial_js
    start = page.get_by_role("link", name="Start practicing", exact=True)
    start.click()
    navigation = page.get_by_role("navigation", name="Main", exact=True)
    expect(navigation).to_be_visible()
    reads = page.evaluate("window.workspaceReads")
    assert reads > 0
    page.go_back()
    expect(start).to_be_visible()
    page.go_forward()
    expect(navigation).to_be_visible()
    assert page.evaluate("window.workspaceReads") == reads
    ctx.close()

    # HTML-only access still has real, visible public descriptions and links.
    ctx = browser.new_context(java_script_enabled=False, viewport={"width":390,"height":900},ignore_https_errors=BASE.startswith("https://"))
    page = ctx.new_page()
    for path in ("/", "/web-pilot", "/free-path/communication", "/free-path/design"):
        page.goto(BASE + path, wait_until="domcontentloaded")
        expect(page.get_by_role("heading", level=1)).to_be_visible()
        assert page.locator("link[rel=canonical]").get_attribute("href") == "https://deletuto.pages.dev" + path
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    ctx.close()

    # Non-home SPA fallback should never flash the pre-rendered home page.
    ctx = browser.new_context(viewport={"width":390,"height":900},ignore_https_errors=BASE.startswith("https://"))
    page = ctx.new_page()
    pending = []
    holding = True
    page.route("**/assets/*.js", intercept)
    page.goto(BASE + "/app", wait_until="commit")
    expect(page.locator("html")).to_have_attribute("data-startup-route", "other")
    expect(page.locator(".startup-home")).to_be_hidden()
    holding = False
    for route in pending: route.continue_()
    expect(page.get_by_role("heading",level=1)).to_contain_text("Ready to build something today?")
    ctx.close()
    browser.close()
    print("Public HTML-only SEO and private-route first paint passed.")
