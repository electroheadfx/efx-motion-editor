---
phase: 261229-orb-photo-spray-photo-reveal-follow-up-uat-2
verified: 2026-12-29T17:15:11Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-auto-color/SKILL.md"
  - ".claude/skills/efx-paint-decal-relief/SKILL.md"
  - ".claude/skills/efx-paint-decal-relief/references/decal-relief.md"
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-photo-placement/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/verification-gates.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-PLAN.md"
  - ".planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md"
  - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts"
  - "app/src/components/physic-paint/physicsPaintStudio.css"
  - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPeek.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"
  - "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts"
  - "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts"
  - "app/src/components/physic-paint/view/scriptStrokeEdition.ts"
  - "app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts"
  - "app/src/components/sidebar/ForegroundBackgroundSwatch.tsx"
  - "packages/efx-watercolor/src/adapter/engineAdapter.ts"
  - "packages/efx-watercolor/src/determinismContract.test.ts"
  - "packages/efx-watercolor/src/payload/toStudioStroke.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/blender.test.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
covered_digest: "v5:sha256:4f9d51750c9d77c68ef87cf978203da6c7d70bb213c56dca7fde208ea60e6b4e"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT row 1 — Shift + drag (Medium / brush tool)"
    expected: "erodes the relief and paints nothing (was Cmd + drag); every other tool keeps its shipped path; Shift + Space pan still works"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). SUMMARY row PENDING. Programmatic checks pin the Engine latch literal and the tests; the live drag feel is the artist's."
  - test: "UAT row 2 — Watercolor Photo reveal stroke, NO Cmd (normal press)"
    expected: "fluid reveal — the dab pushes wet + velocity; the photo wash flows, bleeds and mixes with pigment"
    why_human: "Live UAT row. The photoFluid latch and the three dab gates are pinned; the live fluid look is the artist's. SUMMARY row PENDING."
  - test: "UAT row 3 — Watercolor Photo reveal stroke, Cmd held at the press"
    expected: "plain photo print — photo pixels without watercolor effects; transparency per Photo opacity + pen pressure"
    why_human: "Live UAT row. The inverted latch (!e.metaKey) and the unchanged plain-print law are pinned; the live print look is the artist's. SUMMARY row PENDING."
  - test: "UAT row 4 — Medium photo print, Cmd held"
    expected: "plain, same as normal (Medium is always plain; Cmd changes nothing there)"
    why_human: "Live UAT row. The watercolor-group-only latch is pinned in source; the live stroke is the artist's. SUMMARY row PENDING."
  - test: "UAT row 5 — Hold bare H"
    expected: "the photo peek shows at 100% opacity regardless of the placement compositing opacity; its colour grade preserved; released on keyup / blur"
    why_human: "Live UAT row. planPhotoPeekDraws opacity: 1 and the layer's op.opacity draw are pinned by tests; the on-screen overlay is the artist's. SUMMARY row PENDING."
  - test: "UAT row 6 — Auto-color dropdown (260 px)"
    expected: "three tabs on one row — Auto color | Photo reveal | Photo spray — each with its leading icon (Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa); no label truncation or wrap; tab laws, panels and trigger cues unchanged"
    why_human: "Live UAT row. The width 260px, gap 3px, padding 0 2px and icon vnodes are pinned by tests; the visual one-row fit is the artist's. SUMMARY row PENDING."
  - test: "UAT row 7 — Rail swatch icons"
    expected: "Auto-color canvas AND photo = Image #f59e0b; Photo reveal = ImagePlus #38bdf8; Photo spray = SprayCan #a78bfa with title \"Photo spray — press R to return to paint\"; manual pick clears"
    why_human: "Live UAT row. The five colour-source states, icons and titles are unit-tested; the visible swatch is the artist's. SUMMARY row PENDING."
  - test: "UAT row 8 — Shortcuts help modal"
    expected: "⇧ + drag \"Erode the relief (no paint)\"; ⌘ + drag \"Photo reveal: plain photo print without water effects\"; R \"Cycle colour mode: normal → Photo reveal → Auto color → Photo spray\"; H \"Hold to show photo\""
    why_human: "Live UAT row. The catalog rows and descriptions are pinned by physicsPaintShortcutsHelp.test.ts; the rendered modal is the artist's. SUMMARY row PENDING."
---

# Phase 261229-orb: Photo spray / photo reveal follow-up + Cmd-key unification — Verification Report

**Phase Goal:** Photo spray / photo reveal follow-up (UAT 261229-m9x approved) + Cmd-key unification — 1) widen the Auto-color dropdown to ~260 px and add leading lucide icons to the three tabs (Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa); 2) rail swatch colour-source gains the Photo spray state (SprayCan #a78bfa) and Image replaces Pipette for Auto-color; 3) relief dig moves Cmd → Shift; 4) watercolor photo-print Cmd inverts (normal = fluid reveal, Cmd held = plain print; Medium unchanged); 5) H peek draws at 100% opacity; 6) shortcuts help + skill docs.
**Verified:** 2026-12-29T17:15:11Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | orb-01 Auto-color dropdown 260 px + tab icons: `.physics-paint-auto-color-menu` width 260px; scoped `.physics-paint-auto-color-tabs .physics-paint-options-tab` gap 3px / padding 0 2px; three role=tab buttons each leading a 14 px aria-hidden lucide icon — Image #f59e0b (Auto color), ImagePlus #38bdf8 (Photo reveal), SprayCan #a78bfa (Photo spray); no fourth Color tab; tab laws/panels/trigger cues/titles unchanged; is-photo-spray hover #c084fc untouched. | ✓ VERIFIED | `physicsPaintStudio.css` 1693 `width: 260px;`; 2261-2269 scoped tab rule `gap: 3px; padding: 0 2px;` (height 28px, font-size 11px, flex 1 1 0, line-height 28px, white-space nowrap kept); 1679-1681 is-photo-spray hover `#c084fc` untouched. `PhysicsPaintAutoColorButton.tsx` 55 import `{ Image, ImagePlus, Palette, SprayCan }`; 3 role="tab" occurrences (grep count 3); icons at 200 `<Image size={14} color="#f59e0b" aria-hidden="true" />`, 211 `<ImagePlus size={14} color="#38bdf8" aria-hidden="true" />`, 222 `<SprayCan size={14} color="#a78bfa" aria-hidden="true" />`. Commit 5aee59991 diff on the component is import + 3 icon lines + header comment only. Tests: `PhysicsPaintAutoColorButton.test.ts` 488 width 260px pin, 866-867 gap 3px / padding 0 2px pins, 260-280 icon type/size/color/aria-hidden + tab count 3 — 34 pass (verifier-run). |
| 2 | orb-02 Rail swatch colour-source: union `'manual' \| 'canvas' \| 'photo' \| 'reveal' \| 'spray'`; computed `photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'` (reveal > spray > auto > manual, mirroring aquarelleColorMode()); canvas + photo render Image #f59e0b (Pipette retired); reveal ImagePlus #38bdf8; spray SprayCan #a78bfa in place of the FG square with title 'Photo spray — press R to return to paint'; manual FG square; background square + mini picker unchanged; aquarellePhotoSprayEnabled narrow `.value` read. | ✓ VERIFIED | `ForegroundBackgroundSwatch.tsx` 3 import `{Image, ImagePlus, SprayCan}` (no Pipette: grep exit 1); 44-56 narrow `.value` reads incl. `const photoSpray = aquarellePhotoSprayEnabled.value;` 47 and colourSource chain 48-56; 89-96 sourceIcon (canvas/photo → Image #f59e0b, reveal → ImagePlus #38bdf8, spray → SprayCan #a78bfa, manual → null); 141-151 titles incl. 150 `'Photo spray — press R to return to paint'`; BG button 105-120 and MiniColorPickerPopover 159-166 unchanged. `aquarelleAutoColor.ts` 131-135 `aquarelleColorMode()` precedence photo > spray > auto; spray signal 108. Tests: `ForegroundBackgroundSwatch.test.ts` 14 lucide import, 82 FG_TITLE_SPRAY, 188-200 reveal, 202-216 spray (size 16/color/aria-hidden/title), 217-238 transition matrix spray→reveal→manual→spray→manual→canvas, 240-255 precedence — 10 pass (verifier-run). |
| 3 | orb-03 Relief dig Cmd → Shift: Engine pointerdown latch `const smoothRelief = e.shiftKey && tool === 'brush';`; recorded smoothRelief marker (Stroke literal, scriptBegin 11th param, onStrokeEnd arg, AQTL bit 7, Roto schema) and replay/bake unchanged; photoPrint.test.ts / relief.test.ts / blender.test.ts pins updated; determinism replay green. | ✓ VERIFIED | `Engine.ts` 4301 `const smoothRelief = e.shiftKey && tool === 'brush';`. Full non-comment diff `75302dc3c..HEAD` on Engine.ts = exactly two lines (the two latch literals); Stroke literal 4308-4319 still records `smoothRelief,` / `photoFluid,`; scriptBegin signature 2955 unchanged (`smoothRelief = false, photoFluid = false`); onStrokeEnd 4720 unchanged; dig branch 5371 `if (s.smoothRelief)` unchanged. Pins: `photoPrint.test.ts` 457 `const smoothRelief = e.shiftKey && tool === 'brush';`, 462 negative pin, 874; `relief.test.ts` 1021 `e.shiftKey`; `blender.test.ts` 279 `e.shiftKey`. Verifier-run: package build PASS; `vitest run photoPrint relief blender determinismContract toStudioStroke engineAdapter` → 6 files, 265 passed \| 8 skipped. |
| 4 | orb-04 Photo reveal Cmd inversion (watercolor group): Engine latch `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`; normal watercolor photoPrint = fluid reveal (`photoFluid: true`), Cmd held = plain print (`photoFluid: false`); Medium always plain; stamp local, wet gate, dilution gate, splat gate unchanged and read `s.photoFluid`; no codec/schema/AQTL change. | ✓ VERIFIED | `Engine.ts` 4307 `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`; downstream gates byte-unchanged at 5399 (`const photoFluid = s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor';`), 5754 (`if (!this.dabPhotoPrint \|\| photoFluid) {`), 5764 (`if (wet > 0 && (!this.dabPhotoPrint \|\| photoFluid) && brushGroupOf(b) === 'watercolor') {`), 5781 (`if (!this.dabPhotoPrint \|\| photoFluid) {`). `photoPrint.test.ts` 869 pins the `!e.metaKey` literal; threading pins 874-885 and gates test unchanged (diff shows only comment/title/pin edits). `toStudioStroke.ts` + `engineAdapter.ts` diffs are comment-only (non-comment grep empty); no *.json / lockfile / Cargo.toml changed; determinismContract replay 20 pass (verifier-run). |
| 5 | orb-05 H peek at 100%: planPhotoPeekDraws sets `opacity: 1` for every op (placements + colorGrade + pending-decode skip intact); PhysicsPaintPhotoPeekLayer still draws `op.opacity` through drawReferencePlacementGraded; aquarellePhotoPeek.test.ts pins [1, 1] and toBe(1); display-only (D-06). | ✓ VERIFIED | `aquarellePhotoPeek.ts` 115 `opacity: 1,` (header 93-99 documents full opacity); `colorGrade: photoPeekColorGrade(event)` 116 intact; pending-decode skip 109 intact. `PhysicsPaintPhotoPeekLayer.tsx` unmodified in `75302dc3c..HEAD` (git diff --stat empty); line 60 `drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade);`. Tests: `aquarellePhotoPeek.test.ts` 173 `toEqual([1, 1])`, 211 `toBe(1)`, titles retitled (diff); `PhysicsPaintPhotoPeekLayer.test.ts` title retitled, source/deps pins unchanged. Verifier-run app peek tests pass (11). |
| 6 | orb-06 Shortcuts help + docs: Paint Tools has `{keys: '⇧ + drag', description: 'Erode the relief (no paint)'}` then `{keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'}`; R row `Cycle colour mode: normal → Photo reveal → Auto color → Photo spray`; H row `Hold to show photo`; test asserts keys array + all four descriptions; seven skill docs updated; stale Cmd-held comments reworded in six app files (comment-only). | ✓ VERIFIED | `physicsPaintShortcutsHelp.ts` 48 `⇧ + drag` / 'Erode the relief (no paint)', 51 `⌘ + drag` / 'Photo reveal: plain photo print without water effects', 60 R four-mode description, 61 H 'Hold to show photo'. `physicsPaintShortcutsHelp.test.ts` 73-95 keys array (`'⇧ + drag'` then `'⌘ + drag'`), 98-118 description tests. Skill docs greps: photo-placement (description keywords + inverted fluid-reveal bullet 189-215 + three-tab 216-231 + colour-source thumb 292-305 + full-opacity peek 318), auto-color (193-200 4-mode exclusivity + 260 px three-tab icons 216-220 + rail thumb 264-266 + Seams row 298), emboss-light 98/367 `Shift+drag`, studio-paint 3 keywords + 372-379 inverted clause + 395-397 swatch sentence, decal-relief 107 heading / 109 Shift-held / 119 quote `⇧ + drag — Erode the relief (no paint)` matching the help row verbatim, decal-relief.md 561, verification-gates.md 130. Six app sweep files: diff non-comment lines = none (all changed lines are comments); remaining "Cmd held" mentions (aquarelleRecordState.ts 3523, AquarelleCanvasLayer.tsx 1025) are the intentional new wording. Test: 14 pass (verifier-run). |
| 7 | Record-format stability (plan constraint): no payload field, codec rule, Roto schema, AQTL version, persisted prefs key or dependency change; recorded `smoothRelief` / `photoFluid` spelling unchanged. | ✓ VERIFIED | `git diff 75302dc3c..HEAD --stat` = 30 files (listed in covered_files); no *.json / *.lock / *.toml diff; `scriptTimelineCodec.ts` diff comment-only; `toStudioStroke.ts`/`engineAdapter.ts` diff comment-only; Engine Stroke literal 4308-4319 carries the same `smoothRelief` / `photoFluid` field names; scriptBegin/onStrokeEnd arity unchanged. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/Engine.ts` | Shift smoothRelief latch, inverted photoFluid latch, comments | ✓ VERIFIED | 4301, 4307; comment rewords; only 2 non-comment lines changed |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | latch pins + retitled tests | ✓ VERIFIED | 457, 462, 869, 874; 40 tests pass |
| `packages/efx-watercolor/src/playground/relief.test.ts` | smoothRelief pin → shiftKey | ✓ VERIFIED | 1021; 57 tests pass |
| `packages/efx-watercolor/src/playground/blender.test.ts` | smoothRelief pin → shiftKey | ✓ VERIFIED | 279; 35 tests pass |
| `packages/efx-watercolor/src/determinismContract.test.ts` | comment/title rewords only | ✓ VERIFIED | 20 tests pass |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | comment-only reword | ✓ VERIFIED | non-comment diff empty; 39 tests pass |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | comment-only reword | ✓ VERIFIED | non-comment diff empty; 82 tests (8 skipped) pass |
| `app/src/components/physic-paint/view/aquarellePhotoPeek.ts` | opacity: 1 | ✓ VERIFIED | 115 |
| `app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts` | [1, 1] / toBe(1) pins | ✓ VERIFIED | 173, 211; 11 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts` | retitle, pins intact | ✓ VERIFIED | diff 1 title line; 6 tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | 14 px leading icons, three tabs | ✓ VERIFIED | 55, 200, 211, 222 |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` | width 260px, icon + gap/padding pins | ✓ VERIFIED | 488, 866-867, 260-280; 34 tests pass |
| `app/src/components/physic-paint/physicsPaintStudio.css` | 260px menu, gap 3px, padding 0 2px | ✓ VERIFIED | 1693, 2261-2269 |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | five-state colour-source, Image/ImagePlus/SprayCan, spray title | ✓ VERIFIED | 3, 44-56, 89-96, 141-151 |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts` | five states + transitions | ✓ VERIFIED | 82, 188-255; 10 tests pass |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | ⇧ / ⌘ / R / H rows | ✓ VERIFIED | 48, 51, 60, 61 |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` | keys array + descriptions | ✓ VERIFIED | 73-118; 14 tests pass |
| `.claude/skills/efx-paint-photo-placement/SKILL.md` | inverted law, three-tab, swatch, peek | ✓ VERIFIED | 189-231, 292-305, 318 |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | 4-mode, 260px icons, rail thumb | ✓ VERIFIED | 193-200, 216-220, 264-266, 298 |
| `.claude/skills/efx-studio-paint/SKILL.md` | keywords + reveal clause + swatch sentence | ✓ VERIFIED | 3, 372-379, 395-397 |
| `.claude/skills/efx-paint-emboss-light/SKILL.md` | Shift+drag | ✓ VERIFIED | 98, 367 |
| `.claude/skills/efx-paint-decal-relief/SKILL.md` | Shift dig heading/quote | ✓ VERIFIED | 107, 109, 119 |
| `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` | Shift+drag dig | ✓ VERIFIED | 561 |
| `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` | Shift+drag → live | ✓ VERIFIED | 130 |
| `.planning/quick/.../261229-orb-SUMMARY.md` | delivered changes, gates, PENDING UAT | ✓ VERIFIED | exists, 8 PENDING rows |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `PhysicsPaintAutoColorButton.tsx` | `physicsPaintStudio.css` | 260 px menu + scoped tab gap 3px / padding 0 2px let the three icon tabs fit one 28 px row | WIRED | CSS 1693 + 2261-2269; test pins 488 / 866-867 |
| `aquarelleAutoColor.ts` | `ForegroundBackgroundSwatch.tsx` | reveal/spray/auto signals + source drive the colour-source state (precedence mirror of aquarelleColorMode) | WIRED | imports 5-10; narrow reads 44-47; chain 48-56; aquarelleColorMode 131-135 matches |
| `Engine.ts` | `toStudioStroke.ts` | pointerdown latches feed the unchanged Stroke fields → payload/AQTL/Roto/replay | WIRED | 4301/4307 → 4314/4315 → scriptBegin 2955 → 4720; payload diff comment-only; determinism 20 pass |
| `aquarellePhotoPeek.ts` | `PhysicsPaintPhotoPeekLayer.tsx` | planPhotoPeekDraws opacity 1 → layer draws op.opacity via drawReferencePlacementGraded | WIRED | peek 115; layer 60 (`drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade)`); layer file unmodified |
| `physicsPaintShortcutsHelp.ts` | `.claude/skills/efx-paint-decal-relief/SKILL.md` | shortcut row text quoted verbatim | WIRED | help 48 `'⇧ + drag'` / `'Erode the relief (no paint)'`; skill 119 `"⇧ + drag — Erode the relief (no paint)"` |

### Data-Flow Trace (Level 4)

N/A — no rendered artifact here consumes dynamic data from a store/database. The peek draw ops are produced by `planPhotoPeekDraws` (pure, unit-tested: opacity `[1, 1]`, grades preserved) and the swatch state derives from live signals through narrow `.value` reads (transition matrix tested).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package build + targeted package tests (latch pins, determinism replay, payload/adapter suites) | `pnpm --dir packages/efx-watercolor run build` then `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/relief.test.ts src/playground/blender.test.ts src/determinismContract.test.ts src/payload/toStudioStroke.test.ts src/adapter/engineAdapter.test.ts` | build PASS; 6 files, 265 passed \| 8 skipped | ✓ PASS |
| App targeted tests (dropdown, swatch, shortcuts help, peek, peek layer) | `pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/view/aquarellePhotoPeek.test.ts src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts` | 5 files, 75 passed | ✓ PASS |
| App type check | `pnpm --dir app exec tsc --noEmit` | exit 0, no type errors | ✓ PASS |
| Engine diff scope (only the two latches changed, non-comment) | `git diff 75302dc3c..HEAD -- packages/efx-watercolor/src/playground/Engine.ts` (non-comment lines) | exactly `smoothRelief = e.shiftKey ...` and `photoFluid = !e.metaKey ...` | ✓ PASS |
| Six app sweep files comment-only | `git diff ... -- <six files>` (non-comment lines) | empty | ✓ PASS |

Not re-run by the verifier: full package vitest suite (80 files) and full app vitest suite (533 pass / 2 allow-listed pre-existing failures) — the targeted files cover every file touched by this task, and the SUMMARY records the full gate run.

### Probe Execution

N/A — no probes declared or implied by this plan (no `scripts/*/tests/probe-*.sh` mention in PLAN/SUMMARY).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| orb-01 | Task 2 A/B/C | Auto-color dropdown 260 px + 3 tab icons | ✓ SATISFIED | Truth 1; dropdown 260px, icons, tests pass |
| orb-02 | Task 2 D/E | Rail swatch colour-source Map + SprayCan 'spray' | ✓ SATISFIED | Truth 2; swatch source + tests pass |
| orb-03 | Task 1 A/C/E + Task 3 C | Relief dig Cmd → Shift | ✓ SATISFIED | Truth 3; Engine 4301 + pins + determinism pass |
| orb-04 | Task 1 A/C/E | Photo reveal Cmd inversion (watercolor group) | ✓ SATISFIED | Truth 4; Engine 4307 + gates unchanged + pins pass |
| orb-05 | Task 1 F/G | H peek at 100% | ✓ SATISFIED | Truth 5; peek 115 + tests pass |
| orb-06 | Task 3 A/B/C/D | Shortcuts help + skill docs + comment sweep | ✓ SATISFIED | Truth 6; help rows + 7 skill docs + 6 comment-only files |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX in modified files; no stubs; no console-log-only; no hollow props | — | — |

### Human Verification Required

1. **UAT row 1 — Shift + drag (Medium / brush tool)**
   - Expected: erodes the relief and paints nothing (was Cmd + drag); every other tool keeps its shipped path; Shift + Space pan still works
   - Why human: Live UAT row (artist sign-off in the running app). SUMMARY row PENDING.
2. **UAT row 2 — Watercolor Photo reveal stroke, NO Cmd (normal press)**
   - Expected: fluid reveal — the dab pushes wet + velocity; the photo wash flows, bleeds and mixes with pigment
   - Why human: Live UAT row. SUMMARY row PENDING.
3. **UAT row 3 — Watercolor Photo reveal stroke, Cmd held at the press**
   - Expected: plain photo print — photo pixels without watercolor effects; transparency per Photo opacity + pen pressure
   - Why human: Live UAT row. SUMMARY row PENDING.
4. **UAT row 4 — Medium photo print, Cmd held**
   - Expected: plain, same as normal (Medium is always plain; Cmd changes nothing there)
   - Why human: Live UAT row. SUMMARY row PENDING.
5. **UAT row 5 — Hold bare H**
   - Expected: the photo peek shows at 100% opacity regardless of the placement compositing opacity; its colour grade preserved; released on keyup / blur
   - Why human: Live UAT row (visual overlay). SUMMARY row PENDING.
6. **UAT row 6 — Auto-color dropdown (260 px)**
   - Expected: three tabs on one row — Auto color | Photo reveal | Photo spray — each with its leading icon (Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa); no label truncation or wrap; tab laws, panels and trigger cues unchanged
   - Why human: Live UAT row (visual layout). SUMMARY row PENDING.
7. **UAT row 7 — Rail swatch icons**
   - Expected: Auto-color canvas AND photo = Image #f59e0b; Photo reveal = ImagePlus #38bdf8; Photo spray = SprayCan #a78bfa with title "Photo spray — press R to return to paint"; manual pick clears
   - Why human: Live UAT row (visible swatch). SUMMARY row PENDING.
8. **UAT row 8 — Shortcuts help modal**
   - Expected: ⇧ + drag "Erode the relief (no paint)"; ⌘ + drag "Photo reveal: plain photo print without water effects"; R "Cycle colour mode: normal → Photo reveal → Auto color → Photo spray"; H "Hold to show photo"
   - Why human: Live UAT row (rendered modal). SUMMARY row PENDING.

### Gaps Summary

No gaps. All 6 must-haves (orb-01..orb-06), the 30 listed artifacts, 5 key links and 6 requirements are VERIFIED against the codebase: the Engine latches are `e.shiftKey` (smoothRelief) and `!e.metaKey` (photoFluid, watercolor group only) with the recorded Stroke / scriptBegin / onStrokeEnd plumbing byte-identical; `planPhotoPeekDraws` emits `opacity: 1` with the layer untouched; the dropdown is 260 px with three 14 px leading icon tabs (Image / ImagePlus / SprayCan); the rail swatch has the five-state colour-source Map with precedence reveal > spray > auto > manual and SprayCan for spray; the shortcuts help rows and seven skill docs match the live bindings; the six app sweep files are comment-only. Verifier-run: package build PASS, targeted package tests 265 passed | 8 skipped, targeted app tests 75 passed, app tsc clean. Status is `human_needed` because the 8 acceptance rows are live UAT (artist sign-off), pending by design — pending live UAT is not counted as a gap.

---

_Verified: 2026-12-29T17:15:11Z_
_Verifier: Claude (gsd-verifier)_
