"""Browser test with a mocked Supabase API; does not verify provider login or RLS."""
import base64
import json
import os
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4174")
API = "https://doloop-preview.supabase.co"
USER = "00000000-0000-4000-8000-000000000001"
SESSION_KEY = "sb-doloop-preview-auth-token"
GUEST_KEY = "doloop:web-pilot:v1"
rows = {}

def part(value):
    return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")

def route_api(route):
    req = route.request
    if "auth/v1/user" in req.url:
        return route.fulfill(json={"id": USER, "email": "pilot@example.test"})
    if "auth/v1/logout" in req.url:
        return route.fulfill(status=204)
    query = parse_qs(urlsplit(req.url).query)
    user = query.get("user_id", [""])[0].removeprefix("eq.")
    if req.method == "GET":
        return route.fulfill(json=[rows[user]] if user in rows else [])
    if req.method == "POST":
        item = req.post_data_json
        user = item["user_id"]
        if user in rows:
            return route.fulfill(status=409, json={"code": "23505", "message": "Already saved"})
        rows[user] = {k: item[k] for k in ("data", "revision")}
        return route.fulfill(status=201, json=[rows[user]])
    assert req.method == "PATCH", req.method
    old = int(query["revision"][0].removeprefix("eq."))
    if rows[user]["revision"] != old:
        return route.fulfill(json=[])
    rows[user] = req.post_data_json
    return route.fulfill(json=[rows[user]])

def context(browser, width, guest):
    ctx = browser.new_context(viewport={"width": width, "height": 850})
    ctx.route(API + "/**", route_api)
    expiry = int(time.time()) + 3600
    token = part({"alg": "HS256"}) + "." + part({"sub": USER, "exp": expiry}) + ".mock"
    session = {"access_token": token, "refresh_token": "mock", "token_type": "bearer",
               "expires_at": expiry, "user": {"id": USER, "email": "pilot@example.test"}}
    ctx.add_init_script("""(() => { if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(%s, %s);
      if (%s) localStorage.setItem(%s, %s);
      sessionStorage.setItem('seeded', 'yes');
    } })()""" % (json.dumps(SESSION_KEY), json.dumps(json.dumps(session)),
                  json.dumps(bool(guest)), json.dumps(GUEST_KEY), json.dumps(json.dumps(guest))))
    return ctx

code = "<main><h1>Club</h1><p>Practice reading.</p></main>"
attempt = {"html": code, "css": "", "url": "", "at": "2026-12-21T00:00:00Z"}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    phone = context(browser, 360, {"structure": {"first": attempt, "latest": attempt, "count": 1}}).new_page()
    phone.goto(BASE + "/web-pilot")
    expect(phone.get_by_role("button", name="Sign out")).to_be_visible()
    expect(phone.get_by_text("0 of 6 attempted", exact=False)).to_be_visible()
    assert rows == {}, "Guest data must not upload without a click"
    phone.get_by_role("button", name="Copy missing local attempts").click()
    expect(phone.get_by_text("Local attempts copied.", exact=False)).to_be_visible()
    laptop = context(browser, 1440, {}).new_page()
    laptop.goto(BASE + "/web-pilot/structure")
    expect(laptop.get_by_label("HTML code")).to_have_value(code)
    phone.get_by_role("link", name="Resume Build a semantic page").click()
    expect(phone.get_by_label("HTML code")).to_have_value(code)
    phone.get_by_label("HTML code").fill(code.replace("Club", "Phone edit"))
    phone.get_by_role("button", name="Check revised attempt").click()
    expect(phone.get_by_text("Attempt checked and synced.")).to_be_visible()
    laptop.get_by_label("HTML code").fill(code.replace("Club", "Laptop edit"))
    laptop.get_by_role("button", name="Check revised attempt").click()
    expect(laptop.get_by_role("alert")).to_contain_text("changed on another device")
    assert "Phone edit" in rows[USER]["data"]["structure"]["latest"]["html"]
    laptop.get_by_role("button", name="Refresh progress").click()
    expect(laptop.get_by_label("HTML code")).to_have_value(code.replace("Club", "Laptop edit"))
    expect(laptop.get_by_text("Account progress refreshed.", exact=False)).to_be_visible()
    laptop.get_by_role("button", name="Check revised attempt").click()
    expect(laptop.get_by_text("Attempt checked and synced.")).to_be_visible()
    phone.goto(BASE + "/web-pilot")
    phone.get_by_role("button", name="Sign out").click()
    expect(phone.get_by_role("button", name="Continue with Google")).to_be_visible()
    assert json.loads(phone.evaluate("localStorage.getItem('doloop:web-pilot:v1')"))["structure"]["latest"]["html"] == code
    print("Mocked pilot sync passed: phone to laptop, opt-in import, stale-write protection, refresh and local guest preservation.")
