import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, renderCard, weekday } from './card.ts';
import { datesBetween, FIRST_DAY, momentOf, today } from './dates.ts';
import { calculateTransit, type Transit } from './ephemeris/transit.ts';
import { renderPortraitCard } from './portrait.ts';

const root = new URL('../', import.meta.url);

/** 每天兩張：電腦看橫式，手機與平板看直式。 */
const LAYOUTS = [
  { suffix: '', render: renderCard },
  { suffix: '-portrait', render: renderPortraitCard },
];
const cardPath = (date: string, suffix = '') => `cards/${date.slice(0, 4)}/${date.slice(5)}${suffix}.svg`;

function writeCard(path: string, date: string, transit: Transit, render: typeof renderCard) {
  const file = new URL(path, root);
  mkdirSync(new URL('./', file), { recursive: true });
  writeFileSync(file, render(date, transit));
}

const date = today();
const transit = calculateTransit(momentOf(date));
for (const { suffix, render } of LAYOUTS) {
  writeCard(cardPath(date, suffix), date, transit, render);
  writeCard(`cards/latest${suffix}.svg`, date, transit, render);
}

// 排程偶爾會漏跑，順便補齊缺的卡片。
const past = datesBetween(FIRST_DAY, date).slice(0, -1);
for (const d of past) {
  const missing = LAYOUTS.filter(({ suffix }) => !existsSync(new URL(cardPath(d, suffix), root)));
  if (!missing.length) continue;
  const then = calculateTransit(momentOf(d));
  for (const { suffix, render } of missing) writeCard(cardPath(d, suffix), d, then, render);
}

const { main, channels } = describe(transit);
const recent = past.slice(-7).reverse();
const block = [
  // 直式放在 img：有些手機程式不會處理 source 的相對路徑，選到它就會變成空白。
  // 1012px 是 GitHub 由平板切換到電腦版面的寬度。
  '<p align="center">',
  '<picture>',
  `<source media="(min-width: 1012px)" srcset="${cardPath(date)}">`,
  `<img src="${cardPath(date, '-portrait')}" alt="${date} 人類圖流日卡，重點同下方文字">`,
  '</picture>',
  '</p>',
  '',
  `### ${date} ${weekday(date)}`,
  '',
  ...main.map((b) => `- ${b.label} ${b.position} **${b.name}**（${b.hexagram}卦）：${b.theme}`),
  ...(channels.length
    ? channels.map((c) => `- 接通的通道 ${c.key} **${c.name}**：${c.theme}`)
    : ['- 今天沒有接通的通道']),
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
