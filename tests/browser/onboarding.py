"""Playwright learner check against DOLOOP_TEST_URL."""
import os
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=25000)
BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
with sync_playwright() as p:
    args = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        args["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**args)
    for width in (360, 1366):
        context = browser.new_context(viewport={"width": width, "height": 900})
        page = context.new_page()
        page.goto(BASE + '/app')
        expect(page.get_by_role("heading", name="Ready to build something today?")).to_be_visible()
        page.get_by_text("Try an interactive example", exact=True).click()
        expect(page.get_by_role("heading", name="Watched the tutorial? Now build something yourself.")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
        page.get_by_role("button", name="Add task").click()
        expect(page.get_by_role("alert")).to_contain_text("Blank tasks cannot be added")
        page.get_by_label("Study task").fill("गणित के पाँच सवाल")
        page.get_by_label("Study task").press("Enter")
        box = page.get_by_role("checkbox", name="गणित के पाँच सवाल")
        expect(box).to_be_visible()
        box.check()
        expect(page.get_by_text("Test passed:", exact=False)).to_be_visible()
        assert page.evaluate("!localStorage.getItem('doloop:v1')?.includes('गणित के पाँच सवाल')")
        page.get_by_role("link", name="Start Level 1").click()
        expect(page.get_by_role("heading", name="Level 1 — Guided Practice")).to_be_visible()
        page.get_by_role("heading", name="Build a study checklist").locator("..").locator("..").get_by_role("link", name="Read project brief").click()
        page.get_by_role("button", name="Start challenge").click()
        expect(page.get_by_role("heading", name="Build a study checklist")).to_be_visible()
        page.goto(BASE + '/app')
        expect(page.get_by_role("heading", name="Ready to build something today?")).to_be_visible()
        expect(page.get_by_role("link", name="Open workspace")).to_be_visible()
        expect(page.get_by_role("heading", name="Watched the tutorial? Now build something yourself.")).to_have_count(0)
        context.close()
    print("First-visit demo, Level 1 start, and returning overview verified at 360px and 1366px.")

