import assert from 'node:assert/strict';
import test from 'node:test';
import { channelHours, hoursLabel } from '../src/channel-hours.ts';
import { momentOf } from '../src/dates.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';

test('只有部分時間接通的通道標出時段，整天接通的不標', () => {
  // 2026-12-25 月亮 14:32 進入閘門 62、23:26 離開，與土星所在的 17 接通。
  const labels = [...channelHours('2026-12-25')].map(([key, spans]) => [key, hoursLabel(spans)]);
  assert.deepEqual(labels, [['10-20', ''], ['17-62', '（約 14:30～23:30）']]);
});

test('時段的寫法', () => {
  assert.equal(hoursLabel([{ from: 0, to: 1440 }]), '');
  assert.equal(hoursLabel([{ from: 0, to: 1270 }]), '（約 21:10 前）');
  assert.equal(hoursLabel([{ from: 540, to: 1440 }]), '（約 09:00 起）');
  assert.equal(hoursLabel([{ from: 870, to: 1410 }]), '（約 14:30～23:30）');
  assert.equal(hoursLabel([{ from: 0, to: 480 }, { from: 1260, to: 1440 }]), '（約 08:00 前、21:00 起）');
});

test('卡片上的通道，時段都包含中午 12:00', () => {
  for (const date of ['2026-12-23', '2027-01-15', '2028-06-20', '2031-11-23']) {
    const hours = channelHours(date);
    const atNoon = [...hours].filter(([, spans]) => spans.some(({ from, to }) => from < 720 && to > 720));
    assert.deepEqual(
      new Set(atNoon.map(([key]) => key)),
      new Set(calculateTransit(momentOf(date)).channels.map((c) => c.gates.join('-'))),
      date,
    );
  }
});
