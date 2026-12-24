// Runs before the first stylesheet paint, without waiting for the React bundle.
(function () {
  var root = document.documentElement;
  var theme = 'light';
  try { var stored = localStorage.getItem('doloop:appearance:v1'); theme = stored === null ? 'light' : stored; if (stored !== null) root.dataset.appearancePicked = 'true'; } catch (_) {}
  var dark = theme === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : theme !== 'light';
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.startupRoute = location.pathname.replace(/\/+$/, '') ? 'other' : 'home';
  var color = document.querySelector('meta[name="theme-color"]');
  if (color) color.content = dark ? '#09090b' : '#ffffff';
})();
