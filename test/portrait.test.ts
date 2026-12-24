import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { SIZE } from '../src/bodygraph/layout.ts';
import { datesBetween, momentOf } from '../src/dates.ts';
import { overlaps, placeLabels, PORTRAIT_RING } from '../src/eclipse.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';
import { FIGURE_SCALE, renderPortraitCard, WIDTH } from '../src/portrait.ts';

/** 手機上 README 內容約 358px 寬。 */
const PHONE = 358 / WIDTH;
const card = (date: string) => renderPortraitCard(date, calculateTransit(momentOf(date)));

/** 圓盤與人體圖以外的文字，寬度以全形 1em、半形 0.56em 估算。 */
function texts(svg: string) {
  const outside = svg.slice(svg.indexOf('filter="url(#grain)"'));
  return [...outside.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" .*?font-size="([\d.]+)".*?text-anchor="(\w+)"(?: letter-spacing="([\d.]+)")?>([^<]+)</g)].map((m) => {
    const [x, y, size, spacing] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[5] ?? 0)];
    const width = [...m[6]!].reduce((sum, c) => sum + (c > '\u2e80' ? size : size * 0.56) + spacing, 0);
    const left = m[4] === 'end' ? x - width : x;
    return { content: m[6]!, size, left, right: left + width, top: y - size * 0.86, bottom: y + size * 0.12 };
  });
}

test('直式文字都在版面內，彼此不重疊', () => {
  // 2031-11-23 接通 8 條通道，是二十年內最多的一天。
  for (const date of [...datesBetween('2027-01-01', '2027-12-31'), '2028-06-20', '2031-11-23']) {
    const svg = card(date);
    assert.doesNotMatch(svg, /undefined|NaN/, date);
    const items = texts(svg);
    assert.ok(items.length >= 18, date);
    items.forEach((a, i) => {
      assert.ok(a.left >= 36 && a.right <= WIDTH - 36, `${date} ${a.content} 超出版面`);
      for (const b of items.slice(i + 1)) {
        const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        assert.ok(apart, `${date} ${a.content}、${b.content} 重疊`);
      }
    });
  }
});

test('直式的說明在手機上至少 12px', () => {
  for (const date of ['2026-12-24', '2027-01-15', '2027-11-24']) {
    const sentences = texts(card(date)).filter((t) => [...t.content].length >= 7 && /^[^\d]+$/.test(t.content));
    assert.ok(sentences.length >= 5, date);
    for (const { content, size } of sentences) assert.ok(size * PHONE >= 12, `${content} 只有 ${(size * PHONE).toFixed(1)}px`);
  }
});

test('直式的天體標籤不重疊、不超出版面，也不壓到人體圖', () => {
  const figure = (SIZE.width / 2) * FIGURE_SCALE;
  for (const date of datesBetween('2026-12-23', '2028-12-31')) {
    const { bodies } = calculateTransit(momentOf(date));
    const placed = placeLabels(bodies.map((b) => b.longitude - bodies[0]!.longitude), PORTRAIT_RING);
    placed.forEach((p, i) => {
      const name = `${date} ${bodies[i]!.body}`;
      assert.ok(Math.abs(p.x) + PORTRAIT_RING.width / 2 <= WIDTH / 2 - 8, `${name} 超出版面`);
      if (p.inside) assert.ok(Math.abs(p.x) - PORTRAIT_RING.width / 2 >= figure, `${name} 壓到人體圖`);
      for (const q of placed.slice(i + 1)) assert.ok(!overlaps(p, q, PORTRAIT_RING), `${name} 重疊`);
    });
  }
});

test('直式也標出全部 64 個閘門', () => {
  const gates = [...card('2026-12-24').matchAll(/font-size="(?:26|21)"[^>]*text-anchor="middle">(\d+)<\/text>/g)].map((m) => m[1]);
  assert.equal(new Set(gates).size, 64);
});

test('README 預設顯示直式，只有電腦寬度才換成橫式', () => {
  const root = new URL('../', import.meta.url);
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const [, landscape] = readme.match(/<source media="\(min-width: 1012px\)" srcset="(cards\/\d{4}\/\d\d-\d\d\.svg)">/)!;
  const [, portrait] = readme.match(/<img src="(cards\/\d{4}\/\d\d-\d\d-portrait\.svg)"/)!;
  assert.equal(portrait, landscape!.replace('.svg', '-portrait.svg'));
  for (const path of [landscape!, portrait!]) assert.ok(existsSync(new URL(path, root)), path);
});
