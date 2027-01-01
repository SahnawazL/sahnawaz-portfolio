// Admin "Outreach" panel
(function () {
  var root = document.getElementById('panel-outreach');
  if (!root) return;
  var el = function (id) { return document.getElementById('or-' + id); };
  var input = function (id, ph) { return '<input id="or-' + id + '" class="or-field" placeholder="' + ph + '" aria-label="' + ph + '">'; };
  var area = function (id, rows, ph) { return '<textarea id="or-' + id + '" class="or-field" rows="' + rows + '" placeholder="' + ph + '" aria-label="' + (ph || id) + '"></textarea>'; };
  // Line icons. pathLength="1" lets every stroke draw itself in
  var ICONS = {
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.400-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    store: '<path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9"/><path d="M3 9l1.800-5h14.400L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M9.500 20v-5h5v5"/>',
    pen: '<path d="M4 20h4L19.500 8.500a2.800 2.800 0 0 0-4-4L4 16v4z"/><path d="M13.500 6.500l4 4"/><path d="M13 20h7"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    chart: '<path d="M4 4v15a1 1 0 0 0 1 1h15"/><path d="M8 15l3.500-4 3 2.500L20 7"/><circle cx="20" cy="7" r="1.2"/>',
    spark: '<path d="M11 4l1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800z"/><path d="M18.500 3v4M16.500 5h4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.500l8 6 8-6"/>',
    send: '<path d="M21 3L10.500 13.500"/><path d="M21 3l-6.500 18-4-7.500L3 9.500z"/>',
    download: '<path d="M12 4v11"/><path d="M7.500 11l4.500 4.500 4.500-4.500"/><path d="M5 20h14"/>',
    chat: '<path d="M21 11.500a8.400 8.400 0 0 1-12.400 7.400L3 21l2.100-5.400A8.500 8.500 0 1 1 21 11.500z"/><path d="M8.500 11.500h.01M12.500 11.500h.01M16.500 11.500h.01"/>',
    save: '<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/>',
    success: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    error: '<path d="M7 7l10 10M17 7L7 17"/>',
    info: '<path d="M12 6v7"/><path d="M12 17.500h.01"/>'
  };
  var icon = function (name, paint) {
    return '<svg class="or-svg" viewBox="0 0 24 24" fill="none" stroke="' + (paint || 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      ICONS[name].replace(/<(path|circle|rect) /g, '<$1 pathLength="1" ') + '</svg>';
  };
  // shared gradient for the large card icons (kept off screen, not display:none, or it stops painting)
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="or-grad" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21"><stop stop-color="#5eead4"/><stop offset="1" stop-color="#93c5fd"/></linearGradient></defs></svg>';
  var head = function (name, title, sub) { return '<div class="or-head"><span class="or-icon">' + icon(name, 'url(#or-grad)') + '</span><div><h3>' + title + '</h3><p>' + sub + '</p></div></div>'; };
  var check = function (id, label, on) { return '<label class="or-switch"><input type="checkbox" id="or-' + id + '"' + (on ? ' checked' : '') + '><i></i><span>' + label + '</span></label>'; };
  var stat = function (id, label) { return '<div><b id="or-n-' + id + '">–</b><span>' + label + '</span></div>'; };

  // Glass look and motion, scoped to this panel. Movement stops for people who ask for less of it
  var skin = document.createElement('style');
  skin.textContent = [
    '#panel-outreach{position:relative;overflow-x:clip}',
    '#panel-outreach [hidden]{display:none!important}',
    '.or-wrap{position:relative;max-width:660px;isolation:isolate}',
    '.or-glow{position:absolute;z-index:-1;border-radius:50%;pointer-events:none;width:300px;height:300px;opacity:.55;animation:orDrift 14s ease-in-out infinite alternate}',
    '.or-glow.a{top:-60px;left:0;background:radial-gradient(circle,rgba(45,212,191,.32),transparent 68%)}',
    '.or-glow.b{top:320px;right:-110px;background:radial-gradient(circle,rgba(96,165,250,.30),transparent 68%);animation-delay:-7s}',
    '.or-hero,.or-card{position:relative;margin:0 0 14px;padding:18px 16px;border-radius:20px;border:1px solid rgba(255,255,255,.10);background:linear-gradient(150deg,rgba(255,255,255,.075),rgba(255,255,255,.018));box-shadow:0 16px 40px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.08);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}',
    '.panel.active .or-hero,.panel.active .or-card{animation:orRise .5s cubic-bezier(.2,.8,.2,1) backwards}',
    '.panel.active .or-card:nth-of-type(2){animation-delay:.07s}.panel.active .or-card:nth-of-type(3){animation-delay:.14s}.panel.active .or-card:nth-of-type(4){animation-delay:.21s}',
    '.or-hero{overflow:hidden}',
    '.or-hero::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.09),transparent);animation:orSheen 6s ease-in-out infinite;pointer-events:none}',
    '.or-hero h2{margin:0;font:700 26px/1.2 "Playfair Display",Georgia,serif;background:linear-gradient(90deg,#fff,#5eead4,#93c5fd,#fff);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:orFlow 9s linear infinite}',
    '.or-hero>p{margin:6px 0 14px;font-size:.82rem;color:#9fb6cc}',
    '.or-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
    '.or-stats div{padding:9px 4px;text-align:center;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}',
    '.or-stats b{display:block;font-size:1.25rem;color:#fff}.or-stats span{font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;color:#7f97ad}',
    '.or-head{display:flex;gap:12px;align-items:center;margin:0 0 14px}',
    '.or-head h3{margin:0;font-size:.98rem;color:#fff}.or-head p{margin:2px 0 0;font-size:.76rem;color:#8ba3b9}',
    '.or-icon{flex:none;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:12px;font-size:18px;background:linear-gradient(135deg,rgba(45,212,191,.28),rgba(59,130,246,.28));border:1px solid rgba(255,255,255,.14);animation:orFloat 4s ease-in-out infinite}',
    '.or-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));column-gap:10px}',
    '#panel-outreach .or-field{display:block;width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.11);background-color:rgba(4,12,22,.55);color:var(--text);font:inherit;font-size:16px;outline:0;transition:border-color .2s,box-shadow .2s,background-color .2s}',
    '#panel-outreach select.or-field option{background:#0d1e30}',
    '#panel-outreach textarea.or-field{resize:vertical;line-height:1.5}',
    '#panel-outreach .or-field:focus{border-color:rgba(94,234,212,.7);box-shadow:0 0 0 4px rgba(45,212,191,.14);background-color:rgba(8,24,40,.8)}',
    '#panel-outreach .export-btn{position:relative;overflow:hidden;padding:9px 16px;border-radius:11px;font-size:.76rem;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#cfe6f7;transition:transform .15s,box-shadow .25s,background .2s,border-color .2s}',
    '#panel-outreach .export-btn:hover{transform:translateY(-2px);border-color:rgba(94,234,212,.55);box-shadow:0 8px 20px rgba(0,0,0,.35)}',
    '#panel-outreach .export-btn:active{transform:scale(.96)}',
    '#panel-outreach .export-btn:disabled{opacity:.5;cursor:wait;transform:none}',
    '#panel-outreach .export-btn.or-go{border:0;color:#fff;font-size:.84rem;padding:12px 20px;background:linear-gradient(100deg,#0f9d8e,#2563eb,#0f9d8e);background-size:220% 100%;box-shadow:0 8px 24px rgba(37,99,235,.32);animation:orFlow 5s linear infinite}',
    '#panel-outreach .export-btn.or-on{border-color:rgba(94,234,212,.7);background:linear-gradient(135deg,rgba(45,212,191,.24),rgba(59,130,246,.24));color:#fff}',
    '.or-switch{display:flex;align-items:center;gap:11px;margin:0 0 12px;font-size:.84rem;cursor:pointer;position:relative}',
    '.or-switch input{position:absolute;opacity:0;width:40px;height:22px;margin:0;cursor:pointer}',
    '.or-switch i{flex:none;width:40px;height:22px;border-radius:20px;background:rgba(255,255,255,.14);position:relative;pointer-events:none;transition:background .25s}',
    '.or-switch i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.3,1.5,.6,1)}',
    '.or-switch input:checked+i{background:linear-gradient(90deg,#0f9d8e,#2563eb)}.or-switch input:checked+i::after{transform:translateX(18px)}',
    '.or-switch input:focus-visible+i{outline:2px solid #5eead4;outline-offset:2px}',
    '.or-note{margin:10px 0 0;padding:10px 13px;border-radius:12px;font-size:.82rem;line-height:1.5;background:rgba(56,189,248,.09);border:1px solid rgba(56,189,248,.22);animation:orRise .3s ease-out}',
    '.or-note:empty{display:none}#or-audit{white-space:pre-line}',
    '#or-review{animation:orRise .45s ease-out}',
    '.or-lead{margin:10px 0 0;padding:13px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);animation:orRise .4s ease-out backwards;transition:transform .2s,border-color .2s}',
    '.or-lead:hover{transform:translateY(-2px);border-color:rgba(94,234,212,.4)}',
    '.or-top{display:flex;align-items:center;gap:11px;margin:0 0 10px;min-width:0}.or-top>div{flex:1;min-width:0}',
    '.or-face{flex:none;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;background:linear-gradient(135deg,#0f9d8e,#2563eb)}',
    '.or-name{font-weight:700;color:#fff;overflow-wrap:anywhere}.or-meta{font-size:.76rem;color:#8ba3b9;overflow-wrap:anywhere}',
    '.or-pill{flex:none;padding:3px 10px;border-radius:20px;font-size:.66rem;font-weight:700;border:1px solid currentColor;color:#93c5fd}',
    '.or-pill.replied,.or-pill.meeting{color:#fbbf24}.or-pill.won{color:#4ade80}.or-pill.lost,.or-pill.optout{color:#f6607f}.or-pill.new{color:#5eead4}',
    '.or-lead .export-btn{margin:0 8px 6px 0}',
    '.or-lead select{padding:8px 10px;border-radius:10px;background:#0d1e30;color:var(--text);border:1px solid rgba(255,255,255,.14)}',
    '.or-svg{width:17px;height:17px;flex:none}.or-icon .or-svg{width:22px;height:22px;filter:drop-shadow(0 0 6px rgba(94,234,212,.45))}',
    '#panel-outreach .export-btn .or-svg{vertical-align:-4px;margin-right:8px;transition:transform .25s}',
    '#panel-outreach .export-btn:hover .or-svg{transform:translateX(2px) rotate(-6deg)}',
    '.panel.active .or-svg>*{stroke-dasharray:1 1;animation:orDraw 1.1s ease .15s backwards}',
    '.or-mark{display:block;width:100%;height:100%;overflow:visible}',
    '.or-mark .halo{stroke:none;fill:currentColor;opacity:.13;transform-origin:center;animation:orPulse 1.8s ease-in-out infinite}',
    '.or-mark .ring{stroke-width:1.1;stroke-dasharray:1 1;transform:rotate(-90deg);transform-origin:center;animation:orDraw .6s ease backwards}',
    '.or-mark .tick{stroke-dasharray:1 1;animation:orDraw .45s ease .45s backwards}',
    '@keyframes orDraw{from{stroke-dashoffset:1;opacity:0}8%{opacity:1}}',
    '@keyframes orPulse{50%{transform:scale(1.14);opacity:.06}}',
    '@keyframes orRise{from{opacity:0;transform:translateY(16px)}}',
    '@keyframes orDrift{to{transform:translate(40px,50px) scale(1.15)}}',
    '@keyframes orFloat{50%{transform:translateY(-4px)}}',
    '@keyframes orFlow{to{background-position:-220% 0}}',
    '@keyframes orSheen{0%,55%{left:-60%}100%{left:130%}}',
    '@keyframes orFade{from{opacity:0}}',
    '@media (prefers-reduced-motion:reduce){#panel-outreach *,#panel-outreach *::after,#or-popup,#or-popup *{animation:none!important;transition:none!important}}'
  ].join('');
  document.head.appendChild(skin);

  root.innerHTML =
    '<div class="section-head"><span class="section-head-title">Outreach</span><div class="section-head-line"></div></div>' +
    DEFS + '<div class="or-wrap"><span class="or-glow a"></span><span class="or-glow b"></span>' +
    '<div class="or-hero"><h2>Outreach Studio</h2><p>Find a business, write the email, attach the proposal, follow up.</p>' +
    '<div class="or-stats">' + stat('all', 'Leads') + stat('sent', 'Sent') + stat('replied', 'Replied') + stat('won', 'Won') + '</div></div>' +
    '<div class="or-card">' + head('pin', 'From a Google Maps link', 'Paste the link and the form fills itself') +
    input('link', 'Paste the Google Maps share link') +
    '<button class="export-btn or-go" id="or-fetch">' + icon('spark') + 'Generate from link</button>' +
    '<div id="or-source" class="or-note"></div></div>' +
    '<div class="or-card">' + head('store', 'Business details', 'Type them, or check what the link filled') +
    '<div class="or-grid">' + input('name', 'Business name *') +
    '<select id="or-type" class="or-field" aria-label="Business type"><option>Shop</option><option>Restaurant</option><option>Hotel</option><option>School</option><option>Clinic</option><option>Other business</option></select>' +
    input('city', 'City / area') + input('email', 'Email') + input('phone', 'Phone (for WhatsApp)') +
    input('website', 'Their website, if any (it gets checked)') + '</div>' +
    check('nosite', 'I could not find a website for them (the email will say so)', true) +
    area('details', 5, 'Paste details from Google Maps or describe them: what they sell, what is special') +
    input('focus', 'Anything the AI should focus on (optional)') +
    check('auto', 'Send automatically if the draft passes the checks') +
    '<button class="export-btn or-go" id="or-make">' + icon('mail') + 'Create email</button> <button class="export-btn" id="or-save">' + icon('save') + 'Save lead</button>' +
    '<div id="or-audit" class="or-note"></div>' +
    '<div id="or-msg" class="or-note"></div>' +
    '<div id="or-review" hidden><div style="height:1px;margin:18px 0;background:linear-gradient(90deg,transparent,rgba(94,234,212,.5),transparent)"></div>' +
    head('pen', 'Review and send', 'Edit anything before it goes') + input('subject', 'Subject') + area('body', 12, '') +
    '<p style="opacity:.7;margin:0 0 12px;font-size:.78rem">Your name, website, phone and an opt-out line are added below the message.</p>' +
    check('attach', 'Attach the proposal PDF (set timeline and price below)', true) +
    '<button class="export-btn or-go" id="or-send">' + icon('send') + 'Confirm and send</button>' +
    '<div id="or-sendmsg" class="or-note"></div>' +
    '<p style="margin:18px 0 8px"><strong>WhatsApp message</strong></p>' + area('watext', 5, '') +
    '<button class="export-btn" id="or-wa">' + icon('chat') + 'Open in WhatsApp</button></div></div>' +
    '<div class="or-card" id="or-proposal">' + head('file', 'Proposal PDF', 'The same file that gets attached') +
    input('pname', 'Prepared for (business name) *') + area('pfeatures', 6, 'Features, one per line') +
    '<div class="or-grid">' + input('ptime', 'Timeline, e.g. 2 to 3 weeks') + input('pprice', 'Price, e.g. ₹ amount') + '</div>' +
    '<button class="export-btn or-go" id="or-pmake">' + icon('download') + 'Create proposal</button></div>' +
    '<div class="or-card">' + head('chart', 'Lead tracker', 'Everyone you saved or wrote to') + '<div id="or-list"></div></div></div>';

  // ── Pop-up: loading, success, error or notice ──
  var LOOK = { success: '#2dd4bf', error: '#f6607f', info: '#fbbf24' };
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
    veil = node('div', 'animation:orFade .2s ease-out;position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(3,8,14,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)');
    veil.id = 'or-popup';
    var card = node('div', 'width:100%;max-width:340px;padding:28px 22px;text-align:center;border-radius:18px;background:linear-gradient(160deg,#10253c,#0b1624);border:1px solid rgba(94,234,212,.25);box-shadow:0 24px 60px rgba(0,0,0,.5);color:#e7edf5;animation:orIn .22s ease-out');
    card.setAttribute('role', kind === 'loading' ? 'status' : 'alertdialog');
    var look = LOOK[kind];
    var mark = look && node('div', 'width:72px;height:72px;margin:0 auto 14px;color:' + look);
    // fixed markup from the icon set above, never outside text
    if (mark) mark.innerHTML = '<svg class="or-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle class="halo" cx="12" cy="12" r="11"/><circle class="ring" cx="12" cy="12" r="9.6" pathLength="1"/>' +
      '<g transform="translate(5.4 5.4) scale(.55)" stroke-width="2.6">' + ICONS[kind].replace(/<path /g, '<path class="tick" pathLength="1" ') + '</g></svg>';
    card.appendChild(mark
      ? mark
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
    var u = window.adminAuth().currentUser;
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
    d.noSite = el('nosite').checked && !d.website;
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
      // Without Google's details only the name is known, so do not write or claim anything yet
      el('nosite').checked = !j.partial;
      if (j.partial) {
        el('name').value = j.name; el('city').value = j.city;
        var guess = [['School', /school|academy|vidyalaya|college/i], ['Hotel', /hotel|lodge|residency|resort|guest house/i],
          ['Restaurant', /restaurant|cafe|café|dhaba|kitchen|biryani|bakery|food/i], ['Clinic', /clinic|hospital|dental|diagnostic/i],
          ['Shop', /store|shop|mart|emporium|traders/i]].filter(function (g) { return g[1].test(j.name); })[0];
        el('type').value = guess ? guess[0] : 'Other business';
        fillProposal(j.name, el('type').value, null);
        busy(false);
        say('Filled the name from your link. Add a few details, then tap Create email.');
        return popup('info', 'Name filled from your link', j.reason + '. Add the type, phone and a few details from Google Maps, tick the website box if they have none, then tap Create email.');
      }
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
    var asked = JSON.stringify([d.name, d.email, d.details, d.website, el('nosite').checked]);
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
      if (JSON.stringify([now.name, now.email, now.details, now.website, el('nosite').checked]) !== asked) return fail('Not ready', 'The details changed while writing. Tap Create email again.');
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
  el('nosite').onchange = function () { el('review').hidden = true; };
  el('wa').onclick = function () {
    var p = el('phone').value.replace(/\D/g, '');
    if (p.length === 10) p = '91' + p;
    if (p.length < 11) return say('Enter their phone number');
    var t = el('watext').value + '\n\n- Sahnawaz, ByteWithSahnawaz\nsahnawaz-portfolio.vercel.app';
    window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
    el('save').onclick();
  };

  // ── Proposal PDF: downloads the same file that gets attached ──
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
    var name = el('pname').value.trim(), data = proposalData();
    if (!name || !data.features.length) return fail('No proposal yet', 'Add the business name and features first.');
    popup('loading', 'Creating the proposal', 'Designing your PDF…');
    api({ action: 'pdf', name: name, type: el('type').value, proposal: data,
      audit: proposalAudit || (audit && el('name').value.trim() === name ? audit : null) }).then(function (j) {
      var bytes = Uint8Array.from(atob(j.data), function (c) { return c.charCodeAt(0); });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      a.download = j.file;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      popup('success', 'Proposal ready', j.file + ' has been downloaded.');
    }).catch(function (e) { fail('Could not create the PDF', e.message); });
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
    var count = function (keys) { return leads.filter(function (x) { return keys.indexOf(x.status) > -1; }).length; };
    el('n-all').textContent = leads.length;
    el('n-sent').textContent = count(['sent', 'replied', 'meeting', 'won', 'lost', 'optout']);
    el('n-replied').textContent = count(['replied', 'meeting', 'won']);
    el('n-won').textContent = count(['won']);
    ['all'].concat(Object.keys(STAGES)).forEach(function (k) {
      var n = leads.filter(function (x) { return k === 'all' || x.status === k; }).length;
      var b = make('button', (STAGES[k] || 'All') + ' ' + n, 'margin:0 6px 6px 0');
      b.className = 'export-btn' + (shown === k ? ' or-on' : '');
      b.onclick = function () { shown = k; render(); };
      list.appendChild(b);
    });
    leads.filter(function (x) { return shown === 'all' || x.status === shown; }).forEach(function (x, i) {
      var part = function (tag, cls, text) { var n = make(tag, text); n.className = cls; return n; };
      var row = part('div', 'or-lead');
      row.style.animationDelay = Math.min(i, 8) * 50 + 'ms';
      var top = part('div', 'or-top'), who = make('div');
      who.appendChild(part('div', 'or-name', x.name));
      who.appendChild(part('div', 'or-meta', [x.email, x.phone, x.day].filter(Boolean).join(' · ')));
      top.appendChild(part('span', 'or-face', String(x.name || '?').charAt(0).toUpperCase()));
      top.appendChild(who);
      top.appendChild(part('span', 'or-pill ' + (STAGES[x.status] ? x.status : ''), STAGES[x.status] || x.status));
      row.appendChild(top);
      if (x.status === 'new') {
        var use = make('button', 'Use', ''); use.className = 'export-btn';
        use.onclick = function () {
          ['name', 'city', 'email', 'phone', 'website', 'details'].forEach(function (k) { el(k).value = x[k] || ''; });
          el('type').value = x.type || 'Other business'; leadId = x.id; audit = null;
          el('review').hidden = true; el('audit').textContent = ''; say('Lead loaded. Tap Create email.');
          el('name').scrollIntoView({ behavior: 'smooth' });
        };
        row.appendChild(use);
      }
      var prop = make('button', 'Proposal', ''); prop.className = 'export-btn';
      prop.onclick = function () {
        fillProposal(x.name, x.type, x.audit);
        el('proposal').scrollIntoView({ behavior: 'smooth' });
      };
      row.appendChild(prop);
      if (x.email && ['sent', 'replied', 'meeting', 'won'].indexOf(x.status) > -1) {
        var mail = make('button', 'Send proposal', ''); mail.className = 'export-btn';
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
      var pick = make('select');
      Object.keys(STAGES).forEach(function (k) {
        if (k === 'new' && x.status !== 'new') return;
        var o = make('option', STAGES[k]); o.value = k; pick.appendChild(o);
      });
      pick.value = x.status;
      pick.onchange = function () { api({ action: 'mark', id: x.id, status: pick.value }).then(load).catch(function (e) { say(e.message); }); };
      row.appendChild(pick);
      list.appendChild(row);
    });
    if (!leads.length) list.appendChild(make('p', 'No leads yet. Your first one will appear here.', 'opacity:.6;font-size:.82rem;margin:8px 0 0'));
  }
  function load() {
    api({ action: 'list' }).then(function (j) { leads = j.items; render(); }).catch(function (e) { say(e.message); });
  }
  document.querySelector('.nav-item[data-panel="outreach"]').addEventListener('click', load);
})();
