---
phase: 261207-hnq
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
  - app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
  - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - .planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-SUMMARY.md
autonomous: true
requirements: [261207-hnq]
estimate:
  tokens: 52000
  raw_tokens: 64000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "The Settings sheet is tool-aware (D-1): with the Watercolor tool active it shows the unchanged BrushResponsePanel (eight multipliers); with the Brush tool active it shows the Medium panel whose ten rows tune the Solid Bristle; with water / pen / lift active it renders neither panel. The outer activeModule guard stays in place so the existing source-scan pins keep their anchor."
    - "Every one of the ten Medium rows re-renders the Solid Bristle surface live: Film scale, Relief height, Shade lift, Cavity, Gloss, Paper depth and Body grain reach the surface programs as uniforms (uSolidFilmScale, uSolidReliefUnits, uSolidShadeLift, uSolidCavity, uSolidGloss, uSolidPaperDepth, uSolidBodyGrain) and Along stretch / Tip alpha low / Tip alpha high drive the sampler uniforms (uTipAlongStretch, uTipAlphaLo, uTipAlphaHi) — a slider move repaints the display on the next frame."
    - "With default tuning the render is byte-identical to the shipped look: DEFAULT_SOLID_TUNING equals the bristles.ts calibration constants (0.8 / 30 / 0.5 / 0.035 / 0.03 / 0.4 / 0.11 / 150 / 0.005 / 0.22), the neutral displayFS and displayLayerFS still declare none of the tuning uniforms, and no constant is left interpolated into the surface GLSL source."
    - "Tuned values survive brush and tool switches within the session the way the watercolor multipliers do (D-5): the aquarelleSolidTuning signal is never written by selectAquarelleTip / selectAquarellePaintTool / response-restore paths, and DEFAULT_SOLID_TUNING remains the recoverable source of truth for baking final values when the panel is removed."
    - "No other brush or render changes (D-7): the surface programs run only for brush.id === 'bristle-solid', the watercolor panel and every non-Solid rendering are byte-identical, and the live-only tuning limitation (the re-render/bake path keeps starting from DEFAULT_SOLID_TUNING this quick) is documented in the SUMMARY."
    - "Gates green from a clean checkout: `pnpm --dir packages/efx-watercolor run build` (local, uncommitted dist) then the package `check` + `vitest run`, `pnpm --dir app run typecheck`, and the full app `vitest run` all pass; each task leaves the suites it touches green."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
    - app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - .planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
      to: app/src/components/physic-paint/view/MediumSettingsPanel.tsx
      via: "tool branch inside the kept activeModule guard: aquarelleActiveTool.value === 'watercolor' mounts BrushResponsePanel, === 'brush' mounts MediumSettingsPanel, everything else returns null"
    - from: app/src/components/physic-paint/view/MediumSettingsPanel.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "each row reads aquarelleSolidTuning and commits through setAquarelleSolidTuning (clamped to SOLID_TUNING_BANDS, compare-then-write — an unchanged value never reassigns the signal)"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "applyLiveConfig (runs every rAF tick) calls engine.setSolidTuning(aquarelleSolidTuning.value); the engine setter clamps, compare-writes per key, and calls redraw() only when a value changed"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "the drawDisplay surface arm binds the seven uSolid* tuning uniforms from this.solidTuning beside uSolidGain; bindGather binds uTipAlongStretch / uTipAlphaLo / uTipAlphaHi from the same bag (alphaHi guarded to alphaLo + 1e-3)"
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/index.ts
      via: "SolidTuning, DEFAULT_SOLID_TUNING and SOLID_TUNING_BANDS export through the package root so the app imports them from '@efxlab/efx-watercolor' (resolved from the locally built dist)"
---

<objective>
Make the floating Settings sheet tool-aware and give the Brush (Medium) tool a Solid Bristle tuning panel whose ten values re-render the surface live.

Source audit:
- GOAL (quick 261207-hnq description): tool-aware Settings modal + Medium panel exposing the Solid Bristle's baked tuning constants as editable values (surface law, study sampler, paper terms), session memory like the watercolor multipliers, recoverable for a later bake — COVERED by tasks 1–3.
- REQ (261207-hnq): the ten named values, the persistence/recoverability contract, the no-change constraints, and the package-build gate — COVERED. The study's engine-less sliders (bristles, drag, viscosity, length, flow jitter, hair pitch, sweep flow, depletion) are an explicit context exclusion, not a gap — NOT planned (D-3).
- RESEARCH: no RESEARCH.md exists for this quick; the design is grounded in Skill("efx-studio-paint") (the one-law / surface-law ownership) plus direct reading of bristles.ts, shaders.ts, Engine.ts and the app seams. No open research items.
- CONTEXT: the quick-full planning context (scope, exclusions, session-memory requirement, removability, "no change to watercolor / existing brushes / modal entry point", Studio UAT script) — every item is mapped to a task or recorded as a documented limitation (D-7). No gaps.

Decision trace:
- D-1 Tool gate: `activeModule` is a single-member union (always 'watercolor'), so the real tool is `aquarelleActiveTool` ('brush' | 'watercolor' | 'water' | 'pen' | 'lift'). Keep the pinned outer `activeModule.value === 'watercolor'` guard (physicsPaintRightPanelModuleGate.test.ts anchors the nearest activeModule test before the BrushResponsePanel mount) and branch inside it on `aquarelleActiveTool`.
- D-2 Delivery mechanism: the seven display constants become uniforms on the SURFACE programs only, bound per draw from an engine tuning bag whose defaults are the current bristles.ts constants. Chosen over regenerating the GLSL source on change: no shader recompile per slider tick, the default render is the shipped math unchanged, and the neutral displayFS/displayLayerFS permutations stay untouched.
- D-3 Tuning set is exactly the ten scope values. Nothing from the engine-less study sliders is ported; adding those would be new laws, out of this quick.
- D-4 One band table: `SOLID_TUNING_BANDS` is the single source for min/max/step/precision, consumed by the panel sliders AND both clamp sites (app setter, engine setter). The two tip-alpha rows use non-overlapping bands (low ≤ 0.04, high ≥ 0.05) so the GLSL smoothstep edge order is always valid; the gather bind also guards hi ≥ lo + 1e-3.
- D-5 Session memory: `aquarelleSolidTuning` signal + clamped compare-then-write `setAquarelleSolidTuning`. No switch path writes it, so a tuned value survives brush/tool crossings exactly like the watercolor multipliers; `DEFAULT_SOLID_TUNING` is the recoverable defaults bag for the later bake.
- D-6 Live re-render: `applyLiveConfig` already runs every rAF tick; it feeds the engine each frame, and `Engine.setSolidTuning` compare-writes and calls `redraw()` (dirtyAll + schedule) only on a real change — no render loop, no per-tick repaint (efx-preact-reactivity rules 3, 6, 7).
- D-7 Scope boundary: live tuning only. Threading the bag through bake/re-render (PhysicsPaintStudio → roto play-script renderer/controller → engineAdapter options) is deliberately not done; a re-render keeps starting from DEFAULT_SOLID_TUNING until final values are baked into the constants when the panel is removed. Recorded as a documented limitation in the SUMMARY (the quick's UAT has no re-render row).
- D-8 Engine build is a local step: any engine-src change requires `pnpm --dir packages/efx-watercolor run build` before app typecheck/tests (the app resolves the package from dist; dist stays uncommitted).
- D-9 Reactivity discipline: signals only, no useState, no render-body writes, idempotent setters.

Purpose: turn the Solid Bristle's tuning into a live studio surface without touching the shipped look, the watercolor panel, or any other brush.
Output: engine tuning API + uniforms, the tool-aware Settings sheet, the Medium panel, and the updated pins.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/CLAUDE.md
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/bristles.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/shaders.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/BrushResponsePanel.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx

Load Skill("efx-studio-paint") before touching the surface law or the gather binds, and
Skill("efx-preact-reactivity") before writing the signal/setter/panel code.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Film-scale row wired end-to-end — Settings (Brush tool) → signal → engine uniform → live redraw</name>
  <files>packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/index.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/MediumSettingsPanel.tsx, app/src/components/physic-paint/view/RightPanelSettingsTab.tsx, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx</files>
  <behavior>
    Write these tests FIRST and watch them fail (RED), then implement (GREEN):
    - solidTuning.test.ts: DEFAULT_SOLID_TUNING exposes exactly the ten keys of the scope with the shipped defaults (filmScale 0.8, reliefUnits 30, shadeLift 0.5, cavity 0.035, gloss 0.03, paperDepth 0.4, bodyGrain 0.11, alongStretch 150, alphaLo 0.005, alphaHi 0.22); SOLID_TUNING_BANDS covers the same ten keys with min < default < max and the two alpha bands non-overlapping; the generated SURFACE sources declare uSolidFilmScale and solidPaint / solidSurf consume it, while the neutral displayFS and displayLayerFS still declare none of the uSolid tokens; Engine.setSolidTuning({filmScale: 1.2}) stores 1.2 and requests a redraw, a same-value call is a no-op, and an out-of-band call clamps into the band.
    - MediumSettingsPanel.test.tsx: with aquarelleActiveTool set to 'brush', RightPanelSettingsTab renders the sheet body with data-testid="right-panel-settings-tab" data-module="medium" containing MediumSettingsPanel and one Film scale row (data-testid="solid-tuning-filmScale"); the row value comes from aquarelleSolidTuning and committing a new value through the row's onChange updates the signal (clamped); with aquarelleActiveTool 'watercolor' the tab still renders BrushResponsePanel; with 'water' / 'pen' / 'lift' it renders neither.
  </behavior>
  <action>
    This tracer deliberately spans one file per layer (engine constants, shader text, engine core, package barrel, app state, panel, tab, canvas wiring) — it is the thinnest vertical slice, not a prototype; wire ONLY filmScale.
    Engine package: in bristles.ts add the SolidTuning interface (the ten numeric keys), DEFAULT_SOLID_TUNING built from the existing SOLID_* exports plus a new SOLID_ALONG_STRETCH = 150, and SOLID_TUNING_BANDS (filmScale 0.2–2 / step 0.01 / precision 2, reliefUnits 5–60 / 1 / 0, shadeLift 0–1.2 / 0.01 / 2, cavity 0–0.15 / 0.005 / 3, gloss 0–0.15 / 0.005 / 3, paperDepth 0–1 / 0.01 / 2, bodyGrain 0–0.5 / 0.01 / 2, alongStretch 20–400 / 5 / 0, alphaLo 0.001–0.04 / 0.001 / 3, alphaHi 0.05–0.5 / 0.005 / 3). In shaders.ts add a uSolidFilmScale declaration to the surface-only surfaceUniforms fragment and replace ONLY the film-scale interpolation in solidPaint and the `float h` line of solidSurf with the uniform (the other constants stay interpolated until task 2). In Engine.ts add a private solidTuning bag initialised from DEFAULT_SOLID_TUNING, a setSolidTuning(partial) that clamps each provided key to SOLID_TUNING_BANDS with a finite guard, compare-then-writes per key, and calls this.redraw() only when at least one value changed (redraw is dirtyAll + schedule — the display repaints next frame; a 60 fps caller with an unchanged bag must never repaint), and bind uSolidFilmScale in the drawDisplay surface arm beside the existing uSolidGain bind. Export SolidTuning, DEFAULT_SOLID_TUNING and SOLID_TUNING_BANDS from src/playground/index.ts so the package root carries them (src/index.ts already re-exports the playground barrel; the app resolves them from the locally built dist).
    App: in aquarelleRecordState.ts add `aquarelleSolidTuning` (signal initialised from DEFAULT_SOLID_TUNING) and `setAquarelleSolidTuning(partial)` that clamps to SOLID_TUNING_BANDS, ignores non-finite values, and only assigns a fresh object when a key actually changes (compare-then-write — never bump on a no-op); import the type/defaults/bands from '@efxlab/efx-watercolor'. Create MediumSettingsPanel.tsx mirroring BrushResponsePanel's idiom (physics-paint-option-row wrapper + SliderStepper studioBar with label/value/onChange/step/min/max/precision/ariaLabel fed from SOLID_TUNING_BANDS): container data-testid="medium-settings-panel", a RuleSectionHeader ("Surface law", the same shared component AquarelleGlobalsPanel uses) and the single Film scale row (data-testid wrapper solid-tuning-filmScale) committing through setAquarelleSolidTuning. Make RightPanelSettingsTab tool-aware per D-1: keep the `activeModule.value === 'watercolor'` guard wrapping both branches, then `aquarelleActiveTool.value === 'watercolor'` → the existing BrushResponsePanel block (unchanged testids), `aquarelleActiveTool.value === 'brush'` → data-testid="right-panel-settings-tab" data-module="medium" containing MediumSettingsPanel, else fall through to null; update the header comment to describe the tool-aware contract. In AquarelleCanvasLayer.tsx call engine.setSolidTuning(aquarelleSolidTuning.value) inside applyLiveConfig beside engine.setParams (it already runs every rAF tick; the engine setter is the compare gate).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/MediumSettingsPanel.test.tsx src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/panelSplitShell.test.tsx</automated>
    Count gates (comment lines filtered; run against the tree): `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep -c "glslFloat(SOLID_FILM_SCALE)"` [HEAD=2 EXPECT==0]; `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "uSolidFilmScale"` [HEAD=0 EXPECT>=1]. Baselines at HEAD (measured): the two carried engine pin files pass (55 tests); the app module-gate + panelSplitShell + settings modal suites pass (34 tests).
  </verify>
  <done>A Brush-tool Settings sheet shows the Medium panel with a working Film scale row; moving it changes the Solid Bristle surface on the next frame; the Watercolor tool branch and the water/pen/lift null arm behave per D-1; defaults reproduce the shipped film scale exactly (constant interpolation count is 0 in shaders.ts); the package builds and the app typecheck reads the fresh dist; the touched suites are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Expand the tuning to all ten values — six more surface uniforms, three sampler binds, engine pins updated</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/engineTipIdentity.test.ts</files>
  <precondition>The app resolves @efxlab/efx-watercolor from its local dist — task 1's done state ran `pnpm --dir packages/efx-watercolor run build`; re-run it if SolidTuning is not resolvable from the package root.</precondition>
  <reversibility rating="reversible">Additive uniform plumbing with defaults equal to the shipped constants; no document format, persistence key or new shader permutation, and the neutral display permutations stay byte-identical.</reversibility>
  <behavior>
    Extend the RED tests before the implementation:
    - solidTuning.test.ts: the surface sources declare uSolidReliefUnits, uSolidShadeLift, uSolidCavity, uSolidGloss, uSolidPaperDepth and uSolidBodyGrain and consume them where the constants were interpolated; the surface gather declares the stretch/alpha uniforms and bindGather binds them from the tuning bag (alphaHi binder guards hi >= lo + 1e-3); DEFAULT_SOLID_TUNING still equals every bristles.ts constant (including the new along-stretch default 150); the neutral displayFS / displayLayerFS and the non-surface gathers still declare none of the tuning uniforms.
    - After the implementation, the updated solidMarker.test.ts and engineTipIdentity.test.ts pins describe the uniforms and the tuning-driven binds and pass.
  </behavior>
  <action>
    In shaders.ts swap the remaining six display interpolations to uniforms exactly where they sit today: uSolidReliefUnits in solidPaint and the solidSurf return, uSolidPaperDepth and uSolidBodyGrain in the solidSurf buried-tooth term, uSolidShadeLift and uSolidCavity in the studyShade pair, uSolidGloss in the glint term; declare all six in the surfaceUniforms fragment beside uSolidFilmScale. Keep the hybrid clamp constants and every other interpolation untouched. In Engine.ts bind the six new uniforms in the drawDisplay surface arm beside uSolidFilmScale, sourcing every value from this.solidTuning; in bindGather bind uTipAlongStretch from the bag's alongStretch (remove the local TIP_ALONG_STRETCH constant — its default now lives in DEFAULT_SOLID_TUNING), uTipAlphaLo from alphaLo, and uTipAlphaHi from the guarded max of alphaHi and alphaLo + 1e-3; drop the now-unused two alpha-constant imports. Update the calibration-delivery header comments in bristles.ts and shaders.ts to state the new rule: the display calibration ships as surface-program uniforms whose defaults are these exported constants; the neutral programs still declare none. Update the carried pins to the new delivery (the surface token list literals read the uniform names; the "bakes the display calibration into the generated text" case becomes a defaults-equal-the-constants plus uniforms-declared pin; the alpha bind pins and the Engine import-list pins match the tuning-driven binds; engineTipIdentity's stretch bind pin matches the bag-driven bind) — do not weaken any neutral-identity pin.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/engineTipIdentity.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build</automated>
    Count gates (comment lines filtered): `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep -cE "glslFloat\(SOLID_(FILM_SCALE|RELIEF_UNITS|PAPER_DEPTH|BODY_GRAIN|SHADE_LIFT|CAVITY|GLOSS)\)"` [HEAD=6 EXPECT==0]; `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -cE "SOLID_TIP_ALPHA_(LO|HI)"` [HEAD=4 EXPECT==0].
  </verify>
  <done>All ten tuning values are delivered as uniforms/binds driven by the engine bag; the surface GLSL contains zero interpolated calibration constants; the neutral permutations and non-surface gathers declare none of the tuning uniforms; the updated pins pass; the package still builds and typechecks, leaving a fresh dist for the app.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Complete the three-section panel, pin the tool gate and session memory, run the full gates</name>
  <files>app/src/components/physic-paint/view/MediumSettingsPanel.tsx, app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx, app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts</files>
  <behavior>
    Extend the tests before the implementation:
    - MediumSettingsPanel.test.tsx: the panel renders exactly three RuleSectionHeader sections — "Surface law" (Film scale, Relief height, Shade lift, Cavity, Gloss), "Study sampler" (Along stretch, Tip alpha low, Tip alpha high), "Paper terms" (Paper depth, Body grain) — ten rows total, each with data-testid solid-tuning-<key> and min/max/step matching SOLID_TUNING_BANDS; editing any row commits the clamped value into aquarelleSolidTuning and a same-value commit leaves the signal object identity unchanged; the Watercolor tool still shows BrushResponsePanel, water / pen / lift show neither.
    - physicsPaintRightPanelModuleGate.test.ts (existing stripComments source-scan idiom): RightPanelSettingsTab keeps the activeModule watercolor guard wrapping BrushResponsePanel AND branches exactly on aquarelleActiveTool — 'watercolor' → BrushResponsePanel, 'brush' → MediumSettingsPanel, none of the other members mount anything; the nearest activeModule test before the BrushResponsePanel mount stays the watercolor branch.
    - solidTuning.test.ts: session memory — seed a non-default tuning value, drive selectAquarellePaintTool across watercolor/brush (or a tip crossing) and back, and assert aquarelleSolidTuning is unchanged.
  </behavior>
  <action>
    Complete MediumSettingsPanel.tsx to the full ten-row layout per the behavior block, still reading bands from SOLID_TUNING_BANDS and committing through setAquarelleSolidTuning (live onChange, mirroring BrushResponsePanel's studioBar SliderStepper idiom and RuleSectionHeader headings; sentence-case labels). Extend the module-gate source-scan pins in the existing expectMountsBehindWatercolorGate idiom without weakening the BrushResponsePanel pin. Add the session-memory pin. Then run the full gates: package build (already fresh from task 2 — rebuild only if engine src changed) and package check, the full engine suite, app typecheck, and the full app vitest run, including the modal/shell pins that must stay untouched (physicsPaintSettingsModal, panelSplitShell). Record in the SUMMARY: the ten-value table with defaults, the D-7 live-only limitation (re-render keeps DEFAULT_SOLID_TUNING until values are baked), the bake-into-defaults recovery note, and the four Studio UAT rows left pending for the artist (Watercolor Settings unchanged; Brush Settings shows the Medium panel; a Surface row re-renders the Solid Bristle live; values survive a response/tool switch and return).
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/MediumSettingsPanel.test.tsx src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/panelSplitShell.test.tsx src/components/physic-paint/view/physicsPaintSettingsModal.test.ts && pnpm --dir app exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run</automated>
    [HEAD baseline: the app settings-related trio passes (34 tests) and the carried engine pins pass (55 tests); both must stay green.]
  </verify>
  <done>The Medium panel carries all ten rows in its three sections with the single band table; the tool-aware branch and the water/pen/lift null arm are pinned by source scan; a tuned value survives tool/response crossings; the full engine and app suites, app typecheck and the package check are green; the SUMMARY documents the values, the live-only limitation and the pending UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| UI slider → engine shader uniforms | User-controlled numeric values cross into GPU program state |
| app (rAF loop) → Engine.setSolidTuning | A per-frame caller repeatedly proposes tuning values |
| Settings sheet → tool surfaces | A tool-gate branch decides which panel is exposed |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-hnq-01 | Tampering | Engine.setSolidTuning / SOLID_TUNING_BANDS | low | mitigate | Every value is finite-guarded and clamped to SOLID_TUNING_BANDS in BOTH the app setter and the engine setter; the gather bind guards alphaHi >= alphaLo + 1e-3 so the GLSL smoothstep edges stay ordered; NaN/Infinity can never reach a uniform. |
| T-261207-hnq-02 | Denial of service | applyLiveConfig → setSolidTuning (60 fps) | medium | mitigate | Compare-then-write per key with no allocation on the no-op path; redraw() (dirtyAll + schedule) fires only when a value actually changed — an idle frame never repaints, satisfying the no-render-loop rule. |
| T-261207-hnq-03 | Tampering | RightPanelSettingsTab tool gate | low | mitigate | Source-scan pins keep the activeModule guard around BrushResponsePanel and require the aquarelleActiveTool branch; the tuning uniforms are only bound/read by the brush-strict surface programs, so no non-Solid brush can receive them. |
| T-261207-hnq-04 | Information disclosure | aquarelleSolidTuning persistence | low | accept | The tuning is a session-only signal — never written to documents, settings stores or captured files, so there is no persistence surface to disclose. |
| T-261207-hnq-SC | Tampering | package installs | low | accept | This quick installs no packages; it only adds code to already-pinned workspace dependencies (no package-legitimacy gate required). |
</threat_model>

<verification>
Run from the repository root, in this order (the engine build is local and uncommitted; the app resolves the package from dist):

1. `pnpm --dir packages/efx-watercolor run build`
2. `pnpm --dir packages/efx-watercolor run check`
3. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite)
4. `pnpm --dir app run typecheck`
5. `pnpm --dir app exec vitest run` (full app suite, watch mode never — `vitest run` only)

Focused regression set if the full run is interrupted: solidTuning.test.ts, solidMarker.test.ts, engineTipIdentity.test.ts, MediumSettingsPanel.test.tsx, physicsPaintRightPanelModuleGate.test.ts, panelSplitShell.test.tsx, physicsPaintSettingsModal.test.ts.

Grep gates (comment-filtered, with HEAD baselines): shaders.ts interpolated-calibration count [HEAD=6 EXPECT==0]; Engine.ts alpha-constant references [HEAD=4 EXPECT==0]; Engine.ts uSolidFilmScale references [HEAD=0 EXPECT>=1].
</verification>

<success_criteria>
- The Settings sheet is tool-aware: Watercolor shows the unchanged BrushResponsePanel; Brush shows the Medium panel with the ten Solid Bristle tuning rows; water / pen / lift show nothing.
- Every row re-renders the Solid Bristle surface live; defaults reproduce the shipped look exactly (no interpolated calibration constants remain, neutral programs untouched).
- Values persist across brush/tool switches (session memory) and DEFAULT_SOLID_TUNING is the recoverable defaults bag for the later bake.
- The watercolor panel, the modal entry point, and every other brush render are unchanged.
- Full engine + app suites, app typecheck and the package check are green after a local package build.
- SUMMARY records the value table, the live-only limitation, and the four pending Studio UAT rows.
</success_criteria>

<output>
Create `.planning/quick/261207-hnq-v2-2-0-in-milestone-tool-aware-settings-/261207-hnq-SUMMARY.md` when done
</output>
