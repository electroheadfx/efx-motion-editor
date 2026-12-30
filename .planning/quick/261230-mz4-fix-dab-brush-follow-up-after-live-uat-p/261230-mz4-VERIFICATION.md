---
phase: 261230-mz4-fix-dab-brush-follow-up-after-live-uat-p
verified: 2026-12-30T16:05:49Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261230-mz4-fix-dab-brush-follow-up-after-live-uat-p/261230-mz4-PLAN.md
  - .planning/quick/261230-mz4-fix-dab-brush-follow-up-after-live-uat-p/261230-mz4-SUMMARY.md
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/roto/aquarelleReplayGrid.test.ts
  - app/src/components/physic-paint/roto/aquarelleReplayGrid.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
covered_digest: "v5:sha256:10298dd7601cdf7d01207258053f162eaf5551df3e4bb693e13d79d7bd752d3b"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Acceptance row 1 — Medium tool + a surface response: set Dab brush ON + tweak the sliders on response A, switch to response B"
    expected: "B shows Dab brush OFF with the defaults (Dabs 5 / Spread 50 / Size jitter 40 / Rotation 100 / Opacity 100); back on A the toggle is ON with A's slider values"
    why_human: "Live UAT acceptance row 1 — PENDING. Per-response toggle + slider memory on the visible Paint-tab UI is not observable in unit tests."
  - test: "Acceptance row 2 — Watercolor tool + a watercolor response"
    expected: "same per-response memory (toggle + five sliders)"
    why_human: "Live UAT acceptance row 2 — PENDING. Live watercolor-response UI state must be seen by the artist."
  - test: "Acceptance row 3 — Switch brush tool (Medium ↔ Watercolor ↔ Blend etc.)"
    expected: "the landing response shows its OWN dab state — never a stale global toggle (the artist's exact complaint)"
    why_human: "Live UAT acceptance row 3 — PENDING. Interactive tool-switch behavior across the visible Studio surfaces."
  - test: "Acceptance row 4 — First visit to a response never used this session"
    expected: "Dab brush OFF + the five defaults"
    why_human: "Live UAT acceptance row 4 — PENDING. Live session state of an unvisited response in the Paint tab."
  - test: "Acceptance row 5 — Paint-tab Reset"
    expected: "Dab brush turns OFF and the five sliders return to the defaults; the response is a first visit"
    why_human: "Live UAT acceptance row 5 — PENDING. Visible Reset interaction and rendered slider state."
  - test: "Acceptance row 6 — Toggle OFF, default sliders"
    expected: "the shipped single-tip brush — unchanged"
    why_human: "Live UAT acceptance row 6 — PENDING. Visual comparison against the shipped brush."
  - test: "Acceptance row 7 — Scripts keep the dab: Save Script / Run Script / Play Script / duplicate / copy-paste"
    expected: "the dab stroke replays with its recorded photoTips + tipColors (same scatter, same colours)"
    why_human: "Live UAT acceptance row 7 — PENDING. Cross-script replay look must be observed live; units cover the carrier round trips only."
  - test: "Acceptance row 8 — Undo / redo, leave-reopen, Play Script bake"
    expected: "the dab stroke replays identically — live = committed"
    why_human: "Live UAT acceptance row 8 — PENDING. Cross-session replay and bake must be observed live."
  - test: "Acceptance row 9 — Photo spray (photo placement, spray mode)"
    expected: "today's photo-colour tips, byte-identical"
    why_human: "Live UAT acceptance row 9 — PENDING. Visual regression check of the existing spray look."
  - test: "Acceptance row 10 — Pen 1B / Blend / Water / Lift"
    expected: "no Dab brush group, no dab record — out"
    why_human: "Live UAT acceptance row 10 — PENDING. Live tool/response exclusion check across the Paint tab."
---

# Phase 261230-mz4: Dab brush follow-up — per-response dab memory + fresh-copy script carriers — Verification Report

**Phase Goal:** Fix Dab brush after live UAT — per-response Dab brush memory (each brush response remembers its own dab toggle + five photoTips slider values; first visit to a response restores dab OFF + default bag), Paint-tab Reset lands dab OFF + default bag, and scripts keep the dab settings on replay (record carries the photoTips bag; clipboard clone + replay grid own the bag/array fresh so no aliasing loses them). Dab remains an independent session-only toggle (never a 5th colour mode); packages/efx-watercolor untouched; no codec/Roto schema/AQTL version change; photo spray/reveal/auto laws unchanged.
**Verified:** 2026-12-30T16:05:49Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | mz4-01: per-response dab memory — `AquarelleResponseMemoryEntry` gains `dabBrushEnabled: boolean` + `photoTips: AquarellePhotoTipsState`; `captureAquarelleResponseEntry()` captures `aquarelleDabBrushEnabled.value` + a fresh `{ ...aquarellePhotoTips.value }` copy; `aquarelleResponseEntryEqual` compares the toggle + all five fields; `restoreAquarelleResponseMemoryEntry(entry)` calls `setAquarelleDabBrushEnabled(entry.dabBrushEnabled)` + `setAquarellePhotoTips(entry.photoTips)`; A toggle ON + edited bag → unvisited B → A restores A's toggle + bag while B's first visit lands toggle OFF + `AQUARELLE_PHOTO_TIPS_DEFAULTS` = { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 } (the `aquarellePhotoTips` signal initializes from the same constant); a same-id re-pick captures and keeps; `AquarelleToolMemoryEntry` gains NO dab fields | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleRecordState.ts`: import `setAquarelleDabBrushEnabled` L79-84 (aquarelleAutoColor.ts L147-152 has the compare-then-write setter and never imports aquarelleRecordState — grep 0 hits, no cycle); `AQUARELLE_PHOTO_TIPS_DEFAULTS` L442-448 + signal init L450-452 `{ ...AQUARELLE_PHOTO_TIPS_DEFAULTS }`; entry fields L1162-1163 (`AquarelleToolMemoryEntry` L1173-1184 ends at `tipStep` — no dab fields); capture L1253-1254 `dabBrushEnabled: aquarelleDabBrushEnabled.value` + `photoTips: { ...aquarellePhotoTips.value }`; `aquarellePhotoTipsEqual` L1259-1268 (all five fields) wired into `aquarelleResponseEntryEqual` L1284-1285; restore L1304-1305 `setAquarelleDabBrushEnabled(entry.dabBrushEnabled)` + `setAquarellePhotoTips(entry.photoTips)`; capture L1768 sits before the same-id early return L1769. Behaviorally pinned by `aquarelleRecordState.sessionMemory.test.ts` describe `quick 261230-mz4 — per-response Dab brush memory` (5 tests: A→B→A round trip with `not.toBe` fresh-copy assertions, toggle-only round trip, first visit from a dirty state, same-id re-pick capture+keep, applyAquarelleBrushDefaults memory miss incl. bagless preset) — re-run by verifier, pass |
| 2 | mz4-01: first-visit reset homes — ONE helper `resetAquarelleDabBrushDefaults()` (`setAquarelleDabBrushEnabled(false)` + `setAquarellePhotoTips(AQUARELLE_PHOTO_TIPS_DEFAULTS)`, both compare-then-write → idempotent) called from `selectAquarelleTip`'s `remembered === undefined` branch (L1704-1710) and from `applyAquarelleBrushDefaults`'s memory-miss path BEFORE the `if (!bag) return` early return — so `pickAquarelleMedium` (memory cleared, incl. the same-group path where selectAquarelleTip is skipped) and bagless-preset first visits land the defaults; the capture at L1694 stays before the same-id early return (L1695) | ✓ VERIFIED | `aquarelleRecordState.ts`: helper definition L1331-1334; call sites L649 (applyAquarelleBrushDefaults memory-miss — after the `if (remembered !== undefined) {...return;}` block L640-644, BEFORE `const preset` / `if (!bag) return` L650-652), L1469 (resetAquarellePaintSettings, truth 3), L1783 (selectAquarelleTip — after the remembered-restore early return L1773-1777, before the first-visit overrides restore L1784-1787); `pickAquarelleMedium` L1695-1711 clears the memory (L1705) then calls `applyAquarelleBrushDefaults` (L1710) → memory miss → reset. Behaviorally pinned by sessionMemory tests 'a first visit from a dirty state lands the defaults', 'the applyAquarelleBrushDefaults memory miss lands the dab defaults, even for a bagless preset', 'a same-group pick lands the dab defaults', 'a different-group pick lands the dab defaults too' — pass |
| 3 | mz4-02: Paint-tab Reset turns dab OFF — `resetAquarellePaintSettings` calls `resetAquarelleDabBrushDefaults()` beside the three clears; after Reset `aquarelleDabBrushEnabled.value === false`, `aquarellePhotoTips.value` equals the five defaults, the response memory entry is gone (first visit); the AquarelleGlobalsPanel `onReset` path lands the same state and the re-rendered `aquarelle-dab-brush-toggle` reads aria-checked 'false' with its five sliders disabled | ✓ VERIFIED | `aquarelleRecordState.ts` L1463-1469: three clears (clearAquarelleBrushResponseMemory / clearAquarelleToolSessionMemory / clearActiveSavedResponse) + `resetAquarelleDabBrushDefaults()`; `AquarelleGlobalsPanel.tsx` L274 `const resolved = resetAquarellePaintSettings(landed);` (component file NOT in the commit diff — no component edit needed). Behaviorally pinned by sessionMemory 'restores the dab defaults beside the three clears (quick 261230-mz4)' and `AquarelleGlobalsPanel.test.ts` 'quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults' (pressReset → toggle false, `aquarellePhotoTips.value` toEqual the five defaults, re-rendered switch aria-checked 'false', 5 sliders `disabled: true`) — pass |
| 4 | mz4-03: scripts keep the dab settings on replay — every carrier preserves the `photoTips` + `tipColors` present-iff pair: explicit `copyPhotoTips` + `[...tipColors]` copies (aquarelleStrokeSelection.ts L1201/L1269-1270, physicsPaintRotoDuplicateScript.ts L192-200/L260-261, physicsPaintRotoPlayScriptController.ts L4687-4695/L4738-4739); wholesale `engine` spreads (physicsPaintRotoScriptClipboard.ts cloneStroke, physicsPaintRotoScriptSchema.ts L222/L340, clipboard clone); AQTL v18 through scriptTimelineCodec.ts + studioScriptSnapshotCodec.ts (watercolor body L544 encode / L622 decode); the clipboard + replay-grid engine spreads were SHALLOW at HEAD, so `cloneAquarelleEventForScript` (L1580), the `replaceClipboardFromPersisted` clone (L740, delegated — shape-identical) and `withAquarelleReplayGrid` (L74 clone / L103 re-gridded) now FRESH-copy the present pair (`copyPhotoTips` + `[...tipColors]`, absent stays absent, no undefined-valued key) — the copies OWN the pair; round-trip tests pin it; llr snapshot gate + payload + spray-only photoSprayArmed marker byte-identical; no codec / Roto schema / AQTL version change; schema + AQTL v18 photoTips suites green | ✓ VERIFIED | `physicsPaintRotoScriptClipboard.ts`: `copyPhotoTips` import L6, `cloneEngineForScript` L1555-1562 (present-iff `copyPhotoTips` + `[...tipColors]`), `cloneAquarelleEventForScript` L1564-1583 uses it L1580, `replaceClipboardFromPersisted` L740 maps through `cloneAquarelleEventForScript`; `aquarelleReplayGrid.ts`: `copyPhotoTips` import L4, `cloneEngine` L23-29, used at BOTH spreads L74 + L103. Behavioral: five new tests — duplicate 'copies a present photoTips + tipColors pair as fresh copies and keeps an absent pair absent (quick 261230-mz4)', Play Script 'photoTips carrier: the fallback projection copies the recorded photoTips + tipColors pair (quick 261230-mz4)', snapshot codec 'round-trips the photoTips + tipColors pair (quick 261230-mz4) and keeps an absent pair absent', clipboard 'the clipboard owns a fresh photoTips + tipColors pair through the persisted load and Apply (quick 261230-mz4)' (in-place source mutation independence on both clipboard + apply copies), replay grid 'copies the photoTips bag + tipColors array fresh on both paths (quick 261230-mz4)' (in-place mutation independence on both paths) — all pass. Scope: `git diff f582b09ad..HEAD --name-only` touches none of scriptTimelineCodec.ts, physicsPaintRotoScriptSchema.ts, studioScriptSnapshotCodec.ts, AquarelleCanvasLayer.tsx, aquarelleAutoColor.ts, AquarelleGlobalsPanel.tsx; `git diff f582b09ad..HEAD -- packages/efx-watercolor` empty; snapshot dab gate (L2102-2116) + `buildAquarelleStrokePayload` (L2134) untouched (no hunks after old L1703); schema + `scriptTimelineCodec.photoTips.test.ts` suites green in the verifier re-run |
| 5 | mz4-04: tests — `aquarelleRecordState.sessionMemory.test.ts` (resetAll resets the toggle + bag; new describe for capture/restore round trip, first visit, same-id re-pick, applyAquarelleBrushDefaults miss + bagless preset, pickAquarelleMedium, resetAquarellePaintSettings) and `AquarelleGlobalsPanel.test.ts` (pressReset lands toggle false + the five defaults) green; carrier tests green (duplicate, Play Script fallback, snapshot codec characterization; clipboard + replay-grid fresh-copy RED→GREEN); plus physicsPaintRotoScriptSchema.test.ts and scriptTimelineCodec.photoTips.test.ts; aquarelleRecordState.photoTipsRecord.test.ts stays green; tsc --noEmit clean | ✓ VERIFIED | Re-run by verifier: 11 targeted files (sessionMemory, AquarelleGlobalsPanel, photoTipsRecord, duplicate, PlayScriptController, ScriptClipboard, ScriptClipboard.photo, aquarelleReplayGrid, studioScriptSnapshotCodec, ScriptSchema, scriptTimelineCodec.photoTips) → `Test Files 11 passed (11)`, `Tests 684 passed (684)`; `pnpm --dir app exec tsc --noEmit` exit 0, no output. Test diffs inspected (not vacuous): real behavioral assertions on the signals + in-place mutation independence; photoTipsRecord.test.ts untouched (not in the diff; green) |
| 6 | mz4-05: skill docs + gates + SUMMARY — photo-tips.md (colour-modes intro, Dab brush section, Seams table), efx-paint-solid-bristle/SKILL.md, efx-paint-auto-color/SKILL.md, efx-studio-paint/SKILL.md describe dab as PER RESPONSE (toggle + five sliders ride the response session memory; first visit and Paint-tab Reset land the defaults; scripts keep the dab on replay); package build + check + vitest green; app tsc clean + full app vitest green except the tolerated pre-existing failures; photo-tips probe runs and compares clean; `git status --porcelain packages/efx-watercolor` empty; `261230-mz4-SUMMARY.md` written with mz4-01..mz4-05 evidence and the live-UAT acceptance rows verbatim marked PENDING | ✓ VERIFIED | Docs: commit `97f3f74d2` (4 files, 68+/7−) — photo-tips.md adds "session-only and PER RESPONSE" intro (L11-18), Dab brush bullets "Per-response memory (quick 261230-mz4)" + "Scripts keep the dab on replay (quick 261230-mz4)" and the Seams table App state + UI / Carriers / Tests rows (AQUARELLE_PHOTO_TIPS_DEFAULTS, resetAquarelleDabBrushDefaults, cloneEngineForScript, cloneEngine); the three SKILL.md keyword blocks updated (dab per response, response session memory, AQUARELLE_PHOTO_TIPS_DEFAULTS, scripts keep the dab). Gates re-run by verifier: package `run build` exit 0; package `run check` exit 0; package vitest `Test Files 80 passed (80)` / `Tests 2160 passed \| 8 skipped (2168)`; app `tsc --noEmit` exit 0; full app vitest (run once) `Test Files 3 failed \| 533 passed \| 2 skipped (538)`, `Tests 10 failed \| 11643 passed \| 1 skipped \| 96 todo (11750)` — failures only in PhysicsPaintReferenceGhost.test.ts (8), projectIoFailureDialog.test.ts (1), PhysicsPaintLoopClipRail.test.tsx.test.ts (1) — tolerated pre-existing, none in files this quick touched; probe run exit 0 + compare `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)`; `git status --porcelain packages/efx-watercolor` empty (also after the probe); SUMMARY exists (401 lines) with mz4-01..mz4-05 evidence and the acceptance table rows 1–10 verbatim PENDING |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | per-response dab memory + defaults constant + reset helper + 3 call sites | ✓ VERIFIED | 4323 lines; L442-448 constant, L450-452 signal init, L1162-1163 entry fields, L1253-1254 capture, L1259-1268 equal helper, L1284-1285 equal, L1304-1305 restore, L1331-1334 helper, L649 / L1469 / L1783 call sites |
| `app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` | new mz4 describe + pickAquarelleMedium cases + Reset case | ✓ VERIFIED | 782 lines (+190); describe `quick 261230-mz4 — per-response Dab brush memory` (5 tests) + 2 pickAquarelleMedium cases + 'restores the dab defaults beside the three clears (quick 261230-mz4)' |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | pressReset lands toggle false + five defaults | ✓ VERIFIED | 2000 lines (+39); 'quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults' |
| `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | stays green (verify-only) | ✓ VERIFIED | 772 lines, untouched (not in diff); green in the 11-file re-run |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts` | fresh-copy engine helper in clone + persisted load | ✓ VERIFIED | 1788 lines; `copyPhotoTips` import L6; `cloneEngineForScript` L1555-1562; L740 delegate; L1580 use |
| `app/src/components/physic-paint/roto/aquarelleReplayGrid.ts` | fresh-copy engine helper at both return sites | ✓ VERIFIED | 105 lines; `cloneEngine` L23-29; L74 + L103 |
| `app/src/components/physic-paint/roto/aquarelleReplayGrid.test.ts` | fresh-copy test (both paths + mutation independence) | ✓ VERIFIED | 165 lines (+54); new mz4 test |
| `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts` | duplicate round-trip test | ✓ VERIFIED | 720 lines (+44); helper extended (photoTips/tipColors conditional) + new mz4 test |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts` | Play Script fallback projection test | ✓ VERIFIED | 7607 lines (+58); 'photoTips carrier: the fallback projection copies the recorded photoTips + tipColors pair (quick 261230-mz4)' |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts` | clipboard persisted load + Apply fresh-copy test | ✓ VERIFIED | 2460 lines (+55); new mz4 test in `261022 aquarelle Apply progress` |
| `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` | snapshot codec round-trip test | ✓ VERIFIED | 859 lines (+40); 'round-trips the photoTips + tipColors pair (quick 261230-mz4) and keeps an absent pair absent' |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` | per-response dab law + fresh-copy carriers | ✓ VERIFIED | 471 lines (+46); intro L11-18, two mz4 bullets in the Dab brush section, Seams table rows updated |
| `.claude/skills/efx-paint-solid-bristle/SKILL.md` | per-response keywords + index row | ✓ VERIFIED | 73 lines; description + index row |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | per-response keywords + dab bullet | ✓ VERIFIED | 471 lines (+23); keywords + "Per-response memory (quick 261230-mz4)" bullet |
| `.claude/skills/efx-studio-paint/SKILL.md` | router keywords | ✓ VERIFIED | 557 lines; keywords added |
| `.planning/quick/.../261230-mz4-SUMMARY.md` | mz4-01..mz4-05 evidence + rows PENDING | ✓ VERIFIED | 401 lines; evidence per requirement; acceptance table rows 1–10 all PENDING |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `aquarelleRecordState.ts` | `aquarelleAutoColor.ts` | import `setAquarelleDabBrushEnabled` L79-84; capture reads `aquarelleDabBrushEnabled.value` L1253; restore L1304 + reset helper L1332 call `setAquarelleDabBrushEnabled`; no import cycle (aquarelleAutoColor.ts never imports aquarelleRecordState — grep 0) | WIRED | Signal + setter exist L147-152 in aquarelleAutoColor.ts (plain compare-then-write); sessionMemory tests pass |
| `AquarelleGlobalsPanel.tsx` | `aquarelleRecordState.ts` | `onReset` L274 `resetAquarellePaintSettings(landed)`; the reset restores the dab defaults beside the three clears — no component edit (file not in diff) | WIRED | Panel Reset test via `pressReset()` passes (toggle false, defaults, switch aria-checked 'false', 5 sliders disabled) |
| `aquarelleRecordState.ts` | `physicsPaintRotoDuplicateScript.ts` | `aquarelleStrokeFromScriptEvent` copies the recorded photoTips + tipColors pair (L192-200 / L260-261) — pinned by the new duplicate-script test | WIRED | Duplicate carrier untouched by this quick (pre-existing fresh copies); test passes |
| `aquarelleRecordState.ts` | `physicsPaintRotoPlayScriptController.ts` | `aquarelleEventsFromScript` fallback `project` copies the recorded pair (L4687-4695 / L4738-4739) — pinned by the new controller test | WIRED | Play controller carrier untouched; test passes (288 controller tests green) |
| `physicsPaintRotoScriptClipboard.ts` | `scriptTimelineCodec.ts` | `cloneAquarelleEventForScript` L1580 + `replaceClipboardFromPersisted` L740 (delegated) fresh-copy the present pair (`copyPhotoTips` + `[...tipColors]`) so clipboard/apply copies OWN the pair; pair survives the AQTL v18 presence byte (codec untouched) — pinned by clipboard + snapshot codec tests | WIRED | In-place source mutation independence asserted in the clipboard test; snapshot codec round trip byte-stable |
| `aquarelleReplayGrid.ts` | `physicsPaintRotoScriptClipboard.ts` | `withAquarelleReplayGrid` fresh-copies the present pair at BOTH engine spreads (L74 clone / L103 re-gridded) — pinned by the aquarelleReplayGrid fresh-copy test | WIRED | Callers: clipboard L1074 + L1215, PhysicsPaintStudio.tsx L11950 receive the owned copy; test asserts `not.toBe` + mutation independence on both paths |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Response memory entry (`aquarelleRecordState.ts` L1253-1254) | `aquarelleDabBrushEnabled.value` + `{ ...aquarellePhotoTips.value }` | Live session signals (aquarelleAutoColor.ts / recordState signal) captured on every selectAquarelleTip switch (incl. same-id) | Yes — capture→restore round trip pinned by behavioral tests (`toEqual` + `not.toBe` fresh-copy checks) | ✓ FLOWING |
| Restore path (`aquarelleRecordState.ts` L1304-1305) | `entry.dabBrushEnabled`, `entry.photoTips` | `aquarelleBrushResponseMemory` entry → `setAquarelleDabBrushEnabled` / `setAquarellePhotoTips` compare-then-write setters | Yes — A→B→A round trip test observes the restored values in the live signals | ✓ FLOWING |
| First-visit / Reset defaults (`resetAquarelleDabBrushDefaults` L1331-1334) | `AQUARELLE_PHOTO_TIPS_DEFAULTS` constant | Static constant → setters → signals | Yes — first-visit, bagless preset, pickAquarelleMedium and Reset tests assert the landed five values | ✓ FLOWING |
| Replay/clipboard copies (`cloneEngineForScript` / `cloneEngine`) | `engine.photoTips`, `engine.tipColors` | Source `AquarelleStrokePayload` → `copyPhotoTips` + `[...tipColors]` fresh copies (present-iff) | Yes — mutation-independence assertions (`bag.count = 3; colors[0] = '#000000'`) prove the derived copies hold the original data | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| 11 targeted test files (Task 1 + Task 2 verify lists) | `pnpm --dir app exec vitest run <sessionMemory, AquarelleGlobalsPanel, photoTipsRecord, duplicate, PlayScriptController, ScriptClipboard, ScriptClipboard.photo, aquarelleReplayGrid, studioScriptSnapshotCodec, ScriptSchema, scriptTimelineCodec.photoTips>` | `Test Files 11 passed (11)`; `Tests 684 passed (684)` | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0, no output | ✓ PASS |
| Full app vitest (run once) | `pnpm --dir app exec vitest run` | `Test Files 3 failed \| 533 passed \| 2 skipped (538)`; `Tests 10 failed \| 11643 passed \| 1 skipped \| 96 todo (11750)` — failing files: `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1) — all tolerated pre-existing, none in files this quick touched | ✓ PASS (only tolerated pre-existing failures) |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 | ✓ PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | `Test Files 80 passed (80)`; `Tests 2160 passed \| 8 skipped (2168)` | ✓ PASS |
| Package untouched (status) | `git status --porcelain packages/efx-watercolor` | empty (also after probe/build runs) | ✓ PASS |
| Package untouched (range) | `git diff --stat f582b09ad..HEAD -- packages/efx-watercolor` | empty | ✓ PASS |
| Scope guard | `git diff --stat f582b09ad..HEAD` | 14 files, 661+/30− (10 app code/test + 4 skill docs; no package.json, no codec/Roto-schema/AQTL, no package files) | ✓ PASS |
| Defaults constant + entry fields + helper greps | `grep -n "AQUARELLE_PHOTO_TIPS_DEFAULTS\|dabBrushEnabled\|resetAquarelleDabBrushDefaults" app/src/components/physic-paint/view/aquarelleRecordState.ts` | constant L442, signal L451, call sites L649/L1469/L1783, entry field L1162, capture L1253, equal L1284, restore L1304, helper L1331 | ✓ PASS |
| Fresh-copy helper greps | `grep -n "copyPhotoTips" physicsPaintRotoScriptClipboard.ts aquarelleReplayGrid.ts` | clipboard L6 import + L1558; replay grid L4 import + L26 | ✓ PASS |
| Debt markers in changed files | `grep -nE "\b(TBD\|FIXME\|XXX)\b"` across `git diff --name-only f582b09ad..HEAD` | 0 matches | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-tips scenario | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` | exit 0; renderer WebKit WebGL; paper `3b9d2354`, transparent `60c4867c`, white `f46dbb85`, pigment `35163704`; `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)`; package status still empty after the run | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| mz4-01 | PLAN `requirements` | per-response dab memory (toggle + five photoTips on the response memory; fresh bag copy; first-visit defaults via the one helper; `AquarelleToolMemoryEntry` unchanged) | ✓ SATISFIED | Truths 1–2; aquarelleRecordState.ts + sessionMemory tests |
| mz4-02 | PLAN `requirements` | Paint-tab Reset turns dab OFF + the five defaults beside the three clears | ✓ SATISFIED | Truth 3; resetAquarellePaintSettings L1463-1469; panel Reset test |
| mz4-03 | PLAN `requirements` | scripts keep the dab on replay — carrier audit + fresh-copy clipboard clone + replay grid + five round-trip tests | ✓ SATISFIED | Truth 4; cloneEngineForScript / cloneEngine; 5 tests; codec/schema untouched; probe PASS |
| mz4-04 | PLAN `requirements` | tests green (sessionMemory, panel Reset, carrier tests, schema + codec photoTips suites), tsc clean, full app vitest green except tolerated pre-existing | ✓ SATISFIED | Truth 5; verifier re-runs (684 targeted, tsc 0, full suite 10 tolerated failures) |
| mz4-05 | PLAN `requirements` | four skill docs + gates + probe + package untouched + SUMMARY with rows PENDING | ✓ SATISFIED | Truth 6; docs diff 97f3f74d2; build/check/vitest green; probe PASS; package status/diff empty; SUMMARY 401 lines |

No mz4-IDs exist in the milestone REQUIREMENTS.md (quick task — requirement IDs declared in the PLAN only). No orphaned requirements found.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| SUMMARY | TDD Gate Compliance | Missing RED commits for the two `tdd="true"` tasks (tests and implementation landed in one `fix(...)` commit each; the Task 2 RED proof — clipboard L1097 + replay grid L134 `not.toBe` failures at HEAD — is recorded in the SUMMARY) | ℹ️ Info | Process note only; plan is `type: execute`; all added tests pass and the two RED→GREEN assertions were verified to now be green |
| `.planning/quick/.../261230-mz4-PLAN.md` (must_haves mz4-03 narrative) | n/a | Audit narrative cites `physicsPaintRotoGroupLifecycle.ts` L135-139 as a wholesale-engine-spread carrier, but the file contains no `engine` / `aquarelleEvents` / `photoTips` / `tipColors` references (grep 0 hits) — it is a no-payload carrier (group override records only) | ℹ️ Info | No behavioral impact — a file that never touches stroke payloads cannot drop or alias the pair; the audit conclusion (every carrier preserves the pair) still holds |
| pre-existing test files | n/a | `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1) fail in the full app run | ℹ️ Info | Tolerated pre-existing failures (same set as the llr run); none in files this quick touched |

No blockers, no `TBD`/`FIXME`/`XXX` debt markers in any changed file.

### Human Verification Required

The task's acceptance table is live UAT (artist). Rows 1–10 remain PENDING — all automated gates pass.

#### 1. Per-response dab memory A → B → A, Medium (row 1) — PENDING

**Test:** Medium tool + a surface response: set Dab brush ON + tweak the sliders on response A, switch to response B.
**Expected:** B shows Dab brush OFF with the defaults (Dabs 5 / Spread 50 / Size jitter 40 / Rotation 100 / Opacity 100); back on A the toggle is ON with A's slider values.
**Why human:** Per-response toggle + slider memory on the visible Paint-tab UI is not observable in unit tests.

#### 2. Watercolor response per-response memory (row 2) — PENDING

**Test:** Watercolor tool + a watercolor response.
**Expected:** same per-response memory (toggle + five sliders).
**Why human:** Live watercolor-response UI state must be seen by the artist.

#### 3. Tool switch lands each response's own dab state (row 3) — PENDING

**Test:** Switch brush tool (Medium ↔ Watercolor ↔ Blend etc.).
**Expected:** the landing response shows its OWN dab state — never a stale global toggle (the artist's exact complaint).
**Why human:** Interactive tool-switch behavior across the visible Studio surfaces.

#### 4. First visit to an unused response (row 4) — PENDING

**Test:** First visit to a response never used this session.
**Expected:** Dab brush OFF + the five defaults.
**Why human:** Live session state of an unvisited response in the Paint tab.

#### 5. Paint-tab Reset (row 5) — PENDING

**Test:** Paint-tab Reset.
**Expected:** Dab brush turns OFF and the five sliders return to the defaults; the response is a first visit.
**Why human:** Visible Reset interaction and rendered slider state.

#### 6. Toggle OFF, default sliders (row 6) — PENDING

**Test:** Toggle OFF, default sliders.
**Expected:** the shipped single-tip brush — unchanged.
**Why human:** Visual comparison against the shipped brush.

#### 7. Scripts keep the dab on replay (row 7) — PENDING

**Test:** Save Script / Run Script / Play Script / duplicate / copy-paste.
**Expected:** the dab stroke replays with its recorded photoTips + tipColors (same scatter, same colours).
**Why human:** Cross-script replay look must be observed live; units cover the carrier round trips only.

#### 8. Undo / redo, leave-reopen, Play Script bake (row 8) — PENDING

**Test:** Undo / redo, leave-reopen, Play Script bake.
**Expected:** the dab stroke replays identically — live = committed.
**Why human:** Cross-session replay and bake must be observed live.

#### 9. Photo spray regression (row 9) — PENDING

**Test:** Photo spray (photo placement, spray mode).
**Expected:** today's photo-colour tips, byte-identical.
**Why human:** Visual regression check of the existing spray look.

#### 10. Tool/response exclusion (row 10) — PENDING

**Test:** Pen 1B / Blend / Water / Lift.
**Expected:** no Dab brush group, no dab record — out.
**Why human:** Live tool/response exclusion check across the Paint tab.

### Gaps Summary

No gaps. All 6 must-have truths (mz4-01..mz4-05) are VERIFIED against the codebase, all 6 key links are WIRED, all 16 artifacts exist and are substantive, and every gate claim in the SUMMARY was re-run by the verifier and reconciled: 11 targeted test files 684 passed; app `tsc --noEmit` exit 0; full app vitest 10 failed / 11643 passed — the 10 failures only in the three tolerated pre-existing files (PhysicsPaintReferenceGhost x8, projectIoFailureDialog, PhysicsPaintLoopClipRail); package build/check exit 0 and package vitest 80 files / 2160 passed | 8 skipped; photo-tips probe `RESULT: PASS — all 12 fields equal`; `packages/efx-watercolor` untouched (`git status` empty, `git diff f582b09ad..HEAD -- packages/efx-watercolor` empty); no codec / Roto schema / AQTL version change; no debt markers. The 10 live-UAT acceptance rows remain PENDING — the task awaits the artist's live UAT, hence status `human_needed`.

---

_Verified: 2026-12-30T16:05:49Z_
_Verifier: Claude (gsd-verifier)_
