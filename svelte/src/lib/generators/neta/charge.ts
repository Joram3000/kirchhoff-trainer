import type { GridSpec, Problem } from '../../types';
import { pick } from '../../utils/random';
import { d, m } from '../../utils/tex';
import { type Ask, type Scenario, toProblem, n, nu, boxed, tx, scaled, sci, clean } from './common';

/** Charge, energy and constant-current (dis)charging of a capacitor (Hambley 3.1, P3.6, P3.7). */

/** A time in s when it is a second or more, otherwise in ms or µs. */
function timeIn(t: number): { value: number; unit: string } {
  return t >= 1 ? { value: clean(t), unit: 's' } : scaled(t, 's');
}

function chargedFigure(C: number, v: string): GridSpec {
  return {
    wires: [
      [[0, 0], [1.4, 0]],
      [[0, 2], [1.4, 2]],
    ],
    elements: [{ kind: 'C', id: 'C', from: [1.4, 0], to: [1.4, 2], label: `C = ${tx(C)} µF`, side: 'right' }],
    terminals: [{ at: [0, 0] }, { at: [0, 2] }],
    texts: [
      { at: [0, 0.45], text: '+', style: 'sign' },
      { at: [0, 1], text: v },
      { at: [0, 1.55], text: '−', style: 'sign' },
    ],
  };
}

const DISCHARGE_TIMES: [number, string, number][] = [
  [2, 'µs', 2e-6],
  [10, 'µs', 1e-5],
  [50, 'µs', 5e-5],
  [1, 'ms', 1e-3],
  [2, 'ms', 2e-3],
  [10, 'ms', 1e-2],
];

/** A charged capacitor: its charge, its energy, and the average power if it empties in a short time. */
function charged(): Scenario {
  const C = pick([1, 2, 5, 10, 20, 47, 100, 220, 470, 1000]);
  const V = pick([5, 9, 10, 12, 20, 25, 50, 100, 200]);
  const Csi = C * 1e-6;
  const Q = Csi * V;
  const W = 0.5 * Csi * V * V;
  const qR = scaled(Q, 'C');
  const wR = scaled(W, 'J');
  // P3.7 lands at 25 kW; keep the average power below a megawatt.
  const [dtv, dtu, dt] = pick(DISCHARGE_TIMES.filter(([, , t]) => W / t < 1e6));
  const pR = scaled(W / dt, 'W');

  const energy = (final: boolean) =>
    `Energie in een condensator:${d`w = \tfrac12\,C\,v^2 = \tfrac12 \cdot ${sci(Csi)} \cdot ${n(V)}^2 = ${final ? boxed(wR.value, wR.unit) : nu(wR.value, wR.unit)}`}`;

  const which = pick(['q', 'w', 'p', 'v'] as const);
  let ask: Ask;
  let figure = chargedFigure(C, `${tx(V)} V`);
  if (which === 'q') {
    const conv = qR.unit === 'µC' ? '' : ` = ${boxed(qR.value, qR.unit)}`;
    ask = {
      question: `Een condensator van ${tx(C)} µF is geladen tot ${tx(V)} V. Hoeveel lading q is er opgeslagen?`,
      unit: qR.unit,
      answer: qR.value,
      steps: [
        `Lading en spanning zijn evenredig, met ${m`C`} als evenredigheidsconstante (µF · V = µC):${d`q = C\,v = ${n(C)}\,\mu\mathrm{F} \cdot ${n(V)}\,\mathrm{V} = ${conv ? nu(C * V, 'µC') : boxed(C * V, 'µC')}${conv}`}`,
        `Op de + plaat zit ${m`+q`}, op de andere ${m`-q`}: de condensator als geheel blijft neutraal.`,
      ],
    };
  } else if (which === 'w') {
    ask = {
      question: `Een condensator van ${tx(C)} µF is geladen tot ${tx(V)} V. Hoeveel energie is er opgeslagen?`,
      unit: wR.unit,
      answer: wR.value,
      steps: [energy(true)],
    };
  } else if (which === 'p') {
    ask = {
      question: `Een condensator van ${tx(C)} µF is geladen tot ${tx(V)} V en wordt in ${tx(dtv)} ${dtu} helemaal ontladen. Hoe groot is het gemiddelde vermogen dat hij daarbij levert?`,
      unit: pR.unit,
      answer: pR.value,
      steps: [
        energy(false),
        `Al die energie komt vrij in ${m`\Delta t = ${n(dtv)}\,${dtu === 'µs' ? '\\mu\\mathrm{s}' : '\\mathrm{ms}'}`}:${d`P_{\text{gem}} = \frac{w}{\Delta t} = \frac{${sci(W)}}{${sci(dt)}} = ${boxed(pR.value, pR.unit)}`}Weinig energie, maar in heel korte tijd: zo werkt bijvoorbeeld een flitser.`,
      ],
    };
  } else {
    figure = chargedFigure(C, 'v = ?');
    ask = {
      question: `In een condensator van ${tx(C)} µF moet ${tx(wR.value)} ${wR.unit} energie worden opgeslagen. Tot welke spanning moet hij worden geladen?`,
      unit: 'V',
      answer: V,
      steps: [
        `Werk ${m`w = \tfrac12 C v^2`} om naar ${m`v`}, in SI-eenheden:${d`v = \sqrt{\frac{2w}{C}} = \sqrt{\frac{2 \cdot ${sci(W)}}{${sci(Csi)}}} = ${boxed(V, 'V')}`}`,
      ],
    };
  }

  return { title: 'Condensator · lading en energie', circuit: { kind: 'grid', ...figure }, steps: [], asks: [ask] };
}

const CURRENTS: [number, string, number][] = [
  [50, 'µA', 5e-5],
  [100, 'µA', 1e-4],
  [200, 'µA', 2e-4],
  [250, 'µA', 2.5e-4],
  [500, 'µA', 5e-4],
  [1, 'mA', 1e-3],
  [2, 'mA', 2e-3],
  [5, 'mA', 5e-3],
];

/** A constant current makes the voltage change linearly: dv/dt = I/C (P3.6). */
function constantCurrent(): Scenario {
  const discharge = Math.random() < 0.6;
  // Round values (not the E-series) so that dv/dt = I/C comes out tidy.
  const C = pick([100, 200, 250, 500, 1000, 2000]);
  const [Iv, Iu, I] = pick(CURRENTS);
  const v0 = discharge ? pick([10, 12, 20, 25, 50]) : pick([0, 0, 5, 10]);
  const Csi = C * 1e-6;
  const rate = I / Csi; // V/s
  const rR = rate >= 1 ? { value: clean(rate), unit: 'V/s' } : scaled(rate, 'V/s');
  const verb = discharge ? 'ontladen' : 'geladen';
  const intro = `Een condensator van ${tx(C)} µF staat op ${tx(v0)} V en wordt ${verb} met een constante stroom van ${tx(Iv)} ${Iu}.`;
  const slopeStep = (final: boolean) =>
    `Een constante stroom laat de spanning lineair ${discharge ? 'dalen' : 'stijgen'}, want ${m`i = C\,dv/dt`}:${d`\left|\frac{dv}{dt}\right| = \frac{I}{C} = \frac{${sci(I)}}{${sci(Csi)}} = ${final ? boxed(rR.value, rR.unit) : nu(rR.value, rR.unit)}`}`;
  const slope = slopeStep(false);

  const which = pick(discharge ? (['empty', 'after', 'rate'] as const) : (['after', 'reach', 'rate'] as const));
  let ask: Ask;
  if (which === 'empty') {
    const t = (Csi * v0) / I;
    const tR = timeIn(t);
    ask = {
      question: `${intro} Hoe lang duurt het tot de spanning 0 V is?`,
      unit: tR.unit,
      answer: tR.value,
      steps: [
        `De stroom haalt de lading er met een vaste snelheid af. Begin-lading:${d`q = C\,v_0 = ${sci(Csi)} \cdot ${n(v0)} = ${sci(Csi * v0)}\,\mathrm{C}`}`,
        `Lading = stroom × tijd, dus${d`t = \frac{q}{I} = \frac{${sci(Csi * v0)}}{${sci(I)}} = ${boxed(tR.value, tR.unit)}`}`,
      ],
    };
  } else if (which === 'after') {
    // A time that lands on a round voltage.
    const total = discharge ? (Csi * v0) / I : null;
    // Discharging: a round fraction of the way down. Charging: a round time that adds a sensible voltage.
    const fits = [1, 2, 5, 10, 20, 30, 60, 120].filter((x) => rate * x >= 1 && rate * x <= 100);
    const t = discharge
      ? total! * pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8])
      : fits.length > 0
        ? pick(fits)
        : 10 / rate;
    const tR = timeIn(t);
    const v = discharge ? v0 - rate * t : v0 + rate * t;
    ask = {
      question: `${intro} Hoe groot is de spanning na ${tx(tR.value)} ${tR.unit}?`,
      unit: 'V',
      answer: v,
      steps: [slope, `Na ${m`t = ${nu(tR.value, tR.unit)}`}:${d`v = v_0 ${discharge ? '-' : '+'} \frac{I}{C}\,t = ${n(v0)} ${discharge ? '-' : '+'} ${n(rate)} \cdot ${n(t)} = ${boxed(v, 'V')}`}`],
    };
  } else if (which === 'reach') {
    const vt = v0 + pick([5, 10, 20, 25]);
    const t = (Csi * (vt - v0)) / I;
    const tR = timeIn(t);
    ask = {
      question: `${intro} Na hoeveel tijd is de spanning ${tx(vt)} V?`,
      unit: tR.unit,
      answer: tR.value,
      steps: [slope, `${d`t = \frac{\Delta v}{dv/dt} = \frac{${n(vt)} - ${n(v0)}}{${n(rate)}} = ${boxed(tR.value, tR.unit)}`}`],
    };
  } else {
    ask = {
      question: `${intro} Met hoeveel volt per seconde ${discharge ? 'daalt' : 'stijgt'} de spanning?`,
      unit: rR.unit,
      answer: rR.value,
      steps: [slopeStep(true)],
    };
  }

  const circuit: GridSpec = {
    wires: [
      [[0, 0], [2.4, 0]],
      [[0, 2], [2.4, 2]],
    ],
    elements: [
      { kind: 'C', id: 'C', from: [0, 0], to: [0, 2], label: `${tx(C)} µF`, side: 'left', polarity: { plus: 'from', label: 'v', side: 'right' } },
      { kind: 'I', id: 'I', from: [2.4, 2], to: [2.4, 0], toward: discharge ? 'from' : 'to', label: `${tx(Iv)} ${Iu}` },
    ],
    dots: [],
  };
  return { title: `Condensator · ${verb} met constante stroom`, circuit: { kind: 'grid', ...circuit }, steps: [], asks: [ask] };
}

export function generateCapCharge(): Problem {
  return toProblem('c-charge', 'cap', Math.random() < 0.55 ? charged() : constantCurrent());
}
