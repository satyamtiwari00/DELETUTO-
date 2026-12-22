"""Run after starting the production preview; requires Python Playwright and Chromium."""
import os
from saved_fixture import seed_saved
import re
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
title = "Make a 30-second educational video"
slug = "educational-reel-mission"

with sync_playwright() as p:
    opts = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        opts["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**opts)
    phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    seed_saved(phone, base, [slug])
    phone.goto(base + "/explore/creative?sub=video-motion")
    phone.get_by_role("heading", name=title, exact=True).click()
    expect(phone.get_by_text("Verify AI claims and sources", exact=True)).to_be_visible()
    expect(phone.get_by_text("Choose an audience and presentation", exact=True)).to_be_visible()
    phone.get_by_role("button", name="Continue in workspace").click()
    expect(phone).to_have_url(re.compile("/workspace/" + slug))
    phone.get_by_role("tab", name="Steps 0/6", exact=True).click()
    phone.get_by_role("checkbox", name=re.compile("Choose an audience and one idea")).check()
    phone.get_by_role("textbox", name="Working notes").fill("एक ही प्रोजेक्ट की जाँच")
    phone.goto(base + "/explore/ai?sub=evaluating-ai")
    phone.get_by_role("heading", name=title, exact=True).click()
    phone.get_by_role("button", name="Continue in workspace").click()
    expect(phone.get_by_role("tab", name="Steps 1/6", exact=True)).to_be_visible()
    expect(phone.get_by_role("textbox", name="Working notes")).to_have_value("एक ही प्रोजेक्ट की जाँच")
    phone.goto(base + "/explore/marketing?sub=content-marketing")
    expect(phone.get_by_role("heading", name=title, exact=True)).to_be_visible()
    assert phone.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    phone.goto(base + "/challenges?domain=marketing")
    expect(phone.get_by_role("heading", name=title, exact=True)).to_be_visible()
    desktop = browser.new_page(viewport={"width": 1440, "height": 900})
    seed_saved(desktop, base, [slug])
    desktop.goto(base + "/challenges?domain=ai")
    expect(desktop.get_by_role("heading", name=title, exact=True)).to_be_visible()
    desktop.get_by_role("heading", name=title, exact=True).click()
    expect(desktop.get_by_role("heading", name="Rubric", exact=True)).to_be_visible()
    print("Cross-skill browser checks passed at 390px and 1440px.")
