import { CHANNELS, GATE_TO_CENTER, type CenterName } from '../ephemeris/gate-channels.ts';
import type { Transit } from '../ephemeris/transit.ts';
import { COLOR, text } from '../svg.ts';
import {
  CENTERS,
  channelHalves,
  curvePath,
  FIGURE_PATH,
  GATE_LABEL,
  GATES,
  INTEGRATION,
  INTEGRATION_GATES,
  labelPoint,
  roundedPolygon,
} from './layout.ts';

const CHANNEL_WIDTH = 7;
/** 閘門數字的字級：當天啟動的，與其餘的。 */
const GATE_SIZES = { active: GATE_LABEL.size, idle: 19 };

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
export function renderBodyGraph({ bodies, definedCenters }: Transit, sizes = GATE_SIZES): string {
  const active = new Set(bodies.map((b) => b.gate));

  const segments = CHANNELS.filter((c) => !c.gates.every((g) => INTEGRATION_GATES.includes(g)))
    .flatMap(({ gates }): Segment[] =>
      channelHalves(...gates).map((half, i) => ({ d: curvePath(half), active: active.has(gates[i]!) })),
    )
    .concat(integrationSegments(active));

  const stroke = (d: string, color: string, width: number) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  // 底槽與亮線同寬，沒接通的通道也看得出完整走向。先畫完所有底槽再上色，交叉處的亮線才不會被切斷。
  const channels = [
    ...segments.map((s) => stroke(s.d, COLOR.track, CHANNEL_WIDTH)),
    ...segments.filter((s) => s.active).map((s) => stroke(s.d, COLOR.light, CHANNEL_WIDTH)),
  ];

  const centers = (Object.keys(CENTERS) as CenterName[]).map((name) => {
    const defined = definedCenters.has(name);
    return `<path d="${roundedPolygon(CENTERS[name], 14)}" fill="${defined ? COLOR.pale : COLOR.disc}" stroke="${defined ? COLOR.pale : COLOR.faint}" stroke-width="2"/>`;
  });

  // 64 個閘門全部標出：當天啟動的大而亮，其餘縮小並調暗。
  const gates = Object.keys(GATES).map((key) => {
    const gate = Number(key);
    const center = GATE_TO_CENTER[gate]!;
    const defined = definedCenters.has(center);
    const [x, y] = labelPoint(gate, center);
    const style = active.has(gate)
      ? { size: sizes.active, weight: 500, fill: defined ? COLOR.disc : COLOR.light }
      : { size: sizes.idle, weight: 400, fill: defined ? COLOR.dimOnPale : COLOR.dim };
    return text(x, y + style.size * 0.36, key, { ...style, anchor: 'middle' });
  });

  return [`<path d="${FIGURE_PATH}" fill="${COLOR.body}"/>`, ...channels, ...centers, ...gates].join('\n');
}
