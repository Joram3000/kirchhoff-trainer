import type { ExamPart, ExamQuestion, GridElement, GridSpec } from '../types';
import { d, m } from '../utils/tex';
import { add, cx, deg, div, mag, mul, par, pol, sub, times, type Cx } from '../utils/complex';
import { boxed, n } from '../generators/neta/common';
import { choice, grid, num } from './helpers';
import { diagramSolution, equivalents, iv, leftLabel, polarTex, powerTriangle, rectTex, vv } from '../generators/neta/phasorKit';
import { angle, lettered, phasor } from './acHelpers';

/**
 * Netwerken A homework §5.5–5.6: AC power, and Thévenin/Norton equivalents
 * (Hambley P5.62–P5.92). Complex power (p. 266) is not used, as the sheet says.
 */

const SQ2 = Math.SQRT2;
const tan = (degrees: number) => Math.tan((degrees * Math.PI) / 180);
const acos = (pf: number) => (Math.acos(pf) * 180) / Math.PI;

const PQ = ['P > 0 en Q = 0', 'P = 0 en Q > 0', 'P = 0 en Q < 0', 'P > 0 en Q > 0'];
const LEAD = 'Voorijlend (leading)';
const LAG = 'Naijlend (lagging)';
const KIND = ['Capacitief, met Q < 0', 'Capacitief, met Q > 0', 'Inductief, met Q < 0', 'Inductief, met Q > 0'];

// ── P5.76 (effectieve waarden) ──

const VA76 = pol(240, 50);
const VB76 = pol(220, 30);
const D76 = sub(VA76, VB76);
const Z76 = cx(1, 2);
const I76 = div(D76, Z76);
const PA76 = 240 * mag(I76) * Math.cos(((50 - deg(I76)) * Math.PI) / 180);
const PB76 = 220 * mag(I76) * Math.cos(((30 - deg(I76)) * Math.PI) / 180);

const P576: GridSpec = {
  wires: [[[0, 0], [0.3, 0]], [[0, 2], [3.6, 2]]],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
    { kind: 'R', from: [0.3, 0], to: [1.95, 0], label: '1 Ω' },
    { kind: 'L', from: [1.95, 0], to: [3.6, 0], label: '+j2 Ω' },
    { kind: 'V', from: [3.6, 2], to: [3.6, 0], plus: 'to' },
  ],
  arrows: [{ at: [0.35, 0], dir: 'right', label: 'I', side: 'above' }],
  texts: [
    ...leftLabel(0, 1, 'bron A', '240√2∠50° V'),
    { at: [3.98, 0.87], text: 'bron B', anchor: 'start' },
    { at: [3.98, 1.13], text: '220√2∠30° V', anchor: 'start' },
  ],
};

// ── P5.79/80 ──

function sourceLoad(title: string, kind: 'L' | 'C', intro: string): ExamQuestion {
  const isL = kind === 'L';
  const X = isL ? 377 * 0.5 : 1 / (377 * 10e-6);
  const IR = cx(10 * SQ2);
  const IX = cx(0, ((isL ? -1 : 1) * 1000 * SQ2) / X);
  const I = add(IR, IX);
  const P = 10;
  const Q = ((isL ? 1 : -1) * 1000) / X;
  const S = Math.hypot(P, Q);
  const pf = (P / S) * 100;
  const sub = isL ? 'L' : 'C';
  const zTex = isL ? `j377 \\cdot 0{,}5 = j${n(X)}` : `\\frac{-j}{377 \\cdot 10 \\cdot 10^{-6}} = -j${n(X)}`;
  return lettered({
    title,
    topic: 'Vermogen van de bron',
    intro: `${intro} Bepaal de fasor I en het vermogen dat de bron levert.`,
    circuit: grid({
      wires: [
        [[0, 0], [3.2, 0]],
        [[0, 2], [3.2, 2]],
      ],
      elements: [
        { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
        { kind: 'R', from: [1.6, 0], to: [1.6, 2], label: '100 Ω' },
        { kind, from: [3.2, 0], to: [3.2, 2], label: isL ? '0,5 H' : '10 µF' } as GridElement,
      ],
      dots: [[1.6, 0], [1.6, 2]],
      arrows: [{ at: [0.8, 0], dir: 'right', label: 'I', side: 'above' }],
      texts: leftLabel(0, 1, '1000√2∠0° V', 'ω = 377'),
    }),
    parts: [
      ...phasor('I', '\\mathbf{I}', I, 'A', [
        `${d`Z_${sub} = ${zTex}\,\Omega`}`,
        `De bronspanning staat over beide takken:${d`\begin{aligned} \mathbf{I} &= \frac{1000\sqrt2}{100} + \frac{1000\sqrt2}{${isL ? '' : '-'}j${n(X)}} \\[4pt] &= ${rectTex(I)} = ${polarTex(I, 'A')} \end{aligned}`}`,
      ]),
      num('', `Hoe groot is het vermogen P?`, 'kW', P, 1, [`Alleen de weerstand neemt (gemiddeld) vermogen op. Met de effectieve waarde ${m`V_{rms} = 1000\,\mathrm{V}`}:${d`P = \frac{V_{rms}^2}{R} = \frac{1000^2}{100} = ${boxed(P, 'kW')}`}`]),
      num('', `Hoe groot is het reactieve vermogen Q (met teken)?`, 'kVAR', Q, 2, [
        isL
          ? `Alleen de spoel; ${m`Q`} is positief:${d`Q = \frac{V_{rms}^2}{X_L} = \frac{1000^2}{${n(X)}} = ${boxed(Q, 'kVAR')}`}`
          : `Alleen de condensator; daar is de reactantie ${m`X_C = -${n(X)}\,\Omega`}, dus ${m`Q`} is negatief:${d`Q = \frac{V_{rms}^2}{X_C} = \frac{1000^2}{-${n(X)}} = ${boxed(Q, 'kVAR')}`}`,
      ]),
      num('', `Hoe groot is het schijnbare vermogen?`, 'kVA', S, 1, [`${d`V_{rms} I_{rms} = 1000 \cdot \frac{${n(mag(I))}}{\sqrt2} = ${boxed(S, 'kVA')}`}Controle: ${m`\sqrt{P^2 + Q^2}`} geeft hetzelfde.`]),
      num('', `Hoe groot is de arbeidsfactor?`, '%', pf, 1, [`${d`\cos\theta = \frac{P}{V_{rms} I_{rms}} = \frac{${n(P)}}{${n(S)}} = ${boxed(pf, '%')}`}`]),
      choice('', `Is de arbeidsfactor voorijlend of naijlend?`, [LEAD, LAG], isL ? 1 : 0, 1, [
        isL ? `De stroom ijlt na op de spanning (hoek ${m`${n(deg(I))}^\circ`}): inductief, dus naijlend.` : `De stroom ijlt voor op de spanning (hoek ${m`+${n(deg(I))}^\circ`}): capacitief, dus voorijlend.`,
      ]),
    ],
    solution: [diagramSolution(vv('V_s', cx(1000 * SQ2)), iv('I', I), iv('I_R', IR), iv(`I_${sub}`, IX)), powerTriangle(P, Q)],
  });
}

const S69 = 15 * 15 * Math.hypot(100, 50);

const I78 = 2500 / 220;
const R78 = 1500 / I78 ** 2;
const X78 = 2000 / I78 ** 2;

export const AC_POWER: ExamQuestion[] = [
  lettered({
    title: 'P5.62',
    topic: 'Eenheden',
    intro: `Welke eenheden gebruiken we voor de drie soorten vermogen?`,
    circuit: null,
    parts: [
      choice('', `Werkelijk vermogen P (real power)?`, ['VA', 'W', 'VAR', 'J'], 1, 1, [`${m`P`} is het gemiddelde opgenomen vermogen, in <b>watt</b>.`]),
      choice('', `Reactief vermogen Q (reactive power)?`, ['VAR', 'VA', 'W', 'Ω'], 0, 1, [`${m`Q`} heeft dezelfde dimensie, maar we schrijven <b>VAR</b> (volt-ampère reactief) om het uit elkaar te houden.`]),
      choice('', `Schijnbaar vermogen (apparent power)?`, ['W', 'VAR', 'VA'], 2, 1, [`${m`V_{rms} I_{rms}`} in <b>VA</b> (volt-ampère).`]),
    ],
  }),
  lettered({
    title: 'P5.63',
    topic: 'Arbeidsfactor',
    intro: `Hoe hangen de arbeidsfactor (power factor) en de vermogenshoek θ (power angle) samen?`,
    circuit: null,
    parts: [
      choice('', `Welke formule klopt?`, ['PF = tan θ', 'PF = sin θ', 'PF = θ/90°', 'PF = cos θ'], 3, 1, [`${d`\text{PF} = \cos\theta = \frac{P}{V_{rms} I_{rms}}`}`]),
      choice('', `Wat is θ?`, [
        'De hoek van de spanning min de hoek van de stroom: θ = θ<sub>v</sub> − θ<sub>i</sub>',
        'De hoek van de stroom min de hoek van de spanning: θ = θ<sub>i</sub> − θ<sub>v</sub>',
        'De hoek van de spanning',
      ], 0, 1, [`${m`\theta = \theta_v - \theta_i`}, en dat is ook de hoek van de impedantie. Omdat ${m`\cos\theta = \cos(-\theta)`} zet je er bij of de stroom voor- of naijlt.`]),
    ],
  }),
  lettered({
    title: 'P5.64',
    topic: 'Teken van P en Q',
    intro: `Er staat een wisselspanning (niet nul) op het element. Zijn P en Q positief, negatief of nul?`,
    circuit: null,
    parts: [
      choice('', `Een zuivere weerstand?`, PQ, 0, 1, [`${m`\theta = 0`}: ${m`P = V_{rms}I_{rms}\cos 0 > 0`} en ${m`Q = V_{rms}I_{rms}\sin 0 = 0`}.`]),
      choice('', `Een zuivere spoel?`, PQ, 1, 1, [`${m`\theta = 90^\circ`}: ${m`P = 0`} en ${m`Q = V_{rms}I_{rms} > 0`}. De spoel neemt energie op en geeft die weer terug.`]),
      choice('', `Een zuivere condensator?`, PQ, 2, 1, [`${m`\theta = -90^\circ`}: ${m`P = 0`} en ${m`Q = -V_{rms}I_{rms} < 0`}.`]),
    ],
  }),
  lettered({
    title: 'P5.65',
    topic: 'Voor- en naijlend',
    intro: `Een belasting heeft een voorijlende (leading) of een naijlende (lagging) arbeidsfactor. Is hij capacitief of inductief, en wat is het teken van Q?`,
    circuit: null,
    parts: [
      choice('', `Voorijlende arbeidsfactor?`, KIND, 0, 1, [`"Voorijlend" gaat over de <b>stroom</b> ten opzichte van de spanning. Stroom voor: condensatorgedrag, ${m`\theta < 0`}, dus ${m`Q < 0`}.`]),
      choice('', `Naijlende arbeidsfactor?`, KIND, 3, 1, [`De stroom ijlt na: spoelgedrag, ${m`\theta > 0`}, dus ${m`Q > 0`}.`]),
    ],
  }),
  lettered({
    title: 'P5.66 (a)',
    topic: 'Vermogensdriehoek',
    intro: `Schets een vermogensdriehoek voor een inductieve belasting, benoem de zijden en geef de vermogenshoek aan.`,
    circuit: null,
    parts: [
      choice('', `Wat staat er bij de horizontale zijde, de verticale zijde en de schuine zijde?`, [
        'Q, P en V<sub>rms</sub>I<sub>rms</sub>',
        'P, V<sub>rms</sub>I<sub>rms</sub> en Q',
        'P, Q en V<sub>rms</sub>I<sub>rms</sub>',
      ], 2, 1, [`${m`P`} horizontaal, ${m`Q`} verticaal, en Pythagoras: ${m`P^2 + Q^2 = (V_{rms}I_{rms})^2`}.`]),
      choice('', `Welke kant wijst Q op?`, ['Omhoog', 'Omlaag'], 0, 1, [`Inductief: ${m`Q > 0`}, dus omhoog. De hoek θ zit tussen ${m`P`} en de schuine zijde.`]),
    ],
    solution: powerTriangle(4, 3, { P: 'P', Q: 'Q > 0', S: 'V_{rms}I_{rms}' }),
  }),
  lettered({
    title: 'P5.66 (b)',
    topic: 'Vermogensdriehoek',
    intro: `Doe hetzelfde voor een capacitieve belasting.`,
    circuit: null,
    parts: [
      choice('', `Wat verandert er ten opzichte van de inductieve driehoek?`, [
        'P wijst naar links',
        'P en Q wisselen van plaats',
        'Q wijst omlaag en θ is negatief',
        'Niets',
      ], 2, 1, [`Capacitief: ${m`Q < 0`} en ${m`\theta < 0`}. ${m`P`} blijft positief, want een passieve belasting neemt vermogen op.`]),
    ],
    solution: powerTriangle(4, -3, { P: 'P', Q: 'Q < 0', S: 'V_{rms}I_{rms}' }),
  }),
  lettered({
    title: 'P5.68',
    topic: 'Arbeidsfactorcorrectie',
    intro: `Wat bedoelen we met arbeidsfactorcorrectie (power-factor correction)?`,
    circuit: null,
    parts: [
      choice('', `Welke omschrijving klopt?`, [
        'De weerstand van de belasting verlagen, zodat hij meer vermogen opneemt',
        'Een element toevoegen dat het reactieve vermogen van de belasting opheft, zodat de bron minder stroom hoeft te leveren bij hetzelfde P',
        'De frequentie van de bron aanpassen tot de belasting in resonantie is',
      ], 1, 1, [`Zonder correctie loopt er extra stroom heen en weer voor ${m`Q`}. Die stroom geeft verlies in de leidingen. Met correctie gaat de arbeidsfactor naar 100 %.`]),
      choice('', `Welk element zet je parallel aan een inductieve belasting?`, ['Een weerstand', 'Een spoel', 'Een condensator'], 2, 1, [`De belasting heeft ${m`Q > 0`}. Een condensator heeft ${m`Q < 0`} en neemt zelf geen ${m`P`} op.`]),
    ],
  }),
  lettered({
    title: 'P5.69 · vetgedrukt',
    topic: 'Vermogen van een belasting',
    intro: `Een belasting heeft impedantie \\(Z = 100 - j50\\,\\Omega\\). De stroom erdoor is \\(\\mathbf{I} = 15\\sqrt2\\angle{30^\\circ}\\,\\mathrm{A}\\).`,
    circuit: null,
    parts: [
      choice('', `Is de belasting inductief of capacitief?`, ['Inductief', 'Capacitief'], 1, 1, [`Het imaginaire deel van Z is negatief: <b>capacitief</b>, met een voorijlende arbeidsfactor.`]),
      num('', `Hoe groot is de arbeidsfactor?`, '%', (100 / Math.hypot(100, 50)) * 100, 1, [`${d`\theta = \arctan\frac{-50}{100} = -26{,}57^\circ \quad\Rightarrow\quad \cos\theta = ${boxed((100 / Math.hypot(100, 50)) * 100, '%')}`}De hoek van 30° van de stroom doet er niet toe.`]),
      num('', `Hoe groot is het vermogen P?`, 'kW', 22.5, 1, [`${m`I_{rms} = 15\sqrt2/\sqrt2 = 15\,\mathrm{A}`}:${d`P = I_{rms}^2 R = 15^2 \cdot 100 = ${boxed(22.5, 'kW')}`}`]),
      num('', `Hoe groot is het reactieve vermogen Q (met teken)?`, 'kVAR', -11.25, 1, [`${d`Q = I_{rms}^2 X = 15^2 \cdot (-50) = ${boxed(-11.25, 'kVAR')}`}`]),
      num('', `Hoe groot is het schijnbare vermogen?`, 'kVA', S69 / 1000, 1, [`${d`\sqrt{P^2 + Q^2} = \sqrt{22{,}5^2 + 11{,}25^2} = ${boxed(S69 / 1000, 'kVA')}`}`]),
    ],
    solution: powerTriangle(22.5, -11.25),
  }),
  lettered({
    title: 'P5.76 · vetgedrukt',
    topic: 'Vermogen van bronnen',
    intro: `Bepaal het vermogen van elke bron. Levert de bron energie of neemt hij die op?`,
    circuit: grid(P576),
    parts: [
      num('', `Hoe groot is de effectieve waarde van de stroom?`, 'A', mag(I76), 2, [
        `Reken meteen met effectieve waarden (de factor ${m`\sqrt2`} valt weg):${d`\begin{aligned} \mathbf{V}_A - \mathbf{V}_B &= 240\angle{50^\circ} - 220\angle{30^\circ} \\ &= ${rectTex(D76)} = ${polarTex(D76, 'V')} \end{aligned}`}`,
        `${d`\mathbf{I}_{rms} = \frac{${polarTex(D76)}}{1 + j2} = \frac{${polarTex(D76)}}{${polarTex(Z76)}} = ${polarTex(I76, 'A')}`}Dus ${m`I_{rms} = ${boxed(mag(I76), 'A')}`}.`,
      ]),
      num('', `Hoe groot is het vermogen van bron A?`, 'kW', PA76 / 1000, 2, [`${d`\begin{aligned} P_A &= V_{rms} I_{rms}\cos(\theta_v - \theta_i) \\ &= 240 \cdot ${n(mag(I76))} \cdot \cos(50^\circ - ${n(deg(I76))}^\circ) \\ &= ${boxed(PA76 / 1000, 'kW')} \end{aligned}`}`]),
      choice('', `Levert bron A energie of neemt hij energie op?`, ['Hij neemt op', 'Hij levert'], 1, 1, [`De stroom komt uit de + klem van A en het resultaat is positief: A <b>levert</b>.`]),
      num('', `Hoe groot is het vermogen van bron B?`, 'kW', PB76 / 1000, 2, [`${d`P_B = 220 \cdot ${n(mag(I76))} \cdot \cos(30^\circ - ${n(deg(I76))}^\circ) = ${boxed(PB76 / 1000, 'kW')}`}`]),
      choice('', `Levert bron B energie of neemt hij energie op?`, ['Hij neemt op', 'Hij levert'], 0, 1, [
        `De stroom gaat de + klem van B in en het resultaat is positief: B <b>neemt op</b>. Controle: het verschil ${m`P_A - P_B = ${n((PA76 - PB76) / 1000)}\,\mathrm{kW}`} gaat in de weerstand zitten, ${m`I_{rms}^2 \cdot 1\,\Omega`}.`,
      ]),
    ],
    solution: diagramSolution(vv('V_A', VA76), vv('V_B', VB76), iv('I', I76)),
  }),
  lettered({
    title: 'P5.78',
    topic: 'R en L uit het vermogen',
    intro: `Een bron van 220 V (effectief), 60 Hz levert vermogen aan een weerstand in serie met een spoel. Het werkelijke vermogen is 1500 W, het schijnbare vermogen 2500 VA. (Het boek schrijft hier VAR, maar schijnbaar vermogen is in VA.)`,
    circuit: null,
    parts: [
      num('', `Hoe groot is de effectieve waarde van de stroom?`, 'A', I78, 1, [`${d`I_{rms} = \frac{2500}{220} = ${boxed(I78, 'A')}`}`]),
      num('', `Hoe groot is de weerstand R?`, 'Ω', R78, 2, [`${d`R = \frac{P}{I_{rms}^2} = \frac{1500}{${n(I78)}^2} = ${boxed(R78, 'Ω')}`}`]),
      num('', `Hoe groot is de inductantie L?`, 'mH', (X78 / (120 * Math.PI)) * 1000, 3, [
        `${d`Q = \sqrt{2500^2 - 1500^2} = 2000\,\mathrm{VAR}`}${d`\Rightarrow\; X = \frac{Q}{I_{rms}^2} = ${n(X78)}\,\Omega`}`,
        `${d`L = \frac{X}{\omega} = \frac{${n(X78)}}{2\pi \cdot 60} = ${boxed((X78 / (120 * Math.PI)) * 1000, 'mH')}`}`,
      ]),
    ],
    solution: powerTriangle(1500, 2000),
  }),
  sourceLoad('P5.79 · vetgedrukt', 'L', 'Een weerstand en een spoel staan parallel op een bron.'),
  sourceLoad('P5.80 · vetgedrukt', 'C', 'Dezelfde schakeling als P5.79, met een condensator van 10 µF in plaats van de spoel.'),
];

// ── §5.6 ──

const QA82 = 5 * tan(acos(0.9));
const QB82 = -10 * tan(acos(0.8));
const Q82 = QA82 + QB82;
const S82 = Math.hypot(15, Q82);

const P582: GridSpec = {
  wires: [
    [[0, 0], [3.3, 0]],
    [[0, 2], [3.3, 2]],
  ],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to' },
    { kind: 'box', name: 'A', from: [1.7, 0], to: [1.7, 2], current: { label: 'I_A', toward: 'to', side: 'right' } },
    { kind: 'box', name: 'B', from: [3.3, 0], to: [3.3, 2], current: { label: 'I_B', toward: 'to', side: 'right' } },
  ],
  dots: [[1.7, 0], [1.7, 2]],
  arrows: [{ at: [0.85, 0], dir: 'right', label: 'I_{lijn}', side: 'above' }],
  texts: leftLabel(0, 1, '1 kV rms', '60 Hz'),
};

/** Parts (b) and (c) of P5.89 and P5.90: maximum power for any load, and for a resistive one. */
function maxPower(Vt: Cx, Zt: Cx): ExamPart[] {
  const V = mag(Vt);
  const any = (V * V) / (8 * Zt.re);
  const R = mag(Zt);
  const I = V / mag(add(Zt, cx(R)));
  const res = 0.5 * I * I * R;
  return [
    num('', `Hoeveel vermogen kan de schakeling maximaal leveren als de belasting elke complexe waarde mag hebben?`, 'W', any, 2, [
      `Kies ${m`Z_L = Z_t^* = ${rectTex(cx(Zt.re, -Zt.im), 'Ω')}`}: de reactanties vallen weg.${d`\mathbf{I} = \frac{\mathbf{V}_t}{Z_t + Z_t^*} = \frac{${polarTex(Vt)}}{${n(2 * Zt.re)}} \quad\Rightarrow\quad I_m = ${n(V / (2 * Zt.re))}\,\mathrm{A}`}`,
      `${d`P = I_{rms}^2 R_L = \left(\frac{${n(V / (2 * Zt.re))}}{\sqrt2}\right)^2 \cdot ${n(Zt.re)} = ${boxed(any, 'W')}`}`,
    ]),
    num('', `De belasting mag nu alleen een weerstand zijn. Welke waarde geeft het meeste vermogen?`, 'Ω', R, 1, [`${d`R_L = |Z_t| = \sqrt{${n(Zt.re)}^2 + ${n(Zt.im)}^2} = ${boxed(R, 'Ω')}`}`]),
    num('', `Hoeveel vermogen krijgt die weerstand?`, 'W', res, 2, [
      `${d`I_m = \frac{|\mathbf{V}_t|}{|Z_t + R_L|} = \frac{${n(V)}}{|${rectTex(add(Zt, cx(R)))}|} = ${n(I)}\,\mathrm{A}`}`,
      `${d`P = \left(\frac{${n(I)}}{\sqrt2}\right)^2 \cdot ${n(R)} = ${boxed(res, 'W')}`}Minder dan met de complex geconjugeerde belasting, zoals het hoort.`,
    ]),
  ];
}

const ZT89 = cx(100, 50);
const VT89 = cx(200);
const IN89 = div(VT89, ZT89);

const P589: GridSpec = {
  wires: [
    [[0, 0], [1.5, 0]],
    [[0, 2], [3.6, 2]],
  ],
  elements: [
    { kind: 'R', from: [0, 0], to: [0, 2], label: '100 Ω', side: 'left' },
    { kind: 'I', from: [1.5, 2], to: [1.5, 0], toward: 'to', label: '2∠0° A', side: 'right' },
    { kind: 'L', from: [1.5, 0], to: [3.6, 0], label: '+j50 Ω' },
  ],
  dots: [[1.5, 0], [1.5, 2]],
  terminals: [{ at: [3.6, 0], label: 'a' }, { at: [3.6, 2], label: 'b' }],
};

const ZT90 = par(cx(10), cx(0, 5));
const IN90 = add(pol(10, 45), cx(5));
const VT90 = mul(IN90, ZT90);

const P590: GridSpec = {
  wires: [
    [[1.9, 0], [4.8, 0]],
    [[0, 2], [4.8, 2]],
  ],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: '100∠45° V', side: 'left' },
    { kind: 'R', from: [0, 0], to: [1.9, 0], label: '10 Ω' },
    { kind: 'L', from: [1.9, 0], to: [1.9, 2], label: '+j5 Ω', side: 'left' },
    { kind: 'I', from: [3.2, 2], to: [3.2, 0], toward: 'to', label: '5∠0° A', side: 'right' },
  ],
  dots: [[1.9, 0], [1.9, 2], [3.2, 0], [3.2, 2]],
  terminals: [{ at: [4.8, 0], label: 'a' }, { at: [4.8, 2], label: 'b' }],
};

const VT92 = times(cx(4, 3), 2);

const P592: GridSpec = {
  wires: [[[0, 2], [4, 2]]],
  elements: [
    { kind: 'R', from: [0, 0], to: [0, 2], label: '4 Ω', side: 'left' },
    { kind: 'L', from: [0, 0], to: [1.9, 0], label: '+j3 Ω' },
    { kind: 'I', from: [1.9, 2], to: [1.9, 0], toward: 'to', label: '2∠0° A', side: 'right' },
    { kind: 'C', from: [1.9, 0], to: [4, 0], label: '−j3 Ω' },
  ],
  dots: [[1.9, 0], [1.9, 2]],
  terminals: [{ at: [4, 0], label: 'a' }, { at: [4, 2], label: 'b' }],
};

export const AC_THEVENIN: ExamQuestion[] = [
  lettered({
    title: 'P5.82',
    topic: 'Twee belastingen (§5.5)',
    intro: `Twee belastingen staan parallel op een lijn van 1 kV (effectief), 60 Hz. Belasting A neemt 5 kW op met een arbeidsfactor van 90 % naijlend. Belasting B neemt 10 kW op met een arbeidsfactor van 80 % voorijlend.`,
    circuit: grid(P582),
    parts: [
      num('', `Hoe groot is het vermogen P dat de bron levert?`, 'kW', 15, 1, [`Vermogens tel je gewoon op: ${m`P = 5 + 10 = ${boxed(15, 'kW')}`}.`]),
      num('', `Hoe groot is het reactieve vermogen Q van de bron (met teken)?`, 'kVAR', Q82, 3, [
        `A is naijlend, dus ${m`Q_A > 0`}:${d`Q_A = P_A\tan(\arccos 0{,}9) = 5 \cdot 0{,}4843 = ${n(QA82)}\,\mathrm{kVAR}`}`,
        `B is voorijlend, dus ${m`Q_B < 0`}:${d`Q_B = -P_B\tan(\arccos 0{,}8) = -10 \cdot 0{,}75 = -7{,}5\,\mathrm{kVAR}`}`,
        `${d`Q = ${n(QA82)} - 7{,}5 = ${boxed(Q82, 'kVAR')}`}`,
      ]),
      num('', `Hoe groot is het schijnbare vermogen van de bron?`, 'kVA', S82, 1, [`${d`\sqrt{15^2 + (${n(Q82)})^2} = ${boxed(S82, 'kVA')}`}De schijnbare vermogens van A en B mag je <b>niet</b> optellen.`]),
      num('', `Hoe groot is de arbeidsfactor die de bron ziet?`, '%', (15 / S82) * 100, 1, [`${d`\cos\theta = \frac{15}{${n(S82)}} = ${boxed((15 / S82) * 100, '%')}`}`]),
      choice('', `Is die voorijlend of naijlend?`, [LEAD, LAG], 0, 1, [`${m`Q < 0`}: samen capacitief, dus voorijlend.`]),
    ],
    solution: powerTriangle(15, Q82),
  }),
  lettered({
    title: 'P5.86',
    topic: 'Thévenin en Norton',
    intro: `Waaruit bestaan een Thévenin- en een Norton-equivalent bij wisselstroom, en hoe bepaal je de waarden?`,
    circuit: null,
    parts: [
      choice('', `Waaruit bestaat het Thévenin-equivalent?`, [
        'Een stroombronfasor parallel met een weerstand',
        'Een spanningsbronfasor V<sub>t</sub> in serie met een complexe impedantie Z<sub>t</sub>',
        'Een spanningsbronfasor V<sub>t</sub> parallel met een impedantie Z<sub>t</sub>',
      ], 1, 1, [`Hetzelfde als bij gelijkstroom, maar met fasoren en een complexe impedantie in plaats van een weerstand.`]),
      choice('', `Waaruit bestaat het Norton-equivalent?`, [
        'Een stroombronfasor I<sub>n</sub> parallel met Z<sub>t</sub>',
        'Een stroombronfasor I<sub>n</sub> in serie met Z<sub>t</sub>',
        'Een spanningsbronfasor in serie met een condensator',
      ], 0, 1, [`Met dezelfde ${m`Z_t`} als bij Thévenin.`]),
      choice('', `Hoe bepaal je V<sub>t</sub>, I<sub>n</sub> en Z<sub>t</sub>?`, [
        'V<sub>t</sub> is de bronspanning, I<sub>n</sub> de bronstroom, Z<sub>t</sub> hun product',
        'V<sub>t</sub> is de kortsluitspanning, I<sub>n</sub> de openklemstroom, Z<sub>t</sub> = I<sub>n</sub>/V<sub>t</sub>',
        'V<sub>t</sub> is de openklemspanning, I<sub>n</sub> de kortsluitstroom, Z<sub>t</sub> = V<sub>t</sub>/I<sub>n</sub>',
      ], 2, 1, [`${d`\mathbf{V}_t = \mathbf{V}_{oc} \qquad \mathbf{I}_n = \mathbf{I}_{sc} \qquad Z_t = \frac{\mathbf{V}_{oc}}{\mathbf{I}_{sc}}`}Zonder afhankelijke bronnen kun je ${m`Z_t`} ook vinden door de bronnen op nul te zetten en in de klemmen te kijken.`]),
    ],
  }),
  lettered({
    title: 'P5.87 · vetgedrukt',
    topic: 'Maximaal vermogen',
    intro: `Welke belastingsimpedantie krijgt het maximale vermogen?`,
    circuit: null,
    parts: [
      choice('', `Als de belasting elke complexe waarde mag hebben?`, [m`Z_L = Z_t`, m`Z_L = -Z_t`, m`Z_L = |Z_t|`, m`Z_L = Z_t^*`], 3, 1, [`De complex geconjugeerde: de reactanties heffen elkaar op en de weerstanden zijn gelijk.`]),
      choice('', `Als de belasting een zuivere weerstand moet zijn?`, [m`R_L = R_t`, m`R_L = |Z_t|`, m`R_L = X_t`, m`R_L = 2R_t`], 1, 1, [`De weerstand is dan gelijk aan de grootte van de Thévenin-impedantie. (Alleen als ${m`Z_t`} reëel is, is dat ${m`R_t`}.)`]),
    ],
  }),
  lettered({
    title: 'P5.88',
    topic: 'Belastingsspanning',
    intro: `Een belasting hangt aan een Thévenin-schakeling met een wisselspanningsbron.`,
    circuit: null,
    parts: [
      choice('', `Kan de spanning over de belasting groter zijn dan de Thévenin-spanning (in amplitude)?`, [
        'Nee, door de spanningsdeler is hij altijd kleiner',
        'Ja, dat kan',
        'Alleen als de belasting een weerstand is',
      ], 1, 1, [`${d`\mathbf{V}_L = \mathbf{V}_t\,\frac{Z_L}{Z_t + Z_L}`}Bij complexe getallen kan ${m`|Z_t + Z_L|`} kleiner zijn dan ${m`|Z_L|`}.`]),
      choice('', `Onder welke voorwaarde?`, [
        'De reactanties van Z<sub>t</sub> en Z<sub>L</sub> hebben een tegengesteld teken en heffen elkaar (deels) op',
        'Z<sub>t</sub> en Z<sub>L</sub> zijn allebei inductief',
        'Z<sub>t</sub> is een zuivere weerstand',
      ], 0, 1, [`Voorbeeld: ${m`Z_t = 100 + j500\,\Omega`} en ${m`Z_L = -j500\,\Omega`}. Dan is ${m`|\mathbf{V}_L| = \frac{500}{100}|\mathbf{V}_t| = 5|\mathbf{V}_t|`}. Dat is de resonantie van P5.50.`]),
    ],
  }),
  lettered({
    title: 'P5.89 · vetgedrukt',
    topic: 'Thévenin en Norton',
    intro: `Bepaal het Thévenin- en het Norton-equivalent en het maximale vermogen. (Fasoren geven piekwaarden.)`,
    circuit: grid(P589),
    parts: [
      ...phasor('V<sub>t</sub>', '\\mathbf{V}_t', VT89, 'V', [`Met open klemmen loopt er geen stroom door de spoel; alle 2 A gaat door de 100 Ω:${d`\mathbf{V}_t = 100 \cdot 2\angle{0^\circ} = ${polarTex(VT89, 'V')}`}`]),
      ...phasor('Z<sub>t</sub>', 'Z_t', ZT89, 'Ω', [`Stroombron op nul (open): de weerstand en de spoel staan in serie.${d`Z_t = 100 + j50 = ${polarTex(ZT89, 'Ω')}`}`]),
      ...phasor('I<sub>n</sub>', '\\mathbf{I}_n', IN89, 'A', [`${d`\mathbf{I}_n = \frac{\mathbf{V}_t}{Z_t} = \frac{200\angle{0^\circ}}{${polarTex(ZT89)}} = ${polarTex(IN89, 'A')}`}`]),
      ...maxPower(VT89, ZT89),
    ],
    solution: equivalents('200∠0° V', '100 + j50 Ω', '1,789∠−26,57° A'),
  }),
  lettered({
    title: 'P5.90 · vetgedrukt',
    topic: 'Thévenin en Norton',
    intro: `Bepaal het Thévenin- en het Norton-equivalent en het maximale vermogen. (Fasoren geven piekwaarden.)`,
    circuit: grid(P590),
    parts: [
      ...phasor('Z<sub>t</sub>', 'Z_t', ZT90, 'Ω', [`Bronnen op nul: de spanningsbron wordt een kortsluiting, de stroombron een open verbinding. De 10 Ω en de spoel staan dan parallel:${d`Z_t = \frac{10 \cdot j5}{10 + j5} = ${rectTex(ZT90)} = ${polarTex(ZT90, 'Ω')}`}`]),
      ...phasor('I<sub>n</sub>', '\\mathbf{I}_n', IN90, 'A', [`Sluit de klemmen kort: over de spoel staat dan 0 V, dus daar loopt niets door.${d`\begin{aligned} \mathbf{I}_n &= \frac{100\angle{45^\circ}}{10} + 5\angle{0^\circ} \\[4pt] &= 7{,}071 + j7{,}071 + 5 = ${polarTex(IN90, 'A')} \end{aligned}`}`]),
      ...phasor('V<sub>t</sub>', '\\mathbf{V}_t', VT90, 'V', [`${d`\begin{aligned} \mathbf{V}_t &= Z_t\,\mathbf{I}_n = ${polarTex(ZT90)} \cdot ${polarTex(IN90)} \\ &= ${polarTex(VT90, 'V')} \end{aligned}`}`]),
      ...maxPower(VT90, ZT90),
    ],
    solution: equivalents('62,56∠93,80° V', '2 + j4 Ω', '13,99∠30,36° A'),
  }),
  lettered({
    title: 'P5.92 · vetgedrukt',
    topic: 'Thévenin en Norton',
    intro: `Teken het Thévenin- en het Norton-equivalent met de waarden en de klemmen a en b erbij.`,
    circuit: grid(P592),
    parts: [
      ...phasor('V<sub>t</sub>', '\\mathbf{V}_t', VT92, 'V', [`Met open klemmen loopt er geen stroom door de condensator, dus geen spanning erover. De 2 A gaat door de spoel en de 4 Ω:${d`\mathbf{V}_t = 2\angle{0^\circ} \cdot (4 + j3) = 8 + j6 = ${polarTex(VT92, 'V')}`}`]),
      num('', `Hoe groot is Z<sub>t</sub>? (Hij is zuiver reëel.)`, 'Ω', 4, 2, [`Stroombron open, alles in serie:${d`Z_t = 4 + j3 - j3 = ${boxed(4, 'Ω')}`}De reactanties vallen weg: ${m`Z_t`} is een gewone weerstand.`]),
      ...phasor('I<sub>n</sub>', '\\mathbf{I}_n', times(VT92, 1 / 4), 'A', [`${d`\mathbf{I}_n = \frac{\mathbf{V}_t}{Z_t} = \frac{${polarTex(VT92)}}{4} = ${polarTex(times(VT92, 1 / 4), 'A')}`}`]),
    ],
    solution: equivalents('10∠36,87° V', '4 Ω', '2,5∠36,87° A', true),
  }),
];
