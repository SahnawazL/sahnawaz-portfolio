// Abuse protection for the public forms. Files in /lib don't count against
// Vercel's function limit.
const crypto = require('crypto');

const HOUR = 3600000, DAY = 24 * HOUR;
const memory = new Map();

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}

/* Counter in this server instance: free and instant. */
function underLocal(key, max, windowMs) {
  const slot = key + '|' + Math.floor(Date.now() / windowMs);
  const n = (memory.get(slot) || 0) + 1;
  if (memory.size > 5000) memory.clear();
  memory.set(slot, n);
  return n <= max;
}

/* Counter in Firestore, shared by every instance. If Firestore is slow or
   down, the local counter above still applies and the form keeps working. */
async function under(getDB, key, max, windowMs) {
  if (!underLocal(key, max, windowMs)) return false;
  let timer;
  try {
    const id = crypto.createHash('sha256').update(key + '|' + Math.floor(Date.now() / windowMs)).digest('hex').slice(0, 32);
    const db = getDB();
    const ref = db.collection('rateLimits').doc(id);
    const work = db.runTransaction(async function (tx) {
      const snap = await tx.get(ref);
      const n = snap.exists ? snap.data().n || 0 : 0;
      if (n >= max) return false;
      tx.set(ref, { n: n + 1, expiresAt: new Date(Date.now() + windowMs) });
      return true;
    });
    work.catch(function () {});
    return await Promise.race([work, new Promise(function (r) { timer = setTimeout(r, 2500, true); })]);
  } catch (e) {
    console.warn('[guard] limit check failed:', e && e.message);
    return true;
  } finally {
    clearTimeout(timer);
  }
}

/* A confirmation goes to an address a stranger typed, so it is capped per
   address and per day overall. The request itself still reaches the owner. */
async function mayConfirm(getDB, email) {
  return (await under(getDB, 'to|' + email.toLowerCase(), 5, DAY)) &&
    (await under(getDB, 'confirmations', 200, DAY));
}

/* one line of plain text, or '' when it is missing, not text, or too long */
function line(v, max) {
  if (typeof v !== 'string') return '';
  const s = v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  return s.length <= max ? s : '';
}

/* exactly one plain address: no commas, brackets or second recipient */
function isEmail(v) {
  return typeof v === 'string' && v.length <= 200 && /^[^\s@<>()"',;:\\]+@[^\s@<>()"',;:\\]+\.[^\s@<>()"',;:\\.]{2,}$/.test(v);
}

/* used only on the copy sent to the typed address, so it can't carry a link */
function noLinks(v) {
  return String(v).replace(/(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S+|[^\s@]+\.(?:com|net|org|in|io|co|xyz|info|ru|me|ly|app|link|top|site|online|shop|click|biz|live|dev|ai)\b\S*/gi, '[link removed]');
}

module.exports = { HOUR, DAY, clientIp, under, underLocal, mayConfirm, line, isEmail, noLinks };
