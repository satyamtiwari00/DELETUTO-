"""Run against development or preview with Python Playwright and Chromium."""
import base64
import os
import re
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jYioAAAAASUVORK5CYII=")
PDF = b"%PDF-1.7\n%%EOF\n"
DRAFT = "मैंने चेकलिस्ट बनाई और देखा कि दोबारा खोलने पर भी मेरी सूची बची रही।"
EXPLANATION = "I designed and tested a study checklist in my browser. I added an input to create a task and a checkbox to complete it. I tested refreshing the page and rejecting blank text. I would like to add a button to clear finished tasks and a label to explain how many are left."
ATTACH = "Add screenshots or PDFs"

with sync_playwright() as p:
    launch = {"executable_path": os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}
    browser = p.chromium.launch(args=["--no-sandbox"], **launch)
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 844}, is_mobile=width == 390, has_touch=width == 390)
        sent = []
        page.on("request", lambda req: sent.append(req.url) if req.method == "POST" else None)
        page.goto(BASE + "/challenges/study-checklist-web")
        page.get_by_role("button", name="Start challenge").click()
        page.get_by_role("button", name="Submit project").click()
        def attach(name, mime, buf):
            picker = page.get_by_label(ATTACH)
            # Playwright can set files on a disabled picker; a learner cannot.
            expect(picker).to_be_enabled()
            picker.set_input_files({"name": name, "mimeType": mime, "buffer": buf})
        attach("not-a-picture.png", "image/png", b"<svg onload='void(0)'></svg>")
        expect(page.get_by_role("alert")).to_contain_text("Only valid")
        attach("huge.png", "image/png", b"A" * (4 * 1024 * 1024 + 1))
        expect(page.get_by_role("alert")).to_contain_text("4 MB")
        attach("first.png", "image/png", PNG)
        expect(page.get_by_text("first.png", exact=True)).to_be_visible()
        page.reload()
        page.get_by_role("button", name="Preview image").click()
        expect(page.get_by_alt_text("Preview of first.png")).to_be_visible()
        page.get_by_role("textbox", name="Written explanation").fill(EXPLANATION)
        page.get_by_role("textbox", name="Evidence description").fill(DRAFT)
        page.get_by_role("radio", name="I did not use AI for this project").check()
        for r in page.get_by_text("4 Strong", exact=True).all():
            r.click()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 1").click()
        page.get_by_role("button", name="Revise project").click()
        page.get_by_role("button", name="Submit project").click()
        expect(page.get_by_text("first.png", exact=True)).to_be_visible()
        page.get_by_role("button", name="Remove first.png from this draft").click()
        expect(page.get_by_text("first.png", exact=True)).to_have_count(0)
        page.reload()
        expect(page.get_by_text("This version has no files.")).to_be_visible()
        attach("review.pdf", "application/pdf", PDF)
        expect(page.get_by_text("review.pdf", exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="Preview image")).to_have_count(0)
        page.get_by_role("checkbox", name=re.compile("Working checklist")).check()
        page.get_by_role("checkbox", name=re.compile("Three test outcomes")).check()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 2").click()
        expect(page.get_by_text("Meets the rubric", exact=True)).to_be_visible()
        page.get_by_role("button", name="Mark complete").click()
        page.get_by_role("dialog").get_by_role("button", name="Mark complete").click()
        expect(page).to_have_url(re.compile("/portfolio/study-checklist-web$"))
        expect(page.get_by_text("review.pdf", exact=True)).to_be_visible()
        page.get_by_label("Which version's files do you want to view?").select_option("1")
        expect(page.get_by_text("first.png", exact=True)).to_be_visible()
        with page.expect_download() as d:
            page.get_by_role("button", name="Download").click()
        assert d.value.suggested_filename == "first.png"
        assert d.value.path().read_bytes() == PNG
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
        assert not sent, sent
        page.goto(BASE + "/settings#your-data")
        page.get_by_role("button", name="Delete browser data").click()
        page.get_by_role("dialog").get_by_role("button", name="Delete everything").click()
        expect(page.get_by_text("Browser data deleted")).to_be_visible()
        page.reload()
        expect(page.get_by_role("button", name="Delete browser data")).to_be_visible()
        assert page.evaluate("localStorage.getItem('doloop:v1')") is None
        count = page.evaluate("""() => new Promise((resolve, reject) => {
          const r = indexedDB.open('doloop-evidence', 1);
          r.onerror = reject;
          r.onsuccess = () => {
            const db = r.result;
            const c = db.transaction('versions').objectStore('versions').count();
            c.onsuccess = () => { db.close(); resolve(c.result); };
            c.onerror = reject;
          };
        })""")
        assert count == 0
        page.close()
    print("DOLOOP local evidence browser checks passed at 390px and 1440px.")
