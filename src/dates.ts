/** 專案上線日，補卡時不會早於這一天。 */
export const FIRST_DAY = '2026-12-23';

/** 台灣時間的今天（YYYY-MM-DD）。可用 CARD_DATE 覆寫，方便本機預覽。 */
export function today(): string {
  return process.env.CARD_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
}

/** 流日的計算時刻：台灣中午 12:00，最能代表一整天。 */
export const momentOf = (date: string) => new Date(`${date}T12:00:00.000+08:00`);

/** 從起始日到結束日（含）的所有日期。 */
export function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86_400_000) {
    dates.push(new Date(t).toISOString().slice(0, 10));
  }
  return dates;
}

/** 某一時刻在台灣的日期與時間，例如 2026-01-22 08:54。 */
export const taiwanTime = (moment: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei', dateStyle: 'short', timeStyle: 'short' }).format(moment);
