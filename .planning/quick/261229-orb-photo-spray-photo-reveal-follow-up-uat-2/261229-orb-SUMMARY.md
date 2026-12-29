---
phase: 261229-orb-photo-spray-photo-reveal-follow-up-uat-2
plan: 01
subsystem: paint-engine
tags: [relief-dig, smoothRelief, photoFluid, photo-reveal, photo-spray, auto-color-dropdown, foreground-background-swatch, photo-peek, shortcuts-help, skill-doc]

requires:
  - phase: 261229-m9x
    provides: "aquarellePhotoSprayEnabled + 4-mode bare-R cycle, three-tab dropdown (184 px), the is-photo-spray cue, the Photo spray panel sliders"
  - phase: 261228-qv5
    provides: "Photo reveal tab + photoRevealOpacity override, trigger click = open/close menu only"
  - phase: 261229-fu7
    provides: "photoTips bag + tipColors pair (Photo spray)"
  - phase: "67-02 (PROJ-16)"
    provides: "the smoothRelief relief-dig stroke (was Cmd-held; now Shift-held)"
provides:
  - "smoothRelief latched by e.shiftKey && tool === 'brush' (Shift + drag erodes the relief, no paint); recorded Stroke/scriptBegin/onStrokeEnd plumbing byte-identical"
  - "photoFluid latched by !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor': normal watercolor photo-print press = fluid reveal, Cmd held = plain print; Medium always plain; recorded photoFluid: true still means 'fluid reveal applied'"
  - "planPhotoPeekDraws emits opacity: 1 for every op — the H peek shows the photo at 100% opacity regardless of the placement compositing opacity (grade preserved, display-only D-06)"
  - "Auto-color dropdown widened to 260 px, three tabs on one 28 px row with leading 14 px icons Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa; scoped tab gap 3 px + padding 0 2 px"
  - "ForegroundBackgroundSwatch: five-state colour-source Map manual | canvas | photo | reveal | spray (precedence reveal > spray > auto > manual); canvas and photo = Image #f59e0b (Pipette retired); reveal = ImagePlus #38bdf8; spray = SprayCan #a78bfa with title 'Photo spray — press R to return to paint'"
  - "shortcuts help: ⇧ + drag 'Erode the relief (no paint)' + ⌘ + drag 'Photo reveal: plain photo print without water effects' + R four-mode row; H row unchanged; seven skill docs updated; stale Cmd-held comments reworded in six app files"
affects: [packages/efx-watercolor playground/Engine + payload/toStudioStroke + adapter/engineAdapter, app aquarellePhotoPeek, PhysicsPaintAutoColorButton, physicsPaintStudio.css, ForegroundBackgroundSwatch, physicsPaintShortcutsHelp, aquarelleRecordState, aquarelleStrokeSelection, physicsPaintRotoDuplicateScript, scriptTimelineCodec, AquarelleCanvasLayer, scriptStrokeEdition, skill docs efx-paint-{photo-placement,auto-color,emboss-light,decal-relief} + efx-studio-paint + efx-paint-solid-bristle references]

actuals:
  tokens: 174000
  basis: touched
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Modifier latch inversion without a format change: photoFluid's pointerdown condition flips to !e.metaKey while the recorded Stroke flag, scriptBegin 12th arg, onStrokeEnd 3rd arg, AQTL v16 presence byte and replay/bake read of the flag stay byte-identical"
    - "Shift replaces Cmd for the Medium relief dig (smoothRelief = e.shiftKey && tool === 'brush'); Shift has no canvas conflict (Shift+Space pan is a capture-phase takeover; the photo peek refuses modifier-held keys)"
    - "Display-only peek at full strength: planPhotoPeekDraws forces opacity 1 on every op; the layer still draws op.opacity through drawReferencePlacementGraded, grade untouched"
    - "Five-state colour-source Map in the rail swatch mirrors aquarelleColorMode() precedence (reveal > spray > auto > manual) via narrow .value reads"
    - "Three-tab icon strip: leading 14 px lucide-preact icon as the first child of each role=tab button; scoped CSS gap 3 px + padding 0 2 px keeps three tabs on one 28 px row in the 260 px menu"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/src/determinismContract.test.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md

key-decisions:
  - "Relief dig moved Cmd -> Shift: Engine pointerdown latches `const smoothRelief = e.shiftKey && tool === 'brush';` — brush only, every other tool keeps its shipped path. The recorded smoothRelief flag and all plumbing (Stroke literal, scriptBegin 12th arg, onStrokeEnd, AQTL, replay/bake) are unchanged; `smoothRelief: true` still means 'relief-only erosion (the dig)'."
  - "Watercolor photo-print Cmd inversion: Engine pointerdown latches `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';` — the NORMAL watercolor photo-print press is the fluid reveal, the Cmd-held press is the plain print (photo pixels without watercolor effects, transparency per Photo opacity + pen pressure — the existing printPress(uEdgePress) + applyPhotoRevealOpacity law). Medium is always plain (Cmd = same as normal). The recorded `photoFluid: true` now means 'fluid reveal applied'; no codec change."
  - "H peek at 100%: planPhotoPeekDraws emits `opacity: 1` for every op (was event.opacity) — the artist judges the whole photo regardless of the placement compositing opacity; the placement's own grade is unchanged and the layer still draws op.opacity through drawReferencePlacementGraded; display-only (D-06)."
  - "Auto-color dropdown 260 px (was 184 px) with three tabs on one 28 px row: leading 14 px icons Image #f59e0b (Auto color), ImagePlus #38bdf8 (Photo reveal), SprayCan #a78bfa (Photo spray); scoped tab gap 3 px + padding 0 2 px; the is-photo-spray hover #c084fc untouched; tab laws, panels and trigger cues unchanged."
  - "Rail swatch colour-source Map: manual = FG colour; canvas AND photo = Image #f59e0b (Pipette retired from the swatch); reveal = ImagePlus #38bdf8; spray = SprayCan #a78bfa; precedence reveal > spray > auto > manual mirroring aquarelleColorMode(); data-color-source names all five states; new title 'Photo spray — press R to return to paint'; BG square + mini picker untouched."
  - "Shortcuts help: Paint Tools carries ⇧ + drag 'Erode the relief (no paint)' then ⌘ + drag 'Photo reveal: plain photo print without water effects'; R row 'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'; H row unchanged 'Hold to show photo'. Seven skill docs updated; stale Cmd-held comments reworded in six app files (comment-only, no behaviour change)."

patterns-established:
  - "Engine modifier latches can invert or swap keys without touching any recorded format — the pointerdown condition is the only behaviour site; tests pin the exact literal (`e.shiftKey` smoothRelief, `!e.metaKey` photoFluid)."
  - "Swatch colour-source states derive from one precedence chain mirroring aquarelleColorMode(); icons are lucide-preact components compared by reference in vnode tests."

requirements-completed: [orb-01, orb-02, orb-03, orb-04, orb-05, orb-06]

coverage:
  - id: D1
    description: "Auto-color dropdown widened to 260 px with three leading-icon tabs (Image / ImagePlus / SprayCan) on one 28 px row"
    requirement: orb-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (menu width 260px pin, leading icons + colours, scoped tab gap 3px + padding 0 2px)"
        status: pass
    human_judgment: true
    rationale: "The 260 px three-tab row's live look (labels never truncated/wrapped) is the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D2
    description: "Rail swatch colour-source Map: five states manual | canvas | photo | reveal | spray, precedence reveal > spray > auto > manual, SprayCan 'spray' state, Image replaces Pipette"
    requirement: orb-02
    verification:
      - kind: unit
        ref: "app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts (Image #f59e0b on canvas/photo, SprayCan #a78bfa + title, transition matrix)"
        status: pass
    human_judgment: true
    rationale: "The visible swatch icon/title in each mode is the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D3
    description: "Relief dig moved Cmd -> Shift: Engine smoothRelief latch e.shiftKey && tool === 'brush', pins updated across photoPrint/relief/blender tests"
    requirement: orb-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/{photoPrint,relief,blender}.test.ts; src/determinismContract.test.ts (full package suite 80 files, 2137 passed | 8 skipped)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Watercolor photo-print Cmd inversion: if (photoFluid = !e.metaKey && tool === 'photoPrint' && watercolor group); watercolor group only, Medium always plain; recorded flag unchanged"
    requirement: orb-04
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts (latch literal, threading pins, three dab gates unchanged); determinismContract.test.ts replay"
        status: pass
    human_judgment: false
  - id: D5
    description: "H peek at 100%: planPhotoPeekDraws emits opacity: 1 for every op; layer draws op.opacity; grade unchanged; display-only"
    requirement: orb-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts (opacity [1, 1]); PhysicsPaintPhotoPeekLayer.test.ts"
        status: pass
    human_judgment: true
    rationale: "That the peek shows the photo at 100% opacity in the live app is the artist's visual UAT — APPROVED (artist) 2026-12-29."
  - id: D6
    description: "Shortcuts help catalog rows + its test + seven skill docs + stale Cmd comment sweep in six app files"
    requirement: orb-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts (14 tests: keys array, relief, plain-print, R, H descriptions); keyword/document greps"
        status: pass
    human_judgment: true
    rationale: "The shortcuts modal rows read correctly in the live help dialog — APPROVED (artist) 2026-12-29."
  - id: D7
    description: "Full gate chain (package build + check + full package vitest; app tsc + full app vitest with only the two allowed pre-existing failures) + this SUMMARY"
    requirement: orb-06
    verification:
      - kind: other
        ref: "section 'Gate results' below — all PASS"
        status: pass
    human_judgment: false

duration: ~10min
completed: 2026-12-29
status: complete
plan_head_before: 75302dc3c820bab69c05dc89fa9c0e95345fbcff
commits: 3
plan_head_after: b03bc05f0380afcc4ed9929c5ddb0f9c2d92235b
---

# Phase 261229-orb: Shift relief dig, inverted watercolor photo-print Cmd law, 100% H peek, 260 px three-tab icon dropdown, SprayCan swatch state

**Shift-held strokes erode the relief (no paint) and a normal watercolor photo-print press is the fluid reveal (Cmd = plain print); the Auto-color dropdown widens to 260 px with Image / ImagePlus / SprayCan tab icons; the rail swatch gains the Photo spray state (SprayCan) and Image replaces Pipette; the H peek draws at 100% opacity; shortcuts help + seven skill docs match.**

Contract: quick description `261229-orb` (artist follow-up UAT round 2 to the 261229-fu7/m9x photo-tips work). Estimate (plan): ~52k tokens, 3 tasks, 16 files.

## Accomplishments

- **orb-01 — Auto-color dropdown 260 px + tab icons** (`physicsPaintStudio.css`, `PhysicsPaintAutoColorButton.tsx`): `.physics-paint-auto-color-menu` width 184 px → 260 px; scoped `.physics-paint-auto-color-tabs .physics-paint-options-tab` now `flex: 1 1 0; height: 28px; gap: 3px; padding: 0 2px; font-size: 11px; line-height: 28px; white-space: nowrap;` — three tabs on one 28 px row; each tab leads with a 14 px icon: `Image` #f59e0b (Auto color), `ImagePlus` #38bdf8 (Photo reveal), `SprayCan` #a78bfa (Photo spray); tab laws / panels / trigger cues / `is-photo-spray` hover `#c084fc` untouched. Tests: width pin 260 px, leading-icon assertions by reference, scoped gap/padding pins.
- **orb-02 — Rail swatch colour-source Map + SprayCan 'spray' state** (`ForegroundBackgroundSwatch.tsx`): one precedence chain `photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'`; `Image` #f59e0b for both canvas and photo (Pipette import retired), `ImagePlus` #38bdf8 for reveal, `SprayCan` #a78bfa for spray with title `Photo spray — press R to return to paint`; `data-color-source` names all five states; BG square + mini picker unchanged. Tests: five states, transition matrix, spray title/size/colour, BG coverage.
- **orb-03 — Relief dig Cmd -> Shift** (`Engine.ts`): `const smoothRelief = e.shiftKey && tool === 'brush';` (brush only). Reworked comment sites in `Engine.ts`, `toStudioStroke.ts`, `engineAdapter.ts`; pins updated in `photoPrint.test.ts`, `relief.test.ts`, `blender.test.ts`; comment/title rewords in `determinismContract.test.ts`. Stroke literal / scriptBegin / onStrokeEnd arity unchanged.
- **orb-04 — Watercolor photo-print Cmd inversion** (`Engine.ts`): `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';` — normal watercolor press = fluid reveal (wet / dilution / splat gates open, `brushWet` + `splatVelocity` + `reliefDilute` pushed), Cmd held = plain print (existing `printPress(uEdgePress)` + `applyPhotoRevealOpacity` law); Medium always plain. The three `photoFluid` dab gates read the recorded flag unchanged; AQTL v16 presence byte / Roto schema / replay / bake untouched.
- **orb-05 — H peek at 100%** (`aquarellePhotoPeek.ts`): `planPhotoPeekDraws` now emits `opacity: 1` for every op (was `event.opacity`); the layer still draws `op.opacity` through `drawReferencePlacementGraded`, grade (`photoPeekColorGrade`) unchanged, display-only (D-06) — `PhysicsPaintPhotoPeekLayer.tsx` not modified. Tests: `aquarellePhotoPeek.test.ts` opacity `[1, 1]` / `ops[0].opacity === 1`; layer test retitled.
- **orb-06 — Shortcuts help + skill docs + stale Cmd wording sweep**: `physicsPaintShortcutsHelp.ts` Paint Tools adds `{keys: '⇧ + drag', description: 'Erode the relief (no paint)'}` then `{keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'}`; R row `Cycle colour mode: normal → Photo reveal → Auto color → Photo spray`; H row unchanged. `physicsPaintShortcutsHelp.test.ts` keys array + 14 tests. Seven skill docs updated (photo-placement, auto-color, emboss-light, studio-paint, decal-relief SKILL.md + references/decal-relief.md, solid-bristle references/verification-gates.md). Comment-only Cmd wording sweep in `aquarelleRecordState.ts`, `aquarelleStrokeSelection.ts`, `physicsPaintRotoDuplicateScript.ts`, `scriptTimelineCodec.ts`, `AquarelleCanvasLayer.tsx`, `scriptStrokeEdition.ts` — no code changes, Cmd+Z undo and Cmd+drag stroke-move references left intact.

**New literals pinned:**

```ts
// packages/efx-watercolor/src/playground/Engine.ts (pointerdown latches)
const smoothRelief = e.shiftKey && tool === 'brush';
const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';
// app/src/components/physic-paint/view/aquarellePhotoPeek.ts (planPhotoPeekDraws)
opacity: 1,
```

**Record notes:** no payload field change, no codec rule change, no Roto schema change, no AQTL version bump (v16 stays), no persisted prefs key added; recorded `photoFluid: true` now means "fluid reveal applied" (recorded by the NORMAL watercolor photo-print press; Cmd-held plain print records `photoFluid` absent/false); recorded `smoothRelief: true` is now latched by Shift; replay/bake read the recorded flags unchanged; every recorded format byte-identical.

## Task Commits

Each task was committed atomically (code only; SUMMARY/PLAN left uncommitted for the orchestrator docs commit; the modified `67-BEADS-RECALL.md` was NOT staged):

1. **Task 1: Shift relief dig + inverted watercolor photo-print Cmd + full-opacity H peek** — `66bd13060` (feat) — 10 files (+122/−100)
2. **Task 2: 260 px three-tab icon dropdown + swatch Photo spray / Image colour-source** — `5aee59991` (feat) — 5 files (+124/−42)
3. **Task 3: Shortcuts help + skill docs + stale Cmd wording sweep** — `b03bc05f0` (feat) — 15 files (+167/−108)

**Measured commits:** `git rev-list --count 75302dc3c820bab69c05dc89fa9c0e95345fbcff..HEAD` = 3 — `plan_head_before` `75302dc3c820bab69c05dc89fa9c0e95345fbcff`, `plan_head_after` `b03bc05f0380afcc4ed9929c5ddb0f9c2d92235b`.

## Gate results

TDD RED was observed before every GREEN: Task 1 package RED (4 failed | 128 passed across photoPrint/relief/blender) and app peek RED (2 failed | 15 passed); Task 2 RED (6 failed | 38 passed across AutoColorButton/Swatch); Task 3 shortcuts test RED (4 failed | 10 passed).

Task 3 automated verify chain (plan `<verify>`) — all PASS:

| Gate | Command | Result |
| --- | --- | --- |
| 1 app types | `pnpm --dir app exec tsc --noEmit` | PASS — no type errors |
| 2 targeted app tests | `pnpm --dir app exec vitest run physicsPaintShortcutsHelp.test.ts PhysicsPaintAutoColorButton.test.ts ForegroundBackgroundSwatch.test.ts aquarellePhotoPeek.test.ts PhysicsPaintPhotoPeekLayer.test.ts` | PASS — 5 files, 75 passed (14 + 34 + 10 + 11 + 6) |
| 3 package build | `pnpm --dir packages/efx-watercolor run build` | PASS — ESM + DTS build success |
| 4 package check | `pnpm --dir packages/efx-watercolor run check` | PASS — tsc --noEmit clean |
| 5 targeted package tests | `pnpm --dir packages/efx-watercolor exec vitest run photoPrint relief blender determinismContract toStudioStroke engineAdapter` | PASS — 6 files, 265 passed \| 8 skipped |

Full gate chain (plan Task 3 action E) — all PASS:

| Gate | Command | Result |
| --- | --- | --- |
| 1 package build | `pnpm --dir packages/efx-watercolor run build` | PASS |
| 2 package check | `pnpm --dir packages/efx-watercolor run check` | PASS |
| 3 package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 80 files, 2137 passed \| 8 skipped, 0 failed |
| 4 app types | `pnpm --dir app exec tsc --noEmit` | PASS |
| 5 app suite | `pnpm --dir app exec vitest run` | PASS within allow-list — Test Files 2 failed \| 533 passed \| 2 skipped (537); Tests 9 failed \| 11565 passed \| 1 skipped \| 96 todo (11671); only the two pre-existing files fail (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` 8, `src/lib/projectIoFailureDialog.test.ts` 1) |

## Files Created/Modified

**Created:** none.

**Package (`packages/efx-watercolor`):**
- `src/playground/Engine.ts` — pointerdown latches `smoothRelief = e.shiftKey && tool === 'brush'`, `photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor'` + comment rewords
- `src/playground/photoPrint.test.ts` — latch pins, retitled tests
- `src/playground/relief.test.ts`, `src/playground/blender.test.ts` — smoothRelief pins → `e.shiftKey`
- `src/determinismContract.test.ts` — comment/title rewords only
- `src/payload/toStudioStroke.ts`, `src/adapter/engineAdapter.ts` — comment-only rewords

**App (`app/src/components`):**
- `physic-paint/view/aquarellePhotoPeek.ts` (+ `aquarellePhotoPeek.test.ts`, `PhysicsPaintPhotoPeekLayer.test.ts`) — `opacity: 1` full-opacity peek
- `physic-paint/physicsPaintStudio.css` — menu 260 px, scoped tab gap 3 px + padding 0 2 px, comment
- `physic-paint/view/PhysicsPaintAutoColorButton.tsx` (+ test) — leading Image / ImagePlus / SprayCan icons, width pin
- `sidebar/ForegroundBackgroundSwatch.tsx` (+ test) — five-state colour-source Map, Image / ImagePlus / SprayCan icons, spray title
- `physic-paint/view/physicsPaintShortcutsHelp.ts` (+ test) — ⇧ + drag / ⌘ + drag rows, R four-mode row, H unchanged
- `physic-paint/view/aquarelleRecordState.ts`, `aquarelleStrokeSelection.ts`, `roto/physicsPaintRotoDuplicateScript.ts`, `performance/scriptTimelineCodec.ts`, `engine/AquarelleCanvasLayer.tsx`, `view/scriptStrokeEdition.ts` — comment-only Cmd wording sweep

**Skill docs (all seven updated):**
- `.claude/skills/efx-paint-photo-placement/SKILL.md` — keywords (watercolor fluid reveal, Cmd plain print, three-tab dropdown, full-opacity peek, SprayCan, Image), inverted fluid-reveal bullet, three-tab bullet, colour-source thumb, hold-to-peek
- `.claude/skills/efx-paint-auto-color/SKILL.md` — keywords, 4-mode exclusivity bullet, 260 px three-tab icon bullet, rail thumb bullet, Seams row
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — `(reliefDig, Shift+drag)`, `Shift+drag → live` UAT row (Cmd+Z left intact)
- `.claude/skills/efx-studio-paint/SKILL.md` — keywords (watercolor fluid reveal, Cmd plain print, SprayCan, Image, 260 px three-tab menu), inverted reveal clause, rail swatch sentence
- `.claude/skills/efx-paint-decal-relief/SKILL.md` — heading, "A Shift-held (`s.smoothRelief`) stroke replaces…", shortcut quote "⇧ + drag — Erode the relief (no paint)"
- `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` — "Relief erosion (67-02): Shift+drag negative-uAmount dig replaces the old smoothing."
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — `Shift+drag → live`

## Decisions Made

- The pointerdown latch literals are the single behaviour sites: `const smoothRelief = e.shiftKey && tool === 'brush';` and `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';` — every downstream gate reads the recorded Stroke flag unchanged (live = bake, replay byte-identical).
- The plain watercolor print (Cmd held) keeps its shipped law: `printPress(uEdgePress)` transparency + `applyPhotoRevealOpacity` — no new formula.
- `photoFluid`'s recorded meaning is kept ("fluid reveal applied"); only the trigger condition inverted. `photoFluid` remains present-must-be-true on the payload engine slot and the AQTL v16 presence byte.
- H peek full opacity is display-only (D-06): `planPhotoPeekDraws` → `opacity: 1`; the layer untouched and still draws `op.opacity`.
- The Auto-color dropdown keeps three tabs and every tab law/panel; only width (260 px), icon column (14 px leading icons) and scoped tab metrics (gap 3 px, padding 0 2 px) changed.
- The swatch precedence (reveal > spray > auto > manual) mirrors `aquarelleColorMode()`; canvas and photo both show `Image` #f59e0b (Pipette retired from the swatch only).

## Deviations from Plan

None - plan executed exactly as written.

(Minor doc-only wording choices inside the planned edits: the stale `two-tab dropdown` keyword token in efx-paint-auto-color was dropped when adding `three-tab dropdown`-family keywords; two pre-existing stale passages in efx-studio-paint outside the planned lines — the old "two-position mode switch" sentence and the 3-mode R parenthetical — were left untouched as out of scope.)

## Issues Encountered

- None — all gates passed; no auto-fix needed; no blocking issues.

## Pre-existing issues (not fixed)

- App vitest allow-list: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failures) and `src/lib/projectIoFailureDialog.test.ts` (1 failure) — untouched, out of scope.
- Stale "Cmd-held" wording remains in test files and `strokeSettingsModel.ts` outside the plan's six-file sweep scope (e.g. `physicsPaintRotoDuplicateScript.test.ts`, `aquarelleRecordState.restore.test.ts`, `strokeSettingsModel.ts`, `aquarelleStrokeSelection.test.ts`, `scriptTimelineCodec.test.ts`, `aquarelleStrokeBridge.test.ts`, `toStudioStroke.test.ts`, `coverageLifecycle.test.ts`) — comment/doc text only, no behaviour; out of the plan's sweep scope.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Threat surface scan

No new security-relevant surface beyond the plan's threat_model (T-261229-orb-01..04 + SC): only two Engine latch conditions changed (e.shiftKey / !e.metaKey) with recorded formats byte-identical; swatch state derives from existing session signals through narrow `.value` reads with no persistence side effects; the peek stays display-only at opacity 1; shortcut rows and skill docs match the live bindings and the decal-relief quote matches the help row verbatim; no new dependencies (package.json, lockfiles, Cargo.toml untouched).

## Live UAT — artist follow-up acceptance rows (all APPROVED, artist live UAT 2026-12-29)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-29 (follow-up UAT round 2; the prior fu7 7/7 and m9x rows are approved).

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Shift + drag (Medium / brush tool) | erodes the relief and paints nothing (was Cmd + drag); every other tool keeps its shipped path; Shift + Space pan still works | APPROVED |
| 2 | Watercolor Photo reveal stroke, NO Cmd (normal press) | fluid reveal — the dab pushes wet + velocity; the photo wash flows, bleeds and mixes with pigment | APPROVED |
| 3 | Watercolor Photo reveal stroke, Cmd held at the press | plain photo print — photo pixels without watercolor effects; transparency per Photo opacity + pen pressure | APPROVED |
| 4 | Medium photo print, Cmd held | plain, same as normal (Medium is always plain; Cmd changes nothing there) | APPROVED |
| 5 | Hold bare H | the photo peek shows at 100% opacity regardless of the placement compositing opacity; its colour grade preserved; released on keyup / blur | APPROVED |
| 6 | Auto-color dropdown (260 px) | three tabs on one row — Auto color \| Photo reveal \| Photo spray — each with its leading icon (Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa); no label truncation or wrap; tab laws, panels and trigger cues unchanged | APPROVED |
| 7 | Rail swatch icons | Auto-color canvas AND photo = Image #f59e0b; Photo reveal = ImagePlus #38bdf8; Photo spray = SprayCan #a78bfa with title "Photo spray — press R to return to paint"; manual pick clears | APPROVED |
| 8 | Shortcuts help modal | ⇧ + drag "Erode the relief (no paint)"; ⌘ + drag "Photo reveal: plain photo print without water effects"; R "Cycle colour mode: normal → Photo reveal → Auto color → Photo spray"; H "Hold to show photo" | APPROVED |

- Live UAT status: **APPROVED** (8/8 rows) — artist live UAT 2026-12-29.
- Deterministic pre-UAT state: all gates green (this SUMMARY — full package suite 80 files 2137 passed \| 8 skipped; app tsc clean; full app suite with only the two allow-listed pre-existing failures).

## Live UAT — artist APPROVED (2026-12-29)

- Artist verdict: approved — 8/8 follow-up rows accepted as shipped (artist confirmation 2026-12-29: "approbated UAT and all previous quicks").
- Same-UAT follow-up fixes approved in the same 2026-12-29 round (direct fixes, no separate quick):
  - `5577105ae` — legible 3-tab dropdown icons (280 px menu, content-sized tabs, non-shrinking svg), Medium print composites over paint (photoInk parity: no fixed attenuation, no cover write), Photo spray Cmd plain print + shared Photo opacity row in the Photo spray tab.
  - `5a4918fc2` — photo opacity = brush opacity: the print source is the FULL-opacity photo (`photoPrintBasePlacements`, no white matte) and the Photo opacity is the print alpha (`setPhotoBase(source, opacity)` → `uPrintOpacity` in `PRINT_ALPHA` / the watercolor `photoInk` + `coverageDeposit` photo `uAmount`; bake option `photoBaseOpacity`; Blend pickup raster always compositing opacity).

## Next Phase Readiness

- All six requirements delivered: 260 px icon dropdown, swatch colour-source Map, Shift relief dig, watercolor photo-print Cmd inversion, 100% H peek, help + skill docs + comment sweep.
- No format change: payload, codec, AQTL version (v16), Roto schema, persisted prefs keys and the recorded `smoothRelief` / `photoFluid` markers are untouched; replay/bake read the recorded flags; `photoFluid: true` still means "fluid reveal applied".
- Open: the two pre-existing app test files.

---
*Phase: 261229-orb-photo-spray-photo-reveal-follow-up-uat-2*
*Completed: 2026-12-29 — artist UAT APPROVED 2026-12-29 (8/8 rows)*

## Self-Check: PASSED

- Created files exist: `.planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md` — FOUND (1/1).
- Commits exist (ancestors of HEAD): `66bd13060`, `5aee59991`, `b03bc05f0` — FOUND (3/3).
- `git rev-list --count 75302dc3c820bab69c05dc89fa9c0e95345fbcff..HEAD` = 3 — matches `commits: 3`; `plan_head_after` = `b03bc05f0380afcc4ed9929c5ddb0f9c2d92235b`.
- 8 follow-up UAT rows APPROVED (artist) 2026-12-29.
