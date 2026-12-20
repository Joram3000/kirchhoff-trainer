import type { PhasorSpec } from '../types';
import { richParts } from './grid';

/** Length in px of the longest voltage (or power) phasor; currents have their own, shorter scale. */
const LONG = 118;
const LONG_CURRENT = 78;
const PAD = 12;
const MIN_WIDTH = 380;
const CHAR_W = 7.3;
const SUB_W = 5.5;

type Tone = 'voltage' | 'current' | 'neutral';

export interface PlacedPhasor {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: Tone;
  label: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' };
}

export interface PhasorLayout {
  viewBox: string;
  axes: [number, number, number, number][];
  axisLabels: { x: number; y: number; text: string }[];
  phasors: PlacedPhasor[];
  arcs: { d: string; x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' }[];
}

const width = (s: string) => richParts(s).reduce((w, p) => w + p.text.length * (p.sub ? SUB_W : CHAR_W), 0);
const rad = (deg: number) => (deg * Math.PI) / 180;

type Anchor = 'start' | 'middle' | 'end';
type Box = [number, number, number, number];

const boxOf = (x: number, y: number, text: string, anchor: Anchor): Box => {
  const w = width(text);
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  // A subscript hangs below the line.
  return [x0, y - 11, x0 + w, y + (richParts(text).some((p) => p.sub) ? 8 : 4)];
};

/** How many px of the line run through the box. */
function inside([x1, y1, x2, y2]: Box, [bx0, by0, bx1, by1]: Box): number {
  let t0 = 0;
  let t1 = 1;
  for (const [p, dp, lo, hi] of [[x1, x2 - x1, bx0, bx1], [y1, y2 - y1, by0, by1]]) {
    if (Math.abs(dp) < 1e-9) {
      if (p <= lo || p >= hi) return 0;
      continue;
    }
    const [a, b] = [(lo - p) / dp, (hi - p) / dp];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return Math.max(0, t1 - t0) * Math.hypot(x2 - x1, y2 - y1);
}

const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Lays a phasor diagram out around the origin: the real axis to the right, the imaginary axis up. */
export function layoutPhasors(spec: PhasorSpec): PhasorLayout {
  const longest = (current: boolean) =>
    Math.max(1e-12, ...spec.phasors.filter((p) => (p.tone === 'current') === current).map((p) => Math.hypot(...p.to)));
  const hasOther = spec.phasors.some((p) => p.tone !== 'current');
  const unit = { other: LONG / longest(false), current: (hasOther ? LONG_CURRENT : LONG) / longest(true) };

  const arrows = spec.phasors.map((p) => {
    const k = p.tone === 'current' ? unit.current : unit.other;
    const [fx, fy] = p.from ?? [0, 0];
    return { p, x1: fx * k, y1: -fy * k, x2: p.to[0] * k, y2: -p.to[1] * k };
  });

  const boxes: [number, number, number, number][] = [];
  const placed: Box[] = [];
  const textBox = (x: number, y: number, text: string, anchor: Anchor) => {
    const b = boxOf(x, y, text, anchor);
    placed.push(b);
    boxes.push(b);
  };
  /** How much a label there would collide; `gap` is the clearance it keeps from the arrows. */
  const clash = (b: Box, gap = 0) =>
    arrows.reduce((s, a) => s + 3 * inside([a.x1, a.y1, a.x2, a.y2], [b[0] - gap, b[1] - gap, b[2] + gap, b[3] + gap]), 0) +
    (spec.axes === false ? 0 : inside([-400, 0, 400, 0], b) + inside([0, -400, 0, 400], b)) +
    placed.reduce((s, p) => s + 2 * shared(p, b), 0);

  const phasors: PlacedPhasor[] = arrows.map((a, i) => {
    const len = Math.hypot(a.x2 - a.x1, a.y2 - a.y1) || 1;
    const ux = (a.x2 - a.x1) / len;
    const uy = (a.y2 - a.y1) / len;
    let lx: number;
    let ly: number;
    if (a.p.labelAt === 'side') {
      // Halfway the arrow, on its right-hand side as seen from the tail unless `flip` says otherwise.
      const s = a.p.flip ? -1 : 1;
      lx = -uy * s;
      ly = ux * s;
      const x = (a.x1 + a.x2) / 2 + lx * 10;
      const y = (a.y1 + a.y2) / 2 + ly * 12 + 4;
      const anchor = Math.abs(lx) < 0.35 ? 'middle' : lx > 0 ? 'start' : 'end';
      boxes.push([Math.min(a.x1, a.x2), Math.min(a.y1, a.y2), Math.max(a.x1, a.x2), Math.max(a.y1, a.y2)]);
      textBox(x, y, a.p.label, anchor);
      return { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, tone: a.p.tone, label: { x, y, text: a.p.label, anchor } };
    }
    // A shorter arrow on top of a longer one gets its label beside the line instead of on it.
    const covered = arrows.some((b, j) => {
      const lb = Math.hypot(b.x2, b.y2);
      return j !== i && lb > len + 1 && (b.x2 * ux + b.y2 * uy) / lb > 0.99;
    });
    const onAxis = Math.abs(ux) > 0.9999 || Math.abs(uy) > 0.9999;
    lx = a.x2 + ux * 9;
    ly = a.y2 + uy * 9 + 4;
    let anchor: 'start' | 'middle' | 'end' = Math.abs(ux) < 0.2 ? 'middle' : ux > 0 ? 'start' : 'end';
    if (Math.abs(ux) < 0.2) ly += uy > 0 ? 8 : -2;
    if (covered && !onAxis) {
      // Beside the line, on the side away from the axis it is closest to, where there is the most room.
      const steep = Math.abs(uy) > 0.85;
      const s = Math.sign(ux) * Math.sign(uy) * (steep ? -1 : 1);
      lx = a.x2 * 0.6 - uy * s * 10;
      ly = a.y2 * 0.6 + ux * s * 12 + 4;
      anchor = -uy * s > 0 ? 'start' : 'end';
    } else if (onAxis) {
      if (Math.abs(ux) > Math.abs(uy)) {
        // A label wider than its arrow would run through the imaginary axis: start it just past that.
        const short = width(a.p.label) / 2 > Math.abs(a.x2) - 6;
        lx = short ? Math.sign(ux) * 6 : a.x2;
        ly = a.y2 - 12;
        anchor = short ? (ux > 0 ? 'start' : 'end') : 'middle';
      } else {
        lx = a.x2 + 9;
        ly = a.y2 + 6;
        anchor = 'start';
      }
    }
    // Still on a line or another label: take the free spot nearest to the tip, if there is a better one.
    let best = clash(boxOf(lx, ly, a.p.label, anchor), 3);
    if (best > 2) {
      for (const t of [1, 0.8, 0.6, 0.4]) {
        for (const gap of [10, 16, 24]) {
          for (let k = 0; k < 12; k++) {
            const [cx, cy] = [Math.cos(rad(30 * k)), Math.sin(rad(30 * k))];
            const spot: Anchor = Math.abs(cx) < 0.35 ? 'middle' : cx > 0 ? 'start' : 'end';
            const [x, y] = [a.x2 * t + cx * gap, a.y2 * t + cy * gap + 4];
            const cost = clash(boxOf(x, y, a.p.label, spot), 4) + (1 - t) * 2 + gap / 10;
            if (cost < best) {
              best = cost;
              [lx, ly, anchor] = [x, y, spot];
            }
          }
        }
      }
    }
    boxes.push([Math.min(a.x1, a.x2), Math.min(a.y1, a.y2), Math.max(a.x1, a.x2), Math.max(a.y1, a.y2)]);
    textBox(lx, ly, a.p.label, anchor);
    return { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, tone: a.p.tone, label: { x: lx, y: ly, text: a.p.label, anchor } };
  });

  const arcs = (spec.arcs ?? []).map(({ from, to, r, label }) => {
    const p = (deg: number, rr: number) => [rr * Math.cos(rad(deg)), -rr * Math.sin(rad(deg))];
    const [ax, ay] = p(from, r);
    const [bx, by] = p(to, r);
    const mid = (from + to) / 2;
    const [tx, ty] = p(mid, r + 7);
    const c = Math.cos(rad(mid));
    const anchor: 'start' | 'middle' | 'end' = Math.abs(c) < 0.35 ? 'middle' : c > 0 ? 'start' : 'end';
    textBox(tx, ty + 4, label, anchor);
    return { d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} A ${r} ${r} 0 0 ${to > from ? 0 : 1} ${bx.toFixed(1)} ${by.toFixed(1)}`, x: tx, y: ty + 4, text: label, anchor };
  });

  const x0 = Math.min(-24, ...boxes.map((b) => b[0]));
  const x1 = Math.max(24, ...boxes.map((b) => b[2]));
  const y0 = Math.min(-24, ...boxes.map((b) => b[1]));
  const y1 = Math.max(24, ...boxes.map((b) => b[3]));
  const axes: PhasorLayout['axes'] = spec.axes === false ? [] : [
    [x0 - 4, 0, x1 + 8, 0],
    [0, y1 + 4, 0, y0 - 8],
  ];
  const axisLabels = spec.axes === false ? [] : [
    { x: x1 + 12, y: 4, text: 'Re' },
    { x: 0, y: y0 - 14, text: 'Im' },
  ];

  let left = x0 - PAD;
  let w = x1 - x0 + 2 * PAD + (spec.axes === false ? 0 : 22);
  const top = y0 - PAD - (spec.axes === false ? 0 : 18);
  if (w < MIN_WIDTH) {
    left -= (MIN_WIDTH - w) / 2;
    w = MIN_WIDTH;
  }
  return { viewBox: [left, top, w, y1 - top + PAD].map((v) => v.toFixed(1)).join(' '), axes, axisLabels, phasors, arcs };
}
