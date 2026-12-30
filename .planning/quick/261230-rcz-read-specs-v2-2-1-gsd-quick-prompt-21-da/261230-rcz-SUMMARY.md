---
phase: 261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da
plan: 01
subsystem: paint-color-modes
tags: [physic-paint, aquarelle, auto-color, photo-reference, dab-brush, photo-spray, photo-reveal, preact-signals, tdd]

# Dependency graph
requires: []
provides:
  - "ONE colour-mode precedence aquarelleColorModeFrom(reveal, spray, auto) in view/aquarelleAutoColor.ts (reveal > spray > auto > normal); aquarelleColorMode() delegates via .peek()"
  - "Paint-tab Dab brush group native-disabled in Photo spray / Photo reveal with the exact row-wrapper titles (GlobalSlider / GlobalSwitch optional title prop on the row wrapper; state untouched; mode signals subscribed)"
  - "autoColorPhotoSourceAvailable(frame, layerId, projectWidth) + effectiveAutoColorSource(requested, photoAvailable) in view/aquarellePhotoSource.ts shared by the render-body autoColorPhotoAvailable and the two Auto-color sampling seams; a reference-only key enables the Photo source; sampler and memo deps unchanged"
  - "four skill docs describe the two laws (photo-tips.md + three SKILL.md descriptions)"
affects: [efx-paint-solid-bristle, efx-paint-auto-color, efx-studio-paint, AquarelleGlobalsPanel, PhysicsPaintStudio, PhysicsPaintAutoColorPanels]

# Actuals (#2632) — same estimateTokens scale (chars/4) as the plan's estimate: Read output (~460k chars) + diff (69,048 chars) + verification output (~20k chars).
actuals:
  tokens: 137000
  basis: touched
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ONE pure precedence fold (aquarelleColorModeFrom) with a signal-peeking delegator (aquarelleColorMode) — render bodies subscribe with narrow .value reads and pass the booleans to the fold"
    - "row-wrapper title prop on GlobalSlider / GlobalSwitch (SliderStepper has no title prop)"
    - "ONE fail-closed availability helper (autoColorPhotoSourceAvailable) shared by the render body + the two seams; pure effectiveAutoColorSource downgrade"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoSource.ts
    - app/src/components/physic-paint/view/aquarellePhotoSource.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "ONE colour-mode precedence law aquarelleColorModeFrom(reveal, spray, auto) (reveal > spray > auto > normal); aquarelleColorMode() delegates with .peek(); the panel render body reads the three mode signals with narrow .value reads and never calls aquarelleColorMode()"
  - "The dab group lock is display-only: disabled + row-wrapper title derived from the mode; the toggle and the five aquarellePhotoTips values are never written; leaving spray/reveal re-enables the group with the remembered state"
  - "Exact row-wrapper titles: 'Photo spray — the spray uses the dab with photo colour' / 'Photo reveal — the photo print does not use the dab'"
  - "GlobalSlider / GlobalSwitch gained an optional title?: string applied to the row wrapper div (SliderStepper has no title prop); disabled still reaches SliderStepper through its disabled prop"
  - "autoColorPhotoSourceAvailable + effectiveAutoColorSource live in view/aquarellePhotoSource.ts: painted placement (listPhotoObjectRows(frame).length > 0) OR frame-resolved document Photo Reference (resolvePhotoReferencePlacementAt); fail-closed"
  - "Render body reads launchContext?.layerId; the two sampling seams read launchContextRef.current?.layerId (the ref is freshest inside handlers)"
  - "Memo dep arrays unchanged: the render body voids efxPaintVersion.value + aquarelleStrokesRevision.value and autoColorPhotoAvailable was already a dep of both memos"
  - "The sampler (createPhotoPickSampler(..., { includeHiddenReference: true })) is unchanged; photoTipsPhotoAvailable untouched; the existing photoSourceAvailable prop enables the AutoColorPanel Photo button on a reference-only key"
  - "No new dependency, no persisted key, no payload/codec/Roto/AQTL change, no CSS rule change; packages/efx-watercolor untouched (identity check empty)"

patterns-established:
  - "ONE pure precedence fold + signal-peeking delegator: render bodies subscribe with narrow .value reads and pass the booleans to the fold"

requirements-completed: [rcz-01, rcz-02, rcz-03]

# Measured from the plan ledger (.git/gsd-plan-head-before-261230-rcz-01) (#3968).
commits: 3
plan_head_before: 3a7906567485ccb4120b1a56e793fcfaf1071096
plan_head_after: 8da1c6681732fa8d598a319860f05beddc12fc60

coverage:
  - id: D1
    description: "Paint-tab Dab brush group locked in Photo spray / Photo reveal — ONE pure precedence aquarelleColorModeFrom (aquarelleColorMode() delegates), the three mode signals subscribed with narrow .value reads, native-disabled switch + five sliders with the exact row-wrapper titles, dab state untouched"
    requirement: "rcz-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts#quick 261230-rcz — aquarelleColorModeFrom (the ONE colour-mode precedence)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts#locks the group and the five sliders in Photo spray with the title, keeping the remembered state"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts#locks the group in Photo reveal with its own title and re-enables on leaving"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts#stays interactive with no title in Solid color and Auto color"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts#subscribes to the three colour-mode signals so a mode change re-renders the panel"
        status: pass
    human_judgment: false
  - id: D2
    description: "Auto-color Photo source availability mirrors Photo spray — autoColorPhotoSourceAvailable + effectiveAutoColorSource shared by the render-body autoColorPhotoAvailable and the two sampling seams; Photo button enables on a reference-only key; sampler and memo deps unchanged"
    requirement: "rcz-02"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoSource.test.ts#autoColorPhotoSourceAvailable + effectiveAutoColorSource (quick 261230-rcz)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#quick 261218-vgz UAT round 7 + quick 261230-rcz: the Photo source availability mirrors Photo spray and a key without a photo source defaults Auto-color to Canvas"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts#quick 261230-rcz: the Photo source enables on a reference-only key (photoSourceAvailable true)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Four skill docs describe the two new laws; full gate chain green (app tsc clean, full app vitest green except the tolerated pre-existing failures, package build/check/vitest green, package identity empty); SUMMARY with rcz-01..rcz-03 evidence and acceptance rows 1-7 PENDING"
    requirement: "rcz-03"
    verification:
      - kind: other
        ref: "pnpm --dir app exec tsc --noEmit"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec vitest run (3 tolerated pre-existing failed files: PhysicsPaintReferenceGhost x8, projectIoFailureDialog x1, PhysicsPaintLoopClipRail x1)"
        status: pass
      - kind: other
        ref: "pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run (80 files, 2160 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Artist live UAT rows 1-3 — the dab group disabled + titled in Photo spray (toggle + five sliders; spray paints photo-coloured tips; back to Solid color re-enables with remembered toggle/values) and Photo reveal (disabled; leaving re-enables), interactive as today in Solid color / Auto color"
    requirement: "rcz-01"
    verification: []
    human_judgment: true
    rationale: "The disabled look, the hover titles and the remembered toggle/values during live painting need the artist's eyes in the running app; live UAT is the authority — APPROVED (artist) live UAT 2026-12-30 (7/7 rows)"
  - id: D5
    description: "Artist live UAT rows 4-7 — Auto-color Photo source on a reference-only key (Photo button enabled, samples the reference photo's colours, grid 2/4/16 + continuous Re-sample follow); painted placement unchanged; neither -> Photo greyed + Canvas default; records/baselines byte-identical"
    requirement: "rcz-02"
    verification: []
    human_judgment: true
    rationale: "Whether the strokes sample the reference photo's colours live, and the greyed Photo button read correctly, needs the artist's live check; live UAT is the authority — APPROVED (artist) live UAT 2026-12-30 (7/7 rows)"

# Metrics
duration: 10min
completed: 2026-12-30
status: complete
---

# Quick 261230-rcz: Dab brush gating + Auto-color Photo reference Summary

**The Paint-tab Dab brush group locks (native disabled + row-wrapper title) in Photo spray / Photo reveal through ONE `aquarelleColorModeFrom` precedence, and the Auto-color Photo source now enables on a frame-resolved document Photo Reference shared by the render body and both sampling seams**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-30T18:49:22Z
- **Completed:** 2026-12-30T18:59:30Z
- **Tasks:** 3
- **Files modified:** 13 (9 app source/test + 4 skill docs)

## Accomplishments

- ONE colour-mode precedence law `aquarelleColorModeFrom(reveal, spray, auto)` (reveal > spray > auto > normal) in `view/aquarelleAutoColor.ts`; `aquarelleColorMode()` delegates with `.peek()` reads; the 8-combination table pinned.
- The Paint-tab "Dab brush" group in `view/AquarelleGlobalsPanel.tsx` is native-disabled in Photo spray / Photo reveal: `GlobalSwitch disabled={dabModeLocked}` + five `GlobalSlider` rows `disabled={!dabBrushOn || dabModeLocked}`, each with the row-wrapper `title`; no standing warning line; the toggle and the five `aquarellePhotoTips` values are never written by the lock; the panel subscribes to the three mode signals via narrow `.value` reads (effect() subscription test: 1 -> 2 (spray ON) -> 2 (repeat) -> 3 (spray OFF) -> 4 (auto ON, unlocked) -> 5 (reveal ON, locked, reveal title)).
- `GlobalSlider` / `GlobalSwitch` gained an optional `title?: string` applied to the row wrapper div (`SliderStepper` and `RuleSectionHeader` have no `title` prop); the 6 titled nodes are the switch + five sliders, pinned in the panel test.
- ONE Auto-color Photo availability helper `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` = `listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)` (fail-closed) and `effectiveAutoColorSource(requested, photoAvailable)` ('photo' downgrades to 'canvas' only when no photo source exists) in `view/aquarellePhotoSource.ts`.
- `PhysicsPaintStudio.tsx`: the render-body `autoColorPhotoAvailable` = `autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth)` (feeds `photoSourceAvailable` -> AutoColorPanel Photo button -> enabled on a reference-only key); both Auto-color sampling seams (press + pointermove) compute `effectiveSource = effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))`; the old `listPhotoObjectRows(currentFrame).length === 0` seam ternary is gone (0 hits); the sampler, `photoTipsPhotoAvailable` and the memo dep arrays are unchanged.
- Four skill docs updated: `references/photo-tips.md` (colour-modes lock law + Auto-color availability mirror + Paint-tab UI title wiring), `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md` descriptions + paragraphs.
- Full gate chain green; `packages/efx-watercolor` identity empty.

## Task Commits

1. **Task 1 (rcz-01): lock the Paint-tab dab group in Photo spray / Photo reveal** - `e63ea3b46` (feat)
2. **Task 2 (rcz-02): Auto-color Photo source from the document Photo Reference** - `423a33e7e` (feat)
3. **Task 3 (rcz-03): skill docs for the dab group lock and the Auto-color Photo reference** - `8da1c6681` (docs)

**Plan metadata:** committed by the orchestrator (SUMMARY/STATE/PLAN left uncommitted by the executor).

## Requirements evidence

- **rcz-01** (mode-locked Paint-tab dab group + ONE precedence): `aquarelleColorModeFrom` + delegating `aquarelleColorMode` in `view/aquarelleAutoColor.ts`; `AquarelleGlobalsPanel.tsx` reads `aquarellePhotoRevealEnabled.value` / `aquarellePhotoSprayEnabled.value` / `aquarelleAutoColorEnabled.value`, `dabModeLocked = dabColorMode === 'photo' || dabColorMode === 'spray'`, titles `Photo spray — the spray uses the dab with photo colour` / `Photo reveal — the photo print does not use the dab`; tests: `aquarelleAutoColor.test.ts` describe `quick 261230-rcz — aquarelleColorModeFrom (the ONE colour-mode precedence)` (8-combination table + delegation check), `AquarelleGlobalsPanel.test.ts` four new tests (spray lock + remembered state, reveal lock + re-enable, interactive in Solid color / Auto color, `effect()` subscription counts 1→2→2→3→4→5); the existing dab click test runs in normal mode and asserts `aquarelleColorMode()` `'normal'`; Task 1 verify: 3 files / 130 tests passed, tsc clean.
- **rcz-02** (Auto-color Photo source mirrors Photo spray): `autoColorPhotoSourceAvailable` + `effectiveAutoColorSource` in `view/aquarellePhotoSource.ts`; `PhysicsPaintStudio.tsx` L125 import, L3070-3072 (press seam) and L3120-3122 (move seam) `effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))`, L8243 render-body `autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth)`; grep counts: `autoColorPhotoSourceAvailable(` = 3 in the Studio, `effectiveAutoColorSource(` = 2, `listPhotoObjectRows(currentFrame).length === 0` = 0; tests: `aquarellePhotoSource.test.ts` describe `autoColorPhotoSourceAvailable + effectiveAutoColorSource (quick 261230-rcz)` (7 tests: placement only + frame recorded, reference-only, neither, verdict null, no layerId / invalid widths, placement true with invalid width and no layer, the 4 effectiveAutoColorSource pairs), `PhysicsPaintStudio.test.ts` source pins (render-body pin, seam counts 2 / 2, `listPhotoObjectRows(` 0 in the seam slice, `source: effectiveSource,`, `photoSourceAvailable: autoColorPhotoAvailable,`, studio counts 3 / 2; the jgk import pin updated to the new import line), `PhysicsPaintAutoColorMenu.test.ts` `quick 261230-rcz: the Photo source enables on a reference-only key (photoSourceAvailable true)` (Photo button enabled + pressed + title 'Sample the photo only'); Task 2 verify: 5 files / 625 tests passed, tsc clean.
- **rcz-03** (docs + gates + SUMMARY): the four skill docs below; the full gate chain (below); this SUMMARY with acceptance rows 1-7 PENDING.

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` - `aquarelleColorModeFrom(reveal, spray, auto)` pure precedence; `aquarelleColorMode()` delegates with `.peek()`
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` - 8-combination precedence table + delegation check
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` - `title?: string` on `GlobalSlider` / `GlobalSwitch` (row wrapper div); `dabColorMode` / `dabModeLocked` / `dabModeLockedTitle` from narrow `.value` reads; switch `disabled={dabModeLocked}`, five sliders `disabled={!dabBrushOn || dabModeLocked}`, `title={dabModeLockedTitle}` on all six
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` - `effect()` import, `dabToggleRaw()` / `groupTitles()` helpers, 4 new mode-lock tests, click test anchored in normal mode
- `app/src/components/physic-paint/view/aquarellePhotoSource.ts` - `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` + `effectiveAutoColorSource(requested, photoAvailable)` (fail-closed; `AutoColorSource` type import)
- `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts` - `aquarellePhotoDesignation` mock + 7 availability / downgrade tests
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - import line; render-body `autoColorPhotoAvailable` via the helper; both seams via `effectiveAutoColorSource` + the helper; old seam ternary removed
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - availability source pins (render body + seams) + updated jgk import pin
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` - Photo button enabled on a reference-only key
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` - colour-modes lock law, Auto-color availability mirror, Paint-tab UI title wiring
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` - description keywords (dab lock, `aquarelleColorModeFrom`, `dabModeLocked`)
- `.claude/skills/efx-paint-auto-color/SKILL.md` - description keywords, availability paragraph, Photo button note, Paint-tab dab lock bullet
- `.claude/skills/efx-studio-paint/SKILL.md` - router keywords (`autoColorPhotoSourceAvailable`, `effectiveAutoColorSource`, `aquarelleColorModeFrom`, dab lock)

## Gate results (verbatim)

Task 1 `<verify>` (targeted vitest + tsc):

```
 Test Files  3 passed (3)
      Tests  130 passed (130)
tsc --noEmit: clean (exit 0)
```

Task 2 `<verify>` (targeted vitest + tsc):

```
 Test Files  5 passed (5)
      Tests  625 passed (625)
tsc --noEmit: clean (exit 0)
```

Task 3 full gate chain (from the repo root):

- `pnpm --dir app exec tsc --noEmit` → `TSC_CLEAN` (exit 0).
- `pnpm --dir app exec vitest run` → exit 1 with exactly the tolerated pre-existing failures:

```
 Test Files  3 failed | 533 passed | 2 skipped (538)
      Tests  10 failed | 11675 passed | 1 skipped | 96 todo (11782)
   Start at  19:58:03
   Duration  25.15s (transform 17.82s, setup 0ms, collect 175.17s, tests 80.05s, environment 51ms, prepare 16.32s)
```

  Failed files (confirmed by file): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8), `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` (1), `src/lib/projectIoFailureDialog.test.ts` (1) — all tolerated pre-existing; no NEW failure in any file this quick touched; flaky `physicPaintBridge.test.ts` did not fail this run.
- `pnpm --dir packages/efx-watercolor run build` → tsup ESM + DTS build success; `pnpm --dir packages/efx-watercolor run check` → tsc --noEmit exit 0; `pnpm --dir packages/efx-watercolor exec vitest run` →

```
 Test Files  80 passed (80)
      Tests  2160 passed | 8 skipped (2168)
   Duration  4.01s
```

- `git status --porcelain packages/efx-watercolor` → EMPTY (`PACKAGE_IDENTITY_EMPTY`).
- Plan `<verification>` greps:
  - `aquarelleColorModeFrom` in `aquarelleAutoColor.ts` → 2 (definition + delegation); `dabModeLocked` in `AquarelleGlobalsPanel.tsx` → 10 (switch + five sliders + declarations/title)
  - `autoColorPhotoSourceAvailable` in `aquarellePhotoSource.ts` → 3 (header comment x2 + definition); `effectiveAutoColorSource` in `aquarellePhotoSource.ts` → 2 (header comment + definition); in `PhysicsPaintStudio.tsx` → `autoColorPhotoSourceAvailable(` ×3 (L3072, L3122, L8243), `effectiveAutoColorSource(` ×2 (L3070, L3120)
  - `listPhotoObjectRows(currentFrame).length === 0` in `PhysicsPaintStudio.tsx` → 0 hits

## Decisions Made

- ONE colour-mode precedence law `aquarelleColorModeFrom(reveal, spray, auto)` (reveal > spray > auto > normal); `aquarelleColorMode()` delegates with `.peek()`; the panel render body reads the three mode signals with narrow `.value` reads and never calls `aquarelleColorMode()` (a peek would not subscribe).
- The lock is display-only: `disabled` + row-wrapper `title` derived from the mode; the toggle and the five `aquarellePhotoTips` values are never written; leaving spray/reveal re-enables the group with its remembered state.
- Exact row-wrapper titles: `Photo spray — the spray uses the dab with photo colour` / `Photo reveal — the photo print does not use the dab`.
- `GlobalSlider` / `GlobalSwitch` gained an optional `title?: string` applied to the row wrapper div (`SliderStepper` has no `title` prop); `disabled` still reaches `SliderStepper` through its `disabled` prop.
- `autoColorPhotoSourceAvailable` + `effectiveAutoColorSource` live in `view/aquarellePhotoSource.ts` (painted placement OR frame-resolved document Photo Reference; fail-closed).
- Render body reads `launchContext?.layerId`; the two sampling seams read `launchContextRef.current?.layerId` (the ref is freshest inside handlers).
- Memo dep arrays unchanged: the render body voids `efxPaintVersion.value` + `aquarelleStrokesRevision.value`, and `autoColorPhotoAvailable` was already a dep of both memos.
- The sampler (`createPhotoPickSampler(..., { includeHiddenReference: true })`) is unchanged; `photoTipsPhotoAvailable` is untouched; the AutoColorPanel Photo button enables through the existing `photoSourceAvailable` prop on a reference-only key.
- No new dependency, no persisted key, no payload/codec/Roto/AQTL change, no CSS rule change; `packages/efx-watercolor` untouched (identity check empty).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Unused `aquarellePhotoSprayEnabled` import after the dab click test moved to normal mode**
- **Found during:** Task 1 (post-edit `tsc --noEmit`)
- **Issue:** `TS6133: 'aquarellePhotoSprayEnabled' is declared but its value is never read` in `AquarelleGlobalsPanel.test.ts` — the existing click test no longer sets spray ON (it runs in normal mode).
- **Fix:** removed `aquarellePhotoSprayEnabled` from the test import block.
- **Files modified:** `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`
- **Verification:** `tsc --noEmit` exit 0; targeted run `3 passed (3)`, `130 passed (130)`.
- **Committed in:** `e63ea3b46` (Task 1 commit)

**2. [Rule 1 - Bug] Existing jgk import pin broken by the planned aquarellePhotoSource import line**
- **Found during:** Task 2 (targeted vitest)
- **Issue:** `PhysicsPaintStudio.test.ts:2511` pinned the old `./view/aquarellePhotoSource` import line verbatim; the plan's Task 2 makes that import line carry `autoColorPhotoSourceAvailable` + `effectiveAutoColorSource`.
- **Fix:** updated the pin to the new import line `import { autoColorPhotoSourceAvailable, effectiveAutoColorSource, photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from './view/aquarellePhotoSource';`.
- **Files modified:** `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`
- **Verification:** targeted run `5 passed (5)`, `625 passed (625)`; `tsc --noEmit` clean.
- **Committed in:** `423a33e7e` (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug). No architectural change; no scope creep — both fixes track the plan's own deliverables.

## Issues Encountered

- None beyond the two auto-fixed items above. Pre-existing tolerated failures left untouched (out of scope).

## TDD Gate Compliance

**Violation: missing RED commits for the two `tdd="true"` tasks (same class as quick 261230-jsj).**

- **Task 1 (tracer, tdd="true")** — tests were written first and run failing in-session (RED verified by running the targeted vitest before implementing), then the implementation landed in the same `feat(261230-rcz): lock the Paint-tab dab group in Photo spray / Photo reveal (rcz-01)` commit (`e63ea3b46`); no separate `test(261230-rcz): ...` RED commit exists.
- **Task 2 (auto, tdd="true")** — same: tests written first, run failing, then shipped in the single `feat(261230-rcz): Auto-color Photo source from the document Photo Reference (rcz-02)` commit (`423a33e7e`); no preceding `test(...)` RED commit.
- No `.gsd/tdd-evidence/quick-261230-rcz/` RED evidence record was persisted for either task.
- The plan frontmatter is `type: execute` (task-level `tdd="true"` attributes only), so the plan-level TDD gate did not run.
- All tests added with both tasks pass (Task 1: 130/130 in 3 files; Task 2: 625/625 in 5 files; full app: 11675 passed | 10 tolerated failures), but the TDD commit-scope contract (RED commit → GREEN commit) was not satisfied.

## User Setup Required

None - no external service configuration required.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist: "approbated UAT"). The automated tests pin the lock wiring, the precedence and the availability helper; the live check is the authority.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo spray mode ON (with a photo on the key), open the Paint tab | the Dab brush group is disabled (toggle + five sliders), the title explains the spray uses the dab; the spray paints photo-coloured tips; switching back to Solid color re-enables the group with its remembered toggle/values | APPROVED |
| 2 | Photo reveal mode ON | the Dab brush group is disabled; leaving reveal re-enables it with its remembered state | APPROVED |
| 3 | Solid color or Auto color | the Dab brush group is interactive as today (dab scatter with the palette / click colour) | APPROVED |
| 4 | Document Photo Reference on the key, NO painted placement; Auto color ON, source Photo | the Photo button is enabled; the stroke samples the reference photo's colours (source Photo); the grid 2/4/16 and continuous Re-sample follow it | APPROVED |
| 5 | A painted photo placement (no reference) | the Photo source works as today | APPROVED |
| 6 | Neither placement nor reference | the Photo button stays greyed, Canvas is the default (unchanged) | APPROVED |
| 7 | Photo spray, photo reveal, dab strokes, records | unchanged — every existing record and baseline byte-identical | APPROVED |

## Next Phase Readiness

- The dab group lock law (`aquarelleColorModeFrom` + `dabModeLocked` titles) and the Auto-color Photo availability mirror (`autoColorPhotoSourceAvailable` + `effectiveAutoColorSource`) are in code, tested and documented in the four skill docs.
- No new dependency; no persisted key; no payload/codec/Roto/AQTL change; `packages/efx-watercolor` untouched (identity empty).
- Artist live UAT APPROVED 2026-12-30 (7/7 rows). The orchestrator committed this SUMMARY with STATE.md/PLAN.md (Step 8 docs commit).

## Self-Check: PASSED

- SUMMARY.md exists: FOUND `.planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md`
- Commits are ancestors of HEAD: FOUND `e63ea3b46`, `423a33e7e`, `8da1c6681`
- Skill files exist: FOUND `photo-tips.md`, `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md`
- Coverage block: `gsd_run query uat.classify-coverage` exit 0, `errors: []`, `missing_block: false` (D1-D3 auto-covered pass, D4-D5 artist live UAT pending)
- Plan ledger: `plan_head_before` 3a7906567485ccb4120b1a56e793fcfaf1071096 -> `plan_head_after` 8da1c6681732fa8d598a319860f05beddc12fc60, measured commits 3
