/* Privacy choice (DPDP): statistics, visit details and approximate location
   run only after "Accept all". Everything the site needs to work runs either way.
   window.shzConsent.has()     → true once the visitor has accepted
   window.shzConsent.run(fn)   → runs fn now, or when the visitor accepts
   window.shzConsent.open()    → shows the choice again */
(function () {
  var KEY = 'shz_consent', queue = [], choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  function has() { return choice === 'all'; }
  function run(fn) { if (has()) fn(); else queue.push(fn); }

  function clearStats() {
    try { localStorage.removeItem('shnz_geo_v1'); } catch (e) {}
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      var gone = name + '=; Max-Age=0; path=/';
      document.cookie = gone;
      document.cookie = gone + '; domain=.' + location.hostname;
    });
  }

  function set(value) {
    var wasOn = has();
    choice = value;
    try { localStorage.setItem(KEY, value); } catch (e) {}
    var bar = document.getElementById('shzConsent');
    if (bar) bar.remove();
    if (has()) { queue.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} }); return; }
    clearStats();
    if (wasOn) location.reload();   /* stops statistics scripts already running */
  }

  function open() {
    if (document.getElementById('shzConsent') || !document.body) return;
    var css = document.createElement('style');
    css.textContent = '#shzConsent{position:fixed;left:12px;right:12px;bottom:12px;z-index:100001;max-width:460px;margin:0 auto;padding:14px 16px;border-radius:18px;' +
      'background:rgba(9,19,31,.97);border:1px solid rgba(94,234,212,.28);box-shadow:0 18px 50px rgba(0,0,0,.55);color:#cfe4f0;font:400 13px/1.5 Inter,system-ui,sans-serif;text-align:left}' +
      '#shzConsent a{color:#5eead4}#shzConsent .row{display:flex;gap:8px;margin-top:10px}' +
      '#shzConsent button{flex:1;cursor:pointer;padding:9px 6px;border-radius:30px;font:600 13px Inter,system-ui,sans-serif;border:1px solid rgba(94,234,212,.5);background:transparent;color:#e6fbff}' +
      '@media print{#shzConsent{display:none}}';
    var bar = document.createElement('div');
    bar.id = 'shzConsent';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Privacy choice');
    bar.innerHTML = '<div>May this site collect visit statistics, device details and your approximate city? It works fine without them. <a href="/privacy.html">Privacy details</a></div>' +
      '<div class="row"><button type="button" data-c="essential">Only essential</button><button type="button" data-c="all">Accept all</button></div>';
    bar.addEventListener('click', function (e) {
      var c = e.target.getAttribute && e.target.getAttribute('data-c');
      if (c) set(c);
    });
    document.head.appendChild(css);
    document.body.appendChild(bar);
  }

  window.shzConsent = { has: has, run: run, open: open };
  if (choice !== 'all' && choice !== 'essential') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open);
    else open();
  }
})();
