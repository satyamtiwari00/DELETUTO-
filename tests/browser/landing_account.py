"""Verify the public landing page and sign-in-first flow with mock auth."""
import base64
import json
import os
import time
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=25000)

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4187")
CONFIGURED = os.environ.get("DOLOOP_TEST_AUTH") == "mock"
API = "https://doloop-landing-test.supabase.co"
USER = "00000000-0000-4000-8000-000000000001"

def part(x):
    return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip("=")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, reduced in [(360, "reduce"), (1440, "no-preference")]:
        ctx = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion=reduced)
        routes = []
        ctx.route(API + "/**", lambda route: (routes.append(route.request.url), route.fulfill(status=200, body="Fake Google endpoint")))
        page = ctx.new_page()
        page.set_default_timeout(30000)
        page.goto(BASE + "/")
        expect(page.get_by_role("heading", level=1)).to_contain_text("Start building.")
        expect(page.locator(".land-account-links").get_by_role("link", name="Start practicing", exact=True)).to_be_visible()
        expect(page.locator('#doloop-opening, video.opening-film')).to_have_count(0)
        assert page.evaluate("!document.querySelector('#root').inert")
        assert page.locator('.land-root').evaluate("(el) => getComputedStyle(el).getPropertyValue('--land-accent').trim()") == 'rgb(139 157 255)'
        expect(page.locator('.land-preview')).to_be_visible()
        assert page.locator('.land-preview button').count() == 0, 'Sample workspace must not look interactive'
        assert page.locator('#skills article').count() == 11
        assert page.locator('#demonstration article').count() == 2
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "horizontal overflow"

        section = page.locator("#how-it-works")
        if reduced == "no-preference":
            def scroll_fraction(fraction):
                page.evaluate("""fraction => {
                    const section = document.querySelector('#how-it-works');
                    const top = window.scrollY + section.getBoundingClientRect().top;
                    const entry = Math.min(top, .92 * innerHeight);
                    window.scrollTo(0, top - entry + .29 * innerHeight * fraction);
                }""", fraction)
            scroll_fraction(.24)
            page.wait_for_function("parseFloat(document.querySelector('#how-it-works')?.style.getPropertyValue('--land-y')) > 15")
            first = section.evaluate("(s) => parseFloat(s.style.getPropertyValue('--land-y'))")
            scroll_fraction(.76)
            page.wait_for_function("parseFloat(document.querySelector('#how-it-works')?.style.getPropertyValue('--land-y')) < 6")
            later = section.evaluate("(s) => parseFloat(s.style.getPropertyValue('--land-y'))")
            assert 0 <= later < first
            assert section.locator(".land-reveal-content").evaluate("(el) => getComputedStyle(el).transform") == "none"
            scroll_fraction(.24)
            page.wait_for_function("parseFloat(document.querySelector('#how-it-works')?.style.getPropertyValue('--land-y')) > 15")
        else:
            section.scroll_into_view_if_needed()
            assert section.locator(".land-reveal-content").evaluate("(el) => getComputedStyle(el).translate") == "none"
        assert not routes, "Homepage should not request account service"
        page.locator(".land-actions").get_by_role("link", name="Explore challenges").click()
        expect(page).to_have_url(BASE + "/challenges")
        page.goto(BASE + "/")
        page.locator(".land-account-links").get_by_role("link", name="Start practicing", exact=True).click()
        expect(page.get_by_role("heading", name="Create your account")).to_be_visible()
        page.get_by_role("link", name="Sign in", exact=True).click()
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
        page.goto(BASE + "/")
        page.locator(".land-actions").get_by_role("link", name="Start practicing", exact=True).click()
        expect(page).to_have_url(BASE + "/account")
        page.goto(BASE + "/journey")
        expect(page).to_have_url(BASE + "/account")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "account horizontal overflow"
        assert page.locator('.auth-content').evaluate("(el) => Math.abs(el.getBoundingClientRect().left + el.offsetWidth / 2 - innerWidth / 2) < 2")
        expect(page.get_by_role("link", name="DOLOOP home", exact=True)).to_be_visible()
        page.goto(BASE + "/account?error=denied&error_description=raw-provider-data")
        expect(page.get_by_role("alert")).to_contain_text("Sign-in did not complete")
        expect(page.get_by_text("raw-provider-data")).to_have_count(0)
        if CONFIGURED:
            assert page.get_by_role("button", name="Continue with Google").bounding_box()["height"] >= 48
            page.get_by_role("button", name="Continue with Google").click()
            page.wait_for_url(API + "/auth/v1/authorize**")
            req = urlsplit(routes[-1])
            query = parse_qs(req.query)
            assert query["provider"] == ["google"]
            assert query["redirect_to"] == [BASE + "/account"]
            assert query.get("code_challenge_method") == ["s256"]
        else:
            expect(page.get_by_text("Account sign-in is not configured", exact=False)).to_be_visible()
            expect(page.get_by_role("button", name="Continue with Google")).to_have_count(0)
            page.get_by_role("link", name="Explore free learning paths without an account").click()
            expect(page.get_by_role("heading", name="Learning Paths", exact=True)).to_be_visible()
        ctx.close()

    if CONFIGURED:
        ctx = browser.new_context()
        ctx.route(API + "/auth/v1/logout**", lambda route: route.fulfill(status=204))
        expiry = int(time.time()) + 3600
        session = {"access_token": part({"alg": "HS256"}) + "." + part({"sub": USER, "exp": expiry}) + ".mock",
                   "refresh_token": "mock", "token_type": "bearer", "expires_at": expiry,
                   "user": {"id": USER, "email": "learner@example.test"}}
        page = ctx.new_page()
        page.add_init_script("""if (!sessionStorage.getItem('seed')) {
          localStorage.setItem('sb-doloop-landing-test-auth-token', %s);
          sessionStorage.setItem('seed', 'yes');
        }""" % json.dumps(json.dumps(session)))
        # The same authenticated return is used by Google after sign-in and signup.
        for route in ("/account", "/account?mode=signup"):
            page.goto(BASE + route)
            expect(page).to_have_url(BASE + "/app")
            expect(page.get_by_role("heading", name="Ready to build something today?")).to_be_visible()
        # Existing sessions should land on Overview when using either public CTA.
        for selector, label in ((".land-account-links", "Sign in"), (".land-actions", "Start practicing"), (".land-account-links", "Start practicing")):
            page.goto(BASE + "/")
            page.locator(selector).get_by_role("link", name=label, exact=True).click()
            expect(page).to_have_url(BASE + "/app")
            expect(page.get_by_role("heading", name="Ready to build something today?")).to_be_visible()
        # The learner chooses the Learning Path only after arriving at Overview.
        page.get_by_role("link", name="Start your learning path").click()
        expect(page).to_have_url(BASE + "/journey")
        expect(page.get_by_role("heading", name="Build your first project")).to_be_visible()
        expect(page.get_by_role("link", name="Visit homepage", exact=True)).to_have_count(0)
        expect(page.get_by_role("button", name="Sign out", exact=True)).to_have_count(0)
        page.goto(BASE + "/settings")
        page.get_by_role("button", name="Sign out", exact=True).click()
        expect(page).to_have_url(BASE + "/account")
    print(f"Landing and account passed at phone and desktop widths (mock auth: {CONFIGURED}).")


