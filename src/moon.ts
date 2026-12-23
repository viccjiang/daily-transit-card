import { COLOR } from './svg.ts';

/**
 * 當天真正的月相。elongation 是月亮領先太陽的黃經角度：0 朔、90 上弦、180 望、270 下弦。
 * 以北半球看到的方向繪製，漸盈時亮在右側。
 */
export function moonPhase(x: number, y: number, r: number, elongation: number): string {
  const e = ((elongation % 360) + 360) % 360;
  const waxing = e < 180;
  const terminator = +(r * Math.abs(Math.cos((e * Math.PI) / 180))).toFixed(2);
  const gibbous = e > 90 && e < 270;
  // 亮面＝外側半圓＋明暗交界的半橢圓。
  const lit = `M${x} ${y - r}A${r} ${r} 0 0 ${waxing ? 1 : 0} ${x} ${y + r}A${terminator} ${r} 0 0 ${waxing === gibbous ? 1 : 0} ${x} ${y - r}Z`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${COLOR.body}" stroke="${COLOR.faint}" stroke-width=".75"/><path d="${lit}" fill="${COLOR.light}"/>`;
}
