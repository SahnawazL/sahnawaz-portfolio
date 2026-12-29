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
    input('focus', 'Anything the AI should focus on (optional)') +
    '<label style="display:block;margin:0 0 12px"><input type="checkbox" id="or-auto"> Send automatically if the draft passes the checks</label>' +
    '<button class="export-btn" id="or-make">Create email</button> <button class="export-btn" id="or-save">Save lead</button>' +
    '<div id="or-audit" style="margin-top:10px;font-size:.85rem;white-space:pre-line"></div>' +
    '<div id="or-msg" style="margin:12px 0"></div>' +
    '<div id="or-review" hidden>' + input('subject', 'Subject') +
    '<textarea id="or-body" rows="12" style="' + field + '"></textarea>' +
    '<p style="opacity:.7;margin:0 0 10px">Your name, website, phone and an opt-out line are added below the message.</p>' +
    '<label style="display:block;margin:0 0 10px"><input type="checkbox" id="or-attach" checked> Attach the proposal PDF (set timeline and price below)</label>' +
    '<button class="export-btn" id="or-send">Confirm and send</button>' +
    '<div id="or-sendmsg" style="margin:10px 0;font-weight:700"></div>' +
    '<p style="margin:16px 0 8px"><strong>WhatsApp message</strong></p>' +
    '<textarea id="or-watext" rows="5" style="' + field + '"></textarea>' +
    '<button class="export-btn" id="or-wa">Open in WhatsApp</button></div>' +
    '<div id="or-proposal" style="margin-top:22px;padding:14px;border:1px solid rgba(128,160,190,.3);border-radius:10px">' +
    '<p style="margin:0 0 10px"><strong>Proposal PDF</strong></p>' +
    input('pname', 'Prepared for (business name) *') +
    '<textarea id="or-pfeatures" rows="6" placeholder="Features, one per line" style="' + field + '"></textarea>' +
    input('ptime', 'Timeline, e.g. 2 to 3 weeks') + input('pprice', 'Price, e.g. ₹ amount') +
    '<button class="export-btn" id="or-pmake">Create proposal</button></div>' +
    '<div id="or-list" style="margin-top:22px"></div></div>';

  // ── Pop-up: loading, success, error or notice ──
  var LOOK = { success: ['✓', '#14b8a6'], error: ['✕', '#f6607f'], info: ['!', '#fbbf24'] };
  var style = document.createElement('style');
  style.textContent = '@keyframes orSpin{to{transform:rotate(360deg)}}@keyframes orIn{from{opacity:0;transform:translateY(12px) scale(.96)}}';
  document.head.appendChild(style);
  var veil = null;
  function closePopup() { if (veil) { veil.remove(); veil = null; } }
  function popup(kind, title, text) {
    closePopup();
    var node = function (tag, css, content) {
      var n = document.createElement(tag); n.style.cssText = css;
      if (content) n.textContent = content;
      return n;
    };
    veil = node('div', 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(3,8,14,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)');
    veil.id = 'or-popup';
    var card = node('div', 'width:100%;max-width:340px;padding:28px 22px;text-align:center;border-radius:18px;background:linear-gradient(160deg,#10253c,#0b1624);border:1px solid rgba(94,234,212,.25);box-shadow:0 24px 60px rgba(0,0,0,.5);color:#e7edf5;animation:orIn .22s ease-out');
    card.setAttribute('role', kind === 'loading' ? 'status' : 'alertdialog');
    var look = LOOK[kind];
    card.appendChild(look
      ? node('div', 'width:58px;height:58px;margin:0 auto 16px;border-radius:50%;line-height:54px;font-size:28px;font-weight:700;border:2px solid ' + look[1] + ';color:' + look[1], look[0])
      : node('div', 'width:54px;height:54px;margin:0 auto 18px;border-radius:50%;border:3px solid rgba(94,234,212,.2);border-top-color:#5eead4;animation:orSpin .8s linear infinite'));
    card.appendChild(node('div', 'font:600 20px/1.3 Playfair Display,Georgia,serif', title));
    if (text) card.appendChild(node('div', 'margin-top:8px;font-size:14px;line-height:1.5;color:#a9bdd0;overflow-wrap:anywhere', text));
    if (look) {
      var ok = node('button', 'margin-top:20px;width:100%;padding:12px;border:0;border-radius:10px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer;background:#0f8f83;color:#fff', 'OK');
      ok.onclick = closePopup;
      card.appendChild(ok);
    }
    veil.appendChild(card);
    document.body.appendChild(veil);
  }
  function fail(title, message) { say(title + ': ' + message); popup('error', title, message); }

  var leadId = '', audit = null;
  function say(t) { el('msg').textContent = t; el('sendmsg').textContent = t; }
  function api(data) {
    var u = firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('Sign in first'));
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 90000);
    return u.getIdToken().then(function (t) {
      data.mode = 'outreach';
      return fetch('/api/contact', { signal: stop.signal, method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(data) });
    }).then(function (r) {
      return r.json().catch(function () { return { error: 'Server error ' + r.status + '. Please try again.' }; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Failed'); return j; });
    }).catch(function (e) {
      throw e.name === 'AbortError' ? new Error('It took too long. Please try again.') : e;
    }).finally(function () { clearTimeout(timer); });
  }
  function form() {
    var d = {};
    ['name', 'type', 'city', 'email', 'phone', 'website', 'details', 'focus', 'subject', 'body'].forEach(function (k) { d[k] = el(k).value.trim(); });
    d.leadId = leadId;
    d.audit = audit;
    return d;
  }
  function busy(on) { el('make').disabled = el('send').disabled = el('fetch').disabled = el('save').disabled = on; }

  function proposalData() {
    return { features: el('pfeatures').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
      time: el('ptime').value.trim(), price: el('pprice').value.trim() };
  }
  function send() {
    var d = form(); d.action = 'send';
    if (el('attach').checked) {
      d.proposal = proposalData();
      if (el('pname').value.trim() !== d.name) return fail('Not sent', 'The proposal below is for a different business. Change its name or untick Attach.');
      if (!d.proposal.features.length) return fail('Not sent', 'Add features to the proposal, or untick Attach.');
    }
    busy(true); say('Sending…'); popup('loading', 'Sending your email', 'To ' + d.email);
    return api(d).then(function () {
      say('Sent to ' + d.email);
      popup('success', 'Email sent', 'Sent to ' + d.email + (d.proposal ? ', with the proposal attached.' : '.'));
      el('review').hidden = true;
      el('source').textContent = '';
      ['link', 'name', 'city', 'email', 'phone', 'website', 'details', 'focus'].forEach(function (k) { el(k).value = ''; });
      leadId = ''; audit = null; el('audit').textContent = '';
      load();
    }).catch(function (e) { fail('Email not sent', e.message); }).then(function () { busy(false); });
  }

  // Link: look the business up, fill the form, then write the email.
  // Never auto-sends, so a wrong match is always seen first.
  el('fetch').onclick = function () {
    var link = el('link').value.trim();
    if (!link) return fail('No link', 'Paste a Google Maps link first.');
    busy(true); say('Reading Google Maps…'); popup('loading', 'Reading Google Maps', 'Finding the business details…'); el('review').hidden = true; el('source').textContent = '';
    ['name', 'city', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = ''; });
    leadId = ''; audit = null; el('audit').textContent = '';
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
    }).catch(function (e) { fail('Could not read the link', e.message); busy(false); });
  };

  // If they have a website, check it first and write about what was found
  el('make').onclick = function (event, fromLink) {
    var d = form(), note = '';
    var asked = JSON.stringify([d.name, d.email, d.details, d.website]);
    busy(true); el('review').hidden = true; el('audit').textContent = ''; audit = null;
    var step = Promise.resolve();
    if (d.website) {
      say('Checking their website (up to a minute)…');
      popup('loading', 'Checking their website', 'This can take up to a minute.');
      step = api({ action: 'audit', website: d.website, type: d.type }).then(function (j) {
        if (typeof j.score !== 'number') { note = 'Their website could not be scored. '; d.details += '\nThey have a website, but it was not checked.'; return; }
        var found = 'WEBSITE CHECK of ' + j.host + ': score ' + j.score + '/100' + (j.speedTested ? '' : ' (speed not tested)') +
          (j.issues.length ? '. Issues:\n- ' + j.issues.join('\n- ') : '. No major issues found.');
        el('audit').textContent = found;
        audit = j;
        d.details += '\n' + found;
      }, function (e) {
        note = e.message + '. ';
        d.details += /social or listing page/.test(e.message)
          ? '\nTheir online link is a social or listing page, not their own website.'
          : '\nThey have a website, but it was not checked.';
      });
    }
    step.then(function () { say(note + 'Writing…'); popup('loading', 'Writing your email', 'Drafting, then double-checking it.'); d.action = 'draft'; return api(d); }).then(function (j) {
      var now = form();
      busy(false);
      if (JSON.stringify([now.name, now.email, now.details, now.website]) !== asked) return fail('Not ready', 'The details changed while writing. Tap Create email again.');
      if (el('pname').value.trim() !== d.name) fillProposal(d.name, d.type, audit);
      else if (audit) proposalAudit = audit;
      el('subject').value = j.subject; el('body').value = j.body; el('watext').value = j.whatsapp; el('review').hidden = false;
      var shown = function () { el('review').scrollIntoView({ behavior: 'smooth' }); };
      if (j.warnings.length) { shown(); say(note + 'Please check before sending: ' + j.warnings.join('; ')); return popup('info', 'Check before sending', note + j.warnings.join('. ')); }
      if (!note && !fromLink && el('auto').checked && el('email').value.trim()) return send();
      say(note + 'Draft ready. Read it, edit if needed, then confirm.');
      popup(note ? 'info' : 'success', 'Draft ready', note + 'Read it, edit if needed, then confirm.'); shown();
    }).catch(function (e) { fail('Could not create the email', e.message); busy(false); });
  };
  el('save').onclick = function () {
    var d = form(); d.action = 'save';
    api(d).then(function (j) { say('Lead saved (' + j.status + ')'); load(); }).catch(function (e) { fail('Lead not saved', e.message); });
  };
  el('send').onclick = send;
  // A draft belongs to one business: hide it when the business changes
  ['name', 'type', 'city', 'website', 'details', 'focus'].forEach(function (k) {
    el(k).oninput = function () { el('review').hidden = true; if (k === 'website' || k === 'name') audit = null; };
  });
  el('wa').onclick = function () {
    var p = el('phone').value.replace(/\D/g, '');
    if (p.length === 10) p = '91' + p;
    if (p.length < 11) return say('Enter their phone number');
    var t = el('watext').value + '\n\n- Sahnawaz, ByteWithSahnawaz\nsahnawaz-portfolio.vercel.app';
    window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
    el('save').onclick();
  };

  // ── Proposal PDF: a designed page the browser saves as PDF ──
  var FEATURES = {
    Restaurant: ['Digital menu', 'Online ordering', 'Table booking', 'QR menu'],
    Hotel: ['Room booking', 'Photo gallery', 'Enquiry form'],
    School: ['Online admission enquiry', 'Notices and results', 'Fee information', 'Gallery'],
    Shop: ['Product catalogue', 'Order on WhatsApp', 'Offers page'],
    Clinic: ['Appointment booking', 'Doctor timings'],
    'Other business': ['Services page', 'Enquiry form', 'Gallery']
  };
  var proposalAudit = null;
  function fillProposal(name, type, check) {
    el('pname').value = name;
    el('pfeatures').value = (FEATURES[type] || FEATURES['Other business'])
      .concat(['Admin dashboard to manage it yourself', 'Mobile-friendly design', 'WhatsApp chat button']).join('\n');
    el('ptime').value = el('pprice').value = '';
    proposalAudit = check || null;
  }
  el('name').addEventListener('change', function () { fillProposal(el('name').value.trim(), el('type').value, null); });
  el('pname').oninput = function () { proposalAudit = null; };
  el('pmake').onclick = function () {
    var name = el('pname').value.trim();
    var features = el('pfeatures').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!name || !features.length) return say('Add the business name and features for the proposal');
    var w = window.open('', '_blank');
    if (!w) return say('Allow pop-ups to open the proposal');
    var safe = function (s) { var n = document.createElement('div'); n.textContent = s; return n.innerHTML; };
    var section = function (title, inner) { return '<section><h2>' + title + '</h2>' + inner + '</section>'; };
    var ul = function (list) { return '<ul>' + list.map(function (x) { return '<li>' + safe(x) + '</li>'; }).join('') + '</ul>'; };
    var check = proposalAudit || (audit && el('name').value.trim() === name ? audit : null);
    var time = el('ptime').value.trim(), price = el('pprice').value.trim();
    w.document.write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Proposal for ' + safe(name) + '</title>' +
      '<style>@page{size:A4;margin:14mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{margin:0 auto;max-width:720px;padding:16px;font:14px/1.6 Segoe UI,Arial,sans-serif;color:#22313f;background:#fff}' +
      'header{background:#0b1f33;color:#fff;padding:30px 28px;border-bottom:5px solid #14b8a6;border-radius:10px}' +
      'header small{color:#5eead4;letter-spacing:2px;text-transform:uppercase}h1{font:30px/1.25 Georgia,serif;margin:14px 0 4px}' +
      'h2{font:19px Georgia,serif;color:#0b1f33;border-bottom:1px solid #d5dde4;padding-bottom:6px;margin:24px 0 10px}' +
      'section{break-inside:avoid}li{margin:4px 0}.big{font-size:22px;font-weight:700;color:#0f8f83}' +
      'button{margin:0 0 14px;padding:12px 22px;background:#0f8f83;color:#fff;border:0;border-radius:8px;font-weight:700}@media print{button{display:none}}</style>' +
      '<button onclick="window.print()">Save as PDF</button>' +
      '<header><small>ByteWithSahnawaz · Website proposal</small><h1>' + safe(name) + '</h1>' +
      '<div>Prepared on ' + new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) + '</div></header>' +
      section('The goal', '<p>A professional online presence for ' + safe(name) + ' that helps customers find you, understand what you offer and get in touch easily.</p>') +
      (check ? section('Your website today', '<p class="big">' + Number(check.score) + '/100</p>' + ul((check.issues || []).slice(0, 5)) + '<p><small>From our automated check of ' + safe(check.host) + (check.speedTested ? '' : ' (speed not tested)') + '.</small></p>') : '') +
      section('What we will build', ul(features)) +
      section('How we work', ul(['We discuss your needs', 'You review the design', 'We build and test it', 'We launch and show you how to use it'])) +
      (time ? section('Timeline', '<p class="big">' + safe(time) + '</p>') : '') +
      (price ? section('Investment', '<p class="big">' + safe(price) + '</p>') : '') +
      section('Next step', '<p>Reply to confirm, or message us on WhatsApp to adjust anything.</p>' +
        '<p><strong>Sahnawaz Ahmed Laskar</strong><br>Web Developer &amp; UI Designer<br>+91 60024 46148<br>sahnawaz-portfolio.vercel.app</p>'));
    w.document.close();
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
          el('type').value = x.type || 'Other business'; leadId = x.id; audit = null;
          el('review').hidden = true; el('audit').textContent = ''; say('Lead loaded. Tap Create email.');
          el('name').scrollIntoView({ behavior: 'smooth' });
        };
        row.appendChild(use);
      }
      var prop = make('button', 'Proposal', 'margin-right:8px'); prop.className = 'export-btn';
      prop.onclick = function () {
        fillProposal(x.name, x.type, x.audit);
        el('proposal').scrollIntoView({ behavior: 'smooth' });
      };
      row.appendChild(prop);
      if (x.email && ['sent', 'replied', 'meeting', 'won'].indexOf(x.status) > -1) {
        var mail = make('button', 'Send proposal', 'margin-right:8px'); mail.className = 'export-btn';
        mail.onclick = function () {
          if (el('pname').value.trim() !== x.name) {
            fillProposal(x.name, x.type, x.audit);
            el('proposal').scrollIntoView({ behavior: 'smooth' });
            return say('Check the proposal, add timeline and price, then tap Send proposal again.');
          }
          if (!window.confirm('Email the proposal to ' + x.email + '?')) return;
          popup('loading', 'Sending the proposal', 'To ' + x.email);
          api({ action: 'proposal', id: x.id, proposal: proposalData() }).then(function () { popup('success', 'Proposal sent', 'To ' + x.email); }, function (e) { fail('Proposal not sent', e.message); });
        };
        row.appendChild(mail);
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
