/**
 * 黃道度數 → 閘門編號對應。
 *
 * 人類圖的 64 閘門等分黃道圈，每閘門 360° / 64 = 5.625°，
 * 每閘門再分 6 爻（line），每爻 0.9375°。
 *
 * 閘門排列並非從 0° 牡羊座開始，而是以「閘門 41」為輪起點，
 * 起點落在約黃經 302°（水瓶座 2°）。因此將黃經加上 58° 後對 360° 取餘，
 * 即可對齊 GATE_WHEEL 陣列索引。
 */

export const DEGREES_PER_GATE = 360 / 64; // 5.625
export const DEGREES_PER_LINE = DEGREES_PER_GATE / 6; // 0.9375
export const WHEEL_OFFSET = 58; // 360 - 302

/** 依黃道順序排列的 64 閘門，索引 0 對應輪起點（閘門 41）。 */
export const GATE_WHEEL: number[] = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
];

export interface GatePosition {
  /** 閘門編號 1–64 */
  gate: number;
  /** 爻 1–6 */
  line: number;
  /** 原始黃經 0–360 */
  longitude: number;
}

/** 將黃經（度）轉換為閘門與爻。 */
export function longitudeToGate(longitude: number): GatePosition {
  const norm = ((longitude % 360) + 360) % 360;
  const adjusted = (norm + WHEEL_OFFSET) % 360;
  const index = Math.floor(adjusted / DEGREES_PER_GATE);
  const within = adjusted - index * DEGREES_PER_GATE;
  const line = Math.floor(within / DEGREES_PER_LINE) + 1;
  return {
    gate: GATE_WHEEL[index],
    line: Math.min(line, 6),
    longitude: norm,
  };
}
