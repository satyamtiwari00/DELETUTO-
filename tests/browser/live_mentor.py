"""Live UI regression using mocked inference (never sends learner data)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4173')
OUT=Path('/tmp/deletuto-live-mentor');OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in [(390,844),(1440,900)]:
  page=b.new_page(viewport={'width':w,'height':h})
  errors=[]; requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def mentor(route):
   requests.append(route.request.post_data_json)
   route.fulfill(status=200,json={'reply':'Start by checking the container width.'})
  page.route('**/api/mentor',mentor)
  page.goto(BASE+'/mentor')
  page.get_by_role('button',name='Open Live Mentor').click()
  dialog=page.get_by_role('dialog',name='Live AI Mentor')
  expect(dialog).to_be_visible()
  expect(dialog.get_by_text('DELETUTO workspace only')).to_be_visible()
  assert not requests
  page.screenshot(path=str(OUT/f'{w}-consent.png'))
  dialog.get_by_role('button',name='Start session').click()
  expect(dialog.get_by_role('button',name='Start microphone')).to_be_visible()
  assert not requests
  dialog.get_by_role('textbox',name='Type a question').fill('How do I debug CSS?')
  dialog.get_by_role('button',name='Send typed question').click()
  if w==390:
   dialog.get_by_role('navigation',name='Live Mentor panels').get_by_role('button',name='Transcript').click()
  expect(dialog.get_by_role('log').get_by_text('Start by checking the container width.')).to_be_visible()
  assert len(requests)==1 and requests[0]['voice'] is True and 'workspace' not in requests[0],requests
  page.screenshot(path=str(OUT/f'{w}-conversation.png'))
  dialog.get_by_role('button',name='End',exact=True).click()
  expect(dialog).to_have_count(0)
  expect(page.get_by_role('textbox',name='Message to the mentor')).to_be_visible()
  page.goto(BASE+'/web-pilot/responsive')
  html='<main><h1>My project</h1><button>Start</button><img src="/should-not-fetch-mentor"><script>window.mentorUnsafe=true</script></main>'
  css='.container { display: block; }'
  page.get_by_role('textbox',name='HTML code').fill(html)
  page.get_by_role('button',name='styles.css').click()
  page.get_by_role('textbox',name='CSS code').fill(css)
  external=[]
  page.on('request',lambda r:external.append(r.url) if 'should-not-fetch-mentor' in r.url else None)
  page.get_by_role('button',name='Open Live Mentor').click()
  expect(dialog.get_by_text('Adapt the layout for phones',exact=False)).to_be_visible()
  dialog.get_by_role('button',name='Start session').click()
  dialog.get_by_role('textbox',name='Type a question').fill('What do I do first?')
  dialog.get_by_role('button',name='Send typed question').click()
  if w==390:
   dialog.get_by_role('navigation',name='Live Mentor panels').get_by_role('button',name='Transcript').click()
  expect(dialog.get_by_role('log').get_by_text('Start by checking the container width.')).to_be_visible()
  assert len(requests)==2 and requests[-1]['workspace']['title']=='Adapt the layout for phones'
  if w==390:
   dialog.get_by_role('navigation',name='Live Mentor panels').get_by_role('button',name='Workspace').click()
  workspace=dialog.get_by_role('region',name='Workspace context')
  expect(workspace).to_be_visible()
  assert requests[-1]['workspace']['html']==html and requests[-1]['workspace']['css']==css
  workspace.get_by_role('button',name='styles.css').click()
  expect(workspace.get_by_text('.container',exact=True)).to_be_visible()
  page.screenshot(path=str(OUT/f'{w}-code.png'))
  workspace.get_by_role('button',name='Preview',exact=True).click()
  frame=workspace.get_by_title('Local workspace HTML and CSS preview')
  expect(frame).to_be_visible()
  assert frame.get_attribute('sandbox')==''
  expect(frame.content_frame.get_by_role('heading',name='My project')).to_be_visible()
  assert not external and not page.evaluate('window.mentorUnsafe')
  workspace.get_by_role('button',name='styles.css').click()
  if w==1440:
   dialog.get_by_role('button',name='Toggle workspace').click()
   expect(workspace).to_be_hidden()
   dialog.get_by_role('button',name='Toggle workspace').click()
   expect(workspace).to_be_visible()
  page.screenshot(path=str(OUT/f'{w}-workspace.png'))
  assert not errors,errors
  page.close()
 b.close()
 print('Live Mentor: desktop/mobile, consent, typed turn, fixed scope, close, Web Pilot context passed (mock inference).')
