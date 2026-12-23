// The air around the card: drifting glints all the time, fireworks and paper bits when it opens.
import { THEMES } from './design.js';

const rand = (min, max) => min + Math.random() * (max - min);

export function startSky(theme) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { celebrate() {} };
  const t = THEMES[theme], colors = [t.script, t.frame, t.paper, t.pattern, t.accent];
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.className = 'sky';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  let w = 0, h = 0;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);

  const glints = Array.from({ length: Math.min(34, Math.round(w / 26)) }, () => ({ x: rand(0, 1), y: rand(0, 1), r: rand(3, 9), rise: rand(5, 15), phase: rand(0, 6.3), color: colors[Math.floor(rand(1, 4))] }));
  let sparks = [], bits = [], last = performance.now();

  function star(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }

  function draw(now) {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const g of glints) {
      g.y -= (g.rise * dt) / h;
      if (g.y < -0.03) { g.y = 1.03; g.x = rand(0, 1); }
      ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now / 1100 + g.phase));
      ctx.fillStyle = g.color;
      star(g.x * w + Math.sin(now / 2600 + g.phase) * 14, g.y * h, g.r);
    }
    ctx.lineCap = 'round';
    for (const s of sparks) {
      if ((s.wait -= dt) > 0) continue;
      s.age += dt;
      const drag = Math.exp(-2.1 * dt);
      s.vx *= drag; s.vy = s.vy * drag + 52 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.085, s.y - s.vy * 0.085); ctx.stroke();
    }
    sparks = sparks.filter((s) => s.age < s.life);
    for (const b of bits) {
      if ((b.wait -= dt) > 0) continue;
      b.y += b.fall * dt; b.x += Math.sin(now / 520 + b.phase) * 34 * dt;
      ctx.globalAlpha = Math.min(1, Math.max(0, (h - b.y) / 160));
      ctx.fillStyle = b.color;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.phase + now / 900); ctx.scale(1, Math.cos(now / 260 + b.phase));
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2); ctx.restore();
    }
    bits = bits.filter((b) => b.y < h + 20);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  function burst(x, y, wait, power) {
    const color = colors[Math.floor(rand(0, 3))], other = colors[Math.floor(rand(0, 3))];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2, v = power * (i % 2 ? 1 : 0.62) * rand(0.92, 1.06);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, wait, age: 0, life: rand(1.2, 1.9), size: i % 2 ? 2.6 : 1.8, color: i % 2 ? color : other });
    }
  }
  return {
    celebrate() {
      const spots = [[0.14, 0.34], [0.86, 0.28], [0.3, 0.14], [0.7, 0.13], [0.09, 0.66], [0.92, 0.62], [0.5, 0.09]];
      const power = Math.min(430, 200 + w * 0.22);
      spots.forEach(([x, y], i) => burst(x * w, y * h, 0.55 + i * 0.3, power * rand(0.75, 1.1)));
      bits = Array.from({ length: Math.min(80, Math.round(w / 12)) }, () => ({ x: rand(0, w), y: -20, fall: rand(70, 160), wait: rand(0.5, 3.2), phase: rand(0, 6.3), size: rand(8, 15), color: colors[Math.floor(rand(0, 5))] }));
    },
  };
}
