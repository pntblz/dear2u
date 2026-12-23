import { normalizeName } from './design.js';

// Wires a "type your code" form: checks the card exists before leaving the page.
export function wireLookup(form) {
  const input = form.querySelector('input'), error = form.querySelector('.error'), button = form.querySelector('button');
  input.addEventListener('input', () => { error.textContent = ''; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = normalizeName(input.value);
    if (!name) { error.textContent = 'ใส่รหัสก่อนนะ'; input.focus(); return; }
    button.disabled = true;
    try {
      const res = await fetch(`/api/names/${encodeURIComponent(name)}`);
      if (!res.ok) throw new Error(res.status);
      if ((await res.json()).exists) { location.href = `/${encodeURIComponent(name)}`; return; }
      error.textContent = 'ไม่พบการ์ดรหัสนี้ ลองเช็กตัวสะกดอีกครั้ง';
      input.focus();
    } catch {
      error.textContent = 'เชื่อมต่อไม่ได้ ลองอีกครั้งนะ';
    } finally {
      button.disabled = false;
    }
  });
}
