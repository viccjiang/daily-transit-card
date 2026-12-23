import type { CenterName } from '../ephemeris/gate-channels.ts';

/**
 * 人體圖版面，為流日卡自行設計。
 *
 * 座標系 560×1010，左右以 x=280 對稱。
 * 中軸上的閘門排在三條直線上（左、中、右），上下相連的通道因此都是垂直線。
 * 兩側的中心互為鏡像，左側座標由 mirror() 換算成右側。
 */
export type Point = readonly [x: number, y: number];

export const SIZE = { width: 560, height: 1010 };

const MID = SIZE.width / 2;
const LEFT = MID - 34;
const RIGHT = MID + 34;
/** 方形中心左右兩側的閘門。 */
const SIDE_L = MID - 49;
const SIDE_R = MID + 49;

const mirror = ([x, y]: Point): Point => [SIZE.width - x, y];

const SPLEEN: Point[] = [[10, 684], [160, 780], [10, 876]];

/** 九個中心的頂點。 */
export const CENTERS: Record<CenterName, Point[]> = {
  Head: [[MID, 18], [MID + 78, 120], [MID - 78, 120]],
  Ajna: [[MID - 88, 150], [MID + 88, 150], [MID, 284]],
  Throat: [[MID - 66, 314], [MID + 66, 314], [MID + 66, 464], [MID - 66, 464]],
  G: [[MID, 484], [MID + 86, 570], [MID, 656], [MID - 86, 570]],
  Heart: [[423, 580], [490, 682], [356, 682]],
  Spleen: SPLEEN,
  SolarPlexus: SPLEEN.map(mirror),
  Sacral: [[MID - 66, 714], [MID + 66, 714], [MID + 66, 844], [MID - 66, 844]],
  Root: [[MID - 66, 880], [MID + 66, 880], [MID + 66, 1000], [MID - 66, 1000]],
};

/** 64 個閘門的位置，也是通道的端點。 */
export const GATES: Record<number, Point> = {
  // Head
  64: [LEFT, 101], 61: [MID, 101], 63: [RIGHT, 101],
  // Ajna
  47: [LEFT, 170], 24: [MID, 170], 4: [RIGHT, 170],
  17: [LEFT, 203], 43: [MID, 246], 11: [RIGHT, 203],
  // Throat
  62: [LEFT, 332], 23: [MID, 332], 56: [RIGHT, 332],
  16: [SIDE_L, 372], 20: [SIDE_L, 406],
  35: [SIDE_R, 360], 12: [SIDE_R, 388], 45: [SIDE_R, 416],
  31: [LEFT, 446], 8: [MID, 446], 33: [RIGHT, 446],
  // G
  1: [MID, 508], 7: [LEFT, 546], 13: [RIGHT, 546],
  10: [MID - 64, 570], 25: [MID + 64, 570],
  15: [LEFT, 594], 46: [RIGHT, 594], 2: [MID, 632],
  // Heart
  21: [423, 614], 51: [401, 640], 26: [383, 666], 40: [463, 666],
  // Sacral
  5: [LEFT, 730], 14: [MID, 730], 29: [RIGHT, 730],
  34: [SIDE_L, 752], 27: [SIDE_L, 780], 59: [SIDE_R, 780],
  42: [LEFT, 828], 3: [MID, 828], 9: [RIGHT, 828],
  // Spleen
  48: [28, 718], 57: [54, 737], 44: [97, 758], 50: [122, 780],
  32: [97, 802], 28: [54, 823], 18: [28, 842],
  // SolarPlexus
  36: mirror([28, 718]), 22: mirror([54, 737]), 37: mirror([97, 758]), 6: mirror([122, 780]),
  49: mirror([97, 802]), 55: mirror([54, 823]), 30: mirror([28, 842]),
  // Root
  53: [LEFT, 898], 60: [MID, 898], 52: [RIGHT, 898],
  54: [SIDE_L, 926], 38: [SIDE_L, 954], 58: [SIDE_L, 982],
  19: [SIDE_R, 926], 39: [SIDE_R, 954], 41: [SIDE_R, 982],
};

/** 點在凸多邊形內的深度：正值為距離最近邊緣多遠，負值代表在外面。與頂點順序無關。 */
export function depthInside(point: Point, shape: Point[]): number {
  const centroid: Point = [
    shape.reduce((sum, p) => sum + p[0], 0) / shape.length,
    shape.reduce((sum, p) => sum + p[1], 0) / shape.length,
  ];
  const distances = shape.map((a, i) => {
    const b = shape[(i + 1) % shape.length]!;
    const side = ([x, y]: Point) =>
      ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    return side(point) * Math.sign(side(centroid));
  });
  return Math.min(...distances);
}

/** 閘門數字的字級與佔用的寬高。 */
export const GATE_LABEL = { size: 25, width: 26, height: 18 };

/** 閘門數字的位置：通常就在通道端點上，會壓到邊緣時才往中心內側移，剛好夠就停。 */
export function labelPoint(gate: number, center: CenterName): Point {
  const [x, y] = GATES[gate]!;
  const shape = CENTERS[center];
  const dx = shape.reduce((sum, p) => sum + p[0], 0) / shape.length - x;
  const dy = shape.reduce((sum, p) => sum + p[1], 0) / shape.length - y;
  const [w, h] = [GATE_LABEL.width / 2, GATE_LABEL.height / 2];
  const at = (t: number): Point => [x + dx * t, y + dy * t];
  const fits = ([px, py]: Point) =>
    [[-w, -h], [w, -h], [w, h], [-w, h]].every(([cx, cy]) => depthInside([px + cx!, py + cy!], shape) >= 4);
  let t = 0;
  while (t < 0.5 && !fits(at(t))) t += 0.01;
  return at(t);
}

/** 三次貝茲曲線：起點、兩個控制點、終點。 */
export type Curve = readonly [Point, Point, Point, Point];

/**
 * 彎曲通道的兩個控制點，沒列出的通道都是直線。
 * 弧線一律水平離開中軸的中心、垂直進入兩側的中心，相鄰通道因此保持同心。
 */
export const CURVES: Record<string, readonly [Point, Point]> = {
  // 喉嚨往兩側
  '16-48': [[90, 372], [28, 500]],
  '35-36': [[470, 360], [532, 500]],
  '12-22': [[435, 388], [506, 520]],
  '21-45': [[423, 500], [395, 416]],
  // 意志力往 G 與直覺
  '25-51': [[384, 570], [401, 596]],
  '26-44': [[270, 684], [97, 680]],
  // 根部往兩側
  '32-54': [[97, 880], [150, 926]],
  '28-38': [[54, 910], [120, 954]],
  '18-58': [[28, 940], [100, 982]],
  '19-49': [mirror([150, 926]), mirror([97, 880])],
  '39-55': [mirror([120, 954]), mirror([54, 910])],
  '30-41': [mirror([28, 940]), mirror([100, 982])],
};

/** 正面人形輪廓：頭、頸、肩、軀幹。 */
export const FIGURE_PATH = [
  'M280 0',
  'C352 0 400 52 400 130', 'C400 204 374 256 338 284',
  'C334 304 338 322 352 336', 'C388 368 470 374 512 424',
  'C552 474 560 560 560 660', 'L560 860', 'C560 950 480 1002 400 1010',
  'L160 1010', 'C80 1002 0 950 0 860', 'L0 660',
  'C0 560 8 474 48 424', 'C90 374 172 368 208 336',
  'C222 322 226 304 222 284', 'C186 256 160 204 160 130',
  'C160 52 208 0 280 0Z',
].join('');

/** 圓角多邊形：每個頂點前後各退一段，再以二次曲線接起來。 */
export function roundedPolygon(points: Point[], radius: number): string {
  const towards = ([ax, ay]: Point, [bx, by]: Point): string => {
    const t = Math.min(0.5, radius / Math.hypot(bx - ax, by - ay));
    return `${(ax + (bx - ax) * t).toFixed(1)} ${(ay + (by - ay) * t).toFixed(1)}`;
  };
  const corners = points.map((p, i) => {
    const prev = points.at(i - 1)!;
    const next = points[(i + 1) % points.length]!;
    return `${towards(p, prev)}Q${p[0]} ${p[1]} ${towards(p, next)}`;
  });
  return `M${corners.join('L')}Z`;
}

const between = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

/** 在 t 處把曲線切成前後兩段。 */
export function splitCurve([a, b, c, d]: Curve, t: number): [Curve, Curve] {
  const ab = between(a, b, t);
  const bc = between(b, c, t);
  const cd = between(c, d, t);
  const abc = between(ab, bc, t);
  const bcd = between(bc, cd, t);
  const point = between(abc, bcd, t);
  return [[a, ab, abc, point], [point, bcd, cd, d]];
}

const reverse = ([a, b, c, d]: Curve): Curve => [d, c, b, a];

export function curvePath([a, b, c, d]: Curve): string {
  const p = ([x, y]: Point) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;
  return `M${p(a)}C${p(b)} ${p(c)} ${p(d)}`;
}

export function channelCurve(gateA: number, gateB: number): Curve {
  const a = GATES[gateA]!;
  const b = GATES[gateB]!;
  const [c1, c2] = CURVES[`${gateA}-${gateB}`] ?? [between(a, b, 1 / 3), between(a, b, 2 / 3)];
  return [a, c1, c2, b];
}

/** 通道從中點切成兩半，各自由兩端的閘門出發。 */
export function channelHalves(gateA: number, gateB: number): [Curve, Curve] {
  const [first, second] = splitCurve(channelCurve(gateA, gateB), 0.5);
  return [first, reverse(second)];
}

/** 把由上往下的曲線依序在指定高度切開。 */
function cutAtHeights(curve: Curve, heights: number[]): Curve[] {
  const pieces: Curve[] = [];
  let rest = curve;
  for (const y of heights) {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 40; i++) {
      const t = (lo + hi) / 2;
      if (splitCurve(rest, t)[0][3][1] < y) lo = t;
      else hi = t;
    }
    const [piece, remaining] = splitCurve(rest, lo);
    pieces.push(piece);
    rest = remaining;
  }
  return [...pieces, rest];
}

/**
 * 整合通道：閘門 10、20、34、57 互相連接，共六條。
 * 以 20–57 的弧線為主幹，10 與 34 各從旁水平接入。
 * 接點往上、往下各有一段圓角，兩個閘門接通時走圓角轉彎，不會出現直角。
 */
export const INTEGRATION_GATES = [10, 20, 34, 57];

export const INTEGRATION = (() => {
  const radius = 26;
  const y10 = GATES[10]![1];
  const y34 = 650;
  const trunk: Curve = [GATES[20]!, [125, 406], [54, 520], GATES[57]!];
  const [top, pass10, middle, pass34, bottom] = cutAtHeights(
    trunk,
    [y10 - radius, y10 + radius, y34 - radius, y34 + radius],
  ) as [Curve, Curve, Curve, Curve, Curve];

  const joint = (y: number): Point => cutAtHeights(trunk, [y])[0]![3];
  const [joint10, joint34] = [joint(y10), joint(y34)];
  const stub10: Point = [joint10[0] + radius, y10];
  const stub34: Point = [joint34[0] + radius, y34];
  const straight = (a: Point, b: Point): Curve => [a, between(a, b, 1 / 3), between(a, b, 2 / 3), b];
  const turn = (from: Point, corner: Point, to: Point): Curve =>
    [from, between(from, corner, 0.6), between(to, corner, 0.6), to];

  return {
    top, pass10, middle, pass34, bottom,
    branch10: straight(GATES[10]!, stub10),
    branch34: [GATES[34]!, [168, 752], [166, y34], stub34] as Curve,
    turn10Up: turn(stub10, joint10, top[3]),
    turn10Down: turn(stub10, joint10, middle[0]),
    turn34Up: turn(stub34, joint34, middle[3]),
    turn34Down: turn(stub34, joint34, bottom[0]),
  };
})();
