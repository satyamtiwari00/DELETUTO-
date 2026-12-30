"""Real phone and desktop browser checks for the web pilot."""
import json
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

HTML = """<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><main><h1>Campus reading club</h1><p>Join a group that reads together.</p>
<a href="#features">See activities</a><section id="features"><ul><li>Book swap</li><li>Weekly discussion</li></ul></section>
<img src="/should-not-fetch-image" onerror="window.shouldNotRun=true"><iframe src="/should-not-fetch-frame"></iframe>
<script>window.shouldNotRun=true</script></main></body></html>"""
CSS = """@import url('/should-not-fetch-style'); .activities { display:grid; gap:1rem; background-image:url('/should-not-fetch-css'); }
@media (max-width:600px) { .activities {display:block;} }"""

with sync_playwright() as p:
    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 960})
        requests = []
        page.on("request", lambda request: requests.append((request.method,request.url)))
        page.goto(BASE + "/")
        page.get_by_role("link", name="Free Web Development Path").click()
        expect(page.get_by_role("heading", name="Free Web Development Path")).to_be_visible()
        expect(page.get_by_role("list").filter(has_text="Build your first landing page").get_by_role("listitem")).to_have_count(6)
        expect(page.get_by_text("0 of 6 attempted", exact=False)).to_be_visible()
        storage_before = page.evaluate("localStorage.getItem('doloop:web-pilot:v1')")
        page.get_by_role("button", name="Check sample code").click()
        expect(page.get_by_text("Sample first check: 71/100", exact=False)).to_be_visible()
        page.get_by_role("button", name="Check revised sample").click()
        expect(page.get_by_role("alert")).to_contain_text("Write one sentence")
        page.get_by_label("Write an introduction for the garden").fill('<img src="/should-not-fetch-demo" onerror="window.shouldNotRun=true">')
        page.get_by_role("button", name="Check revised sample").click()
        expect(page.get_by_text("Sample comparison: 71/100 → 100/100", exact=False)).to_be_visible()
        expect(page.locator("pre code")).to_contain_text("&lt;img")
        assert page.evaluate("localStorage.getItem('doloop:web-pilot:v1')") == storage_before
        expect(page.get_by_text("0 of 6 attempted", exact=False)).to_be_visible()
        page.get_by_role("button", name="Reset sample").click()
        expect(page.get_by_role("button", name="Check sample code")).to_be_visible()
        page.get_by_role("link", name="Start Build a semantic HTML page").click()
        page.get_by_role("textbox", name="HTML code").fill("<main><h1>Club</h1><p>Practice reading.</p></main>")
        page.get_by_role("button", name="Check first attempt").click()
        expect(page.get_by_text("100/100 · Passed local checks")).to_be_visible()
        page.get_by_role("main").get_by_role("link", name="Free Web Development Path").click()
        page.get_by_role("link", name="Start Build your first landing page").click()
        page.get_by_role("textbox", name="HTML code").fill("<main><h1>My club</h1></main>")
        page.get_by_role("button", name="Check first attempt").click()
        expect(page.get_by_text("25/100 · Revise and try again")).to_be_visible()
        for n in range(1, 5):
            page.get_by_role("button", name=f"Reveal hint {n} of 4").click()
        expect(page.get_by_text("Small example:")).to_be_visible()
        page.get_by_role("textbox", name="HTML code").fill(HTML)
        page.get_by_role("button", name="styles.css").click()
        page.get_by_role("textbox", name="CSS code").fill(CSS)
        page.get_by_label("HTTPS project URL (optional)").fill("https://example.invalid/should-not-fetch-url")
        page.get_by_role("button", name="Check revised attempt").click()
        expect(page.get_by_text("100/100 · Passed local checks")).to_be_visible()
        expect(page.get_by_text("First: 25/100 · Latest: 100/100 · 2 attempts saved")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth && !window.shouldNotRun")
        assert not [entry for entry in requests if entry[0] != "GET" or "should-not-fetch" in entry[1]], requests
        page.reload()
        expect(page.get_by_text("First: 25/100 · Latest: 100/100 · 2 attempts saved")).to_be_visible()
        with page.expect_download() as d:
            page.get_by_role("button", name="Download practice proof").click()
        proof = json.loads(d.value.path().read_text())
        assert proof["first"]["result"]["score"] == 25 and proof["latest"]["result"]["score"] == 100
        page.get_by_role("main").get_by_role("link", name="Free Web Development Path").click()
        expect(page.get_by_text("2 of 6 attempted · 2 passed local checks.", exact=False)).to_be_visible()
        page.close()
    print("Web pilot passed at 360px and 1440px: resettable sample with no saved progress, six tasks, scoring, hints, revision, reload, proof, no execution or network from learner input.")
