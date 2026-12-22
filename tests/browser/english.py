"""Verify the English-only UI and legacy language migration in a real browser."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
with sync_playwright() as p:
    opts = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        opts["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**opts)
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.add_init_script("""if (!sessionStorage.getItem('english:seeded')) {
      localStorage.setItem('doloop:v1', JSON.stringify({
        v: 1, settings: {language:'hinglish', displayName:'Old profile', demoMode:false},
        progress: {}, chats:{general:[{id:'old', role:'user', content:'मेरे पुराने नोट', at:'2026-01-01T00:00:00Z'}]}
      }));
      sessionStorage.setItem('english:seeded','true');
    }""")
    page.goto(base + "/settings#profile")
    expect(page.get_by_role("textbox", name="Display name")).to_have_value("Old profile")
    expect(page.get_by_label("Mentor language")).to_have_count(0)
    assert page.locator("html").get_attribute("lang") == "en"
    captured = []
    def mentor(route):
        request = route.request
        if request.method != "POST":
            return route.fulfill(status=200, json={"configured": True})
        captured.append(request.post_data_json)
        return route.fulfill(status=200, json={"reply":"Start with one small step.","model":"test"})
    page.route("**/api/mentor", mentor)
    page.goto(base + "/mentor")
    expect(page.get_by_role("combobox", name="Language")).to_have_count(0)
    page.get_by_placeholder("Type your question.", exact=False).fill("Explain variables.")
    page.get_by_role("button", name="Send", exact=True).click()
    expect(page.get_by_text("Start with one small step.", exact=True)).to_be_visible()
    assert captured[-1]["language"] == "en"
    page.wait_for_function("JSON.parse(localStorage.getItem('doloop:v1')).settings.language === 'en'")
    app_data = page.evaluate("JSON.parse(localStorage.getItem('doloop:v1'))")
    assert app_data["settings"]["language"] == "en"
    assert app_data["chats"]["general"][0]["content"] == "मेरे पुराने नोट"
    browser.close()
    print("English-only UI, mentor payload, and legacy data retention passed.")
