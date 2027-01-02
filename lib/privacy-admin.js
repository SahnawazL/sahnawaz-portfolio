// Admin "Data requests" panel: acts on the requests sent from privacy.html.
// Reached through api/contact.js (mode:'privacy-admin'); owner sign-in required.
const { getAuth } = require('firebase-admin/auth');
const { FieldValue } = require('firebase-admin/firestore');
const outreach = require('./outreach');

const SOURCE = 'privacy-request';
const DEVICE_FIELDS = ['ip', 'country', 'region', 'city', 'org', 'device', 'os', 'browser', 'model', 'platform', 'ua', 'screen', 'viewport',
  'dpr', 'cores', 'memory', 'network', 'language', 'timezone', 'referrer', 'landing', 'batteryLevel', 'charging'];
const line = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n);
const isOwnerEmail = (email) => outreach.isOwnerAccount({ email: email, email_verified: true });

// Every record linked to one email address
async function collect(db, email) {
  const emails = Array.from(new Set([email, email.toLowerCase()]));
  const found = new Map(), uids = new Set();
  let account = null;
  try { account = await getAuth().getUserByEmail(email.toLowerCase()); uids.add(account.uid); }
  catch (e) { if (e.code !== 'auth/user-not-found') throw e; }
  const add = (col, snap) => {
    if (!snap.exists) return;
    const d = snap.data() || {};
    if (col === 'messages' && d.source === SOURCE) return;
    found.set(col + '/' + snap.id, { col: col, ref: snap.ref, data: d });
  };
  const where = async (col, field, value) => (await db.collection(col).where(field, '==', value).get()).docs.forEach((s) => add(col, s));

  for (const col of ['messages', 'callbacks', 'resumeDownloads', 'visitors', 'chatHistory', 'outreach']) {
    for (const e of emails) await where(col, 'email', e);
  }
  found.forEach((r) => {
    if (r.col === 'visitors' || r.col === 'chatHistory') uids.add(r.ref.id);
    if (r.col === 'resumeDownloads' && r.data.uid) uids.add(r.data.uid);
  });
  for (const uid of uids) {
    for (const col of ['visitors', 'chatHistory', 'reviews']) add(col, await db.collection(col).doc(uid).get());
    for (const col of ['reviews', 'resumeDownloads']) await where(col, 'uid', uid);
  }
  return { records: Array.from(found.values()), account: account };
}

const counts = (set) => set.records.reduce((n, r) => { n[r.col] = (n[r.col] || 0) + 1; return n; }, set.account ? { signInAccount: 1 } : {});
const plain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x._seconds === 'number' ? new Date(x._seconds * 1000).toISOString() : x)));

async function exportData(set) {
  const out = [];
  for (const r of set.records) {
    const item = { record: r.col, data: plain(r.data) };
    if (r.col === 'chatHistory') item.messages = (await r.ref.collection('messages').get()).docs.map((s) => plain(s.data()));
    out.push(item);
  }
  const a = set.account;
  return { signInAccount: a ? { email: a.email, name: a.displayName || '', photo: a.photoURL || '' } : null, records: out };
}

async function erase(db, set) {
  for (const r of set.records) {
    // outreach keeps only the address, so the business is never written to again
    if (r.col === 'outreach') await r.ref.set({ email: r.data.email, status: 'optout', createdAt: FieldValue.serverTimestamp() });
    else if (r.col === 'chatHistory') await db.recursiveDelete(r.ref);
    else await r.ref.delete();
  }
  if (set.account) await getAuth().deleteUser(set.account.uid);
}

async function route(req, res, db) {
  const m = String(req.headers.authorization || '').match(/^Bearer (.+)$/);
  let owner = false;
  try { owner = !!m && outreach.isOwnerAccount(await getAuth().verifyIdToken(m[1])); } catch (e) {}
  if (!owner) return res.status(401).json({ error: 'Owner sign-in required' });

  const b = req.body || {};
  const requests = db.collection('messages');
  if (b.action === 'list') {
    const snap = await requests.where('source', '==', SOURCE).get();
    const list = snap.docs.map((s) => {
      const d = s.data();
      return { id: s.id, refId: d.refId || '', name: d.name || '', email: d.email || '', message: d.message || '', time: d.time || '',
        status: d.status === 'done' ? 'done' : 'open', log: d.log || [] };
    }).sort((x, y) => (x.status === y.status ? (y.time > x.time ? 1 : -1) : x.status === 'open' ? -1 : 1));
    return res.status(200).json({ success: true, requests: list });
  }

  if (!/^[A-Za-z0-9_-]{1,80}$/.test(b.id || '')) return res.status(400).json({ error: 'Unknown request' });
  const ref = requests.doc(b.id), snap = await ref.get();
  if (!snap.exists || snap.data().source !== SOURCE) return res.status(404).json({ error: 'Request not found' });
  const request = snap.data(), email = String(request.email || '');
  const note = (text, extra) => ref.update(Object.assign({ log: (request.log || []).concat(new Date().toISOString().slice(0, 10) + ': ' + text) }, extra || {}));

  if (b.action === 'done' || b.action === 'reopen') {
    await note(b.action === 'done' ? 'Marked done' : 'Reopened', { status: b.action === 'done' ? 'done' : 'open' });
    return res.status(200).json({ success: true });
  }
  if ((b.action === 'erase' || b.action === 'correct' || b.action === 'strip') && isOwnerEmail(email)) {
    return res.status(400).json({ error: 'This is your own admin address, so nothing was changed.' });
  }

  const set = await collect(db, email);
  if (b.action === 'find') return res.status(200).json({ success: true, counts: counts(set) });
  if (b.action === 'export') {
    await note('Data exported');
    return res.status(200).json({ success: true, data: await exportData(set) });
  }
  if (b.action === 'erase') {
    if (String(b.confirm || '').trim().toLowerCase() !== email.toLowerCase()) return res.status(400).json({ error: 'The typed email does not match.' });
    const removed = counts(set);
    await erase(db, set);
    await note('Data deleted (' + set.records.length + ' records' + (set.account ? ' and the sign-in account' : '') + ')');
    return res.status(200).json({ success: true, counts: removed });
  }
  if (b.action === 'strip') {
    const gone = {};
    DEVICE_FIELDS.forEach((f) => { gone[f] = FieldValue.delete(); });
    let n = 0;
    for (const r of set.records) {
      if (r.col === 'visitors') { await r.ref.update(gone); n++; }
    }
    await note('Device and location details removed (' + n + ')');
    return res.status(200).json({ success: true, changed: n });
  }
  if (b.action === 'correct') {
    const name = line(b.name, 80), phone = line(b.phone, 30);
    if (!name && !phone) return res.status(400).json({ error: 'Enter the corrected name or phone number.' });
    let n = 0;
    for (const r of set.records) {
      const change = {};
      if (name && r.data.name !== undefined) change.name = name;
      if (phone && r.data.phone !== undefined) change.phone = phone;
      if (Object.keys(change).length) { await r.ref.update(change); n++; }
    }
    await note('Corrected ' + [name && 'name', phone && 'phone'].filter(Boolean).join(' and ') + ' in ' + n + ' records');
    return res.status(200).json({ success: true, changed: n });
  }
  return res.status(400).json({ error: 'Unknown action' });
}

module.exports = async function privacyAdmin(req, res, getDB) {
  try {
    return await route(req, res, getDB());
  } catch (e) {
    console.error('[privacy-admin]', e && e.message);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
};
