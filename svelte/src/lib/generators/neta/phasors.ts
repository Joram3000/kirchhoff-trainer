import type { CircuitSpec, GridSpec, PhasorSpec, Problem } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { add, cx, deg, mag, pol, times, type Cx } from '../../utils/complex';
import { boxed, clean, n, normDeg, toProblem, tx, type Ask, type Scenario } from './common';
import { diagram, diagramSolution, iv, polarTex, rectTex, vv } from './phasorKit';
import { ANGLES, angleAsk, angleOk, wave } from './acCommon';

/** Phasors (Hambley 5.2, P5.21–P5.28): between time functions and phasors, lead and lag, and adding sinusoids. */

/** Where cos, sin and their negatives lie: the memory aid for writing a sinusoid as a phasor. */
const REFERENCE: CircuitSpec = diagram([vv('cos', cx(1)), vv('−sin', cx(0, 1)), vv('−cos', cx(-1)), vv('sin', cx(0, -1))]);

type Form = { fn: 'cos' | 'sin'; sign: 1 | -1 };
const SHIFT = (f: Form) => (f.fn === 'sin' ? -90 : 0) + (f.sign < 0 ? 180 : 0);

/** How one sinusoid becomes a phasor, as a sentence with a formula. */
function formRule(f: Form): string {
  const s = SHIFT(f);
  if (s === 0) return `Het is al een cosinus, dus de hoek blijft zoals hij is.`;
  const name = `${f.sign < 0 ? '-' : ''}\\${f.fn} z`;
  return `Schrijf het als cosinus: ${m`${name} = \cos(z ${s < 0 ? '-' : '+'} ${Math.abs(s)}^\circ)`}.`;
}

// ── Time function ↔ phasor ──────────────────────────────────────────

function toPhasor(): Scenario {
  const isI = Math.random() < 0.35;
  const [q, Q, U] = isI ? ['i', 'I', 'A'] : ['v', 'V', 'V'];
  const A = isI ? pick([0.5, 2, 5, 10, 15]) : pick([5, 10, 20, 50, 100, 170, 325]);
  for (;;) {
    const f = pick<Form>([{ fn: 'sin', sign: 1 }, { fn: 'sin', sign: 1 }, { fn: 'cos', sign: -1 }, { fn: 'sin', sign: -1 }]);
    const phi = pick(ANGLES);
    const raw = phi + SHIFT(f);
    const theta = normDeg(raw);
    if (Math.abs(theta) === 180) continue;
    const z = pol(A, theta);
    const intro = `Gegeven \\(${q}(t) = ${wave(f.sign * A, f.fn, '\\omega t', phi)}\\,\\mathrm{${U}}\\).`;
    const steps = [
      `${formRule(f)}${d`\theta = ${phi}^\circ ${SHIFT(f) < 0 ? '-' : '+'} ${Math.abs(SHIFT(f))}^\circ = ${raw}^\circ`}`,
      ...(raw !== theta ? [`Breng de hoek terug tussen −180° en 180°: ${m`${raw}^\circ ${raw > 0 ? '-' : '+'} 360^\circ = ${theta}^\circ`}.`] : []),
    ];
    const polar = `De fasor is${d`\mathbf{${Q}} = ${polarTex(z, U)}`}`;
    const asks: Ask[] = [
      angleAsk(`${intro} Wat is de hoek van de fasor (tussen −180° en 180°)?`, theta, [...steps, `${polar}met hoek ${m`${boxed(theta, '°')}`}.`]),
    ];
    if (Math.abs(theta) % 90 !== 0) {
      asks.push(
        { question: `${intro} Schrijf de fasor als ${Q} = a + jb. Hoe groot is a?`, unit: U, answer: z.re, steps: [...steps, polar, `Het reële deel:${d`a = ${n(A)}\cos(${theta}^\circ) = ${boxed(z.re, U)}`}`] },
        { question: `${intro} Schrijf de fasor als ${Q} = a + jb. Hoe groot is b?`, unit: U, answer: z.im, steps: [...steps, polar, `Het imaginaire deel:${d`b = ${n(A)}\sin(${theta}^\circ) = ${boxed(z.im, U)}`}`] },
      );
    }
    return {
      title: 'Cosinus en sinus als fasor',
      circuit: REFERENCE,
      steps: [],
      asks,
      solution: diagramSolution((isI ? iv : vv)(Q, z)),
    };
  }
}

const RECT = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [10, 10], [5, 5], [20, 15], [15, 20], [10, 20], [30, 40], [50, 50], [2, 5]] as const;

function rectToPolar(): Scenario {
  const [a, b] = pick(RECT);
  const z = cx(a * pick([1, 1, -1]), b * pick([1, -1]));
  const theta = deg(z);
  const base = (Math.atan(z.im / z.re) * 180) / Math.PI;
  const intro = `Een spanning heeft de fasor \\(\\mathbf{V} = ${rectTex(z)}\\,\\mathrm{V}\\). Schrijf v(t) = V<sub>m</sub> cos(ωt + θ).`;
  return {
    title: 'Fasor in rechthoekige vorm',
    circuit: diagram([vv('V', z)]),
    steps: [],
    asks: [
      { question: `${intro} Hoe groot is V<sub>m</sub>?`, unit: 'V', answer: mag(z), steps: [`De lengte van de fasor volgt uit Pythagoras:${d`V_m = \sqrt{${a}^2 + ${b}^2} = ${boxed(mag(z), 'V')}`}`] },
      angleAsk(`${intro} Hoe groot is θ (tussen −180° en 180°)?`, theta, [
        z.re > 0
          ? `${d`\theta = \arctan\frac{${n(z.im)}}{${n(z.re)}} = ${boxed(theta, '°')}`}`
          : `${d`\arctan\frac{${n(z.im)}}{${n(z.re)}} = ${n(base)}^\circ`}Maar de fasor wijst naar links (reëel deel negatief). De rekenmachine geeft dan de tegenovergestelde richting; corrigeer met 180°:${d`\theta = ${n(base)}^\circ ${theta > base ? '+' : '-'} 180^\circ = ${boxed(theta, '°')}`}`,
      ]),
    ],
  };
}

// ── Lead and lag ────────────────────────────────────────────────────

/** An angle mark from the nearest half of the real axis, the way Figure P5.22 gives its angles. */
function axisArc(angle: number, r: number): NonNullable<PhasorSpec['arcs']> {
  if (angle === 0 || Math.abs(angle) === 90) return [];
  if (Math.abs(angle) < 90) return [{ from: 0, to: angle, r, label: `${Math.abs(angle)}°` }];
  return [{ from: 180, to: angle > 0 ? angle : 360 + angle, r, label: `${180 - Math.abs(angle)}°` }];
}

/** P5.21/P5.22: which one leads, and then by how much. */
function leadLag(level: number): Scenario {
  for (;;) {
    const a = pick(ANGLES);
    const b = pick(ANGLES);
    const diff = normDeg(b - a);
    if (Math.abs(diff) < 15 || Math.abs(diff) > 170) continue;
    const V = pol(pick([10, 20, 50]), a);
    const I = pol(pick([2, 5, 8]), b);
    const read = level > 0 && Math.random() < 0.5;
    const f: Form = { fn: Math.random() < 0.6 ? 'sin' : 'cos', sign: 1 };
    const phi = normDeg(b - SHIFT(f));
    const intro = read
      ? `Gegeven \\(v(t) = ${wave(mag(V), 'cos', '\\omega t', a)}\\) en \\(i(t) = ${wave(mag(I), f.fn, '\\omega t', phi)}\\).`
      : `Bekijk de fasoren in het diagram.`;
    const find = read
      ? [`De fasoren: ${m`\mathbf{V} = ${polarTex(V)}`}. Voor de stroom: ${f.fn === 'sin' ? formRule(f) : 'ook al een cosinus.'}${d`\mathbf{I} = ${polarTex(I)}`}`]
      : [`Meet elke hoek vanaf de <b>positieve</b> reële as, linksom positief:${d`\mathbf{V} = ${polarTex(V)} \qquad \mathbf{I} = ${polarTex(I)}`}`];
    const raw = b - a;
    const wrap = raw !== diff ? ` Dat is meer dan een halve draai, dus neem de kortste weg: ${m`${raw}^\circ ${raw > 0 ? '-' : '+'} 360^\circ = ${diff}^\circ`}.` : '';
    const calc = `Trek de hoeken van elkaar af:${d`\theta_i - \theta_v = ${n(b)}^\circ - ${a < 0 ? `(${a})` : a}^\circ = ${n(raw)}^\circ`}${wrap}`;
    return {
      title: read ? 'Voor- en naijlen' : 'Fasordiagram lezen',
      circuit: read ? REFERENCE : diagram([vv('V', V), iv('I', I)], [...axisArc(a, 46), ...axisArc(b, 30)]),
      steps: [],
      asks: [
        {
          question: `${intro} Ijlt de stroom voor of na op de spanning?`.replace('Ijlt', 'IJlt'),
          unit: '',
          answer: diff > 0 ? 0 : 1,
          choices: ['De stroom ijlt voor', 'De stroom ijlt na'],
          steps: [...find, calc, `Fasoren draaien linksom. Het verschil is ${diff > 0 ? 'positief: de stroom loopt voorop en <b>ijlt voor</b>' : 'negatief: de stroom loopt achter en <b>ijlt na</b>'}.`],
          next: {
            question: `${intro} Hoeveel graden ijlt de stroom ${diff > 0 ? 'voor' : 'na'}?`,
            unit: '°',
            answer: Math.abs(diff),
            tolerance: 1.5,
            steps: [...find, calc, `Dus ${m`${boxed(Math.abs(diff), '°')}`}.`],
          },
        },
      ],
      solution: diagramSolution(vv('V', V), iv('I', I)),
    };
  }
}

/** P5.27: a current given by its rms value and its lead or lag. */
function fromLead(): Scenario {
  for (;;) {
    const a = pick(ANGLES);
    const shift = pick([10, 20, 25, 30, 40, 45, 60, 75, 90]);
    const leads = Math.random() < 0.5;
    const raw = a + (leads ? shift : -shift);
    const theta = normDeg(raw);
    if (Math.abs(theta) > 175) continue;
    const Vm = pick([10, 20, 50, 100]);
    const rms = pick([1, 2, 4, 5, 10, 15]);
    const Im = rms * Math.SQRT2;
    const intro = `Gegeven \\(v(t) = ${wave(Vm, 'cos', '\\omega t', a)}\\). Een stroom met dezelfde frequentie heeft een effectieve waarde van ${tx(rms)} A en ijlt ${shift}° ${leads ? 'voor' : 'na'} op v(t). Schrijf i(t) = I<sub>m</sub> cos(ωt + θ).`;
    return {
      title: 'Stroom uit voor- of naijlen',
      circuit: diagram([vv('V', pol(Vm, a))], axisArc(a, 40)),
      steps: [],
      asks: [
        { question: `${intro} Hoe groot is I<sub>m</sub>?`, unit: 'A', answer: Im, steps: [`${d`I_m = \sqrt2 \cdot I_{rms} = \sqrt2 \cdot ${n(rms)} = ${boxed(Im, 'A')}`}`] },
        angleAsk(`${intro} Hoe groot is θ (tussen −180° en 180°)?`, theta, [
          `${leads ? 'Voorijlen is een grotere hoek, dus optellen' : 'Naijlen is een kleinere hoek, dus aftrekken'}:${d`\theta = ${a}^\circ ${leads ? '+' : '-'} ${shift}^\circ = ${raw === theta ? boxed(theta, '°') : `${raw}^\\circ`}`}${raw === theta ? '' : `Terug tussen −180° en 180°: ${m`\theta = ${boxed(theta, '°')}`}.`}`,
        ]),
      ],
      solution: diagramSolution(vv('V', pol(Vm, a)), iv('I', pol(Im, theta))),
    };
  }
}

// ── Adding ──────────────────────────────────────────────────────────

interface Term extends Form {
  A: number;
  phi: number;
  z: Cx;
}

function term(A: number, f: Form, phi: number): Term {
  return { ...f, A, phi, z: times(pol(A, phi + (f.fn === 'sin' ? -90 : 0)), f.sign) };
}

function makeTerms(level: number): Term[] {
  const COS: Form = { fn: 'cos', sign: 1 };
  const SIN: Form = { fn: 'sin', sign: 1 };
  if (level === 0) {
    const [a, b] = pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [10, 10], [50, 50], [30, 40], [20, 15], [10, 20]]);
    return [term(a, COS, 0), term(b, Math.random() < 0.8 ? SIN : { fn: 'sin', sign: -1 }, 0)];
  }
  const A = () => pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
  const phi = () => pick([-75, -60, -45, -30, 30, 45, 60, 75, 90, 120, 150]);
  const form = (): Form => ({ fn: Math.random() < 0.65 ? 'cos' : 'sin', sign: level > 1 && Math.random() < 0.35 ? -1 : 1 });
  const first = term(A(), COS, level === 1 ? 0 : phi());
  return [first, ...Array.from({ length: level }, () => term(A(), form(), phi()))];
}

/** The terms as sources in series: KVL makes their sum the voltage across the terminals. */
function stackFigure(count: number): GridSpec {
  const h = count === 2 ? 1.15 : 0.95;
  const H = count * h;
  return {
    wires: [
      [[0, 0], [1.8, 0]],
      [[0, H], [1.8, H]],
    ],
    elements: Array.from({ length: count }, (_, k) => ({ kind: 'V' as const, from: [0, (k + 1) * h] as const, to: [0, k * h] as const, plus: 'to' as const, label: `v_${k + 1}(t)`, side: 'left' as const })),
    terminals: [{ at: [1.8, 0] }, { at: [1.8, H] }],
    texts: [
      { at: [1.8, 0.4], text: '+', style: 'sign' },
      { at: [1.8, H / 2], text: 'v_s(t)' },
      { at: [1.8, H - 0.4], text: '−', style: 'sign' },
    ],
  };
}

function addition(level: number): Scenario {
  for (;;) {
    const terms = makeTerms(level);
    const S = add(...terms.map((t) => t.z));
    const biggest = Math.max(...terms.map((t) => t.A));
    if (mag(S) < 0.25 * biggest || !angleOk(S)) continue;
    const given = terms.map((t, k) => `\\(v_${k + 1}(t) = ${wave(t.sign * t.A, t.fn, '\\omega t', t.phi)}\\)`);
    const sum = terms.map((_, k) => `v<sub>${k + 1}</sub>`).join(' + ');
    const intro = `Gegeven ${given.slice(0, -1).join(', ')} en ${given[given.length - 1]}, in volt. Schrijf v<sub>s</sub> = ${sum} als V<sub>m</sub> cos(ωt + θ).`;
    const base = (Math.atan(S.im / S.re) * 180) / Math.PI;
    const steps = [
      `Maak van elke term een fasor (een sinus is een cosinus met 90° eraf${terms.some((t) => t.sign < 0) ? ', een minteken draait 180°' : ''}) en schrijf die rechthoekig:${d`\begin{aligned} ${terms.map((t, k) => `\\mathbf{V}_${k + 1} &= ${polarTex(t.z)} = ${rectTex(t.z)}`).join(' \\\\ ')} \end{aligned}`}`,
      `Tel de reële en de imaginaire delen apart op:${d`\mathbf{V}_s = ${rectTex(S)}`}`,
    ];
    return {
      title: 'Sinusoïden optellen met fasoren',
      circuit: { kind: 'grid', ...stackFigure(terms.length) },
      steps,
      asks: [
        { question: `${intro} Hoe groot is V<sub>m</sub>?`, unit: 'V', answer: mag(S), steps: [`${d`V_m = \sqrt{${n(Math.abs(S.re))}^2 + ${n(Math.abs(S.im))}^2} = ${boxed(mag(S), 'V')}`}`] },
        angleAsk(`${intro} Hoe groot is θ (tussen −180° en 180°)?`, deg(S), [
          Math.abs(clean(S.re)) < 1e-9
            ? `De som ligt op de imaginaire as: ${m`\theta = ${boxed(deg(S), '°')}`}.`
            : S.re > 0
              ? `${d`\theta = \arctan\frac{${n(S.im)}}{${n(S.re)}} = ${boxed(deg(S), '°')}`}`
              : `${d`\arctan\frac{${n(S.im)}}{${n(S.re)}} = ${n(base)}^\circ`}Het reële deel is negatief, dus de fasor wijst naar links: corrigeer met 180°.${d`\theta = ${boxed(deg(S), '°')}`}`,
        ]),
      ],
      solution: diagramSolution(...terms.map((t, k) => vv(`V_${k + 1}`, t.z)), vv('V_s', S)),
    };
  }
}

export function generatePhasorConvert(streak = 0): Problem {
  const level = difficultyLevel(streak, 'ph-convert');
  const make = pick([toPhasor, toPhasor, rectToPolar, () => leadLag(level), () => leadLag(level), ...(level > 0 ? [fromLead] : [])]);
  return toProblem('ph-convert', 'ac', make());
}

export function generatePhasorSum(streak = 0): Problem {
  return toProblem('ph-sum', 'ac', addition(difficultyLevel(streak, 'ph-sum')));
}

