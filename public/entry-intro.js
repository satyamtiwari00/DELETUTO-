// Start at document entry, not after React hydration. Never play on deep links,
// app routes, reduced-motion or Save-Data. All failure paths reveal the page.
(function () {
  var html = document.documentElement;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (location.pathname.replace(/\/+$/, '') || location.hash || motion.matches ||
      (navigator.connection && navigator.connection.saveData)) return;
  var nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') return;
  var root, overlay, film, observer, startupTimer, deadline, frame, mediaURL;
  var controller = new AbortController();
  var finished = false, revealed = false, playing = false;
  var interrupts = ['keydown', 'wheel', 'touchmove'];
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(startupTimer); clearTimeout(deadline);
    if (frame) cancelAnimationFrame(frame);
    if (observer) observer.disconnect();
    controller.abort();
    if (film) { film.pause(); if (!revealed) { film.removeAttribute('src'); film.load(); } }
    if (mediaURL) URL.revokeObjectURL(mediaURL);
    if (root) root.inert = false;
    if (overlay) { overlay.style.maskImage = ''; overlay.style.webkitMaskImage = ''; }
    delete html.dataset.entryIntro;
    interrupts.forEach(function (name) { window.removeEventListener(name, finish); });
    motion.removeEventListener('change', changeMotion);
    window.removeEventListener('pagehide', finish);
  }
  function changeMotion() { if (motion.matches) finish(); }
  function reveal() {
    if (finished || revealed) return;
    revealed = true;
    if (!playing || !overlay) { finish(); return; }
    html.dataset.entryIntro = 'revealing';
    if (root) root.inert = false;
    var start = performance.now();
    // An expanding circular wave opens onto the live, already-rendered page.
    function iris(now) {
      if (finished) return;
      var t = Math.min(1, (now - start) / 560);
      var ease = t * t * (3 - 2 * t);
      var radius = ease * Math.hypot(window.innerWidth, window.innerHeight) * .64;
      var mask = 'radial-gradient(circle at 50% 45%, transparent ' + radius + 'px, #000 ' + (radius + Math.max(1, 16 * (1 - t))) + 'px)';
      overlay.style.maskImage = mask; overlay.style.webkitMaskImage = mask;
      if (t < 1) frame = requestAnimationFrame(iris); else finish();
    }
    frame = requestAnimationFrame(iris);
  }
  function init() {
    if (finished) return;
    overlay = document.getElementById('deletuto-entry');
    root = document.getElementById('root');
    if (!overlay || !root) return;
    observer.disconnect();
    film = overlay.querySelector('video');
    if (!film) { finish(); return; }
    root.inert = true;
    overlay.addEventListener('click', finish, {once:true});
    film.addEventListener('playing', function () { if (finished) film.pause(); else { playing = true; clearTimeout(startupTimer); } });
    film.addEventListener('ended', reveal, {once:true});
    film.addEventListener('error', finish, {once:true});
    if (!film.getAttribute('poster')) film.poster = '/hero/laptop-closed.webp';
    film.muted = true;
    startupTimer = setTimeout(function () { if (!playing) finish(); }, 2700);
    // The built homepage contains the already-small silent WebM. Starting
    // from local document bytes avoids a separate, occasionally slow request.
    // An unsupported codec or dev build still uses the same local media URLs.
    var supportsWebm = film.canPlayType('video/webm; codecs="vp9"');
    var embedded = document.getElementById('deletuto-entry-media');
    var encoded = embedded && embedded.content.textContent.trim();
    var media;
    if (supportsWebm && encoded) {
      try {
        var binary = atob(encoded);
        var bytes = Uint8Array.from(binary, function (c) { return c.charCodeAt(0); });
        media = Promise.resolve(new Blob([bytes], {type:'video/webm'}));
        embedded.remove();
      } catch (_) { /* use the same-origin file instead */ }
    }
    if (!media) {
      media = fetch(supportsWebm ? '/hero/laptop-opening.webm' : '/hero/laptop-opening.mp4',
        {signal:controller.signal,cache:'force-cache'}).then(function (response) {
        if (!response.ok) throw new Error('Entry media unavailable');
        return response.blob();
      });
    }
    media.then(function (blob) {
      if (finished) return;
      mediaURL = URL.createObjectURL(blob);
      film.src = mediaURL;
      try { var promise = film.play(); if (promise) promise.catch(finish); } catch (_) { finish(); }
    }).catch(finish);
  }
  // Install a watchdog before making anything visible. A stalled app or media
  // cannot trap the visitor behind this decorative overlay.
  deadline = setTimeout(finish, 5700);
  interrupts.forEach(function (name) { window.addEventListener(name, finish, {passive:true}); });
  motion.addEventListener('change', changeMotion);
  window.addEventListener('pagehide', finish, {once:true});
  html.dataset.entryIntro = 'opening';
  observer = new MutationObserver(init);
  observer.observe(html, {childList:true,subtree:true});
  init();
})();
