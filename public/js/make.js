import { applyTheme, mountCard, patternThumb, headlineThumb, borderThumb } from './card.js';
import { THEMES, PATTERNS, PICTURES, HEADLINES, BORDERS, SAMPLES, LIMITS, validateDesign, checkSlug } from './design.js';

const $ = (id) => document.getElementById(id);
const WISHES = [
  'ขอให้ปีนี้ใจดีกับเธอมากกว่าทุกปีที่ผ่านมา\nมีเรื่องให้ยิ้มได้ทุกวัน\n\nWishing you a soft, bright new year.',
  'ขอบคุณที่อยู่ด้วยกันมาตลอดปี\nปีหน้าขอให้ได้หัวเราะด้วยกันบ่อยๆ อีกนะ',
  'May your coffee be strong,\nyour days be gentle,\nand 2027 be full of good surprises.',
  'สุขภาพแข็งแรง การงานราบรื่น\nเงินทองไหลมา ความสุขล้นใจ\n\nสวัสดีปีใหม่ 2570',
  'ปีที่ผ่านมาเก่งมากแล้วนะ\nปีนี้ขอให้ได้พัก ได้เที่ยว\nและได้เจอแต่คนน่ารักๆ',
  'Here’s to new chapters,\nold friends, and long weekends.\n\nHappy New Year!',
];

let design = { theme: 'cherry', pattern: 'stripes', picture: 'river', headline: HEADLINES[0], border: 'ribbon', to: '', letter: WISHES[0], from: '' };
try {
  const saved = { ...design, ...JSON.parse(localStorage.getItem('draft') ?? '{}') };
  if (THEMES[saved.theme] && PATTERNS[saved.pattern] && PICTURES[saved.picture]) design = saved;
  if (!HEADLINES.includes(design.headline)) design.headline = HEADLINES[0];
  if (!BORDERS[design.border]) design.border = 'ribbon';
} catch { /* storage blocked or unreadable: start fresh */ }

// Arriving from a sample on the home page: take its look, keep any words already written.
const style = new URLSearchParams(location.search).get('style') ?? '';
if (Object.hasOwn(SAMPLES, style)) {
  design = { ...design, ...SAMPLES[style] };
  history.replaceState(null, '', '/make'); // so a refresh keeps later changes
}

const card = mountCard($('card'), design, { hints: true, onTap: () => setOpen(!card.open) });
const editor = $('editor'), flip = $('flip');

function setOpen(open) {
  card.setOpen(open);
  flip.textContent = open ? 'พับการ์ด' : 'เปิดการ์ด';
}

const thumbs = {
  theme: (id) => { const t = THEMES[id]; return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${t.page}"/><path d="M30,0 H60 V60 H30 Z" fill="${t.paper}"/><path d="M36,0 h7 v60 h-7 z M50,0 h7 v60 h-7 z" fill="${t.frame}"/><circle cx="24" cy="30" r="13" fill="${t.frame}"/><circle cx="24" cy="30" r="7.5" fill="${t.script}"/></svg>`; },
  pattern: (id) => patternThumb(id, design.theme),
  picture: (id) => `<img src="/art/${id}-still.svg" alt="">`,
  headline: headlineThumb,
  border: (id) => borderThumb(id, design.theme),
};
const names = { theme: Object.fromEntries(Object.entries(THEMES).map(([id, t]) => [id, t.name])), pattern: PATTERNS, picture: PICTURES, headline: Object.fromEntries(HEADLINES.map((h) => [h, h])), border: BORDERS };

for (const field of Object.keys(thumbs)) {
  const row = document.querySelector(`[data-field="${field}"] .row`);
  for (const [id, name] of Object.entries(names[field])) {
    const label = document.createElement('label');
    label.className = 'pick';
    label.innerHTML = `<input type="radio" name="${field}" value="${id}"><span class="thumb">${thumbs[field](id)}</span><span class="name">${name}</span>`;
    row.append(label);
  }
}

function show() {
  applyTheme(design.theme);
  card.update(design);
  for (const field of Object.keys(thumbs)) editor.elements[field].value = design[field];
  for (const field of ['to', 'letter', 'from']) if (editor.elements[field].value !== design[field]) editor.elements[field].value = design[field];
  // These two are drawn in the card's own colours.
  for (const field of ['pattern', 'border']) {
    document.querySelectorAll(`[data-field="${field}"] .pick`).forEach((el) => { el.querySelector('.thumb').innerHTML = thumbs[field](el.querySelector('input').value); });
  }
  $('letter-count').textContent = `${design.letter.length}/${LIMITS.letter}`;
  try { localStorage.setItem('draft', JSON.stringify(design)); } catch { /* not saved, still usable */ }
}
const change = (part) => { design = { ...design, ...part }; $('editor-error').textContent = ''; show(); };

editor.addEventListener('input', (e) => {
  if (!e.target.name) return;
  // Show the side of the card that is being changed.
  if (e.target.type === 'radio') setOpen(e.target.name === 'border');
  change({ [e.target.name]: e.target.value });
});
// Writing the inside opens the card, so the words appear where they will be read.
editor.addEventListener('focusin', (e) => {
  if (['to', 'letter', 'from'].includes(e.target.name)) setOpen(true);
});

let wish = Math.max(0, WISHES.indexOf(design.letter));
let ownLetter = '';
$('suggest').addEventListener('click', () => {
  // Never throw away what the sender wrote: their own words come round again after the last wish.
  if (design.letter && !WISHES.includes(design.letter)) { ownLetter = design.letter; wish = -1; }
  wish += 1;
  if (wish >= WISHES.length) wish = ownLetter ? -1 : 0;
  setOpen(true);
  change({ letter: wish < 0 ? ownLetter : WISHES[wish] });
});

const pickOther = (options, current) => {
  const rest = Object.keys(options).filter((id) => id !== current);
  return rest[Math.floor(Math.random() * rest.length)];
};
$('shuffle').addEventListener('click', () => {
  setOpen(false);
  change({ theme: pickOther(THEMES, design.theme), pattern: pickOther(PATTERNS, design.pattern), picture: pickOther(PICTURES, design.picture), headline: HEADLINES[Math.floor(Math.random() * HEADLINES.length)], border: pickOther(BORDERS, design.border) });
});
flip.addEventListener('click', () => setOpen(!card.open));

// Sharing
const dialog = $('share'), form = $('share-form'), slug = $('slug'), note = $('slug-note');
$('host').textContent = `${location.host}/`;

editor.addEventListener('submit', (e) => {
  e.preventDefault();
  const checked = validateDesign(design);
  if (!checked.ok) {
    $('editor-error').textContent = checked.message;
    editor.elements[checked.field]?.focus?.();
    return;
  }
  form.hidden = false; $('share-done').hidden = true; $('share-error').textContent = '';
  dialog.showModal();
});
dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));

let checkId = 0;
function slugNote(text, state = '') { note.textContent = text; note.dataset.state = state; }
async function checkName() {
  const mine = ++checkId;
  if (!slug.value.trim()) return slugNote('ใช้ a–z, 0–9 และขีด -');
  const checked = checkSlug(slug.value);
  if (!checked.ok) return slugNote(checked.message, 'bad');
  slugNote('กำลังเช็กชื่อ…');
  await new Promise((r) => setTimeout(r, 350));
  if (mine !== checkId) return;
  try {
    const { exists } = await (await fetch(`/api/names/${checked.name}`)).json();
    if (mine === checkId) slugNote(exists ? 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ' : 'ใช้ชื่อนี้ได้', exists ? 'bad' : 'good');
  } catch { if (mine === checkId) slugNote(''); }
}
slug.addEventListener('input', () => {
  const tidy = slug.value.toLowerCase().replace(/\s+/g, '-');
  if (tidy !== slug.value) slug.value = tidy;
  $('share-error').textContent = '';
  checkName();
});
form.addEventListener('change', () => {
  const custom = form.elements.how.value === 'slug';
  $('slug-box').hidden = !custom;
  $('share-error').textContent = '';
  if (custom) slug.focus();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = { design };
  if (form.elements.how.value === 'slug') {
    const checked = checkSlug(slug.value);
    if (!checked.ok) { slugNote(checked.message, 'bad'); slug.focus(); return; }
    body.slug = checked.name;
  }
  $('create').disabled = true;
  $('share-error').textContent = '';
  try {
    const res = await fetch('/api/cards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const made = await res.json();
    if (!res.ok) {
      if (made.field === 'slug') { slugNote(made.error, 'bad'); slug.focus(); } else $('share-error').textContent = made.error;
      return;
    }
    const link = `${location.origin}/${made.name}`;
    $('out-code').textContent = made.code;
    $('out-link').textContent = link;
    $('view').href = link;
    $('copy-note').textContent = '';
    $('native-share').hidden = !navigator.share;
    form.hidden = true; $('share-done').hidden = false;
    $('done-title').focus();
  } catch {
    $('share-error').textContent = 'สร้างไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง';
  } finally {
    $('create').disabled = false;
  }
});

dialog.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const out = $(b.dataset.copy);
  try {
    await navigator.clipboard.writeText(out.textContent);
    $('copy-note').textContent = b.dataset.copy === 'out-code' ? 'คัดลอกรหัสแล้ว' : 'คัดลอกลิงก์แล้ว';
  } catch {
    getSelection().selectAllChildren(out);
    $('copy-note').textContent = 'เลือกข้อความไว้ให้แล้ว กดคัดลอกได้เลย';
  }
}));
$('native-share').addEventListener('click', () =>
  navigator.share({ title: 'มีการ์ดปีใหม่ถึงคุณ', url: $('out-link').textContent }).catch(() => {}));

show();
