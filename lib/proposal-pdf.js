// Designed proposal PDF (A4, built-in fonts, no dependency): dark "glass" pages with clickable contacts
const W = 595, H = 842, M = 44, FULL = W - M * 2;
const WHITE = '1 1 1', SOFT = '0.80 0.86 0.93', MUTED = '0.55 0.65 0.76', MINT = '0.37 0.92 0.83', TEAL = '0.06 0.62 0.55', BLUE = '0.15 0.39 0.92';

// The built-in fonts only know Latin characters
const latin = (s) => String(s || '').replace(/₹\s*/g, 'Rs. ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/[^\x20-\x7e\xa0-\xff]/g, '');
const pdfString = (s) => '(' + latin(s).replace(/[\\()]/g, '\\$&') + ')';

function wrap(s, size, width) {
  const max = Math.max(8, Math.floor(width / (size * 0.52))), lines = [];
  let line = '';
  for (let word of latin(s).split(/\s+/).filter(Boolean)) {
    while (word.length > max) { if (line) lines.push(line); line = ''; lines.push(word.slice(0, max)); word = word.slice(max); }
    if ((line + ' ' + word).trim().length > max) { lines.push(line); line = word; } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

// What each kind of feature does. A feature the owner typed themselves is shown as written
const ABOUT = [
  [/admin|dashboard/i, 'Change prices, photos and notices yourself, and see every enquiry in one place.'],
  [/qr/i, 'Visitors scan a code and see your menu on their own phone.'],
  [/menu/i, 'Your dishes and prices, easy to read on any phone and easy to update.'],
  [/order/i, 'Customers choose items and send the order to you directly.'],
  [/table|room|appointment/i, 'Customers request a date and time online, and you confirm it.'],
  [/admission/i, 'Parents send admission enquiries online at any hour.'],
  [/notice|result/i, 'Publish notices and results that families can check from home.'],
  [/fee/i, 'Fee details in one clear, always current place.'],
  [/catalogue|product/i, 'Show your products with photos, prices and availability.'],
  [/offer/i, 'Announce new arrivals and offers in a few taps.'],
  [/doctor|timing/i, 'Patients see who is available and when.'],
  [/gallery|photo/i, 'Let people see your place before they visit.'],
  [/enquir|service/i, 'Explain what you offer and receive questions directly.'],
  [/whatsapp/i, 'One tap opens a chat with you.'],
  [/mobile|app/i, 'Fast and comfortable to use on every phone.'],
  [/google|search|seo/i, 'Set up so people can find you when they search.'],
  [/brand|logo/i, 'A consistent logo, colours and style everywhere.']
];

// Who the proposal is for: [their people, what going online does for them]
const WHY = {
  Restaurant: ['diners', ['See the menu and prices before visiting', 'Order or ask for a table without waiting on a call', 'Find your location and timings in seconds']],
  Hotel: ['travellers', ['Look at rooms and photos before deciding', 'Send booking enquiries to you directly', 'Find directions and contact details quickly']],
  School: ['parents and students', ['Check admission details and fees from home', 'Read notices and results in one trusted place', 'Send enquiries at any time of day']],
  Shop: ['shoppers', ['See what you sell before they travel', 'Ask about an item or order on WhatsApp', 'Hear about new stock and offers']],
  Clinic: ['patients', ['Check doctor timings without phoning', 'Request an appointment at a convenient time', 'Find your address and contact details quickly']],
  'Other business': ['customers', ['Understand what you offer at a glance', 'Contact you in one tap', 'Find you when they search online']]
};

module.exports = function proposalPdf({ name, type, date, features, time, price, audit, phone, site }) {
  const [people, gains] = WHY[type] || WHY['Other business'];
  const whatsapp = 'https://wa.me/' + String(phone).replace(/\D/g, '');
  const pages = [];
  let ops, links, y;

  const path = (x, b, w, h, r) => {
    const k = r * 0.5523, R = x + w, T = b + h;
    return `${x + r} ${b} m ${R - r} ${b} l ${R - r + k} ${b} ${R} ${b + r - k} ${R} ${b + r} c ${R} ${T - r} l ${R} ${T - r + k} ${R - r + k} ${T} ${R - r} ${T} c ` +
      `${x + r} ${T} l ${x + r - k} ${T} ${x} ${T - r + k} ${x} ${T - r} c ${x} ${b + r} l ${x} ${b + r - k} ${x + r - k} ${b} ${x + r} ${b} c h`;
  };
  const fill = (x, b, w, h, r, colour, alpha = 'A10') => ops.push(`q /${alpha} gs ${colour} rg ${path(x, b, w, h, r)} f Q`);
  const stroke = (x, b, w, h, r, colour, alpha = 'A25') => ops.push(`q /${alpha} gs ${colour} RG 0.8 w ${path(x, b, w, h, r)} S Q`);
  const glass = (x, b, w, h, r = 14) => { fill(x, b, w, h, r, WHITE, 'A06'); stroke(x, b, w, h, r, WHITE, 'A15'); };
  const put = (x, ty, s, size, colour, font = 'R', spacing = 0) =>
    ops.push(`BT /${font} ${size} Tf ${spacing} Tc ${colour} rg ${x} ${ty} Td ${pdfString(s)} Tj ET`);
  const lines = (x, ty, s, size, width, colour, font, lead = size + 5) => {
    const all = wrap(s, size, width);
    all.forEach((l, i) => put(x, ty - i * lead, l, size, colour, font));
    return ty - all.length * lead;
  };
  const link = (x, b, w, h, url) => links.push(`<< /Type /Annot /Subtype /Link /Rect [${x} ${b} ${x + w} ${b + h}] /Border [0 0 0] /A << /S /URI /URI ${pdfString(url)} >> >>`);
  const bar = (x, b, w) => { fill(x, b, w * 0.62, 3, 1.5, MINT, 'A100'); fill(x + w * 0.62, b, w * 0.38, 3, 1.5, BLUE, 'A100'); };

  // Gradient background with two soft glows
  const background = () => {
    const from = [0.063, 0.161, 0.29], to = [0.024, 0.11, 0.118], steps = 120;
    for (let i = 0; i < steps; i++) {
      const c = from.map((v, n) => (v + (to[n] - v) * i / (steps - 1)).toFixed(3)).join(' ');
      ops.push(`${c} rg 0 ${(H - (i + 1) * H / steps).toFixed(2)} ${W} ${(H / steps + 0.6).toFixed(2)} re f`);
    }
    [[W - 40, H - 90, 210, BLUE], [30, 90, 190, TEAL]].forEach(([cx, cy, size, colour]) => {
      for (let r = size; r > 20; r -= 14) fill(cx - r, cy - r, r * 2, r * 2, r, colour, 'A02');
    });
  };
  const finish = () => { if (ops) pages.push({ stream: ops.join('\n'), links }); };
  const page = () => {
    finish(); ops = []; links = []; background();
    if (pages.length) {
      put(M, 808, 'BYTEWITHSAHNAWAZ', 8, MINT, 'B', 2);
      put(W - M - 150, 808, latin(name).slice(0, 34), 8, MUTED, 'R');
      put(M, 26, phone + '  |  ' + site, 8, MUTED, 'R');
      put(W - M - 30, 26, String(pages.length + 1), 8, MUTED, 'B');
    }
    y = 772;
  };
  const room = (h) => { if (y - h < 50) page(); };
  const heading = (small, title, keep = 80) => {
    room(70 + keep);
    put(M, y, small.toUpperCase(), 8, MINT, 'B', 2);
    put(M, y - 27, title, 22, WHITE, 'S');
    bar(M, y - 40, 52);
    y -= 66;
  };

  // ── Cover ──
  page();
  put(M, 786, 'BYTEWITHSAHNAWAZ', 12, WHITE, 'B', 3);
  put(M, 770, 'WEBSITES  |  APPS  |  BRANDING', 8, MINT, 'B', 2);
  glass(M, 250, FULL, 410, 24);
  put(M + 32, 610, 'DIGITAL GROWTH PROPOSAL', 10, MINT, 'B', 3);
  bar(M + 32, 594, 70);
  put(M + 32, 552, 'Prepared exclusively for', 12, SOFT, 'I');
  let size = 38;
  while (size > 20 && wrap(name, size, FULL - 64).length > 2) size -= 2;
  const after = lines(M + 32, 552 - size - 8, latin(name).slice(0, 90), size, FULL - 64, WHITE, 'S', size + 6);
  lines(M + 32, after - 12, 'A smart, modern website built around your ' + people + ', with a dashboard that keeps you in control.', 12, FULL - 90, SOFT, 'R', 18);
  put(M + 32, 296, 'PREPARED ON', 7, MUTED, 'B', 1.5); put(M + 32, 280, date, 11, WHITE, 'B');
  put(M + 270, 296, 'PREPARED BY', 7, MUTED, 'B', 1.5); put(M + 270, 280, 'Sahnawaz Ahmed Laskar', 11, WHITE, 'B');
  glass(M, 90, FULL, 112, 18);
  put(M + 26, 170, 'Web Developer & UI Designer', 11, SOFT, 'R');
  put(M + 26, 146, phone, 16, WHITE, 'B'); link(M + 26, 140, 160, 22, whatsapp);
  put(M + 26, 120, site, 11, MINT, 'R'); link(M + 26, 114, 220, 18, 'https://' + site);

  // ── The opportunity, then today's website if it was checked ──
  page();
  heading('The opportunity', 'Why being online matters');
  y = lines(M, y, 'Many ' + people + ' look on their phone before they decide. A clear, fast website gives ' + name + ' a place to answer them, at any hour.', 11.5, FULL, SOFT, 'R', 18) - 14;
  gains.forEach((gain, i) => {
    room(52);
    glass(M, y - 40, FULL, 46, 12);
    fill(M + 14, y - 28, 22, 22, 11, TEAL, 'A100');
    put(M + 22, y - 21, String(i + 1), 10, WHITE, 'B');
    put(M + 50, y - 21, gain, 11.5, WHITE, 'R');
    y -= 54;
  });
  if (audit) {
    y -= 14;
    heading('Your website today', 'What our check found', 110);
    const colour = audit.score >= 85 ? '0.29 0.87 0.50' : audit.score >= 65 ? '0.98 0.75 0.14' : '0.98 0.57 0.24';
    put(M, y - 14, audit.score + '/100', 30, colour, 'B');
    put(M + 130, y - 8, latin(audit.host).slice(0, 55), 10, SOFT, 'R');
    fill(M + 130, y - 24, 300, 7, 3.5, WHITE, 'A15');
    fill(M + 130, y - 24, Math.max(7, 3 * audit.score), 7, 3.5, colour, 'A100');
    y -= 50;
    audit.issues.forEach((issue) => {
      const rows = wrap(issue, 10.5, FULL - 40);
      room(rows.length * 15 + 8);
      fill(M + 2, y + 1, 6, 6, 3, colour, 'A100');
      rows.forEach((l) => { put(M + 18, y, l, 10.5, SOFT, 'R'); y -= 15; });
      y -= 6;
    });
    put(M, y, 'From our automated check' + (audit.speedTested ? '' : ' (speed not tested)') + '.', 8.5, MUTED, 'I');
    y -= 20;
  }

  // ── Features as cards, two to a row ──
  y -= 14;
  heading('The solution', 'What we will build for you', 110);
  const card = (FULL - 12) / 2;
  for (let i = 0; i < features.length; i += 2) {
    const row = features.slice(i, i + 2).map((f) => ({
      title: wrap(f, 11.5, card - 36),
      about: wrap((ABOUT.find(([match]) => match.test(f)) || [])[1] || '', 9.5, card - 30)
    }));
    const height = Math.max(...row.map((c) => 30 + c.title.length * 15 + c.about.length * 13));
    room(height + 12);
    row.forEach((c, n) => {
      const x = M + n * (card + 12);
      glass(x, y - height, card, height, 14);
      fill(x + 15, y - 12, 26, 3, 1.5, n ? BLUE : MINT, 'A100');
      let ty = y - 31;
      c.title.forEach((l) => { put(x + 15, ty, l, 11.5, WHITE, 'B'); ty -= 15; });
      ty -= 2;
      c.about.forEach((l) => { put(x + 15, ty, l, 9.5, MUTED, 'R'); ty -= 13; });
    });
    y -= height + 12;
  }

  // ── Process ──
  y -= 20;
  const steps = [['Discuss', 'We listen to your needs and agree on the pages and features.'],
    ['Design', 'You see the design and ask for changes before we build.'],
    ['Build and test', 'We develop it and check it on phones and computers.'],
    ['Launch and handover', 'We put it online and show you how to use your dashboard.']];
  heading('How we work', 'Four clear steps', steps.length * 46);
  steps.forEach(([title, about], i) => {
    room(46);
    if (i < steps.length - 1) fill(M + 12.5, y - 36, 1, 34, 0, MINT, 'A25');
    fill(M, y - 8, 26, 26, 13, i % 2 ? BLUE : TEAL, 'A100');
    put(M + 10, y + 1, String(i + 1), 10, WHITE, 'B');
    put(M + 42, y + 7, title, 12, WHITE, 'B');
    put(M + 42, y - 9, about, 10, MUTED, 'R');
    y -= 46;
  });

  // ── Timeline and price (only what the owner filled in) ──
  const facts = [['TIMELINE', time], ['INVESTMENT', price]].filter((f) => f[1]);
  if (facts.length) {
    const width = facts.length === 2 ? card : FULL;
    const wrapped = facts.map((f) => wrap(f[1], 17, width - 32));
    const height = 42 + Math.max(...wrapped.map((w) => w.length)) * 21;
    room(height + 20); y -= 8;
    facts.forEach(([label], n) => {
      const x = M + n * (card + 12);
      glass(x, y - height, width, height, 14);
      put(x + 16, y - 22, label, 8, MINT, 'B', 2);
      wrapped[n].forEach((l, i) => put(x + 16, y - 46 - i * 21, l, 17, WHITE, 'B'));
    });
    y -= height + 14;
  }

  // ── Next step: kept together ──
  room(150); y -= 8;
  glass(M, y - 134, FULL, 134, 20);
  put(M + 24, y - 34, 'Ready when you are', 19, WHITE, 'S');
  put(M + 24, y - 55, 'Reply to our email, or message us on WhatsApp to adjust anything.', 10.5, SOFT, 'R');
  [['Chat on WhatsApp', whatsapp, TEAL, M + 24], ['View our work', 'https://' + site, BLUE, M + 204]].forEach(([label, url, colour, x]) => {
    fill(x, y - 101, 168, 30, 15, colour, 'A100');
    put(x + 84 - label.length * 2.9, y - 90, label, 10.5, WHITE, 'B');
    link(x, y - 101, 168, 30, url);
  });
  put(M + 24, y - 121, 'Sahnawaz Ahmed Laskar  |  ' + phone, 9, MUTED, 'R');
  finish();

  // ── File ──
  const fonts = [['R', 'Helvetica'], ['B', 'Helvetica-Bold'], ['S', 'Times-Bold'], ['I', 'Times-Italic']];
  const alphas = [2, 6, 10, 15, 25, 100];
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', ''];
  const resources = '<< /Font << ' + fonts.map(([key, base]) => {
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /' + base + ' /Encoding /WinAnsiEncoding >>');
    return '/' + key + ' ' + objects.length + ' 0 R';
  }).join(' ') + ' >> /ExtGState << ' + alphas.map((a) => '/A' + String(a).padStart(2, '0') + ' << /ca ' + a / 100 + ' /CA ' + a / 100 + ' >>').join(' ') + ' >> >>';
  const kids = [];
  pages.forEach((p) => {
    const n = objects.length + 1;
    kids.push(n + ' 0 R');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources ' + resources + ' /Contents ' + (n + 1) + ' 0 R' +
      (p.links.length ? ' /Annots [' + p.links.join(' ') + ']' : '') + ' >>',
      '<< /Length ' + Buffer.byteLength(p.stream, 'latin1') + ' >>\nstream\n' + p.stream + '\nendstream');
  });
  objects[1] = '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids.join(' ') + '] >>';
  let out = '%PDF-1.4\n';
  const at = objects.map((o, i) => { const pos = Buffer.byteLength(out, 'latin1'); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return pos; });
  const xref = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n' + at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return Buffer.from(out, 'latin1');
};
