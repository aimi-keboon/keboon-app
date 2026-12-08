/* Keboon Directory — PWA glue: service worker + install affordance.
   Deliberately dependency-free and tiny; it must not delay first paint. */
(function () {
  // captured now, because document.currentScript is null inside the load handler
  var SELF_SRC = (document.currentScript && document.currentScript.src) || null;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      var swUrl = SELF_SRC
        ? new URL('../sw.js', SELF_SRC).toString()
        : new URL('sw.js', document.baseURI).toString();
      navigator.serviceWorker.register(swUrl).catch(function (e) {
        // registration failures are not fatal: the site still works online
        console.warn('[pwa] service worker registration failed', e && e.message);
      });
    });
  }

  var deferred = null;
  var isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  function button() {
    var b = document.getElementById('keboon-install');
    if (b) return b;
    b = document.createElement('button');
    b.id = 'keboon-install';
    b.type = 'button';
    b.textContent = 'Install app';
    b.setAttribute('aria-label', 'Install Keboon as an app');
    b.style.cssText = [
      'position:fixed', 'right:16px', 'bottom:calc(16px + env(safe-area-inset-bottom))',
      'z-index:9999', 'border:0', 'border-radius:999px', 'padding:12px 18px',
      'font:600 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
      'background:#2f6b3f', 'color:#fff', 'box-shadow:0 6px 20px rgba(0,0,0,.22)',
      'cursor:pointer', 'display:none',
    ].join(';');
    b.addEventListener('click', onInstall);
    document.body.appendChild(b);
    return b;
  }

  function onInstall() {
    var b = document.getElementById('keboon-install');
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () {
        deferred = null;
        if (b) b.style.display = 'none';
      });
      return;
    }
    // iOS has no install event: tell the user the two taps that exist.
    alert('On iPhone: tap Share, then "Add to Home Screen".');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (!isStandalone) button().style.display = 'block';
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    var b = document.getElementById('keboon-install');
    if (b) b.style.display = 'none';
  });

  // iOS Safari never fires beforeinstallprompt — offer the hint there once.
  var iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (iOS && !isStandalone && navigator.standalone !== true) {
    window.addEventListener('load', function () {
      try {
        if (localStorage.getItem('keboon-install-hint') === '1') return;
        localStorage.setItem('keboon-install-hint', '1');
      } catch (e) {
        return; // private mode: skip the hint rather than nag every visit
      }
      button().style.display = 'block';
    });
  }
})();
