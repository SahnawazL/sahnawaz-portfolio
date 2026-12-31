// Publishes firestore.rules through the Firebase Rules API.
// Firebase checks the file compiles first, so a broken file changes nothing.
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';

const sa = JSON.parse(process.env.SA_JSON || '{}');
const project = sa.project_id;
if (!project) { console.error('::error::FIREBASE_SERVICE_ACCOUNT is missing or is not valid JSON'); process.exit(1); }

const b64 = v => Buffer.from(v).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({
  iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase',
}))}`;
const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key.replace(/\\n/g, '\n')).toString('base64url');
const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${signature}`,
});
const { access_token: token } = await tokenRes.json();
if (!token) { console.error('::error::Google refused the service account key'); process.exit(1); }

const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const api = 'https://firebaserules.googleapis.com/v1';
const lines = s => s.split('\n').map(l => l.trim()).filter(Boolean);
const content = readFileSync('firestore.rules', 'utf8');

const made = await fetch(`${api}/projects/${project}/rulesets`, {
  method: 'POST', headers,
  body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content }] } }),
});
if (!made.ok) throw new Error(`firestore.rules was not accepted (${made.status}): ${(await made.text()).slice(0, 300)}`);
const { name: rulesetName } = await made.json();

const name = `projects/${project}/releases/cloud.firestore`;
const before = await fetch(`${api}/${name}`, { headers });
const previous = before.ok ? (await before.json()).rulesetName : 'none';
const released = before.ok
  ? await fetch(`${api}/${name}`, { method: 'PATCH', headers, body: JSON.stringify({ release: { name, rulesetName } }) })
  : await fetch(`${api}/projects/${project}/releases`, { method: 'POST', headers, body: JSON.stringify({ name, rulesetName }) });
if (!released.ok) throw new Error(`Rules were not released (${released.status}): ${(await released.text()).slice(0, 300)}`);
console.log(`Published firestore.rules. Previous version: ${previous}`);

// Say exactly which lines differ from what was live before
if (previous !== 'none') {
  const old = await fetch(`${api}/${previous}`, { headers });
  if (old.ok) {
    const was = lines((await old.json()).source.files[0].content), is = lines(content);
    was.filter(l => !is.includes(l)).forEach(l => console.log('removed: ' + l));
    is.filter(l => !was.includes(l)).forEach(l => console.log('added:   ' + l));
  }
}
