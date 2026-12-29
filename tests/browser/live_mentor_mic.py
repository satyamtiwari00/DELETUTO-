"""Synthetic mic + mocked API test. Start Vite with VITE_DOLOOP_SUPABASE_URL=https://doloop-landing-test.supabase.co and VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fixture."""
import base64,json,time,os
from playwright.sync_api import sync_playwright,expect
def part(x):return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
expiry=int(time.time())+3600
token=part({'alg':'HS256'})+'.'+part({'sub':'00000000-0000-4000-8000-000000000001','exp':expiry})+'.mock'
session={'access_token':token,'refresh_token':'mock','token_type':'bearer','expires_at':expiry,'user':{'id':'00000000-0000-4000-8000-000000000001','email':'learner@example.test'}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 ctx=b.new_context(viewport={'width':1440,'height':900},permissions=['microphone'])
 ctx.add_init_script("localStorage.setItem('sb-doloop-landing-test-auth-token',"+json.dumps(json.dumps(session))+");")
 ctx.route('https://doloop-landing-test.supabase.co/**',lambda r:r.fulfill(status=200,json={}))
 page=ctx.new_page()
 page.add_init_script("""(() => {let captured=[];const orig=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{let s=await orig(c);captured.push(s);window.testStreams=captured;return s};Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[{localService:true,lang:'en-IN'}]});Object.defineProperty(window.speechSynthesis,'speak',{value:u=>{window.testSpoken=u.text;setTimeout(()=>u.onend?.(),100)}})})()""")
 posts=[]
 def stt(r):
  data=r.request.post_data_buffer
  assert data[:4]==b'RIFF' and data[8:12]==b'WAVE' and r.request.headers.get('authorization')=='Bearer '+token
  posts.append('stt');r.fulfill(status=200,json={'text':'How do I center a box?'})
 page.route('**/api/mentor-voice',stt)
 page.route('**/api/mentor',lambda r:(posts.append('chat'),r.fulfill(status=200,json={'reply':'Try using flexbox.'})))
 page.goto(os.getenv('DOLOOP_TEST_URL','http://127.0.0.1:4190')+'/mentor')
 page.get_by_role('button',name='Open Live Mentor').click()
 d=page.get_by_role('dialog',name='Live AI Mentor')
 d.get_by_role('button',name='Start session').click()
 d.get_by_role('button',name='Start microphone').click()
 expect(d.get_by_text('Listening…',exact=False)).to_be_visible(timeout=15000)
 page.wait_for_timeout(1200)
 d.get_by_role('button',name='Finish speaking').click()
 expect(d.get_by_role('log').get_by_text('Try using flexbox.',exact=True)).to_be_visible(timeout=25000)
 assert posts==['stt','chat'],posts
 assert page.evaluate("window.testStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))")
 d.get_by_role('button',name='End',exact=True).click()
 assert page.evaluate("window.testStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))")
 print('Synthetic microphone -> PCM WAV -> authenticated transcription -> mentor reply -> released microphone verified.')
 b.close()
