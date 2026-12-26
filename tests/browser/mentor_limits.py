"""A temporary rate limit should leave the first hint available."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 390, "height": 844})
    levels = []

    def mentor(route):
        levels.append(route.request.post_data_json["hintLevel"])
        if len(levels) == 1:
            route.fulfill(status=429, json={"error": "rate_limited"})
        else:
            route.fulfill(json={"reply": "Start with a list."})

    page.route("**/api/mentor", mentor)
    page.goto(base + "/mentor?challenge=study-checklist-web")
    page.get_by_role("checkbox", name="Allow the AI service").check()
    first = page.get_by_role("button", name="Hint 1 of 3")
    first.click()
    expect(page.get_by_role("button", name="Switch to demo mode")).to_be_visible()
    expect(first).to_be_enabled()
    page.get_by_role("button", name="Retry").click()
    expect(page.get_by_role("button", name="Hint 2 of 3")).to_be_enabled()
    assert levels == [1, 1]
    browser.close()
