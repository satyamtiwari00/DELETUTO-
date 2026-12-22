// Serve the exact verification file URL without Pages' HTML redirect.
export function onRequest() {
  return new Response('google-site-verification: google67333f37e23e2b1c.html', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' },
  })
}
