---
phase: 261230-mz4-fix-dab-brush-follow-up-after-live-uat-p
plan: 01
subsystem: paint
tags: [dab-brush, per-response-memory, response-session-memory, photo-tips, first-visit-defaults, paint-tab-reset, script-carriers, fresh-copy, solid-bristle, watercolor, skill-docs]

requires:
  - phase: 261230-llr
    provides: "the independent session-only Dab brush toggle (aquarelleDabBrushEnabled / setAquarelleDabBrushEnabled), the Paint-tab 'Dab brush' group bound to the shared aquarellePhotoTips state, the three-seam dab gate (normal|auto + isDabBrushResponseId), record option (a) and the spray-only photoSprayArmed marker — all kept UNTOUCHED"
  - phase: 261229-fu7
    provides: "the per-stroke photoTips bag (count / spread / sizeJitter / rotationJitter / opacityJitter) + tipColors series and the carriers' copyPhotoTips rules"
  - phase: 261202-m70
    provides: "the response session memory (AquarelleResponseMemoryEntry, capture/equal/restore, the selectAquarelleTip / applyAquarelleBrushDefaults memory paths) that mz4 extends with the dab fields"

provides:
  - "Per-response dab memory: AquarelleResponseMemoryEntry gains dabBrushEnabled + photoTips (fresh { ...aquarellePhotoTips.value } copy on capture); aquarelleResponseEntryEqual compares the toggle + all five fields; restoreAquarelleResponseMemoryEntry calls setAquarelleDabBrushEnabled + setAquarellePhotoTips — each response remembers its OWN toggle and its own five slider values across response and brush-tool switches"
  - "First-visit and Paint-tab Reset defaults: AQUARELLE_PHOTO_TIPS_DEFAULTS = { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 } feeds the aquarellePhotoTips signal initializer and ONE helper resetAquarelleDabBrushDefaults() (toggle false + the five defaults, idempotent), called from selectAquarelleTip's remembered-miss branch, applyAquarelleBrushDefaults' memory-miss path (before the bag early return — pickAquarelleMedium and bagless presets) and resetAquarellePaintSettings (Paint-tab Reset turns dab OFF); AquarelleToolMemoryEntry unchanged (per response only)"
  - "Scripts keep the photoTips + tipColors pair on replay: the clipboard clone (cloneAquarelleEventForScript / replaceClipboardFromPersisted, cloneEngineForScript) and withAquarelleReplayGrid (cloneEngine, both return sites) copy the present pair FRESH (copyPhotoTips + [...tipColors], absent stays absent) instead of aliasing the source event's bag/array; every other carrier audited as preserving the pair (explicit copyPhotoTips pair, wholesale engine spread, AQTL v18)"
  - "Five new mz4 round-trip tests: duplicate aquarelleStrokeFromScriptEvent, Play Script fallback projection and snapshot codec (characterization — green at HEAD), clipboard persisted load + Apply and withAquarelleReplayGrid (genuine RED→GREEN); plus the sessionMemory per-response describe and the AquarelleGlobalsPanel Reset test"
  - "Four skill docs updated to the per-response dab law (photo-tips.md, efx-paint-solid-bristle/SKILL.md, efx-paint-auto-color/SKILL.md, efx-studio-paint/SKILL.md)"

affects: [app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts, app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts, app/src/components/physic-paint/roto/aquarelleReplayGrid.ts, app/src/components/physic-paint/roto/aquarelleReplayGrid.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts, app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts, .claude/skills/efx-paint-solid-bristle/references/photo-tips.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-auto-color/SKILL.md, .claude/skills/efx-studio-paint/SKILL.md]

actuals:
  tokens: 133000
  basis: touched
  tasks: 3
  commits: 3
  plan_head_before: f582b09adfa1d3cbc602baf6ec6eef04b54a6163
  plan_head_after: 97f3f74d28c467c0f9f1848fa289ca5f10abecc2

tech-stack:
  added: []
  patterns:
    - "Per-response session memory extension: add the fields to the existing AquarelleResponseMemoryEntry with a fresh bag copy on capture, compare them in aquarelleResponseEntryEqual, restore through the compare-then-write setters — never a global signal reset"
    - "Fresh-copy carrier rule: any clone that spreads engine wholesale copies the photoTips + tipColors pair fresh (copyPhotoTips + [...tipColors], absent stays absent, no undefined-valued key)"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
    - app/src/components/physic-paint/roto/aquarelleReplayGrid.ts
    - app/src/components/physic-paint/roto/aquarelleReplayGrid.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
    - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Per-response dab memory: the toggle + the five photoTips slider values ride the RESPONSE session memory (AquarelleResponseMemoryEntry.dabBrushEnabled + .photoTips, fresh bag copy on capture, equal on the toggle + all five fields, restore via setAquarelleDabBrushEnabled + setAquarellePhotoTips) — never a global or cross-response toggle; AquarelleToolMemoryEntry unchanged (per response only, locked scope)."
  - "First-visit + Paint-tab Reset defaults: ONE helper resetAquarelleDabBrushDefaults() (toggle false + AQUARELLE_PHOTO_TIPS_DEFAULTS = count 5, spread 0.5, sizeJitter 0.4, rotationJitter 1, opacityJitter 1 — the constant also feeds the aquarellePhotoTips signal initializer) called from selectAquarelleTip's remembered-miss branch, applyAquarelleBrushDefaults' memory-miss path before the bag early return (pickAquarelleMedium + bagless presets) and resetAquarellePaintSettings (Paint-tab Reset turns dab OFF); idempotent via the compare-then-write setters."
  - "Scripts keep the dab on replay (llr record option (a) unchanged): every carrier preserves the photoTips + tipColors pair — the clipboard clone (cloneAquarelleEventForScript / replaceClipboardFromPersisted, cloneEngineForScript) and withAquarelleReplayGrid (cloneEngine, both return sites) freshly copy the present pair (copyPhotoTips + [...tipColors], absent stays absent) instead of aliasing the source event's bag/array; replaceClipboardFromPersisted delegates its shape-identical inline clone to cloneAquarelleEventForScript (one clone path)."
  - "Audit finding: every carrier preserves the pair — three copy mechanisms: explicit copyPhotoTips pair (aquarelleStrokeSelection.ts, physicsPaintRotoDuplicateScript.ts, physicsPaintRotoPlayScriptController.ts), wholesale engine spread (physicsPaintRotoScriptClipboard.ts cloneStroke, physicsPaintRotoScriptSchema.ts projected, physicsPaintRotoGroupLifecycle.ts), AQTL v18 (scriptTimelineCodec.ts preset pair presence byte + studioScriptSnapshotCodec.ts watercolor body); the clipboard clone + replay-grid engine spreads were SHALLOW and aliased the source bag/array — fixed with fresh copies."
  - "No codec / Roto schema / AQTL version change; packages/efx-watercolor untouched; Photo spray gates byte-identical; the spray-only photoSprayArmed marker unchanged."
  - "RED→GREEN split as planned: the duplicate, Play Script fallback and snapshot codec tests are characterization (green at HEAD — they pin the pair the carriers already preserve); the clipboard persisted load + Apply fresh-copy and the withAquarelleReplayGrid fresh-copy tests failed at HEAD (not.toBe aliasing) and pass after the fix."

patterns-established:
  - "Per-response session memory extension: add the fields to the existing AquarelleResponseMemoryEntry with a fresh bag copy on capture, compare them in aquarelleResponseEntryEqual, restore through the compare-then-write setters — never a global signal reset"
  - "Fresh-copy carrier rule: any clone that spreads engine wholesale copies the photoTips + tipColors pair fresh (copyPhotoTips + [...tipColors], absent stays absent, no undefined-valued key)"

requirements-completed: [mz4-01, mz4-02, mz4-03, mz4-04, mz4-05]

coverage:
  - id: D1
    description: "Per-response dab memory in aquarelleRecordState.ts — AquarelleResponseMemoryEntry gains dabBrushEnabled + photoTips (fresh { ...aquarellePhotoTips.value } copy on capture); aquarelleResponseEntryEqual compares the toggle + all five fields; restoreAquarelleResponseMemoryEntry calls setAquarelleDabBrushEnabled + setAquarellePhotoTips; a response switch round-trips the toggle + the five values with fresh copies; a same-id re-pick captures and keeps"
    requirement: "mz4-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts (describe 'quick 261230-mz4 — per-response Dab brush memory' — round trip, toggle-only round trip, first visit from a dirty state, same-id re-pick, applyAquarelleBrushDefaults miss + bagless preset; green in the Task 1 verify run, 3 files / 123 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "First-visit and Paint-tab Reset defaults — AQUARELLE_PHOTO_TIPS_DEFAULTS (count 5, spread 0.5, sizeJitter 0.4, rotationJitter 1, opacityJitter 1) feeds the signal initializer and ONE helper resetAquarelleDabBrushDefaults() called from selectAquarelleTip's remembered-miss branch, applyAquarelleBrushDefaults' memory-miss path (incl. pickAquarelleMedium) and resetAquarellePaintSettings (Paint-tab Reset turns dab OFF); AquarelleToolMemoryEntry unchanged (per response only)"
    requirement: "mz4-02"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts (first visit, applyAquarelleBrushDefaults miss, pickAquarelleMedium same-group + different-group picks, resetAquarellePaintSettings 'restores the dab defaults beside the three clears (quick 261230-mz4)') + app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts ('quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults') — green in the Task 1 verify run, 3 files / 123 passed"
        status: pass
    human_judgment: false
  - id: D3
    description: "Script carriers own the photoTips + tipColors pair fresh — cloneEngineForScript (physicsPaintRotoScriptClipboard.ts: cloneAquarelleEventForScript + replaceClipboardFromPersisted delegated to it) and cloneEngine (aquarelleReplayGrid.ts: both return sites) copy the present pair via copyPhotoTips + [...tipColors], absent stays absent; duplicate / Play Script fallback projection / snapshot codec / clipboard persisted load + Apply / withAquarelleReplayGrid round trips; AQTL v18 + Roto schema suites stay green; no codec / schema / AQTL version change"
    requirement: "mz4-03"
    verification:
      - kind: unit
        ref: "Task 2 verify 8 files / 561 tests passed — new mz4 tests: duplicate 'copies a present photoTips + tipColors pair as fresh copies and keeps an absent pair absent (quick 261230-mz4)', Play Script 'photoTips carrier: the fallback projection copies the recorded photoTips + tipColors pair (quick 261230-mz4)', snapshot codec 'round-trips the photoTips + tipColors pair (quick 261230-mz4) and keeps an absent pair absent', clipboard 'the clipboard owns a fresh photoTips + tipColors pair through the persisted load and Apply (quick 261230-mz4)', replay grid 'copies the photoTips bag + tipColors array fresh on both paths (quick 261230-mz4)'; physicsPaintRotoScriptClipboard.photo.test.ts + physicsPaintRotoScriptSchema.test.ts + scriptTimelineCodec.photoTips.test.ts green"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips — RESULT: PASS — all 12 fields equal (photo-tips vs baseline)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Tests — sessionMemory per-response describe + pickAquarelleMedium cases + Reset case, AquarelleGlobalsPanel Reset test (Task 1); five carrier tests (Task 2); tsc --noEmit clean; full app vitest green except the tolerated pre-existing failures; aquarelleRecordState.photoTipsRecord.test.ts stays green (verify-only, not modified)"
    requirement: "mz4-04"
    verification:
      - kind: unit
        ref: "Task 1 verify 3 files / 123 tests passed; Task 2 verify 8 files / 561 tests passed; full app run 10 failed / 11643 passed — the 10 failures are the tolerated pre-existing set only (PhysicsPaintReferenceGhost x8, PhysicsPaintLoopClipRail x1, projectIoFailureDialog x1)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Four skill docs describe the per-response dab law — photo-tips.md (colour-modes intro, Dab brush section: per-response memory + scripts keep the dab on replay, Seams table App state + UI / Carriers / Tests rows) + efx-paint-solid-bristle/SKILL.md + efx-paint-auto-color/SKILL.md + efx-studio-paint/SKILL.md"
    requirement: "mz4-05"
    verification:
      - kind: other
        ref: "git show 97f3f74d2 --stat (4 files, 68 insertions / 7 deletions); grep sweep — the docs describe the dab state as the active response's bag (per-response memory), never global"
        status: pass
    human_judgment: false
  - id: D6
    description: "Live UAT — acceptance rows 1–10 (per-response dab memory A→B→A on Medium and Watercolor, brush-tool switch lands the response's own state, first-visit defaults, Paint-tab Reset off + defaults, toggle OFF default unchanged, scripts keep the dab on replay, undo/redo + leave-reopen + Play Script bake live = committed, Photo spray byte-identical, Pen 1B/Blend/Water/Lift out)"
    verification: []
    human_judgment: true
    rationale: "Requires the artist's live app session (screenshots) — APPROVED (artist) live UAT 2026-12-30 (10/10 rows)."

duration: 20min
completed: 2026-12-30
status: complete
---

# Phase 261230-mz4 Plan 01: Dab brush follow-up — per-response dab memory + fresh-copy script carriers Summary

**The Dab brush toggle + its five photoTips slider values now ride the RESPONSE session memory (each response remembers its own dab state; first visit and Paint-tab Reset land toggle OFF + Dabs 5 / Spread 50 / Size jitter 40 / Rotation 100 / Opacity 100), and the script carriers (clipboard clone + replay grid) copy the photoTips + tipColors pair fresh so scripts keep the dab on replay**

## Performance

- **Duration:** ~20 min (resumed executor — a prior run of the same plan was interrupted after committing Task 1; ledger created 15:51:45Z)
- **Started:** 2026-12-30T15:40:00Z (approx)
- **Completed:** 2026-12-30T16:01:00Z (approx)
- **Tasks:** 3
- **Files modified:** 14 tracked files changed across 3 commits (661 insertions, 30 deletions) — 10 app code/test files and 4 skill docs

## Accomplishments
- **Per-response dab memory (mz4-01):** `AquarelleResponseMemoryEntry` gains `dabBrushEnabled` + `photoTips`; `captureAquarelleResponseEntry` captures `aquarelleDabBrushEnabled.value` + a fresh `{ ...aquarellePhotoTips.value }` bag copy; `aquarelleResponseEntryEqual` compares the toggle + all five fields; `restoreAquarelleResponseMemoryEntry` restores via `setAquarelleDabBrushEnabled` + `setAquarellePhotoTips` (compare-then-write — an unchanged entry writes nothing). A response switch or a brush-tool switch lands each response's OWN dab state — the artist's exact complaint fixed. `AquarelleToolMemoryEntry` unchanged (per response only).
- **First-visit and Paint-tab Reset defaults (mz4-01, mz4-02):** `AQUARELLE_PHOTO_TIPS_DEFAULTS` = `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }` feeds the `aquarellePhotoTips` signal initializer and ONE helper `resetAquarelleDabBrushDefaults()` (toggle false + the five defaults) called from `selectAquarelleTip`'s remembered-miss branch, `applyAquarelleBrushDefaults`'s memory-miss path (before the `if (!bag) return` early return — so `pickAquarelleMedium` and bagless-preset first visits land it) and `resetAquarellePaintSettings` (Paint-tab Reset turns dab OFF; the response is a first visit afterwards).
- **Scripts keep the dab on replay (mz4-03):** audit confirmed every carrier preserves the `photoTips` + `tipColors` present-iff pair (explicit `copyPhotoTips` pair, wholesale `engine` spread, AQTL v18); the clipboard clone (`cloneAquarelleEventForScript` + the `replaceClipboardFromPersisted` clone, delegated to it) and `withAquarelleReplayGrid` (both return sites) were SHALLOW — they aliased the source event's bag + array. Fixed with fresh copies (`copyPhotoTips` + `[...tipColors]`, absent stays absent, no undefined-valued key) through one local helper per file (`cloneEngineForScript`, `cloneEngine`); the clipboard, Apply and replay copies now OWN the pair.
- **Tests (mz4-04):** `aquarelleRecordState.sessionMemory.test.ts` gains the `quick 261230-mz4 — per-response Dab brush memory` describe (+ pickAquarelleMedium cases + Reset case) and `AquarelleGlobalsPanel.test.ts` gains the Reset test; five carrier tests added (duplicate, Play Script fallback, snapshot codec = characterization green at HEAD; clipboard persisted load + Apply and `withAquarelleReplayGrid` = genuine RED→GREEN). Targeted runs green, `tsc --noEmit` clean; full app vitest shows only the tolerated pre-existing failures.
- **Skill docs (mz4-05):** `photo-tips.md`, `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md` describe the per-response dab law (response session memory, first-visit + Paint-tab Reset defaults, scripts keep the dab on replay); the photo-tips probe ran and compared clean with every baseline byte-identical.

## Task Commits

Each task was committed atomically on `dev`:

1. **Task 1 (tracer, tdd): Per-response Dab brush memory — toggle + five photoTips ride the response session memory** - `67e382336` (fix) — 3 files, 310 insertions / 4 deletions
2. **Task 2 (auto, tdd): Script carriers own the photoTips + tipColors pair fresh — clipboard clone + replay grid no longer alias the source bag/array** - `bb7db4d48` (fix) — 7 files, 283 insertions / 19 deletions
3. **Task 3: Skill docs to the per-response dab law** - `97f3f74d2` (docs) — 4 files, 68 insertions / 7 deletions

**Plan metadata:** orchestrator docs commit (SUMMARY/STATE/PLAN not committed by the executor)

_Note: TDD tasks landed as single `fix(...)` commits — see `## TDD Gate Compliance`._

## Files Created/Modified
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - `AQUARELLE_PHOTO_TIPS_DEFAULTS`, `resetAquarelleDabBrushDefaults()` (3 call sites: `selectAquarelleTip` first visit, `applyAquarelleBrushDefaults` memory miss, `resetAquarellePaintSettings`), `AquarelleResponseMemoryEntry.dabBrushEnabled` + `.photoTips`, capture (fresh copy) / equal (toggle + five fields) / restore
- `app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` - new describe `quick 261230-mz4 — per-response Dab brush memory` (5 tests) + pickAquarelleMedium same/different-group picks + Reset case
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` - Reset test: `quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults`
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts` - `cloneEngineForScript` (copyPhotoTips + `[...tipColors]`, absent stays absent) used by `cloneAquarelleEventForScript`; `replaceClipboardFromPersisted` delegates its shape-identical inline clone to `cloneAquarelleEventForScript`
- `app/src/components/physic-paint/roto/aquarelleReplayGrid.ts` - `cloneEngine` used at BOTH engine spreads (`clone()` + the re-gridded return)
- `app/src/components/physic-paint/roto/aquarelleReplayGrid.test.ts` - fresh-copy test (both paths, in-place source mutation independence, absent stays absent)
- `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts` - duplicate round-trip test (pair fresh copies; absent pair absent; one-sided pairs stay one-sided; empty tipColors)
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts` - Play Script fallback projection carrier test (recorded stroke → `aquarelleEventsFromScript` pair)
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts` - clipboard persisted load + Apply fresh-copy test (source mutation independence)
- `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` - snapshot codec round-trip test (pair preserved, absent absent, re-encode byte-stable)
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` - colour-modes intro (per-response state), Dab brush section (per-response memory + scripts keep the dab bullets), Seams table rows (App state + UI, Carriers, Tests)
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` - description keywords + index row (per-response dab memory, scripts keep the dab)
- `.claude/skills/efx-paint-auto-color/SKILL.md` - keywords + dab section per-response memory bullet
- `.claude/skills/efx-studio-paint/SKILL.md` - router keywords (dab brush per response, response session memory, scripts keep the dab)

## Requirements Evidence

- **mz4-01** — per-response dab memory: `AquarelleResponseMemoryEntry` gains `dabBrushEnabled: boolean` + `photoTips: AquarellePhotoTipsState`; `captureAquarelleResponseEntry` captures `aquarelleDabBrushEnabled.value` + a fresh `{ ...aquarellePhotoTips.value }` copy; `aquarelleResponseEntryEqual` compares the toggle + all five fields; `restoreAquarelleResponseMemoryEntry` calls `setAquarelleDabBrushEnabled(entry.dabBrushEnabled)` + `setAquarellePhotoTips(entry.photoTips)`; first visit (`selectAquarelleTip` remembered-miss AND `applyAquarelleBrushDefaults` memory-miss before the bag early return — incl. `pickAquarelleMedium`) lands `AQUARELLE_PHOTO_TIPS_DEFAULTS` via ONE helper `resetAquarelleDabBrushDefaults()`; `AquarelleToolMemoryEntry` gains NO dab fields.
  Evidence: commit `67e382336` (3 files, 310+/4−); `aquarelleRecordState.sessionMemory.test.ts` new describe — 'a response switch round-trips the dab toggle + the five photoTips values with fresh copies', 'a toggle-only round trip keeps the default bag', 'a first visit from a dirty state lands the defaults (toggle OFF + the five defaults)', 'a same-id re-pick captures the dab state, leaves it unchanged, and restores it after a switch', 'the applyAquarelleBrushDefaults memory miss lands the dab defaults, even for a bagless preset', 'a same-group pick lands the dab defaults (toggle OFF + the five defaults)', 'a different-group pick lands the dab defaults too (fresh landing, first visit)'; Task 1 verify 3 files / 123 tests passed; `tsc --noEmit` clean.
- **mz4-02** — Paint-tab Reset turns dab OFF: `resetAquarellePaintSettings` calls `resetAquarelleDabBrushDefaults()` (L1783) beside the three clears; after Reset the toggle is false, the bag equals the five defaults, the response memory is gone (first visit afterwards).
  Evidence: `aquarelleRecordState.sessionMemory.test.ts` — 'restores the dab defaults beside the three clears (quick 261230-mz4)'; `AquarelleGlobalsPanel.test.ts` — 'quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults'; Task 1 verify 3 files / 123 tests passed.
- **mz4-03** — scripts keep the dab settings on replay: audit of every carrier confirmed the pair is preserved — explicit `copyPhotoTips` pair (`aquarelleStrokeSelection.ts`, `physicsPaintRotoDuplicateScript.ts`, `physicsPaintRotoPlayScriptController.ts`), wholesale `engine` spread (`physicsPaintRotoScriptClipboard.ts` cloneStroke, `physicsPaintRotoScriptSchema.ts` projected, `physicsPaintRotoGroupLifecycle.ts`), AQTL v18 (`scriptTimelineCodec.ts` pair presence byte, `studioScriptSnapshotCodec.ts` watercolor body); the clipboard clone (`cloneAquarelleEventForScript` + `replaceClipboardFromPersisted` inline clone) and `withAquarelleReplayGrid` (both return sites) were SHALLOW (aliased the source bag/array) — fixed with fresh copies (`copyPhotoTips` + `[...tipColors]`, absent stays absent).
  Evidence: commit `bb7db4d48` (7 files, 283+/19−); five new tests — duplicate 'copies a present photoTips + tipColors pair as fresh copies and keeps an absent pair absent (quick 261230-mz4)', Play Script 'photoTips carrier: the fallback projection copies the recorded photoTips + tipColors pair (quick 261230-mz4)', snapshot codec 'round-trips the photoTips + tipColors pair (quick 261230-mz4) and keeps an absent pair absent', clipboard 'the clipboard owns a fresh photoTips + tipColors pair through the persisted load and Apply (quick 261230-mz4)', replay grid 'copies the photoTips bag + tipColors array fresh on both paths (quick 261230-mz4)'; RED at HEAD for the clipboard (L1097) and replay-grid (L134) `not.toBe` assertions → GREEN after the fix; Task 2 verify 8 files / 561 tests passed; `physicsPaintRotoScriptSchema.test.ts` + `scriptTimelineCodec.photoTips.test.ts` + `physicsPaintRotoScriptClipboard.photo.test.ts` green; photo-tips probe compare PASS; no codec / schema / AQTL version change; `git status --porcelain packages/efx-watercolor` empty.
- **mz4-04** — tests: Task 1 tests green (sessionMemory describe + pickAquarelleMedium + Reset + AquarelleGlobalsPanel Reset; 3 files / 123 passed), Task 2 carrier tests green (8 files / 561 passed), `aquarelleRecordState.photoTipsRecord.test.ts` stays green (verify-only, not modified), `tsc --noEmit` clean, full app vitest shows only the tolerated pre-existing failures (10 failed / 11643 passed — PhysicsPaintReferenceGhost x8, PhysicsPaintLoopClipRail x1, projectIoFailureDialog x1).
  Evidence: gate outputs below.
- **mz4-05** — four skill docs describe the per-response dab law; package build + check + vitest green; app tsc clean + full vitest green except the tolerated pre-existing failures; photo-tips probe runs and compares clean; `git status --porcelain packages/efx-watercolor` empty; this SUMMARY written with mz4-01..mz4-05 evidence and acceptance rows 1–10 verbatim PENDING.
  Evidence: commit `97f3f74d2` (4 files, 68+/7−); gate outputs below; `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` empty.

## Gate Results (Verbatim)

### Package build (`pnpm --dir packages/efx-watercolor run build`) — Task 3 execution
```
> @efxlab/efx-watercolor@0.1.0 build /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor
> tsup

CLI Building entry: {"index":"src/index.ts","papers":"src/papers/index.ts","brushes":"src/brushes/index.ts","payload":"src/payload/index.ts","bake":"src/bake/index.ts"}
ESM ⚡️ Build success in 44ms
DTS Build start
DTS ⚡️ Build success in 1590ms
DTS dist/index.d.ts                   183.80 KB
DTS dist/papers.d.ts                  2.66 KB
DTS dist/brushes.d.ts                 8.51 KB
DTS dist/payload.d.ts                 4.11 KB
DTS dist/bake.d.ts                    17.99 KB
DTS dist/tips-DA8z3PEm.d.ts           2.33 KB
DTS dist/toStudioStroke-D4FMRgQt.d.ts 32.49 KB
```
exit 0.

### Package check (`pnpm --dir packages/efx-watercolor run check`) — Task 3 execution
```
> @efxlab/efx-watercolor@0.1.0 check /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor
> tsc --noEmit
```
exit 0 — clean.

### Package vitest (`pnpm --dir packages/efx-watercolor exec vitest run`) — Task 3 execution
```
 Test Files  80 passed (80)
      Tests  2160 passed | 8 skipped (2168)
   Start at  16:58:26
   Duration  4.17s (transform 3.20s, setup 0ms, collect 11.86s, tests 11.47s, environment 7ms, prepare 2.54s)
```
exit 0 (package untouched — the suite still passes).

### App tsc (`pnpm --dir app exec tsc --noEmit`)
Clean — no output, exit 0 (run at Task 1 verify, Task 2 verify, and again at Task 3).

### Task 1 targeted verify (3 files, prior executor run)
```
pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts \
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts \
  src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
```
3 files, 123 tests passed; exit 0.

### Task 2 tests-first run — RED proof at HEAD (pre-fix)
```
pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts \
  src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts \
  src/components/physic-paint/roto/aquarelleReplayGrid.test.ts
```
```
 Test Files  2 failed | 3 passed (5)
      Tests  2 failed | 472 passed (474)
```
- FAIL `src/components/physic-paint/roto/aquarelleReplayGrid.test.ts` > 'copies the photoTips bag + tipColors array fresh on both paths (quick 261230-mz4)' at line 134: `AssertionError: expected { count: 7, spread: 0.25, …(3) } not to be { count: 7, spread: 0.25, …(3) }` — `expect(handDerived.engine.photoTips).not.toBe(bag)`
- FAIL `src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts` > '261022 aquarelle Apply progress' > 'the clipboard owns a fresh photoTips + tipColors pair through the persisted load and Apply (quick 261230-mz4)' at line 1097: same assertion — `expect(clipboardEvent.engine.photoTips).not.toBe(bag)`
- GREEN (characterization at HEAD): `physicsPaintRotoPlayScriptController.test.ts` (288 tests), `physicsPaintRotoDuplicateScript.test.ts`, `studioScriptSnapshotCodec.test.ts`.

### Task 2 targeted verify (8 files) — after the fresh-copy fix
```
pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts \
  src/components/physic-paint/roto/aquarelleReplayGrid.test.ts \
  src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts \
  src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts \
  src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts
```
```
 Test Files  8 passed (8)
      Tests  561 passed (561)
   Start at  16:57:10
   Duration  3.10s (transform 2.06s, setup 0ms, collect 6.03s, tests 1.61s, environment 1ms, prepare 218ms)
```
exit 0 — the two RED tests flipped to GREEN.

### Full app vitest (`pnpm --dir app exec vitest run`) — Task 3 execution
```
 Test Files  3 failed | 533 passed | 2 skipped (538)
      Tests  10 failed | 11643 passed | 1 skipped | 96 todo (11750)
   Start at  16:59:16
   Duration  26.71s (transform 17.96s, setup 0ms, collect 182.18s, tests 83.52s, environment 50ms, prepare 16.26s)
```
Failing files — the tolerated pre-existing set only (none in files this plan touched):
- `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 failed (`TypeError: scratchCtx.getImageData is not a function` — tolerated pre-existing)
- `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` — 1 failed (tolerated pre-existing)
- `src/lib/projectIoFailureDialog.test.ts` — 1 failed (tolerated pre-existing)

### Photo-tips probe run (`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips`)
```
================ medium-engine pixel gate ================
gate      : photo-tips
scenario  : photo-tips
brush     : bristle-round
emboss    : (absent)
body      : (absent)
light     : az 130 / el 38 pinned, intensity 1
bake      : 5664 ms (script + settle, exports excluded)
render    : 30 ms (exports + readbacks)
sheet     : 512x512 (1048576 bytes/export)
renderer  : WebKit WebGL
paper     : 3b9d2354
transparent: 60c4867c
white     : f46dbb85
pigment   : 35163704
result JSON: /tmp/medium-engine/photo-tips.json
total probe: 10893 ms
```
exit 0.

### Photo-tips probe compare (`node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips`)
```
equal     digestPaper        3b9d2354
equal     digestTransparent  60c4867c
equal     digestWhite        f46dbb85
equal     digestPigment      35163704
equal     byteLength         1048576
equal     width              512
equal     height             512
equal     opaqueExportMinAlpha 255
equal     opaqueExportMinAlphaSurface paper
equal     visibleAlphaMaxDelta 0
equal     visibleAlphaSamples 6098
equal     visibleAlphaWorstAt x=154,y=240

RESULT: PASS — all 12 fields equal (photo-tips vs baseline)
```
exit 0.

### Untouched-surface git status
```
git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines   → (empty, exit 0)
git status --porcelain packages/efx-watercolor                                 → (empty, exit 0)
```

### Done-criteria greps
```
grep -n "AQUARELLE_PHOTO_TIPS_DEFAULTS|dabBrushEnabled|resetAquarelleDabBrushDefaults" app/src/components/physic-paint/view/aquarelleRecordState.ts
→ L442 AQUARELLE_PHOTO_TIPS_DEFAULTS, L451 signal initializer, L649 resetAquarelleDabBrushDefaults, L1162 dabBrushEnabled entry field, L1253-1254 capture, L1284 equal, L1304 restore, L1331 helper def, L1469 selectAquarelleTip, L1783 resetAquarellePaintSettings

grep -n "copyPhotoTips" app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts app/src/components/physic-paint/roto/aquarelleReplayGrid.ts
→ clipboard L6 (import), L1558 (cloneEngineForScript); replay grid L4 (import), L26 (cloneEngine)

grep -c "photoTips|tipColors" (5 test files + 2 carriers)
→ duplicate 21, replay grid test 19, clipboard test 13, snapshot codec test 14, play script test 5, replay grid 2, clipboard 2
```

## Decisions Made
- **Per-response dab memory** — the toggle + the five photoTips slider values ride the RESPONSE session memory (`AquarelleResponseMemoryEntry.dabBrushEnabled` + `.photoTips`): fresh bag copy on capture, `aquarelleResponseEntryEqual` on the toggle + all five fields, restore through the compare-then-write setters `setAquarelleDabBrushEnabled` + `setAquarellePhotoTips`. Never a global or cross-response toggle; `AquarelleToolMemoryEntry` stays unchanged (per response only, locked scope).
- **First-visit + Paint-tab Reset defaults** — `AQUARELLE_PHOTO_TIPS_DEFAULTS` = `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }` feeds the `aquarellePhotoTips` signal initializer and ONE helper `resetAquarelleDabBrushDefaults()` (toggle false + the five defaults, idempotent via the compare-then-write setters) called from `selectAquarelleTip`'s remembered-miss branch, `applyAquarelleBrushDefaults`' memory-miss path BEFORE the `if (!bag) return` early return (so `pickAquarelleMedium` and bagless presets land it) and `resetAquarellePaintSettings` (Paint-tab Reset turns dab OFF and the response is a first visit afterwards).
- **Scripts keep the dab on replay** — the llr record option (a) and the spray-only `photoSprayArmed` marker unchanged. Every carrier preserves the `photoTips` + `tipColors` pair; the clipboard clone (`cloneAquarelleEventForScript` / `replaceClipboardFromPersisted`, `cloneEngineForScript`) and `withAquarelleReplayGrid` (`cloneEngine`, both return sites) fresh-copy the present pair via `copyPhotoTips` + `[...tipColors]` (absent stays absent, no undefined-valued key) so the clipboard/apply/replay copies OWN the pair.
- **One clone path in the clipboard** — `replaceClipboardFromPersisted`'s shape-identical inline clone is delegated to `cloneAquarelleEventForScript` (plan step P1 option).
- **Package untouched** — zero changes under `packages/efx-watercolor/` (src, tests, probe, baselines); no codec / Roto schema / AQTL version change; photo-tips probe compare PASS.
- **RED→GREEN split as planned** — the duplicate, Play Script fallback and snapshot codec tests are characterization (green at HEAD — they pin the pair the carriers already preserve); the clipboard persisted load + Apply fresh-copy and the `withAquarelleReplayGrid` fresh-copy tests failed at HEAD (`not.toBe` aliasing) and pass after the fix.

## Deviations from Plan

None — plan executed as written. (Note: Task 1 was committed by a prior executor run of the same plan that was interrupted; its diff was validated against the plan, its verify re-run green, and execution resumed at Task 2. `aquarelleRecordState.photoTipsRecord.test.ts` was verify-only per the plan — not modified.)

## TDD Gate Compliance

**Violation: missing RED commits for the two `tdd="true"` tasks** (same precedent as quick 261230-llr / 261230-jsj).

- **Task 1 (tracer, tdd="true")** landed as a single `fix(261230-mz4): per-response Dab brush memory — toggle + five photoTips ride the response session memory` commit (`67e382336`) containing tests and implementation together; no preceding `test(261230-mz4): ...` RED commit exists.
- **Task 2 (auto, tdd="true")** landed as a single `fix(261230-mz4): script carriers own the photoTips + tipColors pair fresh ...` commit (`bb7db4d48`): the five tests were added and run FIRST at HEAD (2 genuine RED — clipboard L1097, replay grid L134 — vs 472 passing), then the production fresh-copy fix flipped them GREEN, all committed together; no separate RED commit exists.
- No `.gsd/tdd-evidence/261230-mz4-01/` RED evidence record was persisted.
- The plan frontmatter is `type: execute` (task-level `tdd="true"` attributes only), so the plan-level TDD gate did not run.
- All tests added with both tasks pass (Task 1 targeted 123 passed; Task 2 targeted 561 passed; package 2160 passed | 8 skipped), but the TDD commit-scope contract (RED commit → GREEN commit) was not satisfied.

## Issues Encountered
- **Resumed after an interrupted prior executor run:** HEAD at resume was `67e382336` (Task 1 already committed; ledger base `f582b09ad`). Task 1's diff was validated against the plan, its 3-file verify re-run (123 tests passed) and `tsc --noEmit` clean — execution resumed at Task 2 with no rework.
- **Expected RED at HEAD:** the two genuine RED→GREEN tests failed before the production fix (clipboard L1097, replay grid L134 `not.toBe` assertions); green after the fix (8 files / 561 tests passed).
- **Tolerated pre-existing app test failures only:** PhysicsPaintReferenceGhost x8, PhysicsPaintLoopClipRail x1, projectIoFailureDialog x1 — none in files this plan touched.

## User Setup Required
None - no external service configuration required.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist: "approbated UAT").

| # | Step | Expected | Status |
|---|------|----------|--------|
| 1 | Medium tool + a surface response: set Dab brush ON + tweak the sliders on response A, switch to response B | B shows Dab brush OFF with the defaults (Dabs 5 / Spread 50 / Size jitter 40 / Rotation 100 / Opacity 100); back on A the toggle is ON with A's slider values | APPROVED |
| 2 | Watercolor tool + a watercolor response | same per-response memory (toggle + five sliders) | APPROVED |
| 3 | Switch brush tool (Medium ↔ Watercolor ↔ Blend etc.) | the landing response shows its OWN dab state — never a stale global toggle (the artist's exact complaint) | APPROVED |
| 4 | First visit to a response never used this session | Dab brush OFF + the five defaults | APPROVED |
| 5 | Paint-tab Reset | Dab brush turns OFF and the five sliders return to the defaults; the response is a first visit | APPROVED |
| 6 | Toggle OFF, default sliders | the shipped single-tip brush — unchanged | APPROVED |
| 7 | Scripts keep the dab: Save Script / Run Script / Play Script / duplicate / copy-paste | the dab stroke replays with its recorded photoTips + tipColors (same scatter, same colours) | APPROVED |
| 8 | Undo / redo, leave-reopen, Play Script bake | the dab stroke replays identically — live = committed | APPROVED |
| 9 | Photo spray (photo placement, spray mode) | today's photo-colour tips, byte-identical | APPROVED |
| 10 | Pen 1B / Blend / Water / Lift | no Dab brush group, no dab record — out | APPROVED |

- Live UAT status: **APPROVED** (10/10 rows) — artist live UAT 2026-12-30.

## Next Phase Readiness
- Live-approved — artist UAT APPROVED 2026-12-30 (10/10 rows); all five requirements have passing evidence; the photo-tips probe compares clean and every baseline is byte-identical.
- No follow-up engineering has been identified; the dab-brush chain (261230-jsj → 261230-llr → 261230-mz4) is complete.
- Note: TDD gate compliance violation documented above (missing RED commits).

---
*Phase: 261230-mz4-fix-dab-brush-follow-up-after-live-uat-p*
*Completed: 2026-12-30 — live UAT APPROVED (artist) 2026-12-30*

## Self-Check: PASSED

- Files verified on disk: 14 files changed between `f582b09ad` and HEAD, all FOUND; SUMMARY.md FOUND.
- Commits verified as ancestors of HEAD: `67e382336` FOUND, `bb7db4d48` FOUND, `97f3f74d2` FOUND.
- Coverage block: `gsd-tools query uat.classify-coverage --summary` exited 0, valid JSON, `missing_block: false`, `errors: []` — D1–D5 auto-covered (`human_judgment: false`, all `status: pass`), D6 (live UAT) routed to human with rationale.

