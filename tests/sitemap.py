"""Check built search assets or the public production responses."""
import argparse
import json
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree

parser = argparse.ArgumentParser()
parser.add_argument("--live", action="store_true")
live = parser.parse_args().live
manifest = json.loads(Path("src/seo-pages.json").read_text())
origin = manifest["origin"]
# build-seo.mjs also lists the two static documents.
expected = {origin + page["path"] for page in manifest["pages"]} | {origin + "/about", origin + "/pricing"}


def fetch(path):
    request = Request(origin + path, headers={"User-Agent": "DELETUTO-Sitemap-Check/1.0"})
    return urlopen(request, timeout=20)


def read(path, mime):
    if live:
        with fetch(path) as response:
            assert response.status == 200 and response.url == origin + path, path
            assert response.headers.get_content_type() == mime, path
            assert "noindex" not in response.headers.get("X-Robots-Tag", "").lower(), path
            return response.read().decode()
    name = path.lstrip("/") or "index"
    return (Path("dist") / (name + ".html" if mime == "text/html" else name)).read_text()


assert f"Sitemap: {origin}/sitemap.xml" in read("/robots.txt", "text/plain").splitlines()
xml = read("/sitemap.xml", "application/xml")
root = ElementTree.fromstring(xml)
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
assert root.tag == ns + "urlset"
urls = [node.text for node in root.findall(f"{ns}url/{ns}loc")]
assert urls and set(urls) == expected and len(urls) == len(expected)
for url in urls:
    html = read(url[len(origin):], "text/html")
    assert f'rel="canonical" href="{url}"' in html, url
    assert "noindex" not in html.partition("</head>")[0].lower(), url
if live:
    for alias in ("/sitemap.xml/", "/sitemap", "/sitemap/"):
        with fetch(alias) as response:
            assert response.url == origin + "/sitemap.xml", alias
            assert response.read().decode() == xml, alias
print(f"Verified robots.txt, XML and {len(urls)} canonical pages on {origin if live else 'local build'}")
