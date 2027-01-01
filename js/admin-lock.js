/* Front door of the admin dashboard: lockout after refused accounts, sign-out
   when idle, and the lock screen's look. The database rules are the real lock. */
(function () {
  var IDLE = 30 * 60000, WAITS = [15 * 60000, 3600000, 86400000];
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }

  var mem = { fails: 0, strikes: 0, until: 0 }, fresh = false, watching = false, ticking = null, touched = 0, seen = 0;
  function state() { return get('adm_lock2') || mem; }
  function save(s) { mem = s; set('adm_lock2', s); }

  /* the real phone model and system version, which the user agent line hides.
     Chrome-based browsers can tell; others give nothing. */
  function deviceInfo() {
    var ua = navigator.userAgentData;
    if (!ua || !ua.getHighEntropyValues) return Promise.resolve({});
    return Promise.race([
      ua.getHighEntropyValues(['model', 'platformVersion']).then(function (v) { return { model: v.model, platform: v.platform, version: v.platformVersion }; }),
      new Promise(function (done) { setTimeout(done, 1500, {}); })
    ]).catch(function () { return {}; });
  }

  function report(user) {
    return Promise.all([user.getIdToken(), deviceInfo()]).then(function (got) {
      var token = got[0];
      fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ mode: 'login', device: got[1] }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.lockSeconds > 0) { var s = state(); s.until = Math.max(s.until, Date.now() + d.lockSeconds * 1000); save(s); paint(); }
        }).catch(function () {});
    }).catch(function () {});
  }

  function paint() {
    var left = state().until - Date.now(), btn = $('googleSignInBtn'), box = $('lockTimer');
    if (!btn || !box) return;
    if (left > 0) {
      var sec = Math.ceil(left / 1000), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
      $('lockClock').textContent = (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
      box.hidden = false; btn.disabled = true;
      if (!ticking) ticking = setInterval(paint, 1000);
    } else {
      box.hidden = true; btn.disabled = false;
      clearInterval(ticking); ticking = null;
    }
  }

  function lastSeen() { return get('adm_seen') || seen; }
  function expired() { var t = lastSeen(); return !!t && Date.now() - t > IDLE; }
  function mark() { seen = touched = Date.now(); set('adm_seen', seen); }
  function forget() { seen = 0; try { localStorage.removeItem('adm_seen'); } catch (e) {} }
  function leave() {
    watching = false; forget();
    window.logoutAdmin();
    var err = $('lockError');
    if (err) { err.textContent = 'Signed out after 30 minutes without activity.'; err.style.display = 'block'; }
  }
  function touch() {
    if (!watching) return;
    if (expired()) return leave();
    if (Date.now() - touched > 15000) mark();
  }
  ['pointerdown', 'keydown', 'scroll', 'mousemove', 'touchstart'].forEach(function (e) { window.addEventListener(e, touch, { passive: true, capture: true }); });
  setInterval(function () { if (watching && expired()) leave(); }, 20000);

  window.AdminLock = {
    /* called on the button press: false while locked out */
    start: function () { paint(); if (state().until > Date.now()) return false; fresh = true; return true; },
    /* the owner is signed in: false when the session sat idle too long */
    ownerIn: function (user) {
      if (!fresh && expired()) { leave(); return false; }
      save({ fails: 0, strikes: 0, until: 0 }); paint();
      mark(); watching = true;
      if (fresh) { fresh = false; report(user); }
      return true;
    },
    /* another account signed in: count it and tell the server */
    rejected: function (user) {
      /* only a sign-in someone actually attempted counts */
      if (!fresh) return Promise.resolve();
      fresh = false;
      var s = state(); s.fails++;
      if (s.fails >= 3) { s.until = Date.now() + WAITS[Math.min(s.strikes, WAITS.length - 1)]; s.strikes++; s.fails = 0; }
      save(s); paint();
      return report(user);
    },
    out: function () { watching = false; forget(); }
  };
  paint();
})();
