import type { GridElement, GridSpec, Problem, Pt } from '../../types';
import { pick } from '../../utils/random';
import { difficultyLevel } from '../../utils/difficulty';
import { d, m } from '../../utils/tex';
import { add, cx, deg, div, mag, mul, pol, times, type Cx } from '../../utils/complex';
import { boxed, n, toProblem, tx, type Ask, type Scenario } from './common';
import { diagramSolution, iv, leftLabel, parallelBank, polarTex, rectTex, seriesLoop, vv } from './phasorKit';
import { angleOk, how, phasorAsks, polarTx, reactive, reactivePair, readable, sourceAngle, waveTx, type Reactive } from './acCommon';

/** Circuit analysis with phasors (Hambley 5.4, P5.40–P5.55): series, parallel and node voltages. */

const R_POOL = [10, 20, 25, 30, 40, 50, 75, 80, 100, 150, 200, 250, 300, 400, 500, 1000] as const;
/** A resistance of the same order as the reactance, so neither of them disappears. */
const rNear = (X: number) => pick(R_POOL.filter((r) => r >= X / 4 && r <= X * 4));
const ohmTx = (r: number) => (r >= 1000 ? `${tx(r / 1000)} kΩ` : `${tx(r)} Ω`);

// ── Series (P5.40–P5.46, P5.50) ─────────────────────────────────────

function series(level: number): Scenario {
  const rlc = level >= 2 || (level === 1 && Math.random() < 0.5);
  const parts: Reactive[] = rlc ? reactivePair(20, 800) : [reactive(pick(['L', 'C'] as const), 10, 1000)];
  const omega = parts[0].omega;
  const X = parts.reduce((s, p) => s + p.z.im, 0);
  const R = rNear(Math.max(20, Math.abs(X) || parts[0].X / 2));
  const phi = sourceAngle(level);
  const Vs = pol(pick([5, 10, 20, 50, 100]), phi);
  const Z = cx(R, X);
  const I = div(Vs, Z);
  if (!angleOk(I) || parts.some((p) => !angleOk(mul(I, p.z)))) return series(level);
  const VR = times(I, R);
  const source: [string, string] = ['v_s(t) =', waveTx(mag(Vs), omega, phi)];
  const [first, second] = parts;
  const top = { kind: 'R' as const, label: ohmTx(R), v: 'v_R' };
  const circuit: GridSpec = !second
    ? seriesLoop(source, top, { kind: first.kind, label: first.label, v: `v_${first.kind}` })
    : {
        wires: [],
        elements: [
          { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
          { kind: 'L', from: [0, 0], to: [3, 0], label: first.label, polarity: { plus: 'from', label: 'v_L', side: 'below' } },
          { kind: 'R', from: [3, 0], to: [3, 2], label: ohmTx(R), polarity: { plus: 'from', label: 'v_R', side: 'left' } },
          { kind: 'C', from: [3, 2], to: [0, 2], label: second.label, side: 'below', polarity: { plus: 'from', label: 'v_C', side: 'above' } },
        ],
        arrows: [{ at: [0.45, 0], dir: 'right', label: 'i', side: 'above' }],
        texts: leftLabel(0, 1, ...source),
      };

  const { z: Ir, unit: iu } = readable(I, 'A');
  const zSteps = [
    ...parts.map(how),
    X === 0
      ? `In serie tel je op; spoel en condensator heffen elkaar precies op (resonantie):${d`Z = ${R}\,\Omega`}`
      : `In serie tel je impedanties op:${d`\begin{aligned} Z &= ${R}${parts.map((p) => ` ${p.kind === 'L' ? '+' : '-'} j${n(p.X)}`).join('')}${rlc ? ` = ${rectTex(Z)}` : ''} \\ &= ${polarTex(Z, 'Ω')} \end{aligned}`}`,
  ];
  const iStep = `${d`\mathbf{I} = \frac{\mathbf{V}_s}{Z} = \frac{${polarTex(Vs)}}{${polarTex(Z)}} = ${polarTex(Ir, iu)}`}`;
  const asks: Ask[] = [
    ...phasorAsks('De hele schakeling heeft een impedantie Z (gezien vanuit de bron).', 'Z', 'Z', Z, 'Ω', zSteps),
    ...phasorAsks('Bepaal de stroomfasor I.', 'I', '\\mathbf{I}', I, 'A', [...zSteps, iStep]),
    phasorAsks('Bepaal de spanning over de weerstand.', 'V<sub>R</sub>', '\\mathbf{V}_R', VR, 'V', [...zSteps, iStep, `${d`\mathbf{V}_R = R\,\mathbf{I} = ${polarTex(VR, 'V')}`}`])[0],
    ...parts.flatMap((p) => {
      const V = mul(I, p.z);
      const { z: Vr, unit } = readable(V, 'V');
      return phasorAsks(`Bepaal de spanning over de ${p.kind === 'L' ? 'spoel' : 'condensator'}.`, `V<sub>${p.kind}</sub>`, `\\mathbf{V}_${p.kind}`, V, 'V', [
        ...zSteps,
        iStep,
        `${d`\mathbf{V}_${p.kind} = Z_${p.kind}\,\mathbf{I} = ${polarTex(p.z)} \cdot \mathbf{I} = ${polarTex(Vr, unit)}`}${p.kind === 'L' ? 'Bij een spoel loopt de spanning 90° voor op de stroom.' : 'Bij een condensator loopt de spanning 90° achter op de stroom.'}`,
      ]);
    }),
    {
      question: `Hoe verhoudt de stroom i zich tot de bronspanning v<sub>s</sub>?`,
      unit: '',
      answer: X > 0 ? 1 : X < 0 ? 0 : 2,
      choices: ['De stroom ijlt voor', 'De stroom ijlt na', 'Ze zijn in fase'],
      steps: [
        ...zSteps,
        X > 0
          ? `De hoek van Z is positief: de schakeling is <b>inductief</b> en de stroom ijlt na.`
          : X < 0
            ? `De hoek van Z is negatief: de schakeling is <b>capacitief</b> en de stroom ijlt voor.`
            : `Z is zuiver reëel, dus stroom en spanning zijn in fase.`,
      ],
      ...(X !== 0 && {
        next: {
          question: `Hoeveel graden ijlt de stroom ${X > 0 ? 'na' : 'voor'} op de bronspanning?`,
          unit: '°',
          answer: Math.abs(deg(Z)),
          tolerance: 1.5,
          steps: [...zSteps, `Dat is de hoek van Z: ${m`|\theta_Z| = ${boxed(Math.abs(deg(Z)), '°')}`}.`],
        },
      }),
    },
  ];
  return {
    title: rlc ? 'RLC in serie' : `R${first.kind} in serie`,
    circuit: { kind: 'grid', ...circuit },
    steps: [],
    asks,
    solution: diagramSolution(vv('V_s', Vs), vv('V_R', VR), ...parts.map((p) => vv(`V_${p.kind}`, mul(I, p.z))), iv('I', I)),
  };
}

// ── Parallel (P5.47–P5.49) ──────────────────────────────────────────

function parallelCircuit(level: number): Scenario {
  const rlc = level >= 2 || (level === 1 && Math.random() < 0.5);
  const parts: Reactive[] = rlc ? reactivePair(20, 800) : [reactive(pick(['L', 'C'] as const), 10, 1000)];
  const omega = parts[0].omega;
  const R = rNear(parts[0].X);
  const phi = sourceAngle(level);
  const Is = pol(pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2]), phi);
  const Y = add(cx(1 / R), ...parts.map((p) => div(cx(1), p.z)));
  const Z = div(cx(1), Y);
  const V = mul(Is, Z);
  const branch = [{ k: 'R', z: cx(R) }, ...parts.map((p) => ({ k: p.kind as string, z: p.z }))];
  if (mag(V) < 0.5 || !angleOk(V) || branch.some((b) => !angleOk(div(V, b.z)))) return parallelCircuit(level);
  const { z: Vr, unit: vu } = readable(V, 'V');
  const { z: Isr, unit: isu } = readable(Is, 'A');
  const resonance = Math.abs(Y.im) < 1e-12;
  const zSteps = [
    ...parts.map(how),
    resonance
      ? `Spoel en condensator zijn even groot en tegengesteld: samen een open verbinding (parallelle resonantie). Dan blijft over:${d`Z = R = ${R}\,\Omega`}`
      : `Parallel tel je de omgekeerden op; bedenk dat ${m`1/j = -j`}:${d`\begin{aligned} \frac1Z &= \frac{1}{${R}}${parts.map((p) => ` + \\frac{1}{${p.kind === 'L' ? '' : '-'}j${n(p.X)}}`).join('')} = ${rectTex(Y)} \\[4pt] Z &= \frac{1}{${polarTex(Y)}} = ${polarTex(Z, 'Ω')} \end{aligned}`}`,
  ];
  const vStep = `${d`\begin{aligned} \mathbf{V} &= Z\,\mathbf{I}_s = ${polarTex(Z)} \cdot ${polarTex(Isr, isu)} \\ &= ${polarTex(Vr, vu)} \end{aligned}`}`;
  const asks: Ask[] = [
    ...phasorAsks('De hele belasting van de stroombron heeft een impedantie Z.', 'Z', 'Z', Z, 'Ω', zSteps).slice(0, 1),
    ...phasorAsks('Bepaal de spanningsfasor V.', 'V', '\\mathbf{V}', V, 'V', [...zSteps, vStep]),
    ...branch.flatMap((b) => {
      const Ib = div(V, b.z);
      const r = readable(Ib, 'A');
      const sub = b.k;
      const asksB = phasorAsks(`Bepaal de stroom door de ${sub === 'R' ? 'weerstand' : sub === 'L' ? 'spoel' : 'condensator'}.`, `I<sub>${sub}</sub>`, `\\mathbf{I}_${sub}`, Ib, 'A', [
        ...zSteps,
        vStep,
        `${d`\mathbf{I}_${sub} = \frac{\mathbf{V}}{${sub === 'R' ? 'R' : `Z_${sub}`}} = \frac{${polarTex(Vr, vu)}}{${sub === 'R' ? `${R}` : polarTex(b.z)}} = ${polarTex(r.z, r.unit)}`}`,
      ]);
      return sub === 'R' ? asksB.slice(0, 1) : asksB;
    }),
    {
      question: `Hoe verhoudt de spanning v zich tot de bronstroom i<sub>s</sub>?`,
      unit: '',
      answer: resonance ? 2 : Y.im < 0 ? 0 : 1,
      choices: ['De spanning ijlt voor', 'De spanning ijlt na', 'Ze zijn in fase'],
      steps: [
        ...zSteps,
        resonance
          ? 'Z is zuiver reëel, dus spanning en stroom zijn in fase.'
          : Y.im < 0
            ? 'De hoek van Z is positief: <b>inductief</b>, dus de spanning ijlt voor op de stroom.'
            : 'De hoek van Z is negatief: <b>capacitief</b>, dus de spanning ijlt na op de stroom.',
      ],
    },
  ];
  const isLabel: [string, string] = ['i_s(t) =', waveTx(mag(Is), omega, phi)];
  return {
    title: rlc ? 'RLC parallel' : `R${parts[0].kind} parallel`,
    circuit: { kind: 'grid', ...parallelBank(isLabel, [{ kind: 'R', label: ohmTx(R), i: 'i_R' }, ...parts.map((p) => ({ kind: p.kind, label: p.label, i: `i_${p.kind}` }))]) },
    steps: [],
    asks,
    solution: diagramSolution(vv('V', V), iv('I_s', Is), ...branch.map((b) => iv(`I_${b.k}`, div(V, b.z)))),
  };
}

// ── Node voltage (P5.53–P5.56) ──────────────────────────────────────

/** One branch from the node to ground: an impedance, with a voltage source behind it or not. */
interface Branch {
  z: Cx;
  E: Cx | null;
}

const jTx = (z: Cx) => (z.im === 0 ? `${tx(z.re)} Ω` : `${z.im < 0 ? '−' : '+'}j${tx(Math.abs(z.im))} Ω`);
const jTex = (z: Cx) => (z.im === 0 ? n(z.re) : `${z.im < 0 ? '-' : ''}j${n(Math.abs(z.im))}`);
const kindOf = (z: Cx): 'R' | 'L' | 'C' => (z.im === 0 ? 'R' : z.im > 0 ? 'L' : 'C');
/** A source phasor inside an equation: real and imaginary ones written out, others polar. */
const eTex = (z: Cx) => (Math.abs(deg(z)) % 90 === 0 ? rectTex(z) : polarTex(z));

function nodeVoltage(level: number): Scenario {
  const react = () => cx(0, pick([5, 10, 15, 20, 25]) * pick([1, -1]));
  const resist = () => cx(pick([2, 4, 5, 8, 10, 20]));
  const phase = () => pick([0, 90, 180, -90, 30, 45, 60]);
  for (;;) {
    const E1 = pol(pick([10, 20, 50, 100]), 0);
    const branches: Branch[] = [{ z: resist(), E: E1 }, { z: react(), E: null }];
    let J: Cx | null = null;
    if (level === 1) J = pol(pick([1, 2, 3, 5]), pick([0, 0, 90, -90]));
    if (level >= 2) branches.push({ z: react(), E: pol(pick([10, 20, 50]), phase()) });
    const Y = add(...branches.map((b) => div(cx(1), b.z)));
    const rhs = add(...branches.map((b) => (b.E ? div(b.E, b.z) : cx(0))), J ?? cx(0));
    const V = div(rhs, Y);
    const shunt = branches[1];
    const Ix = div(V, shunt.z);
    if (mag(V) < 1 || mag(V) > 500 || !angleOk(V) || !angleOk(Ix)) continue;

    const terms = branches.map((b) => `\\frac{\\mathbf{V}_1${b.E ? ` ${eTex(b.E).startsWith('-') ? `- (${eTex(b.E)})` : `- ${eTex(b.E)}`}` : ''}}{${jTex(b.z)}}`);
    const steps = [
      `KCL in knooppunt 1: alle stromen die eruit gaan${J ? ', gelijk aan wat de stroombron erin duwt' : ', samen nul'}.${d`${terms.join(' + ')} = ${J ? eTex(J) : '0'}`}`,
      `Verzamel alles met ${m`\mathbf{V}_1`} links (${m`1/j = -j`}):${d`(${rectTex(Y)})\,\mathbf{V}_1 = ${rectTex(rhs)}`}`,
      `${d`\mathbf{V}_1 = \frac{${polarTex(rhs)}}{${polarTex(Y)}} = ${polarTex(V, 'V')}`}`,
    ];
    const element = (b: Branch, from: Pt, to: Pt) => ({ kind: kindOf(b.z), from, to, label: jTx(b.z) }) as GridElement;
    const right = level >= 2 ? 4 : level === 1 ? 3.5 : 2;
    const circuit: GridSpec = {
      wires: [[[0, 2], [right, 2]], ...(level === 1 ? [[[2, 0], [3.5, 0]] as Pt[]] : [])],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: `${polarTx(mag(E1), 0)} V`, side: 'left' },
        element(branches[0], [0, 0], [2, 0]),
        { ...element(shunt, [2, 0], [2, 2]), current: { label: 'I_x', toward: 'to', side: 'left' } },
        ...(J ? [{ kind: 'I', from: [3.5, 2], to: [3.5, 0], toward: 'to', label: `${polarTx(mag(J), deg(J))} A`, side: 'right' } as GridElement] : []),
        ...(branches[2]
          ? [
              element(branches[2], [2, 0], [4, 0]),
              { kind: 'V', from: [4, 2], to: [4, 0], plus: 'to', label: `${polarTx(mag(branches[2].E!), deg(branches[2].E!))} V`, side: 'right' } as GridElement,
            ]
          : []),
      ],
      dots: [[2, 0], [2, 2]],
      texts: [{ at: [2, -0.25], text: 'V_1', style: 'voltage' }],
      ground: [2, 2],
    };
    const ir = readable(Ix, 'A');
    return {
      title: 'Knooppuntspanning met fasoren',
      circuit: { kind: 'grid', ...circuit },
      steps,
      asks: [
        ...phasorAsks('Bepaal de knooppuntspanning V<sub>1</sub>.', 'V<sub>1</sub>', '\\mathbf{V}_1', V, 'V', []),
        ...phasorAsks(`Bepaal de stroom I<sub>x</sub> door de ${shunt.z.im > 0 ? 'spoel' : 'condensator'} in het midden (naar beneden).`, 'I<sub>x</sub>', '\\mathbf{I}_x', Ix, 'A', [
          `${d`\mathbf{I}_x = \frac{\mathbf{V}_1}{${jTex(shunt.z)}} = \frac{${polarTex(V)}}{${polarTex(shunt.z)}} = ${polarTex(ir.z, ir.unit)}`}`,
        ]),
      ],
      solution: diagramSolution(vv('V_1', V), iv('I_x', Ix)),
    };
  }
}

export function generateAcSeries(streak = 0): Problem {
  return toProblem('ac-series', 'ac', series(difficultyLevel(streak, 'ac-series')));
}

export function generateAcParallel(streak = 0): Problem {
  return toProblem('ac-parallel', 'ac', parallelCircuit(difficultyLevel(streak, 'ac-parallel')));
}

export function generateAcNode(streak = 0): Problem {
  return toProblem('ac-node', 'ac', nodeVoltage(difficultyLevel(streak, 'ac-node')));
}
