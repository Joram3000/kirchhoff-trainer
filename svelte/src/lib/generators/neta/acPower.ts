import type { GridElement, GridSpec, Problem } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { add, cx, deg, div, mag, pol, sub } from '../../utils/complex';
import { boxed, clean, cosd, n, normDeg, nu, pn, scaled, toProblem, tx, type Ask, type Scenario } from './common';
import { diagramSolution, iv, leftLabel, polarTex, powerTriangle, rectTex, vv } from './phasorKit';
import { ANGLES, boxFigure, how, phasorAsks, reactive } from './acCommon';

/** Power in the harmonic steady state (Hambley 5.5, P5.62–P5.82), without complex power, as the sheet says. */

const sind = (a: number) => clean(Math.sin((a * Math.PI) / 180));
/** A power in its own readable unit. */
const pw = (x: number, base: 'W' | 'VAR' | 'VA') => scaled(x, base);
const shown = (x: number, base: 'W' | 'VAR' | 'VA') => nu(pw(x, base).value, pw(x, base).unit);
const answer = (x: number, base: 'W' | 'VAR' | 'VA') => boxed(pw(x, base).value, pw(x, base).unit);

/** The closing questions every load has in common, once P and Q are known. `pq` derives P and Q themselves. */
function triangleAsks(intro: string, P: number, Q: number, pSteps: string[], qSteps: string[], who = 'van de belasting'): Ask[] {
  const S = Math.hypot(P, Q);
  const pf = (P / S) * 100;
  const both = [...pSteps.slice(0, -1), ...pSteps.slice(-1), ...qSteps.filter((s) => !pSteps.includes(s))];
  const sStep = `${d`V_{rms}I_{rms} = \sqrt{P^2 + Q^2} = ${shown(S, 'VA')}`}`;
  return [
    { question: `${intro} Bepaal het vermogen P ${who}.`, unit: pw(P, 'W').unit, answer: pw(P, 'W').value, steps: [...pSteps, `Dus ${m`P = ${answer(P, 'W')}`}.`] },
    { question: `${intro} Bepaal het reactieve vermogen Q ${who} (met het juiste teken).`, unit: pw(Q, 'VAR').unit, answer: pw(Q, 'VAR').value, steps: [...qSteps, `Dus ${m`Q = ${answer(Q, 'VAR')}`}: ${Q > 0 ? 'positief, want inductief' : 'negatief, want capacitief'}.`] },
    { question: `${intro} Bepaal het schijnbare vermogen ${who}.`, unit: pw(S, 'VA').unit, answer: pw(S, 'VA').value, steps: [...both, `Met de vermogensdriehoek:${d`\begin{aligned} V_{rms}I_{rms} &= \sqrt{P^2 + Q^2} \\ &= ${answer(S, 'VA')} \end{aligned}`}`] },
    {
      question: `${intro} Bepaal de arbeidsfactor ${who}, in procenten.`,
      unit: '%',
      answer: pf,
      steps: [...both, sStep, `${d`\cos\theta = \frac{P}{V_{rms}I_{rms}} = \frac{${shown(P, 'W')}}{${shown(S, 'VA')}} = ${boxed(pf, '%')}`}`],
    },
    {
      question: `${intro} Is de arbeidsfactor voorijlend of naijlend?`,
      unit: '',
      answer: Q < 0 ? 0 : 1,
      choices: ['Voorijlend (leading)', 'Naijlend (lagging)'],
      steps: [...qSteps, `${m`Q ${Q < 0 ? '<' : '>'} 0`}: ${Q < 0 ? 'capacitief, dus de stroom loopt voor op de spanning: <b>voorijlend</b>' : 'inductief, dus de stroom loopt achter op de spanning: <b>naijlend</b>'}.`],
    },
  ];
}

// ── One load ────────────────────────────────────────────────────────

/** P5.69: impedance and current given. */
function fromImpedance(): Scenario {
  const [a, b] = pick([[3, 4], [4, 3], [100, 50], [30, 40], [40, 30], [20, 15], [60, 80], [50, 50], [12, 5], [8, 6], [10, 20], [80, 60]] as const);
  const Z = cx(a, b * pick([1, -1]));
  const Irms = pick([1, 2, 4, 5, 10, 15, 20]);
  const phi = pick(ANGLES);
  const P = Irms ** 2 * Z.re;
  const Q = Irms ** 2 * Z.im;
  const intro = `Een belasting heeft impedantie \\(Z = ${rectTex(Z)}\\,\\Omega\\) en voert een stroom \\(\\mathbf{I} = ${Irms}\\sqrt2\\angle{${phi}^\\circ}\\,\\mathrm{A}\\).`;
  const rms = `De effectieve waarde is ${m`I_{rms} = ${Irms}\sqrt2/\sqrt2 = ${Irms}\,\mathrm{A}`}. De hoek van de stroom alleen doet er voor het vermogen niet toe.`;
  return {
    title: 'Vermogen van een belasting',
    circuit: { kind: 'grid', ...boxFigure('Z', `${tx(Z.re)} ${Z.im < 0 ? '−' : '+'} j${tx(Math.abs(Z.im))} Ω`, 'V', 'I') },
    steps: [],
    asks: triangleAsks(
      intro, P, Q,
      [rms, `Alleen het reële deel van Z neemt gemiddeld vermogen op:${d`P = I_{rms}^2 R = ${Irms}^2 \cdot ${n(Z.re)} = ${shown(P, 'W')}`}`],
      [rms, `Het imaginaire deel geeft het reactieve vermogen:${d`Q = I_{rms}^2 X = ${Irms}^2 \cdot ${pn(Z.im)} = ${shown(Q, 'VAR')}`}`],
    ),
    solution: powerTriangle(P, Q),
  };
}

/** P5.71: voltage and current phasor given. */
function fromPhasors(): Scenario {
  const Vrms = pick([10, 20, 50, 100, 120, 200, 230, 500, 1000]);
  const Irms = pick([0.5, 1, 2, 4, 5, 10, 15, 20]);
  const a = pick(ANGLES.filter((x) => Math.abs(x) <= 90));
  const theta = pick([15, 20, 25, 30, 40, 45, 50, 60, 70, 75]) * pick([1, -1]);
  const b = normDeg(a - theta);
  const S = Vrms * Irms;
  const P = S * cosd(theta);
  const Q = S * sind(theta);
  const intro = `Over een belasting staat \\(\\mathbf{V} = ${Vrms}\\sqrt2\\angle{${a}^\\circ}\\,\\mathrm{V}\\); de stroom erdoor is \\(\\mathbf{I} = ${n(Irms)}\\sqrt2\\angle{${b}^\\circ}\\,\\mathrm{A}\\).`;
  const find = `De vermogenshoek en de effectieve waarden:${d`\begin{aligned} \theta &= \theta_v - \theta_i = ${a}^\circ - ${b < 0 ? `(${b}^\\circ)` : `${b}^\\circ`} = ${theta}^\circ \\ V_{rms} &= ${Vrms}\,\mathrm{V} \qquad I_{rms} = ${n(Irms)}\,\mathrm{A} \end{aligned}`}`;
  return {
    title: 'Vermogen uit spanning en stroom',
    circuit: { kind: 'grid', ...boxFigure('Z', undefined, 'V', 'I') },
    steps: [],
    asks: triangleAsks(
      intro, P, Q,
      [find, `${d`\begin{aligned} P &= V_{rms} I_{rms}\cos\theta \\ &= ${Vrms} \cdot ${n(Irms)} \cdot \cos(${theta}^\circ) = ${shown(P, 'W')} \end{aligned}`}`],
      [find, `${d`\begin{aligned} Q &= V_{rms} I_{rms}\sin\theta \\ &= ${Vrms} \cdot ${n(Irms)} \cdot \sin(${theta}^\circ) = ${shown(Q, 'VAR')} \end{aligned}`}`],
    ),
    solution: powerTriangle(P, Q),
  };
}

/** P5.78: element values of a series load from its power. */
function elementsFromPower(): Scenario {
  const [p, q, s] = pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]] as const);
  const k = pick([100, 200, 250, 500]);
  const [P, Q, S] = [p * k, q * k, s * k];
  const Vrms = pick([110, 120, 200, 220, 230, 240]);
  const f = pick([50, 60]);
  const isL = Math.random() < 0.65;
  const I = S / Vrms;
  const R = P / I ** 2;
  const X = Q / I ** 2;
  const w = 2 * Math.PI * f;
  const value = isL ? (X / w) * 1e3 : 1e6 / (w * X);
  const intro = `Een bron van ${Vrms} V (effectief), ${f} Hz voedt een weerstand in serie met een ${isL ? 'spoel' : 'condensator'}. Het vermogen is ${P} W en het schijnbare vermogen ${S} VA.`;
  const iStep = `${d`I_{rms} = \frac{${S}}{${Vrms}} = ${nu(I, 'A')}`}`;
  const xStep = `${d`\begin{aligned} |Q| &= \sqrt{${S}^2 - ${P}^2} = ${Q}\,\mathrm{VAR} \\ |X| &= \frac{|Q|}{I_{rms}^2} = ${nu(X, 'Ω')} \end{aligned}`}`;
  return {
    title: 'R en L of C uit het vermogen',
    circuit: {
      kind: 'grid',
      wires: [[[0, 2], [2.6, 2]]],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
        { kind: 'R', from: [0, 0], to: [2.6, 0], label: 'R' },
        { kind: isL ? 'L' : 'C', from: [2.6, 0], to: [2.6, 2], label: isL ? 'L' : 'C' } as GridElement,
      ],
      texts: leftLabel(0, 1, `${Vrms} V rms`, `${f} Hz`),
    },
    steps: [iStep],
    asks: [
      { question: `${intro} Hoe groot is de effectieve waarde van de stroom?`, unit: 'A', answer: I, steps: [`Dus ${m`I_{rms} = ${boxed(I, 'A')}`}.`] },
      { question: `${intro} Hoe groot is R?`, unit: 'Ω', answer: R, steps: [`${d`R = \frac{P}{I_{rms}^2} = \frac{${P}}{${n(I)}^2} = ${boxed(R, 'Ω')}`}`] },
      { question: `${intro} Hoe groot is het reactieve vermogen Q (met het juiste teken)?`, unit: 'VAR', answer: isL ? Q : -Q, steps: [xStep, `${isL ? 'Een spoel heeft een positieve' : 'Een condensator heeft een negatieve'} Q: ${m`Q = ${boxed(isL ? Q : -Q, 'VAR')}`}.`] },
      {
        question: `${intro} Hoe groot is ${isL ? 'L' : 'C'}?`,
        unit: isL ? 'mH' : 'µF',
        answer: value,
        steps: [xStep, isL ? `${d`L = \frac{X}{\omega} = \frac{${n(X)}}{2\pi \cdot ${f}} = ${boxed(value, 'mH')}`}` : `${d`C = \frac{1}{\omega |X|} = \frac{1}{2\pi \cdot ${f} \cdot ${n(X)}} = ${boxed(value, 'µF')}`}`],
      },
    ],
    solution: powerTriangle(P, isL ? Q : -Q),
  };
}

// ── Sources ─────────────────────────────────────────────────────────

/** P5.79/P5.80: a source feeding R parallel to L or C. */
function sourceParallel(): Scenario {
  const r = reactive(pick(['L', 'C'] as const), 20, 500);
  const R = pick([20, 25, 40, 50, 100, 200, 250].filter((x) => x >= r.X / 4 && x <= r.X * 4));
  const Vrms = pick([50, 100, 120, 200, 230, 500, 1000]);
  const IR = cx((Vrms * Math.SQRT2) / R);
  const IX = div(cx(Vrms * Math.SQRT2), r.z);
  const I = add(IR, IX);
  const P = Vrms ** 2 / R;
  const Q = Vrms ** 2 / r.z.im;
  const k = r.kind;
  return {
    title: 'Vermogen dat een bron levert',
    circuit: {
      kind: 'grid',
      wires: [[[0, 0], [3.2, 0]], [[0, 2], [3.2, 2]]],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
        { kind: 'R', from: [1.6, 0], to: [1.6, 2], label: `${R} Ω` },
        { kind: k, from: [3.2, 0], to: [3.2, 2], label: r.label } as GridElement,
      ],
      dots: [[1.6, 0], [1.6, 2]],
      arrows: [{ at: [0.8, 0], dir: 'right', label: 'I', side: 'above' }],
      texts: leftLabel(0, 1, `${Vrms}√2∠0° V`, `ω = ${r.omega}`),
    },
    steps: [],
    asks: [
      ...triangleAsks(
        '', P, Q,
        [`De bronspanning (effectief ${Vrms} V) staat over beide takken. Alleen de weerstand neemt gemiddeld vermogen op:${d`P = \frac{V_{rms}^2}{R} = \frac{${Vrms}^2}{${R}} = ${shown(P, 'W')}`}`],
        [how(r), `Reactief vermogen zit alleen in de ${k === 'L' ? 'spoel' : 'condensator'}${k === 'C' ? `, met ${m`X = -${n(r.X)}\,\Omega`}` : ''}:${d`Q = \frac{V_{rms}^2}{X} = \frac{${Vrms}^2}{${n(r.z.im)}} = ${shown(Q, 'VAR')}`}`],
        'dat de bron levert',
      ).map((a) => ({ ...a, question: a.question.trim().replace('de arbeidsfactor dat de bron levert', 'de arbeidsfactor die de bron ziet') })),
      ...phasorAsks('Bepaal de fasor van de bronstroom I (piekwaarde).', 'I', '\\mathbf{I}', I, 'A', [
        how(r),
        `${d`\begin{aligned} \mathbf{I} &= \frac{${Vrms}\sqrt2}{${R}} + \frac{${Vrms}\sqrt2}{${k === 'L' ? '' : '-'}j${n(r.X)}} \\[4pt] &= ${rectTex(I)} = ${polarTex(I, 'A')} \end{aligned}`}`,
      ]),
    ],
    solution: powerTriangle(P, Q),
  };
}

/** P5.76: two sources with an impedance in between; who delivers and who absorbs. */
function twoSources(): Scenario {
  for (;;) {
    const Va = pick([100, 120, 200, 230, 240]);
    const Vb = pick([100, 110, 120, 200, 220, 230]);
    const a = pick([0, 10, 20, 30, 40, 50, 60]);
    const b = pick([0, 10, 20, 30, 45, -20, -30]);
    if (a === b || Math.abs(Va - Vb) > 40) continue;
    const Z = cx(pick([1, 2, 3, 4, 5]), pick([1, 2, 3, 4, 5, 8, 10]));
    const A = pol(Va, a);
    const B = pol(Vb, b);
    const D = sub(A, B);
    const I = div(D, Z);
    const Pa = Va * mag(I) * Math.cos(((a - deg(I)) * Math.PI) / 180);
    const Pb = Vb * mag(I) * Math.cos(((b - deg(I)) * Math.PI) / 180);
    if (Math.min(Math.abs(Pa), Math.abs(Pb)) < 0.1 * Va * mag(I)) continue;
    const circuit: GridSpec = {
      wires: [[[0, 0], [0.3, 0]], [[0, 2], [3.6, 2]]],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
        { kind: 'R', from: [0.3, 0], to: [1.95, 0], label: `${tx(Z.re)} Ω` },
        { kind: 'L', from: [1.95, 0], to: [3.6, 0], label: `+j${tx(Z.im)} Ω` },
        { kind: 'V', from: [3.6, 2], to: [3.6, 0], plus: 'to' },
      ],
      arrows: [{ at: [0.35, 0], dir: 'right', label: 'I', side: 'above' }],
      texts: [
        ...leftLabel(0, 1, 'bron A', `${Va}√2∠${a}° V`),
        { at: [3.98, 0.87], text: 'bron B', anchor: 'start' },
        { at: [3.98, 1.13], text: `${Vb}√2∠${tx(b)}° V`, anchor: 'start' },
      ],
    };
    const angleTex = (x: number) => (x < 0 ? `(${n(x)}^\\circ)` : `${n(x)}^\\circ`);
    const power = (name: 'A' | 'B', V: number, ang: number, P: number) =>
      `${d`\begin{aligned} P_${name} &= V_{rms} I_{rms}\cos(\theta_v - \theta_i) \\ &= ${V} \cdot ${n(mag(I))} \cdot \cos(${ang}^\circ - ${angleTex(deg(I))}) = ${shown(P, 'W')} \end{aligned}`}`;
    const ask = (name: 'A' | 'B', V: number, ang: number, P: number): Ask => {
      // I leaves A at its + terminal and enters B at its +, so a positive product means "delivers" for A and "absorbs" for B.
      const delivers = name === 'A' ? P > 0 : P < 0;
      const ref = `De stroom I gaat de + klem van bron ${name} ${name === 'A' ? '<b>uit</b>: een positieve uitkomst is geleverd vermogen' : '<b>in</b>: een positieve uitkomst is opgenomen vermogen'}.`;
      return {
        question: `Levert bron ${name} vermogen, of neemt hij vermogen op?`,
        unit: '',
        answer: delivers ? 0 : 1,
        choices: ['Hij levert vermogen', 'Hij neemt vermogen op'],
        steps: [power(name, V, ang, P), `${ref} Bron ${name} <b>${delivers ? 'levert' : 'neemt op'}</b>.`],
        next: {
          question: `Hoeveel vermogen ${delivers ? 'levert' : 'neemt'} bron ${name}${delivers ? '' : ' op'}? (Positief getal.)`,
          unit: pw(Math.abs(P), 'W').unit,
          answer: pw(Math.abs(P), 'W').value,
          steps: [power(name, V, ang, P), `${ref} Dus ${m`${answer(Math.abs(P), 'W')}`}.`],
        },
      };
    };
    return {
      title: 'Twee bronnen: wie levert?',
      circuit: { kind: 'grid', ...circuit },
      steps: [
        `Reken met effectieve waarden, dan valt ${m`\sqrt2`} weg:${d`\begin{aligned} \mathbf{V}_A - \mathbf{V}_B &= ${polarTex(A)} - ${polarTex(B)} \\ &= ${rectTex(D)} = ${polarTex(D, 'V')} \end{aligned}`}`,
        `${d`\begin{aligned} \mathbf{I}_{rms} &= \frac{\mathbf{V}_A - \mathbf{V}_B}{Z} = \frac{${polarTex(D)}}{${polarTex(Z)}} \\ &= ${polarTex(I, 'A')} \end{aligned}`}`,
      ],
      asks: [
        ask('A', Va, a, Pa),
        ask('B', Vb, b, Pb),
        { question: `Hoe groot is de effectieve waarde van de stroom I?`, unit: 'A', answer: mag(I), steps: [`Dus ${m`I_{rms} = ${boxed(mag(I), 'A')}`}.`] },
      ],
      solution: diagramSolution(vv('V_A', A), vv('V_B', B), iv('I', I)),
    };
  }
}

/** P5.81/P5.82: two loads in parallel, each with its own power factor. */
function twoLoads(): Scenario {
  for (;;) {
    const load = () => {
      const P = pick([2, 4, 5, 8, 10, 12, 15, 20]);
      const pf = pick([60, 70, 75, 80, 85, 90, 95]);
      const lag = Math.random() < 0.6;
      const tan = Math.tan(Math.acos(pf / 100));
      return { P, pf, lag, tan, Q: (lag ? 1 : -1) * P * tan };
    };
    const A = load();
    const B = load();
    const P = A.P + B.P;
    const Q = A.Q + B.Q;
    if (Math.abs(Q) < 0.1 * P) continue;
    const word = (l: boolean) => (l ? 'naijlend' : 'voorijlend');
    const intro = `Belasting A neemt ${A.P} kW op met een arbeidsfactor van ${A.pf} % ${word(A.lag)}; belasting B neemt ${B.P} kW op met ${B.pf} % ${word(B.lag)}.`;
    const line = (name: string, l: typeof A) => `Q_${name} &= ${l.lag ? '' : '-'}${l.P} \\tan(\\arccos ${n(l.pf / 100)}) = ${nu(l.Q, 'kVAR')}`;
    const qStep = `Het teken van Q volgt uit naijlend (+) of voorijlend (−):${d`\begin{aligned} ${line('A', A)} \\ ${line('B', B)} \\ Q &= ${n(A.Q)} ${B.Q < 0 ? '-' : '+'} ${n(Math.abs(B.Q))} = ${nu(Q, 'kVAR')} \end{aligned}`}`;
    const asks = triangleAsks(intro, P * 1000, Q * 1000, [`Vermogens tel je op:${d`P = ${A.P} + ${B.P} = ${P}\,\mathrm{kW}`}`], [qStep], 'dat de bron levert').map((a) => ({
      ...a,
      question: a.question.replace('de arbeidsfactor dat de bron levert', 'de arbeidsfactor die de bron ziet').replace('Is de arbeidsfactor', 'Is de arbeidsfactor die de bron ziet'),
    }));
    if (Q > 0) {
      asks.push({
        question: `${intro} Je zet een condensator parallel aan de belastingen zodat de arbeidsfactor 100 % wordt. Hoeveel reactief vermogen moet die opheffen? (Positief getal.)`,
        unit: 'kVAR',
        answer: Q,
        steps: [qStep, `Arbeidsfactorcorrectie: de condensator heeft ${m`Q_C < 0`} en moet precies ${m`Q`} opheffen, dus ${m`|Q_C| = ${boxed(Q, 'kVAR')}`}. P verandert niet, maar de bron hoeft minder stroom te leveren.`],
      });
    }
    return {
      title: 'Twee belastingen op één bron',
      circuit: {
        kind: 'grid',
        wires: [[[0, 0], [3.3, 0]], [[0, 2], [3.3, 2]]],
        elements: [
          { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: 'V_s', side: 'left' },
          { kind: 'box', name: 'A', from: [1.7, 0], to: [1.7, 2], current: { label: 'I_A', toward: 'to', side: 'right' } },
          { kind: 'box', name: 'B', from: [3.3, 0], to: [3.3, 2], current: { label: 'I_B', toward: 'to', side: 'right' } },
        ],
        dots: [[1.7, 0], [1.7, 2]],
      },
      steps: [],
      asks,
      solution: powerTriangle(P, Q),
    };
  }
}

export function generateAcPower(streak = 0): Problem {
  const level = difficultyLevel(streak, 'ac-power');
  return toProblem('ac-power', 'ac', pick([fromImpedance, fromPhasors, ...(level > 0 ? [elementsFromPower] : [])])());
}

export function generateAcSources(streak = 0): Problem {
  const level = difficultyLevel(streak, 'ac-sources');
  return toProblem('ac-sources', 'ac', pick([sourceParallel, ...(level > 0 ? [twoLoads] : []), ...(level > 1 ? [twoSources] : [])])());
}
