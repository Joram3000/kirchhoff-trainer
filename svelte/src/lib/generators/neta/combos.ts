import type { GridElement, GridSpec, Problem, Pt } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { type Ask, type Scenario, toProblem, n, nu, boxed, tx } from './common';

/**
 * Capacitances and inductances in series and parallel (Hambley 3.2 and 3.5,
 * P3.23–P3.28 and P3.61–P3.65). Inductances combine like resistances;
 * capacitances the other way round.
 */

type El = 'C' | 'L';

interface Rules {
  el: El;
  unit: string;
  unitTex: string;
  /** "condensator(en)" / "spoel(en)". */
  one: string;
  many: string;
  ser: (a: number, b: number) => number;
  par: (a: number, b: number) => number;
  /** TeX for combining two values, ending in "= result"; `serExpr` without the result. */
  serTex: (a: number, b: number) => string;
  parTex: (a: number, b: number) => string;
  serExpr: (a: number, b: number) => string;
  rule: string;
}

const prod = (a: number, b: number) => (a * b) / (a + b);
/** The combination written out, without its result. */
const prodExpr = (a: number, b: number) => `\\frac{${n(a)} \\cdot ${n(b)}}{${n(a)} + ${n(b)}}`;
const sumExpr = (a: number, b: number) => `${n(a)} + ${n(b)}`;
const prodTex = (a: number, b: number) => `${prodExpr(a, b)} = ${n(prod(a, b))}`;
const sumTex = (a: number, b: number) => `${sumExpr(a, b)} = ${n(a + b)}`;

const CAP: Rules = {
  el: 'C',
  unit: 'µF',
  unitTex: '\\mu\\mathrm{F}',
  one: 'condensator',
  many: 'condensatoren',
  ser: prod,
  par: (a, b) => a + b,
  serTex: prodTex,
  parTex: sumTex,
  serExpr: prodExpr,
  rule: `Condensatoren combineer je <b>andersom</b> dan weerstanden: parallel tel je op, in serie gebruik je het product gedeeld door de som.${d`C_{\parallel} = C_1 + C_2 \qquad \frac{1}{C_{\text{serie}}} = \frac{1}{C_1} + \frac{1}{C_2}`}Parallel is als één grotere plaat (meer oppervlak), serie als een dikker diëlektricum.`,
};

const IND: Rules = {
  el: 'L',
  unit: 'H',
  unitTex: '\\mathrm{H}',
  one: 'spoel',
  many: 'spoelen',
  ser: (a, b) => a + b,
  par: prod,
  serTex: sumTex,
  parTex: prodTex,
  serExpr: sumExpr,
  rule: `Spoelen combineer je net als weerstanden: in serie optellen, parallel het product gedeeld door de som.${d`L_{\text{serie}} = L_1 + L_2 \qquad \frac{1}{L_{\parallel}} = \frac{1}{L_1} + \frac{1}{L_2}`}`,
};

const isNice = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

// ── Ladders ─────────────────────────────────────────────────────────

/**
 * Seen from terminals a-b on the left: section k has an element in series on
 * the top rail (none for a front element straight across a-b) and then one
 * element down to the bottom rail; the last section may end in two.
 */
interface Section {
  series: number | null;
  shunts: number[];
}

const SERIES_POOL: Record<El, number[]> = {
  C: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 36, 40, 60],
  L: [1, 2, 3, 4, 5, 6, 8, 10],
};
const SHUNT_POOL: Record<El, number[]> = {
  C: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
  L: [2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 20, 24, 30, 36, 40, 60],
};
/** Inductor pairs whose parallel value is whole. */
const L_PAIRS: [number, number][] = [
  [3, 6], [4, 4], [6, 12], [10, 15], [4, 12], [5, 20], [8, 8], [12, 24], [6, 6], [20, 30], [10, 10], [2, 2],
];

/** Built from the far end inwards, so every intermediate value stays a whole number. */
function makeLadder(r: Rules, sections: number, pairAtEnd: boolean, frontSeries: boolean): Section[] | null {
  const fitsSeries = (B: number) => SERIES_POOL[r.el].filter((S) => isNice(r.ser(S, B)) && Number.isInteger(r.ser(S, B)));
  const fitsShunt = (chain: number) => SHUNT_POOL[r.el].filter((P) => Number.isInteger(r.par(P, chain)));

  let shunts = pairAtEnd ? (r.el === 'L' ? [...pick(L_PAIRS)] : [pick(SHUNT_POOL.C), pick(SHUNT_POOL.C)]) : [pick(SHUNT_POOL[r.el])];
  let B = shunts.length === 2 ? r.par(shunts[0], shunts[1]) : shunts[0];
  const out: Section[] = [];
  for (let k = sections - 1; k >= 0; k--) {
    let S: number | null = null;
    if (k > 0 || frontSeries) {
      const fits = r.el === 'C' ? fitsSeries(B) : SERIES_POOL.L;
      if (fits.length === 0) return null;
      S = pick(fits);
    }
    out.unshift({ series: S, shunts });
    if (k === 0) break;
    const chain = r.ser(S!, B);
    const fits = r.el === 'L' ? fitsShunt(chain) : SHUNT_POOL.C;
    if (fits.length === 0) return null;
    const P = pick(fits);
    shunts = [P];
    B = r.par(P, chain);
  }
  return out;
}

function ladderValue(r: Rules, sections: Section[]): { value: number; steps: string[] } {
  const last = sections[sections.length - 1];
  const steps: string[] = [];
  let B: number;
  if (last.shunts.length === 2) {
    B = r.par(last.shunts[0], last.shunts[1]);
    steps.push(`Verst van de klemmen staan twee ${r.many} parallel:${d`${r.parTex(last.shunts[0], last.shunts[1])}\,${r.unitTex}`}`);
  } else {
    B = last.shunts[0];
    steps.push(`Verst van de klemmen zit alleen de ${r.one} van ${tx(B)} ${r.unit}.`);
  }
  for (let k = sections.length - 2; k >= 0; k--) {
    const S = sections[k + 1].series!;
    const P = sections[k].shunts[0];
    const chain = r.ser(S, B);
    const next = r.par(P, chain);
    steps.push(
      `Dat staat in serie met ${tx(S)} ${r.unit}, en dat geheel parallel aan ${tx(P)} ${r.unit}:${d`\begin{aligned} \text{serie:}\quad & ${r.serTex(S, B)}\,${r.unitTex} \\ \text{parallel:}\quad & ${r.parTex(P, chain)}\,${r.unitTex} \end{aligned}`}`,
    );
    B = next;
  }
  const S0 = sections[0].series;
  if (S0 === null) {
    steps.push(`Er staat niets meer in serie vóór de klemmen, dus${d`${r.el}_{ab} = ${boxed(B, r.unit)}`}`);
    return { value: B, steps };
  }
  const value = r.ser(S0, B);
  steps.push(`Vooraan staat ${tx(S0)} ${r.unit} in serie:${d`${r.el}_{ab} = ${r.serExpr(S0, B)} = ${boxed(value, r.unit)}`}`);
  return { value, steps };
}

function ladderFigure(r: Rules, sections: Section[]): GridSpec {
  const H = 2.2;
  const elements: GridElement[] = [];
  const dots: Pt[] = [];
  const wires: Pt[][] = [];
  let x = 0;
  sections.forEach((s, k) => {
    if (s.series !== null) {
      elements.push({ kind: r.el, from: [x, 0], to: [x + 1.6, 0], label: `${tx(s.series)} ${r.unit}`, value: s.series });
      x += 1.6;
    } else {
      wires.push([[x, 0], [x + 1, 0]]);
      x += 1;
    }
    s.shunts.forEach((P, j) => {
      const sx = x + j * 1.3;
      elements.push({ kind: r.el, from: [sx, 0], to: [sx, H], label: `${tx(P)} ${r.unit}`, value: P });
      const lastColumn = k === sections.length - 1 && j === s.shunts.length - 1;
      if (!lastColumn) dots.push([sx, 0], [sx, H]);
    });
  });
  const pairEnd = sections[sections.length - 1].shunts.length === 2;
  const right = pairEnd ? x + 1.3 : x;
  wires.push([[0, H], [right, H]]);
  if (pairEnd) wires.push([[x, 0], [right, 0]]);
  return {
    wires,
    elements,
    dots,
    terminals: [
      { at: [0, 0], label: 'a', side: 'left' },
      { at: [0, H], label: 'b', side: 'left' },
    ],
  };
}

function ladder(r: Rules, level: number): Scenario {
  const count = level >= 2 ? 3 : 2;
  const pairAtEnd = level >= 1 && Math.random() < 0.6;
  let sections: Section[] | null = null;
  let value = 0;
  while (!sections) {
    const tried = makeLadder(r, count, pairAtEnd, Math.random() < 0.7);
    if (!tried) continue;
    value = ladderValue(r, tried).value;
    if (value > 0 && value <= 120 && isNice(value)) sections = tried;
  }
  const { steps } = ladderValue(r, sections);
  return {
    title: `${r.el === 'C' ? 'Condensatoren' : 'Spoelen'} · vervangingswaarde`,
    circuit: { kind: 'grid', ...ladderFigure(r, sections) },
    steps: [r.rule, `Werk van <b>ver weg naar de klemmen toe</b>, zoals bij weerstanden.`],
    asks: [{ question: `Bepaal de vervangings${r.el === 'C' ? 'capaciteit C' : 'inductantie L'}<sub>ab</sub> tussen de klemmen a en b.`, unit: r.unit, answer: value, steps }],
  };
}

// ── Other set-ups ───────────────────────────────────────────────────

/** Which element must be added to reach a wanted value, and how (P3.65, P3.66). */
function complement(r: Rules): Scenario {
  for (;;) {
    const X0 = pick([2, 3, 4, 5, 6, 8, 10, 12]);
    const Xx = pick([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24]);
    const series = Math.random() < 0.5;
    const Xt = series ? r.ser(X0, Xx) : r.par(X0, Xx);
    if (!isNice(Xt) || Xt === X0) continue;
    const bigger = Xt > X0;
    // L: bigger needs series. C: bigger needs parallel.
    const how = bigger === (r.el === 'L') ? 'serie' : 'parallel';
    const sym = r.el;
    const solve =
      how === (r.el === 'L' ? 'serie' : 'parallel')
        ? `${d`${sym}_x = ${sym}_{eq} - ${sym}_0 = ${n(Xt)} - ${n(X0)} = ${boxed(Xx, r.unit)}`}`
        : `${d`\frac{1}{${sym}_x} = \frac{1}{${sym}_{eq}} - \frac{1}{${sym}_0} \;\Rightarrow\; ${sym}_x = \frac{${sym}_{eq}\,${sym}_0}{${sym}_0 - ${sym}_{eq}} = \frac{${n(Xt)} \cdot ${n(X0)}}{${n(X0)} - ${n(Xt)}} = ${boxed(Xx, r.unit)}`}`;
    const ask: Ask = {
      question: `Je hebt een ${r.one} van ${tx(X0)} ${r.unit} en wilt met één extra ${r.one} ${sym}<sub>x</sub> een vervangingswaarde van ${tx(Xt)} ${r.unit} maken. Hoe groot moet ${sym}<sub>x</sub> zijn?`,
      unit: r.unit,
      answer: Xx,
      steps: [
        `Eerst de schakeling: je wilt van ${tx(X0)} naar ${tx(Xt)} ${r.unit}, dus ${bigger ? 'meer' : 'minder'}. ${
          r.el === 'L'
            ? 'Bij spoelen (net als weerstanden) maakt serie het groter en parallel kleiner dan de kleinste.'
            : 'Bij condensatoren is het andersom: parallel maakt het groter, serie kleiner dan de kleinste.'
        } Dus ${sym}<sub>x</sub> komt <b>${how === 'serie' ? 'in serie' : 'parallel'}</b>.`,
        solve,
      ],
    };
    const fig: GridSpec = {
      wires: [
        [[0, 0], [1.3, 0]],
        [[0, 2], [1.3, 2]],
      ],
      elements: [{ kind: r.el, from: [1.3, 0], to: [1.3, 2], label: `${sym}_0 = ${tx(X0)} ${r.unit}` }],
      terminals: [{ at: [0, 0] }, { at: [0, 2] }],
      texts: [{ at: [0.65, 2.75], text: `gewenst: ${sym}_{eq} = ${tx(Xt)} ${r.unit}`, style: 'lbl' }],
    };
    return { title: `${r.el === 'C' ? 'Condensatoren' : 'Spoelen'} · aanvullen`, circuit: { kind: 'grid', ...fig }, steps: [], asks: [ask] };
  }
}

/** The largest and smallest value from a few equal elements (P3.27, P3.64). */
function equalParts(r: Rules): Scenario {
  const count = pick([2, 3, 4, 5]);
  const X = pick([1, 2, 3, 4, 5, 6, 10]);
  const max = Math.random() < 0.5;
  const maxHow = r.el === 'L' ? 'serie' : 'parallel';
  const minHow = r.el === 'L' ? 'parallel' : 'serie';
  const answer = max ? count * X : X / count;
  const elements: GridElement[] = Array.from({ length: count }, (_, i) => ({
    kind: r.el,
    from: [i * 1.4, 0] as Pt,
    to: [i * 1.4, 1.6] as Pt,
    label: `${tx(X)} ${r.unit}`,
  }));
  return {
    title: `${r.el === 'C' ? 'Condensatoren' : 'Spoelen'} · grootste en kleinste`,
    circuit: {
      kind: 'grid',
      wires: [],
      elements,
      terminals: elements.flatMap((e) => [{ at: e.from }, { at: e.to }]),
    },
    steps: [],
    asks: [
      {
        question: `Je hebt ${count} ${r.many} van elk ${tx(X)} ${r.unit} en mag ze in serie en/of parallel schakelen. Wat is de <b>${max ? 'grootste' : 'kleinste'}</b> vervangingswaarde die je kunt maken?`,
        unit: r.unit,
        answer,
        steps: [
          `${r.el === 'L' ? 'Spoelen gedragen zich als weerstanden' : 'Condensatoren gedragen zich andersom dan weerstanden'}: de grootste waarde krijg je met alles in <b>${maxHow}</b>, de kleinste met alles <b>${minHow}</b>.`,
          max
            ? `${d`${r.el}_{\max} = ${count} \cdot ${n(X)} = ${boxed(answer, r.unit)}`}`
            : `${count} gelijke waarden ${minHow} geven ${m`1/${count}`} deel:${d`${r.el}_{\min} = \frac{${n(X)}}{${count}} = ${boxed(answer, r.unit)}`}`,
        ],
      },
    ],
  };
}

/** Two uncharged capacitors in series across a source share the charge (P3.28): a capacitive divider. */
function divider(): Scenario {
  for (;;) {
    const V = pick([10, 12, 20, 24, 30, 60, 100]);
    const C1 = pick([1, 2, 3, 4, 5, 6, 8, 10, 12]);
    const C2 = pick([1, 2, 3, 4, 5, 6, 8, 10, 12]);
    if (C1 === C2) continue;
    const Ceq = prod(C1, C2);
    const q = Ceq * V; // µC
    const v1 = q / C1;
    const v2 = q / C2;
    if (![v1, v2, q].every(isNice)) continue;
    const intro = `Twee ongeladen condensatoren C<sub>1</sub> = ${tx(C1)} µF en C<sub>2</sub> = ${tx(C2)} µF worden in serie op een bron van ${tx(V)} V aangesloten.`;
    const shared = (final: boolean) => [
      `Vóór het aansluiten waren beide ongeladen. In serie loopt door beide dezelfde stroom, dus krijgen ze <b>dezelfde lading</b> ${m`q`}.`,
      `${d`\begin{aligned} C_{eq} &= ${prodTex(C1, C2)}\,\mu\mathrm{F} \\ q &= C_{eq}\,V = ${n(Ceq)} \cdot ${n(V)} = ${final ? boxed(q, 'µC') : nu(q, 'µC')} \end{aligned}`}`,
    ];
    const which = pick(['v1', 'v2', 'q'] as const);
    const ask: Ask =
      which === 'q'
        ? { question: `${intro} Hoeveel lading q komt er op elk van beide?`, unit: 'µC', answer: q, steps: shared(true) }
        : {
            question: `${intro} Bepaal ${which === 'v1' ? 'v<sub>1</sub>' : 'v<sub>2</sub>'}.`,
            unit: 'V',
            answer: which === 'v1' ? v1 : v2,
            steps: [
              ...shared(false),
              which === 'v1'
                ? `${d`v_1 = \frac{q}{C_1} = \frac{${n(q)}}{${n(C1)}} = ${boxed(v1, 'V')}`}`
                : `${d`v_2 = \frac{q}{C_2} = \frac{${n(q)}}{${n(C2)}} = ${boxed(v2, 'V')}`}`,
              `Let op: de <b>kleinste</b> condensator krijgt de <b>grootste</b> spanning — andersom dan bij een spanningsdeler met weerstanden. Controle: ${m`v_1 + v_2 = ${n(v1)} + ${n(v2)} = ${n(V)}\,\mathrm{V}`}.`,
            ],
            highlight: [which === 'v1' ? 'C1' : 'C2'],
          };
    const fig: GridSpec = {
      wires: [
        [[0, 2], [2.6, 2]],
        [[1.9, 0], [2.6, 0]],
      ],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: `${tx(V)} V`, side: 'left' },
        { kind: 'C', id: 'C1', from: [0, 0], to: [1.9, 0], label: 'C_1', side: 'below', polarity: { plus: 'from', label: 'v_1', side: 'above' } },
        { kind: 'C', id: 'C2', from: [2.6, 0], to: [2.6, 2], label: 'C_2', side: 'left', polarity: { plus: 'from', label: 'v_2', side: 'right' } },
      ],
    };
    return { title: 'Condensatoren · in serie op een bron', circuit: { kind: 'grid', ...fig }, steps: [], asks: [ask] };
  }
}

export function generateCapCombo(streak = 0): Problem {
  const level = difficultyLevel(streak, 'c-combo');
  const r = Math.random();
  const s = r < 0.55 ? ladder(CAP, level) : r < 0.75 ? divider() : r < 0.9 ? complement(CAP) : equalParts(CAP);
  return toProblem('c-combo', 'cap', s);
}

export function generateIndCombo(streak = 0): Problem {
  const level = difficultyLevel(streak, 'l-combo');
  const r = Math.random();
  const s = r < 0.65 ? ladder(IND, level) : r < 0.88 ? complement(IND) : equalParts(IND);
  return toProblem('l-combo', 'ind', s);
}
