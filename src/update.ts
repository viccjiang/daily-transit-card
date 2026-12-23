import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, renderCard, weekday } from './card.ts';
import { datesBetween, FIRST_DAY, momentOf, today } from './dates.ts';
import { calculateTransit } from './ephemeris/transit.ts';

const root = new URL('../', import.meta.url);
const cardPath = (date: string) => `cards/${date.slice(0, 4)}/${date.slice(5)}.svg`;

function writeCard(date: string, svg: string) {
  const file = new URL(cardPath(date), root);
  mkdirSync(new URL('./', file), { recursive: true });
  writeFileSync(file, svg);
}

const date = today();
const transit = calculateTransit(momentOf(date));
const card = renderCard(date, transit);
writeCard(date, card);
writeFileSync(new URL('cards/latest.svg', root), card);

// 排程偶爾會漏跑，順便補齊缺的卡片。
const past = datesBetween(FIRST_DAY, date).slice(0, -1);
for (const d of past) {
  if (!existsSync(new URL(cardPath(d), root))) writeCard(d, renderCard(d, calculateTransit(momentOf(d))));
}

const { main, channels } = describe(transit);
const recent = past.slice(-7).reverse();
const block = [
  `<img src="${cardPath(date)}" width="100%" alt="${date} 人類圖流日卡，重點同下方文字">`,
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
