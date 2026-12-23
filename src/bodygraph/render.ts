import { CHANNELS, GATE_TO_CENTER, type CenterName } from '../ephemeris/gate-channels.ts';
import type { Transit } from '../ephemeris/transit.ts';
import { COLOR, MONO, text } from '../svg.ts';
import {
  CENTER_COLORS,
  CENTERS,
  channelHalves,
  curvePath,
  FIGURE_PATH,
  GATES,
  INTEGRATION,
  INTEGRATION_GATES,
  roundedPolygon,
} from './layout.ts';

export const BADGE_RADIUS = 13;

interface Segment {
  d: string;
  active: boolean;
}

/** 整合通道每一段是否亮起：走在兩個啟動閘門之間的路徑上才亮。 */
export function integrationState(active: Set<number>): Record<keyof typeof INTEGRATION, boolean> {
  const [g10, g20, g34, g57] = [10, 20, 34, 57].map((g) => active.has(g)) as [boolean, boolean, boolean, boolean];
  const upper = g10 || g20;
  const lower = g34 || g57;
  return {
    top: g20,
    branch10: g10,
    branch34: g34,
    bottom: g57,
    middle: upper && lower,
    pass10: g20 && lower,
    pass34: g57 && upper,
    turn10Up: g10 && g20,
    turn10Down: g10 && lower,
    turn34Up: g34 && upper,
    turn34Down: g34 && g57,
  };
}

function integrationSegments(active: Set<number>): Segment[] {
  const state = integrationState(active);
  return (Object.keys(INTEGRATION) as (keyof typeof INTEGRATION)[])
    .map((part) => ({ d: curvePath(INTEGRATION[part]), active: state[part] }));
}

/** 人體圖 SVG 片段，座標系見 layout.ts 的 SIZE。 */
export function renderBodyGraph({ bodies, definedCenters }: Transit): string {
  const active = new Set(bodies.map((b) => b.gate));

  const segments = CHANNELS.filter((c) => !c.gates.every((g) => INTEGRATION_GATES.includes(g)))
    .flatMap(({ gates }): Segment[] =>
      channelHalves(...gates).map((half, i) => ({ d: curvePath(half), active: active.has(gates[i]!) })),
    )
    .concat(integrationSegments(active));

  const stroke = (d: string, color: string, width: number) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  // 先畫完所有底槽再上色，交叉處的亮線才不會被切斷。
  const channels = [
    ...segments.map((s) => stroke(s.d, COLOR.channelTrack, 8)),
    ...segments.filter((s) => s.active).map((s) => stroke(s.d, COLOR.channel, 8)),
  ];

  const centers = (Object.keys(CENTERS) as CenterName[]).map((name) => {
    const defined = definedCenters.has(name);
    const fill = defined ? CENTER_COLORS[name] : COLOR.bg;
    const border = defined ? CENTER_COLORS[name] : COLOR.hexagramLine;
    return `<path d="${roundedPolygon(CENTERS[name], 18)}" fill="${fill}" stroke="${border}" stroke-width="2"/>`;
  });

  const gates = Object.entries(GATES).map(([key, [x, y]]) => {
    const gate = Number(key);
    const on = active.has(gate);
    const fill = on ? COLOR.bg : definedCenters.has(GATE_TO_CENTER[gate]!) ? COLOR.gateOnCenter : COLOR.gateInactive;
    const label = text(x, y + 5, key, { size: on ? 16 : 14, weight: on ? 700 : 500, fill, font: MONO, anchor: 'middle' });
    return on ? `<circle cx="${x}" cy="${y}" r="${BADGE_RADIUS}" fill="${COLOR.accent}"/>${label}` : label;
  });

  return [`<path d="${FIGURE_PATH}" fill="${COLOR.silhouette}"/>`, ...channels, ...centers, ...gates].join('\n');
}
