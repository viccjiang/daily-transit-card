import assert from 'node:assert/strict';
import test from 'node:test';
import { momentOf } from '../src/dates.ts';
import { longitudeToGate } from '../src/ephemeris/gate-degrees.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';
import { hexagramLines } from '../src/hexagram.ts';
import expected from './fixtures/jpl-longitudes.json' with { type: 'json' };

const angle = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

// 基準值取自 NASA JPL Horizons（地心視黃經，當日春分點）；北交點由其月球軌道根數換算。
for (const [date, reference] of Object.entries(expected)) {
  test(`${date} 的天體位置與 NASA JPL 一致`, () => {
    const bodies = new Map(calculateTransit(momentOf(date)).bodies.map((b) => [b.body as string, b]));
    for (const [name, longitude] of Object.entries(reference)) {
      const actual = bodies.get(name)!;
      const want = longitudeToGate(longitude);
      assert.ok(angle(actual.longitude, longitude) < 0.002, `${name} 差 ${angle(actual.longitude, longitude)}°`);
      assert.equal(`${actual.gate}.${actual.line}`, `${want.gate}.${want.line}`, name);
    }
    assert.ok(Math.abs(angle(bodies.get('earth')!.longitude, bodies.get('sun')!.longitude) - 180) < 1e-9);
    assert.ok(Math.abs(angle(bodies.get('southNode')!.longitude, bodies.get('northNode')!.longitude) - 180) < 1e-9);
  });
}

test('閘門起點符合公開的度數表', () => {
  const [aries, taurus, gemini, cancer, sagittarius, aquarius] = [0, 30, 60, 90, 240, 300];
  const degree = (sign: number, d: number, m: number) => sign + d + m / 60;
  const starts: [number, number][] = [
    [25, degree(aries - 30 + 360, 28, 15)],
    [17, degree(aries, 3, 52.5)],
    [27, degree(taurus, 2, 0)],
    [20, degree(gemini, 0, 7.5)],
    [12, degree(gemini, 22, 37.5)],
    [15, degree(gemini, 28, 15)],
    [52, degree(cancer, 3, 52.5)],
    [10, degree(sagittarius, 28, 15)],
    [41, degree(aquarius, 2, 0)],
  ];
  for (const [gate, start] of starts) {
    const { gate: actual, line } = longitudeToGate(start + 0.001);
    assert.deepEqual([actual, line], [gate, 1]);
  }
});

test('閘門輪上相對的兩個閘門，卦象陰陽完全相反', () => {
  for (let i = 0; i < 64; i++) {
    const a = longitudeToGate(i * 5.625 + 1).gate;
    const b = longitudeToGate(i * 5.625 + 181).gate;
    assert.deepEqual(hexagramLines(a), hexagramLines(b).map((solid) => !solid), `${a} / ${b}`);
  }
});
