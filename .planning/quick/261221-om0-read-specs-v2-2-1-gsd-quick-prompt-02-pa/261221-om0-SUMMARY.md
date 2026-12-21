---
phase: 261221-om0
plan: 01
subsystem: paint-engine
tags: [tooth-gate, normalized-film, paper-grain, toothVisibility, TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, uToothFilmRef, paperColourVis, tooth-burial-probe, skill-docs]

# Dependency graph
requires:
  - phase: 261220-gs6
    provides: thickness-gated display tooth law (toothGate / toothVisibility raw TOOTH_BURIAL_THICKNESS 0.008, ONE TOOTH_GATE_GLSL interpolated only in displaySource via toothHelpers, reliefTooth + solidSurf tooth term, pure deposits)
provides:
  - "Normalized medium-film tooth gate (toothGate.ts): film = thickness / MEDIUM_FILM_REFERENCE[responseId]; toothVisibility(thickness, filmRef = 0) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)); TOOTH_BURIAL_FRACTION = 0.5 (full tooth at film 0, exactly 0 at film >= 0.5); MEDIUM_FILM_REFERENCE frozen table of the 8 Medium surface responses calibrated on the probe reliefPeak; filmReferenceFor(responseId) (finite > 0 else 0)"
  - "GLSL normalized branch + uniform float uToothFilmRef in TOOTH_GATE_GLSL before the unchanged legacy raw TOOTH_BURIAL_THICKNESS 0.008 return; Engine.setBrush stores toothFilmRef = filmReferenceFor(b.id); Engine.drawDisplay binds uToothFilmRef on every display draw (0 = legacy raw gate)"
  - "Colour-channel tooth gate: paperColourVis(paper, base, vis) scales the uTexture lit-relief / mottle / fleck terms by uTexture * vis; displaySource paper line calls paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(reliefAt(uv))); paperColour(paper, base) delegates at vis 1.0 so paperSwatchFS / paperSheetFS stay byte-identical"
  - "Probe scene tooth-burial (medium-engine, sheet 1024, default brush bristle-solid): landing-bag filmDistribution.reliefPeak, paper-seed toggle emboss proof (buried interior 0 differing bytes, thin rim differs), four decal-relief colour bands (bare/thin differ, half/thick identical), legacy fallback rows (round, filmRef 0)"
  - "Calibrated MEDIUM_FILM_REFERENCE (all 8 responses within 5 % of measured reliefPeak); skill docs updated (efx-paint-decal-relief, efx-paint-emboss-light, efx-studio-paint, efx-paint-solid-bristle references); 7 live UAT rows left PENDING for the artist"
affects: [efx-paint-decal-relief, efx-paint-emboss-light, efx-studio-paint, efx-paint-solid-bristle, toothGate, shaders, Engine, medium-engine probe]

# Actuals (#2632) — chars/4 over the realized diff (108,554 chars / 4 = 27,138; same scale as the plan's estimate.tokens 50000)
actuals:
  tokens: 27138
  tasks: 3
  commits: 3
commits: 3
plan_head_before: ee17f9a02ad09f0d83a7948c49217d2e0f901dec
plan_head_after: 47c096861152ab7efcdade1f25f3c435e61bb6c5

tech-stack:
  added: []
  patterns:
    - "Frozen per-response constant table (MEDIUM_FILM_REFERENCE, Object.freeze Readonly<Record<string, number>>) as a response-constant — NOT a canonical param or UI row; filmReferenceFor fails closed to 0 (legacy raw gate) for any unknown / non-finite / non-positive id"
    - "ADDITIVE uniform on an existing interpolated shader snippet (uToothFilmRef float — never a sampler; the 16-texture-unit display budget 11/15/12/16 is unchanged); the normalized branch sits BEFORE the untouched legacy return so filmRef 0 reproduces today's gate byte-for-byte"
    - "Colour gate as a parameterised body: paperColourVis(paper, base, vis) with paperColour delegating at vis 1.0 — swatch/sheet callers stay byte-identical; displaySource passes toothVisibility(reliefAt(uv))"
    - "Probe calibration from the real engine's canonical Studio landing bag (toothBurialParams returns canonical UI rows so engineAdapter.configure maps ONCE — an already-mapped bag would be double-mapped); calibration guard asserted from the evidence JSON, not from source literals"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md

key-decisions:
  - "The normalized film law: film = thickness / MEDIUM_FILM_REFERENCE[responseId] (1 = a full film of the medium), toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)), TOOTH_BURIAL_FRACTION = 0.5 — full tooth at film 0, exactly 0 at film >= 0.5"
  - "MEDIUM_FILM_REFERENCE is a frozen response-constant table (8 Medium surface responses, no canonical param / no UI row); calibrated from the probe's measured landing-bag filmDistribution.reliefPeak, round4 within the 5 % guard; responses without an entry (Pen 1B, watercolor, unknown) keep the legacy raw TOOTH_BURIAL_THICKNESS 0.008 gate (filmRef 0)"
  - "One scalar uToothFilmRef follows the current/last brush (setBrush -> filmReferenceFor(b.id)), same model as uSolidLive — a mixed-response sheet reads the last brush's reference (documented limit)"
  - "The probe calibration stroke must send the CANONICAL Studio bag (toothBurialParams returns canonical, engineAdapter.configure applies toEngineParams once): the true landing bag gives bristle-solid reliefPeak 0.0293 (not the plan-noted ~0.0095 seed); all 8 table entries are the measured reliefPeak rounded to 4 decimals within 5 %"
  - "bristle-fiber-soft's landing preset bag carries Emboss 0 (non-solid surface responses deposit P.emboss * amount, so zero thickness) — its reference is measured at the UI row-1 emboss (emboss || 1 in the probe helper), per the plan's anticipated measure"
  - "Colour gate keeps the paper TINT base — only the uTexture lit-relief / mottle / fleck modulation is scaled by toothVisibility; thick paint reads as pure paint, thin sketched edges lift the tooth automatically (local film -> 0 at the footprint rim)"
  - "No deposit change (reliefFS / decalReliefFS stay pure thickness), no new sampler (budget 11/15/12/16), display-only law (live = committed = re-render)"

patterns-established:
  - "Per-response film reference table calibrated from a probe scene's own measured peak (evidence JSON read + 5 % guard assertion), calibrated values recorded in the frozen TS constant and in skill docs"
  - "Normalized gate branch before the legacy raw return: omitted / 0 / non-finite / negative filmRef reproduces the previous law byte-for-byte; filmReferenceFor never returns a positive fallback"
  - "Probe proof pair: paper-seed toggle on exportCanvas('reliefShade') (mode 5) for the emboss arm; exportCanvas('paper', true|false) on depositDecalRelief bands for the colour channel; legacy fallback rows via the round brush (filmRef 0)"

requirements-completed: [om0-01, om0-02, om0-03, om0-04]

coverage:
  - id: D1
    description: "Normalized film tooth gate TS twin (toothGate.ts: TOOTH_BURIAL_FRACTION 0.5, MEDIUM_FILM_REFERENCE 8 calibrated references, filmReferenceFor, toothVisibility(thickness, filmRef = 0) with legacy raw 0.008 fallback, non-finite fail-closed) + unit pins"
    requirement: om0-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts (17 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "GLSL normalized branch + uniform float uToothFilmRef in TOOTH_GATE_GLSL (before the legacy return), paperColourVis colour gate with paperColour delegate at 1.0, displaySource paper line gated by toothVisibility(reliefAt(uv)), Engine.setBrush/drawDisplay wire, source pins"
    requirement: om0-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/scattering.test.ts src/playground/solidMarker.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts (184 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Probe scene tooth-burial (landing-bag filmDistribution.reliefPeak, seed-toggle emboss proof, colour bands, legacy fallback rows) + 8-response MEDIUM_FILM_REFERENCE calibration within 5 % + harness registration tests"
    requirement: om0-03
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial + plan assertion script ('tooth-burial assertions OK')"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts (239 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs updated to the normalized film law, colour gate, uToothFilmRef and documented limits; full gate matrix run (build, check, package vitest, app tsc, probe assertions, neutral-identity PASS, 8-response calibration re-run)"
    requirement: om0-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run (67 files, 1658 passed, 8 skipped) && pnpm --dir app exec tsc --noEmit (all green)"
        status: pass
      - kind: other
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity ('RESULT: PASS — all 12 fields equal')"
        status: pass
    human_judgment: false
  - id: D5
    description: "The 7 live UAT rows on the artist's screen (thin wash, thick impasto, feathered edge, pressure ramp, bare paper, watercolor, leave/reopen re-render)"
    verification: []
    human_judgment: true
    rationale: "Paper-grain look is an artist visual judgment on the Studio live / committed / re-render surfaces — cannot be automated; rows stay PENDING until the artist's live UAT."

# Metrics
duration: 23min
completed: 2026-12-21
status: complete
uat: failed
reverted: d74ef96fb
---

# Phase 261221-om0 Plan 01: normalized film tooth burial — Summary

**Normalized medium-film paper-tooth burial at half film (`TOOTH_BURIAL_FRACTION` 0.5) with a calibrated 8-response `MEDIUM_FILM_REFERENCE` table, the `paperColourVis` colour-channel gate, the `uToothFilmRef` Engine bind and tooth-burial probe evidence**

## Performance

- **Duration:** 23 min
- **Started:** 2026-12-21T18:35:19+01:00 (plan committed at HEAD ee17f9a02)
- **Completed:** 2026-12-21T18:58:35+01:00 (UTC 17:58:35Z)
- **Tasks:** 3 completed
- **Files modified:** 17 (11 package/probe files + 6 skill docs)

## Accomplishments

- The paper tooth is now gated by the normalized medium film: `film = thickness / MEDIUM_FILM_REFERENCE[responseId]`, `toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))`, `TOOTH_BURIAL_FRACTION = 0.5` — full tooth at film 0 (bare paper), exactly 0 at film ≥ 0.5 (half a full film buries the grain). Responses without an entry (Pen 1B, watercolor, unknown) keep the legacy raw `TOOTH_BURIAL_THICKNESS` 0.008 gate; watercolor untouched.
- `MEDIUM_FILM_REFERENCE` — frozen per-response constant table of the eight Medium surface responses, calibrated on the probe scene `tooth-burial`'s measured landing-bag `filmDistribution.reliefPeak` (all eight within 5 %, max error 0.577 %).
- `TOOTH_GATE_GLSL` declares `uniform float uToothFilmRef` and the normalized branch `toothGate(clamp(thickness / uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0))` before the unchanged legacy return. `Engine.setBrush` sets `this.toothFilmRef = filmReferenceFor(b.id)`; `Engine.drawDisplay` binds `uToothFilmRef` beside `uFlat`. Both emboss arms (`reliefTooth`, `solidSurf`'s tooth term) read the one `toothVisibility`.
- The colour channel follows the same gate: `paperColourVis(paper, base, vis)` scales the `uTexture` lit-relief / mottle / fleck terms by `uTexture * vis`; `displaySource` calls it with `toothVisibility(reliefAt(uv))`; `paperColour(paper, base)` delegates `return paperColourVis(paper, base, 1.0);` so `paperSwatchFS` / `paperSheetFS` stay byte-identical. The paper TINT base stays; thick paint reads as pure paint; a thin feathered edge lifts the tooth automatically.
- Probe scene `tooth-burial` (sheet 1024) records the per-response film distribution, an emboss proof on a real landing-bag stroke (paper-seed toggle: buried interior 0 differing bytes, thin rim differs), a colour proof on four `depositDecalRelief` bands (bare/thin differ, half/thick identical), and legacy fallback rows (`round`, filmRef 0).
- No deposit change (`reliefFS` / `decalReliefFS` stay pure thickness), no new canonical param / UI row, no new sampler (16-texture-unit budget 11/15/12/16 unchanged), display-only law (live = committed = re-render).

## Task Commits

Each task was committed atomically on `gsd/phase-67-decal-relief-paper-grain`:

1. **Task 1: Normalized film tooth gate end-to-end — TS twin, GLSL uniform, colour gate, Engine wire** - `f56e12fe7` (feat)
2. **Task 2: tooth-burial probe scene + MEDIUM_FILM_REFERENCE calibration** - `85c436e58` (feat)
3. **Task 3: skill docs — normalized film tooth burial, colour gate, documented limits** - `47c096861` (feat)

**Plan metadata (docs commit):** not made here — orchestrator Step 8 commits the quick docs artifacts (PLAN.md already at ee17f9a02; `261221-om0-SUMMARY.md` and `deferred-items.md` left uncommitted).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `TOOTH_BURIAL_FRACTION` 0.5, `MEDIUM_FILM_REFERENCE` (8 calibrated references), `filmReferenceFor`, normalized `toothVisibility(thickness, filmRef = 0)` with legacy raw fallback; non-finite fails closed
- `packages/efx-watercolor/src/playground/toothGate.test.ts` — normalized law pins (table at film 0 → 1, half → 0, ≥ film → 0), legacy fallback (omitted / 0 / NaN / negative filmRef), fail-closed, 8-id table shape, `filmReferenceFor`
- `packages/efx-watercolor/src/playground/shaders.ts` — `TOOTH_GATE_GLSL` `uToothFilmRef` uniform + normalized branch; `paperColourVis` (`tex = uTexture * vis`) + `paperColour` delegate at 1.0; `displaySource` paper line gated by `toothVisibility(${reliefAt('uv')})`
- `packages/efx-watercolor/src/playground/Engine.ts` — `toothFilmRef` field; `setBrush` reads `filmReferenceFor(b.id)`; `drawDisplay` binds `uToothFilmRef`
- `packages/efx-watercolor/src/playground/relief.test.ts`, `scattering.test.ts`, `solidMarker.test.ts` — source pins (gate body, `paperColourVis` / paper line / Engine bind, displayFS literal, relief-read count 5 → 6)
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `tooth-burial` scene (`toothBurialParams` canonical landing bag, `toothBurialReport`, `filmDistribution`, emboss seed-toggle proof, `TOOTH_BURIAL_BANDS` colour rows, `TOOTH_BURIAL_FALLBACK_BANDS`)
- `packages/efx-watercolor/probe/medium-engine/run.mjs`, `compare.mjs`, `harness.test.ts` — gate/scenario registration, default brush `bristle-solid`, sheet 1024, compare bristle predicate, harness registration tests (239 green)
- `.claude/skills/efx-paint-decal-relief/SKILL.md`, `references/decal-relief.md` — normalized film law, 8-row calibrated table, colour gate, documented limits, seams/files, probe gates
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — thickness-gated paragraph → normalized film + `uToothFilmRef` + both emboss arms + colour gate; gate bullet
- `.claude/skills/efx-studio-paint/SKILL.md` — core-law Paper tooth bullet, debugging discipline item 8, skill family row, common gates
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md`, `solid-tuning.md` — stale raw-burial wording updated to normalized film

## Calibrated `MEDIUM_FILM_REFERENCE` (probe `tooth-burial`, landing-bag `reliefPeak`)

| response | reference | measured reliefPeak | error |
| --- | --- | --- | --- |
| bristle-round | 0.05 | 0.050048828125 | 0.098 % |
| bristle-acrylic | 0.0246 | 0.02459716796875 | 0.012 % |
| bristle-impasto-soft | 0.0959 | 0.095947265625 | 0.049 % |
| bristle-impasto-hard | 0.0813 | 0.081298828125 | 0.001 % |
| bristle-chalk | 0.0499 | 0.049896240234375 | 0.008 % |
| bristle-fiber-soft | 0.006 | 0.00603485107421875 | 0.577 % |
| bristle-solid | 0.0293 | 0.0293426513671875 | 0.145 % |
| bristle-solid-paint | 0.0293 | 0.0293121337890625 | 0.041 % |

Re-run at Task 3 confirmed all eight within the 5 % guard (`ALL 8 CALIBRATION CONFIRMED`).
bristle-fiber-soft is measured at the UI row-1 emboss because its landing preset bag carries Emboss 0 and deposits no thickness.

## Probe evidence — default run (`bristle-solid`, sheet 1024)

- `filmRef` 0.0293, `burialRaw` 0.01465 (`filmRef * 0.5`)
- `filmDistribution`: `reliefPeak` 0.0293426513671875, `medianFilm` 0.01285552978515625, `filmP90` 0.02337646484375, `filmP99` 0.026519775390625, `coveredTexels` 260274
- Emboss proof (paper-seed toggle on `exportCanvas('reliefShade')`, seeds 0.021141508361324668 → 1.0211415083613247): `buriedInteriorTexels` 98326 / `buriedInteriorDifferingBytes` **0**; `thinRimTexels` 102705 / `thinRimDifferingBytes` **94916**
- Colour proof (`exportCanvas('paper', true)` vs `('paper', false)`, decal-relief bands):

| band | thickness | tooth | differingBytes | maxAbsDelta | texels |
| --- | --- | --- | --- | --- | --- |
| bare | 0 | 1 | 201255 | 19 | 73954 |
| thin | 0.00293 | 0.896 | 200104 | 17 | 73954 |
| half | 0.01465 | 0 | 0 | 0 | 74672 |
| thick | 0.0293 | 0 | 0 | 0 | 73954 |

- Legacy fallback (`fallbackFilmRef` 0, `round` brush):

| row | thickness | tooth | differingBytes | maxAbsDelta | texels |
| --- | --- | --- | --- | --- | --- |
| legacy-thin | 0.004 | 0.5 | 183331 | 9 | 73954 |
| legacy-buried | 0.008 | 0 | 0 | 0 | 73954 |

## Documented limits

- The app `paperPass` (`app/src/lib/paperPass.ts`, the editor flattened raster valley/peak tile) cannot read the thickness field — the Studio live display is the contract; the watercolor sheet is skipped by `shouldApplyPaperPass` (no code change).
- One scalar `uToothFilmRef` follows the current/last brush (`setBrush` → `filmReferenceFor(b.id)`): a sheet mixing responses uses the last brush's reference for every texel (same model as `uSolidLive`).
- The surface study `paperTint` `solidTooth(uv)` term (3.5 % paper tint at the paint's foot) is not part of `paperColour`'s texture multiply and stays ungated — residual, revisit only on artist UAT.

## Gate results (Task 3 full matrix)

- `pnpm --dir packages/efx-watercolor run build` — green (ESM + DTS)
- `pnpm --dir packages/efx-watercolor run check` (`tsc --noEmit`) — green
- `pnpm --dir packages/efx-watercolor exec vitest run` — 67 files, **1658 passed**, 8 skipped, 0 failed
- Focused tooth-gate pins (`toothGate`, `relief`, `scattering`, `solidMarker`, `decalNormal`, `decalRelief`) — 6 files, 201 passed
- `pnpm --dir app exec tsc --noEmit` — green
- `pnpm --dir app exec vitest run` — 524 passed | 2 failed files (2 skipped), 11251 passed | 9 failed | 1 skipped | 96 todo. The 9 failures are **pre-existing and unrelated** to this quick (our diff is entirely `packages/efx-watercolor/**` + `.claude/skills/**`): `PhysicsPaintReferenceGhost.test.ts` (8, `scratchCtx.getImageData is not a function` — test stub lacks the graded scratch-canvas methods) and `projectIoFailureDialog.test.ts` (1, `autoSave.ts` latch source-pin count 1 vs 2). Logged in `deferred-items.md`, not fixed (scope boundary)
- Tooth-burial probe + plan assertion script — `tooth-burial assertions OK` (verdict, filmRef, calibrated ≤ 5 %, emboss buried 0 / thin rim > 0, 4 colour rows, 2 fallback rows)
- 8-response calibration re-run — all 8 within 5 % (`ALL 8 CALIBRATION CONFIRMED`)
- Neutral-identity run + `compare.mjs neutral-identity` — `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)`

## Pending LIVE UAT rows (NOT DONE — awaiting the artist's live UAT)

_Automated evidence above is green, but every row below stays **PENDING** until the artist verifies it live in the Studio. Do not mark them done before that._

| # | Scenario | Expected | Surface | Status |
| --- | --- | --- | --- | --- |
| 1 | Thin wash / light single stroke | the paper grain shows as today | Studio live during stroke + after settle | PENDING |
| 2 | Thick impasto (stacked strokes, knife-like) | NO paper grain — neither in the emboss shading nor in the colour; pure paint | Studio live + committed + re-render | PENDING |
| 3 | A thick stroke's feathered / sketched edge | the grain returns on the thin edge | Studio live during stroke | PENDING |
| 4 | A pressure ramp thin → thick | the grain fades out and is gone at ~ half film | Studio live during stroke | PENDING |
| 5 | Bare paper | full tooth, unchanged | Studio live + export | PENDING |
| 6 | Watercolor | unchanged | Studio live | PENDING |
| 7 | Leave/reopen + forced re-render | live = committed = export | re-render after reopen | PENDING |

## Decisions Made

- The normalized film law and its 0.5 burial fraction; `MEDIUM_FILM_REFERENCE` as a frozen response-constant table (not a UI row) calibrated from the probe reliefPeak within the 5 % guard.
- Legacy raw `TOOTH_BURIAL_THICKNESS` 0.008 preserved byte-for-byte for filmRef 0 (Pen 1B, watercolor, unknown ids).
- Colour gate as `paperColourVis(..., vis)` with `paperColour` delegating at 1.0 (swatch/sheet identity).
- Probe calibration uses the canonical Studio landing bag (single adapter map) — see Deviations 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `toothBurialParams` returns the canonical Studio bag (no `toEngineParams`)**
- **Found during:** Task 2 (tooth-burial probe scene)
- **Issue:** The plan said to mirror `solidLandingParams` (which returns `toEngineParams(canonical)`). But the probe's `makeStroke` → `paramsBag(entry)` passes `entry.params` verbatim into `toStudioStroke`, and `engineAdapter.configure()` calls `engine.setParams(toEngineParams(payload.params))` — an already-mapped bag was double-mapped and dropped the surface gain 100× below Studio, making the whole emboss proof zero-diff (`thinRimDifferingBytes === 0`).
- **Fix:** `toothBurialParams` returns the canonical (UI-rows) bag directly — the exact shape the Studio records — so the adapter maps it once. The measured bristle-solid landing-bag `reliefPeak` is 0.0293 (the plan's noted ~0.0095 seed was from the double-mapped/solid film estimate).
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** default tooth-burial run + assertion script → `tooth-burial assertions OK`; all 8 responses calibrated
- **Committed in:** `85c436e58` (Task 2 commit)

**2. [Rule 1 - Bug] classifier y-taps used flat offsets instead of row strides**
- **Found during:** Task 2 (emboss buried-interior check)
- **Issue:** The eight `solidSurf` study taps indexed the vertical neighbours as `thickness[row ± 2 + x]` (same row) instead of `thickness[row ± 2 * sheet + x]` / `thickness[row ± sheet + x]`, so the buried/thin classification was wrong (`buriedInteriorDifferingBytes` 3086, must be 0).
- **Fix:** corrected the four vertical taps to row strides.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** `buriedInteriorDifferingBytes` 0, `thinRimDifferingBytes` > 0 on every response
- **Committed in:** `85c436e58` (Task 2 commit)

**3. [Rule 2 - Missing Critical] fiber-soft landing bag carries Emboss 0 — probe fallback to row-1 emboss**
- **Found during:** Task 2 (calibration loop)
- **Issue:** `bristle-fiber-soft` preset landing bag carries `emboss: 0`; for non-solid surface responses `reliefAmount = P.emboss * amount * …` → zero thickness deposit (`reliefPeak` 0, `coveredTexels` 0) — nothing to calibrate.
- **Fix:** `emboss: preset.defaults?.emboss || 1` in `toothBurialParams` (the plan anticipated "bristle-fiber-soft is measured at the row-1 emboss because its landing bag carries Emboss 0 and deposits no thickness"); every positive preset default passes unchanged. Re-run: `reliefPeak` 0.00603485107421875.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** fiber-soft calibrated (ref 0.006, err 0.577 %) + assertion script OK
- **Committed in:** `85c436e58` (Task 2 commit)

**4. [Rule 2 - Missing Critical] `solidMarker.test.ts` relief-read count pin 5 → 6**
- **Found during:** Task 1 (paper colour gate adds one `reliefAt('uv')` read in displaySource)
- **Issue:** The `solidMarker.test.ts` source pin counts `reliefAt` reads in the display source; the new colour-gate read moved the count from 5 to 6. The file was not in the plan's `files_modified` list but the pin gates Task 1.
- **Fix:** count pin updated 5 → 6.
- **Files modified:** `packages/efx-watercolor/src/playground/solidMarker.test.ts`
- **Verification:** `vitest run src/playground/solidMarker.test.ts` (49 passed)
- **Committed in:** `f56e12fe7` (Task 1 commit)

**5. [Rule 2 - Missing Critical] two extra skill reference files still described the raw burial as current law**
- **Found during:** Task 3 (skill docs sweep)
- **Issue:** `efx-paint-solid-bristle/references/surface-law.md` and `solid-tuning.md` still said the tooth is "buried at `TOOTH_BURIAL_THICKNESS` 0.008" as the current law, contradicting the Task 3 acceptance ("no skill still presents the raw TOOTH_BURIAL_THICKNESS gate as the current law for Medium responses"). Files were not in the plan's `files_modified` list.
- **Fix:** wording updated to the normalized medium film (film ≥ `TOOTH_BURIAL_FRACTION` 0.5; legacy raw 0.008 only for responses without a `MEDIUM_FILM_REFERENCE` entry).
- **Files modified:** `.claude/skills/efx-paint-solid-bristle/references/surface-law.md`, `solid-tuning.md`
- **Verification:** grep over `.claude/skills` — no skill presents the raw gate as the current Medium law
- **Committed in:** `47c096861` (Task 3 commit)

---

**Total deviations:** 5 auto-fixed (2 Rule 1 bugs, 3 Rule 2 missing critical)
**Impact on plan:** All auto-fixes necessary for correctness of the probe evidence / pins / legal doc statements. No scope creep — no deposit, param, UI, watercolor or sampler change.

## Issues Encountered

- Pre-existing app test failures in `pnpm --dir app exec vitest run` (9 tests in 2 unrelated files: `PhysicsPaintReferenceGhost.test.ts` ×8, `projectIoFailureDialog.test.ts` ×1) — logged in `deferred-items.md`, not fixed (out of scope; our diff touches no app file). The first full app run also reported 1 extra flaky file (not reproduced on the second run).
- Probe helper double-mapping (Deviation 1) and tap-row-stride bug (Deviation 2) were diagnosed and fixed inline during Task 2, all committed.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- The normalized film tooth gate is implemented, pinned and evidence-backed (probe + neutral-identity PASS + full package gates + app tsc).
- **Blocker for closing:** the 7 live UAT rows above stay PENDING until the artist's live Studio verification.
- Orchestrator Step 8 handles the docs commit (`261221-om0-SUMMARY.md`, `deferred-items.md`, STATE) — no ROADMAP/STATE update was made by this executor.

## Self-Check: PASSED

- SUMMARY file exists: `261221-om0-SUMMARY.md` (status: complete at top-level frontmatter)
- Key files exist: toothGate.ts, shaders.ts, Engine.ts, probe.ts, the 4 required skill docs + 2 solid-bristle references
- Commits exist and are ancestors of HEAD: `f56e12fe7`, `85c436e58`, `47c096861`
- Measured ledger: `commits: 3`, `plan_head_before: ee17f9a02ad09f0d83a7948c49217d2e0f901dec`, `plan_head_after: 47c096861152ab7efcdade1f25f3c435e61bb6c5`

---

## Failed live UAT (artist, 2026-12-21) — closed as failed, reverted

The artist's live verdict after the four in-session UAT fixes (`5f6fcce7f`, `9b9422789`, `7e8369c24`, `b9db4b8cc`): « C'est une catastrophe ».

- **Le grain sur la peinture légère est trop fort** — at low film the normalized squared gate keeps `toothVisibility` high (film 0.1 → ≈0.8) and the study surface's paper term (`tooth · uSolidPaperDepth · 6.0 · vis`) dominates the paint relief term.
- **La peinture la plus épaisse laisse passer le grain (pas de peinture lisse)** — the surface gather's deposit gate thresholds coverage against the real paper height (`SOLID_HEIGHT` → `solidTooth`), so the paper layout bakes into the thickness field itself (the `uReliefSnap` burial only arrests further growth — the already-deposited paper shape stays), and the `MEDIUM_FILM_REFERENCE` calibration (landing-bag `reliefPeak` at p 0.75) leaves the grain visible across the practical thickness range.
- **Le replace sur pression légère ne convient plus** — the light-touch drive (quick 261221-fte) is to be retired.

**What the artist wants (the next quick, SPECS `GSD-QUICK-PROMPT-06`):**

- big stylus pressure → smooth paint without paper grain (all transitions);
- a light-pressure superposition accumulates thickness until the paper grain disappears;
- the paint's own relief stronger than the natural paper grain — the paper emboss on paint is too strong;
- the thickness must not carry paper grain.

**Closure:** code reverted in `d74ef96fb` (`revert(261221-om0): withdraw the paper tooth burial law after failed live UAT`) — the code tree is restored to `896671626`; this artifact keeps the measured record and the failure analysis.
