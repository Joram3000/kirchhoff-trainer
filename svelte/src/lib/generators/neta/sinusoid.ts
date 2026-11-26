import type { Problem, WavePanel, WaveSpec } from '../../types';
import { pick } from '../../utils/random';
import { d, m } from '../../utils/tex';
import { type Ask, type Scenario, toProblem, n, nu, boxed, tx, scaled, normDeg, clean, niceTicks, acResistorFigure } from './common';

/**
 * Sinusoidal currents and voltages (Hambley 5.1, P5.3–P5.9):
 * x(t) = X_m cos(ωt + θ), ω = 2πf = 2π/T, sin z = cos(z − 90°),
 * X_rms = X_m/√2, P = V_rms²/R = I_rms²·R.
 */

const SQRT2 = Math.SQRT2;
const isNice = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

/** "1000\pi t + 30^\circ" — the argument as written in the book (ω t in rad, phase in degrees). */
function argTex(k: number, phase: number): string {
  const wt = `${k}\\pi t`;
  if (phase === 0) return wt;
  return `${wt} ${phase > 0 ? '+' : '-'} ${Math.abs(phase)}^\\circ`;
}

function sineTex(q: 'v' | 'i', Xm: number, fn: 'sin' | 'cos', k: number, phase: number): string {
  return `${q}(t) = ${n(Xm)}\\${fn}(${argTex(k, phase)})\\,\\mathrm{${q === 'v' ? 'V' : 'A'}}`;
}

/** Samples X_m cos(ωt + θ) with t in ms. */
export function cosine(Xm: number, omega: number, theta: number, endMs: number, count = 200): [number, number][] {
  return Array.from({ length: count + 1 }, (_, j): [number, number] => {
    const t = (endMs * j) / count;
    return [clean(t), clean(Xm * Math.cos(omega * t * 1e-3 + (theta * Math.PI) / 180))];
  });
}

/** First positive peak at t ≥ 0, as a fraction of the period: ωt + θ = 0 or 360°. */
function peakFraction(theta: number): number {
  return theta <= 0 ? -theta / 360 : (360 - theta) / 360;
}

/** Rewriting sin as cos, with the angle brought back into (−180°, 180°]. */
function toCosineStep(q: 'v' | 'i', Xm: number, k: number, phi: number, theta: number): string {
  const raw = phi - 90;
  const wrap = raw !== theta ? ` Een hoek van ${raw}° is hetzelfde als ${raw}° + 360° = ${theta}°.` : '';
  return `Schrijf de sinus als cosinus met ${m`\sin z = \cos(z - 90^\circ)`}:${d`\begin{aligned} ${q}(t) &= ${n(Xm)}\cos(${k}\pi t ${phi >= 0 ? '+' : '-'} ${Math.abs(phi)}^\circ - 90^\circ) \\ &= ${n(Xm)}\cos(${argTex(k, theta)}) \end{aligned}`}${wrap}`;
}

// ── 5.1 · reading a sinusoid ────────────────────────────────────────

function readSine(): Scenario {
  const Vm = pick([5, 10, 12, 15, 20, 50, 100, 150, 170, 200, 311, 325]);
  const k = pick([100, 120, 200, 400, 500, 1000, 2000, 4000]);
  const fn = pick(['sin', 'sin', 'cos'] as const);
  const phi = pick([-135, -120, -90, -60, -45, -30, 0, 15, 30, 45, 60, 90, 120, 135, 150]);
  const theta = normDeg(fn === 'sin' ? phi - 90 : phi);
  const omega = k * Math.PI;
  const f = k / 2;
  const Tms = 2000 / k;
  const R = pick([10, 20, 25, 50, 100]);
  const Vrms = Vm / SQRT2;
  const P = (Vrms * Vrms) / R;
  const expr = sineTex('v', Vm, fn, k, phi);
  const intro = `Gegeven \\(${expr}\\).`;
  const cosStep = fn === 'sin' ? [toCosineStep('v', Vm, k, phi, theta)] : [];

  const asks: Ask[] = [
    {
      question: `${intro} Schrijf v(t) als V<sub>m</sub> cos(ωt + θ). Hoe groot is de fasehoek θ (tussen −180° en 180°)?`,
      unit: '°',
      answer: theta,
      steps: fn === 'sin' ? [...cosStep, `Dus${d`\theta = ${boxed(theta, '°')}`}`] : [`Het staat al in cosinusvorm, dus${d`\theta = ${boxed(theta, '°')}`}`],
    },
    {
      question: `${intro} Bereken de hoekfrequentie ω (als getal, in rad/s).`,
      unit: 'rad/s',
      answer: omega,
      steps: [`ω is het getal dat voor ${m`t`} staat:${d`\omega = ${k}\pi = ${boxed(omega, 'rad/s')}`}`],
    },
    {
      question: `${intro} Bereken de frequentie f.`,
      unit: 'Hz',
      answer: f,
      steps: [`${d`f = \frac{\omega}{2\pi} = \frac{${k}\pi}{2\pi} = ${boxed(f, 'Hz')}`}`],
    },
    {
      question: `${intro} Bereken de periode T.`,
      unit: 'ms',
      answer: Tms,
      steps: [`${d`\begin{aligned} f &= \frac{\omega}{2\pi} = \frac{${k}\pi}{2\pi} = ${nu(f, 'Hz')} \\ T &= \frac{1}{f} = \frac{1}{${n(f)}} = ${boxed(Tms, 'ms')} \end{aligned}`}`],
    },
    {
      question: `${intro} Bereken de effectieve waarde (rms) van de spanning.`,
      unit: 'V',
      answer: Vrms,
      steps: [`Voor een sinus geldt ${m`V_{rms} = V_m/\sqrt2`} (de fase en frequentie doen er niet toe):${d`V_{rms} = \frac{${n(Vm)}}{\sqrt2} = ${boxed(Vrms, 'V')}`}`],
    },
    {
      question: `${intro} De spanning staat over een weerstand van ${R} Ω. Hoe groot is het gemiddelde vermogen?`,
      unit: P >= 1000 ? 'kW' : 'W',
      answer: P >= 1000 ? P / 1000 : P,
      steps: [
        `Eerst de effectieve waarde:${d`V_{rms} = \frac{${n(Vm)}}{\sqrt2} = ${nu(Vrms, 'V')}`}`,
        `${d`P = \frac{V_{rms}^2}{R} = \frac{${n(Vrms)}^2}{${R}} = ${P >= 1000 ? `${nu(P, 'W')} = ${boxed(P / 1000, 'kW')}` : boxed(P, 'W')}`}Kortweg: ${m`P = V_m^2/(2R)`}.`,
      ],
    },
  ];
  if (theta !== 0) {
    const frac = peakFraction(theta);
    const tmax = frac * Tms;
    asks.push({
      question: `${intro} Op welk tijdstip na t = 0 bereikt v(t) voor het eerst zijn positieve piek?`,
      unit: 'ms',
      answer: tmax,
      steps: [
        ...cosStep,
        `Een cosinus is maximaal als zijn argument 0 is (of een veelvoud van 360°). ${
          theta < 0
            ? `Met ${m`\theta = ${theta}^\circ`} is dat zo bij ${m`\omega t = ${-theta}^\circ`}: een fractie ${m`${-theta}/360`} van de periode.`
            : `Met ${m`\theta = +${theta}^\circ`} is de piek al vóór ${m`t = 0`} geweest; de volgende komt bij ${m`\omega t + ${theta}^\circ = 360^\circ`}, dus na ${m`${360 - theta}/360`} periode.`
        }`,
        `${d`\begin{aligned} T &= \frac{2\pi}{\omega} = \frac{2}{${k}}\,\mathrm{s} = ${nu(Tms, 'ms')} \\ t_{\max} &= \frac{${theta < 0 ? -theta : 360 - theta}}{360} \cdot ${n(Tms)} = ${boxed(tmax, 'ms')} \end{aligned}`}`,
      ],
    });
  }

  const endMs = 2 * Tms;
  const solution: WaveSpec = {
    tLabel: 't (ms)',
    tRange: [0, endMs],
    tTicks: niceTicks(endMs),
    panels: [{ label: 'v(t) (V)', points: cosine(Vm, omega, theta, endMs), yTicks: [-Vm, 0, Vm] }],
    marks: theta !== 0 ? [{ t: peakFraction(theta) * Tms, label: 't_{max}' }] : [],
  };
  return {
    title: 'Sinusoïde · kenmerken',
    circuit: { kind: 'grid', ...acResistorFigure('v(t)', `R = ${R} Ω`) },
    steps: [],
    asks,
    solution: { caption: 'v(t) op schaal', circuit: { kind: 'wave', ...solution } },
  };
}

// ── 5.1 · writing down a sinusoid ───────────────────────────────────

const PERIODS: [number, string, number][] = [
  [100, 'µs', 1e-4],
  [200, 'µs', 2e-4],
  [1, 'ms', 1e-3],
  [2, 'ms', 2e-3],
  [4, 'ms', 4e-3],
  [5, 'ms', 5e-3],
  [10, 'ms', 1e-2],
  [20, 'ms', 2e-2],
  [50, 'ms', 5e-2],
];

function thetaSteps(tp: string, T: string, frac: number, theta: number): string {
  const raw = -360 * frac;
  const wrap = clean(raw) !== theta ? ` Dat is kleiner dan −180°; tel er 360° bij op: ${m`\theta = ${n(raw)}^\circ + 360^\circ = ${n(theta)}^\circ`}.` : '';
  return `Een cosinus heeft zijn piek waar het argument 0 is: ${m`\omega t_p + \theta = 0`}. Dus${d`\theta = -\omega\,t_p = -\frac{t_p}{T} \cdot 360^\circ = -\frac{${tp}}{${T}} \cdot 360^\circ = ${clean(raw) !== theta ? nu(raw, '°') : boxed(theta, '°')}`}${wrap}${clean(raw) !== theta ? d`\theta = ${boxed(theta, '°')}` : ''}`;
}

/** P5.5 / P5.9: rms value, period and the time of a positive peak are given. */
function writeFromText(): Scenario {
  const isI = Math.random() < 0.4;
  const q = isI ? 'i' : 'v';
  const U = isI ? 'A' : 'V';
  const rms = isI ? pick([1, 2, 5, 10, 20]) : pick([5, 10, 20, 50, 100, 120, 230]);
  const [Tv, Tu, Tsi] = pick(PERIODS);
  const fracs = [0.1, 0.125, 0.2, 0.25, 0.3, 0.375, 0.4, 0.6, 0.625, 0.7, 0.75, 0.8, 0.875, 0.9].filter((f) => isNice(Tv * f));
  const frac = pick(fracs);
  const tp = clean(Tv * frac);
  const theta = normDeg(clean(-360 * frac));
  const Xm = rms * SQRT2;
  const omega = (2 * Math.PI) / Tsi;
  const X = isI ? 'I' : 'V';
  const what = isI ? 'stroom' : 'spanning';
  const intro = `Een sinusvormige ${what} ${q}(t) heeft een effectieve waarde van ${tx(rms)} ${U}, een periode van ${tx(Tv)} ${Tu} en bereikt een positieve piek op t = ${tx(tp)} ${Tu}. Schrijf ${q}(t) = ${X}<sub>m</sub> cos(ωt + θ).`;

  const asks: Ask[] = [
    {
      question: `${intro} Hoe groot is ${X}<sub>m</sub>?`,
      unit: U,
      answer: Xm,
      steps: [`De piekwaarde is ${m`\sqrt2`} keer de effectieve waarde:${d`${X}_m = \sqrt2 \cdot ${X}_{rms} = \sqrt2 \cdot ${n(rms)} = ${boxed(Xm, U)}`}`],
    },
    {
      question: `${intro} Hoe groot is ω (in rad/s)?`,
      unit: 'rad/s',
      answer: omega,
      steps: [`${d`\omega = \frac{2\pi}{T} = \frac{2\pi}{${n(Tv)} \cdot 10^{${Tu === 'ms' ? -3 : -6}}} = ${boxed(omega, 'rad/s')}`}`],
    },
    {
      question: `${intro} Hoe groot is θ (tussen −180° en 180°)?`,
      unit: '°',
      answer: theta,
      steps: [thetaSteps(n(tp), n(Tv), frac, theta)],
    },
  ];

  // A Figure 5.1-style sketch: symbolic marks, so the picture does not give the numbers away.
  const Tplot = 1;
  const th = theta;
  const sketch: WaveSpec = {
    tLabel: 't',
    tRange: [0, 1.6 * Tplot],
    tTicks: [0, frac * Tplot, frac * Tplot + Tplot],
    tTickLabels: ['', 't_p', 't_p + T'],
    panels: [
      {
        label: `${q}(t)`,
        points: Array.from({ length: 201 }, (_, j): [number, number] => {
          const t = (1.6 * j) / 200;
          return [t, Math.cos(2 * Math.PI * t + (th * Math.PI) / 180)];
        }),
        yTicks: [-1, 0, 1],
        yTickLabels: [`−${X}_m`, '0', `${X}_m`],
      },
    ],
    marks: [{ t: frac * Tplot }],
  };
  return {
    title: 'Sinusoïde · opstellen',
    circuit: { kind: 'wave', ...sketch },
    steps: [],
    asks,
  };
}

/** Read the amplitude, period and peak off a plotted sinusoid. */
function writeFromGraph(): Scenario {
  const isI = Math.random() < 0.35;
  const q = isI ? 'i' : 'v';
  const U = isI ? 'A' : 'V';
  const X = isI ? 'I' : 'V';
  const grid = pick([
    { T: 8, step: 1 },
    { T: 12, step: 1 },
    { T: 20, step: 2 },
    { T: 4, step: 0.5 },
    { T: 16, step: 2 },
  ]);
  const count = grid.T / grid.step;
  const choices = Array.from({ length: count - 1 }, (_, j) => j + 1).filter((j) => 2 * j !== count);
  const j = pick(choices);
  const tp = j * grid.step;
  const frac = tp / grid.T;
  const theta = normDeg(clean(-360 * frac));
  const Xm = isI ? pick([0.5, 1, 2, 5, 10]) : pick([2, 5, 10, 20, 50, 100, 150, 300]);
  const Tsi = grid.T * 1e-3;
  const omega = (2 * Math.PI) / Tsi;
  const f = 1 / Tsi;
  const rms = Xm / SQRT2;
  const end = 1.5 * grid.T;
  const ticks: number[] = [];
  for (let t = 0; t <= end + 1e-9; t += grid.step) ticks.push(clean(t));
  const every = ticks.length > 13 ? 2 : 1;

  const read = `Lees af: piek ${m`${X}_m = ${nu(Xm, U)}`}, periode ${m`T = ${nu(grid.T, 'ms')}`} (van piek tot piek), eerste positieve piek bij ${m`t_p = ${nu(tp, 'ms')}`}.`;
  const asks: Ask[] = [
    { question: `Schrijf de getekende ${isI ? 'stroom' : 'spanning'} als ${q}(t) = ${X}<sub>m</sub> cos(ωt + θ). Hoe groot is θ (tussen −180° en 180°)?`, unit: '°', answer: theta, steps: [read, thetaSteps(n(tp), n(grid.T), frac, theta)] },
    {
      question: `Bepaal uit de grafiek de hoekfrequentie ω (in rad/s).`,
      unit: 'rad/s',
      answer: omega,
      steps: [read, `${d`\omega = \frac{2\pi}{T} = \frac{2\pi}{${n(grid.T)} \cdot 10^{-3}} = ${boxed(omega, 'rad/s')}`}`],
    },
    { question: `Bepaal uit de grafiek de frequentie f.`, unit: 'Hz', answer: f, steps: [read, `${d`f = \frac{1}{T} = \frac{1}{${n(grid.T)} \cdot 10^{-3}} = ${boxed(f, 'Hz')}`}`] },
    {
      question: `Bepaal uit de grafiek de effectieve waarde (rms) van ${q}(t).`,
      unit: U,
      answer: rms,
      steps: [read, `${d`${X}_{rms} = \frac{${X}_m}{\sqrt2} = \frac{${n(Xm)}}{\sqrt2} = ${boxed(rms, U)}`}`],
    },
  ];
  return {
    title: 'Sinusoïde · uit de grafiek',
    circuit: {
      kind: 'wave',
      tLabel: 't (ms)',
      tRange: [0, end],
      tTicks: ticks,
      tTickLabels: ticks.map((t, i) => (i % every === 0 ? tx(t) : '')),
      panels: [{ label: `${q}(t) (${U})`, points: cosine(Xm, omega, theta, end), yTicks: [-Xm, 0, Xm] }],
    },
    steps: [],
    asks: [pick([asks[0], asks[0], asks[1], asks[2], asks[3]])],
  };
}

// ── 5.1 · rms value and power ───────────────────────────────────────

/** x(t) and p(t) in a resistor, with the average power as a dashed line. */
export function powerPanels(q: 'v' | 'i', Xm: number, omega: number, theta: number, R: number, endMs: number): WaveSpec {
  const x = cosine(Xm, omega, theta, endMs);
  const P = q === 'v' ? (Xm * Xm) / (2 * R) : (Xm * Xm * R) / 2;
  const big = 2 * P >= 1000;
  const scale = big ? 1e-3 : 1;
  const pts: [number, number][] = x.map(([t, v]) => [t, clean((q === 'v' ? (v * v) / R : v * v * R) * scale)]);
  const panels: WavePanel[] = [
    { label: `${q}(t) (${q === 'v' ? 'V' : 'A'})`, points: x, yTicks: [-Xm, 0, Xm] },
    {
      label: `p(t) (${big ? 'kW' : 'W'})`,
      points: pts,
      yTicks: [0, clean(2 * P * scale)],
      level: { y: clean(P * scale), label: `P_{gem} = ${tx(P * scale)} ${big ? 'kW' : 'W'}` },
    },
  ];
  return { tLabel: 't (ms)', tRange: [0, endMs], tTicks: niceTicks(endMs), panels };
}

function rmsPower(): Scenario {
  const isI = Math.random() < 0.5;
  const q = isI ? 'i' : 'v';
  const U = isI ? 'A' : 'V';
  const X = isI ? 'I' : 'V';
  const k = pick([100, 200, 500, 1000, 2000]);
  const fn = pick(['sin', 'cos'] as const);
  for (;;) {
    const R = pick([10, 20, 25, 50, 100, 200]);
    const Xm = isI ? pick([0.5, 1, 2, 5, 10]) : pick([10, 20, 50, 100, 170, 200, 325, 1000]);
    const P = isI ? (Xm * Xm * R) / 2 : (Xm * Xm) / (2 * R);
    if (!isNice(P) || P < 0.5 || P > 50000) continue;
    const rms = Xm / SQRT2;
    const pR = P >= 1000 ? { value: P / 1000, unit: 'kW' } : { value: P, unit: 'W' };
    const pmR = 2 * P >= 1000 ? { value: (2 * P) / 1000, unit: 'kW' } : { value: 2 * P, unit: 'W' };
    const Tsi = 2 / k;
    const Wp = P * Tsi;
    const wR = scaled(Wp, 'J');
    const expr = sineTex(q, Xm, fn, k, 0);
    const intro = isI ? `Een stroom \\(${expr}\\) loopt door een weerstand van ${R} Ω.` : `Een spanning \\(${expr}\\) staat over een weerstand van ${R} Ω.`;
    const rmsStep = `${d`${X}_{rms} = \frac{${X}_m}{\sqrt2} = \frac{${n(Xm)}}{\sqrt2} = ${nu(rms, U)}`}`;
    const Pstep = (final: boolean) => {
      const res = final ? (pR.unit === 'kW' ? `${nu(P, 'W')} = ${boxed(pR.value, 'kW')}` : boxed(P, 'W')) : nu(P, 'W');
      return isI
        ? `${d`P = I_{rms}^2\,R = ${n(rms)}^2 \cdot ${R} = ${res}`}`
        : `${d`P = \frac{V_{rms}^2}{R} = \frac{${n(rms)}^2}{${R}} = ${res}`}`;
    };
    const asks: Ask[] = [
      { question: `${intro} Bereken de effectieve waarde (rms) van ${q}(t).`, unit: U, answer: rms, steps: [`Voor een sinus: deel de piekwaarde door ${m`\sqrt2`}.${d`${X}_{rms} = \frac{${n(Xm)}}{\sqrt2} = ${boxed(rms, U)}`}`] },
      { question: `${intro} Bereken het gemiddelde vermogen in de weerstand.`, unit: pR.unit, answer: pR.value, steps: [rmsStep, Pstep(true)] },
      {
        question: `${intro} Hoe groot is het momentane vermogen p(t) maximaal?`,
        unit: pmR.unit,
        answer: pmR.value,
        steps: [
          `${isI ? `${m`p(t) = i^2(t)\,R`}` : `${m`p(t) = v^2(t)/R`}`} is maximaal op de pieken van ${m`${q}(t)`}:${d`p_{\max} = ${isI ? `I_m^2 R = ${n(Xm)}^2 \\cdot ${R}` : `\\frac{V_m^2}{R} = \\frac{${n(Xm)}^2}{${R}}`} = ${pmR.unit === 'kW' ? `${nu(2 * P, 'W')} = ${boxed(pmR.value, 'kW')}` : boxed(2 * P, 'W')}`}`,
          `Dat is precies twee keer het gemiddelde: het vermogen schommelt tussen 0 en ${m`2P`}.`,
        ],
      },
      {
        question: `${intro} Hoeveel energie wordt er in één periode in de weerstand omgezet?`,
        unit: wR.unit,
        answer: wR.value,
        steps: [
          rmsStep,
          Pstep(false),
          `${d`\begin{aligned} T &= \frac{2\pi}{\omega} = \frac{2\pi}{${k}\pi} = ${nu(Tsi * 1000, 'ms')} \\ W &= P\,T = ${n(P)} \cdot ${n(Tsi)} = ${boxed(wR.value, wR.unit)} \end{aligned}`}`,
        ],
      },
    ];
    const omega = k * Math.PI;
    const theta = fn === 'sin' ? -90 : 0;
    const endMs = (2 * 2000) / k;
    return {
      title: `Sinusoïde · effectieve waarde en vermogen`,
      circuit: { kind: 'grid', ...acResistorFigure(`${q}(t)`, `R = ${R} Ω`, isI) },
      steps: [],
      asks,
      solution: { caption: `${q}(t) en p(t) op schaal`, circuit: { kind: 'wave', ...powerPanels(q, Xm, omega, theta, R, endMs) } },
    };
  }
}

/** The other way round: the average power is known, find the peak (Exercise 5.3 style, the mains). */
function fromPower(): Scenario {
  if (Math.random() < 0.5) {
    const P = pick([500, 1000, 1500, 2000, 2300, 3000]);
    const Vrms = 230;
    const R = (Vrms * Vrms) / P;
    const Irms = P / Vrms;
    const which = pick(['vm', 'im', 'r'] as const);
    const intro = `Een kachel neemt ${tx(P)} W op uit het lichtnet (230 V rms, 50 Hz).`;
    const ask: Ask =
      which === 'vm'
        ? {
            question: `${intro} Hoe groot is de piekwaarde van de netspanning?`,
            unit: 'V',
            answer: Vrms * SQRT2,
            steps: [`230 V is de effectieve waarde. De piek is${d`V_m = \sqrt2 \cdot 230 = ${boxed(Vrms * SQRT2, 'V')}`}De spanning schommelt dus tussen +325 V en −325 V.`],
          }
        : which === 'im'
          ? {
              question: `${intro} Hoe groot is de piekwaarde van de stroom?`,
              unit: 'A',
              answer: Irms * SQRT2,
              steps: [`${d`\begin{aligned} I_{rms} &= \frac{P}{V_{rms}} = \frac{${P}}{230} = ${nu(Irms, 'A')} \\ I_m &= \sqrt2\,I_{rms} = ${boxed(Irms * SQRT2, 'A')} \end{aligned}`}`],
            }
          : {
              question: `${intro} Hoe groot is de weerstand van de kachel?`,
              unit: 'Ω',
              answer: R,
              steps: [`Met effectieve waarden werkt de vermogensformule net als bij gelijkstroom:${d`R = \frac{V_{rms}^2}{P} = \frac{230^2}{${P}} = ${boxed(R, 'Ω')}`}`],
            };
    return { title: 'Sinusoïde · het lichtnet', circuit: { kind: 'grid', ...acResistorFigure('230 V', 'R') }, steps: [], asks: [ask] };
  }
  for (;;) {
    const R = pick([10, 20, 25, 50, 100]);
    const Vm = pick([10, 20, 30, 40, 50, 100, 200]);
    const P = (Vm * Vm) / (2 * R);
    if (!isNice(P)) continue;
    return {
      title: 'Sinusoïde · terugrekenen',
      circuit: { kind: 'grid', ...acResistorFigure('v(t)', `R = ${R} Ω`) },
      steps: [],
      asks: [
        {
          question: `Een sinusvormige spanning over een weerstand van ${R} Ω levert gemiddeld ${tx(P)} W. Hoe groot is de piekwaarde V<sub>m</sub>?`,
          unit: 'V',
          answer: Vm,
          steps: [
            `${d`P = \frac{V_{rms}^2}{R} \;\Rightarrow\; V_{rms} = \sqrt{P\,R} = \sqrt{${n(P)} \cdot ${R}} = ${nu(Vm / SQRT2, 'V')}`}`,
            `${d`V_m = \sqrt2 \cdot V_{rms} = ${boxed(Vm, 'V')}`}`,
          ],
        },
      ],
    };
  }
}

export function generateSineRead(): Problem {
  return toProblem('sine-read', 'ac', readSine());
}

export function generateSineWrite(): Problem {
  return toProblem('sine-write', 'ac', Math.random() < 0.5 ? writeFromText() : writeFromGraph());
}

export function generateSinePower(): Problem {
  return toProblem('sine-power', 'ac', Math.random() < 0.7 ? rmsPower() : fromPower());
}
