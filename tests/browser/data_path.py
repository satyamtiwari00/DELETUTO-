"""Verify the real data practice path, calculator feedback and draft evidence."""
import os
import re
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
        page.on("request", lambda req: requests.append(req.method))
        page.goto(BASE + "/explore")
        page.get_by_role("link", name="Data practice path").click()
        expect(page.get_by_role("heading", name="Data practice path")).to_be_visible()
        expect(page.get_by_text("Recommended: Guided practice", exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        independent = page.get_by_role("article").filter(has_text="Choose your own approach")
        independent.get_by_role("link", name="Read project brief").click()
        page.get_by_role("button", name="Start challenge").click()
        page.get_by_role("tab", name="Hints 0/1").click()
        page.get_by_role("button", name="Reveal hint 1 of 1").click()
        expect(page.get_by_role("tab", name="Hints 1/1")).to_be_visible()
        expect(page.get_by_text("All written hints revealed.")).to_be_visible()
        page.get_by_role("tab", name="Dataset check").click()
        for label, value in (("River Bench", "60"), ("Hill Bench", "75"), ("Park Bench", "70")):
            page.get_by_label(label + " rate (%)").fill(value)
        page.get_by_label("Highest first-visit repair rate").select_option("hill")
        page.get_by_role("button", name="Check answers").click()
        expect(page.get_by_text("4/4 checks passed.")).to_be_visible()

        page.goto(BASE + "/data-path")
        transfer = page.get_by_role("article").filter(has_text="Adapt to a new rule")
        transfer.get_by_role("link", name="Read project brief").click()
        page.get_by_role("button", name="Start challenge").click()
        expect(page.get_by_role("tab", name="Hints", exact=False)).to_have_count(0)
        page.get_by_role("button", name="Submit project").click()
        page.get_by_label("Evidence description").fill("My chart goes beside this note.")
        page.get_by_role("link", name="Back to workspace").click()
        page.get_by_role("button", name="Open dataset check").click()
        for name, val in (("Oak Clinic", "70"), ("Maple Clinic", "55"), ("Pine Clinic", "44"), ("Combined", "56.3")):
            page.get_by_label(name + " rate (%)").fill(val)
        page.get_by_label("Clinic that should receive the extra slot").select_option("oak")
        page.get_by_role("button", name="Check answers").click()
        expect(page.get_by_text("3/5 checks passed.")).to_be_visible()
        expect(page.get_by_role("button", name="Add passed check to draft")).to_have_count(0)
        page.get_by_label("Combined rate (%)").fill("50")
        page.get_by_label("Clinic that should receive the extra slot").select_option("maple")
        page.get_by_role("button", name="Check answers").click()
        expect(page.get_by_text("5/5 checks passed.")).to_be_visible()
        page.get_by_role("button", name="Add passed check to draft").click()
        page.get_by_role("link", name="Open submission draft").click()
        expect(page.get_by_label("Evidence description")).to_have_value(
            "My chart goes beside this note.\n\nDOLOOP · Data practice check (Transfer)\n"
            "5/5 dataset checks passed in this browser. Checks cover the entered numbers and selection, not the submitted project or written reasoning."
        )
        page.reload()
        expect(page.get_by_label("Evidence description")).to_have_value(
            "My chart goes beside this note.\n\nDOLOOP · Data practice check (Transfer)\n"
            "5/5 dataset checks passed in this browser. Checks cover the entered numbers and selection, not the submitted project or written reasoning."
        )
        page.get_by_role("textbox", name="Written explanation").fill(
            "For the allocation, I compared the unserved share of each clinic. Oak has the highest rate, but "
            "it is not eligible under the minimum sample rule. Maple narrowly clears the minimum and has a "
            "higher unserved share than Pine, so I would grant Maple the slot. I computed the combined rate "
            "with the sum of all requests as the denominator rather than averaging the three percentages. "
            "Without the minimum sample rule I would have selected Oak, which may still need a smaller intervention."
        )
        page.get_by_role("checkbox", name=re.compile("Allocation brief")).check()
        page.get_by_role("checkbox", name=re.compile("Combined rate and caveat")).check()
        page.get_by_role("radio", name="I did not use AI for this project").check()
        for field in page.locator("fieldset").all():
            rating = field.get_by_text("4 Strong", exact=True)
            if rating.count():
                rating.click()
        page.get_by_role("checkbox", name=re.compile("I understand")).check()
        page.get_by_role("button", name="Submit version 1").click()
        expect(page.get_by_text("Meets the rubric", exact=True)).to_be_visible()
        page.get_by_role("button", name="Mark complete").click()
        page.get_by_role("dialog").get_by_role("button", name="Mark complete").click()
        expect(page).to_have_url(re.compile("/portfolio/allocate-clinic-slot$"))
        expect(page.get_by_text("5/5 dataset checks passed", exact=False)).to_be_visible()
        assert "POST" not in requests
        page.close()
    print("Data path, independent guidance, transfer constraints and saved evidence passed at 360px and 1440px.")
