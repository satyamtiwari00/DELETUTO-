"""Opt-in sync with two isolated browser contexts and deterministic Supabase responses."""
import base64
import json
import os
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=12000)
BASE = os.environ.get('DOLOOP_TEST_URL', 'http://127.0.0.1:4179')
API = 'https://doloop-landing-test.supabase.co'
ALICE = '00000000-0000-4000-8000-000000000001'
BOB = '00000000-0000-4000-8000-000000000002'
CHALLENGE = 'accessible-navigation-drawer'
rows = {}
calls = []


def part(payload):
    return base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')


def token(user):
    return part({'alg': 'HS256'}) + '.' + part({'sub': user, 'exp': int(time.time()) + 3600}) + '.mock-only'


def session(user):
    return {'access_token': token(user), 'refresh_token': 'mock', 'token_type': 'bearer',
            'expires_at': int(time.time()) + 3600, 'user': {'id': user, 'email': 'learner@example.test'}}


def setup(browser, user, width, local=None):
    ctx = browser.new_context(viewport={'width': width, 'height': 900})
    start = f"""if (!sessionStorage.getItem('seed')) {{
        localStorage.setItem('sb-doloop-landing-test-auth-token', {json.dumps(json.dumps(session(user)))});
        {f'localStorage.setItem("doloop:v1", {json.dumps(json.dumps(local))});' if local else ''}
        sessionStorage.setItem('seed', 'yes');
    }}"""
    ctx.add_init_script(start)

    def respond(route):
        req = route.request
        q = parse_qs(urlsplit(req.url).query)
        if not urlsplit(req.url).path.endswith('/workspace_drafts'):
            route.fulfill(status=404, json={'error': 'not part of draft sync'})
            return
        subject = q.get('user_id', ['eq.' + user])[0].removeprefix('eq.')
        assert subject == user, 'Never requests another account through the browser'
        assert req.headers.get('authorization', '').startswith('Bearer ')
        key = (user, CHALLENGE)
        calls.append((user, req.method))
        status = 200
        if req.method == 'GET':
            body = [rows[key]] if key in rows else []
        elif req.method == 'POST':
            draft = req.post_data_json
            assert draft['user_id'] == user and draft['challenge_id'] == CHALLENGE
            assert set(draft['snapshot']) == {'notes', 'stepsDone', 'practiceSource', 'version'}
            assert key not in rows
            rows[key] = {'user_id': user, 'challenge_id': CHALLENGE, 'snapshot': draft['snapshot'], 'revision': 1,
                         'updated_at': '2026-12-21T00:00:00Z'}
            body = [rows[key]]
            status = 201
        else:
            assert req.method == 'PATCH'
            assert q['revision'][0].removeprefix('eq.').isdigit()
            if int(q['revision'][0].removeprefix('eq.')) != rows[key]['revision']:
                body = []
            else:
                rows[key]['revision'] += 1
                rows[key]['snapshot'] = req.post_data_json['snapshot']
                body = [rows[key]]
        if 'application/vnd.pgrst.object' in req.headers.get('accept', '') and len(body) == 1:
            body = body[0]
        route.fulfill(status=status, json=body)

    ctx.route(API + '/**', respond)
    page = ctx.new_page()
    page.goto(BASE + '/workspace/' + CHALLENGE)
    return page


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    phone = setup(browser, ALICE, 390)
    expect(phone.get_by_role('button', name='Check cloud draft')).to_be_visible()
    assert calls == [], 'Opening a workspace must not read or upload drafts automatically'
    phone.get_by_role('button', name='Start challenge', exact=True).click()
    phone.get_by_role('button', name='Workspace', exact=True).click()
    phone.get_by_role('textbox', name='Working notes').fill('Built on phone')
    phone.get_by_role('textbox', name='HTML code').fill('<h1>Made on phone</h1>')
    phone.get_by_role('button', name='Check cloud draft').click()
    expect(phone.get_by_text('No cloud copy for this challenge yet.')).to_be_visible()
    phone.get_by_role('button', name='Save this browser to cloud').click()
    assert calls == [(ALICE, 'GET')], 'An upload requires explicit confirmation'
    phone.get_by_role('button', name='Save to cloud', exact=True).click()
    expect(phone.get_by_text('Cloud draft saved.', exact=False)).to_be_visible()

    laptop = setup(browser, ALICE, 1280)
    assert calls == [(ALICE, 'GET'), (ALICE, 'POST')]
    laptop.get_by_role('button', name='Check cloud draft').click()
    laptop.get_by_role('button', name='Use cloud copy here').click()
    assert len(calls) == 3
    laptop.get_by_role('button', name='Use cloud copy', exact=True).click()
    expect(laptop.get_by_role('textbox', name='Working notes')).to_have_value('Built on phone')
    expect(laptop.get_by_role('textbox', name='HTML code')).to_have_value('<h1>Made on phone</h1>')
    laptop.reload()
    expect(laptop.get_by_role('textbox', name='Working notes')).to_have_value('Built on phone')
    laptop.get_by_role('textbox', name='Working notes').fill('New edit from laptop')
    laptop.get_by_role('button', name='Check cloud draft').click()
    expect(laptop.get_by_text('Cloud revision 1', exact=False)).to_be_visible()
    rows[(ALICE, CHALLENGE)]['revision'] = 2
    laptop.get_by_role('button', name='Save this browser to cloud').click()
    laptop.get_by_role('button', name='Save to cloud', exact=True).click()
    expect(laptop.get_by_role('alert')).to_contain_text('changed on another device')
    expect(laptop.get_by_role('textbox', name='Working notes')).to_have_value('New edit from laptop')
    assert rows[(ALICE, CHALLENGE)]['snapshot']['notes'] == 'Built on phone'
    rows[(ALICE, CHALLENGE)]['snapshot']['practiceSource']['html'] = '<h1>Updated remotely</h1>'
    laptop.get_by_role('button', name='Check cloud draft').click()
    laptop.get_by_role('button', name='Use cloud copy here').click()
    laptop.get_by_role('button', name='Use cloud copy', exact=True).click()
    expect(laptop.get_by_role('textbox', name='HTML code')).to_have_value('<h1>Updated remotely</h1>')

    local = laptop.evaluate("JSON.parse(localStorage.getItem('doloop:v1'))")
    visitor = setup(browser, BOB, 1280, local)
    expect(visitor.get_by_text('linked to a different account', exact=False)).to_be_visible()
    expect(visitor.get_by_role('button', name='Check cloud draft')).to_have_count(0)
    assert not any(user == BOB for user, _ in calls)
    print('Workspace Draft Sync: signed-in phone upload, laptop copy and reload, stale write, and owner switch passed.')
