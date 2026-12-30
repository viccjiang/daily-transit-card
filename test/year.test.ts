import assert from 'node:assert/strict';
import test from 'node:test';
import { placeLabels, overlaps } from '../src/eclipse.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';
import { describeYear, yearChart, yearOf, yearStart } from '../src/year.ts';

const YEARS = Array.from({ length: 35 }, (_, i) => 2026 + i);
const position = (moment: number, body: number) => {
  const { gate, line } = calculateTransit(new Date(moment)).bodies[body]!;
  return `${gate}.${line}`;
};

test('流年起點與公開的時刻一致', () => {
  for (const [year, published] of [[2026, '2026-01-22T00:54'], [2027, '2027-01-22T06:40']] as const) {
    assert.equal(yearStart(year).toISOString().slice(0, 16), published);
  }
});

test('每年都從太陽進入 41.1 的那一刻開始', () => {
  for (const year of YEARS) {
    const start = yearStart(year).getTime();
    assert.equal(position(start, 0), '41.1', `${year}`);
    assert.equal(position(start, 1), '31.1', `${year}`);
    assert.equal(position(start - 2000, 0), '60.6', `${year}`);
  }
});

test('換年當天才切換到新的流年，之前仍是前一年', () => {
  const expected = {
    '2026-12-24': 2026, '2027-01-01': 2026, '2027-01-21': 2026, '2027-01-22': 2027,
    '2027-12-31': 2027, '2028-01-21': 2027, '2028-01-22': 2028, '2029-01-22': 2029,
  };
  for (const [date, year] of Object.entries(expected)) assert.equal(yearOf(date), year, date);
});

test('前後兩個流年首尾相接，日期以台灣時間表示', () => {
  const [now, next] = [yearChart(2026), yearChart(2027)];
  assert.equal(now.start, '2026-01-22 08:54');
  assert.equal(now.end, next.start);
  assert.deepEqual(describeYear(now).channels.map((c) => c.key), ['37-40']);
  assert.deepEqual(describeYear(next).channels, []);
});

test('流年圓盤的天體標籤互不重疊', () => {
  for (const year of YEARS) {
    const { bodies } = calculateTransit(yearStart(year));
    const placed = placeLabels(bodies.map((b) => b.longitude - bodies[0]!.longitude));
    placed.forEach((p, i) => {
      for (const q of placed.slice(i + 1)) assert.ok(!overlaps(p, q), `${year} ${bodies[i]!.body}`);
    });
  }
});
