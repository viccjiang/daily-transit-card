import { SIZE } from './bodygraph/layout.ts';
import { renderBodyGraph } from './bodygraph/render.ts';
import { ECLIPSE_DEFS, LANDSCAPE_RING, renderEclipse } from './eclipse.ts';
import type { BodyName, Transit } from './ephemeris/transit.ts';
import { hexagramLines } from './hexagram.ts';
import { moonPhase } from './moon.ts';
import { COLOR, escapeXml, text } from './svg.ts';
import content from './text.json' with { type: 'json' };

const WIDTH = 1280;
const HEIGHT = 720;
/** 日蝕圓盤的圓心，以及人體圖放進圓盤的縮放比例。 */
const DISC_X = 400;
const DISC_Y = HEIGHT / 2;
const FIGURE_SCALE = 0.5;
/** 右側文字欄，下半部分成兩欄。 */
const LEFT = 804;
const RIGHT = 1220;
const COLUMN = 220;
const COLUMN_WIDTH = RIGHT - LEFT - COLUMN;

const BODY_LABELS: Record<BodyName, string> = {
  sun: '太陽', earth: '地球', moon: '月亮',
  northNode: '北交點', southNode: '南交點',
  mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星',
  uranus: '天王星', neptune: '海王星', pluto: '冥王星',
};

interface GateText { name: string; hexagram: string; theme: string }
interface ChannelText { name: string; theme: string }
export const gateTexts: Record<string, GateText> = content.gates;
export const channelTexts: Record<string, ChannelText> = content.channels;

/** 把流日結果配上中文文案，供卡片與 README 共用。 */
export function describe(transit: Transit) {
  const bodies = transit.bodies.map((b) => ({
    body: b.body,
    label: BODY_LABELS[b.body],
    gate: b.gate,
    line: b.line,
    position: `${b.gate}.${b.line}`,
    longitude: b.longitude,
    ...gateTexts[b.gate]!,
  }));
  return {
    bodies,
    main: bodies.slice(0, 3),
    channels: transit.channels.map((c) => {
      const key = c.gates.join('-');
      return { key, ...channelTexts[key]! };
    }),
  };
}

export type Described = ReturnType<typeof describe>['main'][number];

export function weekday(date: string): string {
  return `星期${'日一二三四五六'[new Date(`${date}T00:00:00Z`).getUTCDay()]}`;
}

const rule = (y: number) => `<path d="M${LEFT} ${y}H${RIGHT}" stroke="${COLOR.hair}"/>`;

/** 說明固定是「前句，後句。」，窄欄拆成兩行時斷在逗號。 */
export function clauses(theme: string): string[] {
  return theme.replace(/。$/, '').split('，');
}

/** 閘門對應的六爻，當日啟動的爻最亮。 */
export function hexagram(right: number, y: number, width: number, gate: number, activeLine: number): string {
  const [height, gap] = [width / 12, width / 7];
  const half = width * 0.42;
  return hexagramLines(gate)
    .map((solid, i) => {
      const top = (y + (5 - i) * (height + gap)).toFixed(1);
      const color = i + 1 === activeLine ? COLOR.light : COLOR.faint;
      const bar = (x: number, w: number) =>
        `<rect x="${x.toFixed(1)}" y="${top}" width="${w.toFixed(1)}" height="${height.toFixed(1)}" fill="${color}"/>`;
      return solid ? bar(right - width, width) : bar(right - width, half) + bar(right - half, half);
    })
    .join('');
}

interface CardDocument {
  date: string;
  main: Described[];
  width: number;
  height: number;
  /** 圖檔本身的顯示寬度，預設與座標相同。 */
  displayWidth?: number;
  radius: number;
  body: string[];
}

/** 橫式與直式共用的 SVG 外框。 */
export function cardDocument({ date, main, width, height, displayWidth = width, radius, body }: CardDocument): string {
  const title = `${date} 人類圖流日：${main.map((b) => `${b.label} ${b.position} ${b.name}`).join('、')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${displayWidth}" height="${Math.round((height * displayWidth) / width)}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<defs>${ECLIPSE_DEFS}</defs>
<rect width="${width}" height="${height}" rx="${radius}" fill="${COLOR.night}"/>
${body.join('\n')}
</svg>
`;
}

/** 電腦用的橫式卡片。 */
export function renderCard(date: string, transit: Transit): string {
  const { main, bodies, channels } = describe(transit);
  const [sun, earth, moon] = main as [Described, Described, Described];
  const out: string[] = [];
  // 字越大筆畫越細，字距也跟著放寬。
  const display = (x: number, y: number, s: string, size: number, spacing: number) =>
    out.push(text(x, y, s, { size, weight: 200, spacing }));

  out.push(`<g transform="translate(${DISC_X} ${DISC_Y})">${renderEclipse(bodies, LANDSCAPE_RING)}</g>`);
  const figureX = DISC_X - (SIZE.width / 2) * FIGURE_SCALE;
  const figureY = DISC_Y - (SIZE.height / 2) * FIGURE_SCALE;
  out.push(`<g transform="translate(${figureX} ${figureY}) scale(${FIGURE_SCALE})">${renderBodyGraph(transit)}</g>`);
  out.push(`<rect width="${WIDTH}" height="${HEIGHT}" rx="10" filter="url(#grain)" opacity=".13"/>`);
  out.push(text(40, HEIGHT - 32, '台灣時間 20:00 的天體位置', { size: 14, fill: COLOR.soft }));

  out.push(text(LEFT, 68, '人類圖流日', { size: 17, fill: COLOR.soft, spacing: 3 }));
  out.push(text(RIGHT, 68, `${date.replaceAll('-', '.')} ${weekday(date)}`, { size: 17, fill: COLOR.soft, anchor: 'end' }));

  // 太陽是當天的主調，獨佔最大的字級。
  out.push(text(LEFT, 158, sun.label, { size: 17, fill: COLOR.soft }));
  out.push(text(LEFT + 46, 160, sun.position, { size: 26 }));
  out.push(text(RIGHT - 58, 158, `${sun.hexagram}卦`, { size: 17, fill: COLOR.soft, anchor: 'end' }));
  out.push(hexagram(RIGHT, 142, 42, sun.gate, sun.line));
  display(LEFT - 3, 242, sun.name, 66, 3);
  out.push(text(LEFT, 294, sun.theme.replace(/。$/, ''), { size: 21, spacing: 0.6 }));

  out.push(rule(338));
  [earth, moon].forEach((b, i) => {
    const x = LEFT + i * COLUMN;
    const indent = b.body === 'moon' ? 28 : 0;
    if (indent) out.push(moonPhase(x + 9, 380, 9, moon.longitude - sun.longitude));
    out.push(text(x + indent, 386, b.label, { size: 16, fill: COLOR.soft }));
    out.push(text(x + indent + 42, 387, b.position, { size: 22 }));
    out.push(hexagram(x + COLUMN_WIDTH, 370, 26, b.gate, b.line));
    display(x - 1, 440, b.name, Math.min(36, COLUMN_WIDTH / [...b.name].length - 1.5), 1.5);
    clauses(b.theme).forEach((line, n) => out.push(text(x, 476 + n * 27, line, { size: 18, spacing: 0.6 })));
  });

  out.push(rule(538));
  out.push(text(LEFT, 576, channels.length ? '接通的通道' : '今天沒有接通的通道', { size: 16, fill: COLOR.soft }));
  channels.forEach((c, i) => {
    const x = LEFT + (i % 2) * COLUMN;
    const y = 612 + Math.floor(i / 2) * 33;
    out.push(text(x, y, c.key, { size: 21, fill: COLOR.soft }));
    out.push(text(x + 68, y, c.name, { size: 23 }));
    // 三條以上只列名稱，說明留在 README，版面高度才能每天一致。
    if (channels.length === 1) out.push(text(x, y + 34, c.theme.replace(/。$/, ''), { size: 18, spacing: 0.6 }));
    if (channels.length === 2) clauses(c.theme).forEach((line, n) => out.push(text(x, y + 31 + n * 25, line, { size: 17, spacing: 0.6 })));
  });

  return cardDocument({ date, main, width: WIDTH, height: HEIGHT, radius: 10, body: out });
}
