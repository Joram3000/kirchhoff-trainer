import type { GridSpec } from '../../types';
import { d, m } from '../../utils/tex';
import { deg, mag, times, type Cx } from '../../utils/complex';
import { pick } from '../../utils/random';
import { boxed, n, scaled, tx, type Ask } from './common';
import { polarTex } from './phasorKit';

/** Building blocks of the §5.2–5.6 practice generators: questions about phasors, and nice L and C values. */

export const ANGLES = [-150, -135, -120, -90, -60, -45, -30, 0, 30, 45, 60, 90, 120, 135, 150] as const;
/** Phases for a source: 0° is by far the most usual, as in the book. */
export const sourceAngle = (level: number) => (level === 0 ? 0 : pick([0, 0, 30, 45, 60, 90, -30, -45, -60, -90]));

/** Angles near ±180° have two right notations, so those situations are not asked. */
export const angleOk = (z: Cx): boolean => Math.abs(deg(z)) < 178;

/** True when the value is exact in `digits` significant digits, so it can be printed without rounding. */
export const isShort = (x: number, digits = 2): boolean => Math.abs(Number(x.toPrecision(digits)) - x) < 1e-9 * Math.abs(x);

/** "20∠30°" for figures and question text. */
export const polarTx = (amp: number, angle: number): string => `${tx(amp)}∠${tx(angle)}°`;
export const polarOf = (z: Cx): string => polarTx(mag(z), deg(z));

/** "cos(1000t + 30°)" as TeX; `fn` may carry a minus sign. */
export function wave(amp: number, fn: 'cos' | 'sin', omega: string, phi: number): string {
  const a = amp === 1 ? '' : amp === -1 ? '-' : n(amp);
  const phase = phi === 0 ? '' : ` ${phi < 0 ? '-' : '+'} ${n(Math.abs(phi))}^\\circ`;
  return `${a}\\${fn}(${omega}${phase})`;
}

/** The same in plain text for a figure label: "10 cos(500t + 30°)". */
export function waveTx(amp: number, omega: number, phi: number): string {
  const phase = phi === 0 ? '' : ` ${phi < 0 ? '−' : '+'} ${tx(Math.abs(phi))}°`;
  return `${tx(amp)} cos(${omegaTx(omega)}t${phase})`;
}
const omegaTx = (omega: number) => (omega === 10000 ? '10⁴' : String(omega));

/** An angle question. A degree of slack: 2 % of a small angle is less than rounding costs. */
export function angleAsk(question: string, answer: number, steps: string[]): Ask {
  return { question, unit: '°', answer, steps, tolerance: Math.max(1, Math.abs(answer) * 0.02) };
}

/** A phasor brought to a readable unit: 0,0707 A → 70,7 mA. */
export function readable(z: Cx, base: string): { z: Cx; unit: string } {
  const s = scaled(mag(z), base);
  return { z: times(z, 1 / s.factor), unit: s.unit };
}

/**
 * The two questions about one phasor: its magnitude and its angle. `name` is
 * the HTML name, `tex` its TeX; `how` ends in the phasor's polar value.
 */
export function phasorAsks(intro: string, name: string, tex: string, value: Cx, base: string, how: string[]): Ask[] {
  const { z, unit } = readable(value, base);
  const word = base === 'Ω' ? 'grootte' : 'amplitude';
  const asks: Ask[] = [
    { question: `${intro} Hoe groot is ${base === 'Ω' ? '' : 'de amplitude '}|${name}|?`, unit, answer: mag(z), steps: [...how, `De ${word} is ${m`|${tex}| = ${boxed(mag(z), unit)}`}.`] },
  ];
  if (angleOk(z)) {
    asks.push(angleAsk(`${intro} Wat is de hoek van ${name} (tussen −180° en 180°)?`, deg(z), [...how, `Uit ${m`${tex} = ${polarTex(z, unit)}`} lees je de hoek af: ${m`${boxed(deg(z), '°')}`}.`]));
  }
  return asks;
}

export const OMEGAS = [100, 200, 400, 500, 1000, 2000, 2500, 4000, 5000, 10000] as const;
const REACTANCES = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000] as const;

/** An inductor or capacitor at a frequency; `z` is its impedance (+jX or −jX). */
export interface Reactive {
  kind: 'L' | 'C';
  omega: number;
  /** |X| in ohms. */
  X: number;
  /** The value in the unit shown: mH/H or µF. */
  value: number;
  unit: string;
  /** "50 mH". */
  label: string;
  z: Cx;
  /** The calculation of its impedance as a TeX equation. */
  how: string;
}

function reactiveAt(kind: 'L' | 'C', omega: number, X: number): Reactive | null {
  const si = kind === 'L' ? X / omega : 1 / (omega * X);
  const shown = kind === 'L' ? (si >= 1 ? { v: si, u: 'H' } : { v: si * 1e3, u: 'mH' }) : { v: si * 1e6, u: 'µF' };
  if (!isShort(shown.v) || shown.v < 0.05 || (kind === 'L' ? si > 5 : shown.v > 1000)) return null;
  const pow = shown.u === 'H' ? '' : ` \\cdot 10^{${shown.u === 'mH' ? -3 : -6}}`;
  return {
    kind,
    omega,
    X,
    value: shown.v,
    unit: shown.u,
    label: `${tx(shown.v)} ${shown.u}`,
    z: { re: 0, im: kind === 'L' ? X : -X },
    how:
      kind === 'L'
        ? `Z_L = j\\omega L = j \\cdot ${omega} \\cdot ${n(shown.v)}${pow} = j${n(X)}\\,\\Omega`
        : `Z_C = \\frac{-j}{\\omega C} = \\frac{-j}{${omega} \\cdot ${n(shown.v)}${pow}} = -j${n(X)}\\,\\Omega`,
  };
}

/** A random L or C whose value and reactance are both round numbers; fix `omega` to combine several. */
export function reactive(kind: 'L' | 'C', min = 5, max = 1000, omega?: number): Reactive {
  for (;;) {
    const r = reactiveAt(kind, omega ?? pick(OMEGAS), pick(REACTANCES.filter((x) => x >= min && x <= max)));
    if (r) return r;
  }
}

/** Reactances of both kinds at one frequency, for RLC circuits. */
export function reactivePair(min: number, max: number): [Reactive, Reactive] {
  const xs = REACTANCES.filter((x) => x >= min && x <= max);
  for (;;) {
    const omega = pick(OMEGAS);
    const L = reactiveAt('L', omega, pick(xs));
    const C = reactiveAt('C', omega, pick(xs));
    if (L && C) return [L, C];
  }
}

export const how = (r: Reactive) => d`${r.how}`;

/** A box between two terminals with the passive reference marks, for a load or an unknown element. */
export function boxFigure(name: string, label: string | undefined, v: string, i: string): GridSpec {
  return {
    wires: [
      [[0, 0], [1.4, 0]],
      [[0, 1.8], [1.4, 1.8]],
    ],
    elements: [{ kind: 'box', name, from: [1.4, 0], to: [1.4, 1.8], label, side: 'right' }],
    terminals: [{ at: [0, 0] }, { at: [0, 1.8] }],
    arrows: [{ at: [0.7, 0], dir: 'right', label: i, side: 'above' }],
    texts: [
      { at: [0, 0.42], text: '+', style: 'sign' },
      { at: [0, 0.9], text: v },
      { at: [0, 1.38], text: '−', style: 'sign' },
    ],
  };
}
