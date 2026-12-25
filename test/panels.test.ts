import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { PANEL_WIDTH, renderCard, renderDiscPanel, renderTextPanel, TEXT_PANEL } from '../src/card.ts';
import { datesBetween, momentOf } from '../src/dates.ts';
import { calculateTransit } from '../src/ephemeris/transit.ts';

/** 手機上 README 內容約 358px 寬。 */
const PHONE = 358 / TEXT_PANEL;
/** 2031-11-23 接通 9 條通道，是二十年內最多的一天，隔天是 8 條。 */
const DATES = [...datesBetween('2027-01-01', '2027-12-31'), '2028-06-20', '2031-11-23', '2031-11-24'];
const draw = (render: typeof renderCard, date: string) => render(date, calculateTransit(momentOf(date)));

/** 文字塊裡的每段文字，寬度以全形 1em、半形 0.56em 估算，座標換算到圖塊本身。 */
function texts(svg: string) {
  const [, dx, dy] = svg.match(/<g transform="translate\(([\d.-]+) ([\d.-]+)\)">/)!.map(Number) as [number, number, number];
  return [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" .*?font-size="([\d.]+)".*?text-anchor="(\w+)"(?: letter-spacing="([\d.]+)")?>([^<]+)</g)].map((m) => {
    const [x, y, size, spacing] = [Number(m[1]) + dx, Number(m[2]) + dy, Number(m[3]), Number(m[5] ?? 0)];
    const width = [...m[6]!].reduce((sum, c) => sum + (c > '\u2e80' ? size : size * 0.56) + spacing, 0);
    const left = m[4] === 'end' ? x - width : x;
    return { content: m[6]!, size, left, right: left + width, top: y - size * 0.86, bottom: y + size * 0.12 };
  });
}

test('兩塊一樣大，並排時才會對齊', () => {
  const size = (svg: string) => svg.match(/^<svg [^>]*?(width="\d+" height="\d+")/)![1];
  const disc = size(draw(renderDiscPanel, '2026-12-24'));
  assert.equal(disc, size(draw(renderTextPanel, '2026-12-24')));
  assert.ok(disc!.startsWith(`width="${PANEL_WIDTH}"`));
});

test('文字塊的文字都在版面內，彼此不重疊', () => {
  for (const date of DATES) {
    const svg = draw(renderTextPanel, date);
    assert.doesNotMatch(svg, /undefined|NaN/, date);
    const height = Number(svg.match(/viewBox="0 0 \d+ ([\d.]+)"/)![1]);
    const items = texts(svg);
    assert.ok(items.length >= 17, date);
    items.forEach((a, i) => {
      assert.ok(a.left >= 36 && a.right <= TEXT_PANEL - 36, `${date} ${a.content} 超出左右`);
      assert.ok(a.top >= 16 && a.bottom <= height - 16, `${date} ${a.content} 超出上下`);
      for (const b of items.slice(i + 1)) {
        const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        assert.ok(apart, `${date} ${a.content}、${b.content} 重疊`);
      }
    });
  }
});

test('圓盤塊的天體標籤不會被左右邊緣切到', () => {
  for (const date of datesBetween('2026-12-23', '2028-12-31')) {
    const svg = draw(renderDiscPanel, date);
    const half = Number(svg.match(/viewBox="0 0 (\d+) /)![1]) / 2;
    const labels = [...svg.matchAll(/<text x="([\d.-]+)"[^>]*?font-size="(13|17)"[^>]*text-anchor="middle"[^>]*>([^<]+)</g)];
    assert.equal(labels.length, 26, date);
    for (const [, x, size, content] of labels) {
      const width = [...content!].reduce((sum, c) => sum + Number(size) * (c > '\u2e80' ? 1 : 0.56), 0);
      assert.ok(Math.abs(Number(x)) + width / 2 <= half - 6, `${date} ${content} 太靠近邊緣`);
    }
  }
});

test('說明在手機上至少 11px', () => {
  for (const date of ['2026-12-24', '2027-11-24']) {
    const sentences = texts(draw(renderTextPanel, date)).filter((t) => /^[^\d]{7,}$/.test(t.content));
    assert.ok(sentences.length >= 4, date);
    for (const { content, size } of sentences) assert.ok(size * PHONE >= 11, `${content} 只有 ${(size * PHONE).toFixed(1)}px`);
  }
});

test('兩塊合起來的文字與完整卡片相同', () => {
  const words = (svg: string) => [...svg.matchAll(/<text [^>]*>([^<]+)</g)].map((m) => m[1]!).sort();
  for (const date of ['2026-12-24', '2028-06-20', '2031-11-23']) {
    assert.deepEqual([...words(draw(renderDiscPanel, date)), ...words(draw(renderTextPanel, date))].sort(), words(draw(renderCard, date)), date);
  }
});

test('README 只用相對路徑的一般圖片，手機 App 才能顯示', () => {
  const root = new URL('../', import.meta.url);
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const block = readme.match(/<!-- card:start -->([\s\S]*?)<!-- card:end -->/)![1]!;
  assert.doesNotMatch(block, /<picture|<source|https?:/);
  const [, disc, text] = block.match(/<p align="center"><img src="([^"]+)-disc\.svg"[^>]*><img src="([^"]+)-text\.svg"[^>]*><\/p>/)!;
  assert.equal(disc, text);
  for (const suffix of ['', '-disc', '-text']) assert.ok(existsSync(new URL(`${disc}${suffix}.svg`, root)), suffix);
});
