// Admin "Data requests" panel (server: lib/privacy-admin.js)
(function () {
  var root = document.getElementById('panel-privacy');
  if (!root) return;
  var css = document.createElement('style');
  css.textContent = '#panel-privacy .pq-wrap{max-width:660px}#panel-privacy h2{color:#fff;margin:0 0 4px}#panel-privacy .pq-sub{color:#8ba3b9;font-size:.82rem;margin:0 0 12px}' +
    '#panel-privacy .pq-card{margin:0 0 12px;padding:16px;border-radius:18px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.045);overflow-wrap:anywhere}' +
    '#panel-privacy .pq-card.done{opacity:.6}#panel-privacy .pq-msg{white-space:pre-wrap;font-size:.82rem;color:#cfe0ee;margin:8px 0}' +
    '#panel-privacy .pq-meta{font-size:.74rem;color:#7f97ad}#panel-privacy .pq-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
    '#panel-privacy button,#panel-privacy a.pq-btn{cursor:pointer;font-family:inherit;font-size:.78rem;font-weight:600;padding:8px 13px;border-radius:30px;border:1px solid rgba(94,234,212,.4);background:transparent;color:#e6fbff;text-decoration:none}' +
    '#panel-privacy button.danger{border-color:rgba(255,100,100,.6);color:#ff9a9a}#panel-privacy .pq-out{font-size:.8rem;color:#5eead4;margin-top:8px;white-space:pre-wrap}';
  document.head.appendChild(css);

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  var wrap = el('div', 'pq-wrap'), list = el('div');
  var refresh = el('button', '', 'Refresh');
  wrap.append(el('h2', '', 'Data requests'), el('p', 'pq-sub', 'Requests from the privacy page. Confirm by email that the person owns the address before sharing or deleting anything. Aim to answer within 30 days.'), refresh, el('p'), list);
  root.appendChild(wrap);

  function call(body) {
    var user = window.adminAuth && window.adminAuth().currentUser;
    if (!user) return Promise.reject(new Error('Please sign in again.'));
    return user.getIdToken().then(function (token) {
      return fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(Object.assign({ mode: 'privacy-admin' }, body)) });
    }).then(function (r) { return r.json(); }).then(function (d) { if (!d.success) throw new Error(d.error || 'Failed'); return d; });
  }

  function mail(r, subject, text) {
    return 'mailto:' + encodeURIComponent(r.email).replace('%40', '@') + '?subject=' + encodeURIComponent(subject + ' (' + r.refId + ')') +
      '&body=' + encodeURIComponent('Hello ' + (r.name && r.name !== 'Data request' ? r.name : '') + ',\n\n' + text + '\n\nRegards,\nSahnawaz Ahmed Laskar');
  }
  var summary = function (c) {
    var keys = Object.keys(c);
    return keys.length ? keys.map(function (k) { return k + ': ' + c[k]; }).join('\n') : 'No records are linked to this email address.';
  };

  function card(r) {
    var box = el('div', 'pq-card' + (r.status === 'done' ? ' done' : '')), out = el('div', 'pq-out'), row = el('div', 'pq-row');
    box.append(el('b', '', (r.status === 'done' ? 'Done · ' : 'Open · ') + r.email), el('div', 'pq-meta', r.refId + ' · ' + r.time.slice(0, 10)), el('div', 'pq-msg', r.message));
    if (r.log.length) { var log = el('div', 'pq-meta', r.log.join('\n')); log.style.whiteSpace = 'pre-wrap'; box.appendChild(log); }

    function button(label, fn, cls) {
      var b = el('button', cls || '', label);
      b.onclick = function () {
        var step = fn();
        if (!step) return;
        b.disabled = true; out.textContent = 'Working...';
        step.then(function (text) { out.textContent = text; }).catch(function (e) { out.textContent = e.message; }).then(function () { b.disabled = false; });
      };
      row.appendChild(b);
    }
    function link(label, href) { var a = el('a', 'pq-btn', label); a.href = href; row.appendChild(a); }

    link('Ask them to confirm', mail(r, 'Please confirm your data request', 'We received a data request for this email address. Please reply "Yes, it is me" so we can act on it. If you did not send it, ignore this email.'));
    button('Find their data', function () { return call({ action: 'find', id: r.id }).then(function (d) { return summary(d.counts); }); });
    button('Download their data', function () {
      return call({ action: 'export', id: r.id }).then(function (d) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(d.data, null, 2)], { type: 'application/json' }));
        a.download = 'data-' + r.refId + '.json';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        return 'Downloaded. Attach the file to your reply.';
      });
    });
    button('Correct name or phone', function () {
      var name = prompt('Corrected name (leave empty to keep it)');
      if (name === null) return;
      var phone = prompt('Corrected phone (leave empty to keep it)');
      if (phone === null) return;
      return call({ action: 'correct', id: r.id, name: name, phone: phone }).then(function (d) { return 'Updated ' + d.changed + ' records.'; });
    });
    button('Remove device and location', function () {
      if (!confirm('Remove the saved device, IP and location details for ' + r.email + '?')) return;
      return call({ action: 'strip', id: r.id }).then(function (d) { return 'Cleared in ' + d.changed + ' visitor records. Ask them to also press "Turn statistics off" on the privacy page.'; });
    });
    button('Delete all their data', function () {
      var typed = prompt('This permanently deletes their data and sign-in account. It cannot be undone.\n\nType their email to confirm: ' + r.email);
      if (typed === null) return;
      return call({ action: 'erase', id: r.id, confirm: typed }).then(function (d) { return 'Deleted:\n' + summary(d.counts); });
    }, 'danger');
    link('Reply', mail(r, 'Your data request', 'We have acted on your request. '));
    button(r.status === 'done' ? 'Reopen' : 'Mark done', function () { return call({ action: r.status === 'done' ? 'reopen' : 'done', id: r.id }).then(function () { return ''; }); });
    box.append(row, out);
    return box;
  }

  /* the list is read straight from the database (owner-only by its rules), so it
     shows at once and updates by itself; only the actions go through the server */
  var stop = null;
  function load() {
    var user = window.adminAuth && window.adminAuth().currentUser;
    if (!user) { list.textContent = 'Please sign in again.'; return; }
    if (stop) stop();
    list.textContent = 'Loading...';
    var slow = setTimeout(function () { list.textContent = 'The database is slow to answer. Check your connection, then press Refresh.'; }, 10000);
    stop = window.adminAuth().app.firestore().collection('messages').where('source', '==', 'privacy-request').onSnapshot(function (snap) {
      clearTimeout(slow);
      var all = snap.docs.map(function (s) {
        var d = s.data();
        return { id: s.id, refId: d.refId || '', name: d.name || '', email: d.email || '', message: d.message || '', time: d.time || '',
          status: d.status === 'done' ? 'done' : 'open', log: d.log || [] };
      }).sort(function (x, y) { return x.status === y.status ? (y.time > x.time ? 1 : -1) : x.status === 'open' ? -1 : 1; });
      list.textContent = all.length ? '' : 'No requests yet. One appears here when a visitor presses "Send request" on the privacy page.';
      all.forEach(function (r) { list.appendChild(card(r)); });
    }, function (e) {
      clearTimeout(slow);
      list.textContent = 'Could not read the requests: ' + e.message;
    });
  }
  refresh.onclick = load;
  var nav = document.querySelector('.nav-item[data-panel="privacy"]');
  if (nav) nav.addEventListener('click', load);
})();
