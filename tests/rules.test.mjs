// Runs against the local emulator only, never the real database
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const rules = readFileSync('firestore.rules', 'utf8');
// publishing the placeholder would lock the owner out, so stop here
if (rules.includes('OWNER_EMAIL_HERE')) {
  console.error('::error::Replace OWNER_EMAIL_HERE in firestore.rules with the owner address. Nothing was published.');
  process.exit(1);
}
// the owner is whoever the rules name, so no address is repeated here
const ownerEmail = rules.match(/token\.email\s*==\s*'([^']+)'/)[1];

const env = await initializeTestEnvironment({
  projectId: 'demo-portfolio',
  firestore: { rules, host: '127.0.0.1', port: 8080 },
});
await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await db.doc('messages/m1').set({ message: 'hi' });
  await db.doc('callbacks/c1').set({ phone: '1' });
  await db.doc('outreach/o1').set({ name: 'x' });
  await db.doc('shipEvents/s1').set({ timestamp: 1 });
});

const FV = firebase.firestore.FieldValue;
const guest = env.authenticatedContext('g1', {}).firestore();
const other = env.authenticatedContext('g2', {}).firestore();
const owner = env.authenticatedContext('a1', { email: ownerEmail, email_verified: true }).firestore();
const nobody = env.unauthenticatedContext().firestore();
const google = uid => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com', identities: { 'google.com': [uid] } } }).firestore();
const member = google('u1');
const member2 = google('u2');
const pic = 'https://lh3.googleusercontent.com/a/ACg8ocK-abc_123=s96-c';
const bad = 'x" onerror="alert(1)';

let failed = 0;
const check = async (name, run) => {
  try { await run(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); }
};
const yes = (name, p) => check(name, () => assertSucceeds(p()));
const no = (name, p) => check(name, () => assertFails(p()));

// What the website does
const review = { uid: 'u1', name: 'A', firstName: 'A', avatar: pic, stars: 5, text: 'Great work here', verified: false, createdAt: FV.serverTimestamp() };
await yes('add a review', () => member.doc('reviews/u1').set(review));
await yes('anyone reads reviews', () => nobody.collection('reviews').orderBy('createdAt', 'desc').limit(20).get());
await yes('find own review', () => member.collection('reviews').where('uid', '==', 'u1').limit(1).get());
const like = (db, count, likedBy) => db.doc('projectLikes/mpj_a').set({ count, likedBy, name: 'A', updatedAt: FV.serverTimestamp() }, { merge: true });
await yes('first like', () => like(guest, 1, ['g1']));
await yes('second person likes', () => like(other, 2, ['g1', 'g2']));
await yes('unlike', () => like(other, 1, ['g1']));
await yes('anyone reads likes', () => nobody.collection('projectLikes').get());
await yes('save chat profile', () => guest.doc('chatHistory/g1').set({ uid: 'g1', name: '', email: '', avatar: '', updatedAt: FV.serverTimestamp() }, { merge: true }));
for (const role of ['user', 'bot']) {
  await yes('save ' + role + ' message', () => guest.collection('chatHistory/g1/messages').add({ role, content: 'x'.repeat(800), createdAt: FV.serverTimestamp(), time: new Date().toISOString() }));
}
await yes('load own chat', () => guest.collection('chatHistory/g1/messages').orderBy('createdAt', 'desc').limit(20).get());
await yes('count own chats', () => guest.collection('chatHistory/g1/messages').where('role', '==', 'user').get());
await yes('log resume download', () => guest.collection('resumeDownloads').add({ uid: 'g1', name: 'A', firstName: 'A', email: '', avatar: pic, downloadedAt: FV.serverTimestamp() }));
await yes('check own download', () => guest.collection('resumeDownloads').where('uid', '==', 'g1').limit(1).get());
await yes('save visitor record', () => guest.doc('visitors/g1').set({ uid: 'g1', type: 'guest', name: 'Guest', email: '', avatar: '', ua: 'UA', referrer: '', visits: FV.increment(1), lastSeen: FV.serverTimestamp() }, { merge: true }));
await yes('update visitor record', () => guest.doc('visitors/g1').set({ uid: 'g1', city: 'Silchar', ip: '1.1.1.1' }, { merge: true }));
await yes('update toast', () => nobody.collection('shipEvents').orderBy('timestamp', 'desc').limit(1).get());

// What the dashboard does
for (const name of ['reviews', 'resumeDownloads', 'projectLikes', 'callbacks', 'visitors', 'messages', 'chatHistory']) {
  await yes('owner reads ' + name, () => owner.collection(name).get());
}
await yes('owner reads a chat', () => owner.collection('chatHistory/g1/messages').get());

// What must be blocked
await no('guest review', () => guest.doc('reviews/g1').set({ ...review, uid: 'g1' }));
await no('second review', () => member.collection('reviews').add(review));
await no('rewrite own review', () => member.doc('reviews/u1').set({ ...review, stars: 1 }));
await no('verified without chatting', () => member2.doc('reviews/u2').set({ ...review, uid: 'u2', verified: true }));
await no('bad review picture', () => member2.doc('reviews/u2').set({ ...review, uid: 'u2', avatar: bad }));
await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('chatHistory/u2').set({ uid: 'u2' }));
await yes('verified after chatting', () => member2.doc('reviews/u2').set({ ...review, uid: 'u2', verified: true }));
await no('bad resume picture', () => guest.collection('resumeDownloads').add({ uid: 'g1', picture: bad }));
await no('review in another name', () => google('u3').doc('reviews/u3').set(review));
await no('direct inbox write', () => nobody.collection('messages').add({ message: 'spam' }));
await no('guest reads inbox', () => guest.collection('messages').get());
await no('guest reads callbacks', () => guest.collection('callbacks').get());
await no('guest reads visitors', () => guest.collection('visitors').get());
await no('guest reads another chat', () => other.collection('chatHistory/g1/messages').get());
await no('guest reads outreach leads', () => guest.collection('outreach').get());

await env.cleanup();
console.log('failures', failed);
process.exit(failed ? 1 : 0);
