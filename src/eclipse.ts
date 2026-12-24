import { WHEEL_OFFSET } from './ephemeris/gate-degrees.ts';
import { COLOR, text } from './svg.ts';

/** 日蝕圓盤的半徑，人體圖站在圓盤裡。 */
export const RADIUS = 268;
/** 標籤外框，用來避免互相重疊。 */
const LABEL = { width: 50, height: 40, gap: 17 };

export interface Mark { label: string; position: string; longitude: number }
export interface Placed { angle: number; x: number; y: number }

/** 角度差，落在 -180 到 180。 */
const turn = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

const at = (offset: number, r: number): [number, number] => {
  const a = ((-90 - offset) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
};

/** 標籤中心：離圓周的距離隨方向調整，讓外框邊緣與圓周保持等距。 */
function labelAt(angle: number): Placed {
  const a = ((-90 - angle) * Math.PI) / 180;
  const reach = RADIUS + LABEL.gap + Math.abs(Math.cos(a)) * (LABEL.width / 2) + Math.abs(Math.sin(a)) * (LABEL.height / 2);
  return { angle, x: reach * Math.cos(a), y: reach * Math.sin(a) };
}

export const overlaps = (p: Placed, q: Placed) =>
  Math.abs(p.x - q.x) < LABEL.width && Math.abs(p.y - q.y) < LABEL.height;

/** 依序把重疊的標籤往兩側推開。第一個（太陽）固定在正上方。 */
export function placeLabels(offsets: number[]): Placed[] {
  const order = offsets.map((offset, i) => ({ angle: turn(offset), i })).sort((a, b) => a.angle - b.angle);
  for (let round = 0; round < 4000; round++) {
    let moved = false;
    order.forEach((a, k) => {
      const b = order[(k + 1) % order.length]!;
      if (!overlaps(labelAt(a.angle), labelAt(b.angle))) return;
      if (a.i !== 0) a.angle -= 0.2;
      if (b.i !== 0) b.angle += 0.2;
      moved = true;
    });
    if (!moved) break;
  }
  const out: Placed[] = [];
  for (const { angle, i } of order) out[i] = labelAt(angle);
  return out;
}

/** 漸層與底片顆粒，座標以圓盤中心為原點。 */
export const ECLIPSE_DEFS = `
<radialGradient id="corona" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="520">
<stop offset="${(RADIUS / 520).toFixed(3)}" stop-color="#F3E9D6" stop-opacity=".62"/>
<stop offset="${((RADIUS + 16) / 520).toFixed(3)}" stop-color="#E9DCC5" stop-opacity=".27"/>
<stop offset="${((RADIUS + 60) / 520).toFixed(3)}" stop-color="#D9CBB4" stop-opacity=".1"/>
<stop offset="${((RADIUS + 140) / 520).toFixed(3)}" stop-color="#C9BCA8" stop-opacity=".03"/>
<stop offset="1" stop-color="#C9BCA8" stop-opacity="0"/></radialGradient>
<linearGradient id="fall" gradientUnits="userSpaceOnUse" x1="0" y1="${-RADIUS - 60}" x2="0" y2="${RADIUS + 60}">
<stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
<mask id="dusk" maskUnits="userSpaceOnUse" x="-520" y="-520" width="1040" height="1040"><rect x="-520" y="-520" width="1040" height="1040" fill="url(#fall)"/></mask>
<radialGradient id="flare"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".08" stop-color="#FFF8E8" stop-opacity=".85"/><stop offset=".3" stop-color="#F3E6CC" stop-opacity=".22"/><stop offset="1" stop-color="#F3E6CC" stop-opacity="0"/></radialGradient>
<linearGradient id="limb" gradientUnits="userSpaceOnUse" x1="0" y1="${-RADIUS}" x2="0" y2="${RADIUS}">
<stop offset="0" stop-color="#FFFBF0"/><stop offset=".5" stop-color="${COLOR.light}" stop-opacity=".45"/><stop offset="1" stop-color="${COLOR.light}" stop-opacity=".22"/></linearGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .93  0 0 0 0 .9  0 0 0 0 .85  0 0 0 -.9 .52"/></filter>`;

const CORONA = '<g mask="url(#dusk)"><circle r="520" fill="url(#corona)"/></g>';

/** 光暈在左右邊緣淡出，與另一塊卡片並排時才看不出接縫。half 是圓心到邊緣的距離。 */
const fadeSides = (glow: string, half: number) => `<linearGradient id="sides" gradientUnits="userSpaceOnUse" x1="${-half}" x2="${half}" y1="0" y2="0">
<stop offset="0" stop-color="#000"/><stop offset=".13" stop-color="#fff"/><stop offset=".87" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="edges" maskUnits="userSpaceOnUse" x="${-half}" y="-520" width="${half * 2}" height="1040"><rect x="${-half}" y="-520" width="${half * 2}" height="1040" fill="url(#sides)"/></mask>
<g mask="url(#edges)">${glow}</g>`;

/**
 * 日蝕圓盤，圓心在原點。marks 的第一個是太陽，固定在正上方，也就是鑽石環發光的位置；
 * 其餘天體依實際黃經逆時針排在圓周上，下方正對太陽的是地球。
 * fade 大於 0 時，光暈在離圓心這個距離的左右兩側淡出。
 */
export function renderEclipse(marks: Mark[], fade = 0): string {
  const sun = marks[0]!.longitude;
  const offsets = marks.map((m) => turn(m.longitude - sun));
  const placed = placeLabels(offsets);
  // 刻度是 64 閘門的分界，用虛線一次畫完。
  const start = WHEEL_OFFSET + sun - 90;
  const r = RADIUS + 5;

  const points = marks.map((mark, i) => {
    const { x, y } = placed[i]!;
    const [px, py] = at(offsets[i]!, RADIUS);
    const reach = Math.hypot(x, y);
    const edge = RADIUS + LABEL.gap - 2;
    const leader = i === 0 ? '' : `<path d="M${px.toFixed(1)} ${py.toFixed(1)}L${((x / reach) * edge).toFixed(1)} ${((y / reach) * edge).toFixed(1)}" stroke="${COLOR.soft}" stroke-width=".75"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.4" fill="${COLOR.light}"/>`;
    return leader
      + text(x, y - 3, mark.label, { size: 13, weight: 400, fill: COLOR.soft, anchor: 'middle' })
      + text(x, y + 15, mark.position, { size: 17, anchor: 'middle' });
  });

  return [
    fade ? fadeSides(CORONA, fade) : CORONA,
    `<circle cx="0" cy="${-RADIUS}" r="120" fill="url(#flare)"/>`,
    `<circle r="${RADIUS}" fill="${COLOR.disc}" stroke="url(#limb)" stroke-width="1.4"/>`,
    `<circle r="${r}" fill="none" stroke="${COLOR.light}" stroke-opacity=".4" stroke-width="5" pathLength="6400" stroke-dasharray="3 97" stroke-dashoffset="1.5" transform="rotate(${(start % 360).toFixed(3)})"/>`,
    `<circle cx="0" cy="${-RADIUS}" r="4.5" fill="#FFFDF6"/>`,
    ...points,
  ].join('\n');
}
