/**
 * The capacitor as a bucket with straight walls, filled by a pump at the bottom:
 *
 *   water volume  ↔ charge q (µC)       pump flow     ↔ current i (mA)
 *   water height  ↔ voltage v (V)       rising speed  ↔ dv/dt (V/ms)
 *   bottom area   ↔ capacitance C (µF)  volume = bottom × height  ↔  q = C·v
 *
 * The units are chosen so they fit together without powers of ten:
 * µF · V = µC, µC / µF = V, µF · V/ms = mA, mA · ms = µC, µF · V² = µJ, V · mA = mW.
 */

/** Height of the rim: above this the bucket overflows (for a real capacitor: breakdown). */
export const VMAX = 20;
/** Length of an example, in ms; draining or pumping on makes a run longer. */
export const T_END = 10;
/** Length of the alternating-current example, in ms: two periods at 100 Hz. Each "go on" adds as much, up to AC_MAX. */
export const AC_END = 20;
export const AC_MAX = 60;
/** The bucket of the alternating-current example runs from −AC_LEVEL to +AC_LEVEL volt around its zero mark. */
export const AC_LEVEL = VMAX / 2;
/** Time step of a precomputed run, in ms. Breakpoints lie on whole ms, so the trapezoid rule is exact between them. */
const DT = 0.01;

export interface Sample {
  /** ms */
  t: number;
  /** mA, what actually flows (0 while the pump is stopped at a full or empty bucket) */
  i: number;
  /** V */
  v: number;
  /** Part of a smooth curve: interpolate i instead of treating a big step as a jump. */
  smooth?: boolean;
}

export interface BucketProgram {
  id: string;
  title: string;
  /**
   * What is given, as in the exercises: 'i' — the pump's flow i(t), find v;
   * 'v' — the water level v(t), find what the pump must do; 'hand' — you pump yourself.
   */
  given: 'i' | 'v' | 'hand';
  /** Starting capacitance in µF. */
  C: number;
  /** Starting level in V (for 'v' the program's first point). */
  v0: number;
  /** Breakpoints [t ms, value] of a piecewise-linear i(t) in mA or v(t) in V; a jump is two points at the same t. */
  points?: [number, number][];
  /** Instead of points: v(t) = Vm·sin(2πft), Vm in V and f in Hz (starting values). */
  wave?: { Vm: number; f: number };
  /** What to look at, and something to try. HTML. */
  look: string;
}

export const BUCKET_PROGRAMS: BucketProgram[] = [
  {
    id: 'const',
    title: 'Constante stroom',
    given: 'i',
    C: 4,
    v0: 0,
    points: [
      [0, 3],
      [10, 3],
    ],
    look:
      'De pomp duwt elke milliseconde even veel water erin, dus het water stijgt steeds even snel: <b>v wordt een rechte lijn</b> met helling i/C. <b>Probeer:</b> maak de emmer twee keer zo breed (C = 8 µF). Dezelfde stroom, maar hoe snel stijgt het water nu?',
  },
  {
    id: 'drain',
    title: 'Leeglopen (ontladen)',
    given: 'i',
    C: 4,
    v0: 10,
    points: [
      [0, -5],
      [10, -5],
    ],
    look:
      'De stroom is <b>negatief</b>: de pomp haalt elke milliseconde even veel water weg, dus v daalt in een rechte lijn tot de emmer leeg is. Dat duurt <b>Δt = C·v(0)/I</b>: al het water, gedeeld door hoeveel er per ms uit gaat. Het vermogen is nu ook negatief: de condensator <b>geeft zijn energie terug</b>. <b>Probeer:</b> verander C of v(0). Wanneer is de emmer eerder leeg?',
  },
  {
    id: 'block',
    title: 'Blokstroom (v uit de i-grafiek)',
    given: 'i',
    C: 2,
    v0: 2,
    points: [
      [0, 4],
      [4, 4],
      [4, 0],
      [6, 0],
      [6, -2],
      [10, -2],
    ],
    look:
      'Zoals in de opgaven "v uit de i-grafiek". Er zit al water in: de <b>beginspanning</b> is 2 V. Tussen 4 en 6 ms staat de pomp stil (i = 0), dus de waterstand blijft gelijk. Daarna loopt er water uit (negatieve stroom), dus v daalt. <b>Kijk:</b> het oppervlak onder de i-grafiek is het bijgepompte water Δq, en Δq / C is hoeveel v verandert.',
  },
  {
    id: 'ramp',
    title: 'Oplopende stroom',
    given: 'i',
    C: 4,
    v0: 1,
    points: [
      [0, 0],
      [6, 6],
      [10, 0],
    ],
    look:
      'De pompstroom neemt eerst toe en daarna af. Het water stijgt eerst <b>steeds sneller</b>, daarna steeds langzamer, maar het blijft stijgen zolang i &gt; 0. De <b>helling</b> van v volgt dus de <b>hoogte</b> van i. Het hoogste punt van v ligt waar i weer 0 wordt, niet waar i het grootst is.',
  },
  {
    id: 'vgiven',
    title: 'Gegeven v(t): wat doet de stroom?',
    given: 'v',
    C: 3,
    v0: 0,
    points: [
      [0, 0],
      [4, 12],
      [6, 12],
      [10, 4],
    ],
    look:
      'Zoals in de opgaven "i = C·dv/dt": nu ligt de waterstand vast en moet de pomp zich aanpassen. Een recht stuk in v geeft een <b>constante</b> stroom, een vlak stuk geeft i = 0 en een dalend stuk een negatieve stroom. <b>Probeer:</b> maak C groter. De v-grafiek blijft precies gelijk, maar de pomp moet harder werken.',
  },
  {
    id: 'ac',
    title: 'Wisselstroom (sinus)',
    given: 'v',
    C: 4,
    v0: 0,
    wave: { Vm: 8, f: 100 },
    look:
      'De pomp duwt heen en weer. De emmer is nu bij 0 V <b>halfvol</b>: dat is het nulpeil. Boven het nulpeil is v positief, eronder negatief. <b>Kijk:</b> op het hoogste punt staat het water even stil, dus daar is i = 0. Bij het nulpeil beweegt het water het snelst, dus daar is de stroom het grootst. Daarom <b>loopt i een kwart periode (90°) voor op v</b>. <b>Probeer:</b> maak f of C twee keer zo groot. Wat doet de stroom?',
  },
  {
    id: 'hand',
    title: 'Zelf pompen',
    given: 'hand',
    C: 4,
    v0: 0,
    look:
      'Start de tijd en sleep de pompschuif. Hoe harder je pompt, hoe steiler v stijgt. Zet de pomp op 0 en de waterstand (en dus de spanning) blijft staan: een condensator <b>houdt zijn spanning vast</b>. Negatief pompen laat de emmer leeglopen.',
  },
];

/**
 * The constant current (mA, a multiple of 0,5) that empties a bucket at level v
 * in at most 8 ms.
 */
export const drainCurrent = (C: number, v: number) => Math.max(0.5, Math.ceil((C * v) / 8 / 0.5 - 1e-9) * 0.5);

/** Value of a piecewise-linear function; at a jump the later piece counts. */
export function at(points: [number, number][], t: number): number {
  if (t <= points[0][0]) return points[0][1];
  for (let k = points.length - 1; k > 0; k--) {
    const [t0, y0] = points[k - 1];
    const [t1, y1] = points[k];
    if (t >= t0 && t <= t1 && t1 > t0) {
      if (t === t1 && k < points.length - 1 && points[k + 1][0] === t1) continue;
      return y0 + ((y1 - y0) * (t - t0)) / (t1 - t0);
    }
  }
  return points[points.length - 1][1];
}

/** Slope of a piecewise-linear function at t, taking the piece that starts at or before t. */
export function slope(points: [number, number][], t: number): number {
  for (let k = 1; k < points.length; k++) {
    const [t0, y0] = points[k - 1];
    const [t1, y1] = points[k];
    if (t1 > t0 && t >= t0 && (t < t1 || (k === points.length - 1 && t <= t1))) return (y1 - y0) / (t1 - t0);
  }
  return 0;
}

/**
 * One step of the bucket: the level after `dt` ms of flow `i`. The pump stops
 * at the rim and at the bottom, so the current that actually flows always
 * matches the level (i = C·dv/dt holds for the recorded samples).
 */
export function step(v: number, i: number, C: number, dt: number): { v: number; i: number } {
  const next = v + (i * dt) / C;
  if (next > VMAX) return { v: VMAX, i: dt > 0 ? ((VMAX - v) * C) / dt : 0 };
  if (next < 0) return { v: 0, i: dt > 0 ? (-v * C) / dt : 0 };
  return { v: next, i };
}

/** The whole run of a program (not for 'hand', which is recorded live). */
export function simulate(p: BucketProgram, C: number, v0: number): Sample[] {
  const pts = p.points!;
  const n = Math.round(T_END / DT);
  const out: Sample[] = [];
  if (p.given === 'v') {
    for (let k = 0; k <= n; k++) {
      const t = k * DT;
      out.push({ t, v: at(pts, t), i: C * slope(pts, t) });
    }
    return out;
  }
  let v = v0;
  out.push({ t: 0, i: at(pts, 0), v });
  for (let k = 1; k <= n; k++) {
    const t0 = (k - 1) * DT;
    const t = k * DT;
    // Trapezoid on the requested flow: exact for a linear piece. The right-hand value of the
    // previous step is used at a jump, so a block keeps its full height.
    const want = (at(pts, t0 + 1e-9) + at(pts, t - 1e-9)) / 2;
    const r = step(v, want, C, DT);
    v = r.v;
    const iNow = at(pts, t);
    const stopped = (v >= VMAX && iNow > 0) || (v <= 0 && iNow < 0);
    out.push({ t, i: stopped ? 0 : iNow, v });
  }
  return out;
}

/** Angular frequency in rad/ms of f in Hz. */
export const omega = (f: number) => (2 * Math.PI * f) / 1000;

/** v = Vm·sin(ωt) across the capacitor, with the current i = C·dv/dt = ωC·Vm·cos(ωt) the pump must deliver. */
export function simulateAC(C: number, Vm: number, f: number, tEnd: number): Sample[] {
  const om = omega(f);
  const n = Math.round(tEnd / 0.05);
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = (tEnd * k) / n;
    return { t, v: Vm * Math.sin(om * t), i: om * C * Vm * Math.cos(om * t), smooth: true };
  });
}

/**
 * The run up to t0, followed by emptying the bucket with a constant current:
 * one continuous timeline. Ends just after the bucket is empty.
 */
export function drainFrom(samples: Sample[], t0: number, C: number): { samples: Sample[]; I: number; tEmpty: number; tEnd: number } {
  const start = sampleAt(samples, t0);
  const I = drainCurrent(C, start.v);
  const span = (C * start.v) / I;
  const tEmpty = t0 + span;
  const tEnd = Math.max(T_END, Math.ceil(tEmpty + 0.5));
  const n = Math.max(1, Math.ceil(span / 0.05));
  const tail = Array.from({ length: n + 1 }, (_, k) => ({ t: t0 + span * (k / n), i: -I, v: start.v * (1 - k / n) }));
  return {
    samples: [...samples.filter((s) => s.t < t0), start, ...tail, { t: tEmpty, i: 0, v: 0 }, { t: tEnd, i: 0, v: 0 }],
    I,
    tEmpty,
    tEnd,
  };
}

/** Interpolated state at time t in a run (samples sorted by t). */
export function sampleAt(samples: Sample[], t: number): Sample {
  if (samples.length === 0) return { t: 0, i: 0, v: 0 };
  if (t <= samples[0].t) return samples[0];
  const last = samples[samples.length - 1];
  if (t >= last.t) return last;
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  // The current is a step at jumps, so it follows the earlier sample instead of a slanted line.
  return { t, v: a.v + (b.v - a.v) * f, i: !a.smooth && Math.abs(b.i - a.i) > 0.5 ? a.i : a.i + (b.i - a.i) * f };
}

/** Rising speed dv/dt = i/C in V/ms. */
export const riseRate = (i: number, C: number) => i / C;
/** Stored energy w = ½·C·v² in µJ. */
export const energy = (C: number, v: number) => 0.5 * C * v * v;

/** Equivalent capacitances. */
export const parallelC = (...c: number[]) => c.reduce((a, b) => a + b, 0);
export const seriesC = (...c: number[]) => 1 / c.reduce((a, b) => a + 1 / b, 0);

/** Which formula (and so which part of the bucket and the graphs) is in focus. */
export type Focus = 'q' | 'rate' | 'int' | 'w' | 'p';
