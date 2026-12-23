import { applyTheme, mountCard } from './card.js';
import { wireLookup } from './lookup.js';
import { startSky } from './sky.js';

const design = JSON.parse(document.getElementById('card-data')?.textContent ?? 'null');
const app = document.getElementById('app');
if (design) {
  applyTheme(design.theme);
  app.className = 'view-main';
  app.innerHTML = `<h1 class="for"></h1><section class="stage"><div class="card-box arrive"></div>
    <p class="hint-line">แตะเพื่อเปิด ลากเพื่อหมุนดูรอบๆ</p>
    <div class="stage-actions"><button type="button" class="btn quiet">เปิดการ์ด</button></div></section>`;
  app.querySelector('.for').textContent = design.to ? `มีการ์ดถึง ${design.to}` : 'มีการ์ดถึงคุณ';
  const sky = startSky(design.theme), button = app.querySelector('button');
  const toggle = () => {
    const open = card.setOpen(!card.open);
    button.textContent = open ? 'พับการ์ด' : 'เปิดการ์ด';
    if (open) sky.celebrate();
  };
  const card = mountCard(app.querySelector('.card-box'), design, { onTap: toggle });
  button.addEventListener('click', toggle);
} else {
  applyTheme('cherry');
  app.className = 'missing';
  app.innerHTML = `<section class="panel choice"><h1>ไม่พบการ์ดใบนี้</h1><p>ลิงก์อาจพิมพ์ผิดไปตัวหนึ่ง ลองใส่รหัสอีกครั้ง</p>
    <form novalidate><label for="code">รหัสหรือชื่อลิงก์</label><input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="เช่น 7K2MQX">
    <p class="error" aria-live="polite"></p><button class="btn">เปิดการ์ด</button></form></section>`;
  wireLookup(app.querySelector('form'));
}
