import assert from 'node:assert/strict';
import test from 'node:test';
import { channelTexts, gateTexts, renderCard, wrap } from '../src/card.ts';
import { datesBetween, momentOf } from '../src/dates.ts';
import { CHANNELS } from '../src/ephemeris/gate-channels.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';
import { hexagramLines } from '../src/hexagram.ts';

const bits = (gate: number) => hexagramLines(gate).map(Number).join('');

test('64 卦互不重複，且兩兩符合通行本的覆卦或錯卦關係', () => {
  const all = Array.from({ length: 64 }, (_, i) => bits(i + 1));
  assert.equal(new Set(all).size, 64);
  for (let i = 0; i < 64; i += 2) {
    const flipped = [...all[i]!].reverse().join('');
    const opposite = [...all[i]!].map((b) => (b === '1' ? '0' : '1')).join('');
    assert.equal(all[i + 1], flipped === all[i] ? opposite : flipped, `第 ${i + 1}、${i + 2} 卦`);
  }
});

test('已知卦象由下往上排列', () => {
  assert.equal(bits(11), '111000'); // 地天泰：乾在下
  assert.equal(bits(3), '100010'); // 水雷屯：震在下
  assert.equal(bits(10), '110111'); // 天澤履：兌在下
});

test('64 閘門與 36 通道都有文案', () => {
  for (let gate = 1; gate <= 64; gate++) assert.ok(gateTexts[gate], `閘門 ${gate}`);
  assert.equal(CHANNELS.length, 36);
  for (const { gates } of CHANNELS) assert.ok(channelTexts[gates.join('-')], gates.join('-'));
});

test('閘門說明拆行後不超過版面字數', () => {
  for (const { theme } of Object.values(gateTexts)) {
    for (const line of wrap(theme, 10)) assert.ok([...line].length <= 10, theme);
  }
});

test('一整年都能產生卡片，且沒有缺值', () => {
  for (const date of datesBetween('2028-01-01', '2028-12-31')) {
    assert.doesNotMatch(renderCard(date, calculateTransit(momentOf(date))), /undefined|NaN/, date);
  }
});

test('日期範圍可跨年，起訖都包含', () => {
  assert.deepEqual(datesBetween('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.deepEqual(datesBetween('2026-12-23', '2026-12-22'), []);
});
