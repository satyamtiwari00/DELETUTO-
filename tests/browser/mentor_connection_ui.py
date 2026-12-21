"""Verify learner UI hides wiring, while mocked replies, errors and labelled demo remain useful."""
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

with sync_playwright() as p:
    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        requests = []

        def mentor(route):
            req = route.request
            requests.append(req.method)
            if req.method == "POST" and requests.count("POST") == 1:
                route.fulfill(status=503, json={
                    "error": "not_configured", "message": "PRIVATE_TEST_KEY missing at /api/test-provider",
                })
            else:
                route.fulfill(status=200, json={"reply": "Try a small working example.", "model": "private-test-model"})

        page.route("**/api/mentor", mentor)
        page.goto(BASE + '/app')
        expect(page.get_by_text("Mentor:", exact=False)).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        if width < 1024:
            page.get_by_role("button", name="Open menu").click()
        page.get_by_role("link", name="AI Mentor", exact=True).click()
        expect(page.get_by_role("heading", name="AI Mentor", exact=True)).to_be_visible()
        page.get_by_role("textbox", name="Message to the mentor").fill("Where do I begin?")
        page.get_by_role("button", name="Send", exact=True).click()
        error = page.get_by_role("alert")
        expect(error).to_contain_text("The mentor is temporarily unavailable.")
        expect(page.get_by_text("PRIVATE_TEST_KEY", exact=False)).to_have_count(0)
        expect(page.get_by_text("/api/test-provider", exact=False)).to_have_count(0)
        page.get_by_role("button", name="Retry").click()
        expect(page.get_by_text("Try a small working example.", exact=True)).to_be_visible()
        expect(page.get_by_text("private-test-model", exact=False)).to_have_count(0)
        assert requests == ["POST", "POST"]
        page.goto(BASE + "/settings")
        expect(page.get_by_role("heading", name="Mentor preferences")).to_be_visible()
        expect(page.get_by_role("heading", name="AI Mentor connection")).to_have_count(0)
        expect(page.get_by_text("NVIDIA_NIM_API_KEY", exact=False)).to_have_count(0)
        expect(page.get_by_role("button", name="Check again")).to_have_count(0)
        page.get_by_role("checkbox", name="Demo mode", exact=False).check()
        page.goto(BASE + "/mentor")
        expect(page.get_by_text("Demo mode. Replies are fixed guidance, not AI.", exact=False)).to_be_visible()
        page.get_by_role("textbox", name="Message to the mentor").fill("Give me a first step.")
        page.get_by_role("button", name="Send", exact=True).click()
        expect(page.get_by_text("Demo reply, not AI", exact=True)).to_be_visible()
        assert requests == ["POST", "POST"]
        page.close()
    print("No connection details or background health request; mentor mocked retry and labelled offline demo passed at 360 and 1440 pixels.")
