// Draws the six pictures that sit inside the card's oval frame. Run: npm run art
import { writeFileSync } from 'node:fs';

const W = 300, H = 380;
const r1 = (n) => Math.round(n * 10) / 10;

function random(seed) {
  let s = seed;
  return (min = 0, max = 1) => {
    s = (s * 16807) % 2147483647;
    return min + (s / 2147483647) * (max - min);
  };
}

const sky = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${
  stops.map(([at, color, o = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;
const glow = (id, color, o = 0.9) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

function burst(cx, cy, r, color, tip, n = 16) {
  let out = `<g class="fw" style="--d:${-((cx * 7 + cy * 3) % 44) / 10}s">`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, long = i % 2 === 0;
    const from = r * 0.24, to = long ? r : r * 0.68;
    const p = (d) => `${r1(cx + Math.cos(a) * d)},${r1(cy + Math.sin(a) * d + (d * d) / (r * 11))}`;
    out += `<path d="M${p(from)} Q${p(to * 0.7)} ${p(to)}" stroke="${color}" stroke-width="${long ? 2.4 : 1.8}" stroke-linecap="round" fill="none"/>`;
    const [x, y] = p(to + (long ? 6 : 5)).split(',');
    out += `<circle cx="${x}" cy="${y}" r="${long ? 2.6 : 1.7}" fill="${tip}"/>`;
  }
  return `${out}</g>`;
}

function stars(seed, n, maxY, color = '#FFF6DA') {
  const rnd = random(seed);
  return Array.from({ length: n }, () =>
    `<circle cx="${r1(rnd(10, 290))}" cy="${r1(rnd(8, maxY))}" r="${r1(rnd(0.7, 1.8))}" fill="${color}" opacity="${r1(rnd(0.5, 1))}"/>`).join('');
}

function bulbs(x1, y1, x2, y2, sag, n, colors) {
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag;
  let out = `<path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}" fill="none" stroke="#5B4660" stroke-width="1.6"/>`;
  for (let i = 1; i < n; i++) {
    const t = i / n, u = 1 - t;
    const x = r1(u * u * x1 + 2 * u * t * cx + t * t * x2), y = r1(u * u * y1 + 2 * u * t * cy + t * t * y2);
    out += `<g class="tw" style="--d:${-i * 0.37}s"><circle cx="${x}" cy="${y + 4}" r="8" fill="${colors[i % colors.length]}" opacity=".25"/><circle cx="${x}" cy="${y + 4}" r="3.6" fill="${colors[i % colors.length]}"/></g>`;
  }
  return out;
}

const DIGITS = {
  2: 'M-5,-4.5 a5,5 0 0 1 10,0 c0,4.5 -8,7 -10,12.5 h10.5',
  0: 'M0,-9.5 c-7.5,0 -7.5,17.5 0,17.5 c7.5,0 7.5,-17.5 0,-17.5 z',
  7: 'M-5.5,-9 h11 c-4,5 -6,10 -6.5,17',
};
const digit = (d, x, y, scale, color, width = 3.4) =>
  `<path d="${DIGITS[d]}" transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

function prang(x, base, h, w, light, dark, gold) {
  const X = (f) => r1(x + w * f), Y = (f) => r1(base - h * f);
  const half = (s) => `M${x},${base} H${X(s * 0.5)} L${X(s * 0.43)},${Y(0.15)} H${X(s * 0.36)} L${X(s * 0.29)},${Y(0.32)} H${X(s * 0.22)} L${X(s * 0.17)},${Y(0.47)} C${X(s * 0.19)},${Y(0.7)} ${X(s * 0.1)},${Y(0.86)} ${x},${Y(0.9)} Z`;
  const bands = [0.15, 0.32, 0.47].map((f, i) => `<path d="M${X([-0.46, -0.32, -0.2][i])},${Y(f)} H${X([0.46, 0.32, 0.2][i])}" stroke="${gold}" stroke-width="${r1(w * 0.035)}" stroke-linecap="round"/>`).join('');
  const ribs = [0.56, 0.65, 0.74].map((f, i) => `<path d="M${X([-0.15, -0.125, -0.09][i])},${Y(f)} Q${x},${Y(f - 0.025)} ${X([0.15, 0.125, 0.09][i])},${Y(f)}" stroke="${gold}" stroke-width="1.4" fill="none"/>`).join('');
  return `<path d="${half(-1)}" fill="${light}"/><path d="${half(1)}" fill="${dark}"/>${bands}${ribs}
  <path d="M${x},${Y(0.9)} V${Y(1)}" stroke="${gold}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M${X(-0.07)},${Y(0.32)} V${Y(0.39)} a${r1(w * 0.07)},${r1(w * 0.08)} 0 0 1 ${r1(w * 0.14)},0 V${Y(0.32)} Z" fill="#7A4A5C"/>`;
}

function windows(seed, x, y, w, h, stepX, stepY, lit) {
  const rnd = random(seed);
  let out = '';
  for (let wy = y; wy < y + h; wy += stepY) for (let wx = x; wx < x + w; wx += stepX) {
    if (rnd() < 0.72) out += `<rect x="${r1(wx)}" y="${r1(wy)}" width="${r1(stepX * 0.5)}" height="${r1(stepY * 0.52)}" rx="1" fill="${lit[Math.floor(rnd(0, lit.length))]}"/>`;
  }
  return out;
}

const pine = (x, y, s, c1, c2) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-2.5" y="-6" width="5" height="10" fill="#6B4A4A"/><path d="M0,-62 L-13,-40 H-7 L-18,-22 H-10 L-23,-4 H23 L10,-22 H18 L7,-40 H13 Z" fill="${c1}"/><path d="M0,-62 L13,-40 H7 L18,-22 H10 L23,-4 H0 Z" fill="${c2}"/></g>`;

function river() {
  const rnd = random(77);
  let shimmer = '';
  for (let i = 0; i < 34; i++) {
    const y = 252 + i * 3.7, w = rnd(10, 34), x = 150 + rnd(-1, 1) * (30 + i * 3.2);
    shimmer += `<path class="tw" style="--d:${-(i % 9) * 0.4}s" d="M${r1(x - w / 2)},${r1(y)} h${r1(w)}" stroke="${['#FFD88A', '#F9A9B8', '#FFF0C9', '#B9A2E8'][i % 4]}" stroke-width="2" stroke-linecap="round" opacity="${r1(rnd(0.35, 0.85))}"/>`;
  }
  return `<defs>${sky('s', [[0, '#2C2F66'], [0.5, '#7B5BA0'], [1, '#F6AFA6']])}${sky('w', [[0, '#8A619F'], [1, '#2B2D60']])}${glow('g', '#FFC7B8')}</defs>
  <rect width="300" height="246" fill="url(#s)"/>${stars(5, 40, 170)}
  <circle cx="150" cy="96" r="92" fill="url(#g)" opacity=".5"/>
  ${burst(150, 88, 58, '#FFB3C6', '#FFE3EA', 18)}${burst(66, 128, 34, '#FFD27A', '#FFF1C9', 14)}${burst(238, 122, 38, '#A9E3D6', '#E6FFF8', 14)}
  <path d="M0,246 V218 q14,-16 30,-6 q14,-14 32,0 q14,-10 26,4 h124 q12,-16 28,-6 q16,-14 32,0 q14,-10 28,2 V246 Z" fill="#4C4478"/>
  ${prang(98, 244, 62, 42, '#F4D3B4', '#DDAF9C', '#FFE29A')}${prang(202, 244, 62, 42, '#F4D3B4', '#DDAF9C', '#FFE29A')}
  ${prang(150, 244, 122, 84, '#FFEBCB', '#EBC3A6', '#F3B95F')}
  <rect x="58" y="240" width="184" height="9" rx="3" fill="#C98F87"/>
  <rect y="246" width="300" height="134" fill="url(#w)"/>${shimmer}
  <g class="bob"><g transform="translate(150,322)">
    <ellipse cx="0" cy="20" rx="74" ry="6" fill="#1F2150" opacity=".5"/>
    <path d="M-86,-12 C-66,10 -40,18 0,18 C44,18 66,8 92,-20 C70,-4 48,2 0,2 C-44,2 -68,-2 -86,-12 Z" fill="#B65A4C"/>
    <path d="M-78,-6 C-58,6 -38,10 0,10 C44,10 64,2 82,-12" fill="none" stroke="#FFD88A" stroke-width="2.4"/>
    <path d="M-42,2 V-24 M42,2 V-24" stroke="#6A3A44" stroke-width="3"/>
    <path d="M-52,-22 Q0,-46 52,-22 Z" fill="#F4B25E"/><path d="M-52,-22 H52" stroke="#C97B3E" stroke-width="3" stroke-linecap="round"/>
    <circle cx="-15" cy="-10" r="6.5" fill="#F7CDB5"/><path d="M-26,4 q0,-9 11,-9 q11,0 11,9 Z" fill="#E77C9E"/><path d="M-21.5,-11 a6.6,6.6 0 0 1 13,0 q-6,-3 -13,0" fill="#4A3148"/>
    <circle cx="13" cy="-10" r="6.5" fill="#F7CDB5"/><path d="M2,4 q0,-9 11,-9 q11,0 11,9 Z" fill="#7DBBA6"/><path d="M6.5,-11 a6.6,6.6 0 0 1 13,0 q-6,-3 -13,0" fill="#4A3148"/>
  </g>${bulbs(108, 302, 192, 302, 12, 7, ['#FFD88A', '#FFB3C6'])}</g>`;
}

function lamb() {
  let wool = '';
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    wool += `<circle cx="${r1(150 + Math.cos(a) * 58)}" cy="${r1(262 + Math.sin(a) * 47)}" r="19"/>`;
  }
  const flags = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const t = i / 6, x = 22 + t * 256, y = 52 + 4 * 24 * t * (1 - t);
    return `<path d="M${r1(x - 13)},${r1(y)} h26 l-13,24 z" fill="${['#F08AA5', '#FFD27A', '#8CC9B5', '#B79BE0'][i % 4]}"/>`;
  }).join('');
  const balloon = (d, x, y, c, dark) => `<g class="sway" style="--d:${-x / 40}s"><path d="M${x},${y + 24} Q${x + (150 - x) * 0.2},${y + 80} ${x < 150 ? 96 : 204},232" fill="none" stroke="#B98B8B" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="20" ry="24" fill="${c}"/><path d="M${x - 11},${y - 9} q3,-8 9,-9" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/><path d="M${x - 4},${y + 28} h8 l-4,-6 z" fill="${c}"/>${digit(d, x, y + 1, 1, dark)}</g>`;
  return `<defs>${sky('s', [[0, '#BFE0EA'], [0.55, '#FDE6D6'], [1, '#FBC9C4']])}${glow('g', '#FFF3C9')}</defs>
  <rect width="300" height="380" fill="url(#s)"/><circle cx="150" cy="190" r="130" fill="url(#g)"/>
  <path d="M0,266 Q70,214 150,252 T300,238 V380 H0 Z" fill="#C6DFB0"/><path d="M0,306 Q90,268 170,300 T300,288 V380 H0 Z" fill="#A5CC98"/><path d="M0,346 Q110,316 300,342 V380 H0 Z" fill="#8ABA85"/>
  <path d="M14,46 Q150,104 286,46" fill="none" stroke="#C48A8A" stroke-width="1.8"/>${flags}
  ${balloon(2, 58, 146, '#F59CB2', '#fff')}${balloon(0, 100, 122, '#FFD27A', '#A5662B')}${balloon(2, 200, 122, '#9AD0BF', '#fff')}${balloon(7, 243, 146, '#BBA3E4', '#fff')}
  <ellipse cx="150" cy="336" rx="66" ry="8" fill="#5E8E63" opacity=".45"/>
  <g class="hop"><g fill="#8A5F5A"><rect x="112" y="296" width="15" height="40" rx="7"/><rect x="173" y="296" width="15" height="40" rx="7"/></g>
  <g fill="#EBD6C6">${wool}</g><g fill="#FFFAF0" transform="translate(-2,-5)">${wool}<ellipse cx="150" cy="262" rx="62" ry="50"/></g>
  <path d="M100,212 q-28,-6 -33,10 q15,14 37,2 z" fill="#F0BFA8"/><path d="M200,212 q28,-6 33,10 q-15,14 -37,2 z" fill="#F0BFA8"/>
  <ellipse cx="150" cy="222" rx="41" ry="43" fill="#FAD9C4"/>
  <g fill="#FFFAF0"><circle cx="124" cy="187" r="14"/><circle cx="142" cy="180" r="16"/><circle cx="162" cy="181" r="15"/><circle cx="178" cy="189" r="12"/></g>
  <path d="M125,224 q7,-8 14,0 M161,224 q7,-8 14,0" stroke="#5B3A41" stroke-width="3.4" stroke-linecap="round" fill="none"/>
  <ellipse cx="121" cy="236" rx="8" ry="5" fill="#F59CB2" opacity=".75"/><ellipse cx="179" cy="236" rx="8" ry="5" fill="#F59CB2" opacity=".75"/>
  <path d="M145,235 h10 l-5,5 z" fill="#C8637A"/><path d="M150,240 q-1,7 -8,6 M150,240 q1,7 8,6" stroke="#5B3A41" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <path d="M126,176 L152,122 L176,174 Q150,162 126,176 Z" fill="#E8799C"/><path d="M137,153 L145,137 L166,152 L170,162 Z M126,176 L131,166 Q152,156 174,169 L176,174 Q150,162 126,176 Z" fill="#FFE1A0"/><circle cx="152" cy="120" r="8" fill="#FFF3D0"/>
  <path d="M108,256 Q150,284 192,256 L190,270 Q150,296 110,270 Z" fill="#D9475C"/><path d="M172,276 l16,30 l-15,5 l-12,-31 z" fill="#C23A50"/><path d="M174,303 l15,-5 M171,297 l15,-5" stroke="#FFD27A" stroke-width="2.4"/></g>
  <g fill="#FFF7DA"><circle cx="40" cy="330" r="3"/><circle cx="58" cy="344" r="2.4"/><circle cx="246" cy="326" r="3"/><circle cx="262" cy="342" r="2.4"/></g>`;
}

function party() {
  const glass = (x, tilt) => `<g transform="translate(${x},262) rotate(${tilt})"><path d="M-15,-54 C-17,-12 -9,6 0,8 C9,6 17,-12 15,-54 Z" fill="#fff" opacity=".45"/><path d="M-14.6,-38 C-14,-10 -8,4 0,6 C8,4 14,-10 14.6,-38 Z" fill="#FFCF6B"/><g class="fizz" fill="#FFF4CF"><circle cx="-4" cy="-10" r="2"/><circle cx="4" cy="-20" r="2.3"/><circle cx="-3" cy="-29" r="1.8"/><circle cx="6" cy="-32" r="1.5"/></g><path d="M0,8 V44" stroke="#fff" stroke-width="3.4" opacity=".85"/><ellipse cx="0" cy="46" rx="14" ry="3.6" fill="#fff" opacity=".85"/><path d="M-10,-46 C-11,-24 -8,-12 -6,-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
  const drip = (x, y, w, c) => `<path d="M${x},${y} h${w} v9 q-6,13 -12,1 q-6,-4 -12,8 q-6,8 -11,-4 q-7,-6 -13,5 q-6,8 -12,-5 q-7,-5 -${r1(w - 60)},-5 Z" fill="${c}"/>`;
  const candle = (d, x) => `<ellipse cx="${x}" cy="154" rx="11" ry="13" fill="#FFE3A0" opacity=".55"/><g class="flick" style="--d:${-x / 90}s"><path d="M${x},145 q7,9 0,14 q-7,-5 0,-14" fill="#F79A3E"/><path d="M${x},151 q3,4 0,7 q-3,-3 0,-7" fill="#FFF1B8"/></g>${digit(d, x, 176, 1.15, '#fff', 7)}${digit(d, x, 176, 1.15, '#D9475C', 4)}`;
  return `<defs>${sky('s', [[0, '#2F3470'], [1, '#B277A8']])}${sky('wall', [[0, '#F7CBB0'], [1, '#EDAB9A']])}${glow('g', '#FFE9B5')}</defs>
  <rect width="300" height="380" fill="url(#wall)"/>
  <rect x="52" y="44" width="196" height="172" rx="98" fill="#FFF6E6"/><rect x="62" y="54" width="176" height="162" rx="88" fill="url(#s)"/>
  <clipPath id="c"><rect x="62" y="54" width="176" height="162" rx="88"/></clipPath>
  <g clip-path="url(#c)">${stars(9, 30, 160)}${burst(112, 106, 32, '#FFB3C6', '#FFE3EA', 14)}${burst(192, 98, 27, '#FFD27A', '#FFF1C9', 12)}
  <path d="M60,216 V178 h20 v-14 h18 v22 h14 v-32 h20 v26 h36 v-20 h18 v-16 h16 v30 h14 v-12 h24 V216 Z" fill="#4C4478"/>${windows(3, 84, 170, 10, 40, 6, 9, ['#FFD88A'])}${windows(4, 116, 162, 14, 50, 6, 9, ['#FFD88A', '#FFB98A'])}${windows(6, 188, 158, 10, 50, 6, 9, ['#FFD88A'])}${windows(8, 220, 182, 16, 30, 6, 9, ['#FFD88A'])}</g>
  <path d="M150,54 V216 M62,136 H238" stroke="#FFF6E6" stroke-width="5"/>
  <path d="M40,40 Q34,120 24,220 Q46,226 66,214 Q58,120 86,42 Z" fill="#E8799C"/><path d="M260,40 Q266,120 276,220 Q254,226 234,214 Q242,120 214,42 Z" fill="#E8799C"/><path d="M52,44 Q46,130 42,216 M74,44 Q56,120 56,212 M248,44 Q254,130 258,216 M226,44 Q244,120 244,212" stroke="#C95B7E" stroke-width="2" fill="none"/>
  ${bulbs(6, 34, 294, 34, 40, 11, ['#FFE08A', '#FFB3C6', '#A9E3D6'])}
  <circle cx="150" cy="180" r="90" fill="url(#g)" opacity=".7"/>
  <path d="M0,300 H300 V380 H0 Z" fill="#FFF6E6"/><path d="M0,300 H300 V312 H0 Z" fill="#F4DCC6"/>
  <path d="${Array.from({ length: 10 }, (_, i) => `M${i * 30},312 q15,20 30,0`).join(' ')}" fill="#fff" stroke="#F0C9B5" stroke-width="1.6"/>
  <ellipse cx="150" cy="304" rx="78" ry="8" fill="#D9A48F" opacity=".5"/>
  <ellipse cx="150" cy="300" rx="72" ry="7" fill="#fff"/>
  <rect x="92" y="246" width="116" height="52" rx="8" fill="#F9B8C6"/>${drip(92, 246, 116, '#FFF6E6')}
  <rect x="110" y="200" width="80" height="48" rx="7" fill="#FBD6DE"/>${drip(110, 200, 80, '#FFF6E6')}
  <g fill="#D9475C"><circle cx="106" cy="286" r="4"/><circle cx="128" cy="288" r="4"/><circle cx="150" cy="289" r="4"/><circle cx="172" cy="288" r="4"/><circle cx="194" cy="286" r="4"/></g>
  ${candle(2, 120)}${candle(0, 140)}${candle(2, 160)}${candle(7, 180)}
  ${glass(58, 8)}${glass(242, -8)}
  <g><rect x="196" y="318" width="44" height="34" rx="4" fill="#8CC9B5"/><rect x="214" y="318" width="8" height="34" fill="#FFE1A0"/><path d="M218,318 q-16,-14 -4,-16 q6,2 4,16 q-2,-14 4,-16 q12,2 -4,16" fill="none" stroke="#E9A93F" stroke-width="3.4"/></g>
  <g><rect x="66" y="322" width="36" height="28" rx="4" fill="#B79BE0"/><rect x="80" y="322" width="7" height="28" fill="#FFF1D0"/><path d="M84,322 q-13,-12 -3,-13 q5,1 3,13 q-1,-12 3,-13 q10,1 -3,13" fill="none" stroke="#FFF1D0" stroke-width="3"/></g>`;
}

function sunrise() {
  const mist = (y, o, seed) => {
    const rnd = random(seed);
    return `<g class="drift" style="--d:${-seed / 2}s" fill="#FFF6EC" opacity="${o}">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${r1(i * 38 + rnd(-12, 12))}" cy="${r1(y + rnd(-5, 5))}" rx="${r1(rnd(34, 52))}" ry="${r1(rnd(8, 14))}"/>`).join('')}</g>`;
  };
  const rays = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i / 12) * Math.PI;
    return `<path d="M${r1(150 + Math.cos(a) * 56)},${r1(192 + Math.sin(a) * 56)} L${r1(150 + Math.cos(a) * (i % 2 ? 72 : 84))},${r1(192 + Math.sin(a) * (i % 2 ? 72 : 84))}"/>`;
  }).join('');
  return `<defs>${sky('s', [[0, '#9FB9E3'], [0.35, '#F3B7C6'], [0.62, '#FFD9A6']])}${glow('g', '#FFF0B8')}${sky('t', [[0, '#FFC65C'], [1, '#F0803C']])}</defs>
  <rect width="300" height="380" fill="url(#s)"/>
  <circle cx="150" cy="192" r="140" fill="url(#g)"/><g class="sunup"><g class="rays" stroke="#FFF3C4" stroke-width="4" stroke-linecap="round">${rays}</g><circle cx="150" cy="192" r="44" fill="#FFE07F"/><circle cx="150" cy="192" r="36" fill="#FFCF5C"/></g>
  <g class="drift" style="--d:-3s" fill="#FFF6EC" opacity=".9"><path d="M36,92 a12,12 0 0 1 22,-6 a14,14 0 0 1 26,4 a9,9 0 0 1 2,18 H40 a9,9 0 0 1 -4,-16 Z"/><path d="M206,70 a10,10 0 0 1 18,-5 a12,12 0 0 1 22,4 a8,8 0 0 1 2,15 H210 a8,8 0 0 1 -4,-14 Z"/></g>
  <path class="glide" d="M96,132 q6,-7 11,0 q6,-7 11,0 M190,118 q5,-6 9,0 q5,-6 9,0 M176,140 q4,-5 7,0 q4,-5 7,0" stroke="#7A5470" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M0,218 L42,178 L74,204 L112,166 L150,202 L194,160 L232,200 L264,176 L300,208 V260 H0 Z" fill="#C79BC0"/>${mist(222, 0.8, 11)}
  <path d="M0,250 L36,216 L82,246 L128,212 L176,248 L226,210 L270,240 L300,222 V300 H0 Z" fill="#9A7DB5"/>${mist(256, 0.85, 23)}
  <path d="M0,284 Q50,250 104,272 T214,266 T300,262 V330 H0 Z" fill="#6E6A9E"/>${mist(290, 0.75, 31)}
  <path d="M0,318 Q80,292 160,306 T300,300 V380 H0 Z" fill="#5F8A70"/><path d="M0,344 Q120,318 300,336 V380 H0 Z" fill="#4C7560"/>
  ${pine(48, 326, 0.95, '#3F6B58', '#33584A')}${pine(76, 332, 0.66, '#4A7A64', '#3D6655')}${pine(252, 320, 0.9, '#3F6B58', '#33584A')}
  <ellipse cx="158" cy="342" rx="62" ry="6" fill="#36584A" opacity=".5"/>
  <path d="M104,340 L152,276 L210,340 Z" fill="url(#t)"/><path d="M152,276 L210,340 H168 Z" fill="#D9632C"/><path d="M152,276 L134,340 H168 Z" fill="#FFF0B8"/><path d="M152,276 L144,340 M152,276 V270" stroke="#A3481F" stroke-width="2.4" stroke-linecap="round"/><path d="M104,340 L92,346 M210,340 L222,346" stroke="#FFF0B8" stroke-width="2"/>
  <g transform="translate(228,346)"><rect x="-8" y="-13" width="16" height="13" rx="3" fill="#FFF6EC"/><path d="M8,-10 a4.5,4.5 0 0 1 0,8" fill="none" stroke="#FFF6EC" stroke-width="2.6"/><path class="steam" d="M-4,-19 q-3,-5 0,-9 M3,-19 q-3,-5 0,-9" stroke="#FFF6EC" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
}

function lanterns() {
  const lantern = (x, y, s, tilt = 0) => `<g transform="translate(${x},${y}) scale(${s}) rotate(${tilt})"><circle r="40" fill="url(#g)"/><path d="M-13,16 C-17,-2 -17,-20 0,-21 C17,-20 17,-2 13,16 Z" fill="url(#l)"/><path d="M-4,16 C-6,0 -6,-16 0,-21 C6,-16 6,0 4,16" fill="#FFF0B0" opacity=".55"/><ellipse cx="0" cy="16" rx="13" ry="3.4" fill="#FFF3C4"/></g>`;
  const field = [[150, 92, 1.35, -3], [84, 66, 0.8, 6], [222, 60, 0.9, -6], [56, 134, 1.0, 4], [250, 132, 0.78, -5], [104, 150, 0.6, 2], [198, 146, 0.68, -3], [132, 36, 0.5, 4], [184, 26, 0.42, 0], [36, 92, 0.44, 0], [272, 92, 0.42, 0], [72, 188, 0.42, 3], [232, 184, 0.46, 0], [156, 170, 0.4, 0]];
  const person = (x, c, hair) => `<g transform="translate(${x},346)"><path d="M-12,22 Q-13,-6 0,-8 Q13,-6 12,22 Z" fill="${c}"/><circle cx="0" cy="-16" r="9.5" fill="${hair}"/></g>`;
  return `<defs>${sky('s', [[0, '#232656'], [0.6, '#5B4A8E'], [1, '#D88A9A']])}${sky('l', [[0, '#F9B45A'], [0.6, '#FFCB70'], [1, '#F4803F']])}${glow('g', '#FFC36B', 0.6)}</defs>
  <rect width="300" height="380" fill="url(#s)"/>${stars(21, 60, 230)}
  <path d="M0,262 L50,220 L96,252 L142,208 L196,250 L246,214 L300,248 V320 H0 Z" fill="#4B4180"/><path d="M0,290 Q70,256 150,280 T300,270 V340 H0 Z" fill="#3B3569"/>
  <g transform="translate(150,304)"><path d="M-46,0 V-14 H46 V0 Z" fill="#F0C9A0"/><path d="M-32,-14 C-32,-40 -18,-46 -9,-52 L0,-96 L9,-52 C18,-46 32,-40 32,-14 Z" fill="#FFDF9A"/><path d="M0,-96 L9,-52 C18,-46 32,-40 32,-14 H0 Z" fill="#E9B868"/><path d="M-32,-20 H32 M-25,-34 H25 M-12,-48 H12" stroke="#C98B42" stroke-width="2.4"/><path d="M0,-96 V-106" stroke="#FFDF9A" stroke-width="2.6" stroke-linecap="round"/></g>
  <g><path d="M34,306 L64,270 L94,306 Z" fill="#8A4A5C"/><path d="M42,296 L64,262 L86,296 Z" fill="#A85C68"/><rect x="44" y="304" width="40" height="18" fill="#F0C9A0"/><rect x="58" y="308" width="12" height="14" fill="#7A3F50"/><path d="M206,306 L236,270 L266,306 Z" fill="#8A4A5C"/><path d="M214,296 L236,262 L258,296 Z" fill="#A85C68"/><rect x="216" y="304" width="40" height="18" fill="#F0C9A0"/><rect x="230" y="308" width="12" height="14" fill="#7A3F50"/></g>
  <path d="M0,326 Q80,304 150,314 T300,310 V380 H0 Z" fill="#2B2850"/>
  ${field.map((f, i) => `<g class="lift" style="--t:${9 + (i % 5) * 1.6}s;--d:${-i * 2.3}s">${lantern(...f)}</g>`).join('')}
  <g class="tw">${lantern(150, 306, 0.95)}</g>${person(126, '#E8799C', '#3A2438')}${person(174, '#7DBBA6', '#4A2E30')}
  <path d="M132,340 L141,324 M168,340 L159,324" stroke="#F7CDB5" stroke-width="5" stroke-linecap="round"/>`;
}

function countdown() {
  const rnd = random(404);
  const confetti = Array.from({ length: 46 }, (_, i) => {
    const x = r1(rnd(12, 288)), y = r1(rnd(20, 330)), c = ['#F59CB2', '#FFD27A', '#A9E3D6', '#fff', '#BBA3E4'][Math.floor(rnd(0, 5))];
    const bit = rnd() > 0.5 ? `<circle cx="${x}" cy="${y}" r="${r1(rnd(1.6, 3))}" fill="${c}"/>` : `<rect x="${x}" y="${y}" width="7" height="3.6" rx="1.4" fill="${c}" transform="rotate(${Math.round(rnd(0, 180))} ${x} ${y})"/>`;
    return `<g class="fall" style="--t:${5 + (i % 4)}s;--d:${-i * 0.7}s">${bit}</g>`;
  }).join('');
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `<path d="M${r1(150 + Math.cos(a) * 40)},${r1(190 + Math.sin(a) * 40)} L${r1(150 + Math.cos(a) * (i % 3 ? 44 : 34))},${r1(190 + Math.sin(a) * (i % 3 ? 44 : 34))}"/>`;
  }).join('');
  const block = (x, w, top, c, seed) => `<rect x="${x}" y="${top}" width="${w}" height="${380 - top}" rx="3" fill="${c}"/>${windows(seed, x + 6, top + 9, w - 13, 330 - top, 11, 15, ['#FFD88A', '#FFE9B5', '#FFB98A'])}`;
  return `<defs>${sky('s', [[0, '#27306B'], [0.55, '#6E589F'], [1, '#F1A3A9']])}${glow('g', '#FFE2A0')}</defs>
  <rect width="300" height="380" fill="url(#s)"/>${stars(13, 40, 200)}
  ${burst(64, 96, 42, '#FFB3C6', '#FFE3EA', 16)}${burst(236, 90, 44, '#FFD27A', '#FFF1C9', 16)}${burst(150, 40, 26, '#A9E3D6', '#E6FFF8', 12)}
  ${block(-6, 44, 236, '#5A4C88', 3)}${block(262, 46, 226, '#5A4C88', 4)}${block(30, 46, 206, '#74609F', 5)}${block(224, 46, 214, '#74609F', 6)}
  <circle cx="150" cy="190" r="108" fill="url(#g)" opacity=".75"/>
  <path d="M96,146 L150,76 L204,146 Z" fill="#D9475C"/><path d="M150,76 L204,146 H150 Z" fill="#B8354B"/><path d="M150,76 V60" stroke="#FFD27A" stroke-width="3.4" stroke-linecap="round"/><path d="M150,58 l12,5 l-12,5 z" fill="#FFD27A"/>
  <rect x="92" y="142" width="116" height="10" rx="4" fill="#FFF3DC"/><rect x="98" y="150" width="104" height="240" fill="#FCE3C6"/><rect x="150" y="150" width="52" height="240" fill="#F2CDAB"/>
  <circle cx="150" cy="190" r="50" fill="#E9A93F"/><circle cx="150" cy="190" r="45" fill="#FFFBF0"/><g stroke="#8A5A4A" stroke-width="2.6" stroke-linecap="round">${ticks}</g>
  <path d="M150,190 L147.5,164" stroke="#5B3A41" stroke-width="5" stroke-linecap="round"/><path class="tick" d="M150,190 L146,154" stroke="#D9475C" stroke-width="3" stroke-linecap="round"/><circle cx="150" cy="190" r="5" fill="#5B3A41"/>
  <rect x="92" y="246" width="116" height="8" rx="3" fill="#FFF3DC"/>
  <g transform="translate(150,278)">${digit(2, -33, 0, 1.15, '#D9475C', 4)}${digit(0, -11, 0, 1.15, '#D9475C', 4)}${digit(2, 11, 0, 1.15, '#D9475C', 4)}${digit(7, 33, 0, 1.15, '#D9475C', 4)}</g>
  <path d="M136,380 V326 a14,14 0 0 1 28,0 V380 Z" fill="#8A4A5C"/>
  ${pine(84, 372, 0.95, '#4F8A78', '#3E7264')}${pine(216, 372, 0.95, '#4F8A78', '#3E7264')}
  <path d="M0,362 Q80,346 150,354 T300,350 V380 H0 Z" fill="#FFF3E4"/>
  ${bulbs(98, 304, 202, 304, 18, 8, ['#FFD88A', '#FFB3C6', '#A9E3D6'])}${confetti}`;
}

const MOTION = `<style>
.fw,.sway,.hop,.flick,.rays{transform-box:fill-box}
.fw{transform-origin:center;animation:fw 4.4s var(--d) infinite}
.tw{animation:tw 2.6s var(--d,0s) ease-in-out infinite}
.bob{animation:bob 4.5s ease-in-out infinite}
.sway{transform-origin:50% 100%;animation:sway 3.8s var(--d) ease-in-out infinite}
.hop{transform-origin:50% 100%;animation:hop 1.8s ease-in-out infinite}
.fizz{animation:fizz 1.8s linear infinite}
.flick{transform-origin:50% 100%;animation:flick .7s var(--d) ease-in-out infinite alternate}
.drift{animation:drift 11s var(--d) ease-in-out infinite alternate}
.sunup{animation:sunup 5s cubic-bezier(.2,.7,.2,1) both}
.rays{transform-origin:50% 100%;animation:rays 3.4s ease-in-out infinite}
.glide{animation:glide 9s ease-in-out infinite alternate}
.steam{animation:steam 2.6s ease-in-out infinite}
.lift{animation:lift var(--t) var(--d) linear infinite}
.fall{animation:fall var(--t) var(--d) linear infinite}
.tick{transform-origin:150px 190px;animation:tick 6s steps(1) infinite}
@keyframes fw{0%{transform:scale(.04);opacity:0;animation-timing-function:cubic-bezier(.1,.75,.25,1)}6%{opacity:1}42%{transform:scale(1);opacity:1}78%,100%{transform:translateY(5px) scale(1.07);opacity:0}}
@keyframes tw{50%{opacity:.35}}
@keyframes bob{50%{transform:translateY(-4px) rotate(.6deg)}}
@keyframes sway{0%,100%{transform:rotate(-2.4deg)}50%{transform:rotate(2.4deg)}}
@keyframes hop{0%,55%,100%{transform:scale(1.015,.985)}25%{transform:translateY(-11px) scale(.985,1.02)}}
@keyframes fizz{0%{transform:translateY(6px);opacity:.2}50%{opacity:1}100%{transform:translateY(-7px);opacity:.2}}
@keyframes flick{to{transform:scale(.86,1.16) rotate(3deg)}}
@keyframes drift{from{transform:translateX(-14px)}to{transform:translateX(16px)}}
@keyframes sunup{from{transform:translateY(70px)}}
@keyframes rays{50%{transform:scale(1.07);opacity:.65}}
@keyframes glide{from{transform:translate(-14px,5px)}to{transform:translate(20px,-9px)}}
@keyframes steam{0%{transform:translateY(3px);opacity:0}50%{opacity:1}100%{transform:translateY(-7px);opacity:0}}
@keyframes lift{0%{transform:translateY(64px);opacity:0}14%,82%{opacity:1}100%{transform:translateY(-92px);opacity:0}}
@keyframes fall{0%{transform:translateY(-55px);opacity:0}14%,84%{opacity:1}100%{transform:translate(7px,85px);opacity:0}}
@keyframes tick{0%{transform:rotate(-18deg)}20%{transform:rotate(-12deg)}40%{transform:rotate(-6deg)}60%,100%{transform:rotate(6deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;

// One grade over every picture (softer, slightly warm), so the six look like a set.
function grade(hex) {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(full.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const L = (0.2105 * l + 0.7936 * m - 0.0041 * s) * 0.9 + 0.075;
  const A = (1.978 * l - 2.4286 * m + 0.4506 * s) * 0.6 + 0.004, B = (0.0259 * l + 0.7828 * m - 0.8087 * s) * 0.6 + 0.008;
  const l2 = (L + 0.3963 * A + 0.2158 * B) ** 3, m2 = (L - 0.1056 * A - 0.0639 * B) ** 3, s2 = (L - 0.0895 * A - 1.2915 * B) ** 3;
  return '#' + [4.0767 * l2 - 3.3077 * m2 + 0.231 * s2, -1.2685 * l2 + 2.6098 * m2 - 0.3413 * s2, -0.0042 * l2 - 0.7034 * m2 + 1.7076 * s2]
    .map((v) => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0'); }).join('');
}

for (const [name, draw] of Object.entries({ river, lamb, party, sunrise, lanterns, countdown })) {
  const drawing = draw().replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, grade);
  const file = (motion) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${motion}${drawing}</svg>\n`;
  writeFileSync(new URL(`../public/art/${name}.svg`, import.meta.url), file(MOTION));
  writeFileSync(new URL(`../public/art/${name}-still.svg`, import.meta.url), file(''));
}
