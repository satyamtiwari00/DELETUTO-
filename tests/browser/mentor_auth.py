"""Verify privacy notice and authenticated transport with a synthetic session; no real user data."""
import base64, json, os, time
from playwright.sync_api import sync_playwright, expect
BASE = os.getenv("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
API = "https://doloop-landing-test.supabase.co"
USER = "00000000-0000-4000-8000-000000000001"
def part(x): return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip("=")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390,1440):
        ctx=b.new_context(viewport={"width":width,"height":900})
        ctx.route(API+"/**", lambda r:r.fulfill(status=200,json={}))
        page=ctx.new_page()
        posts=[]
        def mentor(r):
            posts.append(r.request.headers.get("authorization"))
            if posts[-1]: r.fulfill(status=200,json={"reply":"Use a flexible grid."})
            else:r.fulfill(status=401,json={"error":"login_required"})
        page.route("**/api/mentor",mentor)
        page.goto(BASE+"/mentor")
        page.get_by_role("textbox",name="Message to the mentor").fill("How do I fix this grid?")
        expect(page.get_by_role("button",name="Send",exact=True)).to_be_enabled()
        expect(page.locator(".mentor-form input[type=checkbox]")).to_have_count(0)
        notice = page.locator(".mentor-form a[href='/privacy']")
        expect(notice).to_be_visible()
        assert notice.bounding_box()["y"] < page.locator(".mentor-composer").bounding_box()["y"]
        assert posts == []
        page.get_by_role("button",name="Send",exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Sign in with Google")
        expect(page.get_by_role("link",name="Sign in",exact=True).last).to_be_visible()
        assert posts==[None],posts
        expiry=int(time.time())+3600
        token=part({"alg":"HS256"})+"."+part({"sub":USER,"exp":expiry})+".mock"
        session={"access_token":token,"refresh_token":"mock","token_type":"bearer","expires_at":expiry,"user":{"id":USER,"email":"learner@example.test"}}
        page.evaluate("(s) => localStorage.setItem('sb-doloop-landing-test-auth-token',JSON.stringify(s))",session)
        page.reload()
        page.get_by_role("textbox",name="Message to the mentor").fill("How do I make a flexible grid?")
        page.get_by_role("button",name="Send",exact=True).click()
        expect(page.get_by_text("Use a flexible grid.",exact=True)).to_be_visible()
        assert posts[-1]=="Bearer "+token
        ctx.close()
    b.close()
    print("Mentor privacy notice, sign-in recovery and token transport verified at 390 and 1440 (mock session).")
