---
phase: 261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph
plan: 01
subsystem: paint-engine
tags: [photo-reveal, photo-print, watercolor-reveal, photoInk, source-over, coverDepositPhotoFS, bodyCoverFS, stampPhotoFS-removed, script-save, validate_engine_payload_aquarelle, script_library, medium-engine, probe, skill-doc]

requires:
  - phase: 261228-moi
    provides: "watercolor admission (brushGroupOf === 'watercolor', 11 presets, Pen 1B excluded), stampPhotoFS / coverDepositPhotoFS, coverDepositPhoto selection + bindTex(14/15), PRINT_PRESS_FULL = 0.8, the one mode switch, the Opacity ceiling through the stroke layer"
  - phase: 261228-jgk
    provides: "reference-first reveal photo source (resolvePhotoReferencePlacementAt / photoBaseReference), PRINT_PRESS_FULL, H peek reference"
  - phase: 261228-fmr
    provides: "photo-print law: Tool 'photoPrint' (AQTL v15 tool code 5, TS AquarelleTool includes it), dabPhotoPrint, the print consumers, setPhotoBase, the Auto-color menu Photo reveal row"
  - phase: 64
    provides: "the watercolor deposit: coverageDeposit, brushInk, coverPass, FOOTPRINT_MASK, bodyCoverFS, coverDepositFS, coverMaskFS"
provides:
  - "the Watercolor reveal Body 0 source-over photo deposit: Engine.photoInk (after brushInk, before coverPass) attenuates ink by (1 − a) via bodyCoverFS (uShape 1, uAmount 1, uDensity amount, uAmount 1 → f = 1 − exp(−amount·m), blend ZERO / ONE_MINUS_SRC_COLOR, this.ink.read) then adds the photo pair × a via coverDepositPhotoFS (uAmount 1, uDensity amount, blend ONE / ONE, this.ink.read, uPrintA / uPrintB on units 14/15, presence gate step(1.0 / 255.0, texture(uPrintB, vUv).a), scatter lane 0) — accumulated alpha 1 − exp(−Σ amount·m) bounded at 1, converges to the photo, never black, no printPress factor; undo touch this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5)); bindFootprint round 0 per draw"
  - "the eachDab deposit dispatch: bristle → coverAmount > 0 (coverageDeposit → coverDepositPhoto, Body > 0 unchanged) → dabPhotoPrint (photoInk) → brushInk; a non-photoPrint stroke never enters photoInk"
  - "the additive Body-0 stamp removed: stampPhotoFS + STAMP_PHOTO_UNIFORMS / STAMP_PHOTO_UNIFORMS_PHOTO / STAMP_PHOTO_OUTPUT / STAMP_PHOTO_OUTPUT_PHOTO gone from shaders.ts; programs.stampPhoto gone from Engine; drawStamp back to const p = this.programs.stamp; with no photo selection and no uPrintA / uPrintB binds; bindTex(14,/15,) count stays 4 (drawDisplay; bindGather; photoInk; coverageDeposit)"
  - "the Rust script-library payload guard accepts engine.tool 'photoPrint': validate_engine_payload_aquarelle match arm brush | watercolor | water | blender | lift | photoPrint, doc comment updated, sibling test validate_document_accepts_photo_print_engine_tool; pen and unknown tools still refuse; no payload change (AQTL stays v15)"
  - "photoPrint.test.ts pins the removal (no stampPhotoFS / STAMP_PHOTO_ / stampPhoto anywhere, stampFS stays the pigment path), the dispatch order, and photoInk's two draws with exact uniform/blend literals + the alpha law read through coverDepositPhotoFS; solidMarker.test.ts comment names the four bindTex sites (counts stay toBe(4)); coverage.test.ts unchanged and green"
  - "skill docs updated: efx-paint-photo-placement and efx-studio-paint Watercolor reveal rewritten for the source-over law and keywords keep watercolor reveal / coverDepositPhotoFS / photoInk, drop stampPhotoFS; efx-paint-edge-layer and efx-paint-parity-cache rechecked and left untouched"
affects: [efx-studio-paint skill, efx-paint-photo-placement skill, packages/efx-watercolor playground, app/src-tauri script_library]

actuals:
  tokens: 96000
  basis: touched
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Source-over composite in absorbance-coefficient space from the shipped two-draw shape: bodyCoverFS at uShape 1 (f = 1 − exp(−amount·m)) attenuates ink with ZERO / ONE_MINUS_SRC_COLOR, then coverDepositPhotoFS at uAmount 1 adds photo × a with ONE / ONE — accumulated alpha 1 − exp(−Σ amount·m) bounded at 1"
    - "One photo shader (coverDepositPhotoFS) serves two paths: Body 0 photoInk (uAmount 1, uDensity amount) and Body > 0 coverageDeposit (uAmount coverAmount, uDensity COVER_MEDIUM_DENSITY·amount)"
    - "Clean break on a defective deposit: the additive stamp variant deleted from shaders / Engine / tests rather than kept beside the new law"
    - "Rust payload guard mirrors the TS AquarelleTool union: validate_engine_payload_aquarelle accepts every recorded tool, with the removed pen and unknown tools still refusing"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - app/src-tauri/src/services/script_library.rs
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Watercolor reveal Body 0: Engine.photoInk (placed after brushInk, before coverPass) does the two-draw source-over composite on this.ink.read — bodyCoverFS with uShape 1 / uAmount 1 / uDensity amount and blend ZERO / ONE_MINUS_SRC_COLOR, then coverDepositPhotoFS with uAmount 1 / uDensity amount and blend ONE / ONE (uPrintA / uPrintB on units 14/15 via g.bindTex, presence gate, scatter lane 0); per-dab alpha a = 1 − exp(−amount·m) so accumulated alpha is bounded at 1 and converges to the photo, never black; no printPress factor; undo touch this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5)); bindFootprint round 0 per draw."
  - "eachDab dispatch: bristle → coverAmount > 0 (coverageDeposit → coverDepositPhoto — Body > 0 unchanged) → dabPhotoPrint (photoInk) → brushInk; the stamp guard (dabPhotoPrint ⇒ watercolor group + photoPrintBound()) guarantees photoBaseTarget is non-null inside photoInk; a non-photoPrint stroke never enters photoInk."
  - "The additive Body-0 stamp is removed (clean break): stampPhotoFS and the STAMP_PHOTO_* derivation constants deleted from shaders.ts, programs.stampPhoto deleted from Engine, drawStamp back to const p = this.programs.stamp; with no photo selection and no uPrintA / uPrintB binds; coverDepositPhotoFS stays (the single photo shader); bindTex(14,/15,) count stays 4 (drawDisplay; bindGather; photoInk; coverageDeposit)."
  - "Rust save guard: validate_engine_payload_aquarelle accepts Some(\"brush\" | \"watercolor\" | \"water\" | \"blender\" | \"lift\" | \"photoPrint\") with the doc comment naming the extended union and a sibling test validate_document_accepts_photo_print_engine_tool; the removed rail pen tool and unknown tools still refuse; no payload change (AQTL stays v15)."
  - "Tests: photoPrint.test.ts 2c drops the stampPhotoFS derivation test + import and pins the removal; 3c registration test covers coverDepositPhoto only; the drawStamp test pins the shipped pigment stamp (no uPrint binds); a new 3d describe pins the dispatch order and photoInk's two draws; coverage.test.ts unchanged and green; solidMarker.test.ts comment only (counts stay 4)."
  - "TDD tasks declared tdd=\"true\" committed as one atomic feat per task per project precedent (plan type execute; 'commit each task atomically') — no separate RED test-commit was created."
  - "efx-paint-edge-layer and efx-paint-parity-cache were rechecked: the layerStrokeActive photoPrint gate and the layer/key statements are unchanged — files left untouched."

patterns-established:
  - "Absorbance-coefficient source-over deposit: two shipped draws (bodyCoverFS ZERO / ONE_MINUS_SRC_COLOR attenuation, coverDepositPhotoFS ONE / ONE photo add) share one alpha law a = 1 − exp(−amount·m) — bounded accumulation that converges to the photo."
  - "Delete a defective deposit variant outright (shader export, program registration, drawStamp selection and binds) rather than keeping it beside the replacement law."
  - "A new private deposit method in Engine keeps the dispatch in eachDab and binds the photo pair only from the stamp-guarded photoBaseTarget (non-null assertion valid inside the guarded branch)."

requirements-completed: [obg-01, obg-02, obg-03]

coverage:
  - id: D1
    description: "Watercolor reveal round 3 — Body 0 source-over photoInk deposit (a = 1 − exp(−amount·m): bodyCoverFS uShape 1 attenuation ZERO / ONE_MINUS_SRC_COLOR then coverDepositPhotoFS uAmount 1 / uDensity amount add ONE / ONE on this.ink.read, uPrintA / uPrintB units 14/15, presence gate, scatter lane 0, no printPress); eachDab dispatch bristle → coverAmount > 0 → dabPhotoPrint (photoInk) → brushInk; additive stampPhotoFS / STAMP_PHOTO_* / programs.stampPhoto removed and drawStamp reverted to programs.stamp; Body > 0 coverageDeposit → coverDepositPhoto unchanged; bindTex counts stay 4"
    requirement: obg-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (3d dispatch order coverAt < photoAt < inkAt; photoInk slice from 'private photoInk(' to 'private coverPass(': bodyCoverFS uniforms uAmount 1 / uDensity amount / uShape 1 + ZERO / ONE_MINUS_SRC_COLOR, coverDepositPhotoFS uAmount 1 / uDensity amount + ONE / ONE, uPrintA / uPrintB binds on 14/15, two g.draw(this.ink.read, rect) draws in the attenuate-then-add order, touch stampRect 1.5, no printPress / uEdgePress / uPressure, alpha law float a = uAmount * (1.0 - exp(-uDensity * m)); removal test: no stampPhotoFS / STAMP_PHOTO_ / uPrintA in the shipped stampFS; registration test: coverDepositPhoto after bodyCover outside the pinned literal and stampPhoto absent; drawStamp slice: const p = this.programs.stamp; + uColor0 / uColor1 binds, no stampPhoto / uPrintA / uPrintB / dabPhotoPrint / photoBaseTarget; guard predicates unchanged); coverage.test.ts (Body > 0 path pins) green; solidMarker.test.ts bindTex(14,/15,) toBe(4) with the four-site comment"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That a Watercolor reveal pass at Body 0 reads as a soft translucent photo through the wash (not black), that repeated passes converge to the true photo colours, follow the watercolor alpha law under pressure / water / load, stay bounded at Body > 0, and deposit nothing where the photo has no presence (SPEC rows 1-5) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D2
    description: "Rust script-library payload guard accepts the recorded photoPrint tool: validate_engine_payload_aquarelle match arm Some(\"brush\" | \"watercolor\" | \"water\" | \"blender\" | \"lift\" | \"photoPrint\"); doc comment updated; sibling test validate_document_accepts_photo_print_engine_tool; the removed rail pen tool and an unknown tool still refuse; no payload change (AQTL stays v15)"
    requirement: obg-02
    verification:
      - kind: unit
        ref: "app/src-tauri/src/services/script_library.rs (`cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` — 31 passed; validate_document_accepts_photo_print_engine_tool ok; validate_document_refuses_removed_rail_pen_engine_tool ok)"
        status: pass
    human_judgment: true
    rationale: "That a script containing a photo-reveal (photoPrint) stroke saves and reloads without error and no 'Invalid stroke tool' appears in the capsule log (SPEC row 6) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Docs + full gate set + SUMMARY — efx-paint-photo-placement and efx-studio-paint Watercolor reveal bullets rewritten for the source-over photoInk law with keywords keeping watercolor reveal / coverDepositPhotoFS / photoInk and dropping stampPhotoFS; efx-paint-edge-layer and efx-paint-parity-cache rechecked (untouched); full gate chain green; SUMMARY carries the 9 SPEC UAT rows verbatim, all PENDING"
    requirement: obg-03
    verification:
      - kind: other
        ref: "grep keyword gates: watercolor reveal + coverDepositPhotoFS + photoInk and no stampPhotoFS (efx-paint-photo-placement); coverDepositPhotoFS + photoInk and no stampPhotoFS (efx-studio-paint)"
        status: pass
      - kind: integration
        ref: "Task 3 automated chain (package build/check/full vitest, app tsc + vitest JSON allow-list, cargo script_library, photo-blend / blender / neutral-identity / watercolor-50 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, leave-reopen, Apply and Play Script bake replay the watercolor reveal identically, that mode OFF keeps every existing record and baseline byte-identical, and that the Medium reveal (261228-moi) is unchanged (SPEC rows 7-9) is the artist's live UAT — APPROVED (artist) 2026-12-28. Automated gates are green."

duration: 6min
completed: 2026-12-28
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: 4e2e9955a640e446f192f8b103e22dfb60c1c5f4
commits: 3
plan_head_after: fd0731b89055e4d7857bfcbc88e9823571a333e6
---

# Phase 261228-obg: Photo reveal round 3 — Watercolor reveal through the wash's own alpha (source-over) + photoPrint script save (SPECS/v2.2.1/GSD-QUICK-PROMPT-18-photo-reveal-round3.md)

**Watercolor reveal round 3: the Body-0 additive photo stamp (which summed Σ f·photoCoeffs to black and swamped the wash transparency) is replaced by a source-over photo deposit in absorbance-coefficient space — `photoInk`: `bodyCoverFS` at uShape 1 attenuates ink by (1 − a), `coverDepositPhotoFS` adds the photo pair × a, with a = 1 − exp(−amount·m) — bounded, converges to the photo, never black; the additive `stampPhotoFS` / `programs.stampPhoto` / `drawStamp` photo selection are removed (drawStamp back to `programs.stamp`); the Rust script-library guard `validate_engine_payload_aquarelle` now accepts the recorded `photoPrint` tool.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-18-photo-reveal-round3.md` (read specs v2.2.1, Quick 18).

## Performance

- **Duration:** 6 min (quick task)
- **Started:** 2026-12-28T16:39:55Z
- **Completed:** 2026-12-28T16:45:35Z
- **Tasks:** 3
- **Files changed:** 7 across the 3 task commits (0 created, 7 modified: 4 package files in Task 1; 1 Rust file in Task 2; 2 skill docs in Task 3); SUMMARY left for the orchestrator docs commit. `coverage.test.ts`, `efx-paint-edge-layer` and `efx-paint-parity-cache` were rechecked and left untouched.

## The law (quick 261228-obg)

- **§1 Watercolor reveal — source-over photo deposit (Task 1).** `Engine.ts`: new private method `photoInk(x, y, r, angle, amount, grain, grainThr)` placed after `brushInk`, before `coverPass` — undo touch `this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5))`, then the same two-draw shape `coverageDeposit` uses, both on `this.ink.read` with `bindFootprint(..., 0, grain, grainThr)` (round 0): (1) **attenuate ink by (1 − a)** — `this.programs.bodyCover` with `uAmount 1`, `uDensity amount`, `uShape 1` (`f = 1.0 * (1.0 - exp(-amount * m)) = a` — the per-dab alpha `a = 1 − exp(−amount·m)` where `amount` is the dab's own ink amount from `stamp` and `m` the dab's `footprintMask()`), blend `gl.ZERO` / `gl.ONE_MINUS_SRC_COLOR`, `g.draw(this.ink.read, rect)`; (2) **add the photo pair × a** — `this.programs.coverDepositPhoto` with `uAmount 1`, `uDensity amount`, blend `gl.ONE` / `gl.ONE`, `uPrintA` on `g.bindTex(14, this.photoBaseTarget!.tex[0]!)`, `uPrintB` on `g.bindTex(15, this.photoBaseTarget!.tex[1]!)`, `g.draw(this.ink.read, rect)` — the derived shader keeps its presence gate `step(1.0 / 255.0, texture(uPrintB, vUv).a)` and scatter lane 0; NO printPress / uEdgePress / uPressure factor anywhere in the method. Across overlapping dabs the accumulated alpha is `1 − exp(−Σ amount·m)` — the alpha of a unit-gray wash of the same density — bounded at 1: it converges to the photo colour and never overshoots to black. `eachDab` deposit dispatch: `if (bristle) … else if (coverAmount > 0) this.coverageDeposit(…); else if (this.dabPhotoPrint) this.photoInk(dx, dy, dr, angle, amount, dryness, grainThr); else this.brushInk(…)` — ahead of `brushInk`, AFTER the `coverAmount > 0` arm so Body > 0 keeps `coverageDeposit` → `coverDepositPhoto` unchanged; a non-photoPrint stroke never enters `photoInk`; the stamp guard (`dabPhotoPrint` ⇒ watercolor group + `photoPrintBound()`) guarantees `photoBaseTarget` non-null inside the method. **Additive stamp removed (clean break):** `shaders.ts` loses the whole `STAMP_PHOTO_UNIFORMS` / `STAMP_PHOTO_UNIFORMS_PHOTO` / `STAMP_PHOTO_OUTPUT` / `STAMP_PHOTO_OUTPUT_PHOTO` / `stampPhotoFS` block; `Engine.ts` loses `this.programs.stampPhoto = this.g.program(S.stampPhotoFS);`; `drawStamp` reverts to `const p = this.programs.stamp;` with the `uColor0` / `uColor1` binds and no photo selection / no print binds. `coverDepositPhotoFS`, `bodyCoverFS`, `coverMaskFS`, `stampFS` and every non-photoPrint path stay byte-identical. `solidMarker.test.ts`: the bindTex(14,/15,) count pins stay `toBe(4)` — the four sites are drawDisplay (uMarker / uLayerLaw), bindGather (uPrintA / uPrintB), photoInk's and coverageDeposit's print pair (comment updated).

- **§2 photoPrint script save — Rust payload guard (Task 2).** `app/src-tauri/src/services/script_library.rs`: `validate_engine_payload_aquarelle` accepts `Some("brush" | "watercolor" | "water" | "blender" | "lift" | "photoPrint") => {}`; the doc comment above names the extended union `(brush | watercolor | water | blender | lift | photoPrint)` and adds the quick 261228-obg note (a recorded reveal stroke saves and reloads); new sibling test `validate_document_accepts_photo_print_engine_tool` sets `document["strokes"][0]["engine"]["tool"] = json!("photoPrint")` on the `aquarelle_document` fixture and asserts `validate_document(document, None).is_ok()`. The removed rail `pen` tool (`validate_document_refuses_removed_rail_pen_engine_tool`) and unknown tools still refuse; nothing else in the save path changes (TS `AquarelleTool` already includes `photoPrint`; AQTL stays v15).

- **§3 Tests + docs + gates + SUMMARY (Task 1 + Task 3).** `photoPrint.test.ts`: import drops `stampPhotoFS`; 2c keeps only the `coverDepositPhotoFS` derivation (describe renamed for moi + obg), adds the removal test (`SHADERS_SOURCE` has no `stampPhotoFS` / `STAMP_PHOTO_`; `stampFS` keeps `o0 = uColor0 * f;` and has no `uPrintA`); 3c registration test → `coverDepositPhoto` after `bodyCover` outside the pinned literal, `stampPhoto` absent from Engine and shaders; the drawStamp test pins `const p = this.programs.stamp;` + the `uColor0` / `uColor1` binds and rejects `stampPhoto` / `uPrintA` / `uPrintB` / `dabPhotoPrint` / `photoBaseTarget`; new 3d describe pins the dispatch (contiguity of the `dabPhotoPrint` arm, `coverAt < photoAt < inkAt`) and the `photoInk` slice (`private photoInk(` → `private coverPass(`): every uniform bind, both blendFunc pairs, the two `g.draw(this.ink.read, rect);` draws in attenuate-then-add order (first draw before `const d = this.programs.coverDepositPhoto;`), the touch, the negatives (`printPress`, `uEdgePress`, `uPressure`), and `coverDepositPhotoFS`'s `float a = uAmount * (1.0 - exp(-uDensity * m));`; guard predicate tests stay. `coverage.test.ts` unchanged and green (Body > 0 pins intact). Skills: `efx-paint-photo-placement` — keyword list drops `stampPhotoFS` and adds `photoInk` beside `coverDepositPhotoFS`; the **Watercolor reveal (quick 261228-moi + 261228-obg)** bullet rewritten (Body 0 source-over `photoInk`, a = 1 − exp(−amount·m), bodyCoverFS then coverDepositPhotoFS, bounded/convergent, additive stamp removed, Body > 0 keeps `coverageDeposit` → `coverDepositPhotoFS`, wet gate still excludes `dabPhotoPrint`, no Opacity / Edge blur rows). `efx-studio-paint` — the **Watercolor reveal** paragraph rewritten the same way (`drawStamp` no longer selects a photo program; shipped bases byte-identical). `efx-paint-edge-layer` rechecked (only the unchanged `layerStrokeActive` photoPrint gate) and `efx-paint-parity-cache` rechecked (no watercolor reveal deposit statement) → left untouched.

## Task Commits

Each task was committed atomically:

1. **Task 1: Watercolor reveal round 3 — source-over photoInk deposit, additive stamp removed** - `aa499e10b` (feat) — 4 files (+124/-72)
2. **Task 2: Rust script-library guard accepts the recorded photoPrint tool** - `3fbfb0d8e` (feat) — 1 file (+19/-4)
3. **Task 3: Watercolor reveal source-over photoInk docs, skill keywords** - `fd0731b89` (feat) — 2 files (+41/-26)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/shaders.ts` — the quick 261228-moi additive stamp block removed (`STAMP_PHOTO_UNIFORMS`, `STAMP_PHOTO_UNIFORMS_PHOTO`, `STAMP_PHOTO_OUTPUT`, `STAMP_PHOTO_OUTPUT_PHOTO`, `stampPhotoFS`); `stampFS`, `bodyCoverFS`, `coverDepositFS`, `coverMaskFS`, `coverDepositPhotoFS` untouched.
- `packages/efx-watercolor/src/playground/Engine.ts` — `programs.stampPhoto` registration removed (comment rewritten on `bodyCover` / `coverDepositPhoto`); new `photoInk` method (after `brushInk`, before `coverPass`); `eachDab` dispatch gains `else if (this.dabPhotoPrint) this.photoInk(dx, dy, dr, angle, amount, dryness, grainThr);` ahead of `brushInk`; `drawStamp` reverted to `programs.stamp` with no photo selection / binds; `coverageDeposit` photo path untouched.
- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — removal pins, registration test → `coverDepositPhoto` only, drawStamp test → shipped pigment stamp, new 3d dispatch + `photoInk` two-draw pins, `stampPhotoFS` import + derivation test removed.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — bindTex(14,/15,) comment names the four sites (drawDisplay; bindGather; photoInk; coverageDeposit); counts stay `toBe(4)`.
- `app/src-tauri/src/services/script_library.rs` — `validate_engine_payload_aquarelle` match arm accepts `photoPrint`; doc comment updated; new test `validate_document_accepts_photo_print_engine_tool`.
- `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md` — the source-over Watercolor reveal law text and keywords.

## Pins moved

- `packages/efx-watercolor/src/playground/photoPrint.test.ts` — `stampPhotoFS` import dropped; 2c `stampPhotoFS` derivation test deleted, replaced by the removal test (`no stampPhotoFS / STAMP_PHOTO_`; `stampFS` keeps pigment output, no `uPrintA`); 3c registration test now `coverDepositPhoto` only (stampPhoto absent from Engine / shaders); drawStamp test rewritten (shipped stamp: `const p = this.programs.stamp;`, `gl.uniform4fv(p.u.uColor0, c0);`, `gl.uniform4fv(p.u.uColor1, c1);`, `g.draw(t, this.stampRect(`; no stampPhoto / uPrintA / uPrintB / dabPhotoPrint / photoBaseTarget); new 3d describe: dispatch order (`else if (this.dabPhotoPrint) this.photoInk(...)` between the `coverAmount > 0` arm and `brushInk`, `coverAt < photoAt < inkAt`) and the `photoInk` slice (all uniform / blend / bind literals, two `g.draw(this.ink.read, rect);` draws, attenuate before add, touch 1.5, no printPress / uEdgePress / uPressure, `coverDepositPhotoFS` alpha law).
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — comment only; `bindTex(14,` / `bindTex(15,` stay `toBe(4)`.
- `app/src-tauri/src/services/script_library.rs` — new test `validate_document_accepts_photo_print_engine_tool`.
- No other pins moved: `coverage.test.ts` green unchanged; `relief` / `edgeBlur` / `motionLayer` / `coverageLifecycle` / `blender` / `scattering` pins unaffected (no slice spans the new `photoInk` method).

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| obg-01 watercolor source-over photo deposit + additive stamp removal | Task 1 §1 | `photoPrint.test.ts` (3d dispatch + photoInk draws, removal, registration, drawStamp); `solidMarker.test.ts`; probe compares PASS, baselines byte-identical |
| obg-02 photoPrint script save (Rust guard) | Task 2 §2 | `script_library.rs` `validate_document_accepts_photo_print_engine_tool`; cargo script_library 31 passed |
| obg-03 skill docs + full gate chain + SUMMARY (9 SPEC UAT rows verbatim PENDING) | Task 3 §3 | gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup ESM + DTS build success) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (tsc --noEmit exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 78 files passed, 1983 passed | 8 skipped (1991) |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`); 11577 tests, 11471 passed, 9 failed all inside the two allow-listed files |
| 2c Rust script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | PASS — 31 passed, 0 failed (282 filtered out, incl. `validate_document_accepts_photo_print_engine_tool`) |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (paper 2ef0cde0 / transparent 72bd70df / white 97c0dc09 / pigment 44e9fa5b, 512x512) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb, 512x512) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | watercolor reveal + coverDepositPhotoFS + photoInk, no stampPhotoFS (efx-paint-photo-placement); coverDepositPhotoFS + photoInk, no stampPhotoFS (efx-studio-paint) | PASS |
| 5 SUMMARY | this file | exists, non-empty, 9 SPEC UAT rows verbatim all PENDING |

## Decisions Made

- Watercolor reveal Body 0: `Engine.photoInk` (after `brushInk`, before `coverPass`) does the two-draw source-over composite on `this.ink.read` — `bodyCoverFS` with `uShape 1` / `uAmount 1` / `uDensity amount` and blend `ZERO / ONE_MINUS_SRC_COLOR` (f = 1 − exp(−amount·m) = a), then `coverDepositPhotoFS` with `uAmount 1` / `uDensity amount` and blend `ONE / ONE` (`uPrintA` / `uPrintB` on units 14/15 via `g.bindTex`, presence gate, scatter lane 0); accumulated alpha `1 − exp(−Σ amount·m)` bounded at 1 converges to the photo, never black; no printPress factor; undo touch `this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5))`; `bindFootprint` round 0 per draw.
- `eachDab` dispatch: bristle → `coverAmount > 0` (`coverageDeposit` → `coverDepositPhoto` — Body > 0 unchanged) → `dabPhotoPrint` (`photoInk`) → `brushInk`; the stamp guard guarantees `photoBaseTarget` is non-null inside `photoInk`; a non-photoPrint stroke never enters `photoInk`.
- The additive Body-0 stamp is removed (clean break): `stampPhotoFS` + `STAMP_PHOTO_*` deleted from `shaders.ts`, `programs.stampPhoto` deleted from `Engine`, `drawStamp` back to `const p = this.programs.stamp;` with no photo selection / binds; `coverDepositPhotoFS` stays the single photo shader; bindTex(14,/15,) count stays 4 (drawDisplay; bindGather; photoInk; coverageDeposit).
- Rust save guard: `validate_engine_payload_aquarelle` accepts `Some("brush" | "watercolor" | "water" | "blender" | "lift" | "photoPrint")`; doc comment names the extended union; sibling test `validate_document_accepts_photo_print_engine_tool`; `pen` and unknown tools still refuse; no payload change (AQTL stays v15).
- TDD tasks declared `tdd="true"` committed as one atomic feat per task per project precedent (plan `type: execute`; "commit each task atomically") — no separate RED test-commit was created.
- `efx-paint-edge-layer` and `efx-paint-parity-cache` were rechecked: `layerStrokeActive`'s `photoPrint` gate and layer/key statements unchanged — files left untouched.

## Deviations from Plan

None - plan executed exactly as written.

**Total deviations:** 0
**Impact on plan:** None. (`efx-paint-edge-layer` / `efx-paint-parity-cache` recheck: unchanged → left untouched, per SPEC section 3.)

## Issues Encountered

- None. Build, check, package suite, app tsc, cargo script_library and the targeted source-pin runs passed on first execution after the Task 1 edits; the Task 3 gate chain passed on first run.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Watercolor response (Watercolor group) in reveal mode (R on), default Body 0 | a single pass reveals the photo softly through the wash — a translucent photo, NOT black; the tip mask and the wash transparency are the image's alpha; nothing outside the stroke | APPROVED |
| 2 | Watercolor reveal, repeated passes | the photo builds toward its true colours as the wash accumulates — bounded: repeated passes converge to the photo, never darker than it (no "too much colour") | APPROVED |
| 3 | Watercolor reveal, light vs strong pen pressure | follows the watercolor's own alpha law — light press faint, strong press more opaque; water / load shape it too | APPROVED |
| 4 | Watercolor reveal at a raised Body (Body > 0) | still bounded — the coverage composite path (`coverDepositPhoto`) — the photo, never black | APPROVED |
| 5 | Watercolor reveal over a photo pixel with no presence (outside the photo placement) | painting there deposits nothing | APPROVED |
| 6 | Save a script containing a photo-reveal (photoPrint) stroke | saves and reloads without error — no "Invalid stroke tool" in the capsule log | APPROVED |
| 7 | Undo / redo, leave-reopen, Apply, Play Script bake | the watercolor reveal replays identically — live = committed | APPROVED |
| 8 | Mode OFF afterwards, another watercolor stroke / tool | unchanged — every existing record and baseline byte-identical (no photoPrint → shipped bytes) | APPROVED |
| 9 | Medium reveal (regression) | unchanged from 261228-moi — mode switch, full-reach pressure, Opacity ceiling all behave as before | APPROVED |

- Live UAT status: **APPROVED** (9/9 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 9 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Shipped law accepted as-is — no retune. Follow-ups after this quick: bare R cycles the colour mode (3e804bbb5) and the Cmd-held watercolor fluid reveal (photoFluid, c7506255e).

## Next Phase Readiness

- The Watercolor reveal at Body 0 is a source-over photo deposit (`photoInk`, `a = 1 − exp(−amount·m)`): a single pass reads as a soft translucent photo through the wash, repeated passes converge to the photo colour, bounded at 1 — never black; the wash transparency is the image's alpha.
- Body > 0 keeps `coverageDeposit` → `coverDepositPhotoFS` unchanged (already source-over); the wet / dilute / splat gates and the stamp guard (`brushGroupOf === 'watercolor'`, Pen 1B excluded, `photoPrintBound()`) stand.
- The additive `stampPhotoFS` stamp is gone: `drawStamp` is the shipped pigment stamp again; shipped `stampFS` / `bodyCoverFS` / `coverDepositFS` / `coverMaskFS` byte-identical; `bindTex(14,/15,)` count stays 4.
- A script containing a `photoPrint` stroke saves and reloads (Rust `validate_engine_payload_aquarelle` accepts `photoPrint`; `pen` and unknown tools still refuse; AQTL stays v15).
- Automated proof: package build / check / suite (78 files passed, 1983 passed | 8 skipped), app tsc + suite (pre-existing failures only), cargo script_library 31 passed, probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph*
*Completed: 2026-12-28 — artist UAT APPROVED 2026-12-28 (9/9 rows)*

## Self-Check: PASSED

- FOUND: `.planning/quick/261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph/261228-obg-SUMMARY.md`
- FOUND: `packages/efx-watercolor/src/playground/shaders.ts`
- FOUND: `packages/efx-watercolor/src/playground/Engine.ts`
- FOUND: `packages/efx-watercolor/src/playground/photoPrint.test.ts`
- FOUND: `packages/efx-watercolor/src/playground/solidMarker.test.ts`
- FOUND: `app/src-tauri/src/services/script_library.rs`
- FOUND: `.claude/skills/efx-paint-photo-placement/SKILL.md`
- FOUND: `.claude/skills/efx-studio-paint/SKILL.md`
- FOUND: aa499e10b (ancestor of HEAD)
- FOUND: 3fbfb0d8e (ancestor of HEAD)
- FOUND: fd0731b89 (ancestor of HEAD)
- Ledger: plan_head_before `4e2e9955a640e446f192f8b103e22dfb60c1c5f4`, plan_head_after `fd0731b89055e4d7857bfcbc88e9823571a333e6`, measured commits 3 (= frontmatter `commits: 3`)
- Coverage block: `uat.classify-coverage` → mode coverage, total 3 (D1–D3), `missing_block: false`, `errors: []`
