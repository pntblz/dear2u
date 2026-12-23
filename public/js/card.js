// Draws the folding card. The *Svg functions are plain strings; mountCard puts them on the page.
import { THEMES, HEADLINES } from './design.js';

const W = 500, H = 700;
const THAI = /[\u0E00-\u0E7F]/;
const r1 = (n) => Math.round(n * 10) / 10;

function random(seed) {
  let s = seed;
  return (min, max) => {
    s = (s * 16807) % 2147483647;
    return min + (s / 2147483647) * (max - min);
  };
}

const sparkle = (x, y, r, fill) => {
  const k = r * 0.14, p = (dx, dy) => `${r1(x + dx)},${r1(y + dy)}`;
  return `<path d="M${p(0, -r)} Q${p(k, -k)} ${p(r, 0)} Q${p(k, k)} ${p(0, r)} Q${p(-k, k)} ${p(-r, 0)} Q${p(-k, -k)} ${p(0, -r)} Z" fill="${fill}"/>`;
};

// Loose grid, so pieces never pile up on each other.
function scatter(seed, step, draw) {
  const rnd = random(seed);
  let out = '', row = 0;
  for (let y = step / 2; y < H + step; y += step, row++) {
    for (let x = row % 2 ? step : step / 2; x < W + step; x += step) {
      out += draw(x + rnd(-0.26, 0.26) * step, y + rnd(-0.26, 0.26) * step, rnd);
    }
  }
  return out;
}

const DRAW_PATTERN = {
  stripes: (t) => Array.from({ length: 11 }, (_, i) => {
    const x = 7 + i * 47;
    return `<rect x="${x}" width="17" height="${H}" fill="${t.pattern}"/><rect x="${x + 31}" width="1.6" height="${H}" fill="${t.frame}"/>`;
  }).join(''),

  loops: (t) => Array.from({ length: 11 }, (_, row) => {
    const unit = 'c40,0 62,-14 62,-34 c0,-22 -30,-22 -30,0 c0,20 24,34 48,34 ';
    return `<path d="M${row % 2 ? -70 : -30},${44 + row * 66} ${unit.repeat(8)}" fill="none" stroke="${row % 2 ? t.accent : t.pattern}" stroke-width="4" stroke-linecap="round"/>`;
  }).join(''),

  confetti: (t) => scatter(2027, 52, (x, y, rnd) => {
    const color = [t.pattern, t.accent, t.frame][Math.floor(rnd(0, 3))];
    const turn = `transform="translate(${r1(x)},${r1(y)}) rotate(${Math.round(rnd(0, 360))})"`;
    return [
      `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rnd(3.5, 6))}" fill="${color}"/>`,
      `<rect x="-9" y="-2.6" width="18" height="5.2" rx="2.6" fill="${color}" ${turn}/>`,
      `<path d="M-13,0 q6.5,-10 13,0 t13,0" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round" ${turn}/>`,
    ][Math.floor(rnd(0, 3))];
  }),

  waves: (t) => {
    let out = '';
    for (let row = 0; row < 24; row++) {
      for (let col = -1; col < 9; col++) {
        const x = col * 62 + (row % 2 ? 31 : 0) + 3, y = row * 31 + 26;
        out += `<circle cx="${x}" cy="${y}" r="31" fill="${t.paper}" stroke="${t.pattern}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${t.pattern}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="9" fill="${t.accent}"/>`;
      }
    }
    return out;
  },

  gingham: (t) => {
    let out = '';
    for (let x = 0; x < W; x += 50) out += `<rect x="${x}" width="25" height="${H}" fill="${t.pattern}" opacity=".62"/>`;
    for (let y = 0; y < H; y += 50) out += `<rect y="${y}" width="${W}" height="25" fill="${t.pattern}" opacity=".62"/>`;
    return out;
  },

  sparkles: (t) => scatter(88, 60, (x, y, rnd) => (rnd(0, 1) > 0.4
    ? sparkle(x, y, rnd(9, 19), rnd(0, 1) > 0.45 ? t.pattern : t.frame)
    : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rnd(2, 4))}" fill="${t.accent}"/>`)),
};

// Scallops evenly spaced along the oval.
const SCALLOPS = (() => {
  const rx = 159, ry = 198, count = 44, points = [];
  let length = 0, last = [rx, 0];
  for (let i = 1; i <= 2000; i++) {
    const a = (i / 2000) * Math.PI * 2, p = [Math.cos(a) * rx, Math.sin(a) * ry];
    length += Math.hypot(p[0] - last[0], p[1] - last[1]);
    points.push([p, length]);
    last = p;
  }
  return Array.from({ length: count }, (_, i) => points.find(([, at]) => at >= (length * (i + 0.5)) / count)[0].map(r1));
})();

const bow = (t, x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="${t.paper}" stroke="${t.script}" stroke-width="${r1(2.6 / s ** 0.5)}" stroke-linecap="round" stroke-linejoin="round">
  <path d="M-3,5 C-9,20 -17,31 -31,38 M3,5 C9,20 17,31 31,38" fill="none"/>
  <path d="M0,0 C-12,-20 -44,-27 -46,-7 C-47,12 -16,12 0,0 Z M0,0 C12,-20 44,-27 46,-7 C47,12 16,12 0,0 Z"/>
  <path d="M-8,-2 C-18,-9 -27,-11 -34,-7 M8,-2 C18,-9 27,-11 34,-7" fill="none"/><ellipse rx="6" ry="6.6" fill="${t.script}"/></g>`;

function frame(t, art) {
  return `<g transform="translate(250,450)">
    <g fill="${t.frame}">${SCALLOPS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14.5"/>`).join('')}<ellipse rx="161" ry="200"/></g>
    <ellipse rx="152" ry="191" fill="none" stroke="${t.paper}" stroke-width="2"/>
    <clipPath id="card-oval"><ellipse rx="146" ry="185"/></clipPath>
    <g clip-path="url(#card-oval)" style="isolation:isolate"><image href="/art/${art}.svg" x="-150" y="-190" width="300" height="380"/>
      <rect x="-150" y="-190" width="300" height="380" fill="${t.script}" opacity=".2" style="mix-blend-mode:color"/></g>
    ${bow(t, 0, 205, 1.05)}</g>`;
}

// Size and place of every line, set by eye for each wording: [text, x, baseline, size].
const LETTERING = {
  'สวัสดีปีใหม่': [['สวัสดี', 168, 108, 88], ['ปีใหม่', 316, 211, 88]],
  'สุขสันต์วันปีใหม่': [['สุขสันต์', 172, 102, 76], ['วันปีใหม่', 304, 209, 76]],
  'ส่งความสุข': [['ส่ง', 132, 112, 86], ['ความสุข', 288, 204, 86]],
  'Happy New Year': [['Happy', 186, 112, 112], ['New Year', 284, 206, 96]],
  'Hello 2027': [['Hello', 192, 114, 116], ['2027', 332, 210, 104]],
  'Cheers to 2027': [['Cheers', 190, 114, 114], ['to 2027', 308, 208, 98]],
};
const lettering = (headline, color) => {
  const key = Object.hasOwn(LETTERING, headline) ? headline : HEADLINES[0];
  return `<g class="lettering ${THAI.test(key) ? 'th' : 'en'}" fill="${color}" text-anchor="middle">${
    LETTERING[key].map(([text, x, y, size]) => `<text x="${x}" y="${y}" font-size="${size}">${text}</text>`).join('')}</g>`;
};

const sheet = (t, inner) => `<svg class="sheet" viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" rx="7" fill="${t.paper}"/>${inner}</svg>`;
const patterned = (t, pattern) => `<clipPath id="card-edge"><rect width="${W}" height="${H}" rx="7"/></clipPath><g clip-path="url(#card-edge)">${DRAW_PATTERN[pattern](t)}</g>`;

export function coverSvg(design, { still = false } = {}) {
  const t = THEMES[design.theme];
  return sheet(t, `${patterned(t, design.pattern)}${frame(t, design.picture + (still ? '-still' : ''))}${lettering(design.headline, t.script)}`);
}

// Inside left: a quiet endpaper with a small year medallion.
export function endpaperSvg(design) {
  const t = THEMES[design.theme];
  return sheet(t, `${patterned(t, design.pattern)}<g transform="translate(250,350)"><ellipse rx="122" ry="150" fill="${t.paper}"/>
    <ellipse rx="112" ry="140" fill="none" stroke="${t.frame}" stroke-width="2"/>
    <g class="twinkle">${sparkle(0, -70, 15, t.frame)}${sparkle(-26, -52, 7, t.frame)}${sparkle(27, -56, 8, t.frame)}</g>
    <g class="lettering en" fill="${t.script}" text-anchor="middle"><text y="22" font-size="74">2027</text></g>
    <text class="small" y="66" font-size="19" text-anchor="middle" fill="${t.ink}">ปีมะแม ๒๕๗๐</text></g>`);
}

// The six letter borders. `k` thickens the lines for the small previews.
// Everything stays outside the writing area: x 75–425, y 95–615.
const line = (t, d, k, width = 2) => `<path d="${d}" fill="none" stroke="${t.frame}" stroke-width="${r1(width * k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rounded = (i, c) => `M${i + c},${i} H${W - i - c} a${c},${c} 0 0 1 ${c},${c} V${H - i - c} a${c},${c} 0 0 1 ${-c},${c} H${i + c} a${c},${c} 0 0 1 ${-c},${-c} V${i + c} a${c},${c} 0 0 1 ${c},${-c} Z`;
const notched = (i, c) => `M${i + c},${i} H${W - i - c} a${c},${c} 0 0 0 ${c},${c} V${H - i - c} a${c},${c} 0 0 0 ${-c},${c} H${i + c} a${c},${c} 0 0 0 ${-c},${-c} V${i + c} a${c},${c} 0 0 0 ${c},${-c} Z`;

// Lace: small outward bumps along each side, a fuller loop on each corner.
const LACE = (() => {
  const i = 36, c = 13, across = 19, down = 28;
  const side = (count, dx, dy) => `a${r1(Math.hypot(dx, dy) * 0.56)},${r1(Math.hypot(dx, dy) * 0.56)} 0 0 1 ${dx.toFixed(2)},${dy.toFixed(2)} `.repeat(count);
  const x = (W - 2 * i - 2 * c) / across, y = (H - 2 * i - 2 * c) / down, loop = (dx, dy) => `a${c},${c} 0 1 1 ${dx},${dy} `;
  return `M${i + c},${i} ${side(across, x, 0)}${loop(c, c)}${side(down, 0, y)}${loop(-c, c)}${side(across, -x, 0)}${loop(-c, -c)}${side(down, 0, -y)}${loop(c, -c)}Z`;
})();

// A sprig growing to the right from 0,0, with paired leaves getting smaller.
const sprig = (t, k) => {
  const leaf = (x, y, angle, size, fill) => `<path transform="translate(${x},${y}) rotate(${angle}) scale(${size})" d="M0,0 C5,-9 17,-10 25,0 C17,9 5,8 0,0 Z" fill="${fill}"/>`;
  return `${line(t, 'M0,0 C40,-9 84,-7 128,2', k, 1.8)}${[[16, -3, 1], [42, -6, 0.94], [68, -6, 0.84], [94, -3, 0.72]].map(([x, y, s], n) =>
    leaf(x, y, -44, s, n % 2 ? t.pattern : t.frame) + leaf(x + 6, y, 40, s * 0.9, n % 2 ? t.frame : t.pattern)).join('')}${leaf(126, 2, 6, 0.66, t.frame)}`;
};
const sprigCorner = (t, k) => `${sprig(t, k)}<g transform="scale(-1,1) rotate(90)">${sprig(t, k)}</g><g fill="${t.script}"><circle r="4.6"/><circle cx="10" cy="9" r="3.4"/><circle cx="-7" cy="10" r="3"/></g>`;

// One side of the bunting: a sagging string and the flags hanging from it.
const swag = (t, x0, x1, k) => {
  const y0 = 32, sag = 34, colors = [t.frame, t.pattern, t.script, t.accent];
  const at = (u) => [x0 + (x1 - x0) * u, y0 + sag * 4 * u * (1 - u) * 0.62];
  const flags = Array.from({ length: 7 }, (_, n) => {
    const [ax, ay] = at((n + 0.24) / 7), [bx, by] = at((n + 0.9) / 7);
    return `<path d="M${r1(ax)},${r1(ay)} L${r1(bx)},${r1(by)} L${r1((ax + bx) / 2 - (by - ay) * 0.9)},${r1((ay + by) / 2 + 27)} Z" fill="${colors[(n + (x0 > 100 ? 1 : 0)) % 4]}" stroke="${colors[(n + (x0 > 100 ? 1 : 0)) % 4]}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }).join('');
  return flags + line(t, `M${x0},${y0} Q${(x0 + x1) / 2},${r1(y0 + sag * 2 * 0.62 * 2 / 2)} ${x1},${y0}`, k, 2);
};

const burst = (x, y, r, rays) => Array.from({ length: rays }, (_, n) => {
  const a = (n / rays) * Math.PI * 2, end = n % 2 ? r * 0.72 : r;
  return `M${r1(x + Math.cos(a) * r * 0.34)},${r1(y + Math.sin(a) * r * 0.34)} L${r1(x + Math.cos(a) * end)},${r1(y + Math.sin(a) * end)}`;
}).join(' ');
const footSparkles = (t) => `<rect x="212" y="${H - 48}" width="76" height="28" fill="${t.paper}"/><g class="twinkle">${sparkle(250, H - 34, 12, t.frame)}${sparkle(228, H - 34, 6, t.frame)}${sparkle(272, H - 34, 6, t.frame)}</g>`;

const DRAW_BORDER = {
  ribbon: (t, k) => `${line(t, notched(34, 22), k)}<rect x="196" y="20" width="108" height="30" fill="${t.paper}"/>${bow(t, 250, 34, 0.86)}${footSparkles(t)}`,
  scallop: (t, k) => `<path d="${LACE}" fill="${t.pattern}" fill-opacity=".55" stroke="${t.frame}" stroke-width="${r1(1.8 * k)}" stroke-linejoin="round"/><path d="${rounded(43, 9)}" fill="${t.paper}"/>${line(t, rounded(52, 7), k, 1.3)}`,
  leaf: (t, k) => `${line(t, `M184,34 H444 a22,22 0 0 1 22,22 V${H - 184} M316,${H - 34} H56 a22,22 0 0 1 -22,-22 V184`, k)}
    <g transform="translate(37,37)">${sprigCorner(t, k)}</g><g transform="translate(${W - 37},${H - 37}) rotate(180)">${sprigCorner(t, k)}</g>`,
  bunting: (t, k) => `${line(t, `M30,32 V${H - 56} a22,22 0 0 0 22,22 H${W - 52} a22,22 0 0 0 22,-22 V32`, k)}${swag(t, 30, 250, k)}${swag(t, 250, 470, k)}
    <g fill="${t.script}"><circle cx="30" cy="32" r="4.5"/><circle cx="250" cy="32" r="4.5"/><circle cx="470" cy="32" r="4.5"/></g>${footSparkles(t)}`,
  stars: (t, k) => `<path d="${rounded(36, 20)}" fill="none" stroke="${t.frame}" stroke-width="${r1(4.2 * k ** 0.4)}" stroke-linecap="round" stroke-dasharray="0 13.02"/>
    ${[[1, 1], [-1, -1]].map(([sx, sy]) => `<g transform="translate(${sx > 0 ? 0 : W},${sy > 0 ? 0 : H}) scale(${sx},${sy})"><path d="M20,20 H122 V52 H52 V122 H20 Z" fill="${t.paper}"/><g class="twinkle">${sparkle(48, 48, 25, t.frame)}${sparkle(90, 35, 12, t.script)}${sparkle(35, 90, 14, t.pattern)}${sparkle(114, 40, 6, t.frame)}${sparkle(41, 116, 6, t.script)}</g></g>`).join('')}`,
  firework: (t, k) => `${line(t, `M56,34 H${W - 116} M${W - 34},118 V${H - 56} a22,22 0 0 1 -22,22 H116 M34,${H - 118} V56 a22,22 0 0 1 22,-22`, k)}
    <g class="twinkle" fill="none" stroke-linecap="round"><path d="${burst(W - 60, 60, 41, 16)}" stroke="${t.frame}" stroke-width="${r1(3 * k ** 0.6)}"/><path d="${burst(60, H - 60, 41, 16)}" stroke="${t.frame}" stroke-width="${r1(3 * k ** 0.6)}"/></g>
    <g fill="${t.script}"><circle cx="${W - 60}" cy="60" r="4.5"/><circle cx="60" cy="${H - 60}" r="4.5"/></g>
    <g class="twinkle">${sparkle(W - 108, 34, 8, t.script)}${sparkle(W - 34, 110, 8, t.script)}${sparkle(108, H - 34, 8, t.script)}${sparkle(34, H - 110, 8, t.script)}</g>`,
};
const drawBorder = (t, border, k = 1) => DRAW_BORDER[Object.hasOwn(DRAW_BORDER, border ?? '') ? border : 'ribbon'](t, k);

// Inside right: writing paper with the chosen border.
export function letterSvg(design) {
  const t = THEMES[design.theme];
  return sheet(t, drawBorder(t, design.border));
}

export function backSvg(design) {
  const t = THEMES[design.theme];
  return sheet(t, `${patterned(t, design.pattern)}<g transform="translate(250,596)"><ellipse rx="62" ry="34" fill="${t.paper}"/><ellipse rx="56" ry="28" fill="none" stroke="${t.frame}" stroke-width="1.6"/><text class="small" y="7" font-size="20" text-anchor="middle" fill="${t.script}">ส.ค.ส.</text></g>`);
}

export function patternThumb(pattern, theme) {
  const t = THEMES[theme];
  return `<svg viewBox="8 90 170 170" aria-hidden="true"><rect y="80" width="230" height="230" fill="${t.paper}"/>${DRAW_PATTERN[pattern](t)}</svg>`;
}
// A close-up of the part that sets each border apart; the number is where the crop starts from the left.
const CLOSE_UP = { ribbon: 110, scallop: 6, leaf: 6, bunting: 110, stars: 6, firework: 214 };
export function borderThumb(border, theme) {
  const t = THEMES[theme];
  return `<svg viewBox="${CLOSE_UP[border]} 4 280 146" aria-hidden="true"><rect width="500" height="700" fill="${t.paper}"/>${drawBorder(t, border, 1.5)}</svg>`;
}
export const headlineThumb = (headline) => `<svg viewBox="20 10 460 240" aria-hidden="true">${lettering(headline, 'currentColor')}</svg>`;

export function salutation(to) {
  if (!to) return '';
  return THAI.test(to) ? `ถึง ${to}` : `Dear ${to},`;
}

// Dragging: a full spin sideways, a gentle tilt up and down.
export const turn = ({ x, y }, dx, dy) => ({ x: Math.max(-38, Math.min(38, x - dy * 0.32)), y: y + dx * 0.5 });
export const nearestFront = (y) => Math.round(y / 360) * 360 || 0;
export const restingAngle = (y) => {
  const side = Math.round(y / 180) * 180 || 0;
  return Math.abs(y - side) <= 35 ? y : side;
};

export function applyTheme(theme) {
  const root = document.documentElement.style;
  for (const [key, value] of Object.entries(THEMES[theme])) if (key !== 'name') root.setProperty(`--${key}`, value);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[theme].page);
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lets the card lean toward the pointer and be spun by hand. A tap still counts as a tap.
function makeSpinnable(host, spin, onTap) {
  let angle = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, speed = 0;
  let from = null, dragged = false, spun = false, movedAt = 0, frameId = 0;
  const wake = () => { frameId ||= requestAnimationFrame(tick); };
  function tick() {
    frameId = 0;
    lean.x += (aim.x - lean.x) * 0.12; lean.y += (aim.y - lean.y) * 0.12;
    if (!from && spun) {
      if (Math.abs(speed) > 1) { angle.y += speed; speed *= 0.95; }
      else { angle.y = restingAngle(angle.y + speed * 19); speed = 0; spun = false; spin.classList.add('settle'); }
    }
    spin.style.setProperty('--rx', `${r1(angle.x + lean.x)}deg`);
    spin.style.setProperty('--ry', `${r1(angle.y + lean.y)}deg`);
    spin.style.setProperty('--sheen', `${r1(5 + (angle.y + lean.y) * 6)}%`);
    if (spun || Math.abs(aim.x - lean.x) + Math.abs(aim.y - lean.y) > 0.05) wake();
  }
  host.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    from = { x: e.clientX, y: e.clientY }; dragged = false; spun = false; speed = 0;
    spin.classList.remove('settle');
  });
  addEventListener('pointermove', (e) => {
    if (from) {
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!dragged && Math.hypot(dx, dy) < 6) return;
      if (!dragged) { dragged = true; spun = true; host.classList.add('dragging'); }
      angle = turn(angle, dx, dy); speed = calm() ? 0 : Math.max(-7, Math.min(7, dx * 0.32));
      movedAt = e.timeStamp;
      from = { x: e.clientX, y: e.clientY };
      return wake();
    }
    if (e.pointerType !== 'mouse' || calm()) return;
    const box = host.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width - 0.5, py = (e.clientY - box.top) / box.height - 0.5;
    const near = Math.abs(px) < 0.6 && Math.abs(py) < 0.6;
    aim = near ? { x: -py * 13, y: px * 19 } : { x: 0, y: 0 };
    wake();
  });
  const release = (e) => {
    if (e.timeStamp - movedAt > 90) speed = 0; // held still before letting go: no throw
    from = null; host.classList.remove('dragging'); wake();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  spin.addEventListener('click', () => { if (dragged) dragged = false; else onTap(); });
  spin.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
    if (step) { e.preventDefault(); spin.classList.add('settle'); angle = turn(angle, ...step); wake(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); }
  });
  return { faceFront() { speed = 0; spun = false; angle = { x: 0, y: nearestFront(angle.y) }; spin.classList.add('settle'); wake(); } };
}

export function mountCard(host, design, { hints = false, onTap = null } = {}) {
  host.innerHTML = `<div class="spin"><div class="float"><div class="card">
    <div class="inside"><div class="face page"><div class="paper"></div><div class="letter"><p class="to"></p><p class="body"></p><p class="from"></p></div><i class="shade"></i></div><div class="face outer"></div></div>
    <div class="cover"><div class="face front"></div><div class="face back"></div></div></div></div></div>`;
  const $ = (s) => host.querySelector(s);
  const card = $('.card'), letter = $('.letter'), spin = $('.spin');
  let drawn = '', revealTimer = 0, spinner = null;

  function write(el, text, hint) {
    const shown = text || (hints ? hint : '');
    el.replaceChildren(...shown.split('\n').map((line, i) => {
      const span = document.createElement('span');
      span.textContent = line || '\u00A0';
      span.style.setProperty('--i', i);
      return span;
    }));
    el.classList.toggle('hint', !text);
    el.hidden = !shown;
  }
  function fit() {
    // Closed, the card uses the whole stage. Open, it shrinks just enough for both pages to show.
    const stage = host.closest('.stage');
    if (stage) host.style.setProperty('--open', Math.min(1, (stage.clientWidth * 0.92) / (2 * spin.offsetWidth)).toFixed(3));
    let size = 5.1;
    do { letter.style.setProperty('--fs', size); size -= 0.15; } while (letter.scrollHeight > letter.clientHeight + 1 && size > 2.2);
  }
  function update(next) {
    const key = [next.theme, next.pattern, next.picture, next.headline, next.border].join('|');
    if (key !== drawn) {
      $('.front').innerHTML = coverSvg(next);
      $('.back').innerHTML = endpaperSvg(next);
      $('.paper').innerHTML = letterSvg(next);
      $('.outer').innerHTML = backSvg(next);
      drawn = key;
    }
    card.classList.remove('reveal');
    write($('.to'), salutation(next.to), 'ถึง …');
    write($('.body'), next.letter, 'ข้อความของคุณจะอยู่ตรงนี้');
    write($('.from'), next.from, 'จาก …');
    fit();
  }
  function setOpen(open) {
    const was = card.classList.contains('open');
    if (open !== was) {
      card.classList.toggle('open', open);
      card.classList.toggle('closing', !open);
      card.classList.toggle('reveal', open);
      clearTimeout(revealTimer);
      if (open) revealTimer = setTimeout(() => card.classList.remove('reveal'), 6000);
    }
    $('.page').toggleAttribute('inert', !open);
    spinner?.faceFront();
    return open;
  }

  if (onTap) {
    spin.tabIndex = 0;
    spin.setAttribute('role', 'group');
    spin.setAttribute('aria-label', 'การ์ด กด Enter เพื่อเปิดหรือพับ กดลูกศรเพื่อหมุน');
    spinner = makeSpinnable(host, spin, onTap);
  }
  update(design);
  setOpen(false);
  document.fonts.ready.then(fit);
  document.fonts.load('400 16px Trirong', 'สวัสดี Happy').then(fit, () => {});
  const watch = new ResizeObserver(fit);
  watch.observe(card);
  watch.observe(host);
  return { update, setOpen, get open() { return card.classList.contains('open'); } };
}
