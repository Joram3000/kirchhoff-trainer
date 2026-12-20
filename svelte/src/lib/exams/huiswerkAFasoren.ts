import type { ExamPart, ExamQuestion } from '../types';
import { d, m } from '../utils/tex';
import { add, cx, deg, div, mag, pol, times } from '../utils/complex';
import { boxed, elementFigure, n } from '../generators/neta/common';
import { cosine } from '../generators/neta/sinusoid';
import { choice, grid, num, sampled, wave } from './helpers';
import { diagram, diagramSolution, iv, milli, polarTex, rectTex, vv } from '../generators/neta/phasorKit';
import { angle, lettered, phasor } from './acHelpers';

/** Netwerken A homework §5.2–5.3: phasors and complex impedances (Hambley P5.21–P5.38). */

const PI = Math.PI;
const ELEMENTS = ['Een weerstand', 'Een spoel', 'Een condensator'];
const LEAD_LAG = ['De stroom ijlt 90° voor op de spanning', 'De stroom ijlt 90° na op de spanning', 'Stroom en spanning zijn in fase'];

/** "Which element, and how big?" — the pair of parts of P5.35, P5.37 and P5.38. */
function identify(which: string, kind: 0 | 1 | 2, unit: string, value: number, why: string, calc: string): ExamPart[] {
  return [
    choice('', `${which}: wat voor element is het?`, ELEMENTS, kind, 1, [why]),
    num('', `${which}: hoe groot is de waarde van het element?`, unit, value, 2, [calc]),
  ];
}

const V21 = [cx(50), pol(50, -90)];
const V21S = add(...V21);

const V23 = [pol(4, 75), times(pol(3, -75), -1), pol(4, -90)];
const V23S = add(...V23);

const ZL33 = cx(0, 400 * PI);
const IL33 = div(cx(10), ZL33);
const ZC34 = cx(0, -1 / (200 * PI * 10e-6));
const IC34 = div(cx(20), ZC34);

export const PHASORS: ExamQuestion[] = [
  lettered({
    title: 'P5.21 · vetgedrukt',
    topic: 'Fasoren optellen',
    intro: `Gegeven \\(v_1(t) = 50\\cos(\\omega t)\\) en \\(v_2(t) = 50\\sin(\\omega t)\\), in volt. Gebruik fasoren om \\(v_s(t) = v_1(t) + v_2(t)\\) te schrijven als één term V<sub>m</sub> cos(ωt + θ). Teken ook een fasordiagram met V<sub>1</sub>, V<sub>2</sub> en V<sub>s</sub>.`,
    circuit: null,
    parts: [
      num('', `Hoe groot is V<sub>m</sub>?`, 'V', mag(V21S), 2, [
        `Schrijf beide als cosinus; ${m`50\sin(\omega t) = 50\cos(\omega t - 90^\circ)`}:${d`\mathbf{V}_1 = 50\angle{0^\circ} = 50 \qquad \mathbf{V}_2 = 50\angle{-90^\circ} = -j50`}`,
        `Optellen in rechthoekige vorm, dan terug naar polair:${d`\mathbf{V}_s = 50 - j50 = ${polarTex(V21S, 'V')}`}Dus ${m`V_m = \sqrt{50^2 + 50^2} = ${boxed(mag(V21S), 'V')}`}.`,
      ]),
      angle(`Hoe groot is θ (tussen −180° en 180°)?`, -45, 1, [
        `${d`\theta = \arctan\frac{-50}{50} = ${boxed(-45, '°')}`}Dus ${m`v_s(t) = 70{,}71\cos(\omega t - 45^\circ)\,\mathrm{V}`}.`,
      ]),
      choice('', `Wat is de faserelatie tussen V<sub>1</sub> en V<sub>2</sub>?`, ['V<sub>1</sub> ijlt 90° voor op V<sub>2</sub>', 'V<sub>1</sub> ijlt 90° na op V<sub>2</sub>', 'Ze zijn in fase'], 0, 1, [
        `Fasoren draaien linksom. ${m`\mathbf{V}_1`} staat op 0° en ${m`\mathbf{V}_2`} op −90°: ${m`\mathbf{V}_1`} loopt 90° voorop.`,
      ]),
      choice('', `En wat is de plaats van V<sub>s</sub>?`, [
        'V<sub>1</sub> ijlt 45° na op V<sub>s</sub>, en V<sub>s</sub> ijlt 45° na op V<sub>2</sub>',
        'V<sub>s</sub> is in fase met V<sub>1</sub>',
        'V<sub>1</sub> ijlt 45° voor op V<sub>s</sub>, en V<sub>s</sub> ijlt 45° voor op V<sub>2</sub>',
      ], 2, 1, [`${m`\mathbf{V}_s`} staat op −45°, precies tussen 0° en −90° in.`]),
    ],
    solution: diagramSolution(vv('V_1', V21[0]), vv('V_2', V21[1]), vv('V_s', V21S)),
  }),
  lettered({
    title: 'P5.22',
    topic: 'Fasordiagram lezen',
    intro: `Elk signaal in het fasordiagram heeft een frequentie van 200 Hz; de lengtes zijn piekwaarden. Schrijf elke spanning als V<sub>m</sub> cos(ωt + θ).`,
    circuit: diagram([vv('V_1 = 20 V', pol(20, 30)), vv('V_2 = 10 V', pol(10, 150)), vv('V_3 = 20 V', pol(20, 90))], [
      { from: 0, to: 30, r: 44, label: '30°' },
      { from: 180, to: 150, r: 30, label: '30°' },
    ]),
    parts: [
      num('', `Hoe groot is ω?`, 'rad/s', 400 * PI, 1, [`${d`\omega = 2\pi f = 2\pi \cdot 200 = 400\pi = ${boxed(400 * PI, 'rad/s')}`}`]),
      angle(`Hoe groot is θ van v<sub>1</sub>?`, 30, 1, [`${m`\mathbf{V}_1`} staat 30° boven de positieve reële as: ${m`v_1(t) = 20\cos(400\pi t + 30^\circ)\,\mathrm{V}`}, ${m`\theta = ${boxed(30, '°')}`}.`]),
      angle(`Hoe groot is θ van v<sub>2</sub>?`, 150, 1, [
        `De 30° in de figuur is gemeten vanaf de <b>negatieve</b> reële as. Vanaf de positieve as is het ${m`180^\circ - 30^\circ = ${boxed(150, '°')}`}: ${m`v_2(t) = 10\cos(400\pi t + 150^\circ)\,\mathrm{V}`}.`,
      ]),
      angle(`Hoe groot is θ van v<sub>3</sub>?`, 90, 1, [`Recht omhoog: ${m`\theta = ${boxed(90, '°')}`}, dus ${m`v_3(t) = 20\cos(400\pi t + 90^\circ)\,\mathrm{V}`}.`]),
      num('', `Hoeveel graden ijlt v<sub>1</sub> na op v<sub>2</sub>?`, '°', 120, 1, [`${d`150^\circ - 30^\circ = ${boxed(120, '°')}`}`]),
      num('', `Hoeveel graden ijlt v<sub>1</sub> na op v<sub>3</sub>?`, '°', 60, 1, [`${d`90^\circ - 30^\circ = ${boxed(60, '°')}`}`]),
      num('', `Hoeveel graden ijlt v<sub>2</sub> voor op v<sub>3</sub>?`, '°', 60, 1, [`${d`150^\circ - 90^\circ = ${boxed(60, '°')}`}`]),
    ],
  }),
  lettered({
    title: 'P5.23',
    topic: 'Fasoren optellen',
    intro: `Schrijf \\(4\\cos(\\omega t + 75^\\circ) - 3\\cos(\\omega t - 75^\\circ) + 4\\sin(\\omega t)\\) als één term V<sub>m</sub> cos(ωt + θ).`,
    circuit: null,
    parts: [
      num('', `Hoe groot is V<sub>m</sub>?`, '', mag(V23S), 3, [
        `Elke term als fasor, in rechthoekige vorm:${d`\begin{aligned} 4\angle{75^\circ} &= ${rectTex(V23[0])} \\ -3\angle{-75^\circ} &= ${rectTex(V23[1])} \\ 4\angle{-90^\circ} &= -j4 \end{aligned}`}`,
        `Optellen:${d`\mathbf{V} = ${rectTex(V23S)} = ${polarTex(V23S)}`}${d`\Rightarrow\; V_m = \boxed{${n(mag(V23S))}}`}`,
      ]),
      angle(`Hoe groot is θ (tussen −180° en 180°)?`, deg(V23S), 2, [`${d`\theta = \arctan\frac{${n(V23S.im)}}{${n(V23S.re)}} = ${boxed(deg(V23S), '°')}`}`]),
    ],
    solution: diagramSolution(vv('4∠75°', V23[0]), vv('−3∠−75°', V23[1]), vv('4∠−90°', V23[2]), vv('som', V23S)),
  }),
  lettered({
    title: 'P5.24',
    topic: 'Fasoren optellen',
    intro: `Twee sinusvormige spanningen met dezelfde frequentie hebben effectieve waarden van 8 V en 2 V.`,
    circuit: null,
    parts: [
      num('', `Wat is de kleinste effectieve waarde die de som kan hebben?`, 'V', 6, 1, [`De fasoren wijzen dan precies tegen elkaar in: ${m`8 - 2 = ${boxed(6, 'V')}`}.`]),
      num('', `Wat is de grootste effectieve waarde die de som kan hebben?`, 'V', 10, 1, [`De fasoren wijzen dan dezelfde kant op: ${m`8 + 2 = ${boxed(10, 'V')}`}.`]),
      choice('', `Wanneer krijg je de kleinste waarde?`, [
        'Als de spanningen in fase zijn',
        'Als het faseverschil 90° is',
        'Als het faseverschil 180° is',
        'Als de frequenties verschillen',
      ], 2, 1, [`Bij 180° faseverschil staan de fasoren tegenover elkaar en heffen ze elkaar zo veel mogelijk op. Bij 90° krijg je ${m`\sqrt{8^2 + 2^2} = 8{,}25\,\mathrm{V}`}, daartussenin.`]),
    ],
  }),
  lettered({
    title: 'P5.26 · vetgedrukt',
    topic: 'Sinusoïde aflezen',
    intro: `Schrijf de sinusoïde uit de grafiek als v(t) = V<sub>m</sub> cos(ωt + θ). Bepaal ook de fasor en de effectieve waarde.`,
    circuit: wave({
      tLabel: 't (s)',
      tRange: [0, 1],
      tTicks: [0, 0.2, 0.4, 0.6, 0.8, 1],
      panels: [sampled('v(t) (V)', (t) => 6 * Math.cos(4 * PI * t - PI / 4), 1, [-6, -4, -2, 0, 2, 4, 6])],
      marks: [{ t: 0.0625, label: '0,0625 s' }],
    }),
    parts: [
      num('', `Hoe groot is V<sub>m</sub>?`, 'V', 6, 1, [`De grafiek loopt van −6 V tot 6 V: ${m`V_m = ${boxed(6, 'V')}`}.`]),
      num('', `Hoe groot is ω?`, 'rad/s', 4 * PI, 2, [`In 1 s passen precies twee perioden, dus ${m`T = 0{,}5\,\mathrm{s}`}:${d`\omega = \frac{2\pi}{T} = \frac{2\pi}{0{,}5} = 4\pi = ${boxed(4 * PI, 'rad/s')}`}`]),
      angle(`Hoe groot is θ (tussen −180° en 180°)?`, -45, 2, [`De piek ligt op ${m`t_p = 0{,}0625\,\mathrm{s}`}:${d`\theta = -\frac{t_p}{T} \cdot 360^\circ = -\frac{0{,}0625}{0{,}5} \cdot 360^\circ = ${boxed(-45, '°')}`}De fasor is ${m`\mathbf{V} = 6\angle{-45^\circ}\,\mathrm{V}`}.`]),
      num('', `Hoe groot is de effectieve waarde?`, 'V', 6 / Math.SQRT2, 1, [`${d`V_{rms} = \frac{6}{\sqrt2} = ${boxed(6 / Math.SQRT2, 'V')}`}`]),
    ],
    solution: diagramSolution(vv('V', pol(6, -45))),
  }),
  lettered({
    title: 'P5.27',
    topic: 'Voorijlen',
    intro: `Gegeven \\(v_1(t) = 10\\cos(\\omega t + 30^\\circ)\\). De stroom i<sub>1</sub>(t) heeft een effectieve waarde van 10 A en ijlt 20° voor op v<sub>1</sub>(t); de frequentie is gelijk. Teken een fasordiagram en schrijf i<sub>1</sub>(t) = I<sub>m</sub> cos(ωt + θ).`,
    circuit: null,
    parts: [
      num('', `Hoe groot is I<sub>m</sub>?`, 'A', 10 * Math.SQRT2, 1, [`${d`I_m = \sqrt2 \cdot I_{rms} = \sqrt2 \cdot 10 = ${boxed(10 * Math.SQRT2, 'A')}`}`]),
      angle(`Hoe groot is θ?`, 50, 1, [`Voorijlen betekent een grotere hoek: ${m`\theta = 30^\circ + 20^\circ = ${boxed(50, '°')}`}. Dus ${m`i_1(t) = 14{,}14\cos(\omega t + 50^\circ)\,\mathrm{A}`}.`]),
    ],
    solution: diagramSolution(vv('V_1', pol(10, 30)), iv('I_1', pol(10 * Math.SQRT2, 50))),
  }),
  lettered({
    title: 'P5.28',
    topic: 'Fasoren optellen',
    intro: `Schrijf \\(10\\sin(\\omega t) + 10\\cos(\\omega t + 30^\\circ) + 10\\cos(\\omega t + 150^\\circ)\\) als V<sub>m</sub> cos(ωt + θ).`,
    circuit: null,
    parts: [
      num('', `Hoe groot is V<sub>m</sub>?`, '', 0, 3, [
        `${d`\begin{aligned} 10\angle{-90^\circ} &= -j10 \\ 10\angle{30^\circ} &= 8{,}66 + j5 \\ 10\angle{150^\circ} &= -8{,}66 + j5 \end{aligned}`}`,
        `De reële delen heffen elkaar op en de imaginaire ook: ${m`-10 + 5 + 5 = 0`}. Dus ${m`V_m = \boxed{0}`}.`,
      ]),
      choice('', `Waarom komt dit zo uit?`, [
        'De frequenties zijn verschillend',
        'Drie even lange fasoren die 120° uit elkaar staan, vormen samen een gesloten driehoek',
        'Een sinus en een cosinus heffen elkaar altijd op',
      ], 1, 1, [`De hoeken zijn −90°, 30° en 150°: steeds 120° verschil. Leg ze kop aan staart en je bent terug bij het begin. De som is op elk moment nul, dus θ heeft geen betekenis.`]),
    ],
    solution: diagramSolution(vv('10∠−90°', pol(10, -90)), vv('10∠30°', pol(10, 30)), vv('10∠150°', pol(10, 150))),
  }),
  lettered({
    title: 'P5.31',
    topic: 'Impedantie',
    intro: `Geef het verband tussen de spanningsfasor en de stroomfasor van een spoel en van een condensator.`,
    circuit: null,
    parts: [
      choice('', `Wat geldt voor een spoel?`, [m`\mathbf{V}_L = \dfrac{1}{j\omega L}\,\mathbf{I}_L`, m`\mathbf{V}_L = \omega L\,\mathbf{I}_L`, m`\mathbf{V}_L = j\omega L\,\mathbf{I}_L`, m`\mathbf{V}_L = -j\omega L\,\mathbf{I}_L`], 2, 1, [
        `${m`v = L\,di/dt`}, en differentiëren is bij fasoren vermenigvuldigen met ${m`j\omega`}. De impedantie is ${m`Z_L = j\omega L = \omega L\angle{90^\circ}`}.`,
      ]),
      choice('', `Wat geldt voor een condensator?`, [m`\mathbf{V}_C = j\omega C\,\mathbf{I}_C`, m`\mathbf{V}_C = \dfrac{1}{j\omega C}\,\mathbf{I}_C`, m`\mathbf{V}_C = \dfrac{j}{\omega C}\,\mathbf{I}_C`, m`\mathbf{V}_C = \dfrac{1}{\omega C}\,\mathbf{I}_C`], 1, 1, [
        `${m`i = C\,dv/dt`} geeft ${m`\mathbf{I}_C = j\omega C\,\mathbf{V}_C`}. De impedantie is ${m`Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C} = \frac{1}{\omega C}\angle{-90^\circ}`}.`,
      ]),
    ],
  }),
  lettered({
    title: 'P5.32',
    topic: 'Faserelatie',
    intro: `Geef de faserelatie tussen stroom en spanning (met de passieve referentie).`,
    circuit: null,
    parts: [
      choice('', `Bij een weerstand?`, LEAD_LAG, 2, 1, [`${m`Z = R`} is reëel (hoek 0°): stroom en spanning zijn in fase.`]),
      choice('', `Bij een spoel?`, LEAD_LAG, 1, 1, [`${m`Z_L = j\omega L`} heeft hoek +90°: ${m`\mathbf{V}`} loopt 90° voor op ${m`\mathbf{I}`}, dus de stroom ijlt 90° na.`]),
      choice('', `Bij een condensator?`, LEAD_LAG, 0, 1, [`${m`Z_C = -j/(\omega C)`} heeft hoek −90°: de stroom ijlt 90° voor op de spanning.`]),
    ],
  }),
  lettered({
    title: 'P5.33 · vetgedrukt',
    topic: 'Spoel',
    intro: `Over een spoel van 200 mH staat \\(v_L(t) = 10\\cos(2000\\pi t)\\,\\mathrm{V}\\). Bepaal de impedantie en de fasoren, teken een fasordiagram en schets v<sub>L</sub> en i<sub>L</sub> op schaal.`,
    circuit: grid(elementFigure('L', 'L = 200 mH', 'v_L(t)', 'i_L(t)')),
    parts: [
      num('', `Z<sub>L</sub> = jX. Hoe groot is X?`, 'Ω', 400 * PI, 1, [`${d`Z_L = j\omega L = j \cdot 2000\pi \cdot 0{,}2 = j400\pi`}${d`\Rightarrow\; X = ${boxed(400 * PI, 'Ω')}`}`]),
      ...phasor('I<sub>L</sub>', '\\mathbf{I}_L', milli(IL33), 'mA', [
        `De spanningsfasor is ${m`\mathbf{V}_L = 10\angle{0^\circ}\,\mathrm{V}`}.${d`\mathbf{I}_L = \frac{\mathbf{V}_L}{Z_L} = \frac{10\angle{0^\circ}}{${n(400 * PI)}\angle{90^\circ}} = ${polarTex(milli(IL33), 'mA')}`}Dus ${m`i_L(t) = 7{,}958\cos(2000\pi t - 90^\circ) = 7{,}958\sin(2000\pi t)\,\mathrm{mA}`}.`,
      ]),
      choice('', `Wat is de faserelatie?`, LEAD_LAG, 1, 1, [`Bij een spoel ijlt de stroom altijd 90° na.`]),
    ],
    solution: [
      diagramSolution(vv('V_L', cx(10)), iv('I_L', IL33)),
      {
        caption: 'spanning en stroom op schaal',
        circuit: wave({
          tLabel: 't (ms)',
          tRange: [0, 2],
          tTicks: [0, 0.5, 1, 1.5, 2],
          panels: [
            { label: 'v_L(t) (V)', points: cosine(10, 2000 * PI, 0, 2), yTicks: [-10, 0, 10] },
            { label: 'i_L(t) (mA)', points: cosine(mag(IL33) * 1000, 2000 * PI, -90, 2), yTicks: [-7.958, 0, 7.958] },
          ],
        }),
      },
    ],
  }),
  lettered({
    title: 'P5.34',
    topic: 'Condensator',
    intro: `Over een condensator van 10 µF staat \\(v_C(t) = 20\\cos(200\\pi t)\\,\\mathrm{V}\\). Bepaal de impedantie en de fasoren, teken een fasordiagram en schets v<sub>C</sub> en i<sub>C</sub> op schaal.`,
    circuit: grid(elementFigure('C', 'C = 10 µF', 'v_C(t)', 'i_C(t)')),
    parts: [
      num('', `Z<sub>C</sub> = −jX. Hoe groot is X?`, 'Ω', -ZC34.im, 1, [`${d`Z_C = \frac{-j}{\omega C} = \frac{-j}{200\pi \cdot 10 \cdot 10^{-6}} = ${rectTex(ZC34, 'Ω')}`}${d`\Rightarrow\; X = ${boxed(-ZC34.im, 'Ω')}`}`]),
      ...phasor('I<sub>C</sub>', '\\mathbf{I}_C', milli(IC34), 'mA', [
        `De spanningsfasor is ${m`\mathbf{V}_C = 20\angle{0^\circ}\,\mathrm{V}`}.${d`\mathbf{I}_C = \frac{\mathbf{V}_C}{Z_C} = \frac{20\angle{0^\circ}}{${polarTex(ZC34)}} = ${polarTex(milli(IC34), 'mA')}`}Dus ${m`i_C(t) = ${n(mag(IC34) * 1000)}\cos(200\pi t + 90^\circ) = -${n(mag(IC34) * 1000)}\sin(200\pi t)\,\mathrm{mA}`}.`,
      ]),
      choice('', `Wat is de faserelatie?`, LEAD_LAG, 0, 1, [`Bij een condensator ijlt de stroom altijd 90° voor.`]),
    ],
    solution: [
      diagramSolution(vv('V_C', cx(20)), iv('I_C', IC34)),
      {
        caption: 'spanning en stroom op schaal',
        circuit: wave({
          tLabel: 't (ms)',
          tRange: [0, 20],
          tTicks: [0, 5, 10, 15, 20],
          panels: [
            { label: 'v_C(t) (V)', points: cosine(20, 200 * PI, 0, 20), yTicks: [-20, 0, 20] },
            { label: 'i_C(t) (mA)', points: cosine(mag(IC34) * 1000, 200 * PI, 90, 20), yTicks: [-125.7, 0, 125.7] },
          ],
        }),
      },
    ],
  }),
  lettered({
    title: 'P5.35',
    topic: 'Element herkennen',
    intro: `Een element is een weerstand, een spoel of een condensator. Bepaal het soort en de waarde voor:<br>
      (i) \\(v = 50\\sin(200t + 30^\\circ)\\,\\mathrm{V},\\; i = \\cos(200t + 30^\\circ)\\,\\mathrm{A}\\)<br>
      (ii) \\(v = 500\\cos(100t + 50^\\circ)\\,\\mathrm{V},\\; i = 2\\cos(100t + 50^\\circ)\\,\\mathrm{A}\\)<br>
      (iii) \\(v = 50\\cos(400t + 30^\\circ)\\,\\mathrm{V},\\; i = \\sin(400t + 30^\\circ)\\,\\mathrm{A}\\)`,
    circuit: null,
    parts: [
      ...identify('Geval (i)', 2, 'µF', 100,
        `Als cosinus: ${m`v = 50\cos(200t - 60^\circ)`}. De stroom (30°) ijlt 90° voor op de spanning (−60°): een <b>condensator</b>.`,
        `${d`\frac{1}{\omega C} = \frac{V_m}{I_m} = 50`}${d`\Rightarrow\; C = \frac{1}{200 \cdot 50} = 10^{-4}\,\mathrm{F} = ${boxed(100, 'µF')}`}`),
      ...identify('Geval (ii)', 0, 'Ω', 250,
        `Beide hoeken zijn 50°: spanning en stroom zijn in fase, dus een <b>weerstand</b>.`,
        `${d`R = \frac{V_m}{I_m} = \frac{500}{2} = ${boxed(250, 'Ω')}`}`),
      ...identify('Geval (iii)', 1, 'mH', 125,
        `Als cosinus: ${m`i = \cos(400t - 60^\circ)`}. De stroom (−60°) ijlt 90° na op de spanning (30°): een <b>spoel</b>.`,
        `${d`\omega L = \frac{V_m}{I_m} = 50`}${d`\Rightarrow\; L = \frac{50}{400} = 0{,}125\,\mathrm{H} = ${boxed(125, 'mH')}`}`),
    ],
  }),
  lettered({
    title: 'P5.37 · vetgedrukt',
    topic: 'Element herkennen',
    intro: `Van een element zijn de fasoren bekend; ω = 500 rad/s. Bepaal het soort en de waarde voor:<br>
      (i) \\(\\mathbf{V} = 100\\angle{30^\\circ}\\,\\mathrm{V},\\; \\mathbf{I} = 5\\angle{120^\\circ}\\,\\mathrm{A}\\)<br>
      (ii) \\(\\mathbf{V} = 20\\angle{-45^\\circ}\\,\\mathrm{V},\\; \\mathbf{I} = 5\\angle{-135^\\circ}\\,\\mathrm{A}\\)<br>
      (iii) \\(\\mathbf{V} = 5\\angle{45^\\circ}\\,\\mathrm{V},\\; \\mathbf{I} = 5\\angle{45^\\circ}\\,\\mathrm{A}\\)`,
    circuit: null,
    parts: [
      ...identify('Geval (i)', 2, 'µF', 100,
        `${d`Z = \frac{100\angle{30^\circ}}{5\angle{120^\circ}} = 20\angle{-90^\circ} = -j20\,\Omega`}Hoek −90°: een <b>condensator</b>.`,
        `${d`\frac{1}{\omega C} = 20`}${d`\Rightarrow\; C = \frac{1}{500 \cdot 20} = 10^{-4}\,\mathrm{F} = ${boxed(100, 'µF')}`}`),
      ...identify('Geval (ii)', 1, 'mH', 8,
        `${d`Z = \frac{20\angle{-45^\circ}}{5\angle{-135^\circ}} = 4\angle{90^\circ} = j4\,\Omega`}Hoek +90°: een <b>spoel</b>.`,
        `${d`\omega L = 4`}${d`\Rightarrow\; L = \frac{4}{500} = ${boxed(8, 'mH')}`}`),
      ...identify('Geval (iii)', 0, 'Ω', 1,
        `${d`Z = \frac{5\angle{45^\circ}}{5\angle{45^\circ}} = 1\angle{0^\circ}`}Hoek 0°: een <b>weerstand</b>.`,
        `${d`R = \frac{5}{5} = ${boxed(1, 'Ω')}`}`),
    ],
  }),
  lettered({
    title: 'P5.38 (a) · vetgedrukt',
    topic: 'Element herkennen',
    intro: `De grafiek toont de spanning en de stroom van een element. Bepaal het soort en de waarde. (In het boek staan v en i in één grafiek.)`,
    circuit: wave({
      tLabel: 't (ms)',
      tRange: [0, 10],
      tTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      panels: [
        { label: 'v (V)', points: cosine(5, 500 * PI, 0, 10), yTicks: [-5, 0, 5] },
        { label: 'i (A)', points: cosine(1, 500 * PI, -90, 10), yTicks: [-1, 0, 1] },
      ],
    }),
    parts: [
      num('', `Hoe groot is ω?`, 'rad/s', 500 * PI, 1, [`De pieken van v liggen op 0, 4 en 8 ms: ${m`T = 4\,\mathrm{ms}`}.${d`\omega = \frac{2\pi}{4 \cdot 10^{-3}} = 500\pi = ${boxed(500 * PI, 'rad/s')}`}`]),
      ...identify('Figuur (a)', 1, 'mH', (5 / (500 * PI)) * 1000,
        `v piekt op 0 ms, i pas op 1 ms: een kwart periode later. De stroom ijlt 90° na, dus een <b>spoel</b>.`,
        `${d`\omega L = \frac{V_m}{I_m} = \frac{5}{1} = 5\,\Omega`}${d`\Rightarrow\; L = \frac{5}{500\pi} = ${boxed((5 / (500 * PI)) * 1000, 'mH')}`}`),
    ],
  }),
  lettered({
    title: 'P5.38 (b) · vetgedrukt',
    topic: 'Element herkennen',
    intro: `Dezelfde vraag voor figuur (b). Let op: de stroom staat nu in mA.`,
    circuit: wave({
      tLabel: 't (ms)',
      tRange: [0, 10],
      tTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      panels: [
        { label: 'v (V)', points: cosine(10, 250 * PI, 180, 10), yTicks: [-10, 0, 10] },
        { label: 'i (mA)', points: cosine(4, 250 * PI, -90, 10), yTicks: [-4, 0, 4] },
      ],
    }),
    parts: [
      num('', `Hoe groot is ω?`, 'rad/s', 250 * PI, 1, [`De dalen van v liggen op 0 en 8 ms: ${m`T = 8\,\mathrm{ms}`}.${d`\omega = \frac{2\pi}{8 \cdot 10^{-3}} = 250\pi = ${boxed(250 * PI, 'rad/s')}`}`]),
      ...identify('Figuur (b)', 2, 'µF', 1e6 / (250 * PI * 2500),
        `i piekt op 2 ms, v pas op 4 ms: een kwart periode later. De stroom ijlt 90° voor, dus een <b>condensator</b>.`,
        `${d`\frac{1}{\omega C} = \frac{10}{4 \cdot 10^{-3}} = 2500\,\Omega`}${d`\Rightarrow\; C = \frac{1}{250\pi \cdot 2500} = ${boxed(1e6 / (250 * PI * 2500), 'µF')}`}`),
    ],
  }),
];
