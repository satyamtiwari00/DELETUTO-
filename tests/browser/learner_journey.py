"""End-to-end DOLOOP learning path, without a cloud account or AI provider."""
import os
import base64
import json
import time
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=25000)

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.set_default_timeout(30000)
        expires = int(time.time()) + 3600
        def segment(value):
            return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")
        mock_id = "00000000-0000-4000-8000-000000000001"
        token = segment({"alg": "HS256"}) + "." + segment({"sub": mock_id, "exp": expires}) + ".mock"
        session = {"access_token": token, "refresh_token": "mock", "token_type": "bearer", "expires_at": expires,
                   "user": {"id": mock_id, "email": "learner@example.test"}}
        page.add_init_script("""localStorage.setItem('sb-doloop-landing-test-auth-token', %s)""" % json.dumps(json.dumps(session)))
        page.goto(BASE + "/app")
        page.get_by_role("link", name="Start your learning path").click()
        expect(page.get_by_role("link", name="Visit homepage", exact=True)).to_have_count(0)
        expect(page.get_by_role("button", name="Sign out", exact=True)).to_have_count(0)
        page.get_by_role("button", name="Start level check").click()
        for index, answer in enumerate(["Styling only", "A paragraph", "Underlining", "A media query", "Rename the API route"]):
            page.get_by_label(answer, exact=True).check()
            page.get_by_role("button", name="Finish level check" if index == 4 else "Next question").click()
        expect(page.get_by_text("Level check: 0/5", exact=False)).to_be_visible()
        page.get_by_label("Your goal").select_option(label="Build a portfolio project")
        page.get_by_label("Your interest").select_option(label="Technology")
        page.get_by_role("button", name="Get my project").click()
        expect(page.get_by_role("heading", name="Build a study checklist")).to_be_visible()
        expect(page.get_by_text("Finish and mark this project complete", exact=False)).to_be_visible()
        page.get_by_role("link", name="Start project").click()
        # Walk through the same app-store actions a learner uses.
        expect(page).to_have_url(BASE + "/workspace/study-checklist-web")
        expect(page.get_by_role("button", name="Start challenge", exact=True)).to_have_count(0)
        page.goto(BASE + "/journey")
        expect(page.get_by_role("button", name="Mark step done")).to_be_visible()
        for _ in range(5):
            page.get_by_role("button", name="Mark step done").click()
        page.get_by_role("link", name="Submit proof for review").click()
        page.get_by_label("Project link", exact=True).fill("https://example.test/checked")
        page.get_by_label("Written explanation", exact=True).fill(
            "I built a study checklist with an input and clearly labelled controls. I tested adding a valid task, "
            "rejecting a blank task, and keeping a checked item after refreshing the page. The evidence records "
            "each result and one improvement I would make for long task names.")
        page.get_by_label("Evidence description", exact=True).fill(
            "Tests: valid task added, blank task rejected, checked state preserved after refresh.")
        page.get_by_label("Working checklist", exact=False).check()
        page.get_by_label("Three test outcomes", exact=False).check()
        page.get_by_role("radio", name="I did not use AI for this project").check()
        for criterion in ("behavior", "persistence", "evidence"):
            page.locator("label", has=page.locator(f'input[name="s-{criterion}"]')).last.click()
        page.get_by_role("checkbox", name="I understand this is a practice evaluation", exact=False).check()
        page.get_by_role("button", name="Submit version 1").click()
        page.get_by_role("button", name="Mark complete", exact=True).click()
        page.get_by_role("dialog").get_by_role("button", name="Mark complete", exact=True).click()
        expect(page).to_have_url(BASE + "/portfolio/study-checklist-web")
        page.get_by_role("link", name="Open learning path").click()
        expect(page.get_by_text("Unblocked:", exact=False)).to_be_visible()
        page.get_by_role("button", name="Open next project").click()
        expect(page.get_by_role("heading", name="Build a habit tracker with persistent state")).to_be_visible()
        page.reload()
        expect(page.get_by_role("heading", name="Build a habit tracker with persistent state")).to_be_visible()
        expect(page.get_by_role("link", name="Visit homepage", exact=True)).to_have_count(0)
        expect(page.get_by_role("button", name="Sign out", exact=True)).to_have_count(0)
        page.goto(BASE + "/settings")
        expect(page.get_by_role("button", name="Sign out", exact=True)).to_be_visible()
        page.close()
    print("Learner journey passed on 360px and 1440px: placement, task checks, proof, review, portfolio, unlock and resume.")

