import type { PlatesSpec, Problem } from '../../types';
import { pick } from '../../utils/random';
import { d, m } from '../../utils/tex';
import { type Ask, type Scenario, toProblem, n, nu, boxed, tx, scaled, sci, clean } from './common';

/** The parallel-plate capacitor (Hambley 3.3: C = εA/d, Table 3.1; P3.31, P3.32, P3.34, Exercise 3.5). */

const EPS0 = 8.85e-12;

/** Table 3.1, relative dielectric constants. */
const MATERIALS: [name: string, er: number][] = [
  ['lucht', 1],
  ['diamant', 5.5],
  ['mica', 7],
  ['polyester', 3.4],
  ['kwarts', 4.3],
  ['siliciumdioxide', 3.9],
  ['water', 78.5],
];

const plates = (spec: PlatesSpec) => ({ kind: 'plates' as const, ...spec });

/** C from the dimensions (P3.31, Example 3.5). */
function capacitance(): Scenario {
  const W = pick([2, 5, 10, 20, 25, 50]);
  const L = pick([5, 10, 20, 25, 50]);
  const dmm = pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5]);
  const [name, er] = Math.random() < 0.25 ? [`een diëlektricum met ε_r = 10`, 10] : pick(MATERIALS);
  const A = W * L * 1e-4;
  const dsi = dmm * 1e-3;
  const C = (er * EPS0 * A) / dsi;
  const cR = scaled(C, 'F');
  const material = name.startsWith('een') ? `ε_r = 10` : `${name} (ε_r = ${tx(er)})`;
  const ask: Ask = {
    question: `Een vlakke-plaatcondensator heeft platen van ${tx(W)} cm bij ${tx(L)} cm op ${tx(dmm)} mm van elkaar. Tussen de platen zit ${name}${name.startsWith('een') ? '' : ` (ε<sub>r</sub> = ${tx(er)})`}. Bereken de capaciteit.`,
    unit: cR.unit,
    answer: cR.value,
    steps: [
      `Reken alles om naar SI-eenheden (m en m²):${d`\begin{aligned} A &= ${n(W / 100)}\,\mathrm{m} \cdot ${n(L / 100)}\,\mathrm{m} = ${sci(A)}\,\mathrm{m^2} \\ d &= ${n(dmm)}\,\mathrm{mm} = ${sci(dsi)}\,\mathrm{m} \end{aligned}`}`,
      `De diëlektrische constante van het materiaal:${d`\varepsilon = \varepsilon_r\,\varepsilon_0 = ${n(er)} \cdot 8{,}85 \cdot 10^{-12} = ${sci(er * EPS0)}\,\mathrm{F/m}`}`,
      `Dan is${d`C = \frac{\varepsilon A}{d} = \frac{${sci(er * EPS0)} \cdot ${sci(A)}}{${sci(dsi)}} = ${sci(C)}\,\mathrm{F} = ${boxed(cR.value, cR.unit)}`}`,
    ],
  };
  return {
    title: 'Vlakke-plaatcondensator · capaciteit',
    circuit: plates({ area: `A = ${tx(W)} cm × ${tx(L)} cm`, gap: `d = ${tx(dmm)} mm`, dielectric: material }),
    steps: [],
    asks: [ask],
  };
}

/** How long must the strips be for a wanted C (Exercise 3.5: a rolled foil capacitor). */
function stripLength(): Scenario {
  const [cv, cu, Csi] = pick([
    [0.1, 'µF', 1e-7],
    [0.22, 'µF', 2.2e-7],
    [0.47, 'µF', 4.7e-7],
    [1, 'µF', 1e-6],
    [10, 'nF', 1e-8],
    [47, 'nF', 4.7e-8],
  ] as [number, string, number][]);
  const W = pick([1, 2, 3, 5]);
  const tum = pick([5, 10, 15, 20, 25]);
  const [name, er] = pick(MATERIALS.filter(([, e]) => e > 3 && e < 10));
  const L = (Csi * tum * 1e-6) / (er * EPS0 * W * 1e-2);
  const lR = L >= 1 ? { value: clean(L), unit: 'm' } : { value: clean(L * 100), unit: 'cm' };
  return {
    title: 'Vlakke-plaatcondensator · ontwerp',
    circuit: plates({ area: `A = ${tx(W)} cm × L`, gap: `d = ${tx(tum)} µm`, dielectric: `${name} (ε_r = ${tx(er)})` }),
    steps: [],
    asks: [
      {
        question: `Je wilt een condensator van ${tx(cv)} ${cu} maken van twee metalen stroken van ${tx(W)} cm breed, met ${tx(tum)} µm ${name} (ε<sub>r</sub> = ${tx(er)}) ertussen. Hoe lang moeten de stroken zijn?`,
        unit: lR.unit,
        answer: lR.value,
        steps: [
          `Werk ${m`C = \varepsilon_r \varepsilon_0\,W L/d`} om naar de lengte, alles in SI:${d`L = \frac{C\,d}{\varepsilon_r\,\varepsilon_0\,W} = \frac{${sci(Csi)} \cdot ${sci(tum * 1e-6)}}{${n(er)} \cdot 8{,}85 \cdot 10^{-12} \cdot ${n(W / 100)}} = ${lR.unit === 'm' ? boxed(lR.value, 'm') : `${nu(L, 'm')} = ${boxed(lR.value, 'cm')}`}`}`,
          `Zo lang past niet plat in een schakeling: daarom worden de folies met het diëlektricum ertussen opgerold (Figuur 3.13).`,
        ],
      },
    ],
  };
}

/** The plates move apart while the charge is trapped (P3.34), or the geometry changes (P3.32). */
function changePlates(): Scenario {
  const C0 = pick([100, 200, 500, 1000, 2000]); // pF
  if (Math.random() < 0.5) {
    const V0 = pick([50, 100, 200, 500]);
    const k = pick([2, 3, 4]);
    const Q = C0 * 1e-12 * V0;
    const W0 = 0.5 * C0 * 1e-12 * V0 * V0;
    const w0R = scaled(W0, 'J');
    const w1R = scaled(k * W0, 'J');
    const shared = [
      `De condensator is losgekoppeld, dus de lading kan nergens heen: ${m`q`} blijft gelijk.${d`q = C_0\,v_0 = ${sci(C0 * 1e-12)} \cdot ${n(V0)} = ${sci(Q)}\,\mathrm{C}`}`,
      `${m`C = \varepsilon A/d`}: ${k} keer zo ver uit elkaar geeft ${k} keer zo weinig capaciteit, ${m`C_1 = C_0/${k} = ${nu(C0 / k, 'pF')}`}.`,
    ];
    const which = pick(['w0', 'v1', 'w1'] as const);
    let ask: Ask;
    if (which === 'w0') {
      ask = {
        question: `Een vlakke-plaatcondensator van ${tx(C0)} pF (lucht) is geladen tot ${tx(V0)} V. Hoeveel energie is er opgeslagen?`,
        unit: w0R.unit,
        answer: w0R.value,
        steps: [`${d`w = \tfrac12\,C\,v^2 = \tfrac12 \cdot ${sci(C0 * 1e-12)} \cdot ${n(V0)}^2 = ${boxed(w0R.value, w0R.unit)}`}`],
      };
    } else if (which === 'v1') {
      ask = {
        question: `Een vlakke-plaatcondensator van ${tx(C0)} pF (lucht) is geladen tot ${tx(V0)} V en daarna losgekoppeld. Dan worden de platen tot ${k} keer zo ver uit elkaar getrokken. Hoe groot is de spanning nu?`,
        unit: 'V',
        answer: k * V0,
        steps: [...shared, `${d`v_1 = \frac{q}{C_1} = \frac{q}{C_0/${k}} = ${k}\,v_0 = ${boxed(k * V0, 'V')}`}`],
      };
    } else {
      ask = {
        question: `Een vlakke-plaatcondensator van ${tx(C0)} pF (lucht) is geladen tot ${tx(V0)} V en daarna losgekoppeld. Dan worden de platen tot ${k} keer zo ver uit elkaar getrokken. Hoeveel energie is er nu opgeslagen?`,
        unit: w1R.unit,
        answer: w1R.value,
        steps: [
          ...shared,
          `Met constante lading is ${m`w = \dfrac{q^2}{2C}`}, dus ${k} keer zo weinig ${m`C`} geeft ${k} keer zo veel energie:${d`w_1 = ${k} \cdot \tfrac12 C_0 v_0^2 = ${k} \cdot ${nu(w0R.value, w0R.unit)} = ${boxed(w1R.value, w1R.unit)}`}`,
          `Waar komt die extra energie vandaan? De platen hebben tegengestelde lading en trekken elkaar aan. Het uit elkaar trekken kost mechanische arbeid, en die zit nu in het elektrisch veld.`,
        ],
      };
    }
    return {
      title: 'Vlakke-plaatcondensator · platen uit elkaar',
      circuit: plates({ area: `C = ${tx(C0)} pF`, gap: `d → ${k}·d`, dielectric: 'lucht', note: `losgekoppeld bij ${tx(V0)} V` }),
      steps: [],
      asks: [ask],
    };
  }

  const changes: [text: string, factor: number, why: string][] = [
    ['zowel de lengte als de breedte van de platen worden verdubbeld', 4, `A wordt 2 · 2 = 4 keer zo groot, en C ∼ A`],
    ['de afstand tussen de platen wordt verdubbeld', 0.5, `C ∼ 1/d, dus twee keer zo ver geeft de helft`],
    ['de afstand tussen de platen wordt gehalveerd', 2, `C ∼ 1/d, dus half zo ver geeft het dubbele`],
    ['de lucht wordt vervangen door olie met ε<sub>r</sub> = 25', 25, `C ∼ ε<sub>r</sub>, en lucht heeft ε<sub>r</sub> = 1`],
    ['de lucht wordt vervangen door mica (ε<sub>r</sub> = 7)', 7, `C ∼ ε<sub>r</sub>, en lucht heeft ε<sub>r</sub> = 1`],
    ['de breedte wordt drie keer zo groot en de afstand twee keer zo groot', 1.5, `A × 3 en d × 2, dus C × 3/2`],
  ];
  const [text, factor, why] = pick(changes);
  const C1 = C0 * factor;
  const cR = scaled(C1 * 1e-12, 'F');
  return {
    title: 'Vlakke-plaatcondensator · afmetingen veranderen',
    circuit: plates({ area: `C_0 = ${tx(C0)} pF`, gap: 'd', dielectric: 'lucht' }),
    steps: [],
    asks: [
      {
        question: `Een vlakke-plaatcondensator met lucht heeft een capaciteit van ${tx(C0)} pF. Wat wordt de capaciteit als ${text}?`,
        unit: cR.unit,
        answer: cR.value,
        steps: [
          `Gebruik ${m`C = \varepsilon_r\varepsilon_0\,\dfrac{A}{d}`} als verhouding; de constante ${m`\varepsilon_0`} hoef je niet in te vullen.`,
          `${why}:${d`C_1 = ${n(factor)} \cdot ${nu(C0, 'pF')} = ${C1 >= 1000 ? `${nu(C1, 'pF')} = ${boxed(cR.value, cR.unit)}` : boxed(C1, 'pF')}`}`,
        ],
      },
    ],
  };
}

export function generateCapPlate(): Problem {
  const s = pick([capacitance, capacitance, stripLength, changePlates])();
  return toProblem('c-plate', 'cap', s);
}
