import type { ExamQuestion, GridSpec } from '../types';
import { d, m } from '../utils/tex';
import { add, cx, deg, div, mag, mul, par, pol, sub, times } from '../utils/complex';
import { boxed, n } from '../generators/neta/common';
import { choice, grid, num } from './helpers';
import { diagramSolution, iv, leftLabel, milli, parallelBank, polarTex, rectTex, seriesLoop, vv } from '../generators/neta/phasorKit';
import { angle, lettered, phasor } from './acHelpers';

/** Netwerken A homework §5.4: circuit analysis with phasors and impedances (Hambley P5.40–P5.55). */

const LEADLAG = (a: string, b: string, deg: number) => [`${a} ijlt ${deg}° voor op ${b}`, `${a} ijlt ${deg}° na op ${b}`, `${a} en ${b} zijn in fase`];

// ── P5.40 ──

const P540: GridSpec = {
  wires: [],
  elements: [
    { kind: 'L', from: [0, 0], to: [2.4, 0], label: '100 mH' },
    { kind: 'R', from: [2.4, 0], to: [2.4, 2], label: '50 Ω' },
    { kind: 'C', from: [0, 2], to: [2.4, 2], label: '10 µF', side: 'below' },
  ],
  terminals: [{ at: [0, 0] }, { at: [0, 2] }],
  arrows: [{ at: [0.1, 1], dir: 'right', label: 'Z', side: 'above' }],
};

const z540 = (w: number) => cx(50, w * 0.1 - 1 / (w * 10e-6));
const z540Steps = (w: number) => [
  `${d`\begin{aligned} Z &= R + j\omega L - \frac{j}{\omega C} \\ &= 50 + j${n(w * 0.1)} - j${n(1 / (w * 10e-6))} = ${rectTex(z540(w), 'Ω')} \end{aligned}`}`,
];

// ── P5.41/42: RL in serie ──

function rlSeries(title: string, L: number, intro: string): ExamQuestion {
  const X = 500 * L;
  const Z = cx(100, X);
  const I = div(cx(10), Z);
  const VR = times(I, 100);
  const VL = mul(I, cx(0, X));
  const phi = deg(Z);
  const label = `${String(L).replace('.', ',')} H`;
  return lettered({
    title,
    topic: 'RL in serie',
    intro: `${intro} Bepaal de fasoren van de stroom en de spanningen en teken een fasordiagram met V<sub>s</sub>, I, V<sub>R</sub> en V<sub>L</sub>.`,
    circuit: grid(seriesLoop(['v_s(t) =', '10 cos(500t)'], { kind: 'R', label: '100 Ω', v: 'v_R' }, { kind: 'L', label, v: 'v_L' })),
    parts: [
      ...phasor('I', '\\mathbf{I}', milli(I), 'mA', [
        `De totale impedantie:${d`\begin{aligned} Z &= R + j\omega L = 100 + j500 \cdot ${n(L)} \\ &= 100 + j${n(X)} = ${polarTex(Z, 'Ω')} \end{aligned}`}`,
        `${d`\mathbf{I} = \frac{\mathbf{V}_s}{Z} = \frac{10\angle{0^\circ}}{${polarTex(Z)}} = ${polarTex(milli(I), 'mA')}`}`,
      ]),
      ...phasor('V<sub>R</sub>', '\\mathbf{V}_R', VR, 'V', [`${d`\mathbf{V}_R = R\,\mathbf{I} = ${polarTex(VR, 'V')}`}In fase met de stroom.`]),
      ...phasor('V<sub>L</sub>', '\\mathbf{V}_L', VL, 'V', [`${d`\mathbf{V}_L = j\omega L\,\mathbf{I} = ${n(X)}\angle{90^\circ} \cdot \mathbf{I} = ${polarTex(VL, 'V')}`}90° vóór op de stroom. Controle: ${m`\mathbf{V}_R + \mathbf{V}_L = 10\angle{0^\circ}`}.`]),
      choice('', `Wat is de faserelatie tussen V<sub>s</sub> en I?`, LEADLAG('I', 'V<sub>s</sub>', Number(phi.toFixed(1))).map((s) => s.replace('.', ',')), 1, 1, [
        `De hoek van Z is ${m`${n(phi)}^\circ`}. Positief, dus inductief: de stroom ijlt die hoek na op de spanning.`,
      ]),
    ],
    solution: diagramSolution(vv('V_s', cx(10)), vv('V_R', VR), vv('V_L', VL), iv('I', I)),
  });
}

// ── P5.45/46: RC in serie ──

function rcSeries(title: string, uF: number, intro: string): ExamQuestion {
  const X = 1e6 / (500 * uF);
  const Z = cx(1000, -X);
  const I = div(cx(10), Z);
  const VR = times(I, 1000);
  const VC = mul(I, cx(0, -X));
  const phi = -deg(Z);
  return lettered({
    title,
    topic: 'RC in serie',
    intro: `${intro} Bepaal de fasoren van de stroom en de spanningen en teken een fasordiagram met V<sub>s</sub>, I, V<sub>R</sub> en V<sub>C</sub>.`,
    circuit: grid(seriesLoop(['v_s(t) =', '10 cos(500t)'], { kind: 'R', label: '1000 Ω', v: 'v_R' }, { kind: 'C', label: `${uF} µF`, v: 'v_C' })),
    parts: [
      ...phasor('I', '\\mathbf{I}', milli(I), 'mA', [
        `De totale impedantie:${d`\begin{aligned} Z &= R - \frac{j}{\omega C} = 1000 - \frac{j}{500 \cdot ${n(uF)} \cdot 10^{-6}} \\[4pt] &= 1000 - j${n(X)} = ${polarTex(Z, 'Ω')} \end{aligned}`}`,
        `${d`\mathbf{I} = \frac{\mathbf{V}_s}{Z} = \frac{10\angle{0^\circ}}{${polarTex(Z)}} = ${polarTex(milli(I), 'mA')}`}`,
      ]),
      ...phasor('V<sub>R</sub>', '\\mathbf{V}_R', VR, 'V', [`${d`\mathbf{V}_R = R\,\mathbf{I} = ${polarTex(VR, 'V')}`}In fase met de stroom.`]),
      ...phasor('V<sub>C</sub>', '\\mathbf{V}_C', VC, 'V', [`${d`\mathbf{V}_C = -j\frac{1}{\omega C}\,\mathbf{I} = ${n(X)}\angle{-90^\circ} \cdot \mathbf{I} = ${polarTex(VC, 'V')}`}90° achter op de stroom. Controle: ${m`\mathbf{V}_R + \mathbf{V}_C = 10\angle{0^\circ}`}.`]),
      choice('', `Wat is de faserelatie tussen V<sub>s</sub> en I?`, LEADLAG('I', 'V<sub>s</sub>', Number(phi.toFixed(1))).map((s) => s.replace('.', ',')), 0, 1, [
        `De hoek van Z is ${m`${n(-phi)}^\circ`}. Negatief, dus capacitief: de stroom ijlt voor op de spanning.`,
      ]),
    ],
    solution: diagramSolution(vv('V_s', cx(10)), vv('V_R', VR), vv('V_C', VC), iv('I', I)),
  });
}

// ── P5.48 ──

const Z48 = par(cx(100), cx(0, -200));
const V48 = times(Z48, 0.1);
const IR48 = times(V48, 1 / 100);
const IC48 = div(V48, cx(0, -200));

// ── P5.50 ──

const P550: GridSpec = {
  wires: [],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
    { kind: 'L', from: [0, 0], to: [3, 0], label: '50 mH', polarity: { plus: 'from', label: 'v_L', side: 'below' } },
    { kind: 'R', from: [3, 0], to: [3, 2], label: '100 Ω', polarity: { plus: 'from', label: 'v_R', side: 'left' } },
    { kind: 'C', from: [3, 2], to: [0, 2], label: '0,2 µF', side: 'below', polarity: { plus: 'from', label: 'v_C', side: 'above' } },
  ],
  arrows: [{ at: [0.45, 0], dir: 'right', label: 'i', side: 'above' }],
  texts: leftLabel(0, 1, 'v_s(t) =', '10 cos(10⁴t)'),
};

// ── P5.51 ──

const V1_51 = pol(100, -90);
const V2_51 = pol(100, 30);
const D51 = sub(V1_51, V2_51);
const Z51 = cx(100, 50);
const I51 = div(D51, Z51);
const VR51 = times(I51, 100);
const VL51 = mul(I51, cx(0, 50));

const P551: GridSpec = {
  wires: [[[0, 0], [0.4, 0]], [[0, 2], [4, 2]]],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
    { kind: 'R', from: [0.4, 0], to: [2.2, 0], label: '100 Ω', polarity: { plus: 'from', label: 'v_R', side: 'below' } },
    { kind: 'L', from: [2.2, 0], to: [4, 0], label: '0,5 H', polarity: { plus: 'from', label: 'v_L', side: 'below' } },
    { kind: 'V', from: [4, 2], to: [4, 0], plus: 'to' },
  ],
  arrows: [{ at: [0.35, 0], dir: 'right', label: 'i', side: 'above' }],
  texts: [
    ...leftLabel(0, 1, 'v_1(t) =', '100 sin(100t)'),
    { at: [4.38, 0.87], text: 'v_2(t) = 100', anchor: 'start' },
    { at: [4.38, 1.13], text: 'cos(100t + 30°)', anchor: 'start' },
  ],
};

// ── P5.52 ──

const Zp52 = par(cx(100), cx(0, -100));
const Z52 = add(cx(0, 100), Zp52);
const I52 = div(cx(100), Z52);
const V52 = mul(I52, Zp52);
const IR52 = times(V52, 1 / 100);
const IC52 = div(V52, cx(0, -100));

const P552: GridSpec = {
  wires: [
    [[1.9, 0], [3.8, 0]],
    [[0, 2], [3.8, 2]],
  ],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
    { kind: 'L', from: [0, 0], to: [1.9, 0], label: '10 mH', current: { label: 'i', toward: 'to', side: 'below' } },
    { kind: 'R', from: [1.9, 0], to: [1.9, 2], label: '100 Ω', current: { label: 'i_R', toward: 'to', side: 'left' } },
    { kind: 'C', from: [3.8, 0], to: [3.8, 2], label: '1 µF', current: { label: 'i_C', toward: 'to', side: 'left' } },
  ],
  dots: [[1.9, 0], [1.9, 2]],
  texts: leftLabel(0, 1, 'v_s(t) =', '100 cos(10⁴t)'),
};

// ── P5.54/55 ──

const P554: GridSpec = {
  wires: [[[0, 2], [4, 2]]],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: '20∠0° V', side: 'left' },
    { kind: 'R', from: [0, 0], to: [2, 0], label: '5 Ω' },
    { kind: 'L', from: [2, 0], to: [2, 2], label: '+j15 Ω' },
    { kind: 'C', from: [2, 0], to: [4, 0], label: '−j10 Ω' },
    { kind: 'V', from: [4, 2], to: [4, 0], plus: 'to', label: '10∠180° V', side: 'right' },
  ],
  dots: [[2, 0], [2, 2]],
  texts: [{ at: [2, -0.25], text: 'V_1', style: 'voltage' }],
  ground: [2, 2],
};
const Y54 = add(cx(0.2), div(cx(1), cx(0, 15)), div(cx(1), cx(0, -10)));
const V54 = div(cx(4, -1), Y54);

const P555: GridSpec = {
  wires: [[[0, 2], [4, 2]]],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: '10∠0° V', side: 'left' },
    { kind: 'R', from: [0, 0], to: [2, 0], label: '5 Ω' },
    { kind: 'I', from: [2, 0], to: [2, 2], toward: 'to', label: '2∠0° A' },
    { kind: 'L', from: [2, 0], to: [4, 0], label: '+j5 Ω' },
    { kind: 'R', from: [4, 0], to: [4, 2], label: '10 Ω' },
  ],
  dots: [[2, 0], [2, 2]],
  texts: [{ at: [2, -0.25], text: 'V_1', style: 'voltage' }],
  ground: [2, 2],
};

export const AC_CIRCUITS: ExamQuestion[] = [
  lettered({
    title: 'P5.40 · vetgedrukt',
    topic: 'Impedantie',
    intro: `Bepaal de complexe impedantie Z van het netwerk in polaire vorm, voor ω = 500, 1000 en 2000 rad/s.`,
    circuit: grid(P540),
    parts: [
      ...phasor('Z', 'Z', z540(500), 'Ω', z540Steps(500)).map((p) => ({ ...p, question: `ω = 500 rad/s: ${p.question.replace('Hoe', 'hoe').replace('Wat', 'wat')}` })),
      ...phasor('Z', 'Z', z540(1000), 'Ω', [...z540Steps(1000), `De spoel en de condensator heffen elkaar precies op: dit is resonantie.`]).map((p) => ({ ...p, question: `ω = 1000 rad/s: ${p.question.replace('Hoe', 'hoe').replace('Wat', 'wat')}` })),
      ...phasor('Z', 'Z', z540(2000), 'Ω', z540Steps(2000)).map((p) => ({ ...p, question: `ω = 2000 rad/s: ${p.question.replace('Hoe', 'hoe').replace('Wat', 'wat')}` })),
    ],
  }),
  rlSeries('P5.41', 0.2, 'Een weerstand en een spoel staan in serie op een sinusvormige bron.'),
  rlSeries('P5.42', 0.1, 'Dezelfde schakeling als P5.41, maar met een spoel van 0,1 H.'),
  rcSeries('P5.45 · vetgedrukt', 2, 'Een weerstand en een condensator staan in serie op een sinusvormige bron.'),
  rcSeries('P5.46', 1, 'Dezelfde schakeling als P5.45, maar met een condensator van 1 µF.'),
  lettered({
    title: 'P5.48 · vetgedrukt',
    topic: 'RC parallel',
    intro: `Bepaal de fasoren van de spanning en de stromen. Teken een fasordiagram met I<sub>s</sub>, V, I<sub>R</sub> en I<sub>C</sub>.`,
    circuit: grid(parallelBank(['i_s(t) =', '0,1 cos(10⁴t)'], [{ kind: 'R', label: '100 Ω', i: 'i_R' }, { kind: 'C', label: '0,5 µF', i: 'i_C' }])),
    parts: [
      ...phasor('V', '\\mathbf{V}', V48, 'V', [
        `${d`Z_C = \frac{-j}{10^4 \cdot 0{,}5 \cdot 10^{-6}} = -j200\,\Omega`}`,
        `Parallel met de weerstand:${d`\begin{aligned} Z &= \frac{1}{1/100 + 1/(-j200)} \\[4pt] &= \frac{1}{0{,}01 + j0{,}005} = ${polarTex(Z48, 'Ω')} \end{aligned}`}`,
        `${d`\mathbf{V} = Z\,\mathbf{I}_s = ${polarTex(Z48)} \cdot 0{,}1\angle{0^\circ} = ${polarTex(V48, 'V')}`}`,
      ]),
      ...phasor('I<sub>R</sub>', '\\mathbf{I}_R', milli(IR48), 'mA', [`${d`\mathbf{I}_R = \frac{\mathbf{V}}{R} = ${polarTex(milli(IR48), 'mA')}`}`]),
      ...phasor('I<sub>C</sub>', '\\mathbf{I}_C', milli(IC48), 'mA', [`${d`\mathbf{I}_C = \frac{\mathbf{V}}{Z_C} = \frac{${polarTex(V48)}}{200\angle{-90^\circ}} = ${polarTex(milli(IC48), 'mA')}`}Controle: ${m`\mathbf{I}_R + \mathbf{I}_C = 100\angle{0^\circ}\,\mathrm{mA}`}.`]),
      choice('', `Wat is de faserelatie tussen V en I<sub>s</sub>?`, LEADLAG('V', 'I<sub>s</sub>', 26.6).map((s) => s.replace('.', ',')), 1, 1, [
        `${m`\mathbf{V}`} staat op −26,57° en ${m`\mathbf{I}_s`} op 0°: de spanning ijlt na. Dat hoort bij een capacitieve schakeling.`,
      ]),
    ],
    solution: diagramSolution(vv('V', V48), iv('I_s', cx(0.1)), iv('I_R', IR48), iv('I_C', IC48)),
  }),
  lettered({
    title: 'P5.49',
    topic: 'Parallelle resonantie',
    intro: `Bepaal de fasoren I<sub>s</sub>, V, I<sub>R</sub>, I<sub>L</sub> en I<sub>C</sub>. Vergelijk de piekwaarde van i<sub>L</sub>(t) met die van i<sub>s</sub>(t).`,
    circuit: grid(parallelBank(['i_s(t) =', '0,01 cos(10⁴t)'], [{ kind: 'R', label: '1 kΩ', i: 'i_R' }, { kind: 'L', label: '20 mH', i: 'i_L' }, { kind: 'C', label: '0,5 µF', i: 'i_C' }])),
    parts: [
      ...phasor('V', '\\mathbf{V}', cx(10), 'V', [
        `${d`Z_L = j \cdot 10^4 \cdot 0{,}02 = j200\,\Omega`}${d`Z_C = \frac{-j}{10^4 \cdot 0{,}5 \cdot 10^{-6}} = -j200\,\Omega`}`,
        `Spoel en condensator zijn even groot en tegengesteld; parallel heffen ze elkaar op (samen een open verbinding). Dan blijft ${m`Z = R = 1000\,\Omega`} over:${d`\mathbf{V} = 1000 \cdot 0{,}01\angle{0^\circ} = 10\angle{0^\circ}\,\mathrm{V}`}`,
      ]),
      num('', `Hoe groot is de amplitude |I<sub>R</sub>|?`, 'mA', 10, 1, [`${d`\mathbf{I}_R = \frac{10\angle{0^\circ}}{1000} = 10\angle{0^\circ}\,\mathrm{mA}`}De hele bronstroom: ${m`${boxed(10, 'mA')}`}.`]),
      ...phasor('I<sub>L</sub>', '\\mathbf{I}_L', pol(50, -90), 'mA', [`${d`\mathbf{I}_L = \frac{10\angle{0^\circ}}{200\angle{90^\circ}} = 50\angle{-90^\circ}\,\mathrm{mA}`}`]),
      ...phasor('I<sub>C</sub>', '\\mathbf{I}_C', pol(50, 90), 'mA', [`${d`\mathbf{I}_C = \frac{10\angle{0^\circ}}{200\angle{-90^\circ}} = 50\angle{90^\circ}\,\mathrm{mA}`}`]),
      choice('', `De piek van i<sub>L</sub> is 5 keer die van i<sub>s</sub>. Hoe kan dat?`, [
        'Dat kan niet: een takstroom is nooit groter dan de bronstroom',
        'De stroom door de weerstand keert om en telt bij i<sub>L</sub> op',
        'I<sub>L</sub> en I<sub>C</sub> zijn even groot en in tegenfase, dus samen nul: de stroom circuleert tussen spoel en condensator',
      ], 2, 1, [`${m`\mathbf{I}_L + \mathbf{I}_C = 0`}. De KCL klopt: de bron levert alleen ${m`\mathbf{I}_R`}. Spoel en condensator wisselen onderling energie uit; dat heet parallelle resonantie.`]),
    ],
    solution: diagramSolution(vv('V', cx(10)), iv('I_s = I_R', cx(10)), iv('I_L', pol(50, -90)), iv('I_C', pol(50, 90))),
  }),
  lettered({
    title: 'P5.50 · vetgedrukt',
    topic: 'Serieresonantie',
    intro: `Bepaal de fasoren V<sub>s</sub>, I, V<sub>L</sub>, V<sub>R</sub> en V<sub>C</sub>. Vergelijk de piekwaarde van v<sub>L</sub>(t) met die van v<sub>s</sub>(t).`,
    circuit: grid(P550),
    parts: [
      ...phasor('I', '\\mathbf{I}', cx(100), 'mA', [
        `${d`Z_L = j \cdot 10^4 \cdot 0{,}05 = j500\,\Omega`}${d`Z_C = \frac{-j}{10^4 \cdot 0{,}2 \cdot 10^{-6}} = -j500\,\Omega`}`,
        `In serie heffen ze elkaar op: ${m`Z = 100 + j500 - j500 = 100\,\Omega`}.${d`\mathbf{I} = \frac{10\angle{0^\circ}}{100} = 0{,}1\angle{0^\circ}\,\mathrm{A} = 100\angle{0^\circ}\,\mathrm{mA}`}`,
      ]),
      num('', `Hoe groot is de amplitude |V<sub>R</sub>|?`, 'V', 10, 1, [`${d`\mathbf{V}_R = 100 \cdot 0{,}1\angle{0^\circ} = 10\angle{0^\circ}\,\mathrm{V}`}De hele bronspanning: ${m`${boxed(10, 'V')}`}.`]),
      ...phasor('V<sub>L</sub>', '\\mathbf{V}_L', pol(50, 90), 'V', [`${d`\mathbf{V}_L = j500 \cdot 0{,}1 = 50\angle{90^\circ}\,\mathrm{V}`}`]),
      ...phasor('V<sub>C</sub>', '\\mathbf{V}_C', pol(50, -90), 'V', [`${d`\mathbf{V}_C = -j500 \cdot 0{,}1 = 50\angle{-90^\circ}\,\mathrm{V}`}`]),
      choice('', `De piek van v<sub>L</sub> is 5 keer die van v<sub>s</sub>. Hoe kan dat?`, [
        'V<sub>L</sub> en V<sub>C</sub> zijn even groot en in tegenfase, dus ze vallen in de KVL tegen elkaar weg',
        'De spoel wekt zelf extra vermogen op',
        'Dat kan niet: de KVL wordt geschonden',
      ], 0, 1, [`${m`\mathbf{V}_L + \mathbf{V}_C = 0`}, dus ${m`\mathbf{V}_s = \mathbf{V}_R`}: de KVL klopt. Dit is serieresonantie. De spoel en condensator moeten in het echt wel tegen die 50 V kunnen.`]),
    ],
    solution: diagramSolution(vv('V_s = V_R', cx(10)), vv('V_L', pol(50, 90)), vv('V_C', pol(50, -90)), iv('I', cx(1))),
  }),
  lettered({
    title: 'P5.51',
    topic: 'Twee bronnen',
    intro: `Bepaal de fasoren V<sub>1</sub>, V<sub>2</sub>, V<sub>R</sub>, V<sub>L</sub> en I. Teken het fasordiagram op schaal.`,
    circuit: grid(P551),
    parts: [
      angle(`Wat is de hoek van V<sub>1</sub>?`, -90, 1, [`${m`100\sin(100t) = 100\cos(100t - 90^\circ)`}, dus ${m`\mathbf{V}_1 = 100\angle{-90^\circ}\,\mathrm{V}`}: hoek ${m`${boxed(-90, '°')}`}.`]),
      ...phasor('I', '\\mathbf{I}', I51, 'A', [
        `${m`Z = 100 + j100 \cdot 0{,}5 = 100 + j50 = ${polarTex(Z51, 'Ω')}`}. KVL rond de lus geeft:${d`\begin{aligned} \mathbf{I} &= \frac{\mathbf{V}_1 - \mathbf{V}_2}{Z} = \frac{-j100 - (86{,}6 + j50)}{100 + j50} \\[4pt] &= \frac{${polarTex(D51)}}{${polarTex(Z51)}} = ${polarTex(I51, 'A')} \end{aligned}`}`,
      ]),
      ...phasor('V<sub>R</sub>', '\\mathbf{V}_R', VR51, 'V', [`${d`\mathbf{V}_R = 100\,\mathbf{I} = ${polarTex(VR51, 'V')}`}`]),
      ...phasor('V<sub>L</sub>', '\\mathbf{V}_L', VL51, 'V', [`${d`\mathbf{V}_L = j50\,\mathbf{I} = ${polarTex(VL51, 'V')}`}`]),
      num('', `Hoeveel graden ijlt I na op V<sub>1</sub>?`, '°', deg(V1_51) - deg(I51), 1, [`${d`-90^\circ - (${n(deg(I51))}^\circ) = ${boxed(deg(V1_51) - deg(I51), '°')}`}`]),
      num('', `Hoeveel graden ijlt I na op V<sub>L</sub>?`, '°', 90, 1, [`Bij een spoel altijd ${m`${boxed(90, '°')}`}. Controle: ${m`${n(deg(VL51))}^\circ - (${n(deg(I51))}^\circ) = 90^\circ`}.`]),
    ],
    solution: diagramSolution(vv('V_1', V1_51), vv('V_2', V2_51), vv('V_R', VR51), vv('V_L', VL51), iv('I', I51)),
  }),
  lettered({
    title: 'P5.52',
    topic: 'Serie-parallel',
    intro: `Bepaal de fasoren I, I<sub>R</sub> en I<sub>C</sub>. Teken het fasordiagram.`,
    circuit: grid(P552),
    parts: [
      ...phasor('I', '\\mathbf{I}', I52, 'A', [
        `${m`Z_L = j \cdot 10^4 \cdot 0{,}01 = j100\,\Omega`} en ${m`Z_C = -j/(10^4 \cdot 10^{-6}) = -j100\,\Omega`}.`,
        `R en C parallel, daarna de spoel in serie:${d`\begin{aligned} Z_{RC} &= \frac{100 \cdot (-j100)}{100 - j100} = 50 - j50 = ${polarTex(Zp52, 'Ω')} \\ Z &= j100 + 50 - j50 = 50 + j50 = ${polarTex(Z52, 'Ω')} \end{aligned}`}`,
        `${d`\mathbf{I} = \frac{100\angle{0^\circ}}{${polarTex(Z52)}} = ${polarTex(I52, 'A')}`}`,
      ]),
      ...phasor('I<sub>R</sub>', '\\mathbf{I}_R', IR52, 'A', [`De spanning over R en C:${d`\mathbf{V}_{RC} = Z_{RC}\,\mathbf{I} = ${polarTex(V52, 'V')}`}${d`\Rightarrow\; \mathbf{I}_R = \frac{\mathbf{V}_{RC}}{100} = ${polarTex(IR52, 'A')}`}`]),
      ...phasor('I<sub>C</sub>', '\\mathbf{I}_C', IC52, 'A', [`${d`\mathbf{I}_C = \frac{${polarTex(V52)}}{100\angle{-90^\circ}} = ${polarTex(IC52, 'A')}`}Controle: ${m`\mathbf{I}_R + \mathbf{I}_C = 1 - j1 = \mathbf{I}`}.`]),
    ],
    solution: diagramSolution(vv('V_s', cx(100)), iv('I', I52), iv('I_R', IR52), iv('I_C', IC52)),
  }),
  lettered({
    title: 'P5.54 · vetgedrukt',
    topic: 'Knooppuntspanning',
    intro: `Bepaal de knooppuntspanning V<sub>1</sub>. De impedanties staan al in de figuur.`,
    circuit: grid(P554),
    parts: phasor('V<sub>1</sub>', '\\mathbf{V}_1', V54, 'V', [
      `KCL in knooppunt 1, met ${m`10\angle{180^\circ} = -10`}:${d`\frac{\mathbf{V}_1 - 20}{5} + \frac{\mathbf{V}_1}{j15} + \frac{\mathbf{V}_1 - (-10)}{-j10} = 0`}`,
      `Met ${m`1/j = -j`} en ${m`1/(-j) = j`}:${d`\begin{aligned} (0{,}2 - j0{,}0667 + j0{,}1)\,\mathbf{V}_1 &= 4 - j1 \\ (0{,}2 + j0{,}0333)\,\mathbf{V}_1 &= 4 - j1 \end{aligned}`}`,
      `${d`\begin{aligned} \mathbf{V}_1 &= \frac{4 - j1}{0{,}2 + j0{,}0333} = \frac{${polarTex(cx(4, -1))}}{${polarTex(Y54)}} \\[4pt] &= ${polarTex(V54, 'V')} \end{aligned}`}`,
    ]).map((p) => ({ ...p, points: 2 })),
  }),
  lettered({
    title: 'P5.55',
    topic: 'Knooppuntspanning',
    intro: `Bepaal de knooppuntspanning V<sub>1</sub>.`,
    circuit: grid(P555),
    parts: [
      num('', `Hoe groot is de amplitude |V<sub>1</sub>|?`, 'V', 0, 3, [
        `KCL in knooppunt 1 (de 2 A-bron trekt stroom uit het knooppunt):${d`\frac{\mathbf{V}_1 - 10}{5} + 2 + \frac{\mathbf{V}_1}{10 + j5} = 0`}`,
        `${d`\left(0{,}2 + \frac{1}{10 + j5}\right)\mathbf{V}_1 = \frac{10}{5} - 2 = 0 \quad\Rightarrow\quad \mathbf{V}_1 = ${boxed(0, 'V')}`}`,
      ]),
      choice('', `Wat betekent dat voor de tak met de spoel en de 10 Ω?`, [
        'Daar loopt 2 A doorheen',
        'Daar loopt geen stroom: de 2 A door de 5 Ω gaat helemaal door de stroombron',
        'Die tak is kortgesloten door de spoel',
      ], 1, 1, [`Met ${m`\mathbf{V}_1 = 0`} staat er niets over ${m`10 + j5\,\Omega`}. De spanningsbron levert ${m`10/5 = 2\,\mathrm{A}`}, precies wat de stroombron vraagt.`]),
    ],
  }),
];
