import type { WaveSpec } from '../types';
import { fmtSig } from '../utils/format';
import { layoutGrid, type GridLayout } from './grid';

/** Width of the plotting area; with the margins a lone plot is as wide as the fixed diagrams (380). */
const PLOT_W = 310;
/** Narrower next to a circuit, so the whole figure doesn't shrink its text too much. */
const PLOT_W_WITH_FIGURE = 250;
/** Room left of the plot for the value labels. */
const LEFT = 46;
const RIGHT = 14;
const PAD = 10;
/** Space above a panel for its quantity label. */
const LABEL_H = 22;
const PANEL_H_SINGLE = 165;
const PANEL_H_STACKED = 92;
/** Room under the last panel for the time labels. */
const BOTTOM = 30;
const FIG_GAP = 18;
/** Extra row above the plots for the labels of marked moments (t = 2,5; t_max). */
const MARK_H = 16;
/** Value labels closer than this (px) to an already placed one are left out; their grid line stays. */
const TICK_GAP = 12;

export interface PlacedPanel {
  top: number;
  height: number;
  label: { x: number; y: number; text: string };
  path: string;
  /** Pixel y of the value 0, if it lies in range. */
  zeroY: number | null;
  yTicks: { y: number; text: string }[];
  level: { y: number; text: string } | null;
}

export interface WaveLayout {
  viewBox: string;
  x0: number;
  x1: number;
  figure: { layout: GridLayout; dx: number; dy: number } | null;
  panels: PlacedPanel[];
  tTicks: { x: number; text: string }[];
  /** Baseline of the time labels. */
  tickY: number;
  tLabel: { x: number; y: number; text: string };
  marks: { x: number; y0: number; y1: number; text: string | null; textY: number }[];
}

/** Keeps every grid line but drops labels that would overlap: zero first, then the largest values. */
function thinTicks(ticks: { value: number; y: number; text: string }[]): { y: number; text: string }[] {
  const order = [...ticks].sort((a, b) => (a.value === 0 ? -1 : b.value === 0 ? 1 : Math.abs(b.value) - Math.abs(a.value)));
  const placed: number[] = [];
  const keep = new Set<number>();
  for (const t of order) {
    if (placed.every((y) => Math.abs(y - t.y) >= TICK_GAP)) {
      placed.push(t.y);
      keep.add(t.y);
    }
  }
  return ticks.map((t) => ({ y: t.y, text: keep.has(t.y) ? t.text : '' }));
}

/** Tick text: Dutch decimal comma and a real minus sign. */
export function tickText(n: number): string {
  return fmtSig(n, 4).replace('-', '−');
}

export function layoutWave(spec: WaveSpec): WaveLayout {
  const fig = spec.figure ? layoutGrid(spec.figure, 0) : null;
  const [fx0, fy0, fw, fh] = fig ? fig.viewBox.split(' ').map(Number) : [0, 0, 0, 0];

  const plotW = fig ? PLOT_W_WITH_FIGURE : PLOT_W;
  const x0 = PAD + (fig ? fw + FIG_GAP : 0) + LEFT;
  const x1 = x0 + plotW;
  const [t0, t1] = spec.tRange;
  const tx = (t: number) => x0 + ((t - t0) / (t1 - t0)) * plotW;

  const height = spec.panels.length === 1 ? PANEL_H_SINGLE : PANEL_H_STACKED;
  const markRow = (spec.marks ?? []).some((m) => m.label) ? MARK_H : 0;
  let top = PAD + markRow + LABEL_H;
  const panels: PlacedPanel[] = spec.panels.map((p) => {
    const values = [0, ...p.yTicks, ...p.points.map(([, y]) => y), ...(p.level ? [p.level.y] : [])];
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const span = hi - lo || 1;
    // A little headroom so peaks and troughs don't touch the panel edges.
    const ymin = lo - span * 0.1;
    const ymax = hi + span * 0.1;
    const py = (y: number) => top + ((ymax - y) / (ymax - ymin)) * height;

    const path = p.points.map(([t, y], i) => `${i === 0 ? 'M' : 'L'} ${tx(t).toFixed(1)} ${py(y).toFixed(1)}`).join(' ');
    const placed: PlacedPanel = {
      top,
      height,
      label: { x: x0 - LEFT + 2, y: top - 9, text: p.label },
      path,
      zeroY: py(0),
      yTicks: thinTicks(p.yTicks.map((y, i) => ({ value: y, y: py(y), text: p.yTickLabels?.[i] ?? tickText(y) }))),
      level: p.level ? { y: py(p.level.y), text: p.level.label } : null,
    };
    top += height + LABEL_H + 8;
    return placed;
  });

  const last = panels[panels.length - 1];
  const plotsBottom = last.top + last.height;
  const tickY = plotsBottom + 16;
  const tTicks = spec.tTicks.map((t, i) => ({ x: tx(t), text: spec.tTickLabels?.[i] ?? tickText(t) }));
  const marks = (spec.marks ?? []).map((m) => ({ x: tx(m.t), y0: panels[0].top - 4, y1: plotsBottom, text: m.label ?? null, textY: PAD + 10 }));

  const plotsTop = PAD;
  const totalH = plotsBottom + BOTTOM;
  const figure = fig
    ? {
        layout: fig,
        dx: PAD - fx0,
        dy: plotsTop + Math.max(0, (totalH - plotsTop - fh) / 2) - fy0,
      }
    : null;
  const width = x1 + RIGHT;
  const heightAll = Math.max(totalH, fig ? fh + 2 * PAD : 0);

  return {
    viewBox: `0 0 ${width.toFixed(1)} ${heightAll.toFixed(1)}`,
    x0,
    x1,
    figure,
    panels,
    tTicks,
    tickY,
    tLabel: { x: x1 + RIGHT - 2, y: tickY + 12, text: spec.tLabel },
    marks,
  };
}
