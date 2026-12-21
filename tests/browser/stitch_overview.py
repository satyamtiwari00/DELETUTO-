"""Check real dashboard/catalog/path/progress/evidence flows for the Stitch redesign."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=25000)
BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4198")
DATE = "2026-12-21T12:00:00.000Z"
ID = "study-checklist-web"
PRIVATE_ID = "event-poster-hierarchy"

def saved(key, visibility):
    submission = {"id":"s1","version":1,"url":"","explanation":"Made a real draft and tested what changed.","evidence":"Recorded a practice result.","aiUse":{"used":False,"tools":"","how":""},"deliverablesDone":[],"selfScores":{},"submittedAt":DATE}
    return {"challengeId":key,"status":"completed","startedAt":DATE,"completedAt":DATE,"updatedAt":DATE,"visibility":visibility,"stepsDone":[],"hintsRevealed":0,"submissions":[submission],"evaluations":{"s1":{"submissionId":"s1","rules":{"kind":"rules","percent":80,"passed":True,"criteria":[],"strengths":[],"gaps":[],"suggestions":[],"createdAt":DATE,"note":"Practice"}}},"events":[{"type":"started","at":DATE},{"type":"submitted","at":DATE,"version":1},{"type":"completed","at":DATE}]}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1440):
        ctx = browser.new_context(viewport={"width":width,"height":900}, accept_downloads=True)
        page = ctx.new_page()
        page.goto(BASE + "/app")
        expect(page.get_by_role("heading", name="Ready to build something today?")).to_be_visible()
        expect(page.get_by_text("No attempts recorded yet", exact=True)).to_be_visible()
        page.get_by_role("link", name="View progress").click()
        expect(page.get_by_role("heading", name="No attempts recorded yet")).to_be_visible()
        page.get_by_role("link", name="Start Level 1").click()
        expect(page.get_by_role("heading", name="Level 1 — Guided Practice")).to_be_visible()
        page.get_by_role("link", name="Read project brief").first.click()
        page.get_by_role("button", name="Start challenge").click()
        page.goto(BASE + "/progress")
        expect(page.get_by_role("heading", name="Attempt and revision history")).to_be_visible()
        expect(page.get_by_text("Started ·", exact=False)).to_be_visible()
        page.goto(BASE + "/explore")
        expect(page.get_by_role("heading", name="Learning Paths", exact=True)).to_be_visible()
        page.get_by_role("link", name="Browse intermediate challenges").click()
        expect(page.get_by_label("Difficulty")).to_have_value("Intermediate")
        page.get_by_label("Search", exact=True).fill("nonexistent challenge")
        expect(page.get_by_role("heading", name="No challenges match these filters")).to_be_visible()
        page.get_by_role("button", name="Clear filters").click()
        expect(page.get_by_role("heading", name="Build a study checklist")).to_be_visible()
        for route in ("/app","/level-1","/explore","/challenges","/progress","/portfolio"):
            page.goto(BASE + route)
            expect(page.locator(".stitch-overview")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (route, width)
        expect(page.get_by_role("heading", name="No evidence saved yet")).to_be_visible()
        fixture = {"v":1,"settings":{"displayName":"","language":"en"},"progress":{ID:saved(ID,"portfolio"),PRIVATE_ID:saved(PRIVATE_ID,"private")},"chats":{}}
        page.evaluate("(v) => localStorage.setItem('doloop:v1', JSON.stringify(v))", fixture)
        page.reload()
        expect(page.get_by_text("Private proof", exact=True)).to_be_visible()
        page.get_by_text("Export Evidence Archive", exact=True).click()
        with page.expect_download() as download:
            page.get_by_role("button", name="Download JSON").click()
        output = json.loads(Path(download.value.path()).read_text())
        assert [item["challengeId"] for item in output["projects"]] == [ID]
        with page.expect_download() as download:
            page.get_by_role("button", name="Download Markdown").click()
        assert "# My DOLOOP evidence" in Path(download.value.path()).read_text()
        ctx.close()
    print("Stitch overview, live progress, catalog filters, learning-path entry, and private-safe evidence export passed at 360px and 1440px.")
