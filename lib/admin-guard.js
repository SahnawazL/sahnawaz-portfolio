// Watches sign-ins to the admin dashboard. Routed from api/contact.js
// (mode: 'login'). Google checks the password; this records who got in or was
// refused, locks repeat intruders and emails the owner.
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { getAuth } = require('firebase-admin/auth');
const guard = require('./guard');
const { esc } = require('./project-brief');
const outreach = require('./outreach');

const MAX_FAILS = 3;                                   // refused accounts per hour
const LOCKS = [15 * 60000, guard.HOUR, guard.DAY];     // gets longer each time

async function strike(db, ip) {
  const ref = db.collection('securityLocks').doc(crypto.createHash('sha256').update(ip).digest('hex').slice(0, 32));
  return db.runTransaction(async function (tx) {
    const snap = await tx.get(ref);
    const d = (snap.exists && snap.data()) || {};
    const now = Date.now();
    if (d.until > now) return d.until - now;
    let fails = now - (d.since || 0) < guard.HOUR ? (d.fails || 0) + 1 : 1;
    const since = fails === 1 ? now : d.since;
    let strikes = d.strikes || 0, until = 0;
    if (fails >= MAX_FAILS) { until = now + LOCKS[Math.min(strikes, LOCKS.length - 1)]; strikes++; fails = 0; }
    tx.set(ref, { fails: fails, since: since, strikes: strikes, until: until });
    return until ? until - now : 0;
  });
}

async function alert(subject, rows) {
  if (!process.env.GMAIL_USER) return;
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_PASS } });
  await t.sendMail({
    from: '"Admin Security" <' + process.env.GMAIL_USER + '>', to: process.env.ALERT_EMAIL || process.env.GMAIL_USER, subject: subject,
    priority: 'high',
    html: '<div style="font-family:sans-serif;max-width:520px;margin:auto;background:#0b1a2b;padding:24px;border-radius:14px;color:#e2f6ff">' +
      '<h2 style="margin:0 0 14px;color:#5eead4">' + esc(subject) + '</h2>' +
      rows.map(function (r) { return '<p style="margin:6px 0"><b style="color:#7ec8e3">' + r[0] + ':</b> ' + esc(r[1]) + '</p>'; }).join('') + '</div>',
  });
}

module.exports = async function adminGuard(req, res, getDB) {
  res.setHeader('Cache-Control', 'no-store');
  const ip = guard.clientIp(req);
  if (!guard.underLocal('login|' + ip, 20, 10 * 60000)) return res.status(429).json({ error: 'Too many attempts' });
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  let user, db;
  try { db = getDB(); user = m && await getAuth().verifyIdToken(m[1]); } catch (e) { user = null; }
  if (!user) return res.status(401).json({ error: 'Sign-in required' });

  /* the website's background guest accounts are not sign-in attempts */
  if (user.firebase && user.firebase.sign_in_provider === 'anonymous') return res.status(200).json({ ok: false, lockSeconds: 0 });

  const owner = outreach.isOwnerAccount(user);
  let lockMs = 0;
  try {
    if (!owner) lockMs = await strike(db, ip);
    const city = String(req.headers['x-vercel-ip-city'] || 'unknown');
    const rows = [['Account', user.email || 'unknown'],
      ['Place', (city + ', ' + (req.headers['x-vercel-ip-country'] || 'unknown')).replace(/%20/g, ' ')],
      ['IP address', ip], ['Device', String(req.headers['user-agent'] || 'unknown').slice(0, 200)],
      ['Time', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' }) + ' IST']];
    if (await guard.under(getDB, owner ? 'alert-in' : 'alert-refused', owner ? 10 : 5, owner ? guard.DAY : guard.HOUR)) {
      await alert(owner ? 'Admin dashboard sign-in' : 'Blocked: someone tried to open your admin dashboard',
        owner ? rows.concat([['Not you?', 'Change your Google password now and sign out other devices.']]) : rows);
    }
  } catch (e) {
    console.error('[admin-guard]', e && e.message);
  }
  return res.status(200).json({ ok: owner, lockSeconds: Math.ceil(lockMs / 1000) });
};
