// The countdown line on the home page. It disappears by itself on New Year's Day.
export function newYearNote(now) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.UTC(2027, 0, 1) - today) / 86_400_000);
  if (days < 1) return '';
  return days === 1 ? 'พรุ่งนี้ปีใหม่ 2570 แล้ว' : `อีก ${days} วันถึงปีใหม่ 2570`;
}
