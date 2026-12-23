import { SIZE } from './bodygraph/layout.ts';
import { renderBodyGraph } from './bodygraph/render.ts';
import type { BodyName, Transit } from './ephemeris/transit.ts';
import { hexagramLines } from './hexagram.ts';
import { COLOR, escapeXml, MONO, text } from './svg.ts';
import content from './text.json' with { type: 'json' };

const WIDTH = 920;
const PAD = 48;
const RIGHT = WIDTH - PAD;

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
    label: BODY_LABELS[b.body],
    gate: b.gate,
    line: b.line,
    position: `${b.gate}.${b.line}`,
    ...gateTexts[b.gate]!,
  }));
  return {
    main: bodies.slice(0, 3),
    others: bodies.slice(3),
    channels: transit.channels.map((c) => {
      const key = c.gates.join('-');
      return { key, ...channelTexts[key]! };
    }),
  };
}

export function weekday(date: string): string {
  return `星期${'日一二三四五六'[new Date(`${date}T00:00:00Z`).getUTCDay()]}`;
}

/** 說明文字過長時拆成兩行（SVG 文字不會自動換行），優先斷在逗號。 */
export function wrap(sentence: string, max: number): string[] {
  const chars = [...sentence.replace(/。$/, '')];
  if (chars.length <= max) return [chars.join('')];
  const comma = chars.lastIndexOf('，', max - 1);
  const cut = comma > 0 ? comma + 1 : Math.ceil(chars.length / 2);
  return [chars.slice(0, cut).join(''), chars.slice(cut).join('')];
}

const rule = (y: number) => `<path d="M${PAD} ${y}H${RIGHT}" stroke="${COLOR.rule}" stroke-width="1.5"/>`;

/** 閘門對應的六爻，當日啟動的爻以主色標示。 */
function hexagram(x: number, y: number, gate: number, activeLine: number): string {
  const [width, height, gap] = [52, 7, 5];
  return hexagramLines(gate)
    .map((solid, i) => {
      const top = y + (5 - i) * (height + gap);
      const bar = (bx: number, bw: number) =>
        `<rect x="${bx}" y="${top}" width="${bw}" height="${height}" fill="${i + 1 === activeLine ? COLOR.accent : COLOR.hexagramLine}"/>`;
      return solid ? bar(x, width) : bar(x, 22) + bar(x + width - 22, 22);
    })
    .join('');
}

export function renderCard(date: string, transit: Transit): string {
  const { main, others, channels } = describe(transit);
  const out: string[] = [];

  out.push(text(PAD, 80, '人類圖流日', { size: 36, weight: 700 }));
  out.push(text(RIGHT, 80, `${date.replaceAll('-', '.')} ${weekday(date)}`, { size: 26, fill: COLOR.muted, anchor: 'end' }));

  const graphTop = 122;
  out.push(`<g transform="translate(${PAD} ${graphTop})">${renderBodyGraph(transit)}</g>`);

  main.forEach((b, i) => {
    const x = 640;
    const y = 176 + i * 336;
    out.push(text(x, y, `${b.label}・${b.hexagram}卦`, { size: 24, fill: COLOR.muted }));
    out.push(hexagram(RIGHT - 52, y + 18, b.gate, b.line));
    out.push(text(x - 3, y + 78, b.position, { size: 68, weight: 600, font: MONO, fill: i === 0 ? COLOR.accentText : COLOR.text }));
    out.push(text(x, y + 132, b.name, { size: 34, weight: 700 }));
    wrap(b.theme, 10).forEach((l, n) => out.push(text(x, y + 172 + n * 32, l, { size: 22, fill: COLOR.muted })));
  });

  let y = graphTop + SIZE.height + 38;
  out.push(rule(y));
  y += 50;
  out.push(text(PAD, y, '接通的通道', { size: 24, fill: COLOR.muted }));
  if (channels.length === 0) out.push(text(220, y, '今天沒有接通的通道', { size: 24 }));
  channels.forEach((c, i) => {
    if (i > 0) y += 46;
    out.push(text(220, y, c.key, { size: 26, weight: 600, font: MONO, fill: COLOR.accentText }));
    out.push(text(318, y, c.name, { size: 26, weight: 700 }));
    out.push(text(438, y, c.theme.replace(/。$/, ''), { size: 20, fill: COLOR.muted }));
  });

  y += 34;
  out.push(rule(y));
  others.forEach((b, i) => {
    const x = PAD + (i % 5) * 168;
    const rowY = y + 50 + Math.floor(i / 5) * 46;
    out.push(text(x, rowY, b.label, { size: 20, fill: COLOR.muted }));
    out.push(text(x + 70, rowY, b.position, { size: 24, font: MONO }));
  });
  y += 96;

  y += 52;
  out.push(text(PAD, y, '台灣時間 20:00 的天體位置', { size: 20, fill: COLOR.muted }));
  const height = y + 40;

  const title = `${date} 人類圖流日：${main.map((b) => `${b.label} ${b.position} ${b.name}`).join('、')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<rect width="${WIDTH}" height="${height}" rx="20" fill="${COLOR.bg}"/>
${out.join('\n')}
</svg>
`;
}
