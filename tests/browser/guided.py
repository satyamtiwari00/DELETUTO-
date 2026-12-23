"""Run against npm run dev or npm run preview; requires Python Playwright and Chromium."""
import os
import re
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=25000)
BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
EXPLANATION = (
    "I built a study checklist with a labelled form and one checkbox per item. "
    "It trims whitespace and does not add an empty task. Each item has a text value and a done flag. "
    "I save the array after each change and load it on startup. The keyboard can reach every control. "
    "Next I would add a button to clear finished tasks so the list stays easier to scan."
)
EVIDENCE = "Blank input added nothing. I added Review physics and checked it. After a reload it was still checked."

with sync_playwright() as p:
    args = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        args["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**args)
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.goto(BASE + '/app')
    page.get_by_text("Try an interactive example", exact=True).click()
    page.get_by_role("link", name="Start Level 1").click()
    expect(page.get_by_role("heading", name="Level 1 — Guided Practice", level=1, exact=True)).to_be_visible()
    expect(page.get_by_role("link", name="Read project brief")).to_have_count(3)
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")

    track = page.get_by_role("heading", name="Build a study checklist")
    track.locator("..").locator("..").get_by_role("link", name="Read project brief").click()
    page.get_by_role("button", name="Start challenge").click()
    page.get_by_role("tab", name=re.compile("Steps")).click()
    page.get_by_role("checkbox", name=re.compile("Sketch one screen")).check()
    page.get_by_role("tab", name=re.compile("Hints")).click()
    page.get_by_role("button", name=re.compile("Reveal hint 1")).click()
    expect(page.get_by_text("Start with just the heading", exact=False)).to_be_visible()
    page.get_by_role("textbox", name="Working notes").fill("Test notes from my checklist.")
    page.reload()
    expect(page.get_by_role("textbox", name="Working notes")).to_have_value("Test notes from my checklist.")
    page.get_by_role("tab", name="Steps 1/5", exact=True).click()
    expect(page.get_by_role("checkbox", name=re.compile("Sketch one screen"))).to_be_checked()

    page.goto(BASE + "/level-1")
    page.get_by_role("link", name="Resume project").click()
    page.get_by_role("button", name="Submit project").click()
    page.get_by_role("textbox", name="Written explanation").fill(EXPLANATION)
    page.reload()
    expect(page.get_by_role("textbox", name="Written explanation")).to_have_value(EXPLANATION)
    page.get_by_role("textbox", name="Evidence description").fill(EVIDENCE)
    page.get_by_role("radio", name="I did not use AI for this project").check()
    for field in page.locator("fieldset").all():
        rating = field.get_by_text("4 Strong", exact=True)
        if rating.count():
            rating.click()
    assert page.locator("input[name^=s-]:checked").count() == 3
    ack = page.get_by_role("checkbox", name=re.compile("I understand"))
    ack.check()
    page.get_by_role("button", name="Submit version 1").click()
    expect(page.get_by_text("Needs revision", exact=True)).to_be_visible()
    expect(page.get_by_role("button", name="Mark complete")).to_be_disabled()
    page.get_by_role("button", name=re.compile("Revise")).click()

    page.get_by_role("button", name="Submit project").click()
    expect(page.get_by_role("textbox", name="Evidence description")).to_have_value(EVIDENCE)
    page.get_by_role("checkbox", name=re.compile("Working checklist")).check()
    page.get_by_role("checkbox", name=re.compile("Three test outcomes")).check()
    page.get_by_role("checkbox", name=re.compile("I understand")).check()
    page.get_by_role("button", name="Submit version 2").click()
    expect(page.get_by_text("Meets the rubric", exact=True)).to_be_visible()
    page.get_by_role("button", name="Mark complete").click()
    page.get_by_role("dialog").get_by_role("button", name="Mark complete").click()
    expect(page).to_have_url(re.compile("/portfolio/study-checklist-web$"))
    expect(page.get_by_role("heading", name=re.compile("Build a study checklist"))).to_be_visible()
    page.goto(BASE + "/level-1")
    expect(page.get_by_text("First project complete", exact=True)).to_be_visible()
    page.get_by_role("link", name="Open portfolio proof").click()
    expect(page.get_by_text(EVIDENCE, exact=True)).to_be_visible()

    desktop = browser.new_page(viewport={"width": 1440, "height": 900})
    desktop.goto(BASE + "/level-1")
    expect(desktop.get_by_role("navigation", name="Main").get_by_role("link", name="Learning Paths")).to_be_visible()
    expect(desktop.get_by_role("link", name="Read project brief")).to_have_count(3)
    print("DELETUTO Level 1 browser checks passed (390px and 1440px).")
