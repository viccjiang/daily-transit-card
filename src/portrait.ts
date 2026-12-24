import { SIZE } from './bodygraph/layout.ts';
import { renderBodyGraph } from './bodygraph/render.ts';
import { cardDocument, clauses, describe, type Described, hexagram, weekday } from './card.ts';
import { PORTRAIT_RING, renderEclipse } from './eclipse.ts';
import type { Transit } from './ephemeris/transit.ts';
import { moonPhase } from './moon.ts';
import { COLOR, text } from './svg.ts';

/**
 * 手機與平板用的直式卡片。手機上的 README 約 358px 寬，也就是這裡的一半，
 * 所以說明至少要 24 才會有 12px。
 */
export const WIDTH = 720;
const HEIGHT = 1744;
/** 圖檔本身的寬度。手機會自動縮到螢幕寬，平板則維持這個寬度，不會佔滿好幾個畫面。 */
const DISPLAY_WIDTH = 480;

const LEFT = 44;
const RIGHT = WIDTH - LEFT;
const COLUMN = 332;
const COLUMN_WIDTH = RIGHT - LEFT - COLUMN;

const DISC_X = WIDTH / 2;
const DISC_Y = 760;
export const FIGURE_SCALE = 0.63;
/** 閘門數字的字級，再大就會有相鄰的數字互相壓到。 */
export const GATE_SIZES = { active: 26, idle: 21 };

const rule = (y: number) => `<path d="M${LEFT} ${y}H${RIGHT}" stroke="${COLOR.hair}" stroke-width="1.5"/>`;
const sentence = (theme: string) => theme.replace(/。$/, '');

export function renderPortraitCard(date: string, transit: Transit): string {
  const { main, bodies, channels } = describe(transit);
  const [sun, earth, moon] = main as [Described, Described, Described];
  const out: string[] = [];

  out.push(`<g transform="translate(${DISC_X} ${DISC_Y})">${renderEclipse(bodies, PORTRAIT_RING)}</g>`);
  const figureX = DISC_X - (SIZE.width / 2) * FIGURE_SCALE;
  const figureY = DISC_Y - (SIZE.height / 2) * FIGURE_SCALE;
  out.push(`<g transform="translate(${figureX.toFixed(1)} ${figureY.toFixed(1)}) scale(${FIGURE_SCALE})">${renderBodyGraph(transit, GATE_SIZES)}</g>`);
  out.push(`<rect width="${WIDTH}" height="${HEIGHT}" rx="14" filter="url(#grain)" opacity=".13"/>`);

  out.push(text(LEFT, 72, '人類圖流日', { size: 24, fill: COLOR.soft, spacing: 3 }));
  out.push(text(RIGHT, 72, `${date.replaceAll('-', '.')} ${weekday(date)}`, { size: 24, fill: COLOR.soft, anchor: 'end' }));

  out.push(text(LEFT, 154, sun.label, { size: 25, fill: COLOR.soft }));
  out.push(text(LEFT + 66, 156, sun.position, { size: 38 }));
  out.push(text(RIGHT - 76, 154, `${sun.hexagram}卦`, { size: 25, fill: COLOR.soft, anchor: 'end' }));
  out.push(hexagram(RIGHT, 130, 58, sun.gate, sun.line));
  out.push(text(LEFT - 4, 256, sun.name, { size: 92, weight: 200, spacing: 4 }));
  out.push(text(LEFT, 318, sentence(sun.theme), { size: 30, spacing: 0.8 }));

  out.push(rule(1196));
  [earth, moon].forEach((b, i) => {
    const x = LEFT + i * COLUMN;
    const indent = b.body === 'moon' ? 38 : 0;
    if (indent) out.push(moonPhase(x + 13, 1244, 13, moon.longitude - sun.longitude));
    out.push(text(x + indent, 1253, b.label, { size: 24, fill: COLOR.soft }));
    out.push(text(x + indent + 62, 1255, b.position, { size: 33 }));
    out.push(hexagram(x + COLUMN_WIDTH, 1230, 38, b.gate, b.line));
    out.push(text(x - 2, 1328, b.name, { size: Math.min(50, COLUMN_WIDTH / [...b.name].length - 2), weight: 200, spacing: 2 }));
    clauses(b.theme).forEach((line, n) => out.push(text(x, 1380 + n * 39, line, { size: 26, spacing: 0.8 })));
  });

  out.push(rule(1462));
  out.push(text(LEFT, 1514, channels.length ? '接通的通道' : '今天沒有接通的通道', { size: 24, fill: COLOR.soft }));
  // 少數日子會接通 7、8 條，列距縮小才放得下。
  const pitch = channels.length > 6 ? 36 : 46;
  channels.forEach((c, i) => {
    const x = LEFT + (i % 2) * COLUMN;
    const y = 1562 + Math.floor(i / 2) * pitch;
    out.push(text(x, y, c.key, { size: 28, fill: COLOR.soft }));
    out.push(text(x + 92, y, c.name, { size: 31 }));
    if (channels.length === 1) out.push(text(x, y + 47, sentence(c.theme), { size: 26, spacing: 0.8 }));
    if (channels.length === 2) clauses(c.theme).forEach((line, n) => out.push(text(x, y + 43 + n * 36, line, { size: 25, spacing: 0.8 })));
  });

  out.push(text(LEFT, HEIGHT - 36, '台灣時間 20:00 的天體位置', { size: 20, fill: COLOR.soft }));

  return cardDocument({ date, main, width: WIDTH, height: HEIGHT, displayWidth: DISPLAY_WIDTH, radius: 14, body: out });
}
