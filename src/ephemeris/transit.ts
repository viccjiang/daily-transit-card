import {
  apparent,
  base,
  coord,
  deltat,
  elliptic,
  elp,
  julian,
  nutation,
  planetposition,
  pluto,
  precess,
  solar,
} from 'astronomia';
import moonData from 'astronomia/data/elpMppDe';
import earthData from 'astronomia/data/vsop87Bearth';
import jupiterData from 'astronomia/data/vsop87Bjupiter';
import marsData from 'astronomia/data/vsop87Bmars';
import mercuryData from 'astronomia/data/vsop87Bmercury';
import neptuneData from 'astronomia/data/vsop87Bneptune';
import saturnData from 'astronomia/data/vsop87Bsaturn';
import uranusData from 'astronomia/data/vsop87Buranus';
import venusData from 'astronomia/data/vsop87Bvenus';
import { CHANNELS, type CenterName, type ChannelDef } from './gate-channels.ts';
import { longitudeToGate, type GatePosition } from './gate-degrees.ts';

const RAD2DEG = 180 / Math.PI;

const earth = new planetposition.Planet(earthData);
const moon = new elp.Moon(moonData);
const planets = {
  mercury: new planetposition.Planet(mercuryData),
  venus: new planetposition.Planet(venusData),
  mars: new planetposition.Planet(marsData),
  jupiter: new planetposition.Planet(jupiterData),
  saturn: new planetposition.Planet(saturnData),
  uranus: new planetposition.Planet(uranusData),
  neptune: new planetposition.Planet(neptuneData),
};

/** 人類圖使用的 13 個天體，依卡片顯示順序排列。 */
export const BODY_ORDER = [
  'sun', 'earth', 'moon', 'northNode', 'southNode',
  'mercury', 'venus', 'mars', 'jupiter', 'saturn',
  'uranus', 'neptune', 'pluto',
] as const;
export type BodyName = (typeof BODY_ORDER)[number];

export interface BodyActivation extends GatePosition {
  body: BodyName;
}

export interface Transit {
  bodies: BodyActivation[];
  /** 兩端閘門都有天體經過的通道。 */
  channels: ChannelDef[];
  /** 接通的通道所連結的能量中心。 */
  definedCenters: Set<CenterName>;
}

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** UTC Date → 含 ΔT 修正的儒略日（JDE，力學時）。 */
function toJDE(date: Date): number {
  return julian.DateToJD(date) + deltat.deltaT(date.getUTCFullYear()) / 86400;
}

/** 赤道座標 → 黃經（度）。 */
function equatorialToEclLon(eq: { ra: number; dec: number }, jde: number): number {
  const ecl = new coord.Equatorial(eq.ra, eq.dec).toEcliptic(nutation.meanObliquity(jde));
  return norm360(ecl.lon * RAD2DEG);
}

/**
 * 冥王星黃經（度）。
 * 套件只提供以 2000 年春分點為準的座標，其他天體則以當日春分點為準。
 * 兩者每年差約 0.014°，必須換算到當日，否則爻會算錯。
 */
function plutoLongitude(jde: number): number {
  const eq = pluto.astrometric(jde, earth);
  const j2000 = new coord.Equatorial(eq.ra, eq.dec).toEcliptic(nutation.meanObliquity(base.J2000));
  const ofDate = precess.eclipticPosition(j2000, 2000, base.JDEToJulianYear(jde));
  const [aberration] = apparent.eclipticAberration(ofDate.lon, ofDate.lat, jde);
  return norm360((ofDate.lon + aberration + nutation.nutation(jde)[0]) * RAD2DEG);
}

/**
 * 北交點黃經（度，未含章動）：月球當下的軌道面與黃道的交點。
 * 由月亮前後約半小時的位置求出軌道面；常見的簡化公式最多差 0.15°，足以算錯爻。
 */
function northNodeLongitude(jde: number): number {
  const position = (t: number) => {
    const { lon, lat, range } = moon.position(t);
    return [
      range * Math.cos(lat) * Math.cos(lon),
      range * Math.cos(lat) * Math.sin(lon),
      range * Math.sin(lat),
    ] as const;
  };
  const [ax, ay, az] = position(jde - 0.02);
  const [bx, by, bz] = position(jde + 0.02);
  return Math.atan2(ay * bz - az * by, ax * bz - az * bx) * RAD2DEG;
}

/** 單一時刻 13 個天體的視黃經（度），皆以當日春分點為準。 */
function longitudes(jde: number): Record<BodyName, number> {
  const sun = norm360(solar.apparentVSOP87(earth, jde).lon * RAD2DEG);
  // 太陽與行星的公式已含章動，月亮與交點要另外加上。
  const nutationLon = nutation.nutation(jde)[0] * RAD2DEG;
  const northNode = norm360(northNodeLongitude(jde) + nutationLon);
  const planet = (name: keyof typeof planets) =>
    equatorialToEclLon(elliptic.position(planets[name], earth, jde), jde);

  return {
    sun,
    // 人類圖以地心觀點取太陽對宮為地球。
    earth: norm360(sun + 180),
    moon: norm360(moon.position(jde).lon * RAD2DEG + nutationLon),
    northNode,
    southNode: norm360(northNode + 180),
    mercury: planet('mercury'),
    venus: planet('venus'),
    mars: planet('mars'),
    jupiter: planet('jupiter'),
    saturn: planet('saturn'),
    uranus: planet('uranus'),
    neptune: planet('neptune'),
    pluto: plutoLongitude(jde),
  };
}

/** 計算某一時刻的流日：13 個天體的閘門與爻，以及接通的通道與中心。 */
export function calculateTransit(dateUtc: Date): Transit {
  const lon = longitudes(toJDE(dateUtc));
  const bodies = BODY_ORDER.map((body) => ({ body, ...longitudeToGate(lon[body]) }));
  const gates = new Set(bodies.map((b) => b.gate));
  const channels = CHANNELS.filter((c) => c.gates.every((g) => gates.has(g)));
  return { bodies, channels, definedCenters: new Set(channels.flatMap((c) => c.centers)) };
}
