import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newYearNote } from '../public/js/when.js';

test('counts whole calendar days, whatever the time of day', () => {
  assert.equal(newYearNote(new Date(2026, 11, 23, 0, 5)), 'อีก 9 วันถึงปีใหม่ 2570');
  assert.equal(newYearNote(new Date(2026, 11, 23, 23, 55)), 'อีก 9 วันถึงปีใหม่ 2570');
});

test('the last day of the year reads as tomorrow', () => {
  assert.equal(newYearNote(new Date(2026, 11, 31, 23, 59)), 'พรุ่งนี้ปีใหม่ 2570 แล้ว');
});

test('says nothing once the new year is here', () => {
  assert.equal(newYearNote(new Date(2027, 0, 1)), '');
  assert.equal(newYearNote(new Date(2027, 5, 1)), '');
});
