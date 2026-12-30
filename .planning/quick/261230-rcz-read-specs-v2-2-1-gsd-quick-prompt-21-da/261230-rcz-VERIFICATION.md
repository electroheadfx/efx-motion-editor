---
phase: 261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da
verified: 2026-12-30T19:02:18Z
status: human_needed
score: 12/12 must-haves verified
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Photo spray mode ON (with a photo on the key), open the Paint tab"
    expected: "the Dab brush group is disabled (toggle + five sliders), the title explains the spray uses the dab; the spray paints photo-coloured tips; switching back to Solid color re-enables the group with its remembered toggle/values"
    why_human: "Live visual disabled state, hover title and sprayed tip colours need the artist's eyes in the running app (spec acceptance row 1 — live UAT is the authority)"
  - test: "Photo reveal mode ON"
    expected: "the Dab brush group is disabled; leaving reveal re-enables it with its remembered state"
    why_human: "Live visual disabled state + remembered state in the running app (spec acceptance row 2)"
  - test: "Solid color or Auto color"
    expected: "the Dab brush group is interactive as today (dab scatter with the palette / click colour)"
    why_human: "Live interactive behaviour in the running app (spec acceptance row 3)"
  - test: "Document Photo Reference on the key, NO painted placement; Auto color ON, source Photo"
    expected: "the Photo button is enabled; the stroke samples the reference photo's colours (source Photo); the grid 2/4/16 and continuous Re-sample follow it"
    why_human: "Whether the live strokes actually sample the reference photo's colours needs the artist's live check (spec acceptance row 4)"
  - test: "A painted photo placement (no reference)"
    expected: "the Photo source works as today"
    why_human: "Regression check of the existing painted-placement path in the running app (spec acceptance row 5)"
  - test: "Neither placement nor reference"
    expected: "the Photo button stays greyed, Canvas is the default (unchanged)"
    why_human: "Greyed-button appearance and Canvas default in the running app (spec acceptance row 6)"
  - test: "Photo spray, photo reveal, dab strokes, records"
    expected: "unchanged — every existing record and baseline byte-identical"
    why_human: "Live smoke check that the existing spray/reveal/dab paths and records are unchanged (spec acceptance row 7)"
---

# Quick 261230-rcz: Dab brush gating + Auto-color Photo reference — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-21-dab-brush-gating-and-auto-color-reference.md` and implement it exactly. Scope (app only, no engine/payload change): (1) the Paint-tab Dab brush group (AquarelleGlobalsPanel) is native-disabled whenever aquarelleColorMode() is Photo spray or Photo reveal (the dab gate is normal/auto only) — toggle + five sliders, a short title stating the reason, the per-response dab state untouched, mode signals subscribed; (2) Auto-color Photo source availability mirrors Photo spray — a painted photo placement OR a frame-resolved document Photo Reference (resolvePhotoReferencePlacementAt): autoColorPhotoAvailable + the two effectiveSource seams share one helper, the existing photoSourceSampler (createPhotoPickSampler includeHiddenReference) reads the reference; no sampler change; every existing record and baseline byte-identical.
**Verified:** 2026-12-30T19:02:18Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | rcz-01: ONE pure colour-mode precedence `aquarelleColorModeFrom(reveal, spray, auto)` (reveal > spray > auto > normal) in `aquarelleAutoColor.ts`; `aquarelleColorMode()` delegates with `.peek()` reads | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleAutoColor.ts:172` defines the pure fold; `:179-184` `aquarelleColorMode()` returns `aquarelleColorModeFrom(aquarellePhotoRevealEnabled.peek(), aquarellePhotoSprayEnabled.peek(), aquarelleAutoColorEnabled.peek())`. 8-combination table + delegation test in `aquarelleAutoColor.test.ts` (48 tests passed). |
| 2 | rcz-01: the panel derives the colour mode from narrow `.value` reads of the three mode signals (subscribed — re-renders on a mode change); `dabModeLocked` (mode 'photo' or 'spray') native-disables the `aquarelle-dab-brush-toggle` switch (`disabled={dabModeLocked}`) and the five `GlobalSlider` rows (`disabled={!dabBrushOn || dabModeLocked}`) | ✓ VERIFIED | `AquarelleGlobalsPanel.tsx:211-220` (`dabColorMode` from `aquarellePhotoRevealEnabled.value`, `aquarellePhotoSprayEnabled.value`, `aquarelleAutoColorEnabled.value`; `dabModeLocked`; `dabModeLockedTitle`); switch `:667` `disabled={dabModeLocked}`; five sliders `:676, :685, :694, :703, :712` `disabled={!dabBrushOn || dabModeLocked}`. `aquarelleColorMode()` is never called in the panel (only named in a comment at L210). `effect()` subscription test (1→2→2→3→4→5) passes; `GlobalSwitch` forwards `disabled={props.disabled === true}` to the button (`:172`). |
| 3 | rcz-01: the switch + five slider rows carry the exact row-wrapper title ('Photo spray — the spray uses the dab with photo colour' / 'Photo reveal — the photo print does not use the dab') via the new optional `title?: string` on `GlobalSlider` / `GlobalSwitch` applied to the row div; no standing warning line; Solid color / Auto color stay interactive with no title | ✓ VERIFIED | `AquarelleGlobalsPanel.tsx:123-124` / `:161-162` (title prop on both helpers), `:139` and `:165` (row div `title={props.title}`); `:217-221` exact titles; `:668, :677, ... :713` `title={dabModeLockedTitle}`. No new text node / warning line in the diff (only `title` attributes + comments). Tests: `groupTitles(tree).length === 6` spray/reveal, empty in normal/auto; 73 panel tests pass. |
| 4 | rcz-01: the lock is display-only — the toggle + five `aquarellePhotoTips` values are never written; leaving spray/reveal re-enables the group with its remembered state; the dab gate at the three seams (normal/auto only) is untouched | ✓ VERIFIED | No `setAquarelleDabBrushEnabled` / `setAquarellePhotoTips` call added by the lock (diff shows only `disabled`/`title` props). Spray/reveal tests assert `aquarelleDabBrushEnabled.value === true` and `aquarellePhotoTips.value.count === 7/6` across lock + unlock. `PhysicsPaintStudio.tsx:3231` dab gate (`aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && ...`) has 0 diff lines since the base commit. |
| 5 | rcz-02: ONE helper `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` in `view/aquarellePhotoSource.ts` = `listPhotoObjectRows(frame).length > 0 \|\| (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)` — fail-closed | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarellePhotoSource.ts:104-113` exact formula (imports `listPhotoObjectRows` `:44`, `AutoColorSource` type `:41`). 7-test matrix in `aquarellePhotoSource.test.ts` (placement-only + frame recorded, reference-only, neither, null verdict, no layerId / invalid widths 0 / -5 / NaN / Infinity, placement true with invalid width, the 4 `effectiveAutoColorSource` pairs). |
| 6 | rcz-02: the render-body `const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);` still feeds `photoSourceAvailable: autoColorPhotoAvailable` (toolRail + rightPanel -> AutoColorPanel Photo button enables on a reference-only key) | ✓ VERIFIED | `PhysicsPaintStudio.tsx:8243` exact render-body line; `:8273` (toolRail bundle) and `:8636` (rightPanel factory) `photoSourceAvailable: autoColorPhotoAvailable,`. `PhysicsPaintAutoColorMenu.test.ts` new test: `photoSourceAvailable: true` -> Photo button `disabled === false`, `aria-pressed === true`, title 'Sample the photo only'. Both memo dep arrays still carry `autoColorPhotoAvailable` (`:8259` toolRail resolve, `:8544` rightPanel resolve). |
| 7 | rcz-02: the press seam and the move seam compute `effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))`; `listPhotoObjectRows` no longer appears in the Auto-color seams | ✓ VERIFIED | `PhysicsPaintStudio.tsx:3070-3072` (press) and `:3120-3122` (move) — identical wrapped calls; `effectiveAutoColorSource` defined at `aquarellePhotoSource.ts:121-123`. Grep: `autoColorPhotoSourceAvailable(` ×3 (`:3072, :3122, :8243`), `effectiveAutoColorSource(` ×2; `listPhotoObjectRows(` in the seam slice (`handleAquarelleAutoColorSample` → `handleToggleAquarellePicker`) = 0; old `listPhotoObjectRows(currentFrame).length === 0` = 0 hits. Studio source pins assert the same counts. |
| 8 | rcz-02: `buildAquarellePickSource` / the sampler (`createPhotoPickSampler(..., { includeHiddenReference: true })`), the `photoTipsPhotoAvailable` block and the memo dep arrays are unchanged | ✓ VERIFIED | Studio diff since base has exactly 4 hunks: import line `:125`, press seam `:3065`, move seam `:3115`, render body `:8231`; `buildAquarellePickSource` / `includeHiddenReference` (`:2981`) / `photoTipsPhotoAvailable` (`:8552-8560`) / the `photoRevealFollowOpacity` IIFE (`:8248-8256`) / both memo dep arrays are outside the diff (context lines only). |
| 9 | rcz-03: the dab gate, Photo spray / Photo reveal laws, the samplers, the engine, payload / codec / Roto / AQTL, the per-response dab memory and every existing record and baseline are untouched; no new dependency | ✓ VERIFIED | `git diff --stat 3a7906567 HEAD` = 13 files (9 app source/test + 4 skill docs). `git diff --stat 3a7906567 HEAD -- packages/efx-watercolor package.json app/package.json pnpm-lock.yaml app/pnpm-lock.yaml` = empty. `git status --porcelain packages/efx-watercolor` = empty (before and after the package build). |
| 10 | rcz-03: `git status --porcelain packages/efx-watercolor` is empty after the full gate chain (package build + check + vitest green; app tsc clean; full app vitest green except the tolerated pre-existing failures PhysicsPaintReferenceGhost / projectIoFailureDialog / PhysicsPaintLoopClipRail / flaky physicPaintBridge) | ✓ VERIFIED | Re-run by the verifier: `pnpm --dir packages/efx-watercolor run build` exit 0; `run check` exit 0; `exec vitest run` 80 files, 2160 passed \| 8 skipped. `pnpm --dir app exec tsc --noEmit` exit 0. Full `pnpm --dir app exec vitest run`: `Test Files 3 failed \| 533 passed \| 2 skipped (538)` — failures are exactly `PhysicsPaintReferenceGhost.test.ts` (x8), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (x1), `projectIoFailureDialog.test.ts` (x1) — all tolerated; no failure in any file this quick touched; `physicPaintBridge.test.ts` did not fail this run. |
| 11 | rcz-03: the four skill docs describe the two new laws | ✓ VERIFIED | `photo-tips.md` (+49/-11): colour-modes lock paragraph, Auto-color availability mirror paragraph, Paint-tab UI `title` wiring paragraph; `efx-paint-solid-bristle/SKILL.md` description keywords (dab lock, `aquarelleColorModeFrom`, `dabModeLocked`); `efx-paint-auto-color/SKILL.md` (keywords + availability paragraph + Photo button note + Paint-tab dab lock bullet); `efx-studio-paint/SKILL.md` router keywords. Read the diff. |
| 12 | rcz-03: `261230-rcz-SUMMARY.md` written with rcz-01..rcz-03 evidence and the spec acceptance rows 1-7 verbatim PENDING | ✓ VERIFIED | `261230-rcz-SUMMARY.md` exists (untracked, orchestrator commits); "Requirements evidence" section covers rcz-01..rcz-03 with file/test evidence; "Artist live-UAT — PENDING" table rows 1-7 match the spec's Acceptance rows verbatim, each marked `PENDING`. |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | `aquarelleColorModeFrom` + delegating `aquarelleColorMode` | ✓ VERIFIED | Lines 172 / 179-184; helpers never touched elsewhere; 22 lines changed. |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | `title` prop on `GlobalSlider`/`GlobalSwitch`; `dabColorMode`/`dabModeLocked`/`dabModeLockedTitle`; disabled + title wiring on 1 switch + 5 sliders | ✓ VERIFIED | 50 lines changed; all six control rows wired; no state writes. |
| `app/src/components/physic-paint/view/aquarellePhotoSource.ts` | `autoColorPhotoSourceAvailable` + `effectiveAutoColorSource` | ✓ VERIFIED | Lines 104-113 and 121-123; `listPhotoObjectRows` + `AutoColorSource` imports; header comment. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 3 helper calls, 0 `listPhotoObjectRows(` in the seams, old ternary gone | ✓ VERIFIED | Import `:125`; seams `:3070-3072` / `:3120-3122`; render body `:8243`; 4 hunks only. |
| `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` | 8-combination table + delegation | ✓ VERIFIED | New describe `quick 261230-rcz — aquarelleColorModeFrom (the ONE colour-mode precedence)`; file green (48 tests). |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | 4 new mode-lock tests + effect subscription + click test anchored in normal mode | ✓ VERIFIED | 138 lines changed; `dabToggleRaw()` / `groupTitles()` helpers; `@preact/signals` `effect` import; file green (73 tests). |
| `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts` | `aquarellePhotoDesignation` mock + 7 availability/downgrade tests | ✓ VERIFIED | 65 lines added; hoisted state `photoRows` / `photoRowFrames` reset; file green. |
| `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` | Availability source pins (render body + seams) + jgk import pin update | ✓ VERIFIED | Test renamed and updated (counts 2 / 2 / 0; studio 3 / 2); file green (545 tests). |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` | Photo button enabled on `photoSourceAvailable: true` | ✓ VERIFIED | New test `quick 261230-rcz: the Photo source enables on a reference-only key (photoSourceAvailable true)`; file green (38 tests). |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` | The two laws + UI wiring | ✓ VERIFIED | Diff read (+49/-11). |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | Keywords + availability paragraph + panel note + dab lock bullet | ✓ VERIFIED | Diff read (+34). |
| `.claude/skills/efx-studio-paint/SKILL.md` | Router keywords | ✓ VERIFIED | Description keywords added. |
| `.claude/skills/efx-paint-solid-bristle/SKILL.md` | Description keywords | ✓ VERIFIED | Description keywords added (dab lock line). |
| `.planning/quick/.../261230-rcz-SUMMARY.md` | rcz-01..rcz-03 evidence + acceptance rows 1-7 PENDING | ✓ VERIFIED | Present, untracked for orchestrator commit. |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `AquarelleGlobalsPanel.tsx` | `aquarelleAutoColor.ts` | narrow `.value` reads of the three mode signals -> `aquarelleColorModeFrom` -> `dabModeLocked` -> `disabled={dabModeLocked}` on the switch / `disabled={!dabBrushOn || dabModeLocked}` on the five sliders + row-wrapper title | WIRED | Import `:89`; render body `:211-220`; wiring `:667-668, :676-677, :685-686, :694-695, :703-704, :712-713`. |
| `AquarelleGlobalsPanel.tsx` | `shared/SliderStepper.tsx` | optional `title` prop applied to the row wrapper div (`SliderStepper` has no title prop); `disabled` still reaches `SliderStepper` through its `disabled` prop | WIRED | `GlobalSlider` `:139` row div `title={props.title}`, `:148` `disabled={props.disabled === true}` to `SliderStepper`; `GlobalSwitch` `:165` row div `title={props.title}`, `:172` button `disabled={props.disabled === true}`. |
| `PhysicsPaintStudio.tsx` | `view/aquarellePhotoSource.ts` | render body + both seams call the shared helpers | WIRED | `:3072` press, `:3122` move, `:8243` render body; counts 3 / 2. |
| `view/aquarellePhotoSource.ts` | `view/aquarellePhotoDesignation.ts` | `listPhotoObjectRows(frame).length > 0 \|\| (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)` — fail-closed mirror of `photoTipsPhotoAvailable` | WIRED | Import `:44`; helper `:104-113`; tests assert the frame is forwarded (`photoRowFrames` `[5]`). |
| `PhysicsPaintStudio.tsx` | `view/PhysicsPaintAutoColorPanels.tsx` | `photoSourceAvailable: autoColorPhotoAvailable` (toolRail `:8273` + rightPanel `:8636`) -> AutoColorPanel Photo button enables on a reference-only key | WIRED | Both occurrences present; menu test exercises the prop. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `AquarelleGlobalsPanel.tsx` dab group | `dabColorMode` / `dabModeLocked` | the three `@preact/signals` mode signals (narrow `.value` reads), through the pure `aquarelleColorModeFrom` | Yes (real signal state; `effect()` subscription test drives a real value change and the materialized tree flips the lock) | ✓ FLOWING |
| `PhysicsPaintStudio.tsx` Auto-color availability | `autoColorPhotoAvailable` | `autoColorPhotoSourceAvailable` -> `listPhotoObjectRows` (`aquarelleStrokesRevision` signal) + `resolvePhotoReferencePlacementAt` (`getDocument` + `getReferenceSourceFrameVerdict`), re-evaluated on `efxPaintVersion` + `aquarelleStrokesRevision` voids | Yes (workspace helpers, not a static literal; fail-closed matrix tested) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Targeted suites for the quick | `pnpm --dir app exec vitest run aquarelleAutoColor.test.ts AquarelleGlobalsPanel.test.ts aquarellePhotoSource.test.ts PhysicsPaintStudio.test.ts PhysicsPaintAutoColorMenu.test.ts RightPanelColorModesTab.test.ts PhysicsPaintToolRail.test.ts AquarelleParamsPanel.test.tsx` | `Test Files 8 passed (8)`, `Tests 755 passed (755)` | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Full app suite (run once) | `pnpm --dir app exec vitest run` | `Test Files 3 failed \| 533 passed \| 2 skipped (538)` — failures only in the tolerated `PhysicsPaintReferenceGhost` (x8), `PhysicsPaintLoopClipRail` (x1), `projectIoFailureDialog` (x1); no failure in any touched file | ✓ PASS (tolerated pre-existing only) |
| Package identity gates | `pnpm --dir packages/efx-watercolor run build && run check && exec vitest run` | build exit 0, check exit 0, `Test Files 80 passed (80)`, `Tests 2160 passed \| 8 skipped (2168)` | ✓ PASS |
| Package identity clean | `git status --porcelain packages/efx-watercolor` | empty (before and after the build) | ✓ PASS |
| ONE availability helper at 3 call sites | `grep -o "autoColorPhotoSourceAvailable(" PhysicsPaintStudio.tsx \| wc -l` | 3 (`:3072, :3122, :8243`) | ✓ PASS |
| ONE seam downgrade law at 2 seams | `grep -o "effectiveAutoColorSource(" PhysicsPaintStudio.tsx \| wc -l` | 2 (`:3070, :3120`) | ✓ PASS |
| Old seam ternary removed | `grep "listPhotoObjectRows(currentFrame).length === 0" PhysicsPaintStudio.tsx` | no hits | ✓ PASS |
| `listPhotoObjectRows(` absent from the seam slice | sed slice between `handleAquarelleAutoColorSample = useCallback(` and `handleToggleAquarellePicker = useCallback(` | no hits | ✓ PASS |
| Panel never peeks the mode | `grep "aquarelleColorMode(" AquarelleGlobalsPanel.tsx` | only a comment mention (`:210`); no call | ✓ PASS |
| No new dependency | `git diff --stat 3a7906567 HEAD -- package.json app/package.json pnpm-lock.yaml app/pnpm-lock.yaml` | empty | ✓ PASS |

### Probe Execution

N/A — this quick declares no probes and implies none (app-only UI gating + availability helper; no migration/tooling phase).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| rcz-01 | Task 1 | Paint-tab Dab brush group locked (native disabled + exact titles) in Photo spray / Photo reveal through ONE `aquarelleColorModeFrom`; state untouched; mode signals subscribed | ✓ SATISFIED | Truths 1-4; `AquarelleGlobalsPanel.test.ts` (73 tests) + `aquarelleAutoColor.test.ts` (48 tests) pass. |
| rcz-02 | Task 2 | Auto-color Photo source availability mirrors Photo spray (placement OR frame-resolved Photo Reference); ONE helper shared by render body + both seams; sampler and memo deps unchanged | ✓ SATISFIED | Truths 5-8; `aquarellePhotoSource.test.ts`, `PhysicsPaintStudio.test.ts` (545 tests), `PhysicsPaintAutoColorMenu.test.ts` (38 tests) pass. |
| rcz-03 | Task 3 | Not changed (dab gate, spray/reveal laws, samplers, engine, payload/codec/Roto/AQTL, per-response memory, records/baselines); no new dependency; gates green; package identity empty; four skill docs; SUMMARY with rows 1-7 PENDING | ✓ SATISFIED | Truths 9-12; diff scope 13 files; package diff empty; gates re-run green by the verifier. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No debt markers (`TBD`/`FIXME`/`XXX`) introduced — diff scan returns none | — | — |
| — | — | No stub/placeholder introduced; the panel lock is wired to the real mode signals and the availability helper reads real workspace data | — | — |

### Human Verification Required

Automated checks all pass, but the spec's Acceptance section lists 7 live-UAT rows — the visual disabled state, the hover title, the live spray tip colours and the reference-only Auto-color sampling can only be judged by the artist in the running app (live UAT is the authority; the project's standing rule is automated-ready until live UAT passes).

### 1. Photo spray dab lock (spec row 1)

**Test:** Photo spray mode ON (with a photo on the key), open the Paint tab.
**Expected:** the Dab brush group is disabled (toggle + five sliders), the title explains the spray uses the dab; the spray paints photo-coloured tips; switching back to Solid color re-enables the group with its remembered toggle/values.
**Why human:** live disabled look + hover title + sprayed tip colours.

### 2. Photo reveal dab lock (spec row 2)

**Test:** Photo reveal mode ON.
**Expected:** the Dab brush group is disabled; leaving reveal re-enables it with its remembered state.
**Why human:** live disabled look + remembered state.

### 3. Interactive in Solid color / Auto color (spec row 3)

**Test:** Solid color or Auto color.
**Expected:** the Dab brush group is interactive as today (dab scatter with the palette / click colour).
**Why human:** live interactive behaviour.

### 4. Auto-color Photo source on a reference-only key (spec row 4)

**Test:** Document Photo Reference on the key, NO painted placement; Auto color ON, source Photo.
**Expected:** the Photo button is enabled; the stroke samples the reference photo's colours (source Photo); the grid 2/4/16 and continuous Re-sample follow it.
**Why human:** whether the live strokes actually sample the reference photo's colours.

### 5. Painted photo placement (spec row 5)

**Test:** A painted photo placement (no reference).
**Expected:** the Photo source works as today.
**Why human:** regression check of the existing path in the running app.

### 6. Neither placement nor reference (spec row 6)

**Test:** Neither placement nor reference.
**Expected:** the Photo button stays greyed, Canvas is the default (unchanged).
**Why human:** greyed-button appearance + Canvas default in the running app.

### 7. Unchanged spray / reveal / dab / records (spec row 7)

**Test:** Photo spray, photo reveal, dab strokes, records.
**Expected:** unchanged — every existing record and baseline byte-identical.
**Why human:** live smoke check (the automated package identity + baseline check passed).

### Gaps Summary

No gaps found. All 12 must-have truths are verified in the codebase and re-exercised by the verifier (8 targeted suites / 755 tests, app tsc clean, full app suite failing only the 3 tolerated pre-existing files, package build/check/vitest green with an empty package diff). Three commits (`e63ea3b46`, `423a33e7e`, `8da1c6681`) carry the work. The only remaining items are the spec's 7 human live-UAT rows, which are PENDING — hence `human_needed`.

---

_Verified: 2026-12-30T19:02:18Z_
_Verifier: Claude (gsd-verifier)_
