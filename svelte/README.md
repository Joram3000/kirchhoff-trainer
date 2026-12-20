# Kirchhoff Trainer — Svelte

Svelte 5 + TypeScript + Vite version of the [static Kirchhoff Trainer](../index.html), rebuilt with separation of concerns: pure exercise logic, presentational SVG circuit components, and a thin UI layer, instead of one file mixing string-built SVG with DOM manipulation. It has since grown past the static version: it covers all of NET1 (weeks A–G) with an exam corner, and Netwerken A (capacitance, inductance, sinusoids) with the homework sheet.

## Gebruiken

```bash
npm install
npm run dev      # dev server with HMR
npm run build    # production build to dist/
npm run check    # svelte-check + tsc
```

## Architecture

```
src/
  lib/
    types.ts                 Shared domain types (Problem, CircuitSpec, GridSpec, WaveSpec, Exam, …)
    categories.ts             Static category metadata (id, label, accent, week group), per period
    periods.ts                The course periods (periode 1 = NET1, periode 2 = Netwerken A): their tabs, nav and address (#periode-1, #periode-2)
    utils/                    Pure helpers: random numbers, number formatting, answer parsing, linear solver
    svg/paths.ts               Geometry helper for the resistor zigzag path
    svg/ladder.ts              Layout for the node-voltage ladder circuits
    svg/grid.ts                Layout for free-form "grid" circuits: places elements (R, C, L, sources),
                                labels and arrows, and fits the viewBox around everything
    svg/wave.ts                Layout for time plots: stacked v/i/p/w panels sharing a time axis,
                                optionally with the element's circuit beside them
    svg/phasor.ts              Layout for phasor diagrams and power triangles
    generators/                One pure function per exercise type; no DOM, fully unit-testable.
                                Each returns a Problem: question text, answer, tolerance, worked
                                steps, and a CircuitSpec describing what to draw.
      built.ts                  For the newer generators: one circuit with all its questions
                                (`Built`), turned into a practice Problem or a multi-part exam question.
      neta/                     Netwerken A (Hambley ch. 3 and §5.1–5.6). Answers keep significant digits
                                and SI prefixes (pF … kW) and are checked within 2 %. waveforms.ts
                                treats C and L as one problem with v and i swapped. The phasor
                                exercises (§5.2–5.6) share acCommon.ts; phasorKit.ts holds the
                                figures they have in common with the homework. A Problem with
                                `choices` is multiple choice.
    utils/tex.ts               Worked steps write math as TeX between \( \) (inline) or \[ \] (own
                                line); `m`/`d` tagged templates build it, KaTeX renders it.
    utils/calc.ts              Safe expression evaluator behind the scratchpad's "type = and get the result".
    lab/                       The Kirchhoff playground: preset circuits solved live with MNA, giving
                                node voltages, branch currents, KCL per node and KVL per loop.
                                bucket.ts is the periode 2 playground: the capacitor as a bucket
                                (water = q, height = v, bottom = C, pump = i), simulated per run;
                                components/lab/Bucket*.svelte and TwoBuckets.svelte draw it.
    exams/                     The exam corner: the course's oefentoets, the week G exam questions,
                                Hambley problems from weeks E/F (fixed), and a generated proeftoets.
                                huiswerkA.ts holds the Netwerken A homework sheet: chapter 3 and §5.1
                                itself, §5.2–5.6 in huiswerkAFasoren/Schakelingen/Vermogen.ts.
    stores/stats.svelte.ts     Svelte 5 runes store: per-category attempt/streak stats,
                                persisted to localStorage.
    stores/exams.svelte.ts     Best/last score per exam, persisted to localStorage.
    components/
      circuits/                 One Svelte component per circuit topology, driven entirely by
                                 props (no string-built SVG). CircuitDiagram.svelte dispatches
                                 on CircuitSpec.kind to the right one; GridCircuit.svelte draws
                                 any `grid` spec (exam figures, Thévenin terminals, switches).
        primitives/              Small reusable SVG building blocks (resistor, sources, ground,
                                 node dot, direction arrow).
      ui/                        Presentational app chrome: tabs, question card, answer form,
                                 feedback banner, steps panel, theory view.
      exam/                      Exam overview, and one card per exam question with its parts.
  App.svelte                    Composition root: owns view, current problem/category/answer state,
                                 wires generators + stats store to the UI components.
```

The generator/circuit split means the physics (what the answer is, what the steps say) never
touches rendering code, and each circuit's geometry lives in one place instead of being
reconstructed from an HTML string.

Grid elements carry their numeric `value`, so a figure can be solved independently of the
generator's formulas — handy for checking that what is drawn matches the answer.
