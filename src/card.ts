import { SIZE } from './bodygraph/layout.ts';
import { renderBodyGraph } from './bodygraph/render.ts';
import { ECLIPSE_DEFS, renderEclipse } from './eclipse.ts';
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
export const LEFT = 804;
export const RIGHT = 1220;
export const COLUMN = 220;
const COLUMN_WIDTH = RIGHT - LEFT - COLUMN;

/**
 * README 把卡片拆成圓盤與文字兩塊同樣大小的圖：電腦夠寬就並排，手機放不下就上下排列。
 * 820px 剛好放得進電腦版 README 的內容寬度。
 */
export const PANEL_WIDTH = 410;
/** 保留小數，比例才會和圖檔的顯示大小一致，邊緣不會透出一絲背景。 */
const panelHeight = (width: number) => Number(((width * 489) / PANEL_WIDTH).toFixed(2));
const DISC_PANEL = 680;
export const TEXT_PANEL = 570;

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

export const rule = (y: number) => `<path d="M${LEFT} ${y}H${RIGHT}" stroke="${COLOR.hair}"/>`;

/** 說明固定是「前句，後句。」，窄欄拆成兩行時斷在逗號。 */
export function clauses(theme: string): string[] {
  return theme.replace(/。$/, '').split('，');
}

/** 閘門對應的六爻，當日啟動的爻最亮。 */
function hexagram(right: number, y: number, width: number, gate: number, activeLine: number): string {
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
  title: string;
  width: number;
  height: number;
  /** 圖檔本身的顯示寬度，預設與座標相同。 */
  displayWidth?: number;
  radius?: number;
  body: string[];
}

/** 圖檔的文字說明，列出卡片上的重點天體。 */
export const titleOf = (heading: string, bodies: Described[]) =>
  `${heading}：${bodies.map((b) => `${b.label} ${b.position} ${b.name}`).join('、')}`;

/** 整張與兩塊卡片共用的 SVG 外框。 */
function cardDocument({ title, width, height, displayWidth = width, radius = 0, body }: CardDocument): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${displayWidth}" height="${Math.round((height * displayWidth) / width)}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<defs>${ECLIPSE_DEFS}</defs>
<rect width="${width}" height="${height}" rx="${radius}" fill="${COLOR.night}"/>
${body.join('\n')}
</svg>
`;
}

const grain = (width: number, height: number, radius = 0) =>
  `<rect width="${width}" height="${height}" rx="${radius}" filter="url(#grain)" opacity=".13"/>`;

const footnote = (x: number, y: number, content: string) => text(x, y, content, { size: 14, fill: COLOR.soft });
const DAILY_NOTE = '台灣時間 12:00 的天體位置';
const dailyTitle = (date: string, transit: Transit) => titleOf(`${date} 人類圖流日`, describe(transit).main);

/** 日蝕圓盤與站在裡面的人體圖。 */
function disc(transit: Transit, x: number, y: number, fade = 0): string[] {
  const figureX = x - (SIZE.width / 2) * FIGURE_SCALE;
  const figureY = y - (SIZE.height / 2) * FIGURE_SCALE;
  return [
    `<g transform="translate(${x} ${y})">${renderEclipse(describe(transit).bodies, fade)}</g>`,
    `<g transform="translate(${figureX} ${figureY}) scale(${FIGURE_SCALE})">${renderBodyGraph(transit)}</g>`,
  ];
}

/** 大字：字越大筆畫越細，字距也跟著放寬。 */
export const display = (x: number, y: number, s: string, size: number, spacing: number) =>
  text(x, y, s, { size, weight: 200, spacing });

/** 半欄寬的天體：位置、卦象、閘門名稱與說明。icon 是名稱前的圖示與它佔的寬度。 */
export function bodyCell(b: Described, x: number, y: number, icon?: { svg: string; width: number }): string[] {
  const start = x + (icon?.width ?? 0);
  return [
    ...(icon ? [icon.svg] : []),
    text(start, y, b.label, { size: 16, fill: COLOR.soft }),
    text(start + b.label.length * 16 + 10, y + 1, b.position, { size: 22 }),
    hexagram(x + COLUMN_WIDTH, y - 16, 26, b.gate, b.line),
    display(x - 1, y + 54, b.name, Math.min(36, COLUMN_WIDTH / [...b.name].length - 1.5), 1.5),
    ...clauses(b.theme).map((line, n) => text(x, y + 90 + n * 27, line, { size: 18, spacing: 0.6 })),
  ];
}

/** 接通的通道，沒有時顯示 empty。 */
export function channelList(channels: ReturnType<typeof describe>['channels'], top: number, empty: string): string[] {
  const out = [text(LEFT, top, channels.length ? '接通的通道' : empty, { size: 16, fill: COLOR.soft })];
  // 少數日子會接通 7 條以上，列距縮小才放得下；9 條以上連字也要縮小。
  const [first, pitch, size] = channels.length > 8 ? [32, 21, 20] : [36, channels.length > 6 ? 27 : 33, 23];
  channels.forEach((c, i) => {
    const x = LEFT + (i % 2) * COLUMN;
    const y = top + first + Math.floor(i / 2) * pitch;
    out.push(text(x, y, c.key, { size: size - 2, fill: COLOR.soft }));
    out.push(text(x + 68, y, c.name, { size }));
    // 三條以上只列名稱，說明留在 README，版面高度才能每天一致。
    if (channels.length === 1) out.push(text(x, y + 34, c.theme.replace(/。$/, ''), { size: 18, spacing: 0.6 }));
    if (channels.length === 2) clauses(c.theme).forEach((line, n) => out.push(text(x, y + 31 + n * 25, line, { size: 17, spacing: 0.6 })));
  });
  return out;
}

/** 右側的文字欄，座標以整張卡片為準。 */
function words(date: string, transit: Transit): string[] {
  const { main, channels } = describe(transit);
  const [sun, earth, moon] = main as [Described, Described, Described];
  const out: string[] = [];

  out.push(text(LEFT, 68, '人類圖流日', { size: 17, fill: COLOR.soft, spacing: 3 }));
  out.push(text(RIGHT, 68, `${date.replaceAll('-', '.')} ${weekday(date)}`, { size: 17, fill: COLOR.soft, anchor: 'end' }));

  // 太陽是當天的主調，獨佔最大的字級。
  out.push(text(LEFT, 158, sun.label, { size: 17, fill: COLOR.soft }));
  out.push(text(LEFT + 46, 160, sun.position, { size: 26 }));
  out.push(text(RIGHT - 58, 158, `${sun.hexagram}卦`, { size: 17, fill: COLOR.soft, anchor: 'end' }));
  out.push(hexagram(RIGHT, 142, 42, sun.gate, sun.line));
  out.push(display(LEFT - 3, 242, sun.name, 66, 3));
  out.push(text(LEFT, 294, sun.theme.replace(/。$/, ''), { size: 21, spacing: 0.6 }));

  out.push(rule(338));
  const phase = moonPhase(LEFT + COLUMN + 9, 380, 9, moon.longitude - sun.longitude);
  out.push(...bodyCell(earth, LEFT, 386), ...bodyCell(moon, LEFT + COLUMN, 386, { svg: phase, width: 28 }));

  out.push(rule(538), ...channelList(channels, 576, '12:00 沒有接通的通道'));
  return out;
}

/** 完整的橫式卡片。 */
export function renderCard(date: string, transit: Transit): string {
  const body = [...disc(transit, DISC_X, DISC_Y), grain(WIDTH, HEIGHT, 10), footnote(40, HEIGHT - 32, DAILY_NOTE), ...words(date, transit)];
  return cardDocument({ title: dailyTitle(date, transit), width: WIDTH, height: HEIGHT, radius: 10, body });
}

/** 左塊的外框：圓盤與人體圖，note 是左下角的說明。 */
export function discPanel(title: string, transit: Transit, note: string): string {
  const height = panelHeight(DISC_PANEL);
  const center = DISC_PANEL / 2;
  const body = [...disc(transit, center, height / 2, center), grain(DISC_PANEL, height), footnote(30, height - 30, note)];
  return cardDocument({ title, width: DISC_PANEL, height, displayWidth: PANEL_WIDTH, body });
}

/** 右塊的外框：文字欄置中。 */
export function textPanel(title: string, content: string[]): string {
  const height = panelHeight(TEXT_PANEL);
  const x = (TEXT_PANEL - (RIGHT - LEFT)) / 2 - LEFT;
  const body = [grain(TEXT_PANEL, height), `<g transform="translate(${x} -33)">`, ...content, '</g>'];
  return cardDocument({ title, width: TEXT_PANEL, height, displayWidth: PANEL_WIDTH, body });
}

/** README 左塊（手機在上）：圓盤與人體圖。 */
export const renderDiscPanel = (date: string, transit: Transit) => discPanel(dailyTitle(date, transit), transit, DAILY_NOTE);

/** README 右塊（手機在下）：文字欄。 */
export const renderTextPanel = (date: string, transit: Transit) => textPanel(dailyTitle(date, transit), words(date, transit));
