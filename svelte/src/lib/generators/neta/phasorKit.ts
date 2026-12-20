import type { GridElement, GridSpec, PhasorSpec, Pt, SolutionFigure } from '../../types';
import { unitTex } from '../../utils/tex';
import { deg, mag, times, type Cx } from '../../utils/complex';
import { clean, n } from './common';

/** TeX and figures for phasors and impedances, shared by the §5.2–5.6 generators and the homework. */

/** "7{,}071\angle{-45^\circ}", with the unit if given. */
export function polarTex(z: Cx, unit = ''): string {
  return `${n(mag(z))}\\angle{${n(deg(z))}^\\circ}${unit ? `\\,${unitTex(unit)}` : ''}`;
}

/** "100 + j50"; leaves out a zero part. */
export function rectTex(z: Cx, unit = ''): string {
  const re = clean(Math.abs(z.re) < 1e-9 ? 0 : z.re);
  const im = clean(Math.abs(z.im) < 1e-9 ? 0 : z.im);
  const u = unit ? `\\,${unitTex(unit)}` : '';
  if (im === 0) return n(re) + u;
  const j = `j${n(Math.abs(im))}`;
  if (re === 0) return (im < 0 ? '-' : '') + j + u;
  const body = `${n(re)} ${im < 0 ? '-' : '+'} ${j}`;
  return unit ? `(${body})${u}` : body;
}

/** A phasor in thousandths: A → mA. */
export const milli = (z: Cx): Cx => times(z, 1000);

// ── Figures ──

type Tone = PhasorSpec['phasors'][number]['tone'];
const vec = (tone: Tone) => (label: string, z: Cx) => ({ label, to: [clean(z.re), clean(z.im)] as Pt, tone });
/** A voltage / current arrow for a phasor diagram. */
export const vv = vec('voltage');
export const iv = vec('current');

export function diagram(phasors: PhasorSpec['phasors'], arcs?: PhasorSpec['arcs']): { kind: 'phasor' } & PhasorSpec {
  return { kind: 'phasor', phasors, arcs };
}

export const diagramSolution = (...phasors: PhasorSpec['phasors']): SolutionFigure => ({
  caption: new Set(phasors.map((p) => p.tone)).size > 1 ? 'fasordiagram (spanning en stroom elk op eigen schaal)' : 'fasordiagram',
  circuit: diagram(phasors),
});

/** The power triangle: P along the bottom, Q up (inductive) or down (capacitive), S as the hypotenuse. */
export function powerTriangle(P: number, Q: number, labels = { P: 'P', Q: 'Q', S: 'S' }): SolutionFigure {
  const up = Q > 0;
  const theta = (Math.atan2(Q, P) * 180) / Math.PI;
  return {
    caption: 'vermogensdriehoek',
    circuit: {
      kind: 'phasor',
      axes: false,
      phasors: [
        { label: labels.P, to: [P, 0], tone: 'neutral', labelAt: 'side', flip: !up },
        { label: labels.Q, from: [P, 0], to: [P, Q], tone: 'neutral', labelAt: 'side', flip: !up },
        { label: labels.S, to: [P, Q], tone: 'neutral', labelAt: 'side', flip: up },
      ],
      // A tall, narrow triangle gets a smaller arc, so θ stays inside it.
      arcs: [{ from: 0, to: theta, r: Math.min(34, 70 * Math.cos((theta * Math.PI) / 180)), label: 'θ' }],
    },
  };
}

/** A source's label on two lines left of it, e.g. "v_s(t) =" above "10 cos(500t)". */
export const leftLabel = (x: number, y: number, a: string, b: string) => [
  { at: [x - 0.38, y - 0.13] as Pt, text: a, anchor: 'end' as const },
  { at: [x - 0.38, y + 0.13] as Pt, text: b, anchor: 'end' as const },
];

type Part = { kind: 'R' | 'L' | 'C'; label: string };

/** Source, one element on top and one on the right: the series circuits of Figures P5.41 and P5.45. */
export function seriesLoop(source: [string, string], top: Part & { v: string }, right: Part & { v: string }): GridSpec {
  return {
    wires: [[[0, 2], [2.9, 2]]],
    elements: [
      { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
      { kind: top.kind, from: [0, 0], to: [2.9, 0], label: top.label, polarity: { plus: 'from', label: top.v, side: 'below' } } as GridElement,
      { kind: right.kind, from: [2.9, 0], to: [2.9, 2], label: right.label, polarity: { plus: 'from', label: right.v, side: 'left' } } as GridElement,
    ],
    arrows: [{ at: [0.45, 0], dir: 'right', label: 'i', side: 'above' }],
    texts: leftLabel(0, 1, ...source),
  };
}

/** A current source with elements in parallel, each with its current arrow: Figures P5.48 and P5.49. */
export function parallelBank(source: [string, string], parts: (Part & { i: string })[]): GridSpec {
  const x = (k: number) => 1.6 + k * 1.55;
  const end = x(parts.length - 1);
  return {
    wires: [
      [[0, 0], [end, 0]],
      [[0, 2], [end, 2]],
    ],
    elements: [
      { kind: 'I', from: [0, 2], to: [0, 0], toward: 'to' },
      ...parts.map((p, k) => ({
        kind: p.kind, from: [x(k), 0] as Pt, to: [x(k), 2] as Pt, label: p.label, current: { label: p.i, toward: 'to' as const, side: 'left' as const },
      }) as GridElement),
    ],
    dots: parts.slice(0, -1).flatMap((_, k): Pt[] => [[x(k), 0], [x(k), 2]]),
    texts: [
      ...leftLabel(0, 1, ...source),
      { at: [0.68, 0.5], text: '+', style: 'sign' },
      { at: [0.68, 1], text: 'v' },
      { at: [0.68, 1.5], text: '−', style: 'sign' },
    ],
  };
}

/** Thévenin and Norton equivalents drawn out, as an answer to "draw the equivalent circuits". */
export function equivalents(vt: string, zt: string, isc: string, resistive = false): SolutionFigure[] {
  const z = (from: Pt, to: Pt) =>
    (resistive ? { kind: 'R', from, to, label: zt } : { kind: 'box', name: 'Z', from, to, label: zt }) as GridElement;
  return [
    {
      caption: 'Thévenin-equivalent',
      circuit: { kind: 'grid',
        wires: [[[0, 1.7], [2.4, 1.7]]],
        elements: [{ kind: 'V', from: [0, 1.7], to: [0, 0], plus: 'to', label: vt, side: 'left' }, z([0, 0], [2.4, 0])],
        terminals: [{ at: [2.4, 0], label: 'a' }, { at: [2.4, 1.7], label: 'b' }],
      },
    },
    {
      caption: 'Norton-equivalent',
      circuit: { kind: 'grid',
        wires: [[[0, 0], [1.2, 0], [3.2, 0]], [[0, 1.7], [3.2, 1.7]]],
        elements: [{ kind: 'I', from: [0, 1.7], to: [0, 0], toward: 'to', label: isc, side: 'left' }, z([1.2, 0], [1.2, 1.7])],
        dots: [[1.2, 0], [1.2, 1.7]],
        terminals: [{ at: [3.2, 0], label: 'a' }, { at: [3.2, 1.7], label: 'b' }],
      },
    },
  ];
}
