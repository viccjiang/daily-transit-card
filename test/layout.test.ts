import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CENTERS,
  channelCurve,
  channelHalves,
  type Curve,
  CURVES,
  depthInside,
  GATE_LABEL,
  GATES,
  INTEGRATION,
  INTEGRATION_GATES,
  labelPoint,
  type Point,
  SIZE,
  splitCurve,
} from '../src/bodygraph/layout.ts';
import { integrationState } from '../src/bodygraph/render.ts';
import { CHANNELS, GATE_TO_CENTER } from '../src/ephemeris/gate-channels.ts';

const labels = Object.keys(GATES).map((key) => {
  const center = GATE_TO_CENTER[Number(key)]!;
  return { gate: key, center, point: labelPoint(Number(key), center) };
});

test('64 個閘門的數字都完整落在所屬中心內', () => {
  assert.equal(labels.length, 64);
  const [w, h] = [GATE_LABEL.width / 2, GATE_LABEL.height / 2];
  for (const { gate, center, point: [x, y] } of labels) {
    for (const corner of [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]] as Point[]) {
      const depth = depthInside(corner, CENTERS[center]);
      assert.ok(depth >= 3, `閘門 ${gate} 距離邊緣只有 ${depth.toFixed(1)}`);
    }
  }
});

test('閘門的數字互不重疊', () => {
  labels.forEach(({ gate: a, point: p }, i) => {
    for (const { gate: b, point: q } of labels.slice(i + 1)) {
      const apart = Math.abs(p[0] - q[0]) >= GATE_LABEL.width + 4 || Math.abs(p[1] - q[1]) >= GATE_LABEL.height;
      assert.ok(apart, `閘門 ${a}、${b} 重疊`);
    }
  });
});

test('所有中心都在版面內，彎曲設定都對應到真實通道', () => {
  for (const [x, y] of Object.values(CENTERS).flat()) {
    assert.ok(x >= 0 && x <= SIZE.width && y >= 0 && y <= SIZE.height);
  }
  const keys = new Set(CHANNELS.map((c) => c.gates.join('-')));
  for (const key of Object.keys(CURVES)) assert.ok(keys.has(key), key);
});

test('通道兩半從各自的閘門出發，並在同一點相接', () => {
  for (const { gates: [a, b] } of CHANNELS) {
    const [fromA, fromB] = channelHalves(a, b);
    assert.deepEqual(fromA[0], GATES[a]);
    assert.deepEqual(fromB[0], GATES[b]);
    assert.deepEqual(fromA[3], fromB[3]);
  }
});

test('通道不會壓到與它無關的中心', () => {
  const lineHalfWidth = 4;
  const isIntegration = (gates: readonly number[]) => gates.every((g) => INTEGRATION_GATES.includes(g));
  const routes: { name: string; gates: readonly number[]; curve: Curve }[] = [
    ...CHANNELS.filter((c) => !isIntegration(c.gates))
      .map(({ gates }) => ({ name: gates.join('-'), gates, curve: channelCurve(...gates) })),
    ...Object.entries(INTEGRATION).map(([name, curve]) => ({ name, gates: INTEGRATION_GATES, curve })),
  ];
  for (const { name, gates, curve } of routes) {
    const own = new Set(gates.map((g) => GATE_TO_CENTER[g]));
    for (const [center, shape] of Object.entries(CENTERS)) {
      if (own.has(center as keyof typeof CENTERS)) continue;
      for (let t = 0; t <= 1; t += 0.02) {
        const point = splitCurve(curve, t)[0][3];
        assert.ok(depthInside(point, shape) <= -lineHalfWidth, `${name} 壓到 ${center}`);
      }
    }
  }
});

test('整合通道任兩個閘門接通時，亮起的線段首尾相連且沒有尖角', () => {
  const pairs = CHANNELS.map((c) => c.gates).filter((g) => g.every((x) => INTEGRATION_GATES.includes(x)));
  assert.equal(pairs.length, 6);
  const same = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;
  const angle = (p: Point, q: Point) => Math.atan2(q[1] - p[1], q[0] - p[0]);

  for (const [from, to] of pairs) {
    const state = integrationState(new Set([from, to]));
    const left = (Object.keys(INTEGRATION) as (keyof typeof INTEGRATION)[])
      .filter((part) => state[part])
      .map((part) => INTEGRATION[part]);
    let at = GATES[from]!;
    let heading: number | null = null;
    while (left.length > 0) {
      const index = left.findIndex((c) => same(c[0], at) || same(c[3], at));
      assert.notEqual(index, -1, `${from}-${to} 的線段斷開`);
      const found = left.splice(index, 1)[0]!;
      const curve = same(found[0], at) ? found : ([...found].reverse() as unknown as Curve);
      const start = angle(curve[0], curve[1]);
      if (heading !== null) {
        const turn = Math.abs(Math.atan2(Math.sin(start - heading), Math.cos(start - heading)));
        assert.ok(turn < 0.2, `${from}-${to} 有 ${((turn * 180) / Math.PI).toFixed(0)}° 的轉折`);
      }
      heading = angle(curve[2], curve[3]);
      at = curve[3];
    }
    assert.ok(same(at, GATES[to]!), `${from}-${to} 沒有抵達終點`);
  }
});

test('整合通道只有單一閘門啟動時，只亮該閘門的一段', () => {
  for (const gate of INTEGRATION_GATES) {
    assert.equal(Object.values(integrationState(new Set([gate]))).filter(Boolean).length, 1, `閘門 ${gate}`);
  }
});
