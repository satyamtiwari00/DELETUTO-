"""Verify the educational video source check through the real learner flow."""
import os
from saved_fixture import seed_saved
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 940})
        writes = []
        page.on("request", lambda r: writes.append(r.method) if r.method in ("POST", "PUT", "PATCH") else None)
        seed_saved(page, BASE, ["educational-reel-mission"])
        page.goto(BASE + "/workspace/educational-reel-mission")
        page.get_by_role("button", name="Submit project").click()
        page.get_by_role("textbox", name="Evidence description").fill("Existing audience test notes.")
        page.get_by_role("link", name="Back to workspace").click()
        page.get_by_role("button", name="Open source check").click()
        expect(page.get_by_role("heading", name="Check one claim")).to_be_visible()
        expect(page.get_by_role("button", name="Save source check")).to_be_disabled()
        page.get_by_label("Claim from your script").fill("A pencil appears bent in water.")
        page.get_by_label("Source title or link").fill("Optics textbook <reference>")
        page.get_by_label("Page, section or timestamp").fill("Page 42")
        page.get_by_label("What does the source actually say?").fill("The drawing shows the direction changes at the water surface.")
        page.get_by_label("My decision").select_option("revise")
        page.get_by_role("button", name="Save source check").click()
        expect(page.get_by_text("Source check saved in this browser.")).to_be_visible()
        page.wait_for_function("JSON.parse(localStorage.getItem('doloop:v1'))?.progress['educational-reel-mission']?.sourceCheck?.decision === 'revise'")
        assert page.evaluate("JSON.parse(localStorage.getItem('doloop:v1')).progress['educational-reel-mission'].draft.evidence") == "Existing audience test notes."
        page.reload()
        page.get_by_role("button", name="Open source check").click()
        expect(page.get_by_label("Source title or link")).to_have_value("Optics textbook <reference>")
        expect(page.get_by_label("My decision")).to_have_value("revise")
        page.get_by_role("button", name="Add summary to draft").click()
        expect(page.get_by_text("This summary is already in your draft.")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.get_by_role("button", name="Remove check").click()
        page.get_by_role("button", name="Cancel removal").click()
        expect(page.get_by_label("My decision")).to_have_value("revise")
        page.get_by_role("button", name="Remove check").click()
        page.get_by_role("button", name="Confirm removal").click()
        expect(page.get_by_label("Claim from your script")).to_have_value("")
        page.get_by_role("button", name="Submit project").click()
        evidence = page.get_by_role("textbox", name="Evidence description").input_value()
        assert evidence.startswith("Existing audience test notes.\n\nMy source check")
        assert evidence.count("My decision: Revise the claim") == 1
        page.goto(BASE + "/challenges/study-checklist-web")
        page.get_by_role("button", name="Start challenge").click()
        expect(page.get_by_role("tab", name="Source check")).to_have_count(0)
        assert not writes, writes
        page.close()
    print("Source check verified at 360px/1440px: persistence, explicit append, no duplicates, confirmed removal, unrelated workspace and no network writes.")
