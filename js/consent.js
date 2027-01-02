/* Visit statistics and device details are on by default and explained in
   privacy.html, where a visitor can turn them off. Nothing is shown on visit.
   window.shzConsent.has()    → false only if the visitor turned them off
   window.shzConsent.run(fn)  → runs fn unless turned off
   window.shzConsent.set(on)  → used by the buttons on privacy.html */
(function () {
  var KEY = 'shz_consent', GA_OFF = 'ga-disable-G-07PLJWX667', off = false;
  try { off = localStorage.getItem(KEY) === 'essential'; } catch (e) {}
  window[GA_OFF] = off;

  function has() { return !off; }
  function run(fn) { if (has()) fn(); }

  function set(on) {
    off = !on;
    window[GA_OFF] = off;
    try { localStorage.setItem(KEY, on ? 'all' : 'essential'); } catch (e) {}
    if (on) return;
    try { localStorage.removeItem('shnz_geo_v1'); } catch (e) {}
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      var gone = name + '=; Max-Age=0; path=/';
      document.cookie = gone;
      document.cookie = gone + '; domain=.' + location.hostname;
    });
  }

  /* a choice made in another tab applies here too */
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { off = e.newValue === 'essential'; window[GA_OFF] = off; }
  });

  window.shzConsent = { has: has, run: run, set: set };
})();
