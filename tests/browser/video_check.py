"""Exercise the browser's real media decoder using locally generated fixtures."""
import os
from saved_fixture import seed_saved
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("DOLOOP_TEST_URL", "http://127.0.0.1:4173")
opts = {"args": ["--no-sandbox"]}
if os.environ.get("CHROMIUM_PATH"):
    opts["executable_path"] = os.environ["CHROMIUM_PATH"]

with TemporaryDirectory() as folder, sync_playwright() as p:
    fixtures = Path(folder)
    clip = fixtures / "portrait.webm"
    landscape = fixtures / "landscape.mp4"
    bad = fixtures / "invalid.mp4"
    bad.write_bytes(b"not a movie")
    invalid_metadata = fixtures / "truncated.webm"
    invalid_metadata.write_bytes(b"\x1a\x45\xdf\xa3" + b"x" * 40)
    for path, width, height, seconds, codec in (
        (clip, 90, 160, 30, "libvpx"), (landscape, 160, 90, 24, "libx264"),
    ):
        subprocess.run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
            f"color=c=black:s={width}x{height}:r=5:d={seconds}", "-c:v", codec, "-threads", "1",
            "-an", str(path),
        ], check=True)

    browser = p.chromium.launch(**opts)
    for width in (360, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900})
        requests = []
        page.on("request", lambda request: requests.append(request.method))
        seed_saved(page, BASE, ["educational-reel-mission"])
        page.goto(BASE + "/workspace/educational-reel-mission")
        page.get_by_role("button", name="Open video check").click()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        picker = page.get_by_label("Choose video", exact=True)
        before = page.evaluate("localStorage.getItem('doloop:v1')")
        picker.set_input_files(str(clip))
        expect(page.get_by_text("Duration: 30.00 seconds", exact=True)).to_be_visible()
        expect(page.get_by_text("Within the 25–35 second target", exact=True)).to_be_visible()
        expect(page.get_by_text("Frame: 90 × 160", exact=True)).to_be_visible()
        expect(page.get_by_text("Vertical", exact=True)).to_be_visible()
        picker.set_input_files(str(landscape))
        expect(page.get_by_text("Duration: 24.00 seconds", exact=True)).to_be_visible()
        expect(page.get_by_text("Outside the 25–35 second target", exact=True)).to_be_visible()
        expect(page.get_by_text("Landscape —", exact=False)).to_be_visible()
        picker.set_input_files(str(bad))
        expect(page.get_by_role("alert")).to_contain_text("not a readable MP4")
        expect(page.get_by_text("Duration:", exact=False)).to_have_count(0)
        picker.set_input_files(str(invalid_metadata))
        expect(page.get_by_role("alert")).to_contain_text("could not read the video")
        page.get_by_role("button", name="Clear result").click()
        expect(page.get_by_role("alert")).to_have_count(0)
        expect(picker).to_be_focused()
        assert "POST" not in requests
        assert page.evaluate("localStorage.getItem('doloop:v1')") == before
        page.goto(BASE + "/challenges/study-checklist-web")
        page.get_by_role("button", name="Start challenge").click()
        expect(page.get_by_role("tab", name="Video check")).to_have_count(0)
        page.close()
    print("Local WebM/MP4 metadata, incorrect length and orientation, invalid files, reset and no upload verified at 360px and 1440px.")
