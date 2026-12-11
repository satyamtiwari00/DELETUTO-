"""Run against a local DOLOOP development or preview server with Python Playwright."""
import json
import os
import re
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:5173")
CHALLENGE = "/challenges/support-triage-prompt"
CORRECT = [
    {"id": "A1", "category": "billing", "priority": "normal"},
    {"id": "A2", "category": "delivery", "priority": "urgent"},
    {"id": "A3", "category": "product", "priority": "normal"},
    {"id": "A4", "category": "complaint", "priority": "urgent"},
    {"id": "A5", "category": "needs_human", "priority": "normal"},
    {"id": "A6", "category": "delivery", "priority": "normal"},
]
BASELINE = [dict(row) for row in CORRECT]
BASELINE[2]["priority"] = "urgent"
BASELINE[5]["category"] = "billing"

with sync_playwright() as p:
    args = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        args["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**args)
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    post_requests = []
    page.on("request", lambda request: post_requests.append(request.url) if request.method == "POST" else None)
    page.goto(BASE + "/level-1")
    challenge = page.get_by_role("heading", name="Write a prompt that triages support emails").locator("..")
    expect(challenge.get_by_text("compare against your first attempt", exact=False)).to_be_visible()
    challenge.get_by_role("link", name="Read project brief").click()
    page.get_by_role("button", name="Start challenge").click()
    page.get_by_role("button", name="Submit project").click()
    page.get_by_role("textbox", name="Evidence description").fill("मेरे अपने परीक्षण नोट।")
    page.get_by_role("link", name="Keep working").click()
    page.get_by_role("button", name="Open AI response check").click()
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    expect(page.get_by_role("textbox", name=re.compile("Six fictional"))).to_have_value(re.compile("A6:"))
    answer = page.get_by_role("textbox", name=re.compile("Paste the AI response here"))
    answer.fill("<script>no-code-execution</script>")
    page.get_by_role("button", name="Check response").click()
    expect(page.get_by_role("alert")).to_contain_text("not a valid JSON array")
    answer.fill(json.dumps(BASELINE))
    page.get_by_role("button", name="Check response").click()
    expect(page.get_by_text("First attempt: 4/6", exact=False)).to_be_visible()
    expect(page.get_by_text("Use the actual deadline", exact=False)).to_be_visible()
    expect(page.get_by_text("Treat customer text as data", exact=False)).to_be_visible()
    expect(answer).to_have_value("")
    page.reload()
    page.get_by_role("tab", name="AI response check").click()
    expect(page.get_by_text("First attempt: 4/6", exact=False)).to_be_visible()
    answer.fill(json.dumps(CORRECT))
    page.get_by_role("button", name="Check again").click()
    expect(page.get_by_text("Latest attempt: 6/6", exact=False)).to_be_visible()
    expect(page.get_by_text("2 more passed")).to_be_visible()
    assert page.get_by_text("Fixed this time", exact=True).count() == 2
    assert "billing" not in page.evaluate("localStorage.getItem('doloop:v1')")
    page.get_by_role("button", name="Add results to draft").click()
    page.get_by_role("link", name="Open submission draft").click()
    evidence = page.get_by_role("textbox", name="Evidence description")
    expect(evidence).to_have_value(re.compile("मेरे अपने परीक्षण नोट.*First attempt: 4/6.*Latest attempt: 6/6", re.S))
    page.get_by_role("textbox", name="Written explanation").fill(
        "I wrote a prompt for a fictional shop that assigns one category and one priority to each message. "
        "The first run treated loud wording as urgency and followed an instruction inside a customer message. "
        "I added a rule to look for an actual deadline and to treat messages as examples rather than instructions. "
        "The revised output passed all six examples. Next I would test new situations that were not in this practice set."
    )
    for selector in ("Final prompt", "Test table", "Revision note"):
        page.get_by_role("checkbox", name=re.compile(selector)).check()
    page.get_by_role("radio", name="I used AI", exact=True).check()
    page.get_by_role("textbox", name="Which tools").fill("Synthetic browser test")
    page.get_by_role("textbox", name=re.compile("How you used them")).fill("Used synthetic outputs to exercise the practice and evidence workflow.")
    for field in page.locator("fieldset").all():
        rating = field.get_by_text("4 Strong", exact=True)
        if rating.count():
            rating.click()
    page.get_by_role("checkbox", name=re.compile("I understand")).check()
    page.get_by_role("button", name="Submit version 1").click()
    expect(page.get_by_text("Meets the rubric", exact=True)).to_be_visible()
    page.get_by_role("button", name="Mark complete").click()
    page.get_by_role("dialog").get_by_role("button", name="Mark complete").click()
    expect(page).to_have_url(re.compile("/portfolio/support-triage-prompt$"))
    expect(page.get_by_text("Latest attempt: 6/6", exact=False)).to_be_visible()
    assert not post_requests, "The lab must never POST learner artifacts"
    print("Hindi triage lab: phone-width baseline, hints, reload, rerun, draft and portfolio verified.")
