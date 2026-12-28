// GA4 is absent unless a production build provides a valid Measurement ID.
(() => {
  const tag = document.currentScript;
  const id = tag && tag.dataset.measurementId;
  if (!id || !/^G-[A-Z0-9]+$/.test(id)) return;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical || new URL(canonical.href).origin !== location.origin) return;
  const key = 'deletuto:analytics-consent:v1';
  let consent = '';
  try { consent = localStorage.getItem(key) || ''; } catch { /* no persistence */ }
  let ready = false;
  let lastPath = '';
  const disableKey = 'ga-disable-' + id;
  const sendPage = () => {
    if (!ready || consent !== 'granted') return;
    const link = document.querySelector('link[rel="canonical"]');
    const publicPage = !!link && link.href === location.origin + location.pathname;
    window[disableKey] = !publicPage;
    if (!publicPage || lastPath === location.pathname) return;
    lastPath = location.pathname;
    window.gtag('event', 'page_view', {
      page_location: location.origin + location.pathname,
      page_title: document.title,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
  };
  const enable = () => {
    window[disableKey] = false;
    if (!ready) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', id, { send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false, cookie_flags: 'SameSite=Lax;Secure' });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.append(script);
      ready = true;
    }
    sendPage();
  };
  const clearCookies = () => {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      document.cookie = name + '=; Max-Age=0; Path=/';
      document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname;
    }
  };
  const panel = document.createElement('section');
  panel.className = 'analytics-consent';
  panel.setAttribute('aria-label', 'Optional analytics');
  const message = document.createElement('p');
  message.textContent = 'Allow Google Analytics to measure visits to public learning pages? Your practice work is not included. You can change this choice at any time.';
  const privacy = document.createElement('a');
  privacy.href = '/privacy#analytics';
  privacy.textContent = 'Privacy details';
  const allow = document.createElement('button');
  allow.type = 'button'; allow.textContent = 'Allow analytics';
  const decline = document.createElement('button');
  decline.type = 'button'; decline.textContent = 'No thanks';
  const settings = document.createElement('button');
  settings.type = 'button'; settings.textContent = 'Analytics preferences';
  settings.className = 'analytics-settings';
  settings.addEventListener('click', () => { panel.hidden = false; settings.hidden = true; allow.focus(); });
  const choose = value => {
    consent = value;
    try { localStorage.setItem(key, value); } catch { /* keep session choice */ }
    panel.hidden = true;
    settings.hidden = false;
    if (value === 'granted') enable();
    else { window[disableKey] = true; lastPath = ''; clearCookies(); }
    settings.focus();
  };
  allow.addEventListener('click', () => choose('granted'));
  decline.addEventListener('click', () => choose('denied'));
  panel.append(message, privacy, allow, decline);
  document.body.append(panel, settings);
  panel.hidden = consent === 'granted' || consent === 'denied';
  settings.hidden = !panel.hidden;
  if (consent === 'granted') enable();
  else window[disableKey] = true;
  window.addEventListener('deletuto:pageview', sendPage);
})();
