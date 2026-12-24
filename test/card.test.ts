import assert from 'node:assert/strict';
import test from 'node:test';
import { renderBodyGraph } from '../src/bodygraph/render.ts';
import { channelTexts, clauses, gateTexts, renderCard } from '../src/card.ts';
import { datesBetween, momentOf } from '../src/dates.ts';
import { CHANNELS } from '../src/ephemeris/gate-channels.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';
import { hexagramLines } from '../src/hexagram.ts';
import { LANDSCAPE_RING, overlaps, placeLabels } from '../src/eclipse.ts';
import { moonPhase } from '../src/moon.ts';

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

test('說明都是「前句，後句。」，在寬欄與窄欄都放得下', () => {
  for (const { theme } of [...Object.values(gateTexts), ...Object.values(channelTexts)]) {
    assert.ok([...theme].length <= 21, theme);
    assert.equal(clauses(theme).length, 2, theme);
    for (const clause of clauses(theme)) assert.ok([...clause].length <= 10, theme);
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

test('月相的亮面在正確的一側，且面積符合日月夾角', () => {
  const litArea = (elongation: number) => {
    const d = moonPhase(0, 0, 10, elongation).match(/<path d="([^"]+)"/)![1]!;
    const [, outer, rx, inner] = d.match(/A10 10 0 0 (\d) 0 10A([\d.]+) 10 0 0 (\d) 0 -10Z/)!;
    const half = Math.PI * 50;
    const crescent = outer === inner ? 1 : -1;
    return { right: outer === '1', ratio: (half + (crescent * half * Number(rx)) / 10) / (half * 2) };
  };
  for (const elongation of [10, 60, 90, 135, 172, 200, 270, 330]) {
    const { right, ratio } = litArea(elongation);
    assert.equal(right, elongation < 180, `${elongation}°`);
    assert.ok(Math.abs(ratio - (1 - Math.cos((elongation * Math.PI) / 180)) / 2) < 0.001, `${elongation}°`);
  }
});

test('太陽固定在正上方，天體標籤互不重疊，也都留在版面內', () => {
  for (const date of datesBetween('2026-12-23', '2028-12-31')) {
    const { bodies } = calculateTransit(momentOf(date));
    const placed = placeLabels(bodies.map((b) => b.longitude - bodies[0]!.longitude), LANDSCAPE_RING);
    assert.ok(Math.abs(placed[0]!.x) < 1e-6 && placed[0]!.y < 0, date);
    placed.forEach((p, i) => {
      assert.ok(Math.abs(p.x) <= 370 && Math.abs(p.y) <= 335, `${date} ${bodies[i]!.body} 超出版面`);
      for (const q of placed.slice(i + 1)) assert.ok(!overlaps(p, q, LANDSCAPE_RING), `${date} ${bodies[i]!.body} 重疊`);
    });
  }
});

test('人體圖標出全部 64 個閘門，當天啟動的才放大', () => {
  const transit = calculateTransit(momentOf('2026-12-23'));
  const labels = [...renderBodyGraph(transit).matchAll(/font-size="(\d+)"[^>]*>(\d+)<\/text>/g)];
  assert.equal(new Set(labels.map((l) => l[2])).size, 64);
  const large = labels.filter((l) => Number(l[1]) > 20).map((l) => Number(l[2]));
  assert.deepEqual(new Set(large), new Set(transit.bodies.map((b) => b.gate)));
});
