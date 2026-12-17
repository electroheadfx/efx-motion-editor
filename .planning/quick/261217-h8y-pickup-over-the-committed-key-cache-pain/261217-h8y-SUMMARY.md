---
phase: 261217-h8y
plan: 01
status: complete
subsystem: watercolor-pickup
tags: [webgl2, shaders, watercolor, pickup, underlay, key-cache, probe, tdd]

# Dependency graph
requires: []
provides:
  - "One-time GPU conversion pass (pigmentFromDisplayGLSL -> baseCanvasFS at Engine.setUnderlay) rendering the sRGB underlay into a HALF_FLOAT_RGBA 7-absorbance-coefficient pair (uBaseA/uBaseB) owned beside underlayTex, with the display darkness alpha 1 - min(t) in uBaseB.a"
  - "Base-aware carrier/gather/snapshot shader permutations selected lazily only while basePickupActive() (underlayTex != null && underlayBase != null): union cover weight cs + ba*(1 - cs), effective canvas c_sheet + c_base*(1 - cs), always-wet base wetAt (age 0)"
  - "30 base consumer exports (5 consumers x 6 flavors), six BRISTLE_GATHER_BASE* gather constants, bristleCanvasBaseFS and the BristleConsumer type; neutral exports stay byte-identical"
  - "underlayBase lifecycle across setUnderlay / createDocument / restore / resizeDocument / applyWhole / destroy (outside docTargets, survives clear/resetSheet); probe pickup-collapse CPU mirror updated to the always-wet union law"
affects: [66-reference-placement-paint-stamp, .claude/skills/efx-paint-parity-cache, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/spectral.ts, packages/efx-watercolor/probe/pickup-collapse/probe.ts]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 19327
  tasks: 3
  commits: 6
  plan_head_before: fbe7cc0ee0cc911fb1f0619111d8bf55bae7c9ba
  plan_head_after: 1f18d801366e652c7cb819db1b683dfbf39a995b

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Always-wet committed base: base wetness = min(ba * share / uBodyFloor, 1) with the age term 0; the sheet keeps its exp(-age / max(uWetSeconds, 1.0)) decay"
    - "Union canvas law in both carrier and gather: c_eff = c_sheet + c_base * (1 - cs), weight w_eff = cs + ba * (1 - cs) (the display's union of sheet cover and base darkness alpha)"
    - "Lazy base permutations: neutral programs stay byte-identical; base variants select only while basePickupActive() (prototype-safe nullish check)"

key-files:
  created:
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
  modified:
    - packages/efx-watercolor/src/playground/spectral.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/probe/pickup-collapse/probe.ts

key-decisions:
  - "Locked decisions implemented: a committed-base texel reads ALWAYS WET (age term 0, normalized cover weight only); the sRGB underlay is converted once on GPU at setUnderlay into the 7-absorbance-coefficient pair; the base lift weight is the display darkness alpha 1 - min(t) (white texels carry zero pigment)"
  - "bristleCanvasBaseFS keeps oB.a as the SHEET cover; the gather derives the union cover from snapB.a + uBaseB.a (the cover/coverLayer consumers read snapB.a as the cover target)"
  - "basePickupActive() uses the prototype-safe nullish form (this.underlayTex != null && this.underlayBase != null) so Object.create(WatercolorEngine.prototype) harnesses stay on the neutral gather set"
  - "BristleConsumer type exported once from shaders.ts (S.BristleConsumer) so Engine.ts never repeats the union literal (solidMarker.test.ts count pin stays 6); baseGatherProgram takes a boolean surface parameter (isSurfaceBristleResponse count pin stays 8)"
  - "Task 3 probe gate amended with user approval (option A): run at --body 100 and compare verdicts / texels / live greenShift vs the Pickup-0 control / live gap invariance / seeded==bake instead of the unattainable live-vs-bake meanRgb <= 4 at Body 0"

requirements-completed: [h8y-01, h8y-02, h8y-03, h8y-04]

coverage:
  - id: D1
    description: "Painting a yellow stroke over a reference-stamped key picks up the stamped image colours: the committed base is the pickup canvas in both the carrier and the gather/snapshot (effective canvas c_sheet + c_base*(1 - cs), union weight cs + ba*(1 - cs))"
    requirement: h8y-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/underlayPickup.test.ts (21 tests) in the full efx-watercolor suite (59 files, 1504 passed)"
        status: pass
      - kind: e2e
        ref: "node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-live-b100 --scene app-live --gap 20000 --body 100 -> PICKUP-COLLAPSE CAPTURED, texels 13435, greenShift 8.09 > h8y-zero-b100 -28.03"
        status: pass
    human_judgment: true
    rationale: "Live UAT row 1 is user-side and PENDING: the visible blend of a yellow stroke over the stamped image in the app is the acceptance authority"
  - id: D2
    description: "Same-session blue -> yellow pickup unchanged: the neutral programs stay byte-identical and the neutral-identity baseline holds exactly with no underlay bound"
    requirement: h8y-02
    verification:
      - kind: other
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity -> RESULT: PASS — all 12 fields equal (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d)"
        status: pass
      - kind: unit
        ref: "pnpm --filter @efxlab/efx-watercolor exec vitest run (59 files, 1504 passed); pnpm --filter efx-motion-editor exec vitest run (497 passed files, 10714 passed)"
        status: pass
    human_judgment: true
    rationale: "Live UAT row 2 is user-side and PENDING: same-session blue -> yellow pickup unchanged on screen"
  - id: D3
    description: "A key re-opened on its committed cache (first visit, blank sheet) picks up the base on its first stroke: the underlay is converted once at setUnderlay and read as always wet (no age term)"
    requirement: h8y-03
    verification:
      - kind: e2e
        ref: "h8y-live-b100 vs h8y-live-b100-g0: identical surface.metrics (texels 13435, greenShift 8.09) — gap-invariant, always-wet base; h8y-live-b100 greenShift 8.09 > h8y-zero-b100 -28.03"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/underlayPickup.test.ts#runs ONE conversion pass at setUnderlay time into the HALF_FLOAT_RGBA pair"
        status: pass
    human_judgment: true
    rationale: "Live UAT row 3 is user-side and PENDING: the first stroke on a re-opened committed-cache key in the app"
  - id: D4
    description: "Capture merge / reload / re-render keep the stamped image; exports stay stroke-only; probe baselines green"
    requirement: h8y-04
    verification:
      - kind: other
        ref: "neutral-identity baseline PASS; app-seeded metrics equal app-bake metrics (texels 13674, greenShift -7.95, greenOverBlue 114.06); full app suite 10714 passed"
        status: pass
    human_judgment: true
    rationale: "Live UAT row 4 is user-side and PENDING: capture merge / reload / re-render keep the stamp in the app; export unchanged"
---

# Quick 261217-h8y: Pickup over the committed key cache Summary

**The committed key-cache image is now a pickup canvas: a one-time GPU pass converts the sRGB underlay into a 7-absorbance-coefficient pair at `setUnderlay`, and lazily-compiled base permutations of the carrier, gather and snapshot read it as an always-wet union canvas (`c_eff = c_sheet + c_base·(1 − cs)`, weight `cs + ba·(1 − cs)`) while every no-underlay export stays byte-identical.**

## Performance

- **Duration:** ~34 min wall time (Task 1 RED committed 13:13 local → amended verify passed 13:46 local), including the blocking-human checkpoint wait for the user-approved plan amendment
- **Started:** 2026-12-17T13:13:26+01:00 (Task 1 RED commit)
- **Completed:** 2026-12-17T13:46:00+01:00 (amended Task 3 verify pass)
- **Tasks:** 3/3
- **Files modified:** 6 (1093 insertions, 45 deletions from the plan base `fbe7cc0ee`; excludes the PLAN amendment commit `1f18d8013`)

## Accomplishments

- **Task 1 (tracer) — GPU base-coefficient conversion pass + base-aware carrier pickup**
  - `spectral.ts`: `pigmentFromDisplayGLSL()` emits the single full-screen conversion pass from the imported PRIMARIES / BASIS / SPECTRAL_EPSILON tables — sRGB uncompand → spectral.js 38-band reconstruction → `−ln` → 7 absorbance coefficients (`oA = c0..c3`, `oB = c4..c6`) with the display darkness alpha `1 − min(t)` in `oB.a`.
  - `shaders.ts`: `baseCanvasFS = ${HEADER}${pigmentFromDisplayGLSL()}`; `bristleCarrierBaseFS` derived from the neutral carrier by `.replace()` only — `uBaseA/uBaseB` (units 11/12), union cover weight `w_i = cs_i + ba_i·(1 − cs_i)`, effective canvas `canvasAt(tap) + texture(uBaseA, tap)·(1 − cs_i)` (`c_sheet + c_base·(1 − cs)`), and a base-aware `wetAt`: `float sheet = exp(...)` keeps the sheet decay, `float baseWet = min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0);`, `return clamp(sheet + baseWet, 0.0, 1.0);`. The neutral carrier slice stays free of the new uniforms.
  - `Engine.ts`: `private underlayBase: Target | null = null` beside `underlayTex` (outside `docTargets()` / `allocateTargets()`), lazy `baseCanvasProg` / `bristleCarrierBase` fields outside the constructor literal, prototype-safe `basePickupActive()`, `convertUnderlay()` (one `g.draw(this.underlayBase)` full-screen pass with `uUnderlay` on unit 0), `releaseUnderlayBase()`, lifecycle wiring at `setUnderlay`, `createDocument`/`restore` (null before `forgetLayer`, re-convert after `allocateTargets`), `resizeDocument`/`applyWhole` (release → re-convert), `destroy`; `carrierPass` selects the base carrier and binds units 11/12 only when base active.
- **Task 2 — base snapshot + gather base permutations and Engine wiring**
  - `shaders.ts`: `bristleGatherSource` fifth `base = false` parameter; `bristleCanvasBaseFS` (effective-canvas snapshot, `oB.a` keeps the sheet cover); six `BRISTLE_GATHER_BASE*` gather constants with the always-wet union `wetAt` (`float cs = clamp(texture(uSnapB, uv).a, 0.0, 1.0);`, `sheetWet`, `baseWet`, `return clamp(sheetWet + baseWet, 0.0, 1.0);`); 30 base consumer exports (5 consumers × 6 flavors) with the union solid gate `snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)` on the base deposits and the union cover target on the base cover/coverLayer consumers; `export type BristleConsumer` exported once.
  - `Engine.ts`: six lazy base gather records typed `Record<S.BristleConsumer, Program> | null`, `baseGatherProgram(which, surface)`, `gatherProgram` routes to the base set inside the surface branch (`true`) and before the feather-law branch (`false`), `bindGather` binds `uBaseB` on unit 12 when base active, `bristleSnapshot` selects `bristleCanvasBase` and binds `uBaseA`/`uBaseB` on units 5/6.
  - `solidMarker.test.ts`: generator signature pin gains `base = false` (one-line evolution).
- **Task 3 — probe CPU mirror + gates**
  - `probe.ts` CPU mirror updated to the always-wet union base law: `baseTap` drops its stamp (no `baseTap.time` / `underlayTimeSec`), `wetAtUV` returns union cover weight `cs + ba·(1 − cs)` and additive clamped wet (`sheetWet + baseWet`), the carrier tap and gather mirror read the same effective canvas and union cover, the `useBase` call-site asymmetry is removed; `BRUSH_ID` restored to `bristle-round` (bristle-flat retired).
  - Both full vitest suites, the neutral-identity baseline gate, and the amended five-run Body-100 probe gate all pass (see Gates Run).

## Task Commits

1. **Task 1 (RED): GPU base-coefficient pass + base-aware carrier pickup pins** - `55f2179b3` (test)
2. **Task 1 (GREEN): GPU underlay conversion pass and base-aware carrier pickup** - `045bc9610` (feat)
3. **Task 2 (RED): base snapshot, base gather permutations and Engine wiring pins** - `81ebc0ea3` (test)
4. **Task 2 (GREEN): base snapshot, base gather permutations and Engine wiring** - `39c83d436` (feat)
5. **Task 3: update the pickup-collapse probe mirror to the always-wet union base law** - `5726f7826` (test)
6. **Plan amendment (user-approved option A): amend the Task 3 probe gate to the locked laws** - `1f18d8013` (docs)

_Plan metadata commit (SUMMARY/STATE) is handled by the orchestrator's docs step._

## Files Created/Modified

- `packages/efx-watercolor/src/playground/spectral.ts` (+59) — `pigmentFromDisplayGLSL()` conversion-pass emitter (tables emitted from PRIMARIES/BASIS/SPECTRAL_EPSILON; sRGB → 7 absorbance coeffs + darkness alpha)
- `packages/efx-watercolor/src/playground/shaders.ts` (+199/−3) — `baseCanvasFS`, `bristleCarrierBaseFS`, `bristleGatherSource(..., base = false)`, six `BRISTLE_GATHER_BASE*` constants, `bristleCanvasBaseFS`, 30 base consumer exports, `export type BristleConsumer`
- `packages/efx-watercolor/src/playground/Engine.ts` (+169/−2) — `underlayBase` lifecycle (`convertUnderlay` / `releaseUnderlayBase` / `basePickupActive`), carrier base selection with units 11/12, six lazy base gather records + `baseGatherProgram` + `gatherProgram` base routes, `bindGather` `uBaseB` unit 12, `bristleSnapshot` base selection with units 5/6
- `packages/efx-watercolor/src/playground/underlayPickup.test.ts` (new, 619 lines, 21 tests) — source pins for Tasks 1 and 2 (conversion emitter, base carrier, base snapshot/gather/consumers, Engine lifecycle + selection)
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` (+3) — generator signature pin gains `base = false`
- `packages/efx-watercolor/probe/pickup-collapse/probe.ts` (+44/−40) — CPU mirror to the always-wet union base law; `BRUSH_ID` restored to `bristle-round`

## Decisions Made

- Implemented the three locked decisions exactly: committed-base texel ALWAYS WET (age term 0); one GPU sRGB → 7-absorbance-coefficient conversion at `setUnderlay`; base lift weight = display darkness alpha `1 − min(t)` stored in `uBaseB.a` (white texels → zero pigment).
- `bristleCanvasBaseFS` keeps `oB.a` as the SHEET cover; the gather derives the union cover from `snapB.a` + `uBaseB.a` (the cover/coverLayer consumers read `snapB.a` as the cover target).
- `basePickupActive()` is the prototype-safe nullish check (`this.underlayTex != null && this.underlayBase != null`) so `Object.create(WatercolorEngine.prototype)` harnesses (fields `undefined`) stay on the neutral gather set (surfaceLaw.test.ts unchanged).
- `BristleConsumer` type exported once from shaders.ts (`S.BristleConsumer`) so Engine.ts never repeats the union literal (solidMarker.test.ts:721 count pin stays 6); `baseGatherProgram(which, surface)` takes the surface flag as a parameter (isSurfaceBristleResponse count pin stays 8).
- Task 3 probe gate amended with user approval (option A) — see Deviations.

## Deviations from Plan

### Plan amendment (user-approved)

**1. [User-approved amendment — option A] Task 3 probe-evidence gate amended to the locked laws**
- **Found during:** Task 3 (probe evidence; the earlier executor run hit a blocking-human checkpoint here)
- **Issue:** The original gate compared live-vs-bake `meanRgb <= 4` at `--body 0`. That is unattainable by design: the live arm reads the always-wet committed underlay while the bake arm replays over a dried in-sheet base; and at Body 0 the live arm's union cover converges below the probe's `cover >= 0.5` mask (`texels: 0`).
- **Amendment:** With user approval (option A), the evidence runs at `--body 100` and the gate compares: all five verdicts `PICKUP-COLLAPSE CAPTURED`; `surface.metrics.texels > 0` on live/bake/zero; live pickup-100 `greenShift` > pickup-0 control `greenShift`; live gap-0 metrics identical to gap-20000 (always-wet base); `app-seeded` metrics equal `app-bake` metrics (in-sheet re-bake parity unchanged).
- **Files modified:** `.planning/quick/261217-h8y-pickup-over-the-committed-key-cache-pain/261217-h8y-PLAN.md`
- **Verification:** the amended `<automated>` verify command passed (`VERIFY_EXIT=0`).
- **Committed in:** `1f18d8013` (docs)

### Auto-fixed Issues

**2. [Rule 1 - Bug] Probe `BRUSH_ID` restored to the surviving `bristle-round` response**
- **Found during:** Task 3 (probe mirror update)
- **Issue:** The probe's `BRUSH_ID` was `'bristle-flat'`, a response retired on 2026-11-24 (catalog narrowing `8065a6a09`), which now falls back to the non-bristle `round` (no carrier/gather, no cover) — the app scenes could not exercise the per-bristle engine.
- **Fix:** `BRUSH_ID = 'bristle-round'` (the surviving acrylic response).
- **Files modified:** `packages/efx-watercolor/probe/pickup-collapse/probe.ts`
- **Verification:** the five probe runs emit `PICKUP-COLLAPSE CAPTURED` with `texels > 0`.
- **Committed in:** `5726f7826` (Task 3 commit)

---

**Total deviations:** 1 user-approved plan amendment, 1 auto-fixed (Rule 1)
**Impact on plan:** The amendment changes only the probe-evidence gate (the locked implementation laws are unchanged); the BRUSH_ID fix was required for the probe to exercise the per-bristle engine at all. No scope creep.

## Gates Run (final state)

| Gate | Command | Result |
|---|---|---|
| efx-watercolor suite | `pnpm --filter @efxlab/efx-watercolor exec vitest run` | PASS — 59 files, 1504 passed, 8 skipped (1512), 3.88s |
| app suite | `pnpm --filter efx-motion-editor exec vitest run` | PASS — 497 passed + 2 skipped files (499); 10714 passed, 1 skipped, 96 todo (10811), 24.01s |
| efx-watercolor typecheck | `pnpm --filter @efxlab/efx-watercolor run check` | PASS (tsc --noEmit, exit 0) |
| neutral-identity baseline | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | PASS — `RESULT: PASS — all 12 fields equal` (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, byteLength 262144, visibleAlphaMaxDelta 0, 1637 samples) |
| probe live b100 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-live-b100 --scene app-live --gap 20000 --body 100` | `PICKUP-COLLAPSE CAPTURED` — texels 13435, meanRgb [166.2, 174.3, 80.1], greenShift 8.09, greenOverBlue 94.25 |
| probe bake b100 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-bake-b100 --scene app-bake --gap 20000 --body 100` | `PICKUP-COLLAPSE CAPTURED` — texels 13674, meanRgb [194.3, 186.3, 72.3], greenShift -7.95, greenOverBlue 114.06 |
| probe zero b100 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-zero-b100 --scene app-live --gap 20000 --pickup 0 --body 100` | `PICKUP-COLLAPSE CAPTURED` — texels 7103, meanRgb [223, 195, 47.2], greenShift -28.03, greenOverBlue 147.73 |
| probe live gap-0 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-live-b100-g0 --scene app-live --gap 0 --body 100` | `PICKUP-COLLAPSE CAPTURED` — texels 13435, meanRgb [166.2, 174.3, 80.1], greenShift 8.09, greenOverBlue 94.25 (identical to gap 20000 — always-wet base) |
| probe seeded b100 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label h8y-seeded-b100 --scene app-seeded --gap 20000 --body 100` | `PICKUP-COLLAPSE CAPTURED` — texels 13674, meanRgb [194.3, 186.3, 72.3], greenShift -7.95, greenOverBlue 114.06 (identical to bake) |
| amended gate comparison | `node -e` comparison from the amended `<automated>` verify | PASS — five verdicts captured; texels > 0 on live/bake/zero; live greenShift 8.09 > zero -28.03; live gap-0 == gap-20000; seeded == bake (`VERIFY_EXIT=0`) |
| Task 1 RED evidence | `node .claude/gsd-core/bin/gsd-tools.cjs check tdd-red-evidence .gsd/tdd-evidence/261217-h8y-01/record-task1.json --raw` | `RED_EVIDENCE_OK` / `target_test_failed` (10 tests, 2 pass, 8 fail) |
| Task 2 RED evidence | `node .claude/gsd-core/bin/gsd-tools.cjs check tdd-red-evidence .gsd/tdd-evidence/261217-h8y-01/record-task2.json --raw` | `RED_EVIDENCE_OK` / `target_test_failed` (21 tests, 11 pass, 10 fail) |

The dev server was never started; `vitest run` only.

## Issues Encountered

- **Flaky full-suite timeout on the first verify attempt (app suite):** `src/lib/physicPaintBridge.test.ts` → `63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` timed out at 20000ms under full-suite load (run: 1 failed | 10713 passed). The file passes in isolation (`pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts`: 213 tests, 212 passed, 1 skipped, ~3s) and the verbatim re-run of the whole amended verify passed (497 passed files, 10714 passed). Unrelated to the efx-watercolor changes — the test's own comment notes it re-imports the bridge graph under full-suite CPU contention.

## Live UAT (user-side, PENDING)

| # | Acceptance item (user-side live UAT) | Status |
|---|---|---|
| 1 | Reference stamped on a key, then a yellow stroke painted over the stamped image picks up the image colours (blend), same as yellow over blue strokes | PENDING — user-side live UAT |
| 2 | Same-session blue → yellow pickup unchanged | PENDING — user-side live UAT |
| 3 | A key re-opened on its committed cache (first visit, blank sheet) picks up the base on its first stroke | PENDING — user-side live UAT |
| 4 | Capture merge / reload / re-render keep the stamped image; export unchanged; probe baselines green | PENDING — user-side live UAT (automation: neutral-identity PASS, seeded == bake) |

These rows are not claimed complete by automation — live visible UAT is the acceptance authority.

## Known Stubs

None — no placeholder values or unwired data sources were introduced.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-261217-h8y-01 mitigated (HALF_FLOAT_RGBA pair allocated with `gl.LINEAR` CLAMP_TO_EDGE at the current `dw × dh`, re-converted on any document size change); T-261217-h8y-02 mitigated (`releaseUnderlayBase` on `setUnderlay(null)` and `destroy`, `underlayBase = null` before `disposeTargets()` in `createDocument`/`restore`, release + re-convert in `resizeDocument`/`applyWhole`, pair outside `docTargets()`); T-261217-h8y-03 mitigated (base programs select only while `basePickupActive()`, `underlayLive` unchanged, exports never bind an underlay); T-261217-h8y-SC no dependency added.

## TDD Gate Compliance

- **Task 1 RED:** `55f2179b3` (`test(261217-h8y-01): add failing pins for the underlay pickup canvas (Task 1)`) — `pnpm --filter @efxlab/efx-watercolor exec vitest run --reporter=tap src/playground/underlayPickup.test.ts` exit 1: 10 tests, 2 pass, 8 fail; the new pins fail on the missing base assets (`one conversion-pass emitter: expected +0 to be 1`, `one GPGPU conversion export [HEAD=0 EXPECT==1]`, missing `underlayBase` / `basePickupActive` / `convertUnderlay` anchors, …); record `.gsd/tdd-evidence/261217-h8y-01/record-task1.json`, classifier verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 1 GREEN:** `045bc9610` — descends from RED; underlayPickup.test.ts green in the efx-watercolor suite (59 files, 1504 passed at final state).
- **Task 2 RED:** `81ebc0ea3` (`test(261217-h8y-01): pin the base snapshot, base gather permutations and Engine wiring`) — same command exit 1: 21 tests, 11 pass, 10 fail (missing the fifth `base` generator param, `BRISTLE_GATHER_BASE*`, `bristleCanvasBaseFS`, 30 base consumers, `BristleConsumer`, `baseGatherProgram`, the gather routes and the snapshot/bind pins); record `.gsd/tdd-evidence/261217-h8y-01/record-task2.json`, verdict `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 2 GREEN:** `39c83d436` — descends from RED; underlayPickup.test.ts 21 tests green and tsc exit 0 at the final state.
- **Semantic assessment:** both RED runs compiled and failed inside the new test bodies on the missing base assets the plan specifies (not on fixture, import or build faults); every pre-existing test stayed green.
- **REFACTOR:** none committed (not needed).

---

*Quick: 261217-h8y-pickup-over-the-committed-key-cache-pain*
*Completed: 2026-12-17*

## Self-Check: PASSED

- FOUND: .planning/quick/261217-h8y-pickup-over-the-committed-key-cache-pain/261217-h8y-SUMMARY.md
- FOUND: packages/efx-watercolor/src/playground/underlayPickup.test.ts, spectral.ts, shaders.ts, Engine.ts, solidMarker.test.ts; packages/efx-watercolor/probe/pickup-collapse/probe.ts
- FOUND: 55f2179b3, 045bc9610, 81ebc0ea3, 39c83d436, 5726f7826, 1f18d8013 — all ancestors of HEAD
- FRONTMATTER: `status` = `complete` (gsd-tools query frontmatter.get)
- COMMITS (measured): 6 (plan_head_before fbe7cc0ee → plan_head_after 1f18d8013)
- VERIFY: amended Task 3 `<automated>` command exit 0
