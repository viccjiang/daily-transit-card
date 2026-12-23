declare module 'astronomia' {
  export const julian: {
    DateToJD(date: Date): number;
    JDToDate(jd: number): Date;
  };
  export const solar: {
    apparentVSOP87(earth: any, jde: number): { lon: number; lat: number; range: number };
  };
  export const elp: {
    Moon: new (data: any) => {
      position(jde: number): { lon: number; lat: number; range: number };
    };
  };
  export const elliptic: {
    position(planet: any, earth: any, jde: number): any;
  };
  export const pluto: {
    astrometric(jde: number, earth: any): any;
  };
  export const planetposition: {
    Planet: new (data: any) => any;
  };
  export const nutation: {
    meanObliquity(jde: number): number;
    /** [黃經章動, 傾角章動]，弧度。 */
    nutation(jde: number): [number, number];
  };
  export const coord: {
    Equatorial: new (ra: number, dec: number) => {
      toEcliptic(obliquity: number): { lon: number; lat: number };
    };
  };
  export const base: {
    J2000: number;
    JDEToJulianYear(jde: number): number;
  };
  export const precess: {
    eclipticPosition(
      from: { lon: number; lat: number },
      epochFrom: number,
      epochTo: number,
    ): { lon: number; lat: number };
  };
  export const apparent: {
    /** [黃經光行差, 黃緯光行差]，弧度。 */
    eclipticAberration(lon: number, lat: number, jde: number): [number, number];
  };
  export const deltat: {
    deltaT(year: number): number;
  };
}

declare module 'astronomia/data/*' {
  const data: any;
  export default data;
}
