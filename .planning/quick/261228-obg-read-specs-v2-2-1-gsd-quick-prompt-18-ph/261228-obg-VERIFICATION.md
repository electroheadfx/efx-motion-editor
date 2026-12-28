---
phase: 261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph
verified: 2026-12-28T16:47:53Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-edge-layer/SKILL.md"
  - ".claude/skills/efx-paint-parity-cache/SKILL.md"
  - ".claude/skills/efx-paint-photo-placement/SKILL.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph/261228-obg-PLAN.md"
  - ".planning/quick/261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph/261228-obg-SUMMARY.md"
  - "app/src-tauri/src/services/script_library.rs"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/coverage.test.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
covered_digest: "v5:sha256:77ba6216f3f68d971aed696137bae76ff2cad4dbf4519453b2d20bd19e6e8f70"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "SPEC row 1 — Watercolor response (Watercolor group) in reveal mode (R on), default Body 0"
    expected: "a single pass reveals the photo softly through the wash — a translucent photo, NOT black; the tip mask and the wash transparency are the image's alpha; nothing outside the stroke"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). The probe scenarios do not bind a photo base; the deposit law is proven by source pins + shader alpha-law derivation, its visual acceptance is the 9 SPEC rows. SUMMARY row PENDING."
  - test: "SPEC row 2 — Watercolor reveal, repeated passes"
    expected: "the photo builds toward its true colours as the wash accumulates — bounded: repeated passes converge to the photo, never darker than it (no \"too much colour\")"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 3 — Watercolor reveal, light vs strong pen pressure"
    expected: "follows the watercolor's own alpha law — light press faint, strong press more opaque; water / load shape it too"
    why_human: "Live pen-pressure calibration is an artist judgement. SUMMARY row PENDING."
  - test: "SPEC row 4 — Watercolor reveal at a raised Body (Body > 0)"
    expected: "still bounded — the coverage composite path (coverDepositPhoto) — the photo, never black"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 5 — Watercolor reveal over a photo pixel with no presence (outside the photo placement)"
    expected: "painting there deposits nothing"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 6 — Save a script containing a photo-reveal (photoPrint) stroke"
    expected: "saves and reloads without error — no \"Invalid stroke tool\" in the capsule log"
    why_human: "Live app save/reload round trip (the Rust guard is proven by the cargo suite; the end-to-end capsule save is the artist's). SUMMARY row PENDING."
  - test: "SPEC row 7 — Undo / redo, leave-reopen, Apply, Play Script bake"
    expected: "the watercolor reveal replays identically — live = committed"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
  - test: "SPEC row 8 — Mode OFF afterwards, another watercolor stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical (no photoPrint → shipped bytes)"
    why_human: "Live UAT row (artist sign-off in the running app; the verifier's probe compares already proved the four baselines equal). SUMMARY row PENDING."
  - test: "SPEC row 9 — Medium reveal (regression)"
    expected: "unchanged from 261228-moi — mode switch, full-reach pressure, Opacity ceiling all behave as before"
    why_human: "Live UAT row (artist sign-off in the running app). SUMMARY row PENDING."
---

# Quick 261228-obg Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-18-photo-reveal-round3.md and implement it exactly. Scope: (1) Watercolor reveal — replace the additive stampPhotoFS photo deposit with a source-over composite in absorbance-coefficient space: per-dab alpha a = 1 − exp(−amount·m) (amount = the dab's own ink amount, m = footprintMask()); attenuate ink by (1 − a) via bodyCoverFS (uShape 1, uAmount 1, uDensity amount, ZERO/ONE_MINUS_SRC_COLOR, this.ink.read) then add the photo pair × a via coverDepositPhotoFS (uAmount 1, uDensity amount, ONE/ONE, this.ink.read, print pair on units 14/15, presence gate, scatter 0, no printPress); dispatch else if (this.dabPhotoPrint) this.photoInk(...) ahead of brushInk (Body > 0 keeps coverageDeposit → coverDepositPhoto unchanged); remove stampPhotoFS + programs.stampPhoto + the drawStamp photo selection/binds (drawStamp back to programs.stamp); (2) photoPrint script save — the Rust script-library guard validate_engine_payload_aquarelle accepts 'photoPrint' (tool match + doc comment + test); tests + skill docs updated. No reference → byte-identical; baselines unchanged.
**Verified:** 2026-12-28T16:47:53Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | A watercolor-group photoPrint dab at Body 0 deposits the photo coefficient pair source-over in absorbance-coefficient space with per-dab alpha a = 1 − exp(−amount·m): photoInk attenuates ink by (1 − a) via bodyCoverFS (uShape 1, uAmount 1, uDensity amount, ZERO / ONE_MINUS_SRC_COLOR, this.ink.read) then adds the photo pair × a via coverDepositPhotoFS (uAmount 1, uDensity amount, ONE / ONE, this.ink.read, uPrintA / uPrintB units 14/15, presence gate, scatter lane 0); accumulated alpha 1 − exp(−Σ amount·m) bounded at 1, converges to the photo, never black; no printPress factor. | ✓ VERIFIED | `Engine.ts` 5919–5950: `this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));` (5921); bodyCover draw 5925–5935: `this.programs.bodyCover`, `bindFootprint(c, …, 0, grain, grainThr)`, `uAmount 1` (5928), `uDensity amount` (5929), `uShape 1` (5930), `gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);` (5933), `g.draw(this.ink.read, rect);` (5934); coverDepositPhoto draw 5938–5949: `this.programs.coverDepositPhoto`, `bindFootprint(d, …, 0, grain, grainThr)` (5940), `uPrintA` on `g.bindTex(14, this.photoBaseTarget!.tex[0]!)` (5941), `uPrintB` on `g.bindTex(15, this.photoBaseTarget!.tex[1]!)` (5942), `uAmount 1` (5943), `uDensity amount` (5944), `gl.blendFunc(gl.ONE, gl.ONE);` (5947), `g.draw(this.ink.read, rect);` (5948). Shaders: `bodyCoverFS` (692–701) `float f = uAmount * mix(m, 1.0 - exp(-uDensity * m), uShape);` → at uAmount 1 / uShape 1 f = 1 − exp(−amount·m) = a; `coverDepositPhotoFS` (751–753, derived from `coverDepositFS` 725–735) keeps `float a = uAmount * (1.0 - exp(-uDensity * m));` (732) with presence gate `float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);` (748) and scatter lane `0.0` (750). No `printPress` / `uEdgePress` / `uPressure` in the photoInk slice (sed grep exit 1; pinned by test). Math: dst ← dst·(1 − a) + photo·a per dab → residue exp(−Σ amount·m) → bounded, converges to photo^alpha. `photoPrint.test.ts` 3d (698–737) pins all literals; 37 tests pass. |
| 2 | The eachDab deposit dispatch is bristle → coverAmount > 0 (coverageDeposit → coverDepositPhoto — Body > 0 unchanged) → dabPhotoPrint (photoInk) → brushInk; a non-photoPrint stroke never enters photoInk; photoInk takes the undo touch and binds the footprint with round 0 on both draws. | ✓ VERIFIED | `Engine.ts` 5539–5542 live: `if (bristle) this.bristleInk(…);` / `else if (coverAmount > 0) this.coverageDeposit(dx, dy, dr, angle, coverAmount, coverDensity, c, c1[3]!, dryness, grainThr);` / `else if (this.dabPhotoPrint) this.photoInk(dx, dy, dr, angle, amount, dryness, grainThr);` (5541) / `else this.brushInk(dx, dy, dr, angle, c0, c1, dryness, grainThr);` — inside `case 'brush': {` (5300..5654). Only call site of `photoInk(` is 5541 (definition 5919), guarded by `this.dabPhotoPrint` (`s.tool === 'photoPrint'`, 5285); the stamp guard 5306 unchanged (`dabPhotoPrint && (… non-watercolor … || !this.photoPrintBound()) break`). `coverageDeposit` untouched (selection 6035, binds 6038–6041 live). `coverage.test.ts` byte-unchanged vs 4e2e9955a (empty diff), 10 tests pass. Undo touch 5921; `bindFootprint(c, x, y, r, angle, 0, grain, grainThr)` 5927 and `bindFootprint(d, …)` 5940. |
| 3 | The additive Body-0 stamp is removed: stampPhotoFS / STAMP_PHOTO_* gone from shaders.ts, programs.stampPhoto gone from Engine, drawStamp back to `const p = this.programs.stamp;` with no photo selection and no uPrintA / uPrintB binds; shipped stampFS / coverDepositFS / bodyCoverFS / coverMaskFS and every non-photoPrint path byte-identical (probe baselines unchanged). | ✓ VERIFIED | `grep -c "stampPhoto\|STAMP_PHOTO"` = 0 in `Engine.ts` and 0 in `shaders.ts` (only negative assertions in photoPrint.test.ts). `shaders.ts` HEAD === 4e2e9955a with ONLY the additive block (STAMP_PHOTO_* + stampPhotoFS, old lines 102–119) removed — node string comparison `true`; `git diff 4e2e9955a HEAD -- shaders.ts` has zero additions (only the `+++` header). `drawStamp` (5756–5765) === pre-moi (`6953fd455~1`) byte-identical — node comparison `true`; `const p = this.programs.stamp;` (5759), no print binds. Programs registration 1333–1334: `bodyCover` then `coverDepositPhoto` only. Probes re-run by the verifier: neutral-identity, watercolor-50, photo-blend, blender all "RESULT: PASS — all 12 fields equal". `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` empty. |
| 4 | The Rust script-library guard validate_engine_payload_aquarelle accepts engine.tool = 'photoPrint' beside brush \| watercolor \| water \| blender \| lift (doc comment updated; sibling test validate_document_accepts_photo_print_engine_tool green); the removed rail pen tool and an unknown tool still refuse; no payload change (AQTL stays v15). | ✓ VERIFIED | `script_library.rs` 2827: `Some("brush" | "watercolor" | "water" | "blender" | "lift" | "photoPrint") => {}`; doc comment 2820 names `(brush \| watercolor \| water \| blender \| lift \| photoPrint)` and 2823 the quick 261228-obg line; new test `validate_document_accepts_photo_print_engine_tool` 4028–4037 (`json!("photoPrint")` on `aquarelle_document`, `validate_document(document, None).is_ok()`). Verifier-run `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library`: 31 passed, 0 failed — incl. the new photoPrint test ok, `validate_document_refuses_removed_rail_pen_engine_tool` ok, `validate_document_rejects_engine1_tool_on_aquarelle_stroke` (unknown `paint`) ok. Diff 4e2e9955a..HEAD touches 7 files, none in `payload/` (AQTL untouched); `AquarelleTool` already includes `photoPrint` (`toStudioStroke.ts` 74, unchanged). |
| 5 | Tests and docs: photoPrint.test.ts pins the removal (stampPhotoFS derivation test removed, import removed, stampFS stays the pigment path), the dispatch and photoInk's two draws with exact uniform/blend literals and the alpha law read through coverDepositPhotoFS; solidMarker.test.ts keeps bindTex(14,/15,) toBe(4) with the four-site comment; coverage.test.ts green unchanged; the photo-placement and studio-paint skills document the source-over law and drop the additive stamp name; the full gate chain is green; SUMMARY carries the 9 SPEC UAT rows verbatim, all PENDING. | ✓ VERIFIED | `photoPrint.test.ts` diff read: import drops `stampPhotoFS`; removal test 338–345 (`SHADERS_SOURCE` no `stampPhotoFS` / `STAMP_PHOTO_`; `stampFS` keeps `o0 = uColor0 * f;`); registration test 598–615 (coverDepositPhoto only, `stampPhoto` absent from Engine/shaders/literal); drawStamp test 617–637 (`const p = this.programs.stamp;`, no stampPhoto/uPrintA/uPrintB/dabPhotoPrint/photoBaseTarget); new 3d describe 698–737 (dispatch contiguity + `coverAt < photoAt < inkAt`; photoInk slice literals, two `g.draw(this.ink.read, rect);` draws attenuate-then-add, negatives printPress/uEdgePress/uPressure, `coverDepositPhotoFS` alpha law `float a = uAmount * (1.0 - exp(-uDensity * m));`); guard predicate tests kept; 37 tests pass. `solidMarker.test.ts` 914–919 comment names the four sites (drawDisplay; bindGather; photoInk; coverageDeposit), counts `toBe(4)` ×2, 58 tests pass. `coverage.test.ts` unchanged (empty diff), 10 tests pass. Skill greps: efx-paint-photo-placement `watercolor reveal` ×1, `coverDepositPhotoFS` ×3, `photoInk` ×2, `stampPhotoFS` ×0; efx-studio-paint `coverDepositPhotoFS` ×2, `photoInk` ×1, `stampPhotoFS` ×0; edge-layer / parity-cache untouched (empty diff vs 4e2e9955a). Verifier-run full package vitest: 78 files, 1983 passed \| 8 skipped; build exit 0; check exit 0. SUMMARY UAT table compared programmatically to SPEC lines 87–95: 9 rows, verbatim match `true`, all PENDING. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/shaders.ts` | stampPhotoFS / STAMP_PHOTO_* removed; coverDepositPhotoFS kept | ✓ VERIFIED | 0 `stampPhoto`/`STAMP_PHOTO` occurrences; file === 4e2e9955a minus the additive block only; `stampFS` 61, `bodyCoverFS` 692, `coverDepositFS` 725, `coverDepositPhotoFS` 751, `coverMaskFS` 771 all present and unchanged |
| `packages/efx-watercolor/src/playground/Engine.ts` | photoInk method, the dabPhotoPrint dispatch arm, programs.stampPhoto removed, drawStamp reverted to programs.stamp | ✓ VERIFIED | `photoInk` 5919–5950 (JSDoc 5904–5918, after brushInk 5894–5902 and before coverPass 5975); dispatch arm 5541; registration 1333–1334 (no stampPhoto); drawStamp 5756–5765 === pre-moi byte-identical |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | removal / dispatch / photoInk pins | ✓ VERIFIED | 37 tests pass; removal 338, registration 598, drawStamp 617, 3d describe 698–737 |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | bindTex count comment updated (counts stay 4) | ✓ VERIFIED | Comment 914–917 names drawDisplay / bindGather / photoInk / coverageDeposit; `toBe(4)` pins 918–919 unchanged; 58 tests pass |
| `app/src-tauri/src/services/script_library.rs` | validate_engine_payload_aquarelle accepts photoPrint + doc comment + validate_document_accepts_photo_print_engine_tool | ✓ VERIFIED | Match arm 2827; doc comment 2820/2823; test 4028–4037; cargo script_library 31 passed |
| `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md`; edge-layer / parity-cache rechecked | Watercolor reveal rewritten for the source-over law; keywords updated | ✓ VERIFIED | Diffs read (commit fd0731b89); keyword greps pass; `efx-paint-edge-layer` / `efx-paint-parity-cache` untouched (empty diff) |
| `.planning/quick/261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph/261228-obg-SUMMARY.md` | SUMMARY with the 9 UAT rows verbatim, all PENDING | ✓ VERIFIED | Exists; 9 rows compared programmatically to SPEC lines 87–95 — verbatim match `true`; all PENDING (19 PENDING tokens total); commits aa499e10b / 3fbfb0d8e / fd0731b89 are ancestors of HEAD |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| Engine.stamp print guard (dabPhotoPrint ⇒ watercolor group + photoPrintBound) | eachDab dispatch → photoInk → programs.bodyCover + programs.coverDepositPhoto on this.ink.read | guard → dispatch branch → method → programs | ✓ WIRED | Guard 5306 unchanged; `dabPhotoPrint = s.tool === 'photoPrint'` 5285; dispatch 5539–5542; `photoInk` 5919–5950 uses `this.programs.bodyCover` (5925) and `this.programs.coverDepositPhoto` (5938), both drawn on `this.ink.read` (5934, 5948) |
| Engine.programs.coverDepositPhoto (S.coverDepositPhotoFS) | photoInk (Body 0, uAmount 1, uDensity amount) and coverageDeposit (Body > 0, unchanged) | program registration + two consumers | ✓ WIRED | Registration 1334 (`this.programs.coverDepositPhoto = this.g.program(S.coverDepositPhotoFS);`); photoInk 5938–5944; coverageDeposit selection 6035 + binds 6038–6041 (unchanged), coverage.test.ts green |
| Engine.drawStamp → programs.stamp only (stampFS); programs.stampPhoto / stampPhotoFS absent | drawStamp | const selection | ✓ WIRED | `const p = this.programs.stamp;` 5759; slice test 617–637; grep 0 `stampPhoto` in Engine.ts / shaders.ts |
| recorded stroke engine.tool 'photoPrint' (AQTL v15, TS AquarelleTool) → Rust validate_engine_payload_aquarelle → script save/reload | script_library.rs | match arm + test | ✓ WIRED | Match arm 2827 accepts `photoPrint`; `validate_document_accepts_photo_print_engine_tool` green; `AquarelleTool` includes `photoPrint` (`toStudioStroke.ts` 74) already; no payload change |
| photoPrint.test.ts source-scan pins (ENGINE_SOURCE / SHADERS_SOURCE slices) → Engine.ts + shaders.ts literals | source pins | sliceBetween assertions | ✓ WIRED | 3d describe 698–737 + removal / registration / drawStamp pins; 37 tests pass against the live source |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `Engine.photoInk` | `this.photoBaseTarget!.tex[0]` / `tex[1]` (uPrintA / uPrintB, units 14/15) | bound photo-base raster; guard 5306 requires `photoPrintBound()` before any photoPrint dab reaches the dispatch | Yes when a photo base is bound; no base → guard breaks before the dispatch | ✓ FLOWING |
| `Engine.photoInk` | `amount` | the dab's own ink amount in `stamp` (`Engine.ts` 5370 `let amount = conc * Math.min(b.spacing, 1) / 1.8 * norm * dwell / this.samplingScale();`, scaled 5376) | Yes — the dab's real ink amount | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| targeted watercolor tests (photoPrint, coverage, solidMarker) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/coverage.test.ts src/playground/solidMarker.test.ts` | 3 files, 105 passed (photoPrint 37, solidMarker 58, coverage 10) | ✓ PASS |
| targeted watercolor tests (scattering, coverageLifecycle, relief, edgeRidge) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/scattering.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/edgeRidge.test.ts` | 4 files, 190 passed | ✓ PASS |
| package full vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | 78 files passed, 1983 passed \| 8 skipped (1991) | ✓ PASS |
| package type check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) | ✓ PASS |
| package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (tsup ESM + DTS); dist rebuilt with photoInk, no stampPhotoFS | ✓ PASS |
| Rust script_library suite | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 31 passed, 0 failed (282 filtered) — includes validate_document_accepts_photo_print_engine_tool, pen refusal, engine1 unknown tool refusal | ✓ PASS |
| shaders.ts equals 4e2e9955a minus additive block | node string comparison | `true` | ✓ PASS |
| drawStamp equals pre-moi (6953fd455~1) | node string comparison | `true` | ✓ PASS |
| `stampPhoto` absence in source | `grep -c "stampPhoto\|STAMP_PHOTO"` on Engine.ts / shaders.ts | 0 / 0 | ✓ PASS |
| coverage.test.ts unchanged | `git diff 4e2e9955a HEAD --name-only -- packages/efx-watercolor/src/playground/coverage.test.ts` | empty | ✓ PASS |
| edge-layer / parity-cache untouched | `git diff 4e2e9955a HEAD --stat -- .claude/skills/efx-paint-edge-layer/SKILL.md .claude/skills/efx-paint-parity-cache/SKILL.md` | empty | ✓ PASS |
| skill keyword greps | photo-placement: watercolor reveal 1, coverDepositPhotoFS 3, photoInk 2, stampPhotoFS 0; studio-paint: coverDepositPhotoFS 2, photoInk 1, stampPhotoFS 0 | as expected | ✓ PASS |
| SUMMARY UAT rows verbatim | node comparison of the 9 SPEC rows vs SUMMARY rows | 9/9 verbatim, all PENDING | ✓ PASS |
| app tsc / app vitest | not re-run — the diff (7 files) contains no app TS file (only `app/src-tauri/src/services/script_library.rs`) | N/A | ? SKIP (not run) |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-blend | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | RESULT: PASS — all 12 fields equal (2ef0cde0 / 72bd70df / 97c0dc09 / 44e9fa5b, 512x512) | ✓ PASS |
| blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | RESULT: PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb, 512x512) | ✓ PASS |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | RESULT: PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) | ✓ PASS |
| watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | RESULT: PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) | ✓ PASS |
| baselines byte-identical | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty | ✓ PASS |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | obg-01, obg-03 | 37 | 0 | none | Value / source-pin (exact uniform, blend, bind, dispatch, absent-token assertions; shader alpha law) | PASS |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | obg-01 | 58 (file) | 0 | none | Value (regex count `toBe(4)`) | PASS |
| `packages/efx-watercolor/src/playground/coverage.test.ts` (unchanged) | obg-01 (Body > 0 path) | 10 | 0 | none | Source-pin / value | PASS |
| `app/src-tauri/src/services/script_library.rs` tests | obg-02 | 31 (suite) | 0 | none | Behavioral (`validate_document(...).is_ok()` / pen + unknown refusal) | PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker
**Insufficient assertions:** 0 → no warning (the 8 skipped tests in the full package suite are outside the requirement-linked files; the targeted run of photoPrint / coverage / solidMarker shows 0 skipped)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| obg-01 | 261228-obg-PLAN.md (Task 1) | Watercolor source-over photo deposit + additive stamp removal | ✓ SATISFIED | `Engine.ts` photoInk 5919–5950, dispatch 5541, drawStamp 5756–5765; `shaders.ts` additive block removed (=== 4e2e9955a minus block); photoPrint.test.ts 3d + removal/registration/drawStamp pins (37 pass); solidMarker (58 pass); coverage.test.ts unchanged (10 pass); four probe compares PASS; baselines clean |
| obg-02 | Task 2 | photoPrint script save (Rust guard) | ✓ SATISFIED | `script_library.rs` match arm 2827 + doc comment 2820/2823 + test 4028–4037; cargo script_library 31 passed |
| obg-03 | Task 3 | skill docs + full gate chain + SUMMARY | ✓ SATISFIED | skill diffs fd0731b89; keyword greps pass; edge-layer/parity-cache untouched; full package vitest 78 files / 1983 passed; build/check exit 0; SUMMARY 9 rows verbatim PENDING |

No orphaned requirements — the PLAN declares obg-01..obg-03 and all three map to delivered work; a quick task has no REQUIREMENTS.md phase mapping.

### Decision Coverage

N/A — quick task, no CONTEXT.md with a `<decisions>` block in the phase directory.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — `grep -n -E "TBD\|FIXME\|XXX"` across the 5 changed code/test files returned no match; no stub; `photoInk` data flow traced to the bound photo base and the dab's own ink amount; all new code is wired and exercised by tests | — | — |

### Human Verification Required

All 9 SPEC acceptance rows (`SPECS/v2.2.1/GSD-QUICK-PROMPT-18-photo-reveal-round3.md` lines 87–95) are recorded verbatim in `261228-obg-SUMMARY.md` with Status PENDING. Automated verification is not live UAT; the project rule is no done before live UAT. Items:

1. **SPEC row 1 — Watercolor response (Watercolor group) in reveal mode (R on), default Body 0.** Test: paint with a watercolor response in reveal mode at Body 0. Expected: a single pass reveals the photo softly through the wash — a translucent photo, NOT black; the tip mask and the wash transparency are the image's alpha; nothing outside the stroke.
2. **SPEC row 2 — Watercolor reveal, repeated passes.** Expected: the photo builds toward its true colours as the wash accumulates — bounded: repeated passes converge to the photo, never darker than it (no "too much colour").
3. **SPEC row 3 — Watercolor reveal, light vs strong pen pressure.** Expected: follows the watercolor's own alpha law — light press faint, strong press more opaque; water / load shape it too.
4. **SPEC row 4 — Watercolor reveal at a raised Body (Body > 0).** Expected: still bounded — the coverage composite path (`coverDepositPhoto`) — the photo, never black.
5. **SPEC row 5 — Watercolor reveal over a photo pixel with no presence (outside the photo placement).** Expected: painting there deposits nothing.
6. **SPEC row 6 — Save a script containing a photo-reveal (photoPrint) stroke.** Expected: saves and reloads without error — no "Invalid stroke tool" in the capsule log.
7. **SPEC row 7 — Undo / redo, leave-reopen, Apply, Play Script bake.** Expected: the watercolor reveal replays identically — live = committed.
8. **SPEC row 8 — Mode OFF afterwards, another watercolor stroke / tool.** Expected: unchanged — every existing record and baseline byte-identical (no photoPrint → shipped bytes).
9. **SPEC row 9 — Medium reveal (regression).** Expected: unchanged from 261228-moi — mode switch, full-reach pressure, Opacity ceiling all behave as before.

### Gaps Summary

No gaps found. All 5 must-have truths are VERIFIED against the codebase; all 7 artifacts are substantive and wired; all 5 key links are WIRED; no blocker anti-patterns; no debt markers added. Deterministic gates re-run by the verifier: package build exit 0, package check exit 0, package full vitest 78 files / 1983 passed | 8 skipped, targeted watercolor tests 105 + 190 passed, cargo script_library 31 passed, all four probe compares at "all 12 fields equal" (digests match the executor's reported values), probe baselines byte-identical, shaders.ts === 4e2e9955a minus the additive block only, drawStamp === pre-moi byte-identical, zero `stampPhoto` occurrences in Engine.ts / shaders.ts. The SUMMARY carries the 9 SPEC UAT rows verbatim, all PENDING.

Non-blocking observations:
- The four probe scenarios do not bind a photo base (photo-blend / blender / neutral-identity / watercolor-50), so they prove non-photoPrint byte-identity, not the new photo deposit's appearance; the deposit is proven by source-pin tests, shader alpha-law derivation (`f` in bodyCoverFS at uShape 1 and `a` in coverDepositPhotoFS both = 1 − exp(−amount·m)) and static review. The 9 live-UAT rows remain the acceptance for the visual behaviour.
- The app-side TypeScript suite / `tsc` was not re-run by the verifier: the diff touches no app TS file (only `app/src-tauri/src/services/script_library.rs` on the app side). The SUMMARY reports app tsc exit 0 and only the two pre-existing allow-listed app test files failing.
- The 8 skipped tests in the full package suite are pre-existing and outside the requirement-linked files (photoPrint / coverage / solidMarker run with 0 skipped).
- `261228-obg-SUMMARY.md` is untracked; the orchestrator commits it.

Overall status is `human_needed` because the 9 SPEC live UAT rows remain PENDING artist sign-off (project rule: no done before live UAT).

---

_Verified: 2026-12-28T16:47:53Z_
_Verifier: Claude (gsd-verifier)_
