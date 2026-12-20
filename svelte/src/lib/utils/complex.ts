/** Complex numbers for phasors and impedances (§5.2–5.6). Angles are in degrees, as in the book. */
export interface Cx {
  re: number;
  im: number;
}

export const cx = (re: number, im = 0): Cx => ({ re, im });

/** mag∠deg, e.g. `pol(10, -45)`. */
export function pol(mag: number, deg: number): Cx {
  const a = (deg * Math.PI) / 180;
  return { re: mag * Math.cos(a), im: mag * Math.sin(a) };
}

export const add = (...zs: Cx[]): Cx => zs.reduce((s, z) => cx(s.re + z.re, s.im + z.im), cx(0));
export const sub = (a: Cx, b: Cx): Cx => cx(a.re - b.re, a.im - b.im);
export const mul = (a: Cx, b: Cx): Cx => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const times = (z: Cx, k: number): Cx => cx(z.re * k, z.im * k);

export function div(a: Cx, b: Cx): Cx {
  const q = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / q, (a.im * b.re - a.re * b.im) / q);
}

/** Parallel impedances. */
export const par = (a: Cx, b: Cx): Cx => div(mul(a, b), add(a, b));

export const mag = (z: Cx): number => Math.hypot(z.re, z.im);

/** Angle in (−180°, 180°], without float noise; 0 for the zero phasor. */
export function deg(z: Cx): number {
  if (mag(z) < 1e-12) return 0;
  const a = Number(((Math.atan2(z.im, z.re) * 180) / Math.PI).toFixed(8));
  return a === -180 ? 180 : a === 0 ? 0 : a;
}
