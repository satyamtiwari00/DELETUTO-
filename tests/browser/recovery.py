"""Regression checks using a temporary guest browser. Run against npm run preview."""
import json
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
expect.set_options(timeout=20000)


def run(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 844})
    page = context.new_page()
    page.goto(BASE + "/web-pilot/spacing")
    html = page.get_by_role("textbox", name="HTML code")
    css = page.get_by_role("textbox", name="CSS code")
    code = "<main><h1>Reading club</h1><p>We read weekly.</p></main>"
    html.fill(code)
    page.get_by_text("Check first attempt", exact=True).click()
    expect(page.get_by_text("Revise and try again", exact=False)).to_be_visible()
    revise = page.get_by_text("Check revised attempt", exact=True)
    page.get_by_role("button", name="styles.css").click()
    css.fill("main { padding-top:16px; padding-bottom:16px; }")
    revise.click()
    proof = page.get_by_text("Download practice proof", exact=True)
    expect(proof).to_be_enabled()
    expect(page.get_by_text("100/100 · Passed local checks", exact=True)).to_be_visible()
    expect(page.get_by_text("Next step", exact=True)).to_be_visible()
    expect(page.get_by_text("Reveal hint 1 of 4")).to_have_count(0)
    css.fill("main { padding-block:16px; }")
    expect(proof).to_be_disabled()
    expect(page.get_by_text("Attempt checked and saved.", exact=True)).to_have_count(0)
    page.get_by_role("button", name="index.html").click()
    html.fill(code.replace("weekly", "monthly"))
    expect(page.get_by_text("Unsaved changes.", exact=False)).to_be_visible()
    revise.click()
    with page.expect_download() as download:
        proof.click()
    report = json.loads(download.value.path().read_text())
    assert "monthly" in report["latest"]["html"]
    assert "weekly" in report["first"]["html"]
    assert report["latest"]["result"]["score"] == 100
    page.goto(BASE + "/progress")
    expect(page.get_by_text("1 of 6 tasks attempted · 3 saved attempts")).to_be_visible()
    page.goto(BASE + "/missing-screen")
    page.get_by_text("Back to overview").click()
    expect(page).to_have_url(BASE + "/app")
    print(width, "grading, hints, proof, history and navigation passed", flush=True)

    page.goto(BASE + "/level-1")
    page.get_by_role("link", name="Read project brief").first.click()
    page.get_by_role("button", name="Start challenge").click()
    notes = page.get_by_label("Working notes")
    notes.fill("original")
    page.wait_for_timeout(500)
    other = context.new_page()
    other.goto(page.url)
    second = other.get_by_label("Working notes")
    expect(second).to_have_value("original")
    notes.fill("Tab A notes")
    expect(other.get_by_text("Another tab changed your progress.", exact=False)).to_be_visible()
    second.fill("Tab B notes")
    other.wait_for_timeout(500)
    expect(other.get_by_text("Saved in this browser ·", exact=False)).to_have_count(0)
    other.reload()
    expect(second).to_have_value("Tab A notes")
    other.get_by_text("Compare recovered notes 1").click()
    expect(other.get_by_label("Recovered notes 1")).to_have_value("Tab B notes")
    with other.expect_download() as backup:
        other.get_by_text("Download recovery JSON", exact=True).click()
    data = json.loads(backup.value.path().read_text())
    assert data["progress"]["study-checklist-web"]["notes"] == "Tab B notes"
    print(width, "both versions recovered", flush=True)
    context.close()

    # Use a fresh cache so the Overview module has to load from the network.
    context = browser.new_context(viewport={"width": width, "height": 844})
    page = context.new_page()
    page.goto(BASE)
    page.locator(".draft-sheet").wait_for()
    context.set_offline(True)
    page.locator(".land-actions a").first.click()
    expect(page.get_by_text("You are offline")).to_be_visible()
    context.set_offline(False)
    expect(page.get_by_text("Ready to build something today?", exact=True)).to_be_visible()
    context.close()
    print(width, "offline recovery passed", flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for viewport in (390, 1440):
        run(browser, viewport)
    browser.close()
