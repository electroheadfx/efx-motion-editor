---
phase: 261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co
verified: 2026-12-06T13:23:04Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-PLAN.md
  - .planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md
  - app/src/assets/brush-tips/bristle-solid.mask
  - app/src/assets/brush-tips/manifest.json
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/lib/brushLibrary.test.ts
  - app/src/stores/aquarelleBrushCatalog.test.ts
  - app/src/stores/builtinBrushTips.test.ts
  - app/src/stores/builtinBrushTips.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/emboss.test.ts
  - packages/efx-watercolor/src/playground/lastTouch.test.ts
  - packages/efx-watercolor/src/playground/liveSeed.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - scripts/gen-bristle-solid-mask.mjs
covered_digest: "v4:sha256:893d95a5cc24381fc355d592735fd8c2ffa57c2d39d425e7ade26709e938fc1a"
behavior_unverified: 0
overrides_applied: 2
overrides:
  - must_have: "Live↔committed parity: committing an open Solid Bristle layer changes no on-screen pixel (live screen digest equals committed screen digest at the same view), and the direct-path marker equals the layer-path marker for the same dabs measured from two fresh reset sheets with the marker digest SCOPED to the stroke rect (the corrected G5 instrument — exports can never stand in for the live layer)."
    reason: "The literal byte-exact screen clause is measurably NOT met and is recorded as such: live 74253b55 vs committed b207c69a (50,660 differing bytes, max 58, p95 13). The same instrument fails identically on the untouched shipped bristle-round brush through the identical open-layer path (control live 93899ced vs committed cd816244, 38,647 bytes, max 48, p95 11), so the screen digest cannot observe layer-path commit equality even on known-good brushes. The intent (commit changes no pixel) is verified structurally: directMarkerDigest 007e0742 === layerMarkerDigest 007e0742 measured from two fresh reset sheets scoped to the stroke rect, the m=0 blended display box equals the neutral/twin box (ce47f1c8), and the same union expression (m_out = 1 − (1 − m_S)(1 − law)) is pinned in both displayLayerFS and the commit pass. Orchestrator-ruled instrument deviation with precedent; not a silent pass."
    accepted_by: "orchestrator (GSD verify-work, orchestrator-ruled instrument deviation)"
    accepted_at: "2026-12-06T13:23:04Z"
  - must_have: "Default tip: Solid Bristle's defaults.textureId is the generated bundled wc/default-bristle-solid; with no user pick the deposit shows broken, dotted bristle lanes (tipLaw BAR-BEAD-GONE, BAR-CONTINUITY and BAR-ACROSS pass at the moved cell) through the FROZEN 261203-h8x anchored sampling, and the reference tip asset is never used."
    reason: "BAR-BEAD-GONE passes at every cell; BAR-ACROSS passes at the behavior cell (-78.0 %), s64 (-57.4 %) and s256 (-82.5 %). BAR-CONTINUITY fails at every cell exactly as the declared h8x class inherited from the frozen 261203-h8x law — the same 10-key failing set was declared pre-change and accepted in 261206-bz1 (Q1 verification passed under the declared-state convention; Q1 Studio UAT approved 2026-12-06). Exact failing-key set recorded in this report. The frozen tip-law files are untouched by this task (git diff on tipLaw.mjs and the committed baselines is empty)."
    accepted_by: "orchestrator (GSD verify-work, declared h8x state convention per 261206-bz1)"
    accepted_at: "2026-12-06T13:23:04Z"
human_verification:
  - test: "(a) Mixed sheet — existing Medium/Watercolor strokes plus a Solid Bristle stroke"
    expected: "Broken, dotted bristle lanes with granular deposits; the existing strokes keep their exact prior look (no whole-sheet re-light)"
    why_human: "The study-surface look is an artist judgment; automated gates prove per-pixel isolation and digests, not the perceived look"
  - test: "(b) Emboss 0/1/2/5 on a solid stroke"
    expected: "0 = flat with no surface response; 1 visibly different from 0; 2 = the study reference look; 5 = strongest; monotone, with the paper lift responding too"
    why_human: "Monotonicity is measured (meanAbsDelta 0 < 8.51 < 10.59 < 10.99), but whether row 2 reads as the reference look and row 5 as 'strongest' is a visual judgment"
  - test: "(c) Default tip with no user texture pick"
    expected: "The brush paints reference-style dotted lanes (not straight continuous stripes); a picked user texture still honors the frozen anchored sampling"
    why_human: "The dotted-lane character is exactly what the UAT-rejected Q2 failed; mask statistics + tipLaw bars are proxies, the look is the artist's call"
  - test: "(d) Undo/redo on the mixed sheet"
    expected: "Undo of a solid stroke restores the pre-stroke look exactly; redo restores it; resize and clear stay sane (including undo after Clear)"
    why_human: "Live interactive history behavior across sessions; the CR-01 flag-restore law is unit-pinned but the visible result needs human confirmation"
---

# Phase 261206-gjh: Solid Bristle Q2b Corrective Verification Report

**Phase Goal:** v2.2.0 in-milestone — Solid Bristle Q2b corrective (per-pixel surface isolation, Emboss-driven amplitude, generated reference tip, dotted lanes), correcting the UAT-rejected Q2 (261206-dui).
**Verified:** 2026-12-06T13:23:04Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Per-pixel isolation (D-1): pre-existing Medium/Watercolor pixels byte-identical before/after a Solid Bristle stroke; the stroke's own texels alone gain the study surface; marker weight 0 = shipped neutral shade exactly | ✓ VERIFIED | Independent verifier re-runs of `solid-mixed` + `solid-twin` at 1080: `isolationBoxBefore === isolationBoxAfter` (ce47f1c8), full-sheet digest changed c27c2318 → e7d8f85a (the stroke painted), `twinBoxDigest` ce47f1c8 === mixed pair box, and `blendedBoxDigest` ce47f1c8 === the neutral/twin box (m=0 identity). Marker written only by the bristle-solid paths (Engine.ts:1474, 4759); surface permutation picked only when `markerContent || (layerLive && brush.id === 'bristle-solid')` (Engine.ts:5347) |
| 2 | Emboss drives amplitude: row 0 = exactly no response; 1 → 2 → 5 strictly monotone; row 2 = reference look; widened clamp removes Q2 saturation | ✓ VERIFIED | Independent verifier re-runs of the four `--emboss` sweeps: `solidSurfaceReport.meanAbsDelta` = 0 / 8.507691 / 10.59056 / 10.98632 (exact 0 at row 0, strictly monotone), four pairwise-distinct pigment digests (bf4f0214 / 569dc5da / c8fcee5a / b31892a5). `uSolidGain = max(0, min(1, params.emboss)) / 0.02` and study clamp [0.0, 2.0] in shaders.ts displaySource; calibrated constants pinned in solidMarker.test.ts |
| 3 | Marker = union of the RAW gather alpha (body/opacity/smear-free): direct stamp `bristleMarker` per dab; layer law channel (attachment 2) unioned by a fourth merge pass `m_out = 1 − (1 − m_S)(1 − law)`; capture/upload + SheetSnapshot carry it; clear/reset drop it; resize copies it; undo/redo via three pool-0 lists grown 6 → 7 | ✓ VERIFIED | Direct stamp Engine.ts:4751-4760 with ONE/ONE_MINUS_SRC_ALPHA, shaders.ts:2018-2029 `o0 = vec4(g.alpha, 0, 0, g.alpha)`; layer attachment 2 raw alpha shaders.ts:2298-2340 (`o2 = vec4(g.alpha, …)`); union shaders.ts:2478-2486; fourth pass Engine.ts:1451-1480 (`markerContent` set only after the non-empty guard, IN-02 at 1474); pool-0 7 formats marker sixth (Engine.ts:1160), snapshotLayers marker sixth/cover seventh (4972), travel pairs (2939-2943); capture/upload 1640/1691 with re-derive (IN-01: restoreSheet does not overwrite at 1797-1798); clear/reset 2838/2867; CR-01 flags in StepMeta (481-482), travel restore (2972-2979), currentMeta (2995); resize test pinned. solidMarker.test.ts 47/47 pass |
| 4 | Live↔committed parity: committing an open solid layer changes no on-screen pixel, and the direct-path marker equals the layer-path marker (rect-scoped digest from two fresh reset sheets) | PASSED (override) | Structural laws independently re-run: `directMarkerDigest` 007e0742 === `layerMarkerDigest` 007e0742; m=0 blended box identity ce47f1c8; the shared union expression pinned in displayLayerFS and the commit pass. The literal byte-exact screen clause is NOT met (live 74253b55 vs committed b207c69a) and the shipped-brush control fails identically (93899ced vs cd816244) — orchestrator-ruled instrument class, override recorded above |
| 5 | Default tip: `defaults.textureId` = generated bundled `wc/default-bristle-solid`; no user pick → broken dotted bristle lanes through the FROZEN h8x anchored sampling; reference tip asset never used | PASSED (override) | `brushes.ts:724` `textureId: 'wc/default-bristle-solid'`; manifest 23 entries slug-sorted with the entry first; asset 262,144 bytes; generator deterministic (fresh verifier runs byte-identical, digest 0x846a5a91, 7 lanes, 12.27 % coverage, seed gjh-bristle-solid-q2b); frozen tip files untouched (git diff empty). TipLaw: BAR-BEAD-GONE passes every cell; BAR-ACROSS passes behavior/s64/s256; BAR-CONTINUITY fails the declared h8x class (exact 10 keys below) — Q1 declared-state precedent (verification passed, UAT approved) |
| 6 | Existing brushes stay byte-identical: neutral-identity and watercolor-50 match committed baselines; no baseline refreshed; displayFS/displayLayerFS declare none of the new uniforms | ✓ VERIFIED | Fresh verifier-produced captures compared to committed baselines: neutral-identity PASS 12/12 (256²) and watercolor-50 PASS 12/12 (1080²), both exit 0; `git status --porcelain` on `probe/medium-engine/baselines` empty before and after; neutral permutation generators declare none of uMarker/uSolidGain/uSolidLive/uLayerLaw (pinned in solidMarker.test.ts) |
| 7 | Evidence exists: SUMMARY records the measured surface response at 0/1/2/5, isolation parity digests, marker statistics, cost medians at 1080²/2K against the 8.3/16.7 ms bars, and the four Studio UAT rows left pending | ✓ VERIFIED | SUMMARY records all tables and the four PENDING UAT rows; raw `/tmp/medium-engine/gjh-*.json` reports exist and match; cost instrument is real timed renders (renders=5, batch=150, gl.finish per render, 1×1 readPixels sync) with dirty-vs-no-op control `controlValid: true` (1080 median 0.1707-0.1747 ms vs 8.3 ms bar; 2K median 0.6173 ms vs 16.7 ms bar); independent verifier re-run controlValid true (0.170667 vs 0.004 ms) |

**Score:** 7/7 truths verified (0 present, behavior-unverified; 2 carried by explicit overrides — score counts PASSED (override) per protocol)

### Deferred Items

None — no gap was deferred to a later phase.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/Engine.ts` | Marker sheet layer, both write paths, history, capture/restore, display pick | ✓ VERIFIED | 5,500+ lines; every integration site present and wired (see truths 1-4); CR-01/WR-01/IN-01/IN-02 review fixes present in tree |
| `packages/efx-watercolor/src/playground/shaders.ts` | bristleMarkerFS, strokeLayerMarkerFS, strokeLayerClearFS o2, blended display generators | ✓ VERIFIED | 3,493 lines; `o0 = vec4(g.alpha, 0, 0, g.alpha)` at 2018-2029; union at 2478-2486; WR-02 uFlat gate at 3155; neutral permutations byte-identical and declare none of the new uniforms |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | Replacement pin suite (replaces surfaceLaw.test.ts) | ✓ VERIFIED | 882 lines, 47 tests, all pass on fresh run; pins neutral byte-identity, 7 pool-0 formats, snapshot/travel, capture/restore/re-derive, CR-01 flags, direct stamp law, WR-01 fallback, fourth-pass union, WR-02 flat pin, units 14/15, boot assert |
| `scripts/gen-bristle-solid-mask.mjs` | Deterministic generator (seeded PRNG, no reference asset) | ✓ VERIFIED | 241 lines; two fresh verifier runs byte-identical AND equal to the committed asset; prints 262144 bytes, 7 lanes, 12.27 % coverage, digest 0x846a5a91 |
| `app/src/assets/brush-tips/bristle-solid.mask` | Committed 262,144-byte asset | ✓ VERIFIED | `wc -c` = 262144, identical to fresh generator output |
| `app/src/assets/brush-tips/manifest.json` | 23 slug-sorted entries, generated tip first | ✓ VERIFIED | Node assertion passes: 23 tips, first `wc/default-bristle-solid`, slug-lexicographic |
| `packages/efx-watercolor/src/playground/brushes.ts` | Solid Bristle preset + default textureId | ✓ VERIFIED | line 703 preset; line 724 `textureId: 'wc/default-bristle-solid'`; brushes.test.ts passes in package suite |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | digestMarker, regionDigest, solidSurfaceReport, digestScreen, screenPairDiff, costReport, scenarios, emboss threading | ✓ VERIFIED | All instruments present; harness.test.ts passes; verifier executed solid-parity/mixed/twin/emboss gates independently |
| `app/src/stores/builtinBrushTips.test.ts` | Boot registration pins updated | ✓ VERIFIED | File passes in the four-file app run |
| `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` | Solid Bristle bag points at the generated tip | ✓ VERIFIED | `textureId: 'wc/default-bristle-solid'`; the file's single failure is the declared pre-existing Pen-bag assertion (see Anti-Patterns) |
| `.planning/.../261206-gjh-SUMMARY.md` | Evidence record + UAT rows pending | ✓ VERIFIED | Records measured tables matching the raw artifacts; four UAT rows explicitly PENDING (human_needed), none claimed done |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| Engine.ts | shaders.ts | drawDisplay picks the surface permutation, binds uMarker (unit 14), uSolidGain, uSolidLive + uLayerLaw (unit 15) | WIRED | Engine.ts:5342-5447 (pick at 5347); unit assignments and gain clamp present; surface generators consume them; boot assert MAX_TEXTURE_IMAGE_UNITS ≥ 16 at Engine.ts:946-952 |
| Engine.ts | history | pool-0 formats + snapshotLayers view + travel pair, all grown 6 → 7 (marker SIXTH, cover SEVENTH) | WIRED | Engine.ts:1160 (formats), 1181-1187 (docTargets marker pair before cover pair), 4972 (snapshotLayers), 2939-2943 (travel); pins in solidMarker.test.ts |
| app/src/assets/brush-tips/manifest.json | brushes.ts | Mask registers at boot; `wc/default-bristle-solid` resolves through the mask registry | WIRED | builtinBrushTips.ts scans the manifest and registers; brushes.ts:724 binds the id; boots exercised by brushLibrary.test.ts / builtinBrushTips.test.ts (both pass); Q1 bundled-plumbing probe precedent |
| scripts/gen-bristle-solid-mask.mjs | bristle-solid.mask | Deterministic reproduction | WIRED | Fresh verifier two-run cmp: byte-identical to each other and to the committed asset |
| probe.ts | Engine.ts | Instruments read the engine marker target and display render; --emboss threads into bristleTipScript | WIRED | digestMarker/regionDigest/solidSurfaceReport/digestScreen/screenPairDiff/costReport present; `resolvedEmboss = embossOverride ?? presetEmboss`; independently executed and reproduced the executor's numbers |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Surface display program | uMarker (unit 14) | `this.marker.read.tex[0]`, written by the deposit paths and restored by history | Yes — marker digests change per stroke and isolate per-pixel (verifier re-runs) | ✓ FLOWING |
| Layer display arm | uLayerLaw (unit 15) | layerFilm attachment 2, written `o2 = vec4(g.alpha …)` by the layer ink pass | Yes — direct/layer marker digests equal (007e0742 both) | ✓ FLOWING |
| Commit pass | law channel source | `strokeLayerMarkerFS` reading uLayerLaw via `slbCover` | Yes — fourth merge pass executes in mergeStrokeLayer with real textures | ✓ FLOWING |
| Tip gather | texture mask | boot-registered `wc/default-bristle-solid` asset via the frozen anchored sampling | Yes — tipLaw captures show textured-arm deposit differs from plain; plumbing proven in Q1 | ✓ FLOWING (visual character = UAT c) |
| Cost report | render timing | live `gl.drawElements` + `gl.finish` per render, 5 samples × 150 renders, 1×1 readPixels | Yes — controlValid true (dirty > no-op control) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Marker pin suite | `vitest run src/playground/solidMarker.test.ts` | 47/47 pass | ✓ PASS |
| Full package suite | `vitest run` (@efxlab/efx-watercolor) | 48 files, 1307 passed, 8 skipped | ✓ PASS |
| Package build | `pnpm --filter @efxlab/efx-watercolor build` | exit 0, DTS success | ✓ PASS |
| Four app files | `vitest run src/stores/builtinBrushTips.test.ts src/stores/aquarelleBrushCatalog.test.ts src/lib/brushLibrary.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` | 71 passed, 1 failed = exactly the declared pre-existing Pen-bag assertion (chain asserts it by name) | ✓ PASS (declared) |
| Per-pixel isolation + m=0 identity | verifier re-run `solid-mixed` + `solid-twin` 1080 | isolation ce47f1c8 == ce47f1c8; twin box == mixed pair box == blended box; full digest changed | ✓ PASS |
| Emboss monotonicity | verifier re-run `--emboss 0/1/2/5` | 0 / 8.507691 / 10.59056 / 10.98632; exact 0; 4 distinct pigment digests | ✓ PASS |
| Live↔committed structural parity | verifier re-run `solid-parity` 1080 | direct == layer marker 007e0742; screen byte-exact fails as declared (control fails identically) | ✓ PASS (structural, override) |
| Identity baselines | fresh `neutral-identity` + `watercolor-50` runs, `compare.mjs` each | PASS 12/12 fields equal, both exit 0 | ✓ PASS |
| Generator determinism | two fresh runs + cmp + cmp vs committed | identical; 262144 bytes; digest 0x846a5a91 | ✓ PASS |
| Manifest law | node assertion | 23 tips, first wc/default-bristle-solid, slug-sorted | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `run.mjs` solid-parity (verifier) | `--gate verif-gjh-parity --scenario solid-parity --brush bristle-solid --texture wc/default-bristle-solid --size 1080` | exit 0; directMarkerDigest 007e0742 == layerMarkerDigest 007e0742; live 74253b55 vs committed b207c69a; control 93899ced vs cd816244 | PASS (structural; byte-exact declared unmet) |
| `run.mjs` solid-mixed (verifier) | `--gate verif-gjh-mixed …` | exit 0; isolation ce47f1c8 unchanged; full digest changed; blendedBoxDigest ce47f1c8 | PASS |
| `run.mjs` solid-twin (verifier) | `--gate verif-gjh-twin --scenario solid-twin --size 1080` | exit 0; twinBoxDigest ce47f1c8 | PASS |
| `run.mjs` emboss sweeps (verifier) | `--scenario bristle-tip … --emboss 0/1/2/5` (4 runs) | exit 0 each; meanAbsDelta 0 / 8.51 / 10.59 / 10.99 | PASS |
| `compare.mjs` identity (verifier) | `compare.mjs neutral-identity`; `compare.mjs watercolor-50` | PASS 12/12 each | PASS |
| `run.mjs` cost at 2K (executor capture inspected) | `--gate gjh-cost-2k --scenario solid-mixed --size 2048` | medianMs 0.617333 vs 16.7 ms bar; controlValid true | PASS |
| `tipLaw.mjs --sweep gjh-solid-q2b` (executor log inspected, not re-run — multi-minute) | `--sweep gjh-solid-q2b --brush bristle-solid --texture wc/default-bristle-solid` | exit 1 = declared h8x state; 10 failing keys: behavior `tipAlongRuns.median` (0 < 2), behavior `tipAlongRuns.max` (0 < 3), s64 `tipAlongRuns.median` (0 < 2), s64 `tipAlongRuns.max` (0 < 3), s256 `tipAlongRuns.median` (0 < 6), s256 `tipAlongRuns.max` (0 < 208), s1024 `tipAlongRuns.median` (0 < 15), s1024 `tipAlongRuns.max` (0 < 142), s1024 `tipBands 0`, s1024 `tipAcrossDuty 0.00`. BAR-BEAD-GONE passes every cell (s256 waiver: shipped topPeakR 0.1281 < 0.4); BAR-ACROSS passes behavior (-78.0 %), s64 (-57.4 %), s256 (-82.5 %) | PASS (declared h8x state; Q1 precedent) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| 261206-gjh | PLAN frontmatter | Solid Bristle Q2b corrective: per-pixel isolation, Emboss amplitude, generated tip, dotted lanes, identity, parity, determinism, cost | ✓ SATISFIED (automated) | Truths 1-7 above; remaining acceptance = four Studio UAT rows (human_needed) |
| Gate — existing-brush identity | task goal | neutral-identity + watercolor-50 byte-identical, no baseline refresh | ✓ SATISFIED | Fresh verifier runs PASS 12/12 each; baselines git-clean |
| Gate — mixed-sheet isolation | task goal | Pre-existing pair region byte-identical after a solid stroke lands | ✓ SATISFIED | Verifier re-run identities |
| Gate — Emboss monotonicity 0/1/2/5 | task goal | Exact 0 at row 0, strictly monotone, distinct captures | ✓ SATISFIED | Verifier re-run sweep |
| Gate — BEAD-GONE / CONTINUITY / ACROSS | task goal | On the new mask | ✓ SATISFIED (declared state) | BEAD-GONE and ACROSS pass; CONTINUITY = declared h8x class (override) |
| Gate — live↔committed parity | task goal | Commit changes no pixel; direct == layer marker | ✓ SATISFIED (structural, override) | Marker digests equal; screen byte-exact instrument class recorded |
| Gate — determinism | task goal | Repeat captures digests equal | ✓ SATISFIED | gjh-mixed vs gjh-mixed-det compare; generator two-run cmp |
| Gate — mixed-display cost | task goal | ≤ 8.3 ms @1080², ≤ 16.7 ms @2K | ✓ SATISFIED | 0.17-0.175 ms and 0.617 ms medians; controlValid true |
| Studio UAT rows (a)-(d) | task goal | Artist visual acceptance | ? NEEDS HUMAN | Four rows recorded PENDING in SUMMARY; see Human Verification Required |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER marker in any task-changed file | — | Debt-marker gate clean |
| `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` | 401-403 | Pre-existing Pen-bag size assertion red (expects -15.405475508, shipped -12.750175783) | ℹ️ INFO (declared) | Pre-existing, declared in 261206-bz1; the task's diff to this file touches only the bristle-solid bag + a comment; the four-file chain asserts exactly this failure by name |
| `Engine.ts` layerFilm attachment 1 (lateral) | 1206-1224 | Retired lateral attachment still allocated/written (REVIEW IN-04) | ℹ️ INFO (recorded follow-up) | Pre-existing, not introduced by this quick; recorded as cleanup candidate |
| REVIEW CR-01 / WR-01 / WR-02 / IN-01 / IN-02 / IN-03 | — | Review findings | ✓ FIXED | Fixes present in commits ad6a28c53, c2afd3bb3, 7fd23949e, c31914cd8, bdd7c7efe, ee3700019 — each verified in tree (StepMeta + travel flags at Engine.ts:481-482, 2972-2979; fallback binds bristleMarker for attachment 2 at 4929-4932; paperTint uFlat gate at shaders.ts:3155; uploadWhole re-derivation owns restoreSheet; markerContent after the empty-guard at 1474; comments refreshed) |

### Human Verification Required

### 1. Mixed sheet — per-pixel isolation and look

**Test:** Load a sheet with existing Medium/Watercolor strokes, add a Solid Bristle stroke, compare.
**Expected:** The new stroke shows broken, dotted bristle lanes with granular deposits; the pre-existing strokes keep their exact prior look (no whole-sheet re-light).
**Why human:** The study-surface look is an artist judgment; automated gates prove per-pixel isolation and digests, not the perceived result.

### 2. Emboss amplitude sweep

**Test:** Paint solid strokes at Emboss rows 0, 1, 2, 5.
**Expected:** 0 = flat, no surface response; 1 visibly different from 0; 2 = the study reference look; 5 = strongest; monotone, paper lift responding too.
**Why human:** Monotonicity is measured; the reference-look judgment at row 2 and "strongest" at 5 are visual.

### 3. Default tip character

**Test:** With no user texture pick, paint with Solid Bristle; then pick a user texture and paint again.
**Expected:** Default paints reference-style dotted lanes (not straight continuous stripes); the user texture still honors the frozen anchored sampling.
**Why human:** The dotted-lane character is what the UAT-rejected Q2 failed; mask statistics + tipLaw bars are proxies, the look is the artist's call.

### 4. Undo/redo and history sanity

**Test:** On the mixed sheet, paint a solid stroke, undo, redo, resize, clear, and undo after Clear.
**Expected:** Undo restores the pre-stroke look exactly (including the surface look after undo-of-Clear — CR-01); redo restores it; resize and clear stay sane.
**Why human:** Live interactive history behavior; the CR-01 flag-restore law is unit-pinned, the visible result needs confirmation.

### Gaps Summary

No BLOCKER. All seven must-have truths resolve: five VERIFIED and two PASSED under explicit, evidenced overrides recorded in this frontmatter. The two overrides are the orchestrator-ruled instrument deviations: (1) the literal byte-exact live↔committed screen clause is measurably unmet and the shipped-brush control fails it identically, so the intent is carried by the passing structural laws (rect-scoped marker equality, m=0 neutrality, shared union expression); (2) TipLaw BAR-CONTINUITY fails the exact 10-key declared h8x class inherited from the frozen 261203-h8x law, with BAR-BEAD-GONE passing everywhere and BAR-ACROSS passing where the profile exists — the Q1 declared-state precedent (verification passed, UAT approved). Everything automatable is green: package suite 1307 passed, solidMarker pins 47/47, build exit 0, identity baselines 12/12 twice from fresh captures with no baseline refreshed, generator byte-deterministic, cost real and under both bars. The only remaining gates are the four Studio UAT rows, which are the artist's to judge.

---

_Verified: 2026-12-06T13:23:04Z_
_Verifier: Claude (gsd-verifier)_
