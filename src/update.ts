import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { channelHours, hoursLabel } from './channel-hours.ts';
import { channelTexts, describe, PANEL_WIDTH, renderCard, renderDiscPanel, renderTextPanel, weekday } from './card.ts';
import { datesBetween, FIRST_DAY, momentOf, today } from './dates.ts';
import { calculateTransit, type Transit } from './ephemeris/transit.ts';

const root = new URL('../', import.meta.url);

/** 每天三張：完整的橫式卡片，以及 README 用的圓盤、文字兩塊。 */
const LAYOUTS = [
  { suffix: '', render: renderCard },
  { suffix: '-disc', render: renderDiscPanel },
  { suffix: '-text', render: renderTextPanel },
];
const cardPath = (date: string, suffix = '') => `cards/${date.slice(0, 4)}/${date.slice(5)}${suffix}.svg`;

function writeCard(path: string, date: string, transit: Transit, render: typeof renderCard) {
  const file = new URL(path, root);
  mkdirSync(new URL('./', file), { recursive: true });
  writeFileSync(file, render(date, transit));
}

const date = today();
const transit = calculateTransit(momentOf(date));
for (const { suffix, render } of LAYOUTS) writeCard(cardPath(date, suffix), date, transit, render);
writeCard('cards/latest.svg', date, transit, renderCard);

// 排程偶爾會漏跑，順便補齊缺的卡片。
const past = datesBetween(FIRST_DAY, date).slice(0, -1);
for (const d of past) {
  const missing = LAYOUTS.filter(({ suffix }) => !existsSync(new URL(cardPath(d, suffix), root)));
  if (!missing.length) continue;
  const then = calculateTransit(momentOf(d));
  for (const { suffix, render } of missing) writeCard(cardPath(d, suffix), d, then, render);
}

const { main, channels } = describe(transit);
// 卡片只畫中午接通的通道，README 再補上其他時段才接通的。
const hours = channelHours(date);
const otherChannels = [...hours.keys()]
  .filter((key) => !channels.some((c) => c.key === key))
  .map((key) => ({ key, ...channelTexts[key]! }));
const channelLines = [
  ...channels.map((c) => ({ label: '接通的通道', ...c })),
  ...otherChannels.map((c) => ({ label: '其他時段接通', ...c })),
].map((c) => `- ${c.label} ${c.key} **${c.name}**${hoursLabel(hours.get(c.key) ?? [])}：${c.theme}`);
const recent = past.slice(-7).reverse();
const panel = (suffix: string, alt: string) =>
  `<img src="${cardPath(date, suffix)}" width="${PANEL_WIDTH}" align="top" alt="${alt}">`;
const block = [
  // GitHub 手機 App 只顯示相對路徑的一般圖片，<picture> 和完整網址都會載入失敗。
  // 兩張圖中間不能有空白或換行，否則並排時會出現縫隙。
  `<p align="center">${panel('-disc', `${date} 日蝕圓盤與人體圖`)}${panel('-text', `${date} 人類圖流日卡，重點同下方文字`)}</p>`,
  '',
  `### ${date} ${weekday(date)}`,
  '',
  ...main.map((b) => `- ${b.label} ${b.position} **${b.name}**（${b.hexagram}卦）：${b.theme}`),
  ...(channelLines.length ? channelLines : ['- 今天沒有接通的通道']),
  ...(recent.length
    ? ['', `前幾天：${recent.map((d) => `[${d.slice(5)}](${cardPath(d)})`).join('、')}`]
    : []),
].join('\n');

const readme = new URL('README.md', root);
const before = readFileSync(readme, 'utf8');
const marker = /(<!-- card:start -->)[\s\S]*?(<!-- card:end -->)/;
if (!marker.test(before)) throw new Error('README.md 缺少 card:start / card:end 標記');
writeFileSync(readme, before.replace(marker, (_, start, end) => `${start}\n${block}\n${end}`));

console.log(`已更新 ${date} 流日卡`);
