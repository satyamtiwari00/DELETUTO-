"""Recover valid chat entries and report a failed browser deletion accurately."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page()
    page.add_init_script("""if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', 'true')
      localStorage.setItem('doloop:v1', JSON.stringify({
        v: 1, progress: {}, settings: {displayName: null},
        chats: {general: [null, {role:'assistant', content: {}},
          {id:'saved', role:'user', content:'मेरा सवाल'}]}
      }))
    }""")
    page.goto(base + "/mentor")
    expect(page.get_by_text("मेरा सवाल", exact=True)).to_be_visible()
    page.goto(base + "/settings#your-data")
    page.evaluate("""() => {
      const original = Storage.prototype.removeItem
      Storage.prototype.removeItem = function (key) {
        if (key === 'doloop:v1') throw new Error('storage unavailable')
        return original.call(this, key)
      }
    }""")
    page.get_by_role("button", name="Delete browser data").click()
    page.get_by_role("dialog").get_by_role("button", name="Delete everything").click()
    expect(page.get_by_text("Some browser data could not be deleted.", exact=False)).to_be_visible()
    expect(page.get_by_text("Browser data deleted", exact=True)).to_have_count(0)
    assert "मेरा सवाल" in page.evaluate("localStorage.getItem('doloop:v1')")
    browser.close()
