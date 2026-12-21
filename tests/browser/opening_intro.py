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
        expect(page.get_by_role("heading", level=1)).to_contain_text("Now build it yourself.")
        expect(page.locator("#doloop-opening")).to_be_hidden()
        assert page.evaluate("window.introStages") == ["opening", "revealing"]
        assert page.locator(".land-laptop").count() == 0
        assert not page.locator("#root").evaluate("(root) => root.inert")
        page.get_by_role("link", name="Get Started", exact=True).first.click()
        expect(page).to_have_url(BASE + "/account")
        assert page.evaluate("window.introStages") == ["opening", "revealing"]
        page.close()

    blocked = browser.new_page(viewport={"width": 900, "height": 800})
    # Vite dev server entry: even without client JavaScript, first paint has the laptop.
    blocked.route("**/src/main.tsx", lambda route: route.abort())
    blocked.goto(BASE + "/", wait_until="commit")
    expect(blocked.locator("#doloop-opening")).to_be_visible()
    blocked.locator(".opening-lid").evaluate("""lid => {
        const animation = lid.getAnimations().find(item => item.animationName === 'doloop-open-lid');
        if (!animation) throw new Error('Missing laptop opening animation');
        animation.pause();
        animation.currentTime = 50;
    }""")
    closed = blocked.locator(".opening-lid").evaluate("(lid) => lid.getBoundingClientRect().height")
    blocked.locator(".opening-lid").evaluate("(lid) => lid.getAnimations()[0].currentTime = 1120")
    opened = blocked.locator(".opening-lid").evaluate("(lid) => lid.getBoundingClientRect().height")
    assert closed < opened / 3, (closed, opened)
    assert blocked.locator("#root").evaluate("(root) => root.inert")
    blocked.get_by_role("button", name="Skip intro").click()
    expect(blocked.locator("#doloop-opening")).to_be_hidden()
    assert not blocked.locator("#root").evaluate("(root) => root.inert")

    no_motion = browser.new_page(reduced_motion="reduce")
    no_motion.goto(BASE + "/")
    expect(no_motion.get_by_role("heading", level=1)).to_contain_text("Now build it yourself.")
    expect(no_motion.locator("#doloop-opening")).to_be_hidden()
    assert not no_motion.locator("html").evaluate("(html) => 'doloopIntro' in html.dataset")
    no_motion.goto(BASE + "/account")
    expect(no_motion.get_by_role("heading", name="Sign in to DOLOOP")).to_be_visible()
    assert not no_motion.locator("html").evaluate("(html) => 'doloopIntro' in html.dataset")
    print("Opening checked: closed at first paint, opens before homepage, no second laptop, Skip intro and reduced motion.")
