import type { Problem, WaveSpec } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { div, mag, pol } from '../../utils/complex';
import { boxed, elementFigure, n, normDeg, toProblem, tx, type Ask, type Scenario } from './common';
import { diagramSolution, iv, polarTex, vv } from './phasorKit';
import { ANGLES, OMEGAS, boxFigure, how, isShort, phasorAsks, reactive, readable, wave } from './acCommon';
import { cosine } from './sinusoid';

/** Complex impedances of single elements (Hambley 5.3, P5.31–P5.38). */

/** P5.33/P5.34: impedance and current of a coil or capacitor. */
function single(level: number): Scenario {
  const r = reactive(pick(['L', 'C'] as const));
  const isL = r.kind === 'L';
  const phi = level === 0 ? 0 : pick([0, ...ANGLES.filter((a) => Math.abs(a) < 90)]);
  const V = pol(pick([5, 10, 20, 50, 100, 200]), phi);
  const I = div(V, r.z);
  const sub = r.kind;
  const { z: Ir, unit } = readable(I, 'A');
  const element = isL ? 'spoel' : 'condensator';
  const intro = `Over een ${element} van ${r.label} staat \\(v_${sub}(t) = ${wave(mag(V), 'cos', `${r.omega}t`, phi)}\\,\\mathrm{V}\\).`;
  const xAsk: Ask = {
    question: `${intro} De impedantie is Z<sub>${sub}</sub> = ${isL ? '' : '−'}jX. Hoe groot is X?`,
    unit: 'Ω',
    answer: r.X,
    steps: [`Voor ${m`t`} staat ${m`\omega = ${r.omega}\,\mathrm{rad/s}`}.${how(r)}Dus ${m`X = ${boxed(r.X, 'Ω')}`}.`],
  };
  const factor = pick([0.5, 2, 4, 5]);
  const omega2 = isL ? r.omega * factor : r.omega / factor;
  const other: Ask = {
    question: `Een ${element} van ${r.label} heeft bij een bepaalde frequentie een impedantie met grootte ${tx(r.X * factor)} Ω. Hoe groot is ω?`,
    unit: 'rad/s',
    answer: omega2,
    steps: [
      isL
        ? `${d`\omega L = ${n(r.X * factor)} \;\Rightarrow\; \omega = \frac{${n(r.X * factor)}}{${n(r.X / r.omega)}} = ${boxed(omega2, 'rad/s')}`}Bij een spoel groeit de impedantie mee met de frequentie.`
        : `${d`\frac{1}{\omega C} = ${n(r.X * factor)} \;\Rightarrow\; \omega = \frac{1}{${n(r.value)} \cdot 10^{-6} \cdot ${n(r.X * factor)}} = ${boxed(omega2, 'rad/s')}`}Bij een condensator wordt de impedantie juist kleiner als de frequentie stijgt.`,
    ],
  };
  const current = phasorAsks(`${intro} De stroom heeft de fasor I.`, 'I', '\\mathbf{I}', I, 'A', [
    how(r),
    `${d`\mathbf{I} = \frac{\mathbf{V}}{Z_${sub}} = \frac{${polarTex(V)}}{${polarTex(r.z)}} = ${polarTex(Ir, unit)}`}${isL ? 'Bij een spoel ijlt de stroom 90° na.' : 'Bij een condensator ijlt de stroom 90° voor.'}`,
  ]);
  return {
    title: isL ? 'Impedantie van een spoel' : 'Impedantie van een condensator',
    circuit: { kind: 'grid', ...elementFigure(r.kind, `${sub} = ${r.label}`, `v_${sub}(t)`, 'i(t)') },
    steps: [],
    asks: [xAsk, other, ...current],
    solution: diagramSolution(vv('V', V), iv('I', I)),
  };
}

const KINDS = ['Een weerstand', 'Een spoel', 'Een condensator'];
/** Phase of the current relative to the voltage. */
const PHASE = { R: 0, L: -90, C: 90 } as const;
const WHY = {
  R: 'Stroom en spanning zijn in fase: een <b>weerstand</b>.',
  L: 'De stroom ijlt 90° na op de spanning: een <b>spoel</b>.',
  C: 'De stroom ijlt 90° voor op de spanning: een <b>condensator</b>.',
};

/** P5.35, P5.37 and P5.38: first which element it is, then its value. */
function identify(level: number): Scenario {
  const kind = pick(['R', 'L', 'L', 'C', 'C'] as const);
  const form = pick(level === 0 ? (['phasor', 'graph'] as const) : (['phasor', 'graph', 'time', 'time'] as const));
  let omega: number;
  let X: number;
  let T = 0;
  if (form === 'graph') {
    T = pick([4, 8, 10, 20]);
    omega = (2000 * Math.PI) / T;
    X = pick([2, 5, 10, 20, 50, 100]);
  } else if (kind === 'R') {
    omega = pick(OMEGAS);
    X = pick([2, 5, 10, 20, 25, 50, 100, 250]);
  } else {
    const r = reactive(kind, 5, 500);
    omega = r.omega;
    X = r.X;
  }
  // In the graphs the voltage has the round peak, so both are easy to read.
  const Im = pick([0.5, 1, 2, 4, 5].filter((i) => isShort(i * X, 3) && i * X <= 1000));
  const Vm = Im * X;
  const a = form === 'graph' ? pick([0, -90, 180, 90]) : pick(ANGLES);
  const b = normDeg(a + PHASE[kind]);
  const V = pol(Vm, a);
  const I = pol(Im, b);

  const value = kind === 'R' ? X : kind === 'L' ? (X / omega) * 1e3 : 1e6 / (omega * X);
  const unit = kind === 'R' ? 'Ω' : kind === 'L' ? 'mH' : 'µF';
  const w = form === 'graph' ? `${n(omega)}` : String(omega);

  let intro: string;
  let find: string;
  if (form === 'phasor') {
    intro = `Van een element zijn de fasoren bekend: \\(\\mathbf{V} = ${polarTex(V, 'V')}\\) en \\(\\mathbf{I} = ${polarTex(I, 'A')}\\), bij ω = ${omega} rad/s.`;
    find = `${d`Z = \frac{\mathbf{V}}{\mathbf{I}} = \frac{${polarTex(V)}}{${polarTex(I)}} = ${polarTex(div(V, I), 'Ω')}`}`;
  } else if (form === 'time') {
    const asSin = (angle: number) => (Math.random() < 0.5 ? { fn: 'sin' as const, phi: normDeg(angle + 90) } : { fn: 'cos' as const, phi: angle });
    const fv = asSin(a);
    const fi = asSin(b);
    intro = `Van een element is bekend: \\(v(t) = ${wave(Vm, fv.fn, `${omega}t`, fv.phi)}\\,\\mathrm{V}\\) en \\(i(t) = ${wave(Im, fi.fn, `${omega}t`, fi.phi)}\\,\\mathrm{A}\\).`;
    find = `Schrijf beide als cosinus (${m`\sin z = \cos(z - 90^\circ)`}) en dan als fasor:${d`\mathbf{V} = ${polarTex(V)} \qquad \mathbf{I} = ${polarTex(I)}`}${d`Z = \frac{\mathbf{V}}{\mathbf{I}} = ${polarTex(div(V, I), 'Ω')}`}`;
  } else {
    intro = `De grafiek toont de spanning en de stroom van een element.`;
    find = `Lees af: ${m`V_m = ${n(Vm)}\,\mathrm{V}`}, ${m`I_m = ${n(Im)}\,\mathrm{A}`} en ${m`T = ${T}\,\mathrm{ms}`}. Vergelijk dan de pieken: ${
      kind === 'R' ? 'v en i pieken tegelijk.' : kind === 'L' ? 'i piekt een kwart periode <b>later</b> dan v.' : 'i piekt een kwart periode <b>eerder</b> dan v.'
    }`;
  }
  const omegaStep = form === 'graph' ? [`${d`\omega = \frac{2\pi}{T} = \frac{2\pi}{${T} \cdot 10^{-3}} = ${w}\,\mathrm{rad/s}`}`] : [];
  const ratio = `\\frac{V_m}{I_m} = \\frac{${n(Vm)}}{${n(Im)}} = ${n(X)}\\,\\Omega`;
  const calc =
    kind === 'R'
      ? [`${d`R = ${ratio}`}Dus ${m`R = ${boxed(X, 'Ω')}`}.`]
      : kind === 'L'
        ? [...omegaStep, `${d`\omega L = ${ratio}`}${d`L = \frac{${n(X)}}{${w}} = ${boxed(value, 'mH')}`}`]
        : [...omegaStep, `${d`\frac{1}{\omega C} = ${ratio}`}${d`C = \frac{1}{${w} \cdot ${n(X)}} = ${boxed(value, 'µF')}`}`];

  const plot: WaveSpec | null =
    form === 'graph'
      ? {
          tLabel: 't (ms)',
          tRange: [0, 1.5 * T],
          tTicks: Array.from({ length: 7 }, (_, j) => (j * T) / 4),
          panels: [
            { label: 'v(t) (V)', points: cosine(Vm, omega, a, 1.5 * T), yTicks: [-Vm, 0, Vm] },
            { label: 'i(t) (A)', points: cosine(Im, omega, b, 1.5 * T), yTicks: [-Im, 0, Im] },
          ],
        }
      : null;
  return {
    title: 'Welk element is dit?',
    circuit: plot ? { kind: 'wave', ...plot } : { kind: 'grid', ...boxFigure('?', undefined, 'v(t)', 'i(t)') },
    steps: [find, WHY[kind]],
    asks: [
      {
        question: `${intro} Wat voor element is het?`,
        unit: '',
        answer: ['R', 'L', 'C'].indexOf(kind),
        choices: KINDS,
        steps: [],
        next: { question: `${intro} Het is ${KINDS[['R', 'L', 'C'].indexOf(kind)].toLowerCase()}. Hoe groot is de waarde?`, unit, answer: value, steps: calc },
      },
    ],
    solution: diagramSolution(vv('V', V), iv('I', I)),
  };
}

export function generateImpedance(streak = 0): Problem {
  return toProblem('z-element', 'ac', single(difficultyLevel(streak, 'z-element')));
}

export function generateIdentify(streak = 0): Problem {
  return toProblem('z-identify', 'ac', identify(difficultyLevel(streak, 'z-identify')));
}
