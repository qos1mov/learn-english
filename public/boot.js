/* Runs before the app bundle: picks light / dark from the saved choice so the splash screen
   (and the first paint) never flashes the wrong colours. Kept tiny and dependency-free. */
(function () {
  try {
    var saved = localStorage.getItem('le:v1:color-mode');
    var dark = saved === 'dark' || (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-mode', dark ? 'dark' : 'light');
  } catch (e) {
    /* storage blocked: the CSS media query still follows the phone */
  }
})();
