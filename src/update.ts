import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { channelHours, hoursLabel } from './channel-hours.ts';
import { channelTexts, describe, PANEL_WIDTH, renderCard, renderDiscPanel, renderTextPanel, weekday } from './card.ts';
import { datesBetween, FIRST_DAY, momentOf, today } from './dates.ts';
import { calculateTransit, type Transit } from './ephemeris/transit.ts';
import { describeYear, renderYearDisc, renderYearText, yearChart, yearOf, type YearChart } from './year.ts';

const root = new URL('../', import.meta.url);

/** 每天三張：完整的橫式卡片，以及 README 用的圓盤、文字兩塊。 */
const LAYOUTS = [
  { suffix: '', render: renderCard },
  { suffix: '-disc', render: renderDiscPanel },
  { suffix: '-text', render: renderTextPanel },
];
const cardPath = (date: string, suffix = '') => `cards/${date.slice(0, 4)}/${date.slice(5)}${suffix}.svg`;

function save(path: string, svg: string) {
  const file = new URL(path, root);
  mkdirSync(new URL('./', file), { recursive: true });
  writeFileSync(file, svg);
}

const writeCard = (path: string, date: string, transit: Transit, render: typeof renderCard) => save(path, render(date, transit));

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

// GitHub 手機 App 只顯示相對路徑的一般圖片，<picture> 和完整網址都會載入失敗。
// 兩張圖中間不能有空白或換行，否則並排時會出現縫隙。
const panels = (...images: { path: string; alt: string }[]) =>
  `<p align="center">${images.map(({ path, alt }) => `<img src="${path}" width="${PANEL_WIDTH}" align="top" alt="${alt}">`).join('')}</p>`;
type Described = ReturnType<typeof describe>;
const bodyItem = (b: Described['main'][number]) => `- ${b.label} ${b.position} **${b.name}**（${b.hexagram}卦）：${b.theme}`;
/** hours 是接在名稱後面的接通時段，流年是單一時刻，不標。 */
const channelItem = (c: Described['channels'][number], label = '接通的通道', hours = '') =>
  `- ${label} ${c.key} **${c.name}**${hours}：${c.theme}`;

const { main, channels } = describe(transit);
// 卡片只畫中午接通的通道，README 再補上其他時段才接通的。
const hours = channelHours(date);
const otherChannels = [...hours.keys()]
  .filter((key) => !channels.some((c) => c.key === key))
  .map((key) => ({ key, ...channelTexts[key]! }));
const channelLines = [
  ...channels.map((c) => ({ label: '接通的通道', ...c })),
  ...otherChannels.map((c) => ({ label: '其他時段接通', ...c })),
].map((c) => channelItem(c, c.label, hoursLabel(hours.get(c.key) ?? [])));
const recent = past.slice(-7).reverse();

const dailyBlock = [
  panels(
    { path: cardPath(date, '-disc'), alt: `${date} 日蝕圓盤與人體圖` },
    { path: cardPath(date, '-text'), alt: `${date} 人類圖流日卡，重點同下方文字` },
  ),
  '',
  `### ${date} ${weekday(date)}`,
  '',
  ...main.map(bodyItem),
  ...(channelLines.length ? channelLines : ['- 今天沒有接通的通道']),
  ...(recent.length
    ? ['', `前幾天：${recent.map((d) => `[${d.slice(5)}](${cardPath(d)})`).join('、')}`]
    : []),
].join('\n');

/** 產生一個流年的兩塊圖，回傳 README 的段落。 */
function yearSection(chart: YearChart, status: string): string[] {
  const { year, start, end } = chart;
  const path = (suffix: string) => `cards/${year}/year-${suffix}.svg`;
  save(path('disc'), renderYearDisc(chart));
  save(path('text'), renderYearText(chart));
  const { featured, channels } = describeYear(chart);
  return [
    `### ${year} 流年（${status}）`,
    '',
    panels(
      { path: path('disc'), alt: `${year} 流年的日蝕圓盤與人體圖` },
      { path: path('text'), alt: `${year} 人類圖流年卡，重點同下方文字` },
    ),
    '',
    `台灣時間 ${start} 到 ${end}`,
    '',
    ...featured.map(bodyItem),
    ...(channels.length ? channels.map((c) => channelItem(c)) : ['- 這一年沒有接通的通道']),
  ];
}

// 永遠是目前與下一個流年，換年時自動往後推。
const year = yearOf(date);
const yearBlock = [...yearSection(yearChart(year), '目前'), '', ...yearSection(yearChart(year + 1), '下一年')].join('\n');

const readme = new URL('README.md', root);
let content = readFileSync(readme, 'utf8');
for (const [name, block] of [['card', dailyBlock], ['year', yearBlock]]) {
  const marker = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!marker.test(content)) throw new Error(`README.md 缺少 ${name}:start / ${name}:end 標記`);
  content = content.replace(marker, (_, start, end) => `${start}\n${block}\n${end}`);
}
writeFileSync(readme, content);

console.log(`已更新 ${date} 流日卡，以及 ${year}、${year + 1} 流年卡`);
