"""Test local editor → real submission → revision → saved before/after proof."""
import os
import re
from playwright.sync_api import expect, sync_playwright
expect.set_options(timeout=20000)

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
ID = "study-checklist-web"
EXPLANATION = ("I made a study checklist with a heading and a list. I used descriptive task labels "
               "and checked the page on two screen sizes. The first attempt was missing a documented check. "
               "I would improve it by showing a count of unfinished tasks after editing.")
REFLECTION = "I changed from a plain title to an explicit heading that tells readers what to do."
SAMPLE = '<main><h1>My first checklist</h1><script>window.previewExecuted = true</script></main>'

with sync_playwright() as playwright:
    opts = {"executable_path": os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}
    browser = playwright.chromium.launch(args=["--no-sandbox"], **opts)
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=width == 390)
        page.goto(f"{BASE}/challenges/{ID}")
        page.get_by_role("button", name="Start challenge").click()
        if width == 390:
            page.get_by_role("button", name="Workspace", exact=True).click()
        page.get_by_role("textbox", name="HTML code").fill(SAMPLE)
        page.get_by_role("button", name="Save draft").click()
        expect(page.get_by_role("status").filter(has_text="Draft saved locally")).to_be_visible()
        page.get_by_role("button", name="Check work").click()
        expect(page.get_by_text("Local HTML checks · 2/3 passed")).to_be_visible()
        page.reload()
        if width == 390:
            page.get_by_role("button", name="Workspace", exact=True).click()
        expect(page.get_by_role("textbox", name="HTML code")).to_have_value(SAMPLE)
        page.get_by_role("tab", name="Local Files").click()
        page.get_by_label("Import an HTML or CSS file").set_input_files({"name": "styles.css", "mimeType": "text/css", "buffer": b"main { padding: 2px; }"})
        expect(page.get_by_text("Imported CSS into this draft. Nothing was uploaded.")).to_be_visible()
        page.get_by_role("tab", name="Live Preview").click()
        preview = page.frame_locator('iframe[title="Local HTML and CSS preview"]')
        expect(preview.get_by_role("heading", name="My first checklist")).to_be_visible()
        expect(preview.locator("script")).to_have_count(0)
        expect(page.locator('iframe[title="Local HTML and CSS preview"]')).to_have_attribute("sandbox", "")
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
        page.get_by_role("button", name="Submit project").click()
        page.get_by_role("textbox", name="Written explanation").fill(EXPLANATION)
        page.get_by_role("textbox", name="Evidence description").fill("Test output records checks on desktop and mobile.")
        page.get_by_role("radio", name="I did not use AI for this project").check()
        for r in page.get_by_text("4 Strong", exact=True).all():
            r.click()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 1").click()
        expect(page.get_by_role("heading", name="Automated Checks")).to_be_visible()
        page.get_by_role("button", name="Check again").click()
        expect(page.get_by_text("Checks rerun on this saved attempt.")).to_be_visible()
        page.get_by_role("button", name="Revise project").click()
        if width == 390:
            page.get_by_role("button", name="Workspace", exact=True).click()
        expect(page.get_by_role("textbox", name="HTML code")).to_have_value(SAMPLE)
        page.get_by_role("textbox", name="HTML code").fill("<main><h1>Get ready to study</h1></main>")
        # Intentionally don't use the explicit Save button: draft saves as you type.
        page.get_by_role("button", name="Submit project").click()
        page.get_by_role("checkbox", name=re.compile("Working checklist")).check()
        page.get_by_role("checkbox", name=re.compile("Three test outcomes")).check()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 2").click()
        expect(page.get_by_text("Meets the rubric", exact=True)).to_be_visible()
        page.get_by_role("textbox", name=re.compile("Short reflection")).fill(REFLECTION)
        page.get_by_text("Preview before & after", exact=True).click()
        expect(page.get_by_text("Revised Solution", exact=True)).to_be_visible()
        page.get_by_role("button", name="Mark complete").click()
        page.get_by_role("dialog").get_by_role("button", name="Mark complete").click()
        expect(page).to_have_url(re.compile(f"/portfolio/{ID}$"))
        page.reload()
        expect(page.get_by_role("heading", name="Before & after")).to_be_visible()
        expect(page.get_by_label("First attempt snapshot")).to_contain_text("My first checklist")
        expect(page.get_by_label("Revised attempt snapshot")).to_contain_text("Get ready to study")
        expect(page.get_by_text(REFLECTION)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
        page.goto(f"{BASE}/challenges/accessible-navigation-drawer")
        expect(page.get_by_role("heading", name="Accessible Navigation Drawer")).to_be_visible()
        page.get_by_role("button", name="Start challenge").click()
        if width == 390:
            page.get_by_role("button", name="Workspace", exact=True).click()
        page.get_by_role("textbox", name="HTML code").fill('<button aria-expanded="false" aria-controls="drawer">Menu</button><dialog id="drawer" aria-label="Site navigation">Links</dialog>')
        page.get_by_role("button", name="Check work").click()
        expect(page.get_by_text("Local HTML checks · 3/3 passed")).to_be_visible()
        expect(page.get_by_text("These are static markup checks.", exact=False)).to_be_visible()
        page.close()
    print("Stitch workspace, script-free preview, rubric recheck, revision snapshots, and completion reflection passed at 390px and 1440px.")
