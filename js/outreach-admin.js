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
    input('website', 'Their website, if they have one (it gets checked)') +
    '<textarea id="or-details" rows="5" placeholder="Paste details from Google Maps or describe them: what they sell, what is special, whether they have a website" style="' + field + '"></textarea>' +
    '<label style="display:block;margin:0 0 12px"><input type="checkbox" id="or-auto"> Send automatically if the draft passes the checks</label>' +
    '<button class="export-btn" id="or-make">Create email</button> <button class="export-btn" id="or-save">Save lead</button>' +
    '<div id="or-audit" style="margin-top:10px;font-size:.85rem;white-space:pre-line"></div>' +
    '<div id="or-msg" style="margin:12px 0"></div>' +
    '<div id="or-review" hidden>' + input('subject', 'Subject') +
    '<textarea id="or-body" rows="12" style="' + field + '"></textarea>' +
    '<p style="opacity:.7;margin:0 0 10px">Your name, website, phone and an opt-out line are added below the message.</p>' +
    '<button class="export-btn" id="or-send">Confirm and send</button>' +
    '<p style="margin:16px 0 8px"><strong>WhatsApp message</strong></p>' +
    '<textarea id="or-watext" rows="5" style="' + field + '"></textarea>' +
    '<button class="export-btn" id="or-wa">Open in WhatsApp</button></div>' +
    '<div id="or-list" style="margin-top:22px"></div></div>';

  var leadId = '';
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
    ['name', 'type', 'city', 'email', 'phone', 'website', 'details', 'subject', 'body'].forEach(function (k) { d[k] = el(k).value.trim(); });
    d.leadId = leadId;
    return d;
  }
  function busy(on) { el('make').disabled = el('send').disabled = el('fetch').disabled = el('save').disabled = on; }

  function send() {
    var d = form(); d.action = 'send'; busy(true); say('Sending…');
    return api(d).then(function () {
      say('Sent to ' + d.email);
      el('review').hidden = true;
      el('source').textContent = '';
      ['link', 'name', 'city', 'email', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = ''; });
      leadId = ''; el('audit').textContent = '';
      load();
    }).catch(function (e) { say(e.message); }).then(function () { busy(false); });
  }

  // Link: look the business up, fill the form, then write the email.
  // Never auto-sends, so a wrong match is always seen first.
  el('fetch').onclick = function () {
    var link = el('link').value.trim();
    if (!link) return say('Paste a Google Maps link first');
    busy(true); say('Reading Google Maps…'); el('review').hidden = true; el('source').textContent = '';
    ['name', 'city', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = ''; });
    leadId = ''; el('audit').textContent = '';
    api({ action: 'lookup', link: link }).then(function (j) {
      ['name', 'city', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = j[k] || ''; });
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

  // If they have a website, check it first and write about what was found
  el('make').onclick = function (event, fromLink) {
    var d = form(), note = '';
    var asked = JSON.stringify([d.name, d.email, d.details, d.website]);
    busy(true); el('review').hidden = true; el('audit').textContent = '';
    var step = Promise.resolve();
    if (d.website) {
      say('Checking their website (up to a minute)…');
      step = api({ action: 'audit', website: d.website, type: d.type }).then(function (j) {
        var found = 'WEBSITE CHECK of ' + j.host + ': score ' + j.score + '/100' + (j.speedTested ? '' : ' (speed not tested)') +
          (j.issues.length ? '. Issues:\n- ' + j.issues.join('\n- ') : '. No major issues found.');
        el('audit').textContent = found;
        d.details += '\n' + found;
      }, function (e) {
        note = e.message + '. ';
        d.details += '\nThey have a website, but it was not checked.';
      });
    }
    step.then(function () { say(note + 'Writing…'); d.action = 'draft'; return api(d); }).then(function (j) {
      var now = form();
      busy(false);
      if (JSON.stringify([now.name, now.email, now.details, now.website]) !== asked) return say('The details changed while writing. Tap Create email again.');
      el('subject').value = j.subject; el('body').value = j.body; el('watext').value = j.whatsapp; el('review').hidden = false;
      if (j.warnings.length) return say(note + 'Please check before sending: ' + j.warnings.join('; '));
      if (!note && !fromLink && el('auto').checked && el('email').value.trim()) return send();
      say(note + 'Draft ready. Read it, edit if needed, then confirm.');
    }).catch(function (e) { say(e.message); busy(false); });
  };
  el('save').onclick = function () {
    var d = form(); d.action = 'save';
    api(d).then(function (j) { say('Lead saved (' + j.status + ')'); load(); }).catch(function (e) { say(e.message); });
  };
  el('send').onclick = send;
  // A draft belongs to one business: hide it when the business changes
  ['name', 'type', 'city', 'website', 'details'].forEach(function (k) {
    el(k).oninput = function () { el('review').hidden = true; };
  });
  el('wa').onclick = function () {
    var p = el('phone').value.replace(/\D/g, '');
    if (p.length === 10) p = '91' + p;
    if (p.length < 11) return say('Enter their phone number');
    var t = el('watext').value + '\n\n- Sahnawaz, ByteWithSahnawaz\nsahnawaz-portfolio.vercel.app';
    window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
    el('save').onclick();
  };

  // ── Lead tracker ──
  var STAGES = { new: 'New', sent: 'Sent', replied: 'Replied', meeting: 'Meeting', won: 'Won', lost: 'Lost', optout: 'Said no' };
  var leads = [], shown = 'all';
  function make(tag, text, css) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (css) n.style.cssText = css;
    return n;
  }
  function render() {
    var list = el('list'); list.textContent = '';
    list.appendChild(make('p', 'Lead tracker', 'font-weight:700;margin:0 0 8px'));
    ['all'].concat(Object.keys(STAGES)).forEach(function (k) {
      var n = leads.filter(function (x) { return k === 'all' || x.status === k; }).length;
      var b = make('button', (STAGES[k] || 'All') + ' ' + n, 'margin:0 6px 6px 0' + (shown === k ? ';border-color:var(--cyan)' : ''));
      b.className = 'export-btn';
      b.onclick = function () { shown = k; render(); };
      list.appendChild(b);
    });
    leads.filter(function (x) { return shown === 'all' || x.status === shown; }).forEach(function (x) {
      var row = make('div', '', 'padding:10px 0;border-top:1px solid rgba(128,160,190,.2)');
      row.appendChild(make('div', x.name, 'font-weight:700'));
      row.appendChild(make('div', [x.email, x.phone, x.day, STAGES[x.status] || x.status].filter(Boolean).join(' · '), 'font-size:.82rem;opacity:.75;margin:2px 0 6px'));
      if (x.status === 'new') {
        var use = make('button', 'Use', 'margin-right:8px'); use.className = 'export-btn';
        use.onclick = function () {
          ['name', 'city', 'email', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = x[k] || ''; });
          el('type').value = x.type || 'Other business'; leadId = x.id;
          el('review').hidden = true; el('audit').textContent = ''; say('Lead loaded. Tap Create email.');
          el('name').scrollIntoView({ behavior: 'smooth' });
        };
        row.appendChild(use);
      }
      var pick = make('select', '', 'padding:5px 8px;border-radius:6px;background:var(--bg2);color:var(--text);border:1px solid rgba(128,160,190,.3)');
      Object.keys(STAGES).forEach(function (k) {
        if (k === 'new' && x.status !== 'new') return;
        var o = make('option', STAGES[k]); o.value = k; pick.appendChild(o);
      });
      pick.value = x.status;
      pick.onchange = function () { api({ action: 'mark', id: x.id, status: pick.value }).then(load).catch(function (e) { say(e.message); }); };
      row.appendChild(pick);
      list.appendChild(row);
    });
  }
  function load() {
    api({ action: 'list' }).then(function (j) { leads = j.items; render(); }).catch(function (e) { say(e.message); });
  }
  document.querySelector('.nav-item[data-panel="outreach"]').addEventListener('click', load);
})();
