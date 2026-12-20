import type { ExamPart, ExamQuestion } from '../types';
import { m } from '../utils/tex';
import { deg, mag, type Cx } from '../utils/complex';
import { boxed } from '../generators/neta/common';
import { polarTex } from '../generators/neta/phasorKit';
import { num } from './helpers';

/** Part builders for the phasor homework (§5.2–5.6). */

/** An angle part: a degree of slack, since 2 % of a small angle is less than rounding costs. */
export function angle(question: string, answer: number, points: number, steps: string[]): ExamPart {
  const p = num('', question, '°', answer, points, steps);
  return { ...p, tolerance: Math.max(1, p.tolerance) };
}

/** Magnitude and angle of one phasor, as two parts. `name` is the HTML name, `tex` its TeX form. */
export function phasor(name: string, tex: string, z: Cx, unit: string, steps: string[]): ExamPart[] {
  // An impedance has a magnitude, not an amplitude: nothing oscillates.
  const word = unit === 'Ω' ? 'grootte' : 'amplitude';
  return [
    num('', unit === 'Ω' ? `Hoe groot is |${name}|?` : `Hoe groot is de amplitude |${name}|?`, unit, mag(z), 1, [...steps, `De ${word} is ${m`|${tex}| = ${boxed(mag(z), unit)}`}.`]),
    angle(`Wat is de hoek van ${name} (tussen −180° en 180°)?`, deg(z), 1, [
      `Uit dezelfde berekening: ${m`${tex} = ${polarTex(z, unit)}`}, dus de hoek is ${m`${boxed(deg(z), '°')}`}.`,
    ]),
  ];
}

/** Gives the parts their letters a, b, c … in order. */
export function lettered(q: Omit<ExamQuestion, 'accent'>): ExamQuestion {
  return { ...q, accent: 'ac', parts: q.parts.map((p, i) => ({ ...p, label: String.fromCharCode(97 + i) })) };
}
