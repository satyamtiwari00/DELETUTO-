"""Verify the new editor and isolated live preview in the two actual practice flows."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
ARTIFACTS = Path(os.getenv("EDITOR_TEST_ARTIFACTS", "/tmp/editor-artifacts"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)
HTML = '<main><h1>Campus reading club</h1><p>Read, discuss and share.</p><script>parent.__previewLeak=1</script><img src="/should-not-fetch-image"></main>'
CSS = 'main { padding: 24px; background: #dce5ff; }\nh1 { color: #273f7a; }\n@media (max-width: 420px) { main { padding: 12px; } }\n@import url("/should-not-fetch-import");'
with sync_playwright() as p:
    opts = {"args":["--no-sandbox"]}
    if os.getenv("CHROMIUM_PATH"):
        opts["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**opts)
    for width in (390, 768, 1440):
        page = browser.new_page(viewport={"width":width,"height":1000})
        requests = []
        page.on("request", lambda r: requests.append(r.url))
        for path in ("/web-pilot/structure", "/challenges/study-checklist-web"):
            page.goto(BASE+path)
            if path.startswith("/challenges"):
                page.get_by_role("button", name="Start challenge").click()
                if width == 390:
                    expect(page.get_by_role("button", name="Workspace", exact=True)).to_have_attribute("aria-pressed","true")
                page.get_by_role("tab",name="Split View").click()
            html = page.get_by_role("textbox", name="HTML code")
            html.fill(HTML)
            expect(page.locator(".cm-editor:visible .cm-lineNumbers")).to_be_visible()
            page.get_by_role("button",name="styles.css").click()
            page.get_by_role("textbox",name="CSS code").fill(CSS)
            page.get_by_role("button",name="index.html").click()
            expect(html).to_contain_text("Campus reading club")
            iframe = page.frame_locator('iframe[title="Local HTML and CSS preview"]')
            expect(iframe.get_by_role("heading",name="Campus reading club")).to_be_visible()
            expect(iframe.locator("main")).to_have_css("background-color","rgb(220, 229, 255)")
            expect(iframe.locator("script")).to_have_count(0)
            expect(page.locator('iframe[title="Local HTML and CSS preview"]')).to_have_attribute("sandbox","")
            page.get_by_role("button",name="390 pixel phone preview").click()
            expect(iframe.locator("main")).to_have_css("padding","12px")
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
            assert page.evaluate("!window.__previewLeak")
            assert not any("should-not-fetch" in url for url in requests)
            with page.expect_download() as pick:
                page.get_by_role("button",name="Download current source file").click()
            assert pick.value.path().read_text() == HTML
            page.screenshot(path=ARTIFACTS/f'{width}-{path.split("/")[1]}.png')
        page.close()
    browser.close()
print("Both editors passed 390, 768 and 1440px; responsive preview, syntax gutter, source export, code isolation and no outer horizontal overflow.")
