// What a card is made of, and the rules for it. Shared by the pages and the worker.

export const LIMITS = { to: 40, letter: 500, from: 40 };

// Each palette is one hue family plus one quiet companion, all at low saturation,
// so any pattern and any picture sits comfortably with it.
export const THEMES = {
  cherry:    { name: 'กุหลาบ',   page: '#D7E0E1', paper: '#FBF7F0', pattern: '#EFD6D6', accent: '#DCE5E3', frame: '#E6C0C3', script: '#A3566A', ink: '#57434A', btn: '#95495D', onPage: '#7E4052' },
  pistachio: { name: 'ชาเขียว',  page: '#DFE5D7', paper: '#FBF9F1', pattern: '#D9E1CC', accent: '#EFDDD6', frame: '#C0CDAF', script: '#5E7355', ink: '#454C3F', btn: '#566B4D', onPage: '#4A5D43' },
  midnight:  { name: 'ราตรี',    page: '#414B66', paper: '#F9F5EC', pattern: '#E9E1CC', accent: '#D8DDE6', frame: '#D3C096', script: '#46547A', ink: '#3D4357', btn: '#46547A', onPage: '#F0E6CF' },
  mandarin:  { name: 'น้ำผึ้ง',   page: '#F1E6D4', paper: '#FCF8F0', pattern: '#F2E2C5', accent: '#EED7C8', frame: '#E3C695', script: '#A06B3C', ink: '#57452F', btn: '#8C5C31', onPage: '#7C512B' },
  lavender:  { name: 'องุ่นนม',  page: '#E1DDE9', paper: '#FBF8F4', pattern: '#E4DDEC', accent: '#DDE6DF', frame: '#CABEDB', script: '#77639A', ink: '#4B4458', btn: '#6C598C', onPage: '#5C4B7B' },
  ruby:      { name: 'ไวน์แดง',  page: '#83505A', paper: '#FBF5EE', pattern: '#F0DCD4', accent: '#EBE0CA', frame: '#D9A9A2', script: '#8B3F4B', ink: '#553E40', btn: '#7E3944', onPage: '#F7E6DC' },
};

// The cover wording is a fixed set: each one is lettered by hand in card.js.
export const HEADLINES = [
  'สวัสดีปีใหม่', 'สุขสันต์วันปีใหม่', 'ส่งความสุข',
  'Happy New Year', 'Hello 2027', 'Cheers to 2027',
];

export const PATTERNS = {
  stripes: 'ลายริ้ว', loops: 'ริบบิ้น', confetti: 'โปรยสี',
  waves: 'คลื่น', gingham: 'ตาราง', sparkles: 'ดาว',
};

export const PICTURES = {
  river: 'พลุ', lamb: 'แกะน้อย', party: 'ปาร์ตี้',
  sunrise: 'แสงแรก', lanterns: 'โคมลอย', countdown: 'นาฬิกา',
};

// Around the letter, inside the card.
export const BORDERS = {
  ribbon: 'โบว์', scallop: 'ลูกไม้', leaf: 'ใบไม้',
  bunting: 'ธงราว', stars: 'ดาว', firework: 'พลุ',
};

// Ready-made looks on the home page: one per colour, using every other choice once.
export const SAMPLES = {
  cherry:    { theme: 'cherry', pattern: 'stripes', picture: 'river', headline: 'สวัสดีปีใหม่', border: 'ribbon' },
  pistachio: { theme: 'pistachio', pattern: 'gingham', picture: 'lamb', headline: 'ส่งความสุข', border: 'leaf' },
  midnight:  { theme: 'midnight', pattern: 'sparkles', picture: 'lanterns', headline: 'Happy New Year', border: 'stars' },
  mandarin:  { theme: 'mandarin', pattern: 'waves', picture: 'sunrise', headline: 'Hello 2027', border: 'bunting' },
  lavender:  { theme: 'lavender', pattern: 'loops', picture: 'countdown', headline: 'สุขสันต์วันปีใหม่', border: 'scallop' },
  ruby:      { theme: 'ruby', pattern: 'confetti', picture: 'party', headline: 'Cheers to 2027', border: 'firework' },
};

const CHOICES = { theme: THEMES, pattern: PATTERNS, picture: PICTURES, border: BORDERS };
const DEFAULTS = { border: 'ribbon' }; // cards made before borders could be chosen
const TEXTS = {
  to: { label: 'ชื่อผู้รับ' },
  letter: { label: 'ข้อความ', required: true },
  from: { label: 'ชื่อผู้ส่ง' },
};

const fail = (field, message) => ({ ok: false, field, message });

export function validateDesign(input) {
  if (!input || typeof input !== 'object') return fail('design', 'ข้อมูลการ์ดไม่ครบ');
  const design = {};
  for (const [field, options] of Object.entries(CHOICES)) {
    const id = input[field] ?? DEFAULTS[field];
    if (!Object.hasOwn(options, id)) return fail(field, 'ไม่มีแบบที่เลือก');
    design[field] = id;
  }
  if (!HEADLINES.includes(input.headline)) return fail('headline', 'เลือกคำบนหน้าปกก่อนนะ');
  design.headline = input.headline;
  for (const [field, { label, required }] of Object.entries(TEXTS)) {
    const value = input[field] ?? '';
    if (typeof value !== 'string') return fail(field, `${label}ต้องเป็นตัวหนังสือ`);
    const text = value.replace(/\r\n?/g, '\n').trim();
    if (required && !text) return fail(field, `ใส่${label}ก่อนนะ`);
    if (text.length > LIMITS[field]) return fail(field, `${label}ยาวได้ไม่เกิน ${LIMITS[field]} ตัวอักษร`);
    design[field] = text;
  }
  return { ok: true, design };
}

const RESERVED = new Set(['make', 'card', 'index', 'api', 'js', 'css', 'art', 'admin', 'og', 'favicon']);

export function checkSlug(raw) {
  const name = String(raw ?? '').trim().toLowerCase();
  if (name.length < 3 || name.length > 40) return fail('slug', 'ชื่อลิงก์ยาว 3–40 ตัว');
  if (!/^[a-z0-9-]+$/.test(name)) return fail('slug', 'ใช้ได้เฉพาะ a–z, 0–9 และขีด -');
  if (name.startsWith('-') || name.endsWith('-')) return fail('slug', 'ขึ้นต้นหรือลงท้ายด้วยขีดไม่ได้');
  if (RESERVED.has(name)) return fail('slug', 'ชื่อนี้เว็บใช้อยู่ ลองชื่ออื่นนะ');
  return { ok: true, name };
}

// Accepts a typed code, a link name, or a whole pasted link.
export function normalizeName(raw) {
  const path = String(raw ?? '').trim().split(/[?#]/)[0].replace(/\/+$/, '');
  return path.slice(path.lastIndexOf('/') + 1).trim().toLowerCase();
}
