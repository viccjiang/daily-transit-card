import { bodyCell, channelList, COLUMN, describe, discPanel, display, LEFT, RIGHT, rule, textPanel, titleOf } from './card.ts';
import { taiwanTime } from './dates.ts';
import { WHEEL_OFFSET } from './ephemeris/gate-degrees.ts';
import { calculateTransit, type BodyName, type Transit } from './ephemeris/transit.ts';
import { COLOR, text } from './svg.ts';

/**
 * 卡片列出的天體。每年起點的太陽都在 41.1、地球都在 31.1，
 * 所以改列每年不同、又移動得慢的四個。
 */
const FEATURED: BodyName[] = ['northNode', 'jupiter', 'saturn', 'uranus'];

/** 流年的起點：太陽進入 41 閘門、走完一圈閘門輪的那一刻，每年約在 1 月 22 日。精確到 1 秒內。 */
export function yearStart(year: number): Date {
  const passed = (t: number) => {
    const turned = (calculateTransit(new Date(t)).bodies[0]!.longitude + WHEEL_OFFSET) % 360;
    return turned < 180;
  };
  let [before, after] = [Date.UTC(year, 0, 15), Date.UTC(year, 0, 29)];
  while (after - before > 1000) {
    const middle = Math.floor((before + after) / 2);
    if (passed(middle)) after = middle;
    else before = middle;
  }
  return new Date(after);
}

export interface YearChart {
  year: number;
  /** 起訖的台灣日期與時間，結束就是下一年的起點。 */
  start: string;
  end: string;
  transit: Transit;
}

export function yearChart(year: number): YearChart {
  const start = yearStart(year);
  return { year, start: taiwanTime(start), end: taiwanTime(yearStart(year + 1)), transit: calculateTransit(start) };
}

/** 某個台灣日期所在的流年。1 月 22 日前後才換年，在那之前仍是前一年。 */
export function yearOf(date: string): number {
  const year = Number(date.slice(0, 4));
  return date >= taiwanTime(yearStart(year)).slice(0, 10) ? year : year - 1;
}

/** 流年卡片與 README 共用的重點天體和通道。 */
export function describeYear({ transit }: YearChart) {
  const { bodies, channels } = describe(transit);
  return { featured: FEATURED.map((name) => bodies.find((b) => b.body === name)!), channels };
}

const titleOfYear = (chart: YearChart) => titleOf(`${chart.year} 人類圖流年`, describeYear(chart).featured);
const dotted = (moment: string) => moment.slice(0, 10).replaceAll('-', '.');

/** 左塊：流年起點的圓盤與人體圖。 */
export const renderYearDisc = (chart: YearChart) =>
  discPanel(titleOfYear(chart), chart.transit, '太陽進入 41 閘門時的天體位置');

/** 右塊：年份、四個重點天體與接通的通道。 */
export function renderYearText(chart: YearChart): string {
  const { featured, channels } = describeYear(chart);
  const [, month, day] = chart.start.slice(0, 10).split('-').map(Number);
  return textPanel(titleOfYear(chart), [
    text(LEFT, 68, '人類圖流年', { size: 17, fill: COLOR.soft, spacing: 3 }),
    text(RIGHT, 68, `${dotted(chart.start)} – ${dotted(chart.end)}`, { size: 17, fill: COLOR.soft, anchor: 'end' }),
    display(LEFT - 3, 142, String(chart.year), 66, 3),
    text(LEFT, 178, `台灣時間 ${month} 月 ${day} 日 ${chart.start.slice(11)} 開始`, { size: 17, fill: COLOR.soft }),
    rule(203),
    ...featured.flatMap((b, i) => bodyCell(b, LEFT + (i % 2) * COLUMN, 241 + Math.floor(i / 2) * 168)),
    rule(558),
    ...channelList(channels, 594, '這一年沒有接通的通道'),
  ]);
}
