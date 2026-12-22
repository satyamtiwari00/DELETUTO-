"""Test a real export/restore, with local-data and duplicate protections."""
import json
import os
from saved_fixture import seed_saved
import re
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

ID = "study-checklist-web"
SECOND = "educational-reel-mission"
NOTE = "My checklist notes हिन्दी"

def start(page, challenge, note):
    if challenge == SECOND:
        seed_saved(page, BASE, [challenge])
        page.goto(BASE + "/workspace/" + challenge)
    else:
        page.goto(BASE + "/challenges/" + challenge)
        page.get_by_role("button", name="Start challenge").click()
    page.get_by_label("Working notes").fill(note)

def select(page, buf):
    page.get_by_label("Choose a backup file").set_input_files({"name": "backup.json", "mimeType": "application/json", "buffer": buf})

with sync_playwright() as p:
    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        source = browser.new_page(viewport={"width": width, "height": 940})
        start(source, ID, NOTE)
        source.get_by_role("tab", name=re.compile("^Steps")).click()
        source.locator("#ws-panel").get_by_role("checkbox").first.check()
        start(source, SECOND, "Do not overwrite the other browser.")
        source.goto(BASE + "/settings#your-data")
        with source.expect_download() as d:
            source.get_by_role("button", name="Export data (JSON)").click()
        backup = d.value.path().read_bytes()
        assert json.loads(backup)["progress"][ID]["notes"] == NOTE
        source.close()

        target = browser.new_page(viewport={"width": width, "height": 940})
        requests = []
        target.on("request", lambda r: requests.append(r.method) if r.method in ("POST", "PUT", "PATCH") else None)
        start(target, SECOND, "Keep this local note.")
        target.goto(BASE + "/settings#your-data")
        select(target, b"{invalid")
        expect(target.get_by_role("alert")).to_have_text("Choose a valid DOLOOP JSON export.")
        select(target, b"x" * (2 * 1024 * 1024 + 1))
        expect(target.get_by_role("alert")).to_have_text("This file is over the 2 MiB limit.")
        select(target, backup)
        expect(target.get_by_text("Ready to recover: 1. Already in this browser: 1. Unsupported, empty or invalid: 0.")).to_be_visible()
        assert target.evaluate("(id) => !(id in JSON.parse(localStorage.getItem('doloop:v1')).progress)", ID)
        target.get_by_role("button", name="Cancel preview").click()
        expect(target.get_by_role("button", name="Recover workspaces")).to_have_count(0)

        select(target, backup)
        target.get_by_role("button", name="Recover workspaces").click()
        expect(target.get_by_text("Recovered 1 workspace. Existing work was not replaced.")).to_be_visible()
        assert target.evaluate("innerWidth === document.documentElement.scrollWidth")
        target.goto(BASE + "/workspace/" + ID)
        expect(target.get_by_label("Working notes")).to_have_value(NOTE)
        target.get_by_role("tab", name="Steps 1/5").click()
        expect(target.locator("#ws-panel").get_by_role("checkbox").first).to_be_checked()
        target.goto(BASE + "/workspace/" + SECOND)
        expect(target.get_by_label("Working notes")).to_have_value("Keep this local note.")
        assert not requests, requests
        target.close()

        stale = browser.new_page(viewport={"width": width, "height": 940})
        stale.goto(BASE + "/settings#your-data")
        select(stale, backup)
        expect(stale.get_by_text("Ready to recover: 2. Already in this browser: 0. Unsupported, empty or invalid: 0.")).to_be_visible()
        stale.evaluate("""() => {
          const key = 'doloop:v1';
          localStorage.setItem(key, JSON.stringify({v: 1, progress: {}, settings: { displayName: 'Newer tab' }}));
        }""")
        stale.get_by_role("button", name="Recover workspaces").click()
        expect(stale.get_by_role("alert")).to_contain_text("Saved data changed outside this tab.")
        stale.reload()
        stale.goto(BASE + "/settings#profile")
        expect(stale.get_by_label("Display name")).to_have_value("Newer tab")
        stale.close()
    print("Workspace recovery: actual export, preview/cancel, size and syntax rejection, no overwrite, reload, no writes to network, 360px/1440px.")
