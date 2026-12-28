// Admin "Outreach" panel
(function () {
  var root = document.getElementById('panel-outreach');
  if (!root) return;
  var field = 'width:100%;box-sizing:border-box;padding:11px 12px;margin:0 0 10px;border-radius:8px;border:1px solid rgba(128,160,190,.3);background:var(--bg2);color:var(--text);font:inherit';
  var el = function (id) { return document.getElementById('or-' + id); };
  var input = function (id, ph) { return '<input id="or-' + id + '" placeholder="' + ph + '" style="' + field + '">'; };
  root.innerHTML =
    '<div class="section-head"><span class="section-head-title">Outreach</span><div class="section-head-line"></div></div>' +
    '<div style="max-width:640px">' +
    '<div style="padding:14px;margin:0 0 18px;border:1px solid rgba(128,160,190,.3);border-radius:10px">' +
    '<p style="margin:0 0 10px"><strong>From a Google Maps link</strong></p>' +
    input('link', 'Paste the Google Maps share link') +
    '<button class="export-btn" id="or-fetch">Generate from link</button>' +
    '<div id="or-source" style="margin-top:8px;font-size:.8rem"></div></div>' +
    '<p style="margin:0 0 10px"><strong>Details</strong> (type them, or filled from the link)</p>' +
    input('name', 'Business name *') +
    '<select id="or-type" style="' + field + '"><option>Shop</option><option>Restaurant</option><option>Hotel</option><option>School</option><option>Clinic</option><option>Other business</option></select>' +
    input('city', 'City / area') + input('email', 'Email') + input('phone', 'Phone (for WhatsApp)') +
    '<textarea id="or-details" rows="5" placeholder="Paste details from Google Maps or describe them: what they sell, what is special, whether they have a website" style="' + field + '"></textarea>' +
    '<label style="display:block;margin:0 0 12px"><input type="checkbox" id="or-auto"> Send automatically if the draft passes the checks</label>' +
    '<button class="export-btn" id="or-make">Create email</button>' +
    '<div id="or-msg" style="margin:12px 0"></div>' +
    '<div id="or-review" hidden>' + input('subject', 'Subject') +
    '<textarea id="or-body" rows="12" style="' + field + '"></textarea>' +
    '<p style="opacity:.7;margin:0 0 10px">Your name, website, phone and an opt-out line are added below the message.</p>' +
    '<button class="export-btn" id="or-send">Confirm and send</button> <button class="export-btn" id="or-wa">Open in WhatsApp</button></div>' +
    '<div id="or-list" style="margin-top:22px"></div></div>';

  function say(t) { el('msg').textContent = t; }
  function api(data) {
    var u = firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sign in first'));
    return u.getIdToken().then(function (t) {
      data.mode = 'outreach';
      return fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(data) });
    }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Failed'); return j; });
    });
  }
  function form() {
    var d = {};
    ['name', 'type', 'city', 'email', 'phone', 'details', 'subject', 'body'].forEach(function (k) { d[k] = el(k).value.trim(); });
    return d;
  }
  function busy(on) { el('make').disabled = el('send').disabled = el('fetch').disabled = on; }

  function send() {
    var d = form(); d.action = 'send'; busy(true); say('Sending…');
    return api(d).then(function () {
      say('Sent to ' + d.email);
      el('review').hidden = true;
      el('source').textContent = '';
      ['link', 'name', 'city', 'email', 'phone', 'details'].forEach(function (k) { el(k).value = ''; });
      load();
    }).catch(function (e) { say(e.message); }).then(function () { busy(false); });
  }

  // Link: look the business up, fill the form, then write the email.
  // Never auto-sends, so a wrong match is always seen first.
  el('fetch').onclick = function () {
    var link = el('link').value.trim();
    if (!link) return say('Paste a Google Maps link first');
    busy(true); say('Reading Google Maps…'); el('review').hidden = true; el('source').textContent = '';
    ['name', 'city', 'phone', 'details'].forEach(function (k) { el(k).value = ''; });
    api({ action: 'lookup', link: link }).then(function (j) {
      ['name', 'city', 'phone', 'details'].forEach(function (k) { el(k).value = j[k] || ''; });
      el('type').value = j.type; if (!el('type').value) el('type').value = 'Other business';
      var box = el('source');
      box.textContent = 'Your link: ' + j.asked + '. Check it matches. Google Maps source: ';
      j.sources.forEach(function (s) {
        var a = document.createElement('a');
        a.textContent = s.title || 'view'; a.target = '_blank'; a.rel = 'noopener'; a.style.marginRight = '8px';
        if (/^https:/.test(s.uri)) a.href = s.uri;
        box.appendChild(a);
      });
      busy(false); el('make').onclick(null, true);
    }).catch(function (e) { say(e.message); busy(false); });
  };

  el('make').onclick = function (event, fromLink) {
    var d = form(); d.action = 'draft'; busy(true); say('Writing…'); el('review').hidden = true;
    var asked = JSON.stringify([d.name, d.email, d.details]);
    api(d).then(function (j) {
      var now = form();
      if (JSON.stringify([now.name, now.email, now.details]) !== asked) { busy(false); return say('The details changed while writing. Tap Create email again.'); }
      el('subject').value = j.subject; el('body').value = j.body; el('review').hidden = false;
      busy(false);
      if (j.warnings.length) return say('Please check before sending: ' + j.warnings.join('; '));
      if (!fromLink && el('auto').checked && el('email').value.trim()) return send();
      say('Draft ready. Read it, edit if needed, then confirm.');
    }).catch(function (e) { say(e.message); busy(false); });
  };
  el('send').onclick = send;
  // A draft belongs to one business: hide it when the business changes
  ['name', 'type', 'city', 'details'].forEach(function (k) {
    el(k).oninput = function () { el('review').hidden = true; };
  });
  el('wa').onclick = function () {
    var p = el('phone').value.replace(/\D/g, '');
    if (p.length === 10) p = '91' + p;
    if (p.length < 11) return say('Enter their phone number');
    var t = el('body').value + '\n\n- Sahnawaz, sahnawaz-portfolio.vercel.app, +91 84040 59231';
    window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
  };

  function load() {
    api({ action: 'list' }).then(function (j) {
      var list = el('list'); list.textContent = '';
      j.items.forEach(function (x) {
        var row = document.createElement('div');
        row.style.cssText = 'padding:10px 0;border-top:1px solid rgba(128,160,190,.2)';
        var info = document.createElement('div');
        info.textContent = x.name + ' · ' + x.email + ' · ' + x.day + ' · ' + x.status;
        row.appendChild(info);
        [['replied', 'Replied'], ['optout', 'Said no']].forEach(function (s) {
          var b = document.createElement('button');
          b.className = 'export-btn'; b.textContent = s[1]; b.style.margin = '6px 6px 0 0';
          b.onclick = function () { api({ action: 'mark', id: x.id, status: s[0] }).then(load).catch(function (e) { say(e.message); }); };
          row.appendChild(b);
        });
        list.appendChild(row);
      });
    }).catch(function (e) { say(e.message); });
  }
  document.querySelector('.nav-item[data-panel="outreach"]').addEventListener('click', load);
})();
