import type { GridElement, GridSpec, Problem } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { add, cx, deg, div, mag, mul, par, pol, type Cx } from '../../utils/complex';
import { boxed, n, toProblem, tx, type Scenario } from './common';
import { equivalents, polarTex, rectTex } from './phasorKit';
import { angleOk, phasorAsks, polarOf, polarTx, readable, sourceAngle } from './acCommon';

/** Thévenin and Norton with phasors, and maximum power (Hambley 5.6, P5.86–P5.92). */

/** A two-terminal network with its equivalents; every list of steps ends in the polar value. */
interface Network {
  circuit: GridSpec;
  Vt: Cx;
  Zt: Cx;
  In: Cx;
  vt: string[];
  zt: string[];
  in: string[];
}

const jTx = (X: number) => `${X < 0 ? '−' : '+'}j${tx(Math.abs(X))} Ω`;
const jTex = (X: number) => `${X < 0 ? '-' : ''}j${n(Math.abs(X))}`;
const el = (X: number) => (X > 0 ? 'L' : 'C');
const name = (X: number) => (X > 0 ? 'spoel' : 'condensator');
const reactance = (pool: readonly number[]) => pick(pool) * pick([1, 1, -1]);
const ab = (x: number) => [{ at: [x, 0] as const, label: 'a' }, { at: [x, 2] as const, label: 'b' }];
const fromZ = (z: Cx) => `${d`Z_t = ${rectTex(z)} = ${polarTex(z, 'Ω')}`}`;

/** P5.89 and P5.92: a current source over R, with one or two reactances in series. */
function currentSource(level: number): Network {
  const R = pick([2, 4, 5, 8, 10, 20, 50, 100]);
  const pool = [0.5, 0.75, 1, 1.5, 2].map((k) => k * R).filter((x) => Number.isInteger(x));
  const X = reactance(pool);
  // Level 1 and up may put a second reactance next to R, so V_t is no longer just R·I.
  const X1 = level > 0 && Math.random() < 0.6 ? reactance(pool) : 0;
  if (X + X1 === 0) return currentSource(level);
  const J = pol(pick([1, 2, 3, 4, 5]), sourceAngle(level));
  const Z1 = cx(R, X1);
  const Zt = cx(R, X1 + X);
  const Vt = mul(J, Z1);
  const In = div(Vt, Zt);
  const sx = X1 ? 1.9 : 1.5;
  return {
    Vt, Zt, In,
    circuit: {
      wires: [...(X1 ? [] : [[[0, 0], [sx, 0]] as const]).map((w) => [...w]), [[0, 2], [sx + 2.1, 2]]],
      elements: [
        { kind: 'R', from: [0, 0], to: [0, 2], label: `${R} Ω`, side: 'left' },
        ...(X1 ? [{ kind: el(X1), from: [0, 0], to: [sx, 0], label: jTx(X1) } as GridElement] : []),
        { kind: 'I', from: [sx, 2], to: [sx, 0], toward: 'to', label: `${polarOf(J)} A`, side: 'right' },
        { kind: el(X), from: [sx, 0], to: [sx + 2.1, 0], label: jTx(X) } as GridElement,
      ],
      dots: [[sx, 0], [sx, 2]],
      terminals: ab(sx + 2.1),
    },
    vt: [
      `Met open klemmen loopt er geen stroom door de ${name(X)} bij klem a, dus daar valt geen spanning over. De hele bronstroom gaat door ${X1 ? 'de andere tak' : 'de weerstand'}:${d`\mathbf{V}_t = ${polarTex(J)} \cdot ${X1 ? `(${rectTex(Z1)})` : R} = ${polarTex(Vt, 'V')}`}`,
    ],
    zt: [`Zet de stroombron op nul (open verbinding). Vanaf de klemmen staat dan alles in serie:${fromZ(Zt)}`],
    in: [],
  };
}

/** P5.90: a voltage source behind R, a reactance across it and, at the top level, a current source. */
function voltageSource(level: number): Network {
  const R = pick([4, 5, 8, 10, 20, 40, 50]);
  const X = reactance([0.5, 1, 1.5, 2].map((k) => k * R).filter((x) => Number.isInteger(x)));
  const E = pol(pick([10, 20, 40, 50, 100]), sourceAngle(level));
  const J = level >= 2 ? pol(pick([1, 2, 4, 5]), pick([0, 90, -90])) : null;
  const Zt = par(cx(R), cx(0, X));
  const In = add(div(E, cx(R)), J ?? cx(0));
  const Vt = mul(In, Zt);
  const right = J ? 4.8 : 3.3;
  const base = div(E, cx(R));
  return {
    Vt, Zt, In,
    circuit: {
      wires: [[[1.9, 0], [right, 0]], [[0, 2], [right, 2]]],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: `${polarOf(E)} V`, side: 'left' },
        { kind: 'R', from: [0, 0], to: [1.9, 0], label: `${R} Ω` },
        { kind: el(X), from: [1.9, 0], to: [1.9, 2], label: jTx(X), side: 'left' } as GridElement,
        ...(J ? [{ kind: 'I', from: [3.2, 2], to: [3.2, 0], toward: 'to', label: `${polarTx(mag(J), deg(J))} A`, side: 'right' } as GridElement] : []),
      ],
      dots: [[1.9, 0], [1.9, 2], ...(J ? ([[3.2, 0], [3.2, 2]] as const) : [])],
      terminals: ab(right),
    },
    zt: [
      `Bronnen op nul: de spanningsbron wordt een kortsluiting${J ? ', de stroombron een open verbinding' : ''}. De weerstand en de ${name(X)} staan dan parallel:${d`Z_t = \frac{${R} \cdot (${jTex(X)})}{${rectTex(cx(R, X))}}`}${fromZ(Zt)}`,
    ],
    in: [
      `Sluit a en b kort. Over de ${name(X)} staat dan 0 V, dus daar loopt niets door; alle stroom uit de bron${J ? 'nen' : ''} gaat door de kortsluiting:${
        J
          ? d`\begin{aligned} \mathbf{I}_n &= \frac{${polarTex(E)}}{${R}} + ${polarTex(J)} \\[4pt] &= ${rectTex(base)} ${rectTex(J).startsWith('-') ? '' : '+ '}${rectTex(J)} = ${polarTex(In, 'A')} \end{aligned}`
          : d`\mathbf{I}_n = \frac{${polarTex(E)}}{${R}} = ${polarTex(In, 'A')}`
      }`,
    ],
    vt: [],
  };
}

/** Fills in whichever of V_t and I_n the template leaves to V_t = I_n·Z_t. */
function build(level: number): Network {
  for (;;) {
    const net = Math.random() < (level === 0 ? 0.6 : 0.45) ? currentSource(level) : voltageSource(level);
    if (![net.Vt, net.Zt, net.In].every(angleOk) || mag(net.Vt) < 1 || mag(net.In) < 0.05) continue;
    const i = readable(net.In, 'A');
    if (net.in.length === 0) net.in = [...net.vt, ...net.zt, `${d`\mathbf{I}_n = \frac{\mathbf{V}_t}{Z_t} = \frac{${polarTex(net.Vt)}}{${polarTex(net.Zt)}} = ${polarTex(i.z, i.unit)}`}`];
    if (net.vt.length === 0) {
      net.vt = [...net.zt, ...net.in, `${d`\begin{aligned} \mathbf{V}_t &= Z_t\,\mathbf{I}_n = ${polarTex(net.Zt)} \cdot ${polarTex(i.z, i.unit)} \\ &= ${polarTex(net.Vt, 'V')} \end{aligned}`}`];
    }
    return net;
  }
}

const rectTx = (z: Cx) => `${tx(z.re)} ${z.im < 0 ? '−' : '+'} j${tx(Math.abs(z.im))} Ω`;
const solution = (net: Network, which: 0 | 1) => equivalents(`${polarOf(net.Vt)} V`, rectTx(net.Zt), `${polarOf(net.In)} A`)[which];

function thevenin(level: number): Scenario {
  const net = build(level);
  const vtAsks = phasorAsks('Bepaal de Thévenin-spanning V<sub>t</sub> aan de klemmen a-b.', 'V<sub>t</sub>', '\\mathbf{V}_t', net.Vt, 'V', net.vt);
  const inAsks = phasorAsks('Bepaal de Norton-stroom I<sub>n</sub> (kortsluitstroom van a naar b).', 'I<sub>n</sub>', '\\mathbf{I}_n', net.In, 'A', net.in);
  const ztAsks = phasorAsks('Bepaal de Thévenin-impedantie Z<sub>t</sub>.', 'Z<sub>t</sub>', 'Z_t', net.Zt, 'Ω', net.zt);
  const asks = [...vtAsks, ...inAsks, ...ztAsks];
  const ask = pick(asks);
  return {
    title: 'Thévenin en Norton met fasoren',
    circuit: { kind: 'grid', ...net.circuit },
    steps: [],
    asks: [ask],
    solution: solution(net, inAsks.includes(ask) ? 1 : 0),
  };
}

function maxPower(level: number): Scenario {
  const net = build(level);
  const { Zt, Vt } = net;
  const V = mag(Vt);
  const Ropt = mag(Zt);
  const Pany = (V * V) / (8 * Zt.re);
  const sumR = add(Zt, cx(Ropt));
  const IR = V / mag(sumR);
  const PR = 0.5 * IR * IR * Ropt;
  const Im = V / (2 * Zt.re);
  const known = [...net.zt, ...net.vt.filter((s) => !net.zt.includes(s))];
  const conj = cx(Zt.re, -Zt.im);
  const match = `Voor maximaal vermogen moet de belasting de complex geconjugeerde zijn:${d`Z_L = Z_t^* = ${rectTex(conj, 'Ω')}`}De reactanties heffen elkaar dan op.`;
  const resist = `${d`R_L = |Z_t| = \sqrt{${n(Zt.re)}^2 + ${n(Math.abs(Zt.im))}^2} = ${n(Ropt)}\,\Omega`}`;
  const any = 'De belasting aan a-b mag elke complexe impedantie hebben.';
  const only = 'De belasting aan a-b moet een zuivere weerstand zijn.';
  return {
    title: 'Maximaal vermogen met fasoren',
    circuit: { kind: 'grid', ...net.circuit },
    steps: [],
    asks: [
      { question: `${any} Z<sub>L</sub> = R<sub>L</sub> + jX<sub>L</sub> krijgt het maximale vermogen. Hoe groot is R<sub>L</sub>?`, unit: 'Ω', answer: Zt.re, steps: [...net.zt, match, `Dus ${m`R_L = ${boxed(Zt.re, 'Ω')}`}.`] },
      { question: `${any} Z<sub>L</sub> = R<sub>L</sub> + jX<sub>L</sub> krijgt het maximale vermogen. Hoe groot is X<sub>L</sub> (met teken)?`, unit: 'Ω', answer: -Zt.im, steps: [...net.zt, match, `Dus ${m`X_L = ${boxed(-Zt.im, 'Ω')}`}.`] },
      {
        question: `${any} Hoeveel vermogen kan de schakeling maximaal leveren? (Fasoren geven piekwaarden.)`,
        unit: 'W',
        answer: Pany,
        steps: [...known, match, `${d`I_m = \frac{|\mathbf{V}_t|}{Z_t + Z_t^*} = \frac{${n(V)}}{${n(2 * Zt.re)}} = ${n(Im)}\,\mathrm{A}`}${d`P = \left(\frac{I_m}{\sqrt2}\right)^2 R_L = \frac{${n(Im)}^2}{2} \cdot ${n(Zt.re)} = ${boxed(Pany, 'W')}`}`],
      },
      { question: `${only} Welke waarde R<sub>L</sub> krijgt het meeste vermogen?`, unit: 'Ω', answer: Ropt, steps: [...net.zt, `De weerstand moet gelijk zijn aan de <b>grootte</b> van ${m`Z_t`}:${resist}Dus ${m`${boxed(Ropt, 'Ω')}`}.`] },
      {
        question: `${only} Hoeveel vermogen krijgt die maximaal? (Fasoren geven piekwaarden.)`,
        unit: 'W',
        answer: PR,
        steps: [
          ...known,
          `Kies ${m`R_L`} gelijk aan de grootte van ${m`Z_t`}:${resist}`,
          `${d`I_m = \frac{|\mathbf{V}_t|}{|Z_t + R_L|} = \frac{${n(V)}}{|${rectTex(sumR)}|} = ${n(IR)}\,\mathrm{A}`}${d`P = \frac{${n(IR)}^2}{2} \cdot ${n(Ropt)} = ${boxed(PR, 'W')}`}`,
        ],
      },
    ],
    solution: solution(net, 0),
  };
}

export function generateAcThevenin(streak = 0): Problem {
  return toProblem('ac-thevenin', 'ac', thevenin(difficultyLevel(streak, 'ac-thevenin')));
}

export function generateAcMaxPower(streak = 0): Problem {
  return toProblem('ac-maxpower', 'ac', maxPower(difficultyLevel(streak, 'ac-maxpower')));
}
