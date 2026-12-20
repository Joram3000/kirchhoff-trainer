import type { Exam, ExamQuestion, GridSpec } from '../types';
import { d, m } from '../utils/tex';
import { choice, grid, num, sampled, wave } from './helpers';
import { elementFigure, acResistorFigure, boxed, n, clean, normDeg } from '../generators/neta/common';
import { givenPanel, waveSolution, type Seg } from '../generators/neta/waveforms';
import { cosine, powerPanels } from '../generators/neta/sinusoid';
import { PHASORS } from './huiswerkAFasoren';
import { AC_CIRCUITS } from './huiswerkASchakelingen';
import { AC_POWER, AC_THEVENIN } from './huiswerkAVermogen';

/**
 * The Netwerken A homework sheet: Hambley problems P3.1–P3.65 and P5.3–P5.9
 * here, §5.2–5.6 in the huiswerkA* files beside it; figures redrawn. "Sketch to scale" questions become the values
 * you read off a correct sketch, with the sketch itself shown after grading;
 * the explain-questions are multiple choice.
 */

// ── §3.1–3.3 · Capaciteit ──────────────────────────────────────────

const P311_SEGS: Seg[] = [
  { t0: 0, t1: 2, x0: 0, x1: 80, y: 20 },
  { t0: 2, t1: 3, x0: 80, x1: 80, y: 0 },
  { t0: 3, t1: 5, x0: 80, x1: 0, y: -20 },
  { t0: 5, t1: 6, x0: 0, x1: 0, y: 0 },
];

const P314_SEGS: Seg[] = [
  { t0: 0, t1: 1, x0: 10, x1: 10 + 100 / 3, y: 100 },
  { t0: 1, t1: 2, x0: 10 + 100 / 3, x1: 10, y: -100 },
  { t0: 2, t1: 3, x0: 10, x1: 10, y: 0 },
];

const P324A: GridSpec = {
  wires: [
    [[0, 0], [1.1, 0]],
    [[0, 2], [3, 2]],
  ],
  elements: [
    { kind: 'C', from: [1.1, 0], to: [1.1, 2], label: '6 µF', value: 6 },
    { kind: 'C', from: [1.1, 0], to: [3, 0], label: '4 µF', value: 4 },
    { kind: 'C', from: [3, 0], to: [3, 2], label: '4 µF', value: 4 },
  ],
  dots: [[1.1, 0], [1.1, 2]],
  terminals: [{ at: [0, 0] }, { at: [0, 2] }],
};

/** The diagonal 4 µF of Figure P3.24(b) redrawn upright: it still joins the top right node to the bottom left one. */
const P324B: GridSpec = {
  wires: [
    [[-1, 0], [0, 0]],
    [[-1, 2.4], [0, 2.4]],
    [[1.6, 0], [4, 0]],
    [[0, 2.4], [2.5, 2.4]],
  ],
  elements: [
    { kind: 'C', from: [0, 0], to: [0, 2.4], label: '10 µF', side: 'left', value: 10 },
    { kind: 'C', from: [0, 0], to: [1.6, 0], label: '4 µF', value: 4 },
    { kind: 'C', from: [2.5, 0], to: [2.5, 2.4], label: '4 µF', value: 4 },
    { kind: 'C', from: [4, 0], to: [4, 2.4], label: '2 µF', value: 2 },
    { kind: 'C', from: [2.5, 2.4], to: [4, 2.4], label: '2 µF', side: 'below', value: 2 },
  ],
  dots: [[0, 0], [0, 2.4], [2.5, 0], [2.5, 2.4]],
  terminals: [{ at: [-1, 0] }, { at: [-1, 2.4] }],
};

const P325A: GridSpec = {
  wires: [
    [[0, 2], [5.4, 2]],
    [[1.6, 0], [2.5, 0]],
    [[4.1, 0], [5.4, 0]],
    [[2.5, 0], [2.5, 0.6]],
    [[2.5, 2], [2.5, 1.4]],
  ],
  elements: [
    { kind: 'C', from: [0, 0], to: [0, 2], label: '15 µF', side: 'left', value: 15 },
    { kind: 'C', from: [0, 0], to: [1.6, 0], label: '10 µF', value: 10 },
    { kind: 'C', from: [1.6, 0], to: [1.6, 2], label: '2 µF', value: 2 },
    { kind: 'C', from: [2.5, 0], to: [4.1, 0], label: '12 µF', value: 12 },
    { kind: 'C', from: [4.1, 0], to: [4.1, 2], label: '1 µF', value: 1 },
    { kind: 'C', from: [5.4, 0], to: [5.4, 2], label: '5 µF', value: 5 },
  ],
  dots: [[1.6, 0], [1.6, 2], [2.5, 0], [2.5, 2], [4.1, 0], [4.1, 2]],
  terminals: [
    { at: [2.5, 0.6], label: 'x', side: 'right' },
    { at: [2.5, 1.4], label: 'y', side: 'right' },
  ],
};

/** The bridge of Figure P3.25(b) as two columns; the middle wire is the bridge's horizontal wire. */
const P325B: GridSpec = {
  wires: [
    [[-1.2, 0], [1.6, 0]],
    [[0, 2], [1.6, 2]],
    [[-1.2, 4], [1.6, 4]],
  ],
  elements: [
    { kind: 'C', from: [0, 0], to: [0, 2], label: '10 µF', side: 'left', value: 10 },
    { kind: 'C', from: [1.6, 0], to: [1.6, 2], label: '8 µF', value: 8 },
    { kind: 'C', from: [0, 2], to: [0, 4], label: '4 µF', side: 'left', value: 4 },
    { kind: 'C', from: [1.6, 2], to: [1.6, 4], label: '2 µF', value: 2 },
  ],
  dots: [[0, 0], [0, 2], [1.6, 2], [0, 4]],
  terminals: [
    { at: [-1.2, 0], label: 'x', side: 'left' },
    { at: [-1.2, 4], label: 'y', side: 'left' },
  ],
};

const CAPACITANCE: ExamQuestion[] = [
  {
    title: 'P3.1',
    topic: 'Diëlektricum',
    accent: 'cap',
    intro: `Wat is een diëlektrisch materiaal? Geef twee voorbeelden.`,
    circuit: null,
    parts: [
      choice('a', `Wat is een diëlektricum?`, [
        'Een isolerend materiaal tussen de platen van een condensator',
        'Het geleidende metaal waarvan de platen zijn gemaakt',
        'Een vloeistof die lading van de ene plaat naar de andere brengt',
        'Een halfgeleider die maar in één richting geleidt',
      ], 0, 1, [
        `Een diëlektricum is een <b>isolator</b>: er kan (bijna) geen lading doorheen. Het zit tussen de platen en verhoogt de capaciteit met de factor ${m`\varepsilon_r`}.`,
      ]),
      choice('b', `Welk tweetal bestaat uit twee diëlektrica?`, ['koper en aluminium', 'lucht en mica', 'zilver en grafiet', 'tantaal en zeewater'], 1, 1, [
        `Tabel 3.1: lucht (1,0), diamant (5,5), mica (7,0), polyester (3,4), kwarts (4,3), siliciumdioxide (3,9), water (78,5). Metalen en zout water geleiden — dat zijn geen diëlektrica.`,
      ]),
    ],
  },
  {
    title: 'P3.4',
    topic: 'Constructie',
    accent: 'cap',
    intro: `Beschrijf de inwendige opbouw van condensatoren (§3.3).`,
    circuit: null,
    parts: [
      choice('a', `Hoe is een gewone (opgerolde) condensator opgebouwd?`, [
        'Twee metaalfolies met diëlektrische lagen ertussen, samen opgerold; de folies zijn verschoven zodat aan elke kant één folie contact maakt',
        'Een spoel van koperdraad rond een ijzeren kern',
        'Eén massief blok diëlektricum met aan beide kanten een aansluitdraad',
        'Twee platen die elkaar net raken, zodat er stroom door kan',
      ], 0, 1, [
        `Figuur 3.13: om veel plaatoppervlak in weinig volume te krijgen worden de folies met het diëlektricum opgerold. Door ze te verschuiven steekt aan elke kant van de rol één folie uit, waar de aansluiting op komt.`,
      ]),
      choice('b', `Waarom kun je het diëlektricum niet onbeperkt dun maken?`, [
        'Dan wordt de capaciteit kleiner',
        'De veldsterkte wordt dan te groot: het diëlektricum slaat eerder door, de maximale spanning daalt',
        'Dan past de rol niet meer in de behuizing',
        'Dan werkt de condensator alleen nog bij gelijkspanning',
      ], 1, 1, [
        `Dunner geeft juist méér capaciteit (${m`C = \varepsilon A/d`}), maar bij dezelfde spanning een grotere veldsterkte ${m`v/d`}. Boven de doorslagsterkte gaat het diëlektricum geleiden: echte condensatoren hebben een maximale spanning. Klein formaat en hoge spanning zijn een afweging.`,
      ]),
      choice('c', `Wat is bijzonder aan een elektrolytische condensator?`, [
        'Hij heeft geen diëlektricum',
        'Hij is alleen geschikt voor wisselspanning',
        'Veel capaciteit per volume, maar de spanning mag maar één polariteit hebben',
        'Zijn capaciteit hangt af van de frequentie',
      ], 2, 1, [
        `Het diëlektricum is een dun oxidelaagje op aluminium of tantaal, de andere "plaat" is een elektrolyt. Dat geeft veel capaciteit per volume, maar bij de verkeerde polariteit wordt het oxide aangetast en gaat hij geleiden.`,
      ]),
    ],
  },
  {
    title: 'P3.6',
    topic: 'Constante stroom',
    accent: 'cap',
    intro: `Een condensator van 1000 µF is geladen tot 50 V en wordt ontladen met een constante stroom van 200 µA.`,
    circuit: null,
    parts: [
      num('a', `Hoe lang duurt het tot de spanning 0 V is?`, 's', 250, 2, [
        `Lading aan het begin:${d`q = C\,v = 1000 \cdot 10^{-6} \cdot 50 = 0{,}05\,\mathrm{C}`}`,
        `Een constante stroom haalt er per seconde ${m`200\,\mu\mathrm{C}`} af:${d`t = \frac{q}{I} = \frac{0{,}05}{200 \cdot 10^{-6}} = ${boxed(250, 's')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.7',
    topic: 'Lading en energie',
    accent: 'cap',
    intro: `Een condensator van 10 µF is geladen tot 100 V.`,
    circuit: null,
    parts: [
      num('a', `Hoeveel lading is er opgeslagen?`, 'mC', 1, 1, [`${d`q = C\,v = 10\,\mu\mathrm{F} \cdot 100\,\mathrm{V} = 1000\,\mu\mathrm{C} = ${boxed(1, 'mC')}`}`]),
      num('b', `Hoeveel energie is er opgeslagen?`, 'mJ', 50, 1, [`${d`w = \tfrac12\,C\,v^2 = \tfrac12 \cdot 10 \cdot 10^{-6} \cdot 100^2 = 0{,}05\,\mathrm{J} = ${boxed(50, 'mJ')}`}`]),
      num('c', `Hij wordt in 2 µs volledig ontladen. Hoe groot is het gemiddelde vermogen dat hij levert?`, 'kW', 25, 2, [
        `${d`P_{\text{gem}} = \frac{w}{\Delta t} = \frac{0{,}05}{2 \cdot 10^{-6}} = 25\,000\,\mathrm{W} = ${boxed(25, 'kW')}`}Weinig energie, maar zó snel dat het vermogen enorm is.`,
      ]),
    ],
  },
  {
    title: 'P3.8',
    topic: 'Sinusvormige spanning',
    accent: 'cap',
    intro: `Over een condensator van 5 µF staat \\(v(t) = 50\\sin(1000t)\\,\\mathrm{V}\\) (hoek in radialen). Bepaal de stroom, het vermogen en de opgeslagen energie.`,
    circuit: grid(elementFigure('C', 'C = 5 µF')),
    parts: [
      num('a', `Schrijf i(t) = I<sub>m</sub> cos(1000t). Hoe groot is I<sub>m</sub>?`, 'A', 0.25, 2, [
        `${d`i(t) = C\,\frac{dv}{dt} = 5 \cdot 10^{-6} \cdot 50 \cdot 1000\,\cos(1000t) = 0{,}25\cos(1000t)\,\mathrm{A}`}Dus ${m`I_m = ${boxed(0.25, 'A')}`}.`,
      ]),
      num('b', `Schrijf p(t) = P<sub>m</sub> sin(2000t). Hoe groot is P<sub>m</sub>?`, 'W', 6.25, 2, [
        `${d`p(t) = v\,i = 50\sin(1000t) \cdot 0{,}25\cos(1000t) = 12{,}5\,\sin(1000t)\cos(1000t)`}`,
        `Met ${m`\sin z\cos z = \tfrac12\sin 2z`}:${d`p(t) = 6{,}25\,\sin(2000t)\,\mathrm{W} \quad\Rightarrow\quad P_m = ${boxed(6.25, 'W')}`}De helft van de tijd neemt de condensator energie op, de andere helft geeft hij die terug.`,
      ]),
      num('c', `Hoeveel energie is er maximaal opgeslagen?`, 'mJ', 6.25, 2, [
        `${d`w(t) = \tfrac12\,C\,v^2 = \tfrac12 \cdot 5 \cdot 10^{-6} \cdot 50^2 \sin^2(1000t) = 6{,}25\sin^2(1000t)\,\mathrm{mJ}`}Maximaal ${m`${boxed(6.25, 'mJ')}`} (waar ${m`|v| = 50\,\mathrm{V}`}).`,
      ]),
    ],
    solution: {
      caption: 'v, i, p en w op schaal',
      circuit: wave({
        tLabel: 't (ms)',
        tRange: [0, 12.57],
        tTicks: [0, 2, 4, 6, 8, 10, 12],
        panels: [
          sampled('v(t) (V)', (t) => 50 * Math.sin(t), 12.57, [-50, 0, 50]),
          sampled('i(t) (A)', (t) => 0.25 * Math.cos(t), 12.57, [-0.25, 0, 0.25]),
          sampled('p(t) (W)', (t) => 6.25 * Math.sin(2 * t), 12.57, [-6.25, 0, 6.25]),
          sampled('w(t) (mJ)', (t) => 6.25 * Math.sin(t) ** 2, 12.57, [0, 6.25]),
        ],
      }),
    },
  },
  {
    title: 'P3.10',
    topic: 'Lineair oplopende spanning',
    accent: 'cap',
    intro: `Vóór t = 0 is een condensator van 100 µF ongeladen. Vanaf t = 0 stijgt de spanning lineair tot 100 V in 2 s; daarna blijft hij 100 V.`,
    circuit: wave({
      tLabel: 't (s)',
      tRange: [0, 3],
      tTicks: [0, 1, 2, 3],
      panels: [{ label: 'v(t) (V)', points: [[0, 0], [2, 100], [3, 100]], yTicks: [0, 100] }],
      figure: elementFigure('C', 'C = 100 µF'),
    }),
    parts: [
      num('a', `Hoe groot is de stroom voor 0 < t < 2 s?`, 'mA', 5, 1, [
        `${d`\begin{aligned} \frac{dv}{dt} &= \frac{100}{2} = 50\,\mathrm{V/s} \\ i &= C\,\frac{dv}{dt} = 100 \cdot 10^{-6} \cdot 50 = 5 \cdot 10^{-3}\,\mathrm{A} = ${boxed(5, 'mA')} \end{aligned}`}`,
      ]),
      num('b', `Hoe groot is de stroom voor t > 2 s?`, 'mA', 0, 1, [`De spanning is constant, dus ${m`dv/dt = 0`} en ${m`i = ${boxed(0, 'mA')}`}. Bij gelijkspanning gedraagt een condensator zich als een open verbinding.`]),
      num('c', `Hoe groot is het opgenomen vermogen net vóór t = 2 s?`, 'W', 0.5, 1, [
        `${m`p = v\,i`} groeit lineair mee met ${m`v`}:${d`p(2^-) = 100 \cdot 5 \cdot 10^{-3} = ${boxed(0.5, 'W')}`}Daarna valt het vermogen naar 0.`,
      ]),
      num('d', `Hoeveel energie is er na t = 2 s opgeslagen?`, 'J', 0.5, 1, [`${d`w = \tfrac12\,C\,v^2 = \tfrac12 \cdot 100 \cdot 10^{-6} \cdot 100^2 = ${boxed(0.5, 'J')}`}De energie groeit als ${m`t^2`} (een parabool) tot 2 s en blijft dan gelijk.`]),
    ],
    solution: {
      caption: 'v, i, p en w op schaal',
      circuit: wave({
        tLabel: 't (s)',
        tRange: [0, 3],
        tTicks: [0, 1, 2, 3],
        panels: [
          { label: 'v(t) (V)', points: [[0, 0], [2, 100], [3, 100]], yTicks: [0, 100] },
          { label: 'i(t) (mA)', points: [[0, 5], [2, 5], [2, 0], [3, 0]], yTicks: [0, 5] },
          { label: 'p(t) (W)', points: [[0, 0], [2, 0.5], [2, 0], [3, 0]], yTicks: [0, 0.5] },
          sampled('w(t) (J)', (t) => (t < 2 ? 0.125 * t * t : 0.5), 3, [0, 0.5]),
        ],
      }),
    },
  },
  {
    title: 'P3.11',
    topic: 'Spanning uit de stroom',
    accent: 'cap',
    intro: `Door een condensator van 0,5 µF loopt de stroom uit de grafiek. Op t = 0 is de spanning nul.`,
    circuit: wave({
      tLabel: 't (ms)',
      tRange: [0, 6],
      tTicks: [0, 1, 2, 3, 4, 5, 6],
      panels: [givenPanel('C-ms', P311_SEGS, false)],
      figure: elementFigure('C', 'C = 0,5 µF'),
    }),
    parts: [
      num('a', `Hoe groot is v op t = 2 ms?`, 'V', 80, 2, [
        `${d`v(t) = v(0) + \frac{1}{C}\int_0^t i\,dt`}Oppervlakte onder de i-grafiek van 0 tot 2 ms: ${m`20\,\mathrm{mA} \cdot 2\,\mathrm{ms} = 40\,\mu\mathrm{C}`}.${d`v(2\,\mathrm{ms}) = 0 + \frac{40}{0{,}5} = ${boxed(80, 'V')}`}`,
      ]),
      num('b', `Hoe groot is v op t = 5 ms?`, 'V', 0, 1, [
        `Van 2 tot 3 ms is ${m`i = 0`}: ${m`v`} blijft 80 V. Van 3 tot 5 ms gaat er ${m`-20 \cdot 2 = -40\,\mu\mathrm{C}`} af:${d`v(5\,\mathrm{ms}) = 80 + \frac{-40}{0{,}5} = ${boxed(0, 'V')}`}`,
      ]),
      num('c', `Hoe groot is het opgenomen vermogen maximaal?`, 'W', 1.6, 2, [
        `Van 0 tot 2 ms stijgt ${m`v`} terwijl ${m`i = 20\,\mathrm{mA}`}; het maximum ligt net vóór 2 ms:${d`p = v\,i = 80 \cdot 20 \cdot 10^{-3} = ${boxed(1.6, 'W')}`}Van 3 tot 5 ms is ${m`p`} negatief (tot −1,6 W): de condensator geeft de energie terug.`,
      ]),
      num('d', `Hoeveel energie is er maximaal opgeslagen?`, 'mJ', 1.6, 1, [`Bij de grootste spanning, 80 V:${d`w = \tfrac12 \cdot 0{,}5 \cdot 10^{-6} \cdot 80^2 = 1{,}6 \cdot 10^{-3}\,\mathrm{J} = ${boxed(1.6, 'mJ')}`}`]),
    ],
    solution: { caption: 'i, v, p en w op schaal', circuit: wave(waveSolution('C-ms', P311_SEGS, 0.5, false)) },
  },
  {
    title: 'P3.14',
    topic: 'Spanning uit de stroom',
    accent: 'cap',
    intro: `Door een condensator van 3 µF loopt de stroom uit de grafiek. Op t = 0 is v(0) = 10 V.`,
    circuit: wave({
      tLabel: 't (ms)',
      tRange: [0, 3],
      tTicks: [0, 1, 2, 3],
      panels: [givenPanel('C-ms', P314_SEGS, false)],
      figure: elementFigure('C', 'C = 3 µF'),
    }),
    parts: [
      num('a', `Hoe groot is v op t = 1 ms?`, 'V', 10 + 100 / 3, 2, [
        `${d`v(1\,\mathrm{ms}) = v(0) + \frac{1}{C}\int_0^1 i\,dt = 10 + \frac{100 \cdot 1}{3} = ${boxed(10 + 100 / 3, 'V')}`}(mA · ms = µC, gedeeld door µF geeft V.)`,
      ]),
      num('b', `Hoe groot is v op t = 2 ms?`, 'V', 10, 1, [`${d`v(2\,\mathrm{ms}) = 43{,}33 + \frac{-100 \cdot 1}{3} = ${boxed(10, 'V')}`}Daarna is ${m`i = 0`} en blijft ${m`v = 10\,\mathrm{V}`}.`]),
      num('c', `Hoe groot is het opgenomen vermogen net vóór t = 1 ms?`, 'W', (10 + 100 / 3) * 0.1, 1, [
        `${d`p = v\,i = 43{,}33 \cdot 0{,}1 = ${boxed((10 + 100 / 3) * 0.1, 'W')}`}Net ná 1 ms keert de stroom om en is ${m`p = -4{,}33\,\mathrm{W}`}: het vermogen springt, de spanning (en dus de energie) niet.`,
      ]),
      num('d', `Hoeveel energie is er maximaal opgeslagen?`, 'mJ', 0.5 * 3e-6 * (10 + 100 / 3) ** 2 * 1000, 2, [
        `Bij de hoogste spanning, op 1 ms:${d`w = \tfrac12 \cdot 3 \cdot 10^{-6} \cdot 43{,}33^2 = ${boxed(0.5 * 3e-6 * (10 + 100 / 3) ** 2 * 1000, 'mJ')}`}Op ${m`t = 0`} en na 2 ms is het ${m`\tfrac12 \cdot 3 \cdot 10^{-6} \cdot 10^2 = 0{,}15\,\mathrm{mJ}`}.`,
      ]),
    ],
    solution: { caption: 'i, v, p en w op schaal', circuit: wave(waveSolution('C-ms', P314_SEGS, 3, false)) },
  },
  {
    title: 'P3.23',
    topic: 'Serie en parallel',
    accent: 'cap',
    intro: `Hoe worden capaciteiten in serie en parallel gecombineerd? Vergelijk met weerstanden.`,
    circuit: null,
    parts: [
      choice('a', `Welke uitspraak klopt?`, [
        'Parallel optellen; in serie 1/C = 1/C₁ + 1/C₂ — andersom dan bij weerstanden',
        'In serie optellen; parallel 1/C = 1/C₁ + 1/C₂ — net als bij weerstanden',
        'Altijd optellen, in serie en parallel',
        'Altijd 1/C = 1/C₁ + 1/C₂, in serie en parallel',
      ], 0, 1, [
        `Parallel geschakelde condensatoren gedragen zich als één condensator met meer plaatoppervlak: ${m`C = C_1 + C_2`}. In serie is het alsof het diëlektricum dikker wordt: ${m`1/C = 1/C_1 + 1/C_2`}. Precies andersom dan weerstanden.`,
      ]),
    ],
  },
  {
    title: 'P3.24 (a)',
    topic: 'Vervangingscapaciteit',
    accent: 'cap',
    intro: `Bepaal de vervangingscapaciteit tussen de klemmen.`,
    circuit: grid(P324A),
    parts: [
      num('a', `Bepaal C<sub>eq</sub>.`, 'µF', 8, 2, [
        `De twee 4 µF-condensatoren rechts staan in serie:${d`\frac{4 \cdot 4}{4 + 4} = 2\,\mu\mathrm{F}`}`,
        `Die 2 µF staat parallel aan de 6 µF:${d`C_{eq} = 6 + 2 = ${boxed(8, 'µF')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.24 (b)',
    topic: 'Vervangingscapaciteit',
    accent: 'cap',
    intro: `Bepaal de vervangingscapaciteit tussen de klemmen. (De schuine 4 µF uit het boek is rechtop getekend; hij zit nog steeds tussen het knooppunt rechtsboven en dat linksonder.)`,
    circuit: grid(P324B),
    parts: [
      num('a', `Bepaal C<sub>eq</sub>.`, 'µF', 10 + 20 / 9, 3, [
        `De twee 2 µF-condensatoren (rechts en onder) staan in serie tussen rechtsboven en linksonder:${d`\frac{2 \cdot 2}{2 + 2} = 1\,\mu\mathrm{F}`}`,
        `Parallel daaraan zit de schuine 4 µF: ${m`4 + 1 = 5\,\mu\mathrm{F}`}. Dat geheel staat in serie met de bovenste 4 µF:${d`\frac{4 \cdot 5}{4 + 5} = \frac{20}{9} = 2{,}22\,\mu\mathrm{F}`}`,
        `Parallel aan de 10 µF over de klemmen:${d`C_{eq} = 10 + 2{,}22 = ${boxed(10 + 20 / 9, 'µF')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.25 (a)',
    topic: 'Vervangingscapaciteit',
    accent: 'cap',
    intro: `Bepaal de vervangingscapaciteit tussen de klemmen x en y.`,
    circuit: grid(P325A),
    parts: [
      num('a', `Bepaal C<sub>xy</sub>.`, 'µF', 12, 3, [
        `Vanaf x-y kijk je naar links én naar rechts; die twee delen staan parallel.`,
        `Links: 10 µF en 15 µF in serie, parallel aan 2 µF:${d`\frac{10 \cdot 15}{10 + 15} + 2 = 6 + 2 = 8\,\mu\mathrm{F}`}`,
        `Rechts: 1 µF en 5 µF parallel (6 µF), in serie met 12 µF:${d`\frac{12 \cdot 6}{12 + 6} = 4\,\mu\mathrm{F}`}`,
        `${d`C_{xy} = 8 + 4 = ${boxed(12, 'µF')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.25 (b)',
    topic: 'Vervangingscapaciteit',
    accent: 'cap',
    intro: `Bepaal de vervangingscapaciteit tussen x en y. (De ruit uit het boek is als twee kolommen getekend; de middelste draad is de horizontale draad in de ruit.)`,
    circuit: grid(P325B),
    parts: [
      num('a', `Bepaal C<sub>xy</sub>.`, 'µF', 4.5, 3, [
        `Door de middelste draad zijn het linker en rechter knooppunt één knooppunt. Boven staan 10 µF en 8 µF dus parallel, onder 4 µF en 2 µF:${d`10 + 8 = 18\,\mu\mathrm{F} \qquad 4 + 2 = 6\,\mu\mathrm{F}`}`,
        `Die twee staan in serie:${d`C_{xy} = \frac{18 \cdot 6}{18 + 6} = ${boxed(4.5, 'µF')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.31',
    topic: 'Vlakke-plaatcondensator',
    accent: 'cap',
    intro: `Bepaal de capaciteit van een vlakke-plaatcondensator met platen van 20 cm bij 10 cm op 0,02 mm van elkaar. Het diëlektricum heeft ε<sub>r</sub> = 10.`,
    circuit: { kind: 'plates', area: 'A = 20 cm × 10 cm', gap: 'd = 0,02 mm', dielectric: 'ε_r = 10' },
    parts: [
      num('a', `Bepaal C.`, 'nF', 88.5, 2, [
        `${d`\begin{aligned} A &= 0{,}2 \cdot 0{,}1 = 0{,}02\,\mathrm{m^2} \\ d &= 0{,}02\,\mathrm{mm} = 2 \cdot 10^{-5}\,\mathrm{m} \\ C &= \frac{\varepsilon_r\,\varepsilon_0\,A}{d} = \frac{10 \cdot 8{,}85 \cdot 10^{-12} \cdot 0{,}02}{2 \cdot 10^{-5}} = 8{,}85 \cdot 10^{-8}\,\mathrm{F} = ${boxed(88.5, 'nF')} \end{aligned}`}`,
      ]),
    ],
  },
  {
    title: 'P3.34',
    topic: 'Platen uit elkaar',
    accent: 'cap',
    intro: `Een vlakke-plaatcondensator van 2000 pF met lucht is geladen tot 500 V (en daarna losgekoppeld). Dan worden de platen tot de dubbele afstand d uit elkaar gehaald.`,
    circuit: { kind: 'plates', area: 'C = 2000 pF', gap: 'd → 2d', dielectric: 'lucht', note: 'losgekoppeld bij 500 V' },
    parts: [
      num('a', `Hoeveel energie is er aanvankelijk opgeslagen?`, 'µJ', 250, 1, [`${d`w = \tfrac12\,C\,v^2 = \tfrac12 \cdot 2 \cdot 10^{-9} \cdot 500^2 = 2{,}5 \cdot 10^{-4}\,\mathrm{J} = ${boxed(250, 'µJ')}`}`]),
      num('b', `Hoe groot is de spanning na het verdubbelen van d?`, 'V', 1000, 2, [
        `Losgekoppeld: de lading blijft ${m`q = 2 \cdot 10^{-9} \cdot 500 = 1\,\mu\mathrm{C}`}. Dubbele ${m`d`} geeft halve ${m`C`}: 1000 pF.${d`v = \frac{q}{C} = \frac{10^{-6}}{10^{-9}} = ${boxed(1000, 'V')}`}`,
      ]),
      num('c', `Hoeveel energie is er dan opgeslagen?`, 'µJ', 500, 1, [`${d`w = \tfrac12 \cdot 10^{-9} \cdot 1000^2 = 5 \cdot 10^{-4}\,\mathrm{J} = ${boxed(500, 'µJ')}`}Twee keer zoveel als eerst.`]),
      choice('d', `Waar komt de extra energie vandaan?`, [
        'Uit de spanningsbron',
        'Uit de mechanische arbeid die nodig is om de platen (die elkaar aantrekken) uit elkaar te trekken',
        'Uit de warmte in het diëlektricum',
        'Er komt geen energie bij; de berekening klopt niet',
      ], 1, 1, [`De platen dragen tegengestelde lading en trekken elkaar aan. Wie ze uit elkaar trekt, verricht arbeid; die arbeid zit daarna als extra energie in het elektrisch veld. (De bron is losgekoppeld.)`]),
    ],
  },
];

// ── §3.4–3.6 · Inductantie ─────────────────────────────────────────

const P345_SEGS: Seg[] = [
  { t0: 0, t1: 0.1, x0: 0, x1: 3, y: 60 },
  { t0: 0.1, t1: 0.2, x0: 3, x1: 0, y: -60 },
  { t0: 0.2, t1: 0.3, x0: 0, x1: -3, y: -60 },
  { t0: 0.3, t1: 0.4, x0: -3, x1: 0, y: 60 },
];

const P348_SEGS: Seg[] = [
  { t0: 0, t1: 3, x0: 0, x1: 15, y: 10 },
  { t0: 3, t1: 6, x0: 15, x1: 0, y: -10 },
  { t0: 6, t1: 7, x0: 0, x1: 0, y: 0 },
];

const P362A: GridSpec = {
  wires: [[[0, 2], [3.2, 2]]],
  elements: [
    { kind: 'L', from: [0, 0], to: [1.6, 0], label: '2 H', value: 2 },
    { kind: 'L', from: [1.6, 0], to: [1.6, 2], label: '3 H', value: 3 },
    { kind: 'L', from: [1.6, 0], to: [3.2, 0], label: '2 H', value: 2 },
    { kind: 'L', from: [3.2, 0], to: [3.2, 2], label: '6 H', value: 6 },
  ],
  dots: [[1.6, 0], [1.6, 2]],
  terminals: [{ at: [0, 0] }, { at: [0, 2] }],
};

const P362B: GridSpec = {
  wires: [
    [[0, 0], [1.2, 0]],
    [[1.2, 0], [1.2, -0.9]],
    [[2.8, 0], [2.8, -0.9]],
    [[2.8, 0], [4.6, 0]],
    [[0, 2], [4.6, 2]],
  ],
  elements: [
    { kind: 'L', from: [0.8, 0], to: [0.8, 2], label: '5 H', side: 'left', value: 5 },
    { kind: 'L', from: [1.2, -0.9], to: [2.8, -0.9], label: '10 H', value: 10 },
    { kind: 'L', from: [1.2, 0], to: [2.8, 0], label: '5 H', side: 'below', value: 5 },
    { kind: 'L', from: [3.4, 0], to: [3.4, 2], label: '20 H', value: 20 },
    { kind: 'L', from: [4.6, 0], to: [4.6, 2], label: '10 H', value: 10 },
  ],
  dots: [[0.8, 0], [0.8, 2], [1.2, 0], [2.8, 0], [3.4, 0], [3.4, 2]],
  terminals: [{ at: [0, 0] }, { at: [0, 2] }],
};

const P363A: GridSpec = {
  wires: [[[0, 2], [3.2, 2]]],
  elements: [
    { kind: 'L', from: [0, 0], to: [1.6, 0], label: '2 H', value: 2 },
    { kind: 'L', from: [1.6, 0], to: [1.6, 2], label: '1 H', value: 1 },
    { kind: 'L', from: [1.6, 0], to: [3.2, 0], label: '4 H', value: 4 },
    { kind: 'L', from: [3.2, 0], to: [3.2, 2], label: '4 H', value: 4 },
  ],
  dots: [[1.6, 0], [1.6, 2]],
  terminals: [{ at: [0, 0] }, { at: [0, 2] }],
};

const P363B: GridSpec = {
  wires: [
    [[0, 0], [1.3, 0]],
    [[4.3, 0], [5.6, 0]],
    [[0, 2], [5.6, 2]],
    [[2.8, 0], [2.8, -0.7]],
  ],
  elements: [
    { kind: 'L', from: [0, 0], to: [0, 2], label: '10 H', side: 'left', value: 10 },
    { kind: 'L', from: [1.3, 0], to: [1.3, 2], label: '20 H', value: 20 },
    { kind: 'L', from: [1.3, 0], to: [2.8, 0], label: '2 H', value: 2 },
    { kind: 'L', from: [2.8, 0], to: [4.3, 0], label: '2 H', value: 2 },
    { kind: 'L', from: [4.3, 0], to: [4.3, 2], label: '2 H', side: 'left', value: 2 },
    { kind: 'L', from: [5.6, 0], to: [5.6, 2], label: '8 H', value: 8 },
    { kind: 'L', from: [2.8, 2], to: [2.8, 3.5], label: '1 H', value: 1 },
  ],
  dots: [[1.3, 0], [1.3, 2], [2.8, 0], [2.8, 2], [4.3, 0], [4.3, 2]],
  terminals: [{ at: [2.8, -0.7] }, { at: [2.8, 3.5] }],
};

const P351: GridSpec = {
  wires: [
    [[0, 0], [2.2, 0]],
    [[0, 2], [2.2, 2]],
  ],
  elements: [
    { kind: 'V', from: [0, 2], to: [0, 0], plus: 'to', label: '20 V', side: 'left', value: 20 },
    { kind: 'L', from: [2.2, 0], to: [2.2, 2], label: 'L = 10 µH', current: { label: 'i_L', toward: 'to', side: 'left' } },
  ],
};

const INDUCTANCE: ExamQuestion[] = [
  {
    title: 'P3.45 · vetgedrukt',
    topic: 'Spanning uit de stroom',
    accent: 'ind',
    intro: `Door een spoel van 2 H loopt de stroom uit de grafiek. Schets de spanning, het vermogen en de opgeslagen energie.`,
    circuit: wave({
      tLabel: 't (s)',
      tRange: [0, 0.4],
      tTicks: [0, 0.1, 0.2, 0.3, 0.4],
      panels: [givenPanel('L-s', P345_SEGS, true)],
      figure: elementFigure('L', 'L = 2 H'),
    }),
    parts: [
      num('a', `Hoe groot is v voor 0 < t < 0,1 s?`, 'V', 60, 1, [`${d`v = L\,\frac{di}{dt} = 2 \cdot \frac{3 - 0}{0{,}1} = ${boxed(60, 'V')}`}`]),
      num('b', `Hoe groot is v voor 0,1 < t < 0,3 s?`, 'V', -60, 1, [`De stroom daalt van 3 A naar −3 A in 0,2 s (één rechte lijn):${d`v = 2 \cdot \frac{-3 - 3}{0{,}2} = ${boxed(-60, 'V')}`}Van 0,3 tot 0,4 s is het weer +60 V.`]),
      num('c', `Hoe groot is het opgenomen vermogen maximaal?`, 'W', 180, 2, [
        `${m`p = v\,i`}: van 0 tot 0,1 s groeit ${m`i`} lineair terwijl ${m`v = 60\,\mathrm{V}`}, dus${d`p_{\max} = 60 \cdot 3 = ${boxed(180, 'W')}`}Van 0,1 tot 0,2 s is ${m`p`} negatief (de spoel geeft energie terug), van 0,2 tot 0,3 s weer positief (${m`v`} en ${m`i`} allebei negatief).`,
      ]),
      num('d', `Hoeveel energie is er maximaal opgeslagen?`, 'J', 9, 1, [`Bij ${m`|i| = 3\,\mathrm{A}`} (op 0,1 en 0,3 s):${d`w = \tfrac12\,L\,i^2 = \tfrac12 \cdot 2 \cdot 3^2 = ${boxed(9, 'J')}`}`]),
    ],
    solution: { caption: 'i, v, p en w op schaal', circuit: wave(waveSolution('L-s', P345_SEGS, 2, true)) },
  },
  {
    title: 'P3.48',
    topic: 'Stroom uit de spanning',
    accent: 'ind',
    intro: `Over een spoel van 2 H staat de spanning uit de grafiek; i(0) = 0. Schets de stroom, het vermogen en de opgeslagen energie.`,
    circuit: wave({
      tLabel: 't (s)',
      tRange: [0, 7],
      tTicks: [0, 1, 2, 3, 4, 5, 6, 7],
      panels: [givenPanel('L-s', P348_SEGS, false)],
      figure: elementFigure('L', 'L = 2 H'),
    }),
    parts: [
      num('a', `Hoe groot is i op t = 3 s?`, 'A', 15, 2, [`${d`i(3) = i(0) + \frac{1}{L}\int_0^3 v\,dt = 0 + \frac{10 \cdot 3}{2} = ${boxed(15, 'A')}`}`]),
      num('b', `Hoe groot is i op t = 6 s?`, 'A', 0, 1, [`${d`i(6) = 15 + \frac{-10 \cdot 3}{2} = ${boxed(0, 'A')}`}Daarna is ${m`v = 0`} en blijft de stroom 0.`]),
      num('c', `Hoe groot is het opgenomen vermogen maximaal?`, 'W', 150, 1, [`Net vóór 3 s: ${m`p = v\,i = 10 \cdot 15 = ${boxed(150, 'W')}`}. Net ná 3 s springt het naar −150 W (de spanning keert om, de stroom niet).`]),
      num('d', `Hoeveel energie is er maximaal opgeslagen?`, 'J', 225, 1, [`${d`w = \tfrac12\,L\,i^2 = \tfrac12 \cdot 2 \cdot 15^2 = ${boxed(225, 'J')}`}`]),
    ],
    solution: { caption: 'v, i, p en w op schaal', circuit: wave(waveSolution('L-s', P348_SEGS, 2, false)) },
  },
  {
    title: 'P3.51',
    topic: 'Constante spanning',
    accent: 'ind',
    intro: `Een constante spanning van 20 V staat over een spoel van 10 µH. Op t = 0 is de stroom −200 mA.`,
    circuit: grid(P351),
    parts: [
      num('a', `Op welk tijdstip t<sub>x</sub> is de stroom +200 mA?`, 'µs', 0.2, 2, [
        `Constante spanning → de stroom stijgt lineair:${d`\frac{di}{dt} = \frac{v}{L} = \frac{20}{10 \cdot 10^{-6}} = 2 \cdot 10^6\,\mathrm{A/s}`}`,
        `${d`t_x = \frac{\Delta i}{di/dt} = \frac{0{,}2 - (-0{,}2)}{2 \cdot 10^6} = 2 \cdot 10^{-7}\,\mathrm{s} = ${boxed(0.2, 'µs')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.52',
    topic: 'Constante spanning',
    accent: 'ind',
    intro: `Op t = 0 loopt er 3 A door een spoel van 0,7 H.`,
    circuit: null,
    parts: [
      num('a', `Welke constante spanning v (met de passieve referentie) brengt de stroom in 0,1 s terug naar 0?`, 'V', -21, 2, [
        `${d`v = L\,\frac{\Delta i}{\Delta t} = 0{,}7 \cdot \frac{0 - 3}{0{,}1} = ${boxed(-21, 'V')}`}Het minteken: de spanning staat tegen de stroom in. Er moet 21 V "achteruit" over de spoel staan.`,
      ]),
    ],
  },
  {
    title: 'P3.61',
    topic: 'Serie en parallel',
    accent: 'ind',
    intro: `Hoe worden inductanties in serie en parallel gecombineerd? Vergelijk met weerstanden.`,
    circuit: null,
    parts: [
      choice('a', `Welke uitspraak klopt?`, [
        'In serie optellen; parallel 1/L = 1/L₁ + 1/L₂ — net als bij weerstanden',
        'Parallel optellen; in serie 1/L = 1/L₁ + 1/L₂ — andersom dan bij weerstanden',
        'Altijd optellen',
        'Alleen in serie mag je ze combineren',
      ], 0, 1, [`Spoelen in serie voeren dezelfde stroom, dus de spanningen ${m`L_k\,di/dt`} tellen op: ${m`L = L_1 + L_2`}. Parallel tellen de stromen op: ${m`1/L = 1/L_1 + 1/L_2`}. Precies als weerstanden.`]),
    ],
  },
  {
    title: 'P3.62 (a) · vetgedrukt',
    topic: 'Vervangingsinductantie',
    accent: 'ind',
    intro: `Bepaal de vervangingsinductantie tussen de klemmen.`,
    circuit: grid(P362A),
    parts: [
      num('a', `Bepaal L<sub>eq</sub>.`, 'H', 2 + 24 / 11, 2, [
        `Rechts: 2 H en 6 H in serie (8 H), parallel aan 3 H:${d`\frac{3 \cdot 8}{3 + 8} = \frac{24}{11} = 2{,}18\,\mathrm{H}`}`,
        `Vooraan 2 H in serie:${d`L_{eq} = 2 + 2{,}18 = ${boxed(2 + 24 / 11, 'H')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.62 (b) · vetgedrukt',
    topic: 'Vervangingsinductantie',
    accent: 'ind',
    intro: `Bepaal de vervangingsinductantie tussen de klemmen.`,
    circuit: grid(P362B),
    parts: [
      num('a', `Bepaal L<sub>eq</sub>.`, 'H', 10 / 3, 3, [
        `Boven: 10 H parallel aan 5 H: ${m`\frac{10 \cdot 5}{15} = 3{,}33\,\mathrm{H}`}. Rechts: 20 H parallel aan 10 H: ${m`\frac{20 \cdot 10}{30} = 6{,}67\,\mathrm{H}`}.`,
        `Die twee in serie: ${m`3{,}33 + 6{,}67 = 10\,\mathrm{H}`}, en dat parallel aan de 5 H over de klemmen:${d`L_{eq} = \frac{5 \cdot 10}{5 + 10} = ${boxed(10 / 3, 'H')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.63 (a)',
    topic: 'Vervangingsinductantie',
    accent: 'ind',
    intro: `Bepaal de vervangingsinductantie tussen de klemmen.`,
    circuit: grid(P363A),
    parts: [
      num('a', `Bepaal L<sub>eq</sub>.`, 'H', 2 + 8 / 9, 2, [
        `Rechts: 4 H + 4 H = 8 H, parallel aan 1 H:${d`\frac{1 \cdot 8}{1 + 8} = 0{,}889\,\mathrm{H}`}`,
        `${d`L_{eq} = 2 + 0{,}889 = ${boxed(2 + 8 / 9, 'H')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.63 (b)',
    topic: 'Vervangingsinductantie',
    accent: 'ind',
    intro: `Bepaal de vervangingsinductantie tussen de klemmen boven en onder.`,
    circuit: grid(P363B),
    parts: [
      num('a', `Bepaal L<sub>eq</sub>.`, 'H', 1 + 468 / 184, 3, [
        `Vanaf de bovenste klem lopen twee takken naar de onderste rail. Links: 2 H in serie met 10 H ∥ 20 H; rechts: 2 H in serie met 2 H ∥ 8 H.${d`\begin{aligned} \text{links:}\quad & 2 + \frac{10 \cdot 20}{30} = 2 + 6{,}67 = 8{,}67\,\mathrm{H} \\ \text{rechts:}\quad & 2 + \frac{2 \cdot 8}{10} = 2 + 1{,}6 = 3{,}6\,\mathrm{H} \end{aligned}`}`,
        `Die twee takken staan parallel, en de 1 H naar de onderste klem staat daarmee in serie:${d`L_{eq} = 1 + \frac{8{,}67 \cdot 3{,}6}{8{,}67 + 3{,}6} = 1 + 2{,}54 = ${boxed(1 + 468 / 184, 'H')}`}`,
      ]),
    ],
  },
  {
    title: 'P3.64',
    topic: 'Grootste en kleinste',
    accent: 'ind',
    intro: `Je hebt vier spoelen van 4 H en mag ze in serie en/of parallel schakelen.`,
    circuit: null,
    parts: [
      num('a', `Wat is de grootste inductantie die je kunt maken?`, 'H', 16, 1, [`Alles in serie: ${m`4 \cdot 4 = ${boxed(16, 'H')}`}.`]),
      num('b', `Wat is de kleinste inductantie die je kunt maken?`, 'H', 1, 1, [`Alles parallel: vier gelijke geven een kwart, ${m`4/4 = ${boxed(1, 'H')}`}.`]),
    ],
  },
  {
    title: 'P3.65',
    topic: 'Aanvullen',
    accent: 'ind',
    intro: `Je wilt een inductantie L combineren met een spoel van 6 H zodat de vervangingswaarde 4 H wordt.`,
    circuit: null,
    parts: [
      choice('a', `Moet L in serie of parallel met de 6 H?`, ['In serie', 'Parallel'], 1, 1, [`4 H is <b>kleiner</b> dan 6 H. In serie wordt het altijd groter; parallel altijd kleiner dan de kleinste. Dus parallel.`]),
      num('b', `Hoe groot moet L zijn?`, 'H', 12, 2, [`${d`\frac{1}{L} = \frac14 - \frac16 = \frac{1}{12} \;\Rightarrow\; L = ${boxed(12, 'H')}`}Controle: ${m`\frac{6 \cdot 12}{6 + 12} = 4\,\mathrm{H}`}.`]),
    ],
  },
];

// ── §5.1 · Sinusoïden ──────────────────────────────────────────────

function sineQuestion(title: string, Vm: number, k: number, phi: number): ExamQuestion {
  const theta = normDeg(phi - 90);
  const omega = k * Math.PI;
  const f = k / 2;
  const T = 2000 / k;
  const Vrms = Vm / Math.SQRT2;
  const P = (Vrms * Vrms) / 25;
  const frac = theta <= 0 ? -theta / 360 : (360 - theta) / 360;
  const tmax = frac * T;
  return {
    title,
    topic: 'Sinusoïde',
    accent: 'ac',
    intro: `Gegeven \\(v(t) = ${Vm}\\sin(${k}\\pi t + ${phi}^\\circ)\\,\\mathrm{V}\\). Schrijf v(t) eerst met een cosinus.`,
    circuit: grid(acResistorFigure('v(t)', 'R = 25 Ω')),
    parts: [
      num('a', `Schrijf v(t) = V<sub>m</sub> cos(ωt + θ). Hoe groot is θ (tussen −180° en 180°)?`, '°', theta, 2, [
        `Met ${m`\sin z = \cos(z - 90^\circ)`}:${d`\begin{aligned} v(t) &= ${Vm}\cos(${k}\pi t + ${phi}^\circ - 90^\circ) \\ &= ${Vm}\cos(${k}\pi t ${theta < 0 ? '-' : '+'} ${Math.abs(theta)}^\circ) \end{aligned}`}Dus ${m`\theta = ${boxed(theta, '°')}`}.`,
      ]),
      num('b', `Hoe groot is de hoekfrequentie ω?`, 'rad/s', omega, 1, [`${d`\omega = ${k}\pi = ${boxed(omega, 'rad/s')}`}`]),
      num('c', `Hoe groot is de frequentie f?`, 'Hz', f, 1, [`${d`f = \frac{\omega}{2\pi} = \frac{${k}\pi}{2\pi} = ${boxed(f, 'Hz')}`}`]),
      num('d', `Hoe groot is de periode T?`, 'ms', T, 1, [`${d`T = \frac1f = \frac{1}{${n(f)}} = ${boxed(T, 'ms')}`}`]),
      num('e', `Hoe groot is de effectieve waarde?`, 'V', Vrms, 1, [`${d`V_{rms} = \frac{V_m}{\sqrt2} = \frac{${Vm}}{\sqrt2} = ${boxed(Vrms, 'V')}`}`]),
      num('f', `Hoeveel vermogen levert v(t) gemiddeld aan een weerstand van 25 Ω?`, 'W', P, 1, [`${d`P = \frac{V_{rms}^2}{R} = \frac{${n(Vrms)}^2}{25} = ${boxed(P, 'W')}`}`]),
      num('g', `Op welk tijdstip na t = 0 bereikt v(t) voor het eerst zijn positieve piek?`, 'ms', tmax, 2, [
        theta < 0
          ? `De cosinus is maximaal waar ${m`\omega t + \theta = 0`}, dus bij ${m`\omega t = ${-theta}^\circ`}:${d`t_{\max} = \frac{${-theta}}{360} \cdot T = \frac{${-theta}}{360} \cdot ${n(T)} = ${boxed(tmax, 'ms')}`}`
          : `Met ${m`\theta = +${theta}^\circ`} lag de piek vóór ${m`t = 0`}. De volgende komt bij ${m`\omega t + ${theta}^\circ = 360^\circ`}:${d`t_{\max} = \frac{${360 - theta}}{360} \cdot T = \frac{${360 - theta}}{360} \cdot ${n(T)} = ${boxed(tmax, 'ms')}`}`,
      ]),
    ],
    solution: {
      caption: 'v(t) op schaal',
      circuit: wave({
        tLabel: 't (ms)',
        tRange: [0, 2 * T],
        tTicks: Array.from({ length: 9 }, (_, j) => clean((2 * T * j) / 8)),
        panels: [{ label: 'v(t) (V)', points: cosine(Vm, omega, theta, 2 * T), yTicks: [-Vm, 0, Vm] }],
        marks: [{ t: tmax, label: 't_{max}' }],
      }),
    },
  };
}

const SINUSOIDS: ExamQuestion[] = [
  sineQuestion('P5.3 · vetgedrukt', 10, 1000, 30),
  sineQuestion('P5.4', 50, 500, 120),
  {
    title: 'P5.5 · vetgedrukt',
    topic: 'Sinusoïde',
    accent: 'ac',
    intro: `Een sinusvormige spanning v(t) heeft een effectieve waarde van 10 V, een periode van 100 µs, en bereikt een positieve piek op t = 20 µs. Schrijf v(t) = V<sub>m</sub> cos(ωt + θ).`,
    circuit: null,
    parts: [
      num('a', `Hoe groot is V<sub>m</sub>?`, 'V', 10 * Math.SQRT2, 1, [`${d`V_m = \sqrt2 \cdot V_{rms} = \sqrt2 \cdot 10 = ${boxed(10 * Math.SQRT2, 'V')}`}`]),
      num('b', `Hoe groot is ω?`, 'rad/s', (2 * Math.PI) / 1e-4, 1, [`${d`\omega = \frac{2\pi}{T} = \frac{2\pi}{100 \cdot 10^{-6}} = 2\pi \cdot 10^4 = ${boxed((2 * Math.PI) / 1e-4, 'rad/s')}`}`]),
      num('c', `Hoe groot is θ (tussen −180° en 180°)?`, '°', -72, 2, [`De piek ligt waar ${m`\omega t + \theta = 0`}:${d`\theta = -\frac{t_p}{T} \cdot 360^\circ = -\frac{20}{100} \cdot 360^\circ = ${boxed(-72, '°')}`}Dus ${m`v(t) = 14{,}14\cos(2\pi \cdot 10^4\,t - 72^\circ)\,\mathrm{V}`}.`]),
    ],
  },
  {
    title: 'P5.7',
    topic: 'Vermogen',
    accent: 'ac',
    intro: `Een stroom \\(i(t) = 10\\cos(2000\\pi t)\\,\\mathrm{A}\\) loopt door een weerstand van 100 Ω.`,
    circuit: grid(acResistorFigure('i(t)', 'R = 100 Ω', true)),
    parts: [
      num('a', `Hoe groot is de effectieve waarde van de stroom?`, 'A', 10 / Math.SQRT2, 1, [`${d`I_{rms} = \frac{10}{\sqrt2} = ${boxed(10 / Math.SQRT2, 'A')}`}`]),
      num('b', `Hoe groot is het gemiddelde vermogen?`, 'kW', 5, 2, [`${d`P = I_{rms}^2\,R = 7{,}071^2 \cdot 100 = 5000\,\mathrm{W} = ${boxed(5, 'kW')}`}`]),
      num('c', `Hoe groot is p(t) maximaal?`, 'kW', 10, 1, [`${d`p(t) = i^2 R = 10^4 \cos^2(2000\pi t)\,\mathrm{W}`}Dat schommelt tussen 0 en ${m`${boxed(10, 'kW')}`}: twee keer het gemiddelde.`]),
    ],
    solution: { caption: 'i(t) en p(t) op schaal', circuit: wave(powerPanels('i', 10, 2000 * Math.PI, 0, 100, 2)) },
  },
  {
    title: 'P5.8 · vetgedrukt',
    topic: 'Vermogen',
    accent: 'ac',
    intro: `Een spanning \\(v(t) = 1000\\sin(500\\pi t)\\,\\mathrm{V}\\) staat over een weerstand van 100 Ω.`,
    circuit: grid(acResistorFigure('v(t)', 'R = 100 Ω')),
    parts: [
      num('a', `Hoe groot is de effectieve waarde van de spanning?`, 'V', 1000 / Math.SQRT2, 1, [`${d`V_{rms} = \frac{1000}{\sqrt2} = ${boxed(1000 / Math.SQRT2, 'V')}`}`]),
      num('b', `Hoe groot is het gemiddelde vermogen?`, 'kW', 5, 2, [`${d`P = \frac{V_{rms}^2}{R} = \frac{707{,}1^2}{100} = 5000\,\mathrm{W} = ${boxed(5, 'kW')}`}`]),
      num('c', `Hoe groot is p(t) maximaal?`, 'kW', 10, 1, [`${d`p(t) = \frac{v^2}{R} = \frac{1000^2}{100}\sin^2(500\pi t) = 10^4\sin^2(500\pi t)\,\mathrm{W}`}Maximaal ${m`${boxed(10, 'kW')}`}.`]),
    ],
    solution: { caption: 'v(t) en p(t) op schaal', circuit: wave(powerPanels('v', 1000, 500 * Math.PI, -90, 100, 8)) },
  },
  {
    title: 'P5.9',
    topic: 'Sinusoïde',
    accent: 'ac',
    intro: `Een sinusvormige stroom i(t) heeft een effectieve waarde van 10 A, een periode van 10 ms, en bereikt een positieve piek op t = 3 ms. Schrijf i(t) = I<sub>m</sub> cos(ωt + θ).`,
    circuit: null,
    parts: [
      num('a', `Hoe groot is I<sub>m</sub>?`, 'A', 10 * Math.SQRT2, 1, [`${d`I_m = \sqrt2 \cdot 10 = ${boxed(10 * Math.SQRT2, 'A')}`}`]),
      num('b', `Hoe groot is ω?`, 'rad/s', 200 * Math.PI, 1, [`${d`\omega = \frac{2\pi}{10 \cdot 10^{-3}} = 200\pi = ${boxed(200 * Math.PI, 'rad/s')}`}`]),
      num('c', `Hoe groot is θ (tussen −180° en 180°)?`, '°', -108, 2, [`${d`\theta = -\frac{3}{10} \cdot 360^\circ = ${boxed(-108, '°')}`}Dus ${m`i(t) = 14{,}14\cos(200\pi t - 108^\circ)\,\mathrm{A}`}.`]),
    ],
  },
];

export const HOMEWORK_A: Exam[] = [
  {
    id: 'hw-a-cap',
    title: '§3.1–3.3 · Capaciteit',
    description: 'P3.1, P3.4, P3.6, P3.7, P3.8, P3.10, P3.11, P3.14, P3.23, P3.24, P3.25, P3.31, P3.34.',
    build: () => CAPACITANCE,
  },
  {
    id: 'hw-a-ind',
    title: '§3.4–3.6 · Inductantie',
    description: 'P3.45, P3.48, P3.51, P3.52, P3.61, P3.62, P3.63, P3.64, P3.65. (§3.6 alleen lezen.)',
    build: () => INDUCTANCE,
  },
  {
    id: 'hw-a-sine',
    title: '§5.1 · Sinusoïden',
    description: 'P5.3, P5.4, P5.5, P5.7, P5.8, P5.9.',
    build: () => SINUSOIDS,
  },
  {
    id: 'hw-a-phasor',
    title: '§5.2–5.3 · Fasoren en impedantie',
    description: 'P5.21, P5.22, P5.23, P5.24, P5.26, P5.27, P5.28, P5.31, P5.32, P5.33, P5.34, P5.35, P5.37, P5.38.',
    build: () => PHASORS,
  },
  {
    id: 'hw-a-accircuit',
    title: '§5.4 · Netwerken met fasoren',
    description: 'P5.40, P5.41, P5.42, P5.45, P5.46, P5.48, P5.49, P5.50, P5.51, P5.52, P5.54, P5.55.',
    build: () => AC_CIRCUITS,
  },
  {
    id: 'hw-a-acpower',
    title: '§5.5 · Vermogen bij wisselstroom',
    description: 'P5.62, P5.63, P5.64, P5.65, P5.66, P5.68, P5.69, P5.76, P5.78, P5.79, P5.80. (Complex vermogen nog niet.)',
    build: () => AC_POWER,
  },
  {
    id: 'hw-a-acthevenin',
    title: '§5.6 · Thévenin en Norton',
    description: 'P5.82, P5.86, P5.87, P5.88, P5.89, P5.90, P5.92.',
    build: () => AC_THEVENIN,
  },
];

