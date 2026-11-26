import type { Problem, WavePanel, WaveSpec } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import {
  type Ask,
  type Scenario,
  toProblem,
  n,
  nu,
  boxed,
  pn,
  tx,
  rescale,
  prefixFactor,
  elementFigure,
  niceTicks,
  timeTicks,
  distinct,
  clean,
} from './common';

/**
 * Current and voltage of a capacitance or inductance from a graph (Hambley
 * 3.1 and 3.4, P3.8–P3.14 and P3.45–P3.52). Both elements are the same
 * problem with the roles of v and i swapped:
 *
 *   C:  i = C dv/dt      v = v(0) + (1/C)∫i dt     w = ½Cv²
 *   L:  v = L di/dt      i = i(0) + (1/L)∫v dt     w = ½Li²
 *
 * so the code speaks of the "state" x (v for C, i for L), which can't jump,
 * and the "rate" y = k·dx/dt (i for C, v for L).
 */

interface Kind {
  el: 'C' | 'L';
  /** "de condensator" / "de spoel". */
  the: string;
  k: 'C' | 'L';
  x: 'v' | 'i';
  y: 'i' | 'v';
  /** Units chosen so no powers of ten appear: µF · V/ms = mA, mA · ms = µC, µC / µF = V. */
  u: { t: string; k: string; x: string; y: string; p: string; w: string };
  slopeTex: string;
  areaTex: string;
  unitHint: string;
  kValues: number[];
}

const CAP: Kind = {
  el: 'C',
  the: 'de condensator',
  k: 'C',
  x: 'v',
  y: 'i',
  u: { t: 'ms', k: 'µF', x: 'V', y: 'mA', p: 'mW', w: 'µJ' },
  slopeTex: '\\mathrm{V/ms}',
  areaTex: '\\mu\\mathrm{C}',
  unitHint: 'Handig rekenen: µF · V/ms = mA, mA · ms = µC en µC / µF = V.',
  kValues: [0.5, 1, 2, 4, 5, 10],
};

const IND_S: Kind = {
  el: 'L',
  the: 'de spoel',
  k: 'L',
  x: 'i',
  y: 'v',
  u: { t: 's', k: 'H', x: 'A', y: 'V', p: 'W', w: 'J' },
  slopeTex: '\\mathrm{A/s}',
  areaTex: '\\mathrm{V\\,s}',
  unitHint: 'Eenheden: H · A/s = V, en V · s / H = A.',
  kValues: [0.5, 1, 2, 4, 5, 10],
};

const IND_MS: Kind = {
  ...IND_S,
  u: { t: 'ms', k: 'mH', x: 'A', y: 'V', p: 'W', w: 'mJ' },
  slopeTex: '\\mathrm{A/ms}',
  areaTex: '\\mathrm{V\\,ms}',
  unitHint: 'Handig rekenen: mH · A/ms = V, en V · ms / mH = A.',
  kValues: [1, 2, 4, 5, 10, 20],
};

/** A straight piece of the state x; the rate y is constant on it. */
export interface Seg {
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  y: number;
}

const word = { v: 'spanning', i: 'stroom' } as const;
/** A voltage is "over" an element, a current goes "door" it. */
const prep = { v: 'over', i: 'door' } as const;
const xAt = (s: Seg, t: number) => s.x0 + ((s.x1 - s.x0) * (t - s.t0)) / (s.t1 - s.t0);
const segAt = (segs: Seg[], t: number) => segs.find((s) => t > s.t0 && t < s.t1)!;
const isNice = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

/** p = v·i, written with v first whichever of x and y it is. */
function vi(kind: Kind, x: number, y: number): [number, number] {
  return kind.el === 'C' ? [x, y] : [y, x];
}

// ── Generating the graphs ───────────────────────────────────────────

/** The state x is given as a piecewise-linear graph (find y = k dx/dt). */
function givenState(kind: Kind, level: number): { segs: Seg[]; k: number } {
  const step = kind.el === 'C' ? pick([5, 10]) : 1;
  const nSeg = level >= 1 ? 4 : 3;
  for (;;) {
    const k = pick(kind.kValues);
    let t = 0;
    let x = level >= 1 && Math.random() < 0.5 ? pick([-2, -1, 1, 2]) * step : 0;
    const segs: Seg[] = [];
    for (let j = 0; j < nSeg; j++) {
      const dt = pick([1, 2]);
      const x1 = pick([-4, -3, -2, -1, 0, 1, 2, 3, 4]) * step;
      segs.push({ t0: t, t1: t + dt, x0: x, x1, y: clean((k * (x1 - x)) / dt) });
      t += dt;
      x = x1;
    }
    const sloped = segs.filter((s) => s.y !== 0).length;
    if (sloped < nSeg - 1 || !segs.every((s) => isNice(s.y))) continue;
    // A graph that never leaves zero for long makes dull questions.
    if (Math.max(...segs.map((s) => Math.abs(s.x1))) < 2 * step) continue;
    return { segs, k };
  }
}

/** The rate y is given as a piecewise-constant graph and x(0) is known (find x by integrating). */
function givenRate(kind: Kind, level: number): { segs: Seg[]; k: number } {
  const levels = kind.el === 'C' ? [-40, -30, -20, -10, 0, 10, 20, 30, 40] : [-20, -10, -5, 0, 5, 10, 20];
  const x0s = kind.el === 'C' ? [0, 10, -10, 20] : [0, 1, -1, 2];
  const limit = kind.el === 'C' ? 120 : 30;
  const nSeg = level >= 1 ? 4 : 3;
  for (;;) {
    const k = pick(kind.kValues);
    let t = 0;
    let x = level >= 1 ? pick(x0s) : 0;
    let prev = NaN;
    const segs: Seg[] = [];
    for (let j = 0; j < nSeg; j++) {
      let y = pick(levels);
      while (y === prev) y = pick(levels);
      prev = y;
      const dt = pick([1, 2]);
      const x1 = clean(x + (y * dt) / k);
      segs.push({ t0: t, t1: t + dt, x0: x, x1, y });
      t += dt;
      x = x1;
    }
    const xs = [segs[0].x0, ...segs.map((s) => s.x1)];
    if (segs.filter((s) => s.y !== 0).length < 2) continue;
    if (!xs.every(isNice) || Math.max(...xs.map(Math.abs)) > limit) continue;
    if (Math.max(...xs.map(Math.abs)) === 0) continue;
    return { segs, k };
  }
}

// ── Figures ─────────────────────────────────────────────────────────

function statePanel(kind: Kind, segs: Seg[]): WavePanel {
  const points: [number, number][] = [[segs[0].t0, segs[0].x0], ...segs.map((s): [number, number] => [s.t1, s.x1])];
  return { label: `${kind.x}(t) (${kind.u.x})`, points, yTicks: distinct([0, ...points.map(([, x]) => x)]) };
}

function ratePanel(kind: Kind, segs: Seg[]): WavePanel {
  const points = segs.flatMap((s): [number, number][] => [
    [s.t0, s.y],
    [s.t1, s.y],
  ]);
  return { label: `${kind.y}(t) (${kind.u.y})`, points, yTicks: distinct([0, ...segs.map((s) => s.y)]) };
}

/** A sampled panel (p or w) from raw values in `unit`, shown in a unit sized to its largest value. */
function sampledPanel(name: string, unit: string, base: string, raw: [number, number][]): WavePanel {
  const peak = Math.max(...raw.map(([, v]) => Math.abs(v)));
  const shown = peak > 0 ? rescale(peak, unit, base).unit : unit;
  const mult = prefixFactor(unit, base) / prefixFactor(shown, base);
  const points = raw.map(([t, v]): [number, number] => [t, clean(v * mult)]);
  const hi = Math.max(...points.map(([, v]) => v));
  const lo = Math.min(...points.map(([, v]) => v));
  return { label: `${name}(t) (${shown})`, points, yTicks: distinct([0, ...(hi > 0 ? [hi] : []), ...(lo < 0 ? [lo] : [])]) };
}

/** Samples f on every segment, both ends included, so a jump in y shows as a straight drop. */
function sampleSegs(segs: Seg[], f: (s: Seg, t: number) => number, per = 16): [number, number][] {
  return segs.flatMap((s) =>
    Array.from({ length: per + 1 }, (_, j): [number, number] => {
      const t = s.t0 + ((s.t1 - s.t0) * j) / per;
      return [t, f(s, t)];
    }),
  );
}

function solutionFigure(kind: Kind, segs: Seg[], k: number, givenIsState: boolean): WaveSpec {
  const end = segs[segs.length - 1].t1;
  const power = sampleSegs(segs, (s, t) => {
    const [v, i] = vi(kind, xAt(s, t), s.y);
    return v * i;
  });
  const energy = sampleSegs(segs, (s, t) => 0.5 * k * xAt(s, t) ** 2);
  const state = statePanel(kind, segs);
  const rate = ratePanel(kind, segs);
  const p = sampledPanel('p', kind.u.p, 'W', power);
  const w = sampledPanel('w', kind.u.w, 'J', energy);
  return {
    tLabel: `t (${kind.u.t})`,
    tRange: [0, end],
    tTicks: timeTicks(end),
    panels: givenIsState ? [state, rate, p, w] : [rate, state, p, w],
  };
}

const UNIT_SETS = { 'C-ms': CAP, 'L-s': IND_S, 'L-ms': IND_MS } as const;
export type UnitSet = keyof typeof UNIT_SETS;

/** For the fixed book problems: the given graph as a panel. */
export function givenPanel(units: UnitSet, segs: Seg[], givenIsState: boolean): WavePanel {
  return givenIsState ? statePanel(UNIT_SETS[units], segs) : ratePanel(UNIT_SETS[units], segs);
}

/** For the fixed book problems: the "sketch to scale" answer, all four quantities. */
export function waveSolution(units: UnitSet, segs: Seg[], k: number, givenIsState: boolean): WaveSpec {
  return solutionFigure(UNIT_SETS[units], segs, k, givenIsState);
}

// ── Worked steps ────────────────────────────────────────────────────

function slopeStep(kind: Kind, s: Seg, t: number): string {
  const slope = (s.x1 - s.x0) / (s.t1 - s.t0);
  return `Op ${m`t = ${n(t)}\,\mathrm{${kind.u.t}}`} zit je op het stuk van ${n(s.t0)} tot ${n(s.t1)} ${kind.u.t}. Daar gaat ${m`${kind.x}`} van ${tx(s.x0)} naar ${tx(s.x1)} ${kind.u.x}, dus de helling is${d`\frac{d${kind.x}}{dt} = \frac{${n(s.x1)} - ${pn(s.x0)}}{${n(s.t1)} - ${n(s.t0)}} = ${n(slope)}\,${kind.slopeTex}`}`;
}

function rateStep(kind: Kind, s: Seg, k: number, final: boolean): string {
  const slope = (s.x1 - s.x0) / (s.t1 - s.t0);
  const value = final ? boxed(s.y, kind.u.y) : nu(s.y, kind.u.y);
  return `En dus:${d`${kind.y} = ${kind.k}\,\frac{d${kind.x}}{dt} = ${n(k)} \cdot ${pn(slope)} = ${value}`}`;
}

/** The area under the rate graph from 0 to t, as a sum of rectangles, and the state it leads to. */
function integralSteps(kind: Kind, segs: Seg[], k: number, t: number, final: boolean): { steps: string[]; x: number } {
  const parts = segs
    .filter((s) => s.t0 < t - 1e-9)
    .map((s) => ({ y: s.y, dt: Math.min(s.t1, t) - s.t0 }));
  const area = parts.reduce((sum, p) => sum + p.y * p.dt, 0);
  const x0 = segs[0].x0;
  const x = clean(x0 + area / k);
  const terms = parts.map((p) => `${pn(p.y)} \\cdot ${n(p.dt)}`).join(' + ');
  const xs = final ? boxed(x, kind.u.x) : nu(x, kind.u.x);
  return {
    x,
    steps: [
      `Oppervlakte onder de ${m`${kind.y}`}-grafiek van 0 tot ${n(t)} ${kind.u.t} (rechthoeken: hoogte × breedte):${d`\int_0^{${n(t)}} ${kind.y}\,dt = ${terms} = ${n(area)}\,${kind.areaTex}`}`,
      `Tel op bij de beginwaarde:${d`${kind.x}(${n(t)}) = ${kind.x}(0) + \frac{1}{${kind.k}}\int_0^{${n(t)}} ${kind.y}\,dt = ${pn(x0)} + \frac{${n(area)}}{${n(k)}} = ${xs}`}`,
    ],
  };
}

function powerStep(kind: Kind, x: number, y: number): { step: string; value: number; unit: string } {
  const [v, i] = vi(kind, x, y);
  const p = v * i;
  const r = rescale(p, kind.u.p, 'W');
  const conv = r.unit === kind.u.p ? '' : ` = ${nu(p, kind.u.p)}`;
  const sense =
    p > 0
      ? `Positief: ${kind.the} neemt energie op (de opgeslagen energie groeit).`
      : `Negatief: ${kind.the} geeft opgeslagen energie terug aan de rest van de schakeling.`;
  return {
    value: r.value,
    unit: r.unit,
    step: `Vermogen met de passieve referentie (positief = opgenomen):${d`p = v\,i = ${pn(v)}\,\mathrm{V} \cdot ${pn(i)}\,${kind.el === 'C' ? '\\mathrm{mA}' : '\\mathrm{A}'}${conv} = ${boxed(r.value, r.unit)}`}${sense}`,
  };
}

function energyStep(kind: Kind, k: number, x: number, why: string): { step: string; value: number; unit: string } {
  const w = 0.5 * k * x * x;
  const r = rescale(w, kind.u.w, 'J');
  const conv = r.unit === kind.u.w ? '' : ` = ${nu(w, kind.u.w)}`;
  return {
    value: r.value,
    unit: r.unit,
    step: `${why}${d`w = \tfrac12\,${kind.k}\,${kind.x}^2 = \tfrac12 \cdot ${n(k)} \cdot ${pn(x)}^2${conv} = ${boxed(r.value, r.unit)}`}(${kind.u.k} · ${kind.u.x}² = ${kind.u.w}.)`,
  };
}

// ── Scenarios ───────────────────────────────────────────────────────

function elementLabel(kind: Kind, k: number): string {
  return `${kind.k} = ${tx(k)} ${kind.u.k}`;
}

/** Given the state graph (v for C, i for L): find the rate, power or energy. */
function fromStateGraph(kind: Kind, level: number): Scenario {
  const { segs, k } = givenState(kind, level);
  const end = segs[segs.length - 1].t1;
  const sloped = segs.filter((s) => s.y !== 0);
  const s = pick(sloped);
  const t = (s.t0 + s.t1) / 2;
  const x = clean(xAt(s, t));
  const relation = `Voor ${kind.the} geldt (passieve referentie: ${m`i`} loopt de + klem in)${d`${kind.y} = ${kind.k}\,\frac{d${kind.x}}{dt}`}Op een recht stuk van de grafiek is ${m`d${kind.x}/dt`} gewoon de helling. ${kind.unitHint}`;

  const which = pick(x !== 0 ? (['rate', 'rate', 'power', 'energy', 'wmax'] as const) : (['rate', 'rate', 'wmax'] as const));
  const given = `De ${word[kind.x]} ${prep[kind.x]} ${kind.the} (${kind.k} = ${tx(k)} ${kind.u.k}) staat in de grafiek.`;
  let ask: Ask;
  if (which === 'rate') {
    ask = {
      question: `${given} Bepaal de ${word[kind.y]} ${kind.y} op t = ${tx(t)} ${kind.u.t}.`,
      unit: kind.u.y,
      answer: s.y,
      steps: [slopeStep(kind, s, t), rateStep(kind, s, k, true)],
    };
  } else if (which === 'power') {
    const pw = powerStep(kind, x, s.y);
    ask = {
      question: `${given} Bepaal het vermogen p dat ${kind.the} op t = ${tx(t)} ${kind.u.t} opneemt (negatief = afgegeven).`,
      unit: pw.unit,
      answer: pw.value,
      steps: [
        slopeStep(kind, s, t),
        rateStep(kind, s, k, false),
        `De ${word[kind.x]} lees je af op hetzelfde moment (halverwege het rechte stuk):${d`${kind.x}(${n(t)}) = ${nu(x, kind.u.x)}`}`,
        pw.step,
      ],
    };
  } else if (which === 'energy') {
    const e = energyStep(kind, k, x, `De energie hangt alleen af van de ${word[kind.x]} op dat moment. Halverwege het stuk is ${m`${kind.x} = ${nu(x, kind.u.x)}`}, dus`);
    ask = {
      question: `${given} Hoeveel energie is er op t = ${tx(t)} ${kind.u.t} opgeslagen?`,
      unit: e.unit,
      answer: e.value,
      steps: [e.step],
    };
  } else {
    const peak = Math.max(...segs.map((q) => Math.abs(q.x1)), Math.abs(segs[0].x0));
    const e = energyStep(kind, k, peak, `${m`w = \tfrac12 ${kind.k}${kind.x}^2`} is het grootst waar ${m`|${kind.x}|`} het grootst is: dat is ${tx(peak)} ${kind.u.x} (een hoekpunt van de grafiek).`);
    ask = { question: `${given} Hoeveel energie is er maximaal opgeslagen?`, unit: e.unit, answer: e.value, steps: [e.step] };
  }

  const marks = which === 'wmax' ? [] : [{ t, label: `t = ${tx(t)}` }];
  return {
    title: `${kind.el === 'C' ? 'Condensator' : 'Spoel'} · ${word[kind.y]} uit de ${kind.x}-grafiek`,
    circuit: {
      kind: 'wave',
      tLabel: `t (${kind.u.t})`,
      tRange: [0, end],
      tTicks: timeTicks(end),
      panels: [statePanel(kind, segs)],
      marks,
      figure: elementFigure(kind.el, elementLabel(kind, k)),
    },
    steps: [relation],
    asks: [ask],
    solution: { caption: `${kind.x}, ${kind.y}, p en w op schaal`, circuit: { kind: 'wave', ...solutionFigure(kind, segs, k, true) } },
  };
}

/** Given the rate graph (i for C, v for L) and the start value: find the state, power or energy. */
function fromRateGraph(kind: Kind, level: number): Scenario {
  const { segs, k } = givenRate(kind, level);
  const end = segs[segs.length - 1].t1;
  const x0 = segs[0].x0;
  const relation = `Voor ${kind.the} geldt${d`${kind.x}(t) = ${kind.x}(0) + \frac{1}{${kind.k}}\int_0^t ${kind.y}\,dt`}De integraal is de oppervlakte onder de ${m`${kind.y}`}-grafiek; onder de as telt die negatief. ${kind.unitHint}`;

  const given = `De ${word[kind.y]} ${prep[kind.y]} ${kind.the} (${kind.k} = ${tx(k)} ${kind.u.k}) staat in de grafiek, en ${kind.x}(0) = ${tx(x0)} ${kind.u.x}.`;

  // Questions at a corner of the graph or halfway along a level.
  const nonzero = segs.filter((s) => s.y !== 0);
  const which = pick(['state', 'state', 'power', 'energy', 'wmax'] as const);
  let ask: Ask;
  let t: number | null = null;
  if (which === 'state') {
    const s = pick(segs);
    t = pick([s.t1, (s.t0 + s.t1) / 2]);
    const r = integralSteps(kind, segs, k, t, true);
    ask = {
      question: `${given} Bepaal de ${word[kind.x]} ${kind.x} op t = ${tx(t)} ${kind.u.t}.`,
      unit: kind.u.x,
      answer: r.x,
      steps: r.steps,
    };
  } else if (which === 'power' || which === 'energy') {
    const s = pick(nonzero);
    t = (s.t0 + s.t1) / 2;
    const r = integralSteps(kind, segs, k, t, false);
    if (r.x === 0) return fromRateGraph(kind, level);
    if (which === 'power') {
      const pw = powerStep(kind, r.x, s.y);
      ask = {
        question: `${given} Bepaal het vermogen p dat ${kind.the} op t = ${tx(t)} ${kind.u.t} opneemt (negatief = afgegeven).`,
        unit: pw.unit,
        answer: pw.value,
        steps: [...r.steps, `Op dat moment is ${m`${kind.y} = ${nu(s.y, kind.u.y)}`} (aflezen).`, pw.step],
      };
    } else {
      const e = energyStep(kind, k, r.x, `Energie op dat moment:`);
      ask = {
        question: `${given} Hoeveel energie is er op t = ${tx(t)} ${kind.u.t} opgeslagen?`,
        unit: e.unit,
        answer: e.value,
        steps: [...r.steps, e.step],
      };
    }
  } else {
    const xs = [x0, ...segs.map((s) => s.x1)];
    const peak = Math.max(...xs.map(Math.abs));
    const rows = [`${kind.x}(0) &= ${nu(x0, kind.u.x)}`, ...segs.map((s) => `${kind.x}(${n(s.t1)}) &= ${pn(s.x0)} + \\frac{${pn(s.y)} \\cdot ${n(s.t1 - s.t0)}}{${n(k)}} = ${nu(s.x1, kind.u.x)}`)];
    const e = energyStep(kind, k, peak, `De energie is het grootst waar ${m`|${kind.x}|`} het grootst is: ${tx(peak)} ${kind.u.x}.`);
    ask = {
      question: `${given} Hoeveel energie is er maximaal opgeslagen?`,
      unit: e.unit,
      answer: e.value,
      steps: [
        `${m`${kind.x}`} verandert lineair zolang ${m`${kind.y}`} constant is, dus de uitersten liggen op de hoekpunten. Loop ze stuk voor stuk af:${d`\begin{aligned} ${rows.join(' \\\\ ')} \end{aligned}`}`,
        e.step,
      ],
    };
  }

  return {
    title: `${kind.el === 'C' ? 'Condensator' : 'Spoel'} · ${word[kind.x]} uit de ${kind.y}-grafiek`,
    circuit: {
      kind: 'wave',
      tLabel: `t (${kind.u.t})`,
      tRange: [0, end],
      tTicks: timeTicks(end),
      panels: [ratePanel(kind, segs)],
      marks: t === null ? [] : [{ t, label: `t = ${tx(t)}` }],
      figure: elementFigure(kind.el, elementLabel(kind, k)),
    },
    steps: [relation],
    asks: [ask],
    solution: { caption: `${kind.y}, ${kind.x}, p en w op schaal`, circuit: { kind: 'wave', ...solutionFigure(kind, segs, k, false) } },
  };
}

/** A sinusoidal state (P3.8, P3.46): amplitude of the rate, peak power and peak energy. */
function fromSine(el: 'C' | 'L'): Scenario {
  const omega = pick([100, 200, 500, 1000, 2000]);
  const fn = pick(['sin', 'cos'] as const);
  const isC = el === 'C';
  const k = isC ? pick([1, 2, 5, 10, 20, 50]) : pick([10, 20, 50, 100, 200]);
  const Xm = isC ? pick([5, 10, 20, 50, 100]) : pick([0.1, 0.2, 0.5, 1, 2]);
  // SI: C in µF → F, L in mH → H.
  const kSI = isC ? k * 1e-6 : k * 1e-3;
  const Ym = kSI * omega * Xm; // A for C, V for L
  const x = isC ? 'v' : 'i';
  const y = isC ? 'i' : 'v';
  const xU = isC ? 'V' : 'A';
  const yU = isC ? 'A' : 'V';
  const kU = isC ? 'µF' : 'mH';
  const deriv = fn === 'sin' ? `\\cos(${omega}t)` : `\\bigl(-\\sin(${omega}t)\\bigr)`;
  const expr = `${x}(t) = ${n(Xm)}\\,\\${fn}(${omega}t)\\,\\mathrm{${xU}}`;

  const ymR = rescale(Ym, yU, yU);
  const pmax = 0.5 * Xm * Ym; // W
  const pR = rescale(pmax, 'W', 'W');
  const wmax = 0.5 * kSI * Xm * Xm; // J
  const wR = rescale(wmax, 'J', 'J');

  const shared = [
    `Differentieer (de hoek staat in radialen, ${m`\omega = ${omega}\,\mathrm{rad/s}`}):${d`${y}(t) = ${el}\,\frac{d${x}}{dt} = ${el} \cdot ${n(Xm)} \cdot ${omega}\,${deriv}`}`,
  ];
  const ampStep = (final: boolean) => {
    const conv = ymR.unit !== yU ? ` = ${final ? boxed(ymR.value, ymR.unit) : nu(ymR.value, ymR.unit)}` : '';
    const first = final && ymR.unit === yU ? boxed(Ym, yU) : nu(Ym, yU);
    return `De amplitude is ${m`${el}\,\omega\,${x === 'v' ? 'V' : 'I'}_m`} (in SI-eenheden):${d`${y === 'i' ? 'I' : 'V'}_m = ${sciOrPlain(kSI)} \cdot ${omega} \cdot ${n(Xm)} = ${first}${conv}`}`;
  };

  const which = pick(['amp', 'amp', 'pmax', 'wmax'] as const);
  let ask: Ask;
  if (which === 'amp') {
    ask = {
      question: `Over ${isC ? 'de condensator' : 'de spoel'} (${el} = ${tx(k)} ${kU}) geldt \\(${expr}\\). Bepaal de amplitude van ${y}(t).`,
      unit: ymR.unit,
      answer: ymR.value,
      steps: [ampStep(true)],
    };
  } else if (which === 'pmax') {
    ask = {
      question: `Over ${isC ? 'de condensator' : 'de spoel'} (${el} = ${tx(k)} ${kU}) geldt \\(${expr}\\). Hoe groot is het vermogen p(t) maximaal?`,
      unit: pR.unit,
      answer: pR.value,
      steps: [
        ampStep(false),
        `Het vermogen is een product van een sinus en een cosinus, en ${m`\sin z \cos z = \tfrac12 \sin 2z`}:${d`p(t) = v\,i = ${fn === 'cos' ? '-' : ''}\tfrac12\,V_m I_m \sin(${2 * omega}t)`}Het vermogen schommelt met de dubbele frequentie rond nul: de helft van de tijd neemt ${isC ? 'de condensator' : 'de spoel'} op, de andere helft geeft hij terug. Gemiddeld 0 W.${d`p_{\max} = \tfrac12\,V_m I_m = \tfrac12 \cdot ${n(isC ? Xm : Ym)} \cdot ${n(isC ? Ym : Xm)} = ${boxed(pR.value, pR.unit)}`}`,
      ],
    };
  } else {
    ask = {
      question: `Over ${isC ? 'de condensator' : 'de spoel'} (${el} = ${tx(k)} ${kU}) geldt \\(${expr}\\). Hoeveel energie is er maximaal opgeslagen?`,
      unit: wR.unit,
      answer: wR.value,
      steps: [
        `De energie hangt alleen af van ${m`${x}`} en is maximaal bij de piek ${m`${x === 'v' ? 'V' : 'I'}_m`}:${d`w_{\max} = \tfrac12\,${el}\,${x === 'v' ? 'V' : 'I'}_m^2 = \tfrac12 \cdot ${sciOrPlain(kSI)} \cdot ${pn(Xm)}^2 = ${boxed(wR.value, wR.unit)}`}`,
      ],
    };
  }

  // Plot two periods in ms.
  const T = (2 * Math.PI) / omega;
  const endMs = clean(2 * T * 1000);
  const ts = Array.from({ length: 161 }, (_, j) => (endMs * j) / 160);
  const xf = (tms: number) => Xm * (fn === 'sin' ? Math.sin(omega * tms * 1e-3) : Math.cos(omega * tms * 1e-3));
  const yf = (tms: number) => Ym * (fn === 'sin' ? Math.cos(omega * tms * 1e-3) : -Math.sin(omega * tms * 1e-3));
  const sampled = (label: string, f: (t: number) => number, peak: number): WavePanel => ({
    label,
    points: ts.map((t): [number, number] => [clean(t), clean(f(t))]),
    yTicks: distinct([-peak, 0, peak]),
  });
  const tTicks = niceTicks(endMs);
  const yMult = 1 / prefixFactor(ymR.unit, yU);
  const pMult = 1 / prefixFactor(pR.unit, 'W');
  const wMult = 1 / prefixFactor(wR.unit, 'J');
  const given = sampled(`${x}(t) (${xU})`, xf, Xm);

  return {
    title: `${isC ? 'Condensator' : 'Spoel'} · sinusvormig`,
    circuit: {
      kind: 'wave',
      tLabel: 't (ms)',
      tRange: [0, endMs],
      tTicks,
      panels: [given],
      figure: elementFigure(el, `${el} = ${tx(k)} ${kU}`),
    },
    steps: shared,
    asks: [ask],
    solution: {
      caption: `${x}, ${y}, p en w op schaal`,
      circuit: {
        kind: 'wave',
        tLabel: 't (ms)',
        tRange: [0, endMs],
        tTicks,
        panels: [
          given,
          sampled(`${y}(t) (${ymR.unit})`, (t) => yf(t) * yMult, ymR.value),
          { ...sampled(`p(t) (${pR.unit})`, (t) => xf(t) * yf(t) * pMult, pR.value) },
          { ...sampled(`w(t) (${wR.unit})`, (t) => 0.5 * kSI * xf(t) ** 2 * wMult, wR.value), yTicks: [0, wR.value] },
        ],
      },
    },
  };
}

/** Element values in SI as plain decimals when short (0,005), else as a power of ten. */
function sciOrPlain(x: number): string {
  return x >= 1e-3 ? n(x) : `${n(x * 1e6)} \\cdot 10^{-6}`;
}

// ── Categories ──────────────────────────────────────────────────────

function lKind(): Kind {
  return Math.random() < 0.5 ? IND_S : IND_MS;
}

export function generateCapDvdt(streak = 0): Problem {
  const level = difficultyLevel(streak);
  const s = Math.random() < 0.25 ? fromSine('C') : fromStateGraph(CAP, level);
  return toProblem('c-dvdt', 'cap', s);
}

export function generateCapIntegral(streak = 0): Problem {
  const level = difficultyLevel(streak);
  return toProblem('c-integral', 'cap', fromRateGraph(CAP, level));
}

export function generateIndDidt(streak = 0): Problem {
  const level = difficultyLevel(streak);
  const s = Math.random() < 0.25 ? fromSine('L') : fromStateGraph(lKind(), level);
  return toProblem('l-didt', 'ind', s);
}

export function generateIndIntegral(streak = 0): Problem {
  const level = difficultyLevel(streak);
  return toProblem('l-integral', 'ind', fromRateGraph(lKind(), level));
}

