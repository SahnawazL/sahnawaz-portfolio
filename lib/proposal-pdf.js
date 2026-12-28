// Small PDF writer for outreach proposals (A4, built-in Helvetica fonts, no dependency)
const NAVY = '0.043 0.122 0.2', TEAL = '0.059 0.561 0.514', INK = '0.133 0.192 0.247', GREY = '0.45 0.51 0.57';

// The built-in fonts only know Latin characters
const latin = (s) => String(s || '').replace(/₹\s*/g, 'Rs. ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/[^\x20-\x7e\xa0-\xff]/g, '');
const pdfString = (s) => '(' + latin(s).replace(/[\\()]/g, '\\$&') + ')';

function wrap(s, size) {
  const max = Math.floor(495 / (size * 0.54)), lines = [];
  let line = '';
  for (let word of latin(s).split(/\s+/).filter(Boolean)) {
    while (word.length > max) { if (line) lines.push(line); line = ''; lines.push(word.slice(0, max)); word = word.slice(max); }
    if ((line + ' ' + word).trim().length > max) { lines.push(line); line = word; } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

module.exports = function proposalPdf({ name, date, features, time, price, audit, phone, site }) {
  const pages = [];
  let ops = [], y = 0;
  const rect = (x, ry, w, h, colour) => ops.push(colour + ' rg ' + x + ' ' + ry + ' ' + w + ' ' + h + ' re f');
  const put = (x, ty, s, size, colour, bold) => ops.push('BT /' + (bold ? 'B' : 'R') + ' ' + size + ' Tf ' + colour + ' rg ' + x + ' ' + ty + ' Td ' + pdfString(s) + ' Tj ET');
  const newPage = () => { if (ops.length) pages.push(ops.join('\n')); ops = []; y = 790; };
  const room = (h) => { if (y - h < 50) newPage(); };
  const text = (s, o = {}) => {
    const size = o.size || 11;
    wrap(s, size).forEach((line, i) => {
      room(size + 6);
      if (o.bullet && i === 0) rect(50, y + 2, 4, 4, TEAL);
      put(o.bullet ? 64 : 50, y, line, size, o.colour || INK, o.bold);
      y -= size + 6;
    });
  };
  const section = (title) => {
    room(66); y -= 10; put(50, y, title, 15, NAVY, true);
    rect(50, y - 8, 495, 0.7, '0.83 0.87 0.89'); y -= 25;
  };

  newPage();
  rect(0, 700, 595, 142, NAVY); rect(0, 695, 595, 5, '0.078 0.722 0.651');
  put(50, 800, 'BYTEWITHSAHNAWAZ  -  WEBSITE PROPOSAL', 10, '0.37 0.92 0.83', true);
  const title = latin(name).slice(0, 60);
  put(50, 757, title, title.length > 32 ? 18 : 26, '1 1 1', true);
  put(50, 727, 'Prepared on ' + date, 11, '1 1 1');
  y = 668;

  section('The goal');
  text('A professional online presence for ' + name + ' that helps customers find you, understand what you offer and get in touch easily.');
  if (audit) {
    section('Your website today');
    text(audit.score + '/100', { size: 22, colour: TEAL, bold: true });
    y -= 4;
    audit.issues.forEach((i) => text(i, { bullet: true }));
    text('From our automated check of ' + audit.host + (audit.speedTested ? '' : ' (speed not tested)') + '.', { size: 9, colour: GREY });
  }
  section('What we will build');
  features.forEach((f) => text(f, { bullet: true }));
  section('How we work');
  ['We discuss your needs', 'You review the design', 'We build and test it', 'We launch and show you how to use it'].forEach((s) => text(s, { bullet: true }));
  if (time) { section('Timeline'); text(time, { size: 15, colour: TEAL, bold: true }); }
  if (price) { section('Investment'); text(price, { size: 15, colour: TEAL, bold: true }); }
  section('Next step');
  text('Reply to confirm, or message us on WhatsApp to adjust anything.');
  y -= 4;
  room(68);   // keep the signature together
  text('Sahnawaz Ahmed Laskar', { bold: true });
  ['Web Developer & UI Designer', phone, site].forEach((s) => text(s));
  pages.push(ops.join('\n'));

  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids = [];
  pages.forEach((stream) => {
    const n = objects.length + 1;
    kids.push(n + ' 0 R');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ' + (n + 1) + ' 0 R >>',
      '<< /Length ' + Buffer.byteLength(stream, 'latin1') + ' >>\nstream\n' + stream + '\nendstream');
  });
  objects[1] = '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids.join(' ') + '] >>';
  let out = '%PDF-1.4\n';
  const at = objects.map((o, i) => { const pos = Buffer.byteLength(out, 'latin1'); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return pos; });
  const xref = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n' + at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return Buffer.from(out, 'latin1');
};
