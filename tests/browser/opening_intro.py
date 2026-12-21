"""Check that the opening precedes the React page, and never blocks navigation."""
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4192")
expect.set_options(timeout=15000)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.add_init_script("""
            window.introStages = [];
            new MutationObserver(() => {
                const stage = document.documentElement?.dataset.doloopIntro;
                if (stage && window.introStages.at(-1) !== stage) window.introStages.push(stage);
            }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-doloop-intro'] });
        """)
        page.goto(BASE + "/", wait_until="domcontentloaded")
        expect(page.get_by_role("heading", level=1)).to_contain_text("Start building.")
        expect(page.locator("#doloop-opening")).to_be_hidden()
        assert page.evaluate("window.introStages") == ["opening", "revealing"]
        expect(page.locator(".land-preview")).to_be_visible()
        assert not page.locator("#root").evaluate("(root) => root.inert")
        page.locator(".land-actions").get_by_role("link", name="Start practicing", exact=True).click()
        expect(page).to_have_url(BASE + "/account")
        assert page.evaluate("window.introStages") == ["opening", "revealing"]
        page.close()

    blocked = browser.new_page(viewport={"width": 900, "height": 800})
    # Vite dev server entry: even without client JavaScript, first paint has the laptop.
    blocked.route("**/src/main.tsx", lambda route: route.abort())
    # Sample the CSS timeline on the first opening mutation, before a slow
    # test runner can reach the timeout that intentionally unblocks the app.
    blocked.add_init_script("""
        new MutationObserver(() => {
            if (document.documentElement?.dataset.doloopIntro !== 'opening' || window.introGeometry) return;
            const lid = document.querySelector('.opening-lid');
            const animation = lid?.getAnimations().find(item => item.animationName === 'doloop-open-lid');
            if (!animation) return;
            animation.pause();
            animation.currentTime = 50;
            const closed = lid.getBoundingClientRect().height;
            animation.currentTime = animation.effect.getTiming().duration;
            const opened = lid.getBoundingClientRect().height;
            window.introGeometry = { closed, opened, wasInert: document.getElementById('root').inert };
            document.querySelector('.opening-skip').click();
        }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-doloop-intro'] });
    """)
    blocked.goto(BASE + "/", wait_until="commit")
    blocked.wait_for_function("window.introGeometry !== undefined")
    geometry = blocked.evaluate("window.introGeometry")
    assert geometry["closed"] < geometry["opened"] / 3, geometry
    assert geometry["wasInert"]
    expect(blocked.locator("#doloop-opening")).to_be_hidden()
    assert not blocked.locator("#root").evaluate("(root) => root.inert")

    no_motion = browser.new_page(reduced_motion="reduce")
    no_motion.goto(BASE + "/")
    expect(no_motion.get_by_role("heading", level=1)).to_contain_text("Start building.")
    expect(no_motion.locator("#doloop-opening")).to_be_hidden()
    assert not no_motion.locator("html").evaluate("(html) => 'doloopIntro' in html.dataset")
    no_motion.goto(BASE + "/account")
    expect(no_motion.get_by_role("heading", name="Welcome back")).to_be_visible()
    assert not no_motion.locator("html").evaluate("(html) => 'doloopIntro' in html.dataset")
    print("Opening checked: closed at first paint, opens before homepage, no second laptop, Skip intro and reduced motion.")

