#!/usr/bin/env node
/*
 * FormReady guide pages: builds one static, search-friendly page per question people
 * actually search for ("SSC photo size", "JEE Main application fee", "VTU CGPA to
 * percentage"...), straight from the data inside index.html. Run it after every change
 * to index.html so the guides never disagree with the tool:
 *
 *     node tools/make_pages.js
 *
 * Writes <slug>/index.html folders, guides/index.html, guides.css and sitemap.xml.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://getformready.in';
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// ---------- read the data arrays out of the page ----------
function grab(name) {
  const m = new RegExp('\\nconst ' + name + '=').exec(src);
  if (!m) throw new Error('data not found: ' + name);
  let i = m.index + m[0].length, d = 0, q = null;
  const start = i;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') { i++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '[' || c === '{' || c === '(') d++;
    else if (c === ']' || c === '}' || c === ')') { d--; if (d === 0) { i++; break } }
  }
  return src.slice(start, i);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext('const res=(fee,why,extra)=>({fee,why,extra});' +
  ['P', 'D', 'X', 'L', 'C', 'CF', 'FX', 'AF'].map(n => `var ${n}=${grab(n)};`).join('\n'), ctx);
const { P, D, X, L, C, CF, FX, AF } = ctx;

const checkedM = /checked on (\d{1,2} [A-Z][a-z]{2} \d{4})/.exec(src);
const CHECKED = checkedM ? checkedM[1] : '';
const now = new Date();
const YEAR = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();   // admission/exam cycle
const TODAY = now.toISOString().slice(0, 10);

// ---------- helpers ----------
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = h => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtD = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${d} ${MON[m - 1]} ${y}` };
const rng = (a, b) => { if (!a) return 'To be announced'; if (!b || b === a) return fmtD(a); const [ya] = a.split('-'), [yb] = b.split('-'); return ya === yb ? `${fmtD(a).replace(' ' + ya, '')} – ${fmtD(b)}` : `${fmtD(a)} – ${fmtD(b)}` };
const kb = p => p.mn ? `${p.mn}–${p.mx} KB` : `up to ${p.mx} KB`;
const inr = n => n === 0 ? 'Free' : '₹' + n.toLocaleString('en-IN');
const cap = (t, n = 158) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…';
const short = n => n.replace(/\s*\([^)]*\)/g, '').trim();
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// One record per exam, tying the data sets together.
const EXAMS = {
  upsc:   { slug: 'upsc', name: 'UPSC Civil Services', short: 'UPSC', grp: 'UPSC', fx: 'upsc', doc: 'upsc', presets: ['upsc-photo', 'upsc-sign'] },
  ssc:    { slug: 'ssc', name: 'SSC (CGL, CHSL, MTS, GD)', short: 'SSC', grp: 'SSC', fx: 'ssc', presets: ['ssc-photo', 'ssc-sign'] },
  bank:   { slug: 'ibps', name: 'IBPS, SBI and RBI bank exams', short: 'IBPS', fx: 'ibps', presets: ['ibps-photo', 'ibps-sign', 'ibps-thumb', 'ibps-decl'] },
  rrb:    { slug: 'rrb', name: 'Railways (RRB NTPC, ALP, Group D)', short: 'RRB', fx: 'rrb', doc: 'rrb', presets: ['rrb-sign'] },
  neet:   { slug: 'neet', name: 'NEET UG', short: 'NEET', fx: 'neet', doc: 'nta', presets: ['neet-photo', 'neet-post', 'neet-sign', 'neet-fing'] },
  jee:    { slug: 'jee-main', name: 'JEE Main', short: 'JEE Main', fx: 'jee', doc: 'nta', presets: ['neet-photo', 'neet-sign'] },
  cuet:   { slug: 'cuet', name: 'CUET UG', short: 'CUET', fx: 'cuet', doc: 'nta', presets: ['neet-photo', 'neet-sign'] },
  ugcnet: { slug: 'ugc-net', name: 'UGC NET', short: 'UGC NET', fx: 'ugcnet', doc: 'nta', presets: ['neet-photo', 'neet-sign'] },
  neetpg: { slug: 'neet-pg', name: 'NEET PG', short: 'NEET PG', fx: 'neetpg', doc: 'nbe', presets: ['nbe-photo', 'nbe-sign', 'nbe-thumb'] },
  gate:   { slug: 'gate', name: 'GATE', short: 'GATE', fx: 'gate', doc: 'gate', presets: ['gate-photo', 'gate-sign'] },
  cat:    { slug: 'cat', name: 'CAT (IIM)', short: 'CAT', fx: 'cat', doc: 'cat', presets: ['cat-photo', 'cat-sign'] },
  clat:   { slug: 'clat', name: 'CLAT', short: 'CLAT', fx: 'clat', doc: 'clat', presets: ['clat-photo', 'clat-sign'] },
  ctet:   { slug: 'ctet', name: 'CTET', short: 'CTET', fx: 'ctet', presets: ['ctet-photo', 'ctet-sign'] },
};
const VISA = {
  'v-us': ['us-visa-photo-size', 'US visa (DS-160)'], 'v-uk': ['uk-visa-photo-size', 'UK visa'],
  'v-ca': ['canada-visa-photo-size', 'Canada visa'], 'v-au': ['australia-visa-photo-size', 'Australia visa'],
  'v-sch': ['schengen-visa-photo-size', 'Schengen visa'], 'v-cn': ['china-visa-photo-size', 'China visa'],
  'v-sg': ['singapore-visa-photo-size', 'Singapore visa'], 'v-nz': ['new-zealand-visa-photo-size', 'New Zealand visa'],
  'v-jp': ['japan-visa-photo-size', 'Japan visa'], 'visa': ['india-e-visa-photo-size', 'India e-Visa'],
};
const LIFE = {
  ll: 'learners-licence', dl: 'driving-licence', aadhaar: 'aadhaar-update', voter: 'voter-id',
  panlink: 'pan-aadhaar-link', pminor: 'passport-for-minor', prenew: 'passport-renewal',
  birth: 'birth-certificate', marriage: 'marriage-registration', ration: 'ration-card', nsp: 'nsp-scholarship',
};
const XSLUG = { passport: 'passport', pan: 'pan-card' };
const CFSLUG = { cbse: 'cbse', anna: 'anna-university', vtu: 'vtu', mu: 'mumbai-university', gtu: 'gtu', four: '4-point-gpa' };
const AFSLUG = { obc: 'obc-ncl-self-declaration-format', ews: 'ews-self-declaration-format', gap: 'gap-year-affidavit-format', name: 'name-mismatch-affidavit-format' };

const pre = id => P.find(p => p.id === id);
const pages = [];           // {slug,title,desc,cat,label}
const hub = {};             // category -> [{slug,label}]

// ---------- page shell ----------
function page({ slug, title, desc: d0, h1, crumb, cat, label, answer, meta, cta, body, faq = [], related = [] }) {
  const desc = cap(d0);
  const url = `${SITE}/${slug}/`;
  const ld = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'FormReady', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + '/guides/' },
      { '@type': 'ListItem', position: 3, name: crumb, item: url }]
  }];
  if (faq.length) ld.push({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } }))
  });
  const rel = related.filter(r => r && r.slug !== slug);
  const html = `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#16296a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="FormReady">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/guides.css">
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="gh"><div class="gw">
  <a class="brand" href="/"><img src="/favicon.svg" width="30" height="30" alt=""><span>FormReady</span></a>
  <a class="hbtn" href="${cta.href}">${esc(cta.short || 'Open the free tool')}</a>
</div></header>
<main class="gw gm">
  <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/guides/">Guides</a> › <span>${esc(crumb)}</span></nav>
  <h1>${esc(h1)}</h1>
  <p class="answer">${answer}</p>
  <p class="meta">${meta}</p>
  <a class="cta" href="${cta.href}">${esc(cta.label)} <span aria-hidden="true">→</span></a>
  <p class="trust">Free · works on your phone · nothing is uploaded</p>
${body}
${faq.length ? `  <h2>Common questions</h2>\n  <div class="faq">${faq.map(([q, a]) => `\n    <h3>${q}</h3>\n    <p>${a}</p>`).join('')}\n  </div>` : ''}
  <div class="cta-box"><p><b>Do it in a minute.</b> FormReady checks the size, fixes it and saves the file on your phone.</p><a class="cta" href="${cta.href}">${esc(cta.label)} <span aria-hidden="true">→</span></a></div>
${rel.length ? `  <h2>Related guides</h2>\n  <ul class="rel">${rel.map(r => `<li><a href="/${r.slug}/">${esc(r.label)}</a></li>`).join('')}</ul>` : ''}
</main>
<footer class="gf"><div class="gw">
  <p><a href="/">FormReady</a> · <a href="/guides/">All guides</a> · <a href="/#eligible">Am I eligible?</a> · <a href="/#calendar">Exam calendar</a></p>
  <p>Independent tool, not affiliated with any exam body or government department. Sizes, dates and fees are taken from public notifications${CHECKED ? `, checked on ${CHECKED}` : ''}. Rules change with each notification; the official notice for your exam always wins.</p>
</div></footer>
</body>
</html>
`;
  const dir = path.join(ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  pages.push({ slug, title });
  (hub[cat] = hub[cat] || []).push({ slug, label });
}
const metaLine = (source) => `${CHECKED ? `Checked on ${CHECKED}` : ''}${source ? ` · Source: ${esc(source)}` : ''}`;
const table = (head, rows) => `  <div class="tw"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// ---------- slugs used for cross-links ----------
const S = {
  photo: k => `${EXAMS[k].slug}-photo-signature-size`,
  docs: k => `${EXAMS[k].slug}-documents-required`,
  fee: k => `${EXAMS[k].slug}-application-fee`,
  exam: k => `${EXAMS[k].slug}-exam-date-age-limit`,
};
const rel = (k) => {
  const E = EXAMS[k], out = [];
  out.push({ slug: S.photo(k), label: `${E.short} photo and signature size` });
  if (X.some(x => x.id === k)) out.push({ slug: S.docs(k), label: `${E.short} documents required` });
  if (FX.some(f => f.id === E.fx)) out.push({ slug: S.fee(k), label: `${E.short} application fee` });
  if (C.some(c => c.id === k)) out.push({ slug: S.exam(k), label: `${E.short} exam date, age limit and cut-off` });
  return out;
};

// ---------- 1. photo and signature size, per exam ----------
for (const k in EXAMS) {
  const E = EXAMS[k], ps = E.presets.map(pre).filter(Boolean);
  const photo = ps.find(p => p.k === 'photo'), sign = ps.find(p => /sign/i.test(p.l) || p.f === 'signature');
  const doc = E.doc && D.find(d => d.id === E.doc);
  const rows = ps.map(p => [esc(p.l), `${p.w} × ${p.h} px`, kb(p), 'JPG']);
  if (doc) rows.push([esc(doc.l), '—', kb(doc), doc.fmt === 'pdf' ? 'PDF' : 'JPG']);
  const first = photo || ps[0];
  const answer = photo
    ? `<b>${E.short} photo:</b> ${photo.w} × ${photo.h} pixels, ${kb(photo)}, JPG.${sign ? ` <b>Signature:</b> ${sign.w} × ${sign.h} pixels, ${kb(sign)}, JPG.` : ''}`
    : `<b>${E.short} signature:</b> ${sign.w} × ${sign.h} pixels, ${kb(sign)}, JPG.`;
  const faq = [];
  if (photo) faq.push([`What is the ${E.short} photo size in KB?`, `${kb(photo)}, at ${photo.w} × ${photo.h} pixels, saved as a JPG/JPEG file. ${esc(photo.n)}`]);
  if (sign) faq.push([`What is the ${E.short} signature size?`, `${kb(sign)}, at ${sign.w} × ${sign.h} pixels, JPG. ${esc(sign.n)}`]);
  for (const p of ps.filter(p => p !== photo && p !== sign)) faq.push([`What is the size for the ${esc(p.l.toLowerCase())}?`, `${p.w} × ${p.h} pixels, ${kb(p)}, JPG. ${esc(p.n)}`]);
  if (doc) faq.push([`What size should certificates be for ${E.short}?`, esc(doc.n)]);
  faq.push([`How do I reduce my ${E.short} photo to ${first.mx} KB?`, `Open the <a href="/#photo/${first.id}">FormReady resizer</a> with ${E.short} already selected, add your photo, drag it to frame your face, and save. It hits the exact pixels and keeps the file between ${first.mn || 1} and ${first.mx} KB. Everything happens on your phone; the photo is never uploaded.`]);
  faq.push([`Why is my ${E.short} photo being rejected?`, `The usual reasons are the wrong file size (over ${first.mx} KB or under ${first.mn || 1} KB), wrong pixel size, a dark or busy background, a blurry or old photo, or a face that is too small. FormReady checks each of these before you save.`]);
  page({
    slug: S.photo(k), cat: 'Photo and signature size', label: `${E.short} photo and signature size`,
    title: `${E.short} Photo and Signature Size ${YEAR} (KB, Pixels) | FormReady`,
    desc: `${E.short} photo size: ${first.w}×${first.h} px, ${kb(first)}. Exact signature and document sizes for ${E.name}, with a free tool that resizes your photo to fit.`,
    h1: `${E.name}: photo and signature size (${YEAR})`, crumb: `${E.short} photo size`,
    answer, meta: metaLine(`${E.short} notification and application portal`),
    cta: { href: `/#photo/${first.id}`, label: `Resize your ${first.k === 'photo' ? 'photo' : 'signature'} for ${E.short}`, short: 'Resize now' },
    body: `  <h2>All ${E.short} upload sizes</h2>\n${table(['Upload', 'Pixels', 'File size', 'Format'], rows)}
  <h2>Getting it right</h2>
  <ul class="tips">${ps.map(p => `<li><b>${esc(p.l)}:</b> ${esc(p.n)}</li>`).join('')}<li>Take the photo against a plain, light wall, facing a window, with the phone's back camera.</li><li>Keep the original photo too; you may need prints at the exam centre.</li></ul>
  <h2>How to resize your ${E.short} photo</h2>
  <ol class="steps"><li>Open the <a href="/#photo/${first.id}">photo and signature resizer</a>. ${E.short} is already selected.</li><li>Choose your photo or take one with the camera.</li><li>Drag and zoom so your face fills the frame.</li><li>Check that every line is green, then tap <b>Save JPEG</b>.</li></ol>`,
    faq, related: rel(k).concat([{ slug: 'pan-card-photo-signature-size', label: 'PAN card photo size' }, { slug: 'us-visa-photo-size', label: 'US visa photo size' }]),
  });
}
// PAN card
{
  const ph = pre('pan-photo'), sg = pre('pan-sign'), doc = D.find(d => d.id === 'pan');
  page({
    slug: 'pan-card-photo-signature-size', cat: 'Photo and signature size', label: 'PAN card photo and signature size',
    title: `PAN Card Photo and Signature Size ${YEAR} (KB, Pixels) | FormReady`,
    desc: `PAN card photo: ${ph.w}×${ph.h} px, ${kb(ph)}. Signature: ${sg.w}×${sg.h} px, ${kb(sg)}. Exact Protean (NSDL) sizes with a free resizer.`,
    h1: 'PAN card (Protean / NSDL): photo and signature size', crumb: 'PAN card photo size',
    answer: `<b>Photo:</b> ${ph.w} × ${ph.h} pixels, ${kb(ph)}, JPG. <b>Signature:</b> ${sg.w} × ${sg.h} pixels, ${kb(sg)}, JPG.`,
    meta: metaLine('Protean (NSDL) PAN application portal'),
    cta: { href: '/#photo/pan-photo', label: 'Resize your PAN card photo', short: 'Resize now' },
    body: `  <h2>Sizes for the online PAN application</h2>\n${table(['Upload', 'Pixels', 'File size', 'Format'], [[esc(ph.l), `${ph.w} × ${ph.h} px`, kb(ph), 'JPG'], [esc(sg.l), `${sg.w} × ${sg.h} px`, kb(sg), 'JPG'], [esc(doc.l), '—', kb(doc), doc.fmt === 'pdf' ? 'PDF' : 'JPG']])}
  <h2>Getting it right</h2>\n  <ul class="tips"><li><b>Photo:</b> ${esc(ph.n)}</li><li><b>Signature:</b> ${esc(sg.n)}</li><li><b>Documents:</b> ${esc(doc.n)}</li></ul>`,
    faq: [[`What is the PAN card photo size in KB?`, `${kb(ph)}, ${ph.w} × ${ph.h} pixels, JPG. ${esc(ph.n)}`], [`What is the PAN card signature size?`, `${kb(sg)}, ${sg.w} × ${sg.h} pixels, JPG. ${esc(sg.n)}`], ['What size should PAN supporting documents be?', esc(doc.n)]],
    related: [{ slug: 'pan-card-documents-required', label: 'PAN card documents required' }, { slug: 'pan-aadhaar-link-documents-required', label: 'PAN–Aadhaar link' }, { slug: 'passport-documents-required', label: 'Passport documents required' }],
  });
}

// ---------- 2. visa photo size ----------
for (const id in VISA) {
  const p = pre(id); if (!p) continue;
  const [slug, name] = VISA[id];
  const mm = /(\d+)\s*[×x]\s*(\d+)\s*mm/.exec(p.n + ' ' + p.l);
  page({
    slug, cat: 'Visa photo size', label: `${name} photo size`,
    title: `${name} Photo Size: Pixels, KB and Rules (${YEAR}) | FormReady`,
    desc: `${name} photo: ${p.w}×${p.h} pixels, ${kb(p)}. The exact rules, and a free tool that crops and resizes your photo on your phone.`,
    h1: `${name}: photo size and rules`, crumb: `${name} photo`,
    answer: `<b>${name} photo:</b> ${p.w} × ${p.h} pixels, ${kb(p)}, JPG${mm ? ` (${mm[1]} × ${mm[2]} mm when printed)` : ''}.`,
    meta: metaLine(`${name} official photo guidance`),
    cta: { href: `/#photo/${id}`, label: `Make your ${name} photo`, short: 'Make the photo' },
    body: `  <h2>Requirements</h2>\n${table(['Item', 'Requirement'], [['Pixels', `${p.w} × ${p.h}`], ['File size', kb(p)], ['Format', 'JPG / JPEG'], ['Rules', esc(p.n)]])}
  <h2>How to make it at home</h2>\n  <ol class="steps"><li>Stand against a plain white wall, facing a window, with no shadows behind you.</li><li>Ask someone to take the photo at eye level with the phone's back camera.</li><li>Open the <a href="/#photo/${id}">photo maker</a> (${esc(name)} is already selected) and add the photo.</li><li>Fit your head inside the face guide, check the photo checks are green, and save.</li></ol>
  <p class="note">Visa rules are strict and differ by country and visa type. Always confirm on the official embassy or visa site before you submit.</p>`,
    faq: [[`What is the ${name} photo size in pixels?`, `${p.w} × ${p.h} pixels, ${kb(p)}, JPG. ${esc(p.n)}`], [`Can I take a ${name} photo with my phone?`, `Yes, if the background is plain and white, the light is even and the photo is sharp. FormReady crops it to the exact size and checks the background, light and sharpness for you.`]],
    related: Object.entries(VISA).filter(([v]) => v !== id).slice(0, 5).map(([, [s, n]]) => ({ slug: s, label: `${n} photo size` })),
  });
}

// ---------- 3. documents required (exam and life checklists) ----------
function checklistPage(x, slug, cat, label, ctaHref, tool) {
  const secs = x.sec.map(([h, items]) => `  <h2>${esc(h)}</h2>\n  <ul class="check">${items.map(i => `<li><span>${esc(i.t)}</span>${i.s ? `<small>${esc(i.s)}</small>` : ''}${i.go ? ` <a class="go" href="/#${i.go[0] === 'r' ? 'photo' : 'documents'}/${i.go.slice(2)}">${i.go[0] === 'r' ? 'Resize' : 'Make file'} →</a>` : ''}</li>`).join('')}</ul>`).join('\n');
  const all = x.sec.flatMap(([, it]) => it.map(i => i.t));
  const key = Object.keys(EXAMS).find(k => k === x.id);
  page({
    slug, cat, label,
    title: `${EXAMS[x.id] ? EXAMS[x.id].short : short(x.n)} Documents Required (${YEAR} Checklist) | FormReady`,
    desc: `Every document you need for ${x.n}, with upload sizes. ${all.slice(0, 3).join(', ')} and more. Tick them off and make each file the right size.`,
    h1: `${x.n}: documents required`, crumb: `${x.n} documents`,
    answer: esc(x.lead), meta: metaLine(x.by),
    cta: { href: ctaHref, label: `Open the ${x.n} checklist`, short: 'Open checklist' },
    body: secs + (x.url ? `\n  <p class="note">Apply only on the official site: <a href="${esc(x.url)}" rel="nofollow noopener">${esc(x.url.replace(/^https?:\/\//, ''))}</a>.</p>` : ''),
    faq: [[`What documents are required for ${x.n}?`, esc(list(all.slice(0, 8))) + (all.length > 8 ? ', and more (see the full list above).' : '.')]],
    related: key ? rel(key) : [{ slug: 'pan-card-photo-signature-size', label: 'PAN card photo size' }, { slug: 'driving-licence-documents-required', label: 'Driving licence documents' }, { slug: 'passport-renewal-documents-required', label: 'Passport renewal documents' }],
  });
}
for (const x of X) {
  const slug = (EXAMS[x.id] ? EXAMS[x.id].slug : XSLUG[x.id] || x.id) + '-documents-required';
  checklistPage(x, slug, EXAMS[x.id] ? 'Documents required for exams' : 'Documents for government services', x.n, `/#checklists/${x.id}`);
}
for (const x of L) checklistPage(x, `${LIFE[x.id] || x.id}-documents-required`, 'Documents for government services', x.n, `/#life/${x.id}`);

// ---------- 4. application fee ----------
const CATS = [['General (UR)', { c: 'gen', g: 'm' }], ['General, female', { c: 'gen', g: 'f' }], ['OBC-NCL', { c: 'obc', g: 'm' }], ['EWS', { c: 'ews', g: 'm' }], ['SC', { c: 'sc', g: 'm' }], ['ST', { c: 'st', g: 'm' }], ['PwBD', { c: 'gen', g: 'm', pwd: true }], ['Ex-serviceman', { c: 'gen', g: 'm', esm: true }]];
const base = { pwd: false, esm: false, papers: 1, late: false, bpl: false, subj: 3 };
for (const k in EXAMS) {
  const E = EXAMS[k], fx = FX.find(f => f.id === E.fx); if (!fx) continue;
  const r = CATS.map(([l, o]) => [l, fx.calc({ ...base, ...o })]).filter(([l, x], i, all) => l !== 'Ex-serviceman' || x.fee !== all[0][1].fee);
  const gen = r[0][1], of = l => r.find(([n]) => n === l)[1], fem = of('General, female'), obc = of('OBC-NCL'), sc = of('SC'), st = of('ST');
  const money = x => x.fee ? inr(x.fee) : 'Free';
  const why = x => x.why ? ` ${esc(x.why)}` : '';
  // group the categories people search for by what they pay: "General ₹1,000, OBC ₹900, SC/ST ₹800"
  const grp = [['General', gen], ['Female', fem], ['OBC', obc], ['SC', sc], ['ST', st]].reduce((g, [l, x]) => { const h = g.find(y => y[0] === money(x)); h ? h[1].push(l) : g.push([money(x), [l]]); return g; }, []);
  const short = grp.map(([m, l]) => `${l.join('/')} ${m}`).join(', ');
  const old = /2026/.test(fx.src) && !/2027/.test(fx.src);
  const anyFree = r.some(([, x]) => !x.fee);
  page({
    slug: S.fee(k), cat: 'Application fee', label: `${E.short} application fee`,
    title: `${E.short} Form Fee ${old ? 2026 : YEAR}: ${short}`,
    desc: `${E.short} application form fee for General, OBC, EWS, SC, ST, PwBD and female candidates: ${short}. Full table and a free fee calculator.`,
    h1: `${fx.n}: application form fee (${old ? '2026, latest checked' : YEAR})`, crumb: `${E.short} fee`,
    answer: `<b>General category:</b> ${inr(gen.fee)}. ${esc(fx.free)}${old ? ' This is the 2026 fee, the latest we have checked.' : ''}`, meta: metaLine(fx.src),
    cta: { href: `/#fees/${fx.id}`, label: `Work out your exact ${E.short} fee`, short: 'Fee calculator' },
    body: `  <h2>Fee by category</h2>\n${table(['Category', 'Fee', 'Note'], r.map(([l, x]) => [esc(l), `<b>${inr(x.fee)}</b>`, esc(x.why || '')]))}
  <p class="note">Fees are per application, for candidates in India. GST and bank charges may be added. Fees can change with each notification, so check the notice before you pay.</p>`,
    faq: [[`What is the ${E.short} application fee for General category?`, `${inr(gen.fee)}. ${esc(gen.why || '')}`], [`What is the ${E.short} form fee for female candidates?`, fem.fee === 0 ? `Women pay nothing.${why(fem)}` : fem.fee < gen.fee ? `${inr(fem.fee)} for women in the General category.${why(fem)}` : `${inr(fem.fee)} for women in the General category, the same as men. Women in other categories pay the fee for their category.`],
      [`What is the ${E.short} form fee for OBC?`, `${obc.fee ? inr(obc.fee) : 'Nothing'}${obc.fee === gen.fee ? ', the same as General' : ''}.${why(obc)}`],
      [`What is the ${E.short} form fee for SC and ST?`, sc.fee === st.fee ? `${sc.fee ? inr(sc.fee) : 'Nothing'}.${why(sc)}` : `${money(sc)} for SC and ${money(st)} for ST.`],
      [anyFree ? `Who doesn't pay the ${E.short} fee?` : `Who pays a lower ${E.short} fee?`, esc(fx.free)], [`Is the ${E.short} application fee refundable?`, /refund/i.test(JSON.stringify(r)) ? esc(r.map(x => x[1].why).find(w => /refund/i.test(w))) : 'Usually not. Once paid, the fee is not refunded unless the notification says so.']],
    related: rel(k),
  });
}

// ---------- 5. exam dates, age limit and cut-off ----------
for (const c of C) {
  const k = c.id, E = EXAMS[k]; if (!E) continue;
  const ev = c.e.map(([l, a, b]) => [esc(l), rng(a, b)]);
  const cut = c.cut || {};
  const ages = (cut.age || []).map(([a, b]) => [esc(a), esc(b)]);
  const quals = (cut.q || []).map(([a, b]) => [esc(a), esc(b)]);
  const next = c.e.find(([, a, b]) => a && (b || a) >= TODAY), now = next && next[1] <= TODAY;
  page({
    slug: S.exam(k), cat: 'Exam dates, age limit and cut-off', label: `${E.short} exam date, age limit and cut-off`,
    title: `${E.short} Exam Date, Age Limit and Cut-off | FormReady`,
    desc: `${c.n} dates, age limit by category${ages.length ? ` (${strip(ages[0][0])}: ${strip(ages[0][1])})` : ''}, qualifying marks and key rules, in one place.`,
    h1: `${c.n}: dates, age limit and cut-off`, crumb: `${E.short} dates and age limit`,
    answer: next ? `<b>${now ? 'On now' : 'Next'}:</b> ${esc(next[0])}, ${rng(next[1], next[2])}. Conducted by ${esc(c.by)}.` : `Conducted by ${esc(c.by)}. Dates for the next cycle are awaited.`,
    meta: metaLine(c.by + ' calendar'),
    cta: { href: `/#exam-${k}`, label: `Open the ${E.short} exam guide`, short: 'Exam guide' },
    body: `  <h2>Key dates</h2>\n${table(['Event', 'Date'], ev)}\n  <p class="note">Dates marked by the exam body as tentative can move. The <a href="${esc(c.url)}" rel="nofollow noopener">official site</a> always wins.</p>`
      + (ages.length ? `\n  <h2>Age limit by category</h2>\n${table(['Category', 'Age limit'], ages)}` : '')
      + (quals.length ? `\n  <h2>Qualifying cut-off</h2>${cut.qn ? `\n  <p>${esc(cut.qn)}</p>` : ''}\n${table(['Category / paper', 'Rule'], quals)}` : '')
      + ((cut.o || []).length ? `\n  <h2>Good to know</h2>\n  <ul class="tips">${cut.o.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : '')
      + `\n  <p>Check whether your age, category and marks qualify for ${esc(E.short)} and 13 other exams with the <a href="/#eligible">eligibility checker</a>.</p>`,
    faq: [
      ...(ages.length ? [[`What is the age limit for ${E.short}?`, ages.map(([a, b]) => `${strip(a)}: ${strip(b)}`).join('; ') + '.']] : []),
      ...(next ? [[now ? `What is happening now for ${E.short}?` : `When is the next ${E.short} date?`, `${strip(next[0])}: ${rng(next[1], next[2])}.`]] : []),
      ...(quals.length ? [[`What is the qualifying cut-off for ${E.short}?`, quals.map(([a, b]) => `${strip(a)}: ${strip(b)}`).join('; ') + '.']] : []),
    ],
    related: rel(k),
  });
}

// ---------- 6. CGPA to percentage ----------
for (const cf of CF) {
  const max = cf.max || 10, step = max === 4 ? 0.25 : 0.5, rows = [];
  for (let g = max === 4 ? 2 : 5; g <= max + 1e-9; g += step) {
    let p = cf.f(g); if (cf.id === 'mu') p = Math.ceil(p);
    rows.push([g.toFixed(2), `${Math.round(p * 100) / 100}%`]);
  }
  const ex = max === 4 ? 3.5 : 8, exP = cf.id === 'mu' ? Math.ceil(cf.f(ex)) : Math.round(cf.f(ex) * 100) / 100;
  const slug = `cgpa-to-percentage-${CFSLUG[cf.id] || cf.id}`;
  page({
    slug, cat: 'CGPA to percentage', label: `${cf.l} CGPA to percentage`,
    title: `${cf.l} CGPA to Percentage: Formula and Table | FormReady`,
    desc: `${cf.l}: percentage = ${cf.t}. So ${ex} CGPA = ${exP}%. Full conversion table and a free calculator.`,
    h1: `${cf.l}: CGPA to percentage`, crumb: `${cf.l} CGPA`,
    answer: `<b>Percentage = ${esc(cf.t)}.</b> For example, ${ex} CGPA = ${exP}%.${cf.n ? ' ' + esc(cf.n) : ''}`,
    meta: metaLine(cf.u),
    cta: { href: `/#cgpa/${cf.id}`, label: 'Convert your CGPA', short: 'CGPA calculator' },
    body: `  <h2>Conversion table</h2>\n${table([max === 4 ? 'GPA' : 'CGPA', 'Percentage'], rows)}\n  <p class="note">Used by: ${esc(cf.u)}. Always use the formula printed on your own marksheet or transcript. If there is none, many forms accept your university's official conversion certificate.</p>`,
    faq: [[`How do I convert ${cf.l} CGPA to percentage?`, `Multiply as the formula says: percentage = ${esc(cf.t)}.${cf.n ? ' ' + esc(cf.n) : ''}`], [`What is ${ex} CGPA in percentage for ${cf.l}?`, `${exP}%.`]],
    related: CF.filter(o => o !== cf).slice(0, 5).map(o => ({ slug: `cgpa-to-percentage-${CFSLUG[o.id] || o.id}`, label: `${o.l} CGPA to percentage` })),
  });
}

// ---------- 7. declaration and affidavit formats ----------
for (const af of AF) {
  const blanks = {};
  for (const [k, l] of af.f) blanks[k] = `<mark>[${esc(l)}]</mark>`;
  let paras = [];
  try { paras = af.b(new Proxy(blanks, { get: (t, k) => t[k] || '<mark>[…]</mark>' })) } catch (e) { paras = [] }
  const slug = AFSLUG[af.id] || af.id + '-format';
  page({
    slug, cat: 'Declaration and affidavit formats', label: `${af.n} format`,
    title: `${short(af.n).replace(/^./, c => c.toUpperCase())} Format: Free PDF | FormReady`,
    desc: `${af.n} format with the exact wording. Fill in your details online and download a ready-to-print PDF, free.`,
    h1: `${af.n}: format`, crumb: af.n,
    answer: `The standard wording is below. Fill in the highlighted blanks${af.aff ? ', print it on stamp paper of the value your state requires, and get it notarised' : ', sign it and upload or submit it'}.`,
    meta: metaLine('Government of India formats and exam notifications'),
    cta: { href: `/#affidavits/${af.id}`, label: 'Fill it in and download the PDF', short: 'Fill in online' },
    body: `  <h2>Format</h2>\n  <div class="doc"><p class="doc-t">${esc(af.t)}</p>${paras.map(p => `<p>${p}</p>`).join('')}<p class="doc-s">Signature: ____________________</p></div>\n  <p class="note">${esc(af.note || '')} This is a general format, not legal advice. If your exam notice gives its own format, use that.</p>`,
    faq: [[`Where can I get the ${af.n} format?`, `The wording is on this page. To avoid typing it out, <a href="/#affidavits/${af.id}">fill it in on FormReady</a> and download a ready PDF.`]],
    related: AF.filter(o => o !== af).map(o => ({ slug: AFSLUG[o.id] || o.id + '-format', label: `${o.n} format` })).concat([{ slug: 'ibps-handwritten-declaration-text', label: 'IBPS handwritten declaration text' }]),
  });
}

// ---------- 8. IBPS handwritten declaration ----------
{
  const t = /I, \$\{n\?esc\(n\):'<mark>\(your name\)<\/mark>'\}, (hereby declare[^`]*)`/.exec(src);
  const text = t ? 'I, (your name), ' + t[1] : 'I, (your name), hereby declare that all the information submitted by me in the application form is correct, true and valid. I will present the supporting documents as and when required.';
  const d = pre('ibps-decl');
  page({
    slug: 'ibps-handwritten-declaration-text', cat: 'Declaration and affidavit formats', label: 'IBPS handwritten declaration text',
    title: `IBPS Handwritten Declaration Text, Size and Format (${YEAR}) | FormReady`,
    desc: `The exact IBPS handwritten declaration text to copy, and the upload size: ${d.w}×${d.h} px, ${kb(d)}. Write it, scan it, resize it free.`,
    h1: 'IBPS handwritten declaration: text and size', crumb: 'IBPS declaration',
    answer: `Copy this text by hand in English, in running handwriting (not capitals), with black ink on white paper. Upload size: ${d.w} × ${d.h} pixels, ${kb(d)}, JPG.`,
    meta: metaLine('IBPS notifications'),
    cta: { href: '/#declaration', label: 'Show the text with your name, large', short: 'Open the helper' },
    body: `  <h2>The text</h2>\n  <div class="doc"><p>${esc(text)}</p></div>\n  <h2>Rules</h2>\n  <ul class="tips"><li>English only, in your own handwriting.</li><li>Running hand, not CAPITAL letters.</li><li>Black ink, plain white paper.</li><li>Copy the words exactly, with no changes.</li><li>Upload: ${d.w} × ${d.h} pixels, ${kb(d)}, JPG. <a href="/#photo/ibps-decl">Resize the scan</a>.</li></ul>`,
    faq: [['What is the IBPS handwritten declaration text?', esc(text)], ['What is the size of the IBPS handwritten declaration?', `${d.w} × ${d.h} pixels, ${kb(d)}, JPG. ${esc(d.n)}`]],
    related: rel('bank'),
  });
}

// ---------- guides hub, stylesheet, sitemap ----------
const ORDER = ['Photo and signature size', 'Visa photo size', 'Documents required for exams', 'Application fee', 'Exam dates, age limit and cut-off', 'CGPA to percentage', 'Declaration and affidavit formats', 'Documents for government services'];
const hubHtml = `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Indian Exam Form Guides: Photo Size, Documents, Fees | FormReady</title>
<meta name="description" content="Photo and signature sizes, documents, fees, age limits and dates for UPSC, SSC, IBPS, RRB, NEET, JEE, GATE, CAT and more, plus visa photos and CGPA.">
<link rel="canonical" href="${SITE}/guides/">
<meta name="theme-color" content="#16296a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="FormReady guides"><meta property="og:image" content="${SITE}/og.png"><meta property="og:url" content="${SITE}/guides/">
<link rel="stylesheet" href="/guides.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'FormReady', url: SITE + '/' })}</script>
</head>
<body>
<header class="gh"><div class="gw"><a class="brand" href="/"><img src="/favicon.svg" width="30" height="30" alt=""><span>FormReady</span></a><a class="hbtn" href="/">Open the free tools</a></div></header>
<main class="gw gm">
  <h1>Guides</h1>
  <p class="answer">Exact sizes, documents, fees and dates for Indian exam and government forms, each with a free tool to get it done.${CHECKED ? ` Checked on ${CHECKED}.` : ''}</p>
${ORDER.filter(c => hub[c]).map(c => `  <h2>${esc(c)}</h2>\n  <ul class="rel">${hub[c].map(p => `<li><a href="/${p.slug}/">${esc(p.label)}</a></li>`).join('')}</ul>`).join('\n')}
</main>
<footer class="gf"><div class="gw"><p><a href="/">FormReady</a> · Independent tool, not affiliated with any exam body or government department.</p></div></footer>
</body>
</html>
`;
fs.mkdirSync(path.join(ROOT, 'guides'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'guides', 'index.html'), hubHtml);

fs.writeFileSync(path.join(ROOT, 'guides.css'), `:root{--blue:#1f3a8a;--deep:#16296a;--sun:#f4b23e;--ink:#141a2b;--mute:#5a6178;--line:#d9deea;--bg:#f6f7fb;--paper:#fff}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
a{color:var(--blue)}
.gw{max-width:760px;margin:0 auto;padding:0 18px}
.gh{background:var(--deep);color:#fff}.gh .gw{display:flex;align-items:center;justify-content:space-between;min-height:60px;gap:12px}
.brand{display:flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-weight:800;font-size:20px}
.hbtn{background:var(--sun);color:var(--deep);text-decoration:none;font-weight:800;border-radius:999px;padding:9px 16px;font-size:15px;white-space:nowrap}
.gm{padding-top:18px;padding-bottom:40px}
.crumb{font-size:14px;color:var(--mute)}.crumb a{color:var(--mute)}
h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:10px 0 12px;letter-spacing:-.01em}
h2{font-size:22px;margin:30px 0 10px;line-height:1.3}
h3{font-size:17px;margin:18px 0 4px}
.answer{font-size:19px;background:var(--paper);border-left:5px solid var(--sun);padding:14px 16px;border-radius:0;margin:0 0 8px}
.meta{font-size:14px;color:var(--mute);margin:0 0 16px}
.cta{display:inline-flex;align-items:center;gap:8px;background:var(--blue);color:#fff;text-decoration:none;font-weight:800;border-radius:12px;padding:14px 20px;font-size:17px;min-height:48px}
.cta:hover{background:var(--deep)}
.trust{font-size:14px;color:var(--mute);margin:8px 0 0}
.tw{overflow-x:auto;background:var(--paper);border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;font-size:16px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
thead th{background:#e6ebfa;font-size:14px}
tbody tr:last-child th,tbody tr:last-child td{border-bottom:0}
tbody th{font-weight:600}
.tips,.steps{padding-left:22px}.tips li,.steps li{margin:6px 0}
.check{list-style:none;padding:0;margin:0;background:var(--paper);border:1px solid var(--line);border-radius:12px}
.check li{padding:10px 14px;border-bottom:1px solid var(--line)}.check li:last-child{border-bottom:0}
.check small{display:block;color:var(--mute);font-size:14px}
.check .go{font-size:14px;font-weight:700;text-decoration:none}
.note{font-size:15px;color:var(--mute)}
.faq h3{margin-top:16px}.faq p{margin:0 0 8px}
.doc{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:18px;font-family:Georgia,serif;line-height:1.7}
.doc-t{text-align:center;font-weight:700;text-decoration:underline}.doc-s{text-align:right;margin-top:24px}
mark{background:#fff1c9;padding:0 3px;border-radius:3px}
.cta-box{margin:32px 0 0;background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:18px}.cta-box p{margin:0 0 12px}
.rel{padding-left:20px}.rel li{margin:6px 0}
.gf{border-top:1px solid var(--line);font-size:14px;color:var(--mute)}.gf .gw{padding:18px}
@media (prefers-color-scheme:dark){:root{--ink:#e8ecf6;--mute:#9aa3bd;--line:#2a3658;--bg:#0e1424;--paper:#16203a;--blue:#8fa8ff}thead th{background:#1d2a4d}.cta{color:#0e1424}mark{background:#5a4510;color:#fff}}
`);

const urls = [['/', '1.0'], ['/guides/', '0.8'], ...pages.map(p => ['/' + p.slug + '/', '0.7'])];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, p]) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>${p}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`Built ${pages.length} guide pages + guides hub + sitemap (${urls.length} URLs). Data checked on: ${CHECKED || 'unknown'}.`);
