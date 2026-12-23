import { applyTheme, mountCard, coverSvg, letterSvg, patternThumb } from './card.js';
import { SAMPLES, THEMES } from './design.js';
import { wireLookup } from './lookup.js';
import { startSky } from './sky.js';
import { newYearNote } from './when.js';

const $ = (id) => document.getElementById(id);
applyTheme('cherry');

const fan = [
  { theme: 'lavender', pattern: 'sparkles', picture: 'lanterns', headline: 'Happy New Year' },
  { theme: 'mandarin', pattern: 'gingham', picture: 'lamb', headline: 'ส่งความสุข' },
  { theme: 'cherry', pattern: 'stripes', picture: 'river', headline: 'สวัสดีปีใหม่' },
];
document.querySelectorAll('.fan > div').forEach((el, i) => mountCard(el, { to: '', letter: '', from: '', ...fan[i] }));

const note = newYearNote(new Date());
$('countdown').textContent = note;
$('countdown').hidden = !note;

$('art-cover').innerHTML = [['loops', 'pistachio'], ['waves', 'mandarin'], ['gingham', 'cherry']]
  .map(([pattern, theme]) => `<span>${patternThumb(pattern, theme)}</span>`).join('');
$('art-letter').insertAdjacentHTML('afterbegin', letterSvg({ theme: 'cherry', border: 'leaf' }));

// Six cards pegged to a string; each one opens the maker with that look already chosen.
$('line').innerHTML = Object.entries(SAMPLES).map(([id, sample]) => `<li>
  <svg class="string" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0,1 Q50,27 100,1" fill="none" vector-effect="non-scaling-stroke"/></svg>
  <a href="/make?style=${id}" aria-label="แต่งต่อจากแบบ${THEMES[id].name}"><span class="hung">${coverSvg(sample, { still: true })}</span>
    <svg class="peg" viewBox="0 0 12 30" aria-hidden="true"><rect x="1" y="1" width="10" height="28" rx="3"/><path d="M1,12 H11"/></svg>
    <span class="name">${THEMES[id].name}</span></a></li>`).join('');

$('copy-discord').addEventListener('click', async () => {
  const name = $('discord').textContent.replace('@', '');
  try {
    await navigator.clipboard.writeText(name);
    $('copy-note').textContent = 'คัดลอกแล้ว นำไปวางในช่องเพิ่มเพื่อนของ Discord ได้เลย';
  } catch {
    getSelection().selectAllChildren($('discord'));
    $('copy-note').textContent = 'เลือกชื่อไว้ให้แล้ว กดคัดลอกได้เลย';
  }
});

wireLookup($('open-form'));
startSky('cherry');
if (location.hash === '#code') $('code').focus();
