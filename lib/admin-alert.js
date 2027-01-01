// The admin sign-in alert email. Tables and inline styles only, so mail apps
// show it properly. Every value shown is real and escaped.
const crypto = require('crypto');
const { esc } = require('./project-brief');
const guard = require('./guard');

const SITE = 'https://sahnawaz-portfolio.vercel.app';
const MONO = "'SFMono-Regular',Consolas,'Courier New',monospace";

function when(ms) {
  return new Date(ms).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }) + ' IST';
}
function header(req, name) {
  const v = String(req.headers[name] || '');
  try { return decodeURIComponent(v); } catch (e) { return v; }
}
function device(ua) {
  const pick = function (list) { for (const [re, label] of list) { const m = re.exec(ua); if (m) return label + (m[1] ? ' ' + m[1].replace(/_/g, '.') : ''); } return 'Unknown'; };
  return {
    // Chrome on Android reports a fixed "Android 10", so no version is shown for it
    os: pick([[/Android/, 'Android'], [/iPhone OS (\d+_\d+)/, 'iOS'], [/iPad/, 'iPadOS'], [/Windows NT/, 'Windows'], [/Mac OS X/, 'macOS'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']]),
    browser: pick([[/Edg[A]?\/(\d+)/, 'Microsoft Edge'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/OPR\/(\d+)/, 'Opera'], [/Firefox\/(\d+)/, 'Firefox'], [/CriOS\/(\d+)/, 'Chrome'], [/Chrome\/(\d+)/, 'Chrome'], [/Version\/(\d+).*Safari/, 'Safari']]),
    type: /iPad|Tablet/.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/.test(ua) ? 'Mobile phone' : 'Desktop / laptop',
  };
}

function rows(list) {
  return list.map(function (r) {
    const cell = 'padding:6px 0;border-bottom:1px solid #16304a;vertical-align:top;';
    return '<tr><td width="34%" style="' + cell + 'padding-right:8px;font:700 10px/1.7 ' + MONO + ';color:#5b88a8;text-transform:uppercase">' + esc(r[0]) + '</td>' +
      '<td style="' + cell + 'font:12px/1.5 ' + MONO + ';color:#e2f6ff;word-break:break-word;overflow-wrap:anywhere">' + esc(r[1]) + '</td></tr>';
  }).join('');
}
function section(title, accent, inner) {
  return '<tr><td style="padding:0 8px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c1e33;border:1px solid #1b3a58;border-radius:12px"><tr><td style="padding:10px 11px 6px">' +
    '<div style="font:700 11px ' + MONO + ';letter-spacing:1px;color:' + accent + ';text-transform:uppercase;padding-bottom:4px">&#9656; ' + title + '</div>' + inner + '</td></tr></table></td></tr>';
}
const table = function (list) { return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed">' + rows(list) + '</table>'; };
const para = function (t) { return '<p style="margin:0 0 6px;font:13px/1.5 Arial,sans-serif;color:#a9c6db">' + t + '</p>'; };
function button(label, url, solid) {
  return '<a href="' + url + '" style="display:block;margin:0 0 8px;padding:11px;border-radius:40px;text-align:center;text-decoration:none;font:700 13px Arial,sans-serif;' +
    (solid ? 'background:#2dd4bf;color:#04121a' : 'border:1px solid #2b5578;color:#cfeaff') + '">' + label + '</a>';
}

/* info = { owner, user, req, ip, fails, maxFails, lockMs } */
module.exports = function adminAlert(info) {
  const { owner, user, req, ip } = info;
  const ua = String(req.headers['user-agent'] || '').slice(0, 220), d = device(ua);
  const now = Date.now();
  /* sent by the signing-in browser itself; one short line each */
  const hint = (req.body && req.body.device) || {};
  const model = guard.line(hint.model, 60), version = guard.line(hint.version, 20).split('.')[0];
  if (d.os === 'Android' && hint.platform === 'Android' && /^\d+$/.test(version)) d.os = 'Android ' + version;
  const id = 'SEC-' + now.toString(36).toUpperCase().slice(-6) + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
  const city = header(req, 'x-vercel-ip-city'), region = header(req, 'x-vercel-ip-country-region'), country = header(req, 'x-vercel-ip-country');
  const place = [city, region, country].filter(Boolean).join(', ') || 'Not available';
  const lat = header(req, 'x-vercel-ip-latitude'), lon = header(req, 'x-vercel-ip-longitude');
  const provider = (user.firebase && user.firebase.sign_in_provider) === 'google.com' ? 'Google OAuth 2.0' : 'Other';
  const locked = info.lockMs > 0;
  const accent = owner ? '#2dd4bf' : '#fb7185';
  const badge = owner ? '&#10003; ACCESS GRANTED' : '&#10005; ACCESS DENIED';
  const title = owner ? 'Admin dashboard sign-in' : 'Blocked: someone tried to open your admin dashboard';
  const summary = owner
    ? 'Your owner account signed in to the admin dashboard. The sign-in token was verified on the server and the account matched the single authorised owner.'
    : 'A Google account that is not the owner tried to open your admin dashboard. The server checked its sign-in token, refused access and recorded the attempt. The dashboard&#39;s data stayed closed to it.';
  const maps = lat && lon ? 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lon) : '';

  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>' +
    '<body style="margin:0;padding:0;background:#050d18">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + esc((owner ? 'Verified sign-in' : 'Refused attempt') + ' from ' + place + ' on ' + d.os) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050d18"><tr><td align="center" style="padding:0">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#081626;border-radius:14px">' +
    '<tr><td style="padding:12px 12px 10px;border-top:3px solid ' + accent + ';border-radius:14px 14px 0 0">' +
    '<div style="font:700 9px ' + MONO + ';letter-spacing:1px;color:#5b88a8">BYTEWITHSAHNAWAZ // SECURITY OPERATIONS</div>' +
    '<h1 style="margin:7px 0 9px;font:700 17px/1.35 Arial,sans-serif;color:#ffffff">' + title + '</h1>' +
    '<span style="display:inline-block;padding:4px 10px;border-radius:30px;border:1px solid ' + accent + ';font:700 10px ' + MONO + ';letter-spacing:1px;color:' + accent + '">' + badge + '</span>' +
    '<div style="padding-top:8px;font:11px/1.5 ' + MONO + ';color:#7ea4bf">EVENT ' + id + '<br>' + when(now) + '</div></td></tr>' +
    section('Summary', accent, para(summary)) +
    section('Identity', '#38bdf8', table([
      ['Account', user.email || 'unknown'], ['Name', user.name || 'Not provided'], ['Sign-in method', provider],
      ['Email verified', user.email_verified ? 'Yes' : 'No'], ['Authenticated at', user.auth_time ? when(user.auth_time * 1000) : 'Not available']])) +
    section('Network trace', '#a78bfa', table([
      ['IP address', ip], ['Approximate location', place],
      ['Coordinates (from IP)', lat && lon ? lat + ', ' + lon : 'Not available'],
      ['Network time zone', header(req, 'x-vercel-ip-timezone') || 'Not available']]) +
      (maps ? '<div style="padding:10px 0 4px"><a href="' + maps + '" style="font:700 13px Arial,sans-serif;color:#a78bfa">View area on map &#8594;</a></div>' : '') +
      '<div style="font:12px/1.5 Arial,sans-serif;color:#5b88a8;padding:4px 0">Location comes from the IP address and can be a nearby city, especially on mobile data or a VPN.</div>') +
    section('Device', '#fbbf24', table([
      ['Device type', d.type], ['Model', model || 'Not shared by this browser'], ['Operating system', d.os], ['Browser', d.browser], ['Language', String(req.headers['accept-language'] || 'Not available').split(',')[0]]])) +
    section('Response taken', accent, table(owner
      ? [['Decision', 'Allowed: verified owner'], ['Session protection', 'Signs out after 30 minutes without activity'], ['Refused-attempt counter', 'Cleared on this device']]
      : [['Decision', 'Refused and signed out'], ['Refused attempts', locked ? 'Limit of ' + info.maxFails + ' reached' : info.fails + ' of ' + info.maxFails + ' this hour'],
        ['Lockout', locked ? 'Active for ' + Math.ceil(info.lockMs / 60000) + ' minutes' : 'Starts at attempt ' + info.maxFails + ' (15 minutes, then 1 hour, then 24 hours)']])) +
    section('Active defence layers', '#38bdf8',
      para('<b style="color:#e2f6ff">1. Server token verification.</b> Every sign-in token is checked with Firebase before it is trusted.') +
      para('<b style="color:#e2f6ff">2. Database rules.</b> Private dashboard data is readable only by the verified owner account, whatever the browser shows.') +
      para('<b style="color:#e2f6ff">3. Progressive lockout.</b> Repeated refused accounts are locked out for longer each time.') +
      para('<b style="color:#e2f6ff">4. Live alerting and idle sign-out.</b> Sign-ins are reported by email, and an unused session closes itself.')) +
    section(owner ? 'Was this not you?' : 'What you should do', '#fb7185',
      para(owner ? 'If you did not sign in, act now: change your Google password, sign out other devices and make sure 2-step verification is on.'
        : 'No action is needed if you recognise this device, for example if you tried another account. If you don&#39;t recognise it, check your Google account security.') +
      button('Run Google Security Checkup', 'https://myaccount.google.com/security-checkup', true) + button('Open admin dashboard', SITE + '/admin.html', false)) +
    '<tr><td style="padding:2px 12px 14px;font:11px/1.7 ' + MONO + ';color:#4a6f8c;text-align:center">Automated security notice &#183; ' + id + '<br>Generated by your portfolio&#39;s admin guard</td></tr>' +
    '</table></td></tr></table></body></html>';

  const text = [title, 'Event ' + id + ' - ' + when(now), 'Account: ' + (user.email || 'unknown'), 'IP: ' + ip, 'Place: ' + place, 'Device: ' + d.type + ', ' + d.os + ', ' + d.browser,
    'Security checkup: https://myaccount.google.com/security-checkup'].join('\n');
  return { subject: title, html: html, text: text };
};
