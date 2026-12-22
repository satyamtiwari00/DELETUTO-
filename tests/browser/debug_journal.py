"""Exercise private version-labelled journaling on phone and desktop widths."""
import os
from saved_fixture import seed_saved
import re
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

fields = ["What went wrong?", "What did you try?", "What happened?", "What will you do next?"]
first = ["The checklist wraps.", "Widened the row.", "The button is visible.", "Check narrow phones."]
second = ["Text overflowed.", "Enabled wrapping.", "<img src=bad> stays plain text.", "Repeat at 320px."]

with sync_playwright() as p:
    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        writes = []
        page.on("request", lambda r: writes.append(r.url) if r.method in ("POST", "PUT", "PATCH") else None)

        def start(id):
            if id == "educational-reel-mission":
                seed_saved(page, BASE, [id])
                page.goto(BASE + "/workspace/" + id)
            else:
                page.goto(BASE + "/challenges/" + id)
                page.get_by_role("button", name="Start challenge").click()
            expect(page.get_by_role("heading", name="Debug journal")).to_be_visible()

        def add(values):
            for field, value in zip(fields, values):
                page.get_by_label(field, exact=True).fill(value)
            page.get_by_role("button", name="Add journal entry").click()

        start("study-checklist-web")
        expect(page.get_by_role("button", name="Add journal entry")).to_be_disabled()
        page.get_by_label("Working notes").fill("Existing note stays separate.")
        add(first)
        add(second)
        entries = page.get_by_role("list", name="Saved journal entries")
        expect(entries.get_by_role("listitem")).to_have_count(2)
        expect(entries.locator("img")).to_have_count(0)
        expect(entries.get_by_text(second[2], exact=True)).to_be_visible()
        page.wait_for_function("JSON.parse(localStorage.getItem('doloop:v1'))?.progress['study-checklist-web']?.debugJournal?.length === 2")
        page.reload()
        expect(entries.get_by_role("listitem")).to_have_count(2)
        expect(page.get_by_label("Working notes")).to_have_value("Existing note stays separate.")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

        item = entries.get_by_role("listitem").filter(has_text=second[0])
        item.get_by_role("button", name="Remove entry").click()
        item.get_by_role("button", name="Cancel", exact=True).click()
        expect(entries.get_by_role("listitem")).to_have_count(2)
        item.get_by_role("button", name="Remove entry").click()
        item.get_by_role("button", name="Confirm removal").click()
        expect(entries.get_by_role("listitem")).to_have_count(1)
        expect(entries.get_by_text(first[0], exact=True)).to_be_visible()

        start("educational-reel-mission")
        expect(entries).to_have_count(0)
        page.goto(BASE + "/workspace/study-checklist-web")
        page.get_by_role("button", name="Submit project").click()
        page.get_by_role("textbox", name="Written explanation").fill(
            "I built a checklist that accepts tasks, toggles completed tasks and retains them when the page reloads. I tested blank input, reloading and mobile layout. I checked whether the position of the button makes sense on a narrow screen. My next improvement would keep completed tasks separate."
        )
        page.get_by_role("textbox", name="Evidence description").fill("Added a task, toggled it and reloaded the same page.")
        page.get_by_role("radio", name="I did not use AI for this project").check()
        for r in page.get_by_text("4 Strong", exact=True).all():
            r.click()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 1").click()
        expect(page.get_by_role("button", name="Revise project")).to_be_visible()
        page.wait_for_function("JSON.parse(localStorage.getItem('doloop:v1'))?.progress['study-checklist-web']?.status === 'submitted'")
        page.goto(BASE + "/workspace/study-checklist-web")
        expect(page.get_by_text("Journal entries are read-only for this version.")).to_be_visible()
        expect(entries.get_by_text(first[0], exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="Add journal entry")).to_have_count(0)
        expect(entries.get_by_role("button", name="Remove entry")).to_have_count(0)
        page.get_by_role("link", name="View evaluation").click()
        page.get_by_role("button", name="Revise project").click()
        add(second)
        expect(entries.get_by_role("listitem").filter(has_text=second[0])).to_contain_text("Version 2")
        expect(entries.get_by_role("listitem").filter(has_text=first[0])).to_contain_text("Version 1")
        assert not writes, writes
        page.close()
    print("Debug journal: local persistence, separate notes and projects, removal confirmation and read-only history at 360px/1440px.")
