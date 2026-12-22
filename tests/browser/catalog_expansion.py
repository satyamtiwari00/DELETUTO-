"""Test expanded catalogue through the production preview. Requires Playwright/Chromium."""
import os
import re

from playwright.sync_api import expect, sync_playwright

base = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
new_challenges = [
  [
    "library-turnout-chart",
    "Chart which library session people return to",
    "data",
    "data-visualisation",
    "Beginner"
  ],
  [
    "accessible-event-notice",
    "Redesign a colour-only event notice",
    "creative",
    "design-accessibility",
    "Beginner"
  ],
  [
    "club-room-decision-memo",
    "Write a one-page room booking recommendation",
    "communication",
    "decision-memos",
    "Beginner"
  ],
  [
    "checklist-qa-pass",
    "Test a study checklist and write a QA handoff",
    "software",
    "product-qa",
    "Intermediate"
  ],
  [
    "school-pop-up-break-even",
    "Find the break-even point for a school pop-up",
    "business",
    "unit-economics",
    "Beginner"
  ],
  [
    "paper-drop-uncertainty",
    "Measure how much a paper-drop result varies",
    "science",
    "measurement-uncertainty",
    "Intermediate"
  ],
  [
    "library-spreadsheet-planning",
    "Make a library staffing decision in a spreadsheet",
    "data",
    "spreadsheet-analysis",
    "Intermediate"
  ],
  [
    "six-frame-club-story",
    "Storyboard a six-frame club story",
    "creative",
    "storytelling",
    "Beginner"
  ]
]

with sync_playwright() as runner:
    options = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        options["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = runner.chromium.launch(**options)
    phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    desktop = browser.new_page(viewport={"width": 1440, "height": 900})

    phone.goto(base + "/explore/creative")
    phone.get_by_role("radio", name=re.compile("Accessible design")).click()
    title = "Redesign a colour-only event notice"
    phone.get_by_role("heading", name=title, exact=True).click()
    expect(phone.get_by_role("heading", name="Rubric", exact=True)).to_be_visible()
    phone.get_by_role("button", name="Start challenge").click()
    expect(phone).to_have_url(re.compile("/workspace/accessible-event-notice$"))
    phone.get_by_role("tab", name="Steps 0/3", exact=True).click()
    phone.get_by_role("checkbox", name=re.compile("Make a rough baseline")).check()
    phone.get_by_role("textbox", name="Working notes").fill("The colour-only draft did not show which time was available.")
    phone.reload()
    expect(phone.get_by_role("tab", name="Steps 1/3", exact=True)).to_be_visible()
    phone.get_by_role("tab", name="Steps 1/3", exact=True).click()
    expect(phone.get_by_role("checkbox", name=re.compile("Make a rough baseline"))).to_be_checked()
    expect(phone.get_by_role("textbox", name="Working notes")).to_have_value("The colour-only draft did not show which time was available.")
    assert phone.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    for slug, title, domain, subskill, level in new_challenges:
        active = slug in {"accessible-event-notice","club-room-decision-memo","checklist-qa-pass"}
        desktop.goto(f"{base}/explore/{domain}?sub={subskill}&level={level}")
        if active:
            desktop.get_by_role("heading", name=title, exact=True).click()
        else:
            expect(desktop.get_by_role("heading", name=title, exact=True)).to_have_count(0)
            desktop.goto(f"{base}/challenges/{slug}")
        expect(desktop).to_have_url(re.compile(f"/challenges/{slug}$"))
        expect(desktop.get_by_role("heading", name="Rubric", exact=True)).to_be_visible()
        if active:
            expect(desktop.get_by_role("button", name="Start challenge")).to_be_visible()
        else:
            expect(desktop.get_by_text("Coming Soon", exact=True)).to_be_visible()
            expect(desktop.get_by_role("button", name="Start challenge")).to_have_count(0)
    print("Expanded catalogue checks passed at 390px and 1440px (all eight new challenge routes).")
