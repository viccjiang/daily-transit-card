import { momentOf } from './dates.ts';
import { calculateTransit } from './ephemeris/transit.ts';

const DAY = 24 * 60;
const STEP = 10;

/** 一段接通的時間，以台灣時間當天的分鐘數表示。0 到 1440 是整天。 */
export interface Span {
  from: number;
  to: number;
}

/**
 * 當天每條接通過的通道，以及各自的接通時段，依接通的先後排列。
 * 月亮大約 9 小時換一個閘門，靠月亮接通的通道不會整天都在。
 * 每 10 分鐘取中間點判斷，結果等於取最接近的整 10 分。
 */
export function channelHours(date: string): Map<string, Span[]> {
  const midnight = momentOf(date).getTime() - (DAY / 2) * 60_000;
  const hours = new Map<string, Span[]>();
  for (let from = 0; from < DAY; from += STEP) {
    const { channels } = calculateTransit(new Date(midnight + (from + STEP / 2) * 60_000));
    for (const { gates } of channels) {
      const key = gates.join('-');
      const spans = hours.get(key) ?? [];
      const last = spans.at(-1);
      if (last?.to === from) last.to = from + STEP;
      else spans.push({ from, to: from + STEP });
      hours.set(key, spans);
    }
  }
  return hours;
}

const clock = (minute: number) =>
  [Math.floor(minute / 60), minute % 60].map((n) => String(n).padStart(2, '0')).join(':');

function spanLabel({ from, to }: Span): string {
  if (from === 0) return `${clock(to)} 前`;
  if (to === DAY) return `${clock(from)} 起`;
  return `${clock(from)}～${clock(to)}`;
}

/** 接在通道名稱後面的時段，整天都接通時不標。 */
export function hoursLabel(spans: Span[]): string {
  if (!spans.length || spans.some(({ from, to }) => from === 0 && to === DAY)) return '';
  return `（約 ${spans.map(spanLabel).join('、')}）`;
}
