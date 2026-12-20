import type { Accent, CategoryId, CircuitSpec, GridSpec, Problem, SolutionFigure } from '../../types';
import { pick } from '../../utils/random';
import { fmtSig } from '../../utils/format';
import { sig, unitTex } from '../../utils/tex';

/**
 * Shared plumbing for the Netwerken A generators. Their values span many
 * decades (pF to mF, µs to s), so answers keep significant digits instead of
 * two decimals, are checked within 2 %, and units carry an SI prefix chosen
 * to keep the number readable.
 */

/** One question about a scenario. `steps` follow the scenario's shared steps. */
export interface Ask {
  question: string;
  unit: string;
  answer: number;
  steps: string[];
  highlight?: string[];
  /** Overrides the 2 % rule, e.g. for angles. */
  tolerance?: number;
  /** Multiple choice: `answer` is the index of the right one. */
  choices?: string[];
  /** Asked next, about the same situation. */
  next?: Ask;
}

/** One generated situation (circuit, waveform, …) with every question that can be asked about it. */
export interface Scenario {
  title: string;
  circuit: CircuitSpec;
  steps: string[];
  asks: Ask[];
  solution?: SolutionFigure;
}

/** Removes float noise: six significant digits, and exactly zero for tiny values. */
export function clean(x: number): number {
  return Math.abs(x) < 1e-12 ? 0 : Number(x.toPrecision(6));
}

/** 2 % of the answer: enough for rounding in between, too little for a wrong method. */
export function relTolerance(answer: number): number {
  return Math.max(Math.abs(answer) * 0.02, 1e-6);
}

export function toProblem(categoryId: CategoryId, accent: Accent, s: Scenario, ask: Ask = pick(s.asks)): Problem {
  const circuit: CircuitSpec =
    s.circuit.kind === 'grid' && ask.highlight ? { ...s.circuit, highlight: ask.highlight } : s.circuit;
  return {
    categoryId,
    accent,
    title: s.title,
    question: ask.question,
    unit: ask.unit,
    answer: clean(ask.answer),
    tolerance: ask.choices ? 0 : (ask.tolerance ?? relTolerance(ask.answer)),
    choices: ask.choices,
    steps: [...s.steps, ...ask.steps],
    circuit,
    solution: s.solution,
    next: ask.next && toProblem(categoryId, accent, s, ask.next),
  };
}

/** A number as TeX: up to 4 significant digits, decimal comma. */
export const n = (x: number, digits = 4): string => sig(clean(x), digits);

/** A number with its unit as TeX; degrees sit right against the number. */
export function nu(x: number, unit: string, digits = 4): string {
  return unit === '°' ? `${n(x, digits)}^\\circ` : `${n(x, digits)}\\,${unitTex(unit)}`;
}

/** The boxed final answer. */
export const boxed = (x: number, unit: string, digits = 4): string => `\\boxed{${nu(x, unit, digits)}}`;

/** A number in parentheses when negative, for substitutions like 5 · (−3). */
export const pn = (x: number, digits = 4): string => (clean(x) < 0 ? `(${n(x, digits)})` : n(x, digits));

/** A number for question text and figure labels: decimal comma and a real minus sign. */
export const tx = (x: number, digits = 4): string => fmtSig(clean(x), digits).replace('-', '−');

/** x · 10^k as TeX, e.g. "8{,}85 \cdot 10^{-12}", for the SI values in plate-capacitor sums. */
export function sci(x: number, digits = 3): string {
  if (x === 0) return '0';
  let k = Math.floor(Math.log10(Math.abs(x)));
  let mant = Number((x / 10 ** k).toPrecision(digits));
  if (Math.abs(mant) >= 10) {
    mant /= 10;
    k += 1;
  }
  return k === 0 ? n(mant, digits) : `${n(mant, digits)} \\cdot 10^{${k}}`;
}

const PREFIXES: [string, number][] = [
  ['G', 1e9],
  ['M', 1e6],
  ['k', 1e3],
  ['', 1],
  ['m', 1e-3],
  ['µ', 1e-6],
  ['n', 1e-9],
  ['p', 1e-12],
];

/** Picks the SI prefix that puts |x| in [1, 1000): 0,05 J → 50 mJ. `x` is in base units. */
export function scaled(x: number, base: string): { value: number; unit: string; factor: number } {
  const a = Math.abs(x);
  if (a < 1e-15) return { value: 0, unit: base, factor: 1 };
  for (const [p, f] of PREFIXES) {
    if (a >= f * 0.9995) return { value: clean(x / f), unit: p + base, factor: f };
  }
  const [p, f] = PREFIXES[PREFIXES.length - 1];
  return { value: clean(x / f), unit: p + base, factor: f };
}

/** Multiplier of a prefixed unit, e.g. "mJ" → 1e-3, "µF" → 1e-6. */
export function prefixFactor(unit: string, base: string): number {
  const p = unit.slice(0, unit.length - base.length);
  return PREFIXES.find(([q]) => q === p)?.[1] ?? 1;
}

/**
 * The same quantity in a better-sized unit: 3200 mW → 3,2 W. `unit` is the unit
 * the value is in now; returns the value and unit to show it in.
 */
export function rescale(value: number, unit: string, base: string): { value: number; unit: string } {
  const s = scaled(value * prefixFactor(unit, base), base);
  return { value: s.value, unit: s.unit };
}

/** Cosine of an angle in degrees, without float noise at the multiples of 90°. */
export const cosd = (deg: number): number => clean(Math.cos((deg * Math.PI) / 180));

/** An angle in degrees brought into (−180°, 180°]. */
export function normDeg(deg: number): number {
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
}

/**
 * A storage element between two terminals with passive reference marks: the
 * current arrow points into the + terminal (as in Figure P3.11a).
 */
export function elementFigure(kind: 'C' | 'L', label: string, v = 'v(t)', i = 'i(t)'): GridSpec {
  return {
    wires: [
      [[0, 0], [1, 0]],
      [[0, 1.8], [1, 1.8]],
    ],
    elements: [{ kind, id: kind, from: [1, 0], to: [1, 1.8], label, side: 'right' }],
    terminals: [{ at: [0, 0] }, { at: [0, 1.8] }],
    arrows: [{ at: [0.52, 0], dir: 'right', label: i, side: 'above' }],
    texts: [
      { at: [0, 0.42], text: '+', style: 'sign' },
      { at: [0, 0.9], text: v },
      { at: [0, 1.38], text: '−', style: 'sign' },
    ],
  };
}

/** A sinusoidal source across (or driving) a resistor, labelled with the source's name. */
export function acResistorFigure(source: string, resistor: string, current = false): GridSpec {
  return {
    wires: [
      [[0, 0], [2.2, 0]],
      [[0, 2], [2.2, 2]],
    ],
    elements: [
      {
        kind: 'ac', id: 'src', from: [0, 2], to: [0, 0], side: 'left',
        ...(current ? {} : { polarity: { plus: 'to' as const, label: source, side: 'left' as const } }),
      },
      { kind: 'R', id: 'R', from: [2.2, 0], to: [2.2, 2], label: resistor },
    ],
    arrows: current ? [{ at: [1.1, 0], dir: 'right', label: source, side: 'above' }] : [],
  };
}

/** Evenly spaced ticks from 0 to `end` (inclusive) at a step that gives about `target` of them. */
export function niceTicks(end: number, target = 7): number[] {
  const raw = end / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let t = 0; t <= end + 1e-9; t += step) out.push(clean(t));
  return out;
}

/** Time ticks for a graph that ends at `end`: whole units for the usual 3–8, tenths for P3.45's 0,4 s. */
export function timeTicks(end: number): number[] {
  return niceTicks(end, Math.min(8, Math.max(4, end)));
}

/** Distinct values, sorted, without float duplicates. */
export function distinct(values: number[]): number[] {
  return [...new Set(values.map(clean))].sort((a, b) => a - b);
}
