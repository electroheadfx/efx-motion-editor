---
phase: 261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph
plan: 01
subsystem: paint-engine
tags: [photo-reveal, photo-print, pressure-opacity, PRINT_PRESS_FULL, printPress, layerStrokeActive, opacity-ceiling, bristleMarkerPrint, watercolor-reveal, stampPhotoFS, coverDepositPhotoFS, mode-switch, medium-engine, probe, skill-doc]

requires:
  - phase: 261228-jgk
    provides: "printPress(p) = clamp01(p)^PRINT_PRESS_POW + uEdgePress + PRINT_ALPHA; reference-first reveal photo source (resolvePhotoReferencePlacementAt / photoBaseReference); role=\"switch\" menu toggles; H peek reference"
  - phase: 261228-fmr
    provides: "photo-print law: Tool 'photoPrint' (AQTL v15 tool code 5), the print gathers/consumers (photoPrintDeposit / photoPrintCover + the 12 print consumers), PRINT_ALPHA, the setPhotoBase channel, the Auto-color menu Photo reveal row"
  - phase: 261227-qi8
    provides: "photo reveal mode: aquarellePhotoRevealEnabled + bare R toggle, aquarellePhotoPeekHeld + useAquarellePhotoPeek, PhysicsPaintPhotoPeekLayer"
  - phase: 261227-e2b
    provides: "photo base raster: createAquarellePhotoBaseRaster, photoBaseRaster bake option, the bake photo-base binds"
provides:
  - "full-reach print pressure: PRINT_PRESS_FULL = 0.8 exported from toothGate.ts, printPress(p) = clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW (PRINT_PRESS_POW = 2), the GLSL const PRINT_PRESS_FULL via glslFloat in BRISTLE_PRINT_UNIFORMS and the printPress twin reading it — mouse/touch simPressure 0.9..1 ≥ FULL prints at exactly 1, a firm pen press ≥ 0.8 reaches 1, light 0.4 → 0.25 / 0.2 → 0.0625, zero / non-finite → 0"
  - "the Opacity ceiling on the stroke layer: Engine.layerStrokeActive admits s.tool === 'photoPrint' beside 'brush' | 'blender' under the shipped gate (edgeFade > 0 || edgeBlur > 0 || motionLayerActive()); a photoPrint dab lands on the layer (print gather / cover-layer variants) and the merge caps at aEff = A·cover_L (A = 1 − edgeFade); Opacity 100 + edgeBlur 0 + motion off → direct path byte-identical"
  - "honest print marker fallback: bristleMarkerPrintFS / bristleMarkerPrintCornerFS / bristleMarkerPrintOffsetFS / bristleMarkerPrintOffsetCornerFS derived from bristleMarkerFS with ONLY the gather swapped for the matching BRISTLE_PRINT_GATHER* (body byte-identical); printGatherProgram union / four record literals / gatherPrint field types widened to 'bristleMarker'; gatherProgram's print branch routes 'bristleMarker' to printGatherProgram"
  - "the Watercolor reveal: stampPhotoFS (Body 0) and coverDepositPhotoFS (Body > 0) derived from stampFS / coverDepositFS — photo pair sampled at vUv with the presence gate step(1.0 / 255.0, texture(uPrintB, vUv).a), the dab's own alpha (f / a = uAmount·(1 − exp(−uDensity·m))) as the image's alpha, no printPress factor, scatter lane 0; shipped bases byte-identical"
  - "watercolor admission: the stamp guard admits brushGroupOf(this.brush) === 'watercolor' (the 11 presets) beside the 8 surface responses (Pen 1B excluded); stampPhoto / coverDepositPhoto registered beside bodyCover outside the pinned 23-count literal; drawStamp / coverageDeposit select the photo program under dabPhotoPrint && photoBaseTarget !== null and bind uPrintA / uPrintB via g.bindTex(14, ...) / g.bindTex(15, ...)"
  - "the tool-based record gate proven: getAquarellePhotoPrintStrokesForFrame filters .tool === 'photoPrint'; a watercolor photoPrint stroke binds the photo base live (syncPhotoBase) and in the bake (photoBaseReference); a tool 'brush' watercolor stroke never resolves; the sync slice reads no response id"
  - "ONE Auto-color / Photo reveal mode switch in the Auto-color dropdown (role=\"switch\", aria-checked true = Photo reveal, .physics-paint-photo-reference-mode-switch + is-on, -mode-switch-label reads the active mode, -mode-switch-knob); reveal flip session-only, Auto-color flip sets enabled + persists, menu stays open; switch disabled only by the component's disabled prop, options keep disabled || reveal"
  - "four skill docs updated (efx-paint-photo-placement, efx-paint-auto-color, efx-studio-paint, efx-paint-edge-layer); efx-paint-parity-cache rechecked and left untouched (no layer/key statement changed)"
affects: [efx-studio-paint skill, efx-paint-photo-placement skill, efx-paint-auto-color skill, efx-paint-edge-layer skill, packages/efx-watercolor playground, app physic-paint view/engine]

actuals:
  tokens: 129458
  basis: touched
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A full-reach pressure curve: a constant divisor exported beside the curve helper and emitted into the GLSL twin through glslFloat — one value, TS and GLSL never drift"
    - "The stroke layer admits the print tool under the shipped gate (no new parameter): the existing aEff = A·cover_L merge law becomes the Opacity ceiling"
    - "A same-kind derive helper for shader variants (photoPrintMarker): base string + gather swap, body byte-identical, one variant per BRISTLE_PRINT_GATHER*"
    - "Photo deposit shaders derived from their shipped bases by exact string substitution (sampler declarations + output statements), never editing the shipped strings; the dab's own alpha stays the image's alpha"
    - "The record gate reads the recorded tool (photoPrint), never a response/brush id — live and bake share the tool check"
    - "One two-position mode switch (role=\"switch\" + active-mode label + knob) ported from the Photo Reference dialog idiom; the reveal flip is session-only, the Auto-color flip sets enabled + persists"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/edgeBlur.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/coverage.test.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.test.ts
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-edge-layer/SKILL.md

key-decisions:
  - "PRINT_PRESS_FULL = 0.8 (plan-settled) exported from toothGate.ts; printPress(p) = clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW (PRINT_PRESS_POW = 2) keeps the non-finite → 0 guard; the TS twin and the GLSL const in BRISTLE_PRINT_UNIFORMS share the constant via glslFloat; PRINT_ALPHA and the 12 print consumers stay byte-identical."
  - "layerStrokeActive admits s.tool === 'photoPrint' beside 'brush' | 'blender' under the shipped gate; the print dab lands on the stroke layer and the merge aEff = A·cover_L (A = 1 − edgeFade) caps the reveal at the Opacity value; Opacity 100 + edgeBlur 0 + motion off opens no layer (direct path byte-identical)."
  - "bristleMarkerPrint* come from bristleMarkerFS with ONLY the gather swapped for the matching BRISTLE_PRINT_GATHER* (photoPrintMarker helper, no alpha/colour/target substitution); printGatherProgram's union/records/literals and gatherProgram's print branch include 'bristleMarker'; non-photoPrint strokes keep the shipped selection."
  - "Watercolor reveal: the stamp guard admits brushGroupOf(this.brush) === 'watercolor' (11 presets; Pen 1B excluded) beside the 8 surface responses; stampPhotoFS (Body 0) and coverDepositPhotoFS (Body > 0) replace the pigment outputs with the photo pair at vUv behind the presence gate step(1.0 / 255.0, texture(uPrintB, vUv).a); the dab's own alpha is the image's alpha; no printPress factor; scatter lane 0; shipped bases byte-identical."
  - "stampPhoto / coverDepositPhoto programs are registered beside bodyCover outside the pinned programs literal; drawStamp and coverageDeposit select the photo program under dabPhotoPrint && photoBaseTarget !== null and bind uPrintA / uPrintB on units 14/15; the wet gate keeps excluding dabPhotoPrint."
  - "The record gate is tool-based (.tool === 'photoPrint'): a watercolor photoPrint stroke binds the photo base live and in the bake; a non-photoPrint watercolor stroke never binds; the syncPhotoBase slice reads no response/brush id."
  - "ONE Auto-color / Photo reveal mode switch (one role=\"switch\", aria-checked true = Photo reveal, .physics-paint-photo-reference-mode-switch + is-on, -mode-switch-label reading the active mode, -mode-switch-knob): flip to reveal calls setAquarellePhotoRevealEnabled(true) only (session-only, menu open); flip back calls setAquarelleAutoColorEnabled(true) + persistAquarelleAutoColor() (menu open); the switch is disabled only by the component's disabled prop while options keep disabled || reveal."
  - "efx-paint-parity-cache was rechecked: no layer/key/lifecycle statement changed in this quick — file left untouched (per plan item 3(e))."

patterns-established:
  - "A full-reach pressure curve constant shared TS ↔ GLSL through glslFloat in the consumer uniforms — one value, never drifts."
  - "The stroke layer admits a new tool under its shipped gate so an existing law (aEff = A·cover_L) becomes that tool's Opacity ceiling with no new parameter."
  - "Derived shader variants in the photo family: same-kind derive helper (base string + one substitution), shipped bases never edited, body byte-identical."
  - "The record gate reads the recorded tool, never a response id — live syncBase and bake photoBaseReference prove the same gate."
  - "One two-position mode switch ported from the Photo Reference dialog idiom (role=\"switch\" + active-mode label + knob), state derived from the session reveal signal."

requirements-completed: [moi-01, moi-02, moi-03, moi-04, moi-05, moi-06]

coverage:
  - id: D1
    description: "One Auto-color / Photo reveal mode switch — role=\"switch\", aria-checked true = Photo reveal, .physics-paint-photo-reference-mode-switch (+ is-on), -mode-switch-label reads the active mode ('Photo reveal' / 'Auto-color'), -mode-switch-knob; flip to reveal is session-only (setAquarellePhotoRevealEnabled(true) only — never persists, stored Auto-color state untouched, menu stays open); flip back sets enabled + persists (menu stays open); switch disabled only by the component disabled prop; grid px / source / Re-sample keep disabled || reveal; no second role=switch, no checkbox; trigger and bare R laws unchanged"
    requirement: moi-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (25 tests: one mode switch first before the 2 px row, markup + active-mode label + knob, flip Auto-color -> Photo reveal session-only / no save / menu open / stored enabled false, flip Photo reveal -> Auto-color enables + persists once + menu open, reveal-ON disabled law, component disabled prop, closed menu renders no switch/label, COMPONENT_SOURCE pins incl. one role=\"switch\", no checkbox, no physics-paint-photo-reference-switch* and no toggleAquarellePhotoReveal)"
        status: pass
    human_judgment: true
    rationale: "That the Auto-color dropdown renders the single mode switch (label = active mode, option rows disabled in Photo reveal, menu stays open, trigger and bare R keep their laws) in the live app is the artist's live UAT — SPEC row 1 APPROVED (artist) 2026-12-28."
  - id: D2
    description: "Full-reach print pressure — PRINT_PRESS_FULL = 0.8 exported from toothGate.ts; printPress(p) = clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW (PRINT_PRESS_POW = 2); the GLSL const PRINT_PRESS_FULL in BRISTLE_PRINT_UNIFORMS via glslFloat + the printPress GLSL twin reading it; mouse/touch simPressure 0.9..1 ≥ FULL prints at exactly 1; light 0.4 → 0.25, 0.2 → 0.0625; zero / non-finite → 0"
    requirement: moi-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (PRINT_PRESS_FULL === 0.8; printPress curve 0 -> 0, FULL -> 1, FULL/2 -> 0.25, 0.2 -> 0.0625, 1 -> 1, above FULL clamps to 1, NaN / Infinity -> 0, monotone sweep; BRISTLE_PRINT_UNIFORMS exact pin with the glslFloat-formatted PRINT_PRESS_FULL const and the divided clamp; PRINT_ALPHA + 12 print consumers byte-identical)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That a firm pen press reaches full 100 % print, a light press reads translucent and repeated light passes build up toward opaque in the live app (SPEC rows 2-3) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Opacity ceiling on the stroke layer + honest print markers — layerStrokeActive admits 'photoPrint' beside 'brush' | 'blender' under the shipped gate; the print dab lands on the layer and the merge caps at aEff = A·cover_L (A = 1 − edgeFade); Opacity 100 + edgeBlur 0 + motion off opens no layer (direct path byte-identical); bristleMarkerPrint* derived from bristleMarkerFS with only the gather swapped; printGatherProgram union/records/literals and gatherProgram's print branch include 'bristleMarker'"
    requirement: moi-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (layer-gate pin three-tool clause, four bristleMarkerPrint* derivation tests, Engine pins for the four printGather markers + extended gatherProgram print branch, printGatherProgram signature union); edgeBlur.test.ts / relief.test.ts / motionLayer.test.ts / coverageLifecycle.test.ts / blender.test.ts moved three-tool pins; solidMarker.test.ts print marker pins + `'bristleCoverLayer' | 'bristleMarker'` count 6 -> 11"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical (Opacity 100 + edgeBlur 0 + motion off stays the direct path)"
        status: pass
    human_judgment: true
    rationale: "That Opacity 60 caps a strong-pressure reveal pass at 60 % and Opacity 100 stays the shipped law (SPEC rows 4-5) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D4
    description: "Watercolor reveal — stampPhotoFS (Body 0) and coverDepositPhotoFS (Body > 0) derived from stampFS / coverDepositFS: photo pair at vUv, presence gate step(1.0 / 255.0, texture(uPrintB, vUv).a), dab's own alpha as the image's alpha, no printPress factor, scatter lane 0; the stamp guard admits brushGroupOf(this.brush) === 'watercolor' (11 presets) beside the 8 surface responses (Pen 1B excluded); programs registered outside the 23-count literal; drawStamp / coverageDeposit select the photo program under dabPhotoPrint && photoBaseTarget !== null and bind uPrintA / uPrintB on units 14/15; shipped bases byte-identical"
    requirement: moi-04
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (stampPhotoFS + coverDepositPhotoFS exact derivations from the shipped bases, presence gate, photo outputs, 4th lane 0.0, no printPress / uEdgePress / uPressure, shipped bases keep pigment outputs, Engine program registration outside the pinned literal, drawStamp / coverageDeposit selection + binds, 11 watercolor ids pass and Pen 1B excluded, 8 surface responses keep the shipped branch); coverage.test.ts moved d-selection pin + photo bind pins; solidMarker.test.ts bindTex(14,/15, count pins 2 -> 4"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That a Watercolor response in reveal mode paints the photo through the watercolor's own transparency, soft wash-like, and follows the watercolor alpha law under light vs strong pressure (SPEC rows 6-7) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D5
    description: "Live = committed tool-based record gate — getAquarellePhotoPrintStrokesForFrame filters .tool === 'photoPrint' (never a response/brush id); a watercolor photoPrint stroke binds the photo base live (syncPhotoBase) and in the bake (photoBaseReference / isPhotoPrintStroke); a tool 'brush' watercolor stroke never calls the resolver and binds no photo base; the sync slice has no brushId / isSurfaceBristleResponse / isBristleResponse / brushGroupOf read; no reference and no photoPrint stays byte-identical"
    requirement: moi-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.test.ts (reveal ON watercolor-response stroke records tool 'photoPrint' and getAquarellePhotoPrintStrokesForFrame returns it; tool 'brush' stroke not returned; source pin .tool === 'photoPrint' and no response-id read); app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (syncPhotoBase slice negative pins); packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts (two new cases: watercolor photoPrint binds the reference by tool; tool 'brush' watercolor never resolves / binds no photo base)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, leave-reopen, Apply and Play Script bake replay the reveal strokes (Medium with Opacity, Watercolor) identically and Mode OFF is unchanged (SPEC rows 8-9) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D6
    description: "Docs + full gate set + SUMMARY — efx-paint-photo-placement / efx-paint-auto-color / efx-studio-paint / efx-paint-edge-layer carry the one mode switch, the full-reach pressure curve (PRINT_PRESS_FULL), the Opacity ceiling through the stroke layer and the Watercolor reveal; efx-paint-parity-cache rechecked (untouched); full gate chain green; SUMMARY with the 11 SPEC UAT rows verbatim PENDING"
    requirement: moi-06
    verification:
      - kind: other
        ref: "grep keyword gates: PRINT_PRESS_FULL + mode switch (efx-paint-photo-placement), mode switch (efx-paint-auto-color), PRINT_PRESS_FULL + stampPhotoFS (efx-studio-paint), photoPrint (efx-paint-edge-layer)"
        status: pass
      - kind: integration
        ref: "Task 3 automated chain (package build/check/full vitest, app tsc + vitest JSON allow-list, photo-blend / blender / neutral-identity / watercolor-50 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 11 SPEC acceptance rows are the artist's live UAT; automated gates are green and all 11 live rows are APPROVED (artist) 2026-12-28 (see the Live UAT table)."

duration: 11min
completed: 2026-12-28
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: fef8f0308efa07e6731153d52670d59346e4a0ac
commits: 3
plan_head_after: db59cddc5fb44c7dd0ae79f5314803dc3ded0ce7
---

# Phase 261228-moi: Photo reveal round 2 — one mode switch, full-reach print pressure, Opacity ceiling on the stroke layer, Watercolor reveal (SPECS/v2.2.1/GSD-QUICK-PROMPT-17-photo-reveal-round2.md)

**Photo reveal round 2: the Auto-color dropdown now shows ONE two-position mode switch (Auto-color ⇄ Photo reveal, the Photo Reference dialog idiom); the print alpha gains a full-reach divisor (`PRINT_PRESS_FULL = 0.8`) so a firm pen press — and mouse/touch simPressure — prints at full 100 %; the Opacity parameter governs the reveal (`layerStrokeActive` admits `'photoPrint'`, the layer merge `aEff = A·cover_L` is the ceiling, the fallback marker arm is honest via `bristleMarkerPrint*`); the Watercolor group reveals the photo through the watercolor dab's own alpha (`stampPhotoFS` / `coverDepositPhotoFS`, presence gate, no printPress factor).**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-17-photo-reveal-round2.md` (read specs v2.2.1, Quick 17).

## Performance

- **Duration:** 11 min (quick task)
- **Started:** 2026-12-28T15:50:11Z
- **Completed:** 2026-12-28T16:01:32Z
- **Tasks:** 3
- **Files changed:** 20 across the 3 task commits (0 created, 20 modified: 10 package files in Task 1; 8 files in Task 2 — 4 new on top of the Task 1 overlap + 4 app test files; 6 files in Task 3 — 2 component files + 4 skill docs); SUMMARY left for the orchestrator docs commit.

## The law (quick 261228-moi)

- **§1 Full-reach print pressure (Task 1).** `toothGate.ts`: beside `PRINT_PRESS_POW = 2` add `export const PRINT_PRESS_FULL = 0.8;` — the pressure at which the print reaches full alpha (the simulated mouse/touch pressure `simPressure` 0.9..1 is ≥ FULL so mouse/touch prints at exactly 1; a firm pen press at 80 % of the pen range reaches 1; a light press stays faint). `printPress` keeps its non-finite → 0 guard and returns `Math.pow(clamp01(p / PRINT_PRESS_FULL), PRINT_PRESS_POW)` — 0 → 0, FULL → 1, FULL/2 → 0.25, 0.2 → 0.0625, 1 → 1, values above FULL clamp to 1, monotone non-decreasing. `shaders.ts`: the toothGate import carries `PRINT_PRESS_FULL`; `BRISTLE_PRINT_UNIFORMS` emits `const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};` (0.8 formats as `0.8`) right after the `PRINT_PRESS_POW` const and the `printPress` GLSL twin returns `pow(clamp(p / PRINT_PRESS_FULL, 0.0, 1.0), PRINT_PRESS_POW)` — the TS twin and the GLSL twin share the constant through `glslFloat`, so they can never drift. `PRINT_ALPHA` (`float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * step(1.0 / 255.0, texture(uPrintB, vUv).a);`), the `SHIPPED_*` / `PRINT_*` constants, `photoPrintDeposit` / `photoPrintCover` and the 12 print consumer exports stay byte-identical. **PRINT_PRESS_FULL calibration note (0.8 settled by the plan):** `simPressure` 0.9..1 ≥ FULL → mouse/touch is exactly 1; a firm pen press at 80 % of the pen range reaches 1; a light press 0.4 → 0.25 and 0.2 → 0.0625; zero and non-finite → 0.

- **§2 Opacity ceiling on the stroke layer + honest print markers (Task 1).** `Engine.ts`: `layerStrokeActive`'s tool clause widens to `(s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint')` under the shipped gate (`!s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive()) && isBristleResponse(this.brush)`) — a photoPrint stroke joins the stroke-layer law so the Opacity parameter (`edgeFade`, the inverted Opacity row) and Edge blur govern the reveal; the stroke-end merge's `aEff = A·cover_L` (A = 1 − edgeFade) is the ceiling — a strong-pressure pass tops out at the Opacity value; Opacity 100 + edgeBlur 0 + motion off opens no layer (the direct path stays byte-identical). The layer's fallback marker arm must be honest: `shaders.ts` gains the same-kind helper `photoPrintMarker(base, gather)` (`base.replace(BRISTLE_GATHER, () => gather)`, NO alpha/colour/target substitution) and exports `bristleMarkerPrintFS` / `bristleMarkerPrintCornerFS` / `bristleMarkerPrintOffsetFS` / `bristleMarkerPrintOffsetCornerFS` = `photoPrintMarker(bristleMarkerFS, the matching BRISTLE_PRINT_GATHER*)` — the marker body (`gatherBristle(vUv)`, the coverage/alpha discard, the four-lane marker output) stays byte-identical; `bristleMarkerFS` and the surface marker export are untouched. `Engine.ts`: `printGatherProgram`'s `which` union and the four `gatherPrint` record field types widen to include `'bristleMarker'`; each of the four lazy record literals gains the matching print marker program (`bristleMarker: this.g.program(S.bristleMarkerPrintFS)`, Corner / Offset / OffsetCorner variants); `gatherProgram`'s print branch routes `which === 'bristleMarker'` to `printGatherProgram`; every other branch stays byte-identical (non-photoPrint strokes keep the shipped selection). The moved layer-gate pins in `edgeBlur.test.ts`, `relief.test.ts`, `motionLayer.test.ts`, `coverageLifecycle.test.ts`, `blender.test.ts` and `photoPrint.test.ts` carry the three-tool literal; `solidMarker.test.ts` pins the new print marker programs and the `'bristleCoverLayer' | 'bristleMarker'` occurrence count 6 → 11.

- **§3 Watercolor reveal (Task 2).** `shaders.ts`: `coverDepositPhotoFS` derived from `coverDepositFS` — inserts `uniform sampler2D uPrintA;` / `uniform sampler2D uPrintB;` after the uniform block and replaces the two pigment outputs with `float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);`, `o0 = texture(uPrintA, vUv) * (a * photoPresence);`, `o1 = vec4(texture(uPrintB, vUv).rgb * (a * photoPresence), 0.0);` — the shipped `float a = uAmount * (1.0 - exp(-uDensity * m));` stays byte-identical (the dab's own alpha is the image's alpha), 4th lane 0.0. `stampPhotoFS` derived from `stampFS` — inserts the two samplers after `uniform vec4 uColor0, uColor1;` and replaces the two pigment output lines with `float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);`, `o0 = texture(uPrintA, vUv) * (f * photoPresence);`, `o1 = vec4(texture(uPrintB, vUv).rgb * (f * photoPresence), 0.0);` — the stamp footprint `f` (tip shape, rotation, dry re-threshold, grain) is untouched; NO printPress factor; scatter lane 0; the shipped `stampFS` / `coverDepositFS` / `bodyCoverFS` / `coverMaskFS` stay byte-identical. `Engine.ts`: the stamp guard becomes `if (this.dabPhotoPrint && ((!isSurfaceBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;` — the Watercolor group (`brushGroupOf === 'watercolor'`, the 11 presets: round, detail, rigger, flat, hake, filbert, mop, sponge, spatter, sumi, dagger) is admitted beside the 8 Medium surface responses; Pen 1B stays excluded (neither a surface bristle response nor a watercolor response); no photo base → nothing for every response. Programs: `this.programs.stampPhoto = this.g.program(S.stampPhotoFS);` and `this.programs.coverDepositPhoto = this.g.program(S.coverDepositPhotoFS);` registered beside `bodyCover` OUTSIDE the pinned programs literal (the 23-count pins stay green). `drawStamp` selects `const p = this.dabPhotoPrint && this.photoBaseTarget !== null ? this.programs.stampPhoto : this.programs.stamp;` and binds `gl.uniform1i(p.u.uPrintA!, g.bindTex(14, this.photoBaseTarget.tex[0]!));` / `gl.uniform1i(p.u.uPrintB!, g.bindTex(15, this.photoBaseTarget.tex[1]!));` (the uniform4fv colour binds stay — the derived photo shaders declare the unused uniforms); `coverageDeposit` selects `const d = this.dabPhotoPrint && this.photoBaseTarget !== null ? this.programs.coverDepositPhoto : this.programs.coverDeposit;` and binds the same two textures on units 14/15 after its footprint bind; the wet gate keeps excluding `dabPhotoPrint`; the watercolor context keeps no Opacity / Edge blur rows. `solidMarker.test.ts`: the `bindTex(14,` / `bindTex(15,` count pins move 2 → 4 (drawDisplay; bindGather uPrintA/uPrintB; drawStamp and coverageDeposit).

- **§4 Live = committed tool-based record gate (Task 2).** `aquarelleRecordState.ts`'s `getAquarellePhotoPrintStrokesForFrame` already filters `(event.engine as AquarelleStrokePayload).tool === 'photoPrint'` and `aquarelleBake.ts`'s `isPhotoPrintStroke` / `photoBaseForStroke` read the engine tool — verified only (no source change). Proof: `aquarelleRecordState.test.ts` — reveal ON + watercolor tool records a stroke with tool `'photoPrint'` (brushId `'round'`) and `getAquarellePhotoPrintStrokesForFrame` returns it; the same stroke recorded with tool `'brush'` is not returned; the source pin asserts the selector slice contains `.tool === 'photoPrint'` and no `brushId` / `isSurfaceBristleResponse` / `isBristleResponse` / `brushGroupOf` / `aquarellePhotoRevealEnabled`. `aquarelleLayerContract.test.ts` — the `syncPhotoBase` slice (`let appliedPhotoBaseKey` … `syncPhotoBase();`) reads `const printStrokes = getAquarellePhotoPrintStrokesForFrame(frame);` and contains no `brushId` / `isSurfaceBristleResponse` / `isBristleResponse` / `brushGroupOf`. `aquarelleBake.photoBase.test.ts` — two new cases: a watercolor-response `photoPrint` stroke (tool `'photoPrint'`, brushId `'round'`) binds the reference by tool (resolver called once with the reference, `photoBaseCalls` `[null, SENTINEL]`); a watercolor-response tool `'brush'` stroke never calls the resolver and binds no photo base.

- **§5 One mode switch (Task 3).** `PhysicsPaintAutoColorButton.tsx`: the two `role="switch"` rows are replaced by ONE two-position mode switch directly inside the menu before the grid px row, porting the `PhysicsPaintPhotoReferenceDialog` mode-switch markup — `<button type="button" role="switch" aria-checked={reveal ? 'true' : 'false'} disabled={disabled} class={`physics-paint-photo-reference-mode-switch${reveal ? ' is-on' : ''}`} onClick={...}>` whose first child is `<span class="physics-paint-photo-reference-mode-switch-label">{reveal ? 'Photo reveal' : 'Auto-color'}</span>` and second child `<span class="physics-paint-photo-reference-mode-switch-knob" aria-hidden="true" />` (CSS already exists — no CSS edit). Flip law: reveal ON → `setAquarelleAutoColorEnabled(true); persistAquarelleAutoColor();` (the setter clears reveal before its compare-then-write early return; menu stays open); reveal OFF → `setAquarellePhotoRevealEnabled(true);` only (session-only, never persists, stored Auto-color state untouched, menu stays open). Import: `setAquarellePhotoRevealEnabled` replaces `toggleAquarellePhotoReveal`. The switch is disabled only by the component's own `disabled` prop; the grid px row, source row and Re-sample stepper keep `disabled || reveal` / `disabled || reveal || unavailable`. The trigger, listener effect, grid px row, source row and SliderStepper stay byte-identical. Test: helpers `switches(nodes)` + `modeSwitch(nodes)` (asserts exactly one `role="switch"`); menu button count 6 (1 switch + 3 sizes + 2 sources); flip-law tests both ways (reveal flip never saves and keeps the menu open; Auto-color flip saves once and keeps the menu open); reveal-ON disabled law; closed menu renders no switch/label; `COMPONENT_SOURCE` pins (one `role="switch"`, no checkbox, no `physics-paint-photo-reference-switch*` class and no `toggleAquarellePhotoReveal`). Header comment replaced with the quick 261228-moi paragraph.

- **§6 Docs + gates + SUMMARY (Task 3).** Skill docs: `efx-paint-photo-placement` (the Photo reveal mode bullet rewritten with the full-reach curve; new bullets **Opacity ceiling through the stroke layer**, **Watercolor reveal**, **One mode switch**; stale two-row **Menu switch toggles** bullet removed; keywords updated), `efx-paint-auto-color` (the mode switch bullet replaces the two rows; exclusivity note updated; seam table row "Auto-color / Photo reveal mode switch"; keywords), `efx-studio-paint` (the print alpha law with the full-reach curve; the **On the stroke layer** + **Watercolor reveal** paragraphs; the one-mode-switch sentence), `efx-paint-edge-layer` (`layerStrokeActive` admits `'photoPrint'` beside `'brush' | 'blender'` + keywords), `efx-paint-parity-cache` rechecked — no layer/key/lifecycle statement changed → left untouched. Full gate chain run: see the gate table below.

## Task Commits

Each task was committed atomically:

1. **Task 1: Full-reach print pressure + Opacity ceiling on the stroke layer** - `6953fd455` (feat) — 10 files (+196/-52)
2. **Task 2: Watercolor reveal — photo colour through the watercolor dab's own alpha** - `a559113e8` (feat) — 8 files (+362/-11)
3. **Task 3: Auto-color / Photo reveal mode switch, skill docs** - `db59cddc5` (feat) — 6 files (+343/-196)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `PRINT_PRESS_FULL = 0.8` + the full-reach `printPress(p)` beside `PRINT_PRESS_POW` / `ridgePress`.
- `packages/efx-watercolor/src/playground/shaders.ts` — `PRINT_PRESS_FULL` import; `BRISTLE_PRINT_UNIFORMS` `const float PRINT_PRESS_FULL` (glslFloat) + divided `printPress` GLSL twin; `photoPrintMarker` helper + the four `bristleMarkerPrint*` exports; `stampPhotoFS` + `coverDepositPhotoFS` derivations; header comments.
- `packages/efx-watercolor/src/playground/Engine.ts` — `layerStrokeActive` three-tool clause; `printGatherProgram` union / four record literals / gatherPrint field types include `'bristleMarker'`; `gatherProgram` print branch routes `'bristleMarker'`; the stamp guard admits `brushGroupOf(this.brush) === 'watercolor'`; `stampPhoto` / `coverDepositPhoto` registered beside `bodyCover`; `drawStamp` / `coverageDeposit` photo selection + `uPrintA` / `uPrintB` binds on units 14/15.
- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — moved `BRISTLE_PRINT_UNIFORMS` / POW pins (local float formatter), rewritten `printPress` curve tests, `PRINT_BRANCH` + `PRINT_GUARD` pins, `printGatherProgram` signature union, layer-gate pin three-tool clause, `bristleMarkerPrint*` derivation tests, Engine pins (layerStrokeActive, print markers, gatherProgram branch, program registration outside the literal, drawStamp / coverageDeposit selection + binds), `stampPhotoFS` / `coverDepositPhotoFS` derivation + presence gate + no-printPress pins, predicate tests (11 watercolor ids, Pen 1B excluded, 8 surface responses).
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts`, `relief.test.ts`, `motionLayer.test.ts`, `coverageLifecycle.test.ts`, `blender.test.ts` — the `layerStrokeActive` literal moved to the three-tool clause.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — print marker program pins, `'bristleCoverLayer' | 'bristleMarker'` count 6 → 11, `bindTex(14,` / `bindTex(15,` count 2 → 4 with the four-site comment.
- `packages/efx-watercolor/src/playground/coverage.test.ts` — the `const d = this.programs.coverDeposit;` pin moved to the photo selection ternary + `g.bindTex(14,` / `g.bindTex(15,` pins inside `coverageDeposit`.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` — two new cases: watercolor `photoPrint` stroke binds the reference by tool (response-id-agnostic); tool `'brush'` watercolor stroke never calls the resolver / binds no photo base.
- `app/src/components/physic-paint/view/aquarelleRecordState.test.ts` — the record-gate tests (watercolor reveal-ON stroke records `photoPrint` and is returned by `getAquarellePhotoPrintStrokesForFrame`; tool `'brush'` not returned; source pin `.tool === 'photoPrint'` with no response-id read).
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — `syncPhotoBase` slice negative pins (no `brushId` / `isSurfaceBristleResponse` / `isBristleResponse` / `brushGroupOf`).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` / `.test.ts` — ONE two-position mode switch + header comment; test helpers `switches` / `modeSwitch` / `segmentedButtons`, flip-law tests, reveal-ON disabled law, closed-menu / render / COMPONENT_SOURCE pins (25 tests).
- `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md`, `.claude/skills/efx-paint-edge-layer/SKILL.md` — the moi law text and keywords.

## Pins moved

- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — `BRISTLE_PRINT_UNIFORMS` exact pin → the full-reach template (PRINT_PRESS_FULL const via the local float formatter + divided `printPress`); `printPress` curve tests rewritten (0 → 0, FULL → 1, FULL/2 → 0.25, 0.2 → 0.0625, 1 → 1, clamp above, NaN / Infinity → 0, monotone sweep); `PRINT_BRANCH` → the extended condition incl. `bristleMarker`; `PRINT_GUARD` → the watercolor guard; `printGatherProgram` signature → the four-member union; layer-gate pin → the three-tool clause (old not-to-contain dropped); new `bristleMarkerPrint*` derivation tests (`uPrintA` / `uEdgePress` declarations, marker body lines, no printPress); Engine source pins for the extended `layerStrokeActive` clause, the four print marker entries, the extended `gatherProgram` print branch, `stampPhoto` / `coverDepositPhoto` registration outside the literal, the drawStamp / coverageDeposit photo selections and both bind pairs; `stampPhotoFS` / `coverDepositPhotoFS` derivation pins; predicate tests.
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts`, `relief.test.ts`, `motionLayer.test.ts`, `coverageLifecycle.test.ts`, `blender.test.ts` — each `(s.tool === 'brush' || s.tool === 'blender') && isBristleResponse(this.brush);` literal → the three-tool clause.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — added the print marker program pins; `'bristleCoverLayer' | 'bristleMarker'` count 6 → 11; `bindTex(14,` / `bindTex(15,` count 2 → 4 (four call sites: drawDisplay; bindGather; drawStamp; coverageDeposit).
- `packages/efx-watercolor/src/playground/coverage.test.ts` — `const d = this.programs.coverDeposit;` containment → `const d = this.dabPhotoPrint && this.photoBaseTarget !== null ? this.programs.coverDepositPhoto : this.programs.coverDeposit;`; added the `g.bindTex(14, ...)` / `g.bindTex(15, ...)` pins.
- `app/src/components/physic-paint/view/aquarelleRecordState.test.ts` — added the reveal-ON watercolor `photoPrint` record test + selector source pin (no response-id read).
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — added the `syncPhotoBase` slice negative pins.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` — added the two watercolor cases (photoPrint binds by tool; tool `'brush'` never resolves).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — `switches` / `autoColorSwitch` / `revealSwitch` helpers → `switches` / `modeSwitch`; menu button count 7 → 6 (one mode switch + 3 sizes + 2 sources); flip-law tests replaced the old auto-switch test; the fmr Photo reveal describe replaced by the quick 261228-moi mode-switch describe; COMPONENT_SOURCE pins moved to `role="switch"` (count 1), `aria-checked`, the three `physics-paint-photo-reference-mode-switch*` classes, `{reveal ? 'Photo reveal' : 'Auto-color'}`, both setters + `persistAquarelleAutoColor()`, `disabled || reveal` expressions, `not.toContain('type="checkbox"')`, and the negative pins for the removed two-row classes / `toggleAquarellePhotoReveal`.

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| moi-01 one mode switch (role="switch", active-mode label, flip law both ways, options disabled while reveal) | Task 3 §5 | `PhysicsPaintAutoColorButton.test.ts` (25 tests, COMPONENT_SOURCE pins) |
| moi-02 pen-pressure full-reach print opacity (PRINT_PRESS_FULL = 0.8, full-reach printPress, GLSL twin) | Task 1 §1 | `photoPrint.test.ts` (curve + uniforms pins); probe compares PASS |
| moi-03 Opacity ceiling through the stroke layer (+ honest print marker fallback via bristleMarkerPrint*) | Task 1 §2 | `photoPrint.test.ts` (layer-gate, markers, printGatherProgram); `edgeBlur` / `relief` / `motionLayer` / `coverageLifecycle` / `blender` / `solidMarker` pins; probe compares PASS, baselines byte-identical |
| moi-04 watercolor reveal (stampPhotoFS / coverDepositPhotoFS, brushGroupOf === 'watercolor', Pen 1B excluded, presence gate, no printPress) | Task 2 §3 | `photoPrint.test.ts` (derivations, predicate, Engine wiring); `coverage.test.ts`; `solidMarker.test.ts` (bindTex 2 → 4); probe compares PASS |
| moi-05 live = committed tool-based record gate (`tool === 'photoPrint'`, watercolor photoPrint binds live + bake, non-photoPrint never binds) | Task 2 §4 | `aquarelleRecordState.test.ts`; `aquarelleLayerContract.test.ts`; `aquarelleBake.photoBase.test.ts`; probe compares PASS |
| moi-06 docs + gates + SUMMARY (four SKILL.md, parity-cache recheck, full gate chain, 11 UAT rows verbatim PENDING) | Task 3 §6 | gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup ESM + DTS build success) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (tsc --noEmit exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 78 files / 1981 passed | 8 skipped (1989) |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`); 11577 tests, 11471 passed, 9 failed all inside the two allow-listed files |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (paper 2ef0cde0 / transparent 72bd70df / white 97c0dc09 / pigment 44e9fa5b, 512x512) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb, 512x512) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | PRINT_PRESS_FULL + mode switch (efx-paint-photo-placement) / mode switch (efx-paint-auto-color) / PRINT_PRESS_FULL + stampPhotoFS (efx-studio-paint) / photoPrint (efx-paint-edge-layer) | PASS |
| 5 SUMMARY | this file | exists, non-empty, contains PENDING |

## Decisions Made

- Full-reach print pressure: `PRINT_PRESS_FULL = 0.8` (plan-settled) exported from `toothGate.ts`; `printPress(p) = clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW` keeps the non-finite → 0 guard; the TS twin and the GLSL const in `BRISTLE_PRINT_UNIFORMS` share the constant via `glslFloat`; `PRINT_ALPHA` and the 12 print consumers stay byte-identical. Calibration: `simPressure` 0.9..1 ≥ FULL → 1; firm press ≥ 0.8 → 1; light 0.4 → 0.25, 0.2 → 0.0625; zero / non-finite → 0.
- `layerStrokeActive` admits `s.tool === 'photoPrint'` beside `'brush' | 'blender'` under the shipped gate; the print dab lands on the stroke layer and the merge `aEff = A·cover_L` (A = 1 − edgeFade) caps the reveal at the Opacity value; Opacity 100 + edgeBlur 0 + motion off opens no layer (direct path byte-identical).
- `bristleMarkerPrint*` come from `bristleMarkerFS` with ONLY the gather swapped for the matching `BRISTLE_PRINT_GATHER*` (`photoPrintMarker` helper, no alpha/colour/target substitution); `printGatherProgram`'s union/records/literals and `gatherProgram`'s print branch include `'bristleMarker'`; non-photoPrint strokes keep the shipped selection.
- Watercolor reveal: the stamp guard admits `brushGroupOf(this.brush) === 'watercolor'` (11 presets; Pen 1B excluded) beside the 8 surface responses; `stampPhotoFS` (Body 0) and `coverDepositPhotoFS` (Body > 0) replace the pigment outputs with the photo pair at `vUv` behind the presence gate `step(1.0 / 255.0, texture(uPrintB, vUv).a)`; the dab's own alpha is the image's alpha; no printPress factor; scatter lane 0; shipped bases byte-identical.
- `stampPhoto` / `coverDepositPhoto` programs are registered beside `bodyCover` outside the pinned programs literal; `drawStamp` and `coverageDeposit` select the photo program under `dabPhotoPrint && photoBaseTarget !== null` and bind `uPrintA` / `uPrintB` on units 14/15; the wet gate keeps excluding `dabPhotoPrint`.
- The record gate is tool-based (`.tool === 'photoPrint'`): a watercolor photoPrint stroke binds the photo base live and in the bake; a non-photoPrint watercolor stroke never binds; the `syncPhotoBase` slice reads no response/brush id.
- ONE Auto-color / Photo reveal mode switch (one `role="switch"`, `aria-checked` true = Photo reveal, `.physics-paint-photo-reference-mode-switch` + `is-on`, `-mode-switch-label` reading the active mode, `-mode-switch-knob`): flip to reveal calls `setAquarellePhotoRevealEnabled(true)` only (session-only, menu open); flip back calls `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()` (menu open); the switch is disabled only by the component's `disabled` prop while options keep `disabled || reveal`.
- `efx-paint-parity-cache` was rechecked: no layer/key/lifecycle statement changed in this quick — file left untouched (per plan item 3(e)).

## Deviations from Plan

None - plan executed exactly as written.

**Total deviations:** 0
**Impact on plan:** None. (`efx-paint-parity-cache` recheck: layer/key statements unchanged → left untouched, per plan item 3(e).)

## Issues Encountered

- Task 3 test pin: `COMPONENT_SOURCE` requires exactly one `role="switch"` occurrence; the first draft of the new header comment contained the literal, so the count was 2 — reworded the comment to "the switch role (one role=switch button)" so only the JSX carries the literal; 25 tests pass.
- Task 1/2 targeted runs during implementation: moved source pins were re-anchored to the new literals (shader derivation anchors, `PRINT_GUARD` / `PRINT_BRANCH`, layer-gate literals, `printGatherProgram` signature, `coverage` d-selection, `solidMarker` counts); all packages and app tests green at gate time.
- Full app vitest: only the two pre-existing failing files (allow-listed); 9 failing tests all inside them.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Auto-color dropdown | ONE two-position mode switch: the label inside reads the active mode (`Auto-color` / `Photo reveal`); clicking flips; Photo reveal position → reveal on, the option rows disabled; flipping back → Auto-color; the menu stays open on a flip; the trigger and bare R keep their laws | APPROVED |
| 2 | Photo reveal, Medium response, strong pen pressure (Opacity 100) | a firm / strong pen press prints the photo at full 100 % — the artist no longer needs the pen's absolute maximum | APPROVED |
| 3 | Photo reveal, light pen pressure vs repeated light passes | light = faint / translucent photo; repeated light passes build the photo's opacity locally toward opaque | APPROVED |
| 4 | Photo reveal with the Opacity parameter (e.g. 60) | a strong-pressure reveal pass tops out at the Opacity value (60 % photo over the paint); Opacity 100 → 100 %; light press stays fainter; repeated passes build up | APPROVED |
| 5 | Photo reveal with Opacity 100 (default) | unchanged from the shipped jgk law — reference-first source, tip shape, relief, H peek, no reference → nothing | APPROVED |
| 6 | Watercolor response (Watercolor group) in reveal mode (R on) | painting reveals the photo through the watercolor stroke: the watercolor's own transparency is the image's alpha — a soft wash-like photo reveal, nothing outside the stroke | APPROVED |
| 7 | Watercolor reveal, light vs strong pen pressure | follows the watercolor's own alpha law (pressure / water / load shape the transparency) | APPROVED |
| 8 | Undo / redo, leave-reopen, Apply, Play Script bake | the reveal strokes (Medium with Opacity, Watercolor) replay identically — live = committed | APPROVED |
| 9 | Mode OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical (no reference, no photoPrint → shipped bytes) | APPROVED |
| 10 | No reference and no placement | nothing is deposited (no crash, no Blend) for every response | APPROVED |
| 11 | Pen 1B in reveal mode | unchanged — nothing deposited (not surface-bristle, not watercolor) | APPROVED |

- Live UAT status: **APPROVED** (11/11 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 11 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Superseded in part by 261228-obg (Watercolor reveal source-over photoInk; additive stampPhotoFS removed, photoPrint script save) — the mode switch, full-reach pressure, Opacity ceiling and Medium reveal stand.

## Next Phase Readiness

- The Auto-color dropdown shows ONE two-position mode switch (Auto-color ⇄ Photo reveal) with the Photo Reference dialog idiom; reveal flip is session-only, Auto-color flip sets enabled + persists, menu stays open; options keep `disabled || reveal`.
- A firm pen press — and mouse/touch `simPressure` — prints the photo at full 100 % (`PRINT_PRESS_FULL = 0.8`, `printPress` far full-reach, TS + GLSL twins share the constant); light press faint, passes accumulate, zero press nothing.
- The Opacity parameter governs the reveal (`layerStrokeActive` admits `'photoPrint'`, `aEff = A·cover_L` ceiling, honest `bristleMarkerPrint*` fallback); Opacity 100 stays the direct path byte-identical.
- The Watercolor group reveals the photo through the watercolor dab's own alpha (`stampPhotoFS` / `coverDepositPhotoFS`, presence gate, no printPress factor, scatter lane 0); Pen 1B still deposits nothing; the record gate is tool-based so live = committed.
- Automated proof: package build / check / suite (78 files, 1981 passed | 8 skipped), app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph*
*Completed: 2026-12-28 — artist UAT APPROVED 2026-12-28 (11/11 rows)*

## Self-Check: PASSED

- FOUND: `.planning/quick/261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph/261228-moi-SUMMARY.md`
- FOUND: 6953fd455 (ancestor of HEAD)
- FOUND: a559113e8 (ancestor of HEAD)
- FOUND: db59cddc5 (ancestor of HEAD)
- Ledger: plan_head_before `fef8f0308efa07e6731153d52670d59346e4a0ac`, plan_head_after `db59cddc5fb44c7dd0ae79f5314803dc3ded0ce7`, measured commits 3 (= frontmatter `commits: 3`)
- Coverage block: `uat.classify-coverage` → mode coverage, total 6 (D1–D6), `missing_block: false`, `errors: []`
