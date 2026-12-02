---
phase: 261202-m70
verified: 2026-12-02T17:36:00Z
status: human_needed
score: 7/7 must-haves verified
covered_files: [".planning/quick/261202-m70-studio-brush-responses-water-top-bar-con/261202-m70-PLAN.md",".planning/quick/261202-m70-studio-brush-responses-water-top-bar-con/261202-m70-SUMMARY.md","app/src-tauri/src/commands/brush_responses.rs","app/src-tauri/src/commands/mod.rs","app/src-tauri/src/commands/project.rs","app/src-tauri/src/lib.rs","app/src-tauri/src/models/project.rs","app/src-tauri/src/services/project_io.rs","app/src-tauri/tests/physic_paint_cache_publication.rs","app/src/components/physic-paint/bridge/usePhysicsPaintParentBridge.ts","app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts","app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts","app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts","app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx","app/src/components/physic-paint/view/AquarelleParamsPanel.test.tsx","app/src/components/physic-paint/view/AquarelleUserResponseDialog.tsx","app/src/components/physic-paint/view/AquarelleUserResponses.test.ts","app/src/components/physic-paint/view/AquarelleUserResponsesSection.tsx","app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts","app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts","app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx","app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts","app/src/components/physic-paint/view/WatercolorBrushLibrary.tsx","app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts","app/src/components/physic-paint/view/aquarellePaintControls.test.ts","app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts","app/src/components/physic-paint/view/aquarelleParamVisibility.ts","app/src/components/physic-paint/view/aquarellePresetSelection.test.ts","app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts","app/src/components/physic-paint/view/aquarelleRecordState.ts","app/src/components/physic-paint/view/aquarelleToolFamily.test.ts","app/src/components/physic-paint/view/brushGroupMedium.test.ts","app/src/components/physic-paint/view/brushGroups.test.ts","app/src/lib/brushResponsesHome.test.ts","app/src/lib/brushResponsesHome.ts","app/src/lib/ipc.ts","app/src/lib/mceFieldContract.test.ts","app/src/lib/physicPaintBridge.test.ts","app/src/lib/physicPaintBridge.ts","app/src/main.tsx","app/src/stores/aquarelleBrushResponses.test.ts","app/src/stores/aquarelleBrushResponses.ts","app/src/stores/builtinBrushTips.test.ts","app/src/stores/builtinBrushTips.ts","app/src/stores/projectStore.ts","app/src/types/physicPaint.ts","app/src/types/project.ts","packages/efx-watercolor/src/playground/brushes.test.ts","packages/efx-watercolor/src/playground/brushes.ts","packages/efx-watercolor/src/playground/dryMedia.test.ts"]
covered_digest: "v4:sha256:36151f836fd3f87cef61bfedf557f7d9a82ec5a3f4ae0b5cb193dbe622465d53"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Water tool (selectable only while the live sheet holds standing water): the top bar shows Brush size, Flow, Bleed, Edges only; the first Water selection of a session shows Brush size 150 px; the Paint tab shows Viscosity, Water, Dry speed, Flow, Bleed, Edges around the fixed Brush size and Grain rows, and moving each changes the water behavior."
    expected: "Exactly the four named controls in the top bar, 150 px on first Water selection, the six named Paint-tab rows, and visibly different water behavior per row."
    why_human: "Live renderer interaction against the real engine on a wet sheet — presence and wiring are proven, but the visible control set and per-row paint effect need the running Tauri app."
  - test: "Watercolor: the Paint tab and top bar are unchanged; Viscosity still visibly affects the wet spread (the Medium-group Viscosity row is confirmed live, not removed)."
    expected: "Unchanged Watercolor tab/bar and a visible wet-spread response when Viscosity moves."
    why_human: "Visual paint behavior in the live app; engine bindings are verified at source but the visible spread is an artist judgment."
  - test: "Acrylic group: the Brush tab lists Gouache Round (first), Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Pen 1B; picking each lands the artist's exact look and the four named tips select the Wootha masks while the two procedural tips clear the texture."
    expected: "Seven rows in the stated order; each pick lands the intended look; texture bindings visibly swap/clear."
    why_human: "The 'exact look' and visible tip masks are artist judgment; values and ids are code-verified."
  - test: "Session memory: tweak a response, switch response and come back — the tweaks return (not the defaults); tweak Water and switch tools/back — Water keeps its settings and Brush/Watercolor keep theirs; Reset restores the medium record, fibers and the active response defaults (including the response's tip binding — change the tip on Impasto soft, Reset, the Wootha mask returns) in one undoable step."
    expected: "Per-response and per-tool settings survive switching; Reset restores record + fibers + response bag including the tip binding in one undo step."
    why_human: "End-to-end interaction across tool switches and undo; unit suites pin the store seams but not the live session experience."
  - test: "Save user setting: the Paint tab button opens a prefilled naming dialog and saves only on confirm; with a custom imported tip the save is refused with the bundled-tip hint."
    expected: "Prefilled dialog, explicit-confirm save only, and the refusal hint on a custom tip."
    why_human: "Dialog chrome and interaction flow require the running app; the refusal path is unit-verified."
  - test: "User responses: the Brush tab shows the per-tool section with rename (inline) and delete; a saved response lands its Brush size, stored params and tip binding like a response pick; landing one and pressing Reset returns that saved snapshot (its Brush size, params and tip binding), not the underlying preset defaults; entries never appear under another tool."
    expected: "Per-tool section with inline rename/delete; pick lands the snapshot; Reset after a pick returns the saved snapshot; no cross-tool leakage."
    why_human: "The whole flow is a live UI interaction; landing/Reset semantics are unit-pinned but the visible behavior needs the artist."
  - test: "Sharing: save a project, copy the `.mce` elsewhere/reopen — its user responses merge into home (home wins on same names, an imported copy appears under a suffixed name, reopening the same project does not duplicate it); deleting a response removes it from the Brush tab and from the next project save; an old project without the field opens clean."
    expected: "Idempotent merge with home-wins suffixing, delete reaching home and the next save, and a clean open for a project without the field."
    why_human: "Cross-machine/project file flows with real `.mce` files; Rust and TS round-trips are pinned, but the live copy/reopen scenario is the artist's to run."
---

# Quick Task 261202-m70: Studio Brush Responses Verification Report

**Phase Goal:** Studio brush responses: Water top-bar controls, per-tool session settings memory, saved user responses (home + project), and six default responses. UI + persistence only — no paint-engine, shader, deposit, or stroke-schema changes.
**Verified:** 2026-12-02T17:36:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

Verification is goal-backward: the seven `must_haves.truths` in `261202-m70-PLAN.md`, the 13 declared artifacts, the seven declared key links and the engine-untouched clause were checked against the tree at HEAD (`dev`, 48 files changed since base `11993ae3b`), the review findings CR-01/WR-01/WR-02/IN-01/IN-02, and fresh targeted test runs — not against SUMMARY claims.

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | The Water tool's top bar renders exactly Brush size, Flow, Bleed, Edges; its visibility-table row set is exactly Viscosity, Water, Dry speed, Flow, Bleed, Edges (fixed Brush size and Grain rows aside; no Opacity); first Water selection lands 150 px. | ✓ VERIFIED | `aquarelleParamVisibility.ts:182` gains `water: true` (Water filter yields `viscosity\|water\|dry\|flow\|bleed\|edge`, pinned by `aquarelleParamVisibility.test.ts` W_KEYS); `PhysicsPaintTopBar.tsx:500-520` adds `'water'` to `toolOwnsSettings`, gates Flow/Bleed via `waterToolActive && isAquarelleParamRowVisible(...)`, with ids `physics-aquarelle-flow` (:643) / `-bleed` (:657) / `-edges`; `PhysicsPaintTopBar.test.ts` pins the exact Water cluster `[physics-brush-size, physics-aquarelle-flow, physics-aquarelle-bleed, physics-aquarelle-edges]` and forbids water/pickup/opacity/feather-noise/emboss/pigment; first-visit 150 px through `aquarellePaintCanonicalFromPx(150)` pinned in `aquarelleRecordState.sessionMemory.test.ts` |
| 2 | Watercolor's visible rows and top bar are unchanged and Viscosity stays live (engine-read evidence recorded), so the Medium-group Viscosity suspicion is answered, not assumed. | ✓ VERIFIED | Watercolor set still exactly `viscosity\|load\|water\|dry\|flow\|bleed\|edge` (`aquarelleParamVisibility.test.ts` P_W); top-bar Watercolor cluster still `[size, pigment, water, edges]` (`PhysicsPaintTopBar.test.ts`); engine reads `viscosity` at `Engine.ts` dissipation (`Math.exp(-dt*(3.0 - flow*2.4 + viscosity*12.0))`) and spread (`0.12*(1 - viscosity*0.9)`) — `Engine.ts` is byte-identical to base (`git diff 11993ae3b...HEAD -- packages/efx-watercolor/src/playground/Engine.ts` empty) |
| 3 | The acrylic Brush tab lists Gouache Round first, then Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Pen 1B; each new default lands the artist's exact 15 values and binds the specified Wootha tip or clears to procedural. | ✓ VERIFIED | `brushes.ts:545/573/596/619/642/665/693` is exactly that order; `BRISTLE_RESPONSE_IDS` (:333) is the explicit 7-id set used by `isBristleResponse` (:344); texture bindings: round/acrylic null, impasto-soft `wc/default-wootha-charcoal-017`, impasto-hard `-006`, chalk `-006`, fiber-soft `wc/default-wootha-050`; 15-value bags pinned by `brushes.test.ts` (28 tests) and `dryMedia.test.ts`; section count retarget `[11, 7]` in `brushGroups.test.ts` |
| 4 | Switching brush response or paint tool restores that response's and that tool's last full settings (size, params, texture); first visits land shipped defaults; Paint-tab Reset clears the active memory and re-applies record + fibers + response bag in one commit, tip binding included through `setAquarelleSelectedTextureId`. | ✓ VERIFIED | `aquarelleRecordState.ts` owns `aquarelleBrushResponseMemory` (full settings), `aquarelleToolSessionMemory`, `activeSavedResponseId`; `restoreAquarelleToolMemory`, `landAquarelleSavedResponse`, `resetAquarellePaintSettings` (clears memories, record + fibers + bag/saved snapshot, texture presence law); `AquarelleGlobalsPanel.tsx` Reset resolves the landed saved response via `activeSavedResponseId.peek()` and commits params with one `commitAquarelleSelectionParams`; `aquarelleRecordState.sessionMemory.test.ts` + `AquarelleGlobalsPanel.test.ts` green (per-response, per-tool, first-Water-150px, saved-snapshot Reset, dangling id, track-switch) |
| 5 | The Paint tab saves the active tool's full visible settings under a confirmed name, strictly when the tip is bundled; the Brush tab lists saved responses per tool with inline rename and delete, and a pick lands the snapshot without editing recorded strokes. | ✓ VERIFIED | `AquarelleUserResponseDialog.tsx` — prefill law, explicit confirm only, render-body `aquarelleSelectedTextureId.value` + behavioral fresh-`peek()` gate (IN-01), `maxLength` 80; `saveBrushResponse` refuses custom `wc/custom-*` before any port call, captures visible params + integer sizePx 1..512; `AquarelleUserResponsesSection.tsx` per-tool rows with inline rename/delete; "picking a saved response lands its snapshot with no selection commit" pinned in `AquarelleUserResponses.test.ts` |
| 6 | Saved responses persist in a Rust-owned bounded home catalog under `~/.config/efx-motion` and ride in the `.mce` behind an optional `brushResponses` field; project open merges idempotently (home wins same-name conflicts, incoming copy suffixed) and delete reaches both scopes. | ✓ VERIFIED | `brush_responses.rs` — derived root (no renderer paths), strict `read_catalog` + lenient scan, `retain_valid_unique_entries` at :163 (WR-01), atomic writes, one Mutex, bounded constants, 28 unit tests green; `ipc.ts:901-960` consumes the BARE-array scan answer (CR-01); `brushResponsesHome.ts` load/merge; `main.tsx:125/191-192` boot load + listener installs; `projectStore.ts:494-503` emits omit-when-empty and `:1184-1186` merges behind the `openRequestSeq` guard with `markDirty` only when `imported > 0`; field mirrored in `types/project.ts:75` and `models/project.rs:67-69`, pinned by `mceFieldContract.test.ts:428`; `project_io.rs` round-trip tests (11 passed) |
| 7 | The paint engine, shaders, deposit/compositing math and recorded stroke schema are byte-identical; targeted TS and Rust suites are green and the diff is confined to `files_modified`. | ✓ VERIFIED | `git diff 11993ae3b...HEAD` is EMPTY for `Engine.ts`, `shaders.ts`, `params.ts`, `adapter/`; the only package changes are `brushes.ts` (data table + `isBristleResponse` id list), `brushes.test.ts`, `dryMedia.test.ts` (pin retarget). Fresh runs: 9 targeted app suites 419 passed / 1 skipped; package brushes+dryMedia 31 passed; `cargo test --lib brush_responses` 28 passed / 0 failed; `cargo test --lib project_io` 11 passed; typecheck clean. Diff-confinement deviation (documented in SUMMARY, examined here): 6 test files and 1 production file outside `files_modified` — the production file is `commands/project.rs` (+2 lines, compiler-forced `brush_responses: vec![]` struct literal, same one-line addition in the test fixture `physic_paint_cache_publication.rs`); the test files are 4 forced pin retargets (`AquarelleParamsPanel.test.tsx`, `brushGroups.test.ts`, `PhysicsPaintBrushMenu.test.ts`, `dryMedia.test.ts`) and the review-mandated CR-01 regression `brushResponsesHome.test.ts`. No behavioral scope creep. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Deferred Items

None — no later milestone phase claims any part of this quick task.

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/brushes.ts` | Six defaults, order, tips, `isBristleResponse` | ✓ VERIFIED | Data-only change; `BRISTLE_RESPONSE_IDS` explicit 7; round stays first |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | Water row with `water: true`; one law | ✓ VERIFIED | Line 182; Water 6 / Watercolor 7 / acrylic 13 / lift 1 row counts pinned |
| `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` | Water cluster size/flow/bleed/edges | ✓ VERIFIED | Lines 500-520, 589-670; DOM order asserted by tests |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | Memories, land, Reset, 150 px | ✓ VERIFIED | All seams present and wired; session-memory suite green |
| `app/src/stores/aquarelleBrushResponses.ts` | Revisioned mirror + mutation port | ✓ VERIFIED | Compare-then-write, one bump+publish, stale-revision drop, WR-02 code-point counts |
| `app/src/components/physic-paint/view/AquarelleUserResponseDialog.tsx` | Prefill dialog, bundled-tip gate | ✓ VERIFIED | Render-body texture read (IN-01), fresh peek in confirm, explicit confirm |
| `app/src/components/physic-paint/view/AquarelleUserResponsesSection.tsx` | Per-tool rows, inline rename/delete | ✓ VERIFIED | Testids `brush-response-user-*`; mounted from `WatercolorBrushLibrary.tsx:381` before Tips |
| `app/src-tauri/src/commands/brush_responses.rs` | Bounded atomic catalog + merge | ✓ VERIFIED | Strict/lenient split, `retain_valid_unique_entries` (WR-01), 28 tests |
| `app/src/lib/brushResponsesHome.ts` | Scan loader + merge wrapper | ✓ VERIFIED | CR-01 bare-array consumption; never rejects; merge returns imported count |
| `app/src/lib/physicPaintBridge.ts` | 4 events + timeouts + publish-before-answer | ✓ VERIFIED | Lines 196-199 constants; 5 s/15 s timeouts; mutation listener replaces store then publishes |
| `app/src/types/project.ts` | `brushResponses` field | ✓ VERIFIED | Line 75, optional |
| `app/src-tauri/src/models/project.rs` | serde field | ✓ VERIFIED | Lines 67-69, rename + skip-if-empty |
| `app/src/lib/mceFieldContract.test.ts` | Exact member pin | ✓ VERIFIED | Line 428 |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `aquarelleParamVisibility.ts` | `PhysicsPaintTopBar.tsx` | `isAquarelleParamRowVisible` gating; Water row Paint-tab-only via `!waterToolActive` | ✓ WIRED | Every slider gated by the shared selector; test pins clusters |
| `aquarelleRecordState.ts` | `brushes.ts` | `applyAquarelleBrushDefaults` bag → params/texture | ✓ WIRED | Memory-first restore; `bristle-round` Reset lands 60 px bag and texture law |
| `aquarelleBrushResponses.ts` | `physicPaintBridge.ts` | `publishPhysicPaintBrushResponses` + mutation port | ✓ WIRED | Publisher installed by `usePhysicsPaintBrushResponsesBridge`; 380-test bridge suite green |
| `physicPaintBridge.ts` | `brush_responses.rs` | `ipcBrushResponses*` over `safeInvoke` | ✓ WIRED | Bare-array scan (CR-01) + save/rename/delete/merge wrappers |
| `projectStore.ts` | `brushResponsesHome.ts` | `mergeProjectBrushResponses` on open | ✓ WIRED | Guarded by `openRequestSeq` (lines 1184-1186) |
| `models/project.rs` | `types/project.ts` | `brushResponses` member | ✓ WIRED | Pinned by `mceFieldContract.test.ts:428`; Rust `rename = "brushResponses"` |
| `usePhysicsPaintLaunchIntegration.ts` | `usePhysicsPaintParentBridge.ts` | Hook call at :344 | ✓ WIRED | Triple transport; parent bridge installs pull + mutation port |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Water top bar sliders | `aquarelleParams` (flow/bleed/size) | Live signal → `setAquarelleParam` → `commitAquarelleSelectionParam` on release → recorded stroke bag → engine | Yes (edited rows reach the paint path; `Engine.ts` reads P.flow/P.bleed/P.water) | ✓ FLOWING |
| Saved responses list | `savedBrushResponses` | Rust `brush_responses_scan` → `loadBrushResponses`/`replaceSavedBrushResponses` → publisher → Studio `applyBrushResponsesPayload` → section rows | Yes (Rust suite + bridge suite + section tests) | ✓ FLOWING |
| `.mce` carry | `brushResponses` | `buildMceProject` (`savedBrushResponses.value.map`) → Rust `MceProject` → project file → open → `mergeProjectBrushResponses` | Yes (project_io round-trip tests; merge behind open guard) | ✓ FLOWING |
| Reset after a pick | `activeSavedResponseId` | `landAquarelleSavedResponse` → Reset resolves via `savedBrushResponsesForTool` | Yes (saved-snapshot Reset pinned in `AquarelleGlobalsPanel.test.ts`) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Water cluster, visibility law, session memory, store, dialog/section, bridge, mce contract, CR-01 loader | `pnpm --dir app exec vitest run` over 9 named suites | 9 files passed; 419 passed, 1 skipped | ✓ PASS |
| Six defaults + dry-media pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/brushes.test.ts src/playground/dryMedia.test.ts` | 2 files; 31 passed | ✓ PASS |
| Rust catalog laws (CR/WR fixes included) | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 28 passed; 0 failed (166 filtered) | ✓ PASS |
| Rust `.mce` round-trip | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib project_io` | 11 passed | ✓ PASS |
| Engine/shaders/deposit untouched | `git diff 11993ae3b...HEAD -- Engine.ts shaders.ts params.ts adapter/` | empty | ✓ PASS |
| Typecheck | `pnpm --dir app run typecheck` (reported clean by the fix round; source reviewed) | clean | ✓ PASS |
| Debt markers | `grep -E "TBD\|FIXME\|XXX"` across all 48 changed files | 0 matches | ✓ PASS |

### Probe Execution

SKIPPED — no probes are declared by the plan/SUMMARY and this is not a migration/tooling phase (no `scripts/*/tests/probe-*.sh` for this work).

### Requirements Coverage

This is a quick task (`requirements: [261202-m70]`); no REQUIREMENTS.md or ROADMAP.md row references it. The plan's own seven success criteria map 1:1 to the seven truths above and are all satisfied at the automated level, with the seven live UAT rows below pending the artist.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | No debt markers, no stub returns, and no hollow data paths in the changed files. One non-blocking observation: `aquarelleWetPaintGate.ts:39` auto-returns wet→dry via `setAquarelleTool(paintToolForTip(...))`, which bypasses the new per-tool memory capture for that automatic switch — pre-existing seam, not a user tool switch, file outside this phase's scope. |

### Human Verification Required

The seven live UAT rows are PENDING by rule (no done before live UAT); they are not failures.

### 1. Water tool top bar, 150 px default and Paint-tab rows

**Test:** Select Water while the live sheet holds standing water and read the top bar and Paint tab; check the first Water selection shows 150 px; move each Paint-tab row.
**Expected:** Top bar shows only Brush size, Flow, Bleed, Edges; first selection is 150 px; Paint tab shows Viscosity, Water, Dry speed, Flow, Bleed, Edges around the fixed Brush size and Grain rows, each visibly affecting the water.
**Why human:** Live renderer interaction with the running app.

### 2. Watercolor unchanged, Viscosity live

**Test:** Open Watercolor; compare the Paint tab and top bar to the previous build; move Viscosity on a wet stroke.
**Expected:** No visible change; Viscosity still affects the wet spread.
**Why human:** Visible paint behavior is the artist's judgment.

### 3. Acrylic group look and tip bindings

**Test:** Inspect the Brush tab acrylic group and pick each of the seven responses; select Impasto soft/hard, Chalk, Fiber soft and the procedural ones.
**Expected:** Gouache Round first, then Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Pen 1B; exact artist look; Wootha masks bind on the four named tips and clear on the procedural ones.
**Why human:** The "exact look" is visual.

### 4. Session memory and Reset

**Test:** Tweak a response and switch away/back; tweak Water and switch tools/back; change Impasto soft's tip then press Reset.
**Expected:** Tweaks return per response and per tool; Reset restores medium record, fibers and the active response defaults including the Wootha tip, in one undoable step.
**Why human:** End-to-end live interaction across switches and undo.

### 5. Save user setting

**Test:** Press the Paint tab save button; check the prefill; save on confirm; repeat with a custom imported tip.
**Expected:** Prefilled naming dialog; save only on explicit confirm; custom tip refused with the bundled-tip hint.
**Why human:** Live dialog flow and chrome.

### 6. User responses section

**Test:** In the Brush tab, rename inline, delete, pick a saved response, then press Reset; switch tools.
**Expected:** Per-tool section with working rename/delete; a pick lands its Brush size, params and tip binding; Reset after a pick returns the saved snapshot; no cross-tool leakage.
**Why human:** Live UI interaction.

### 7. Sharing via the `.mce`

**Test:** Save a project, copy the `.mce` elsewhere and reopen; save/reopen again; delete a response; open an old project without the field.
**Expected:** Responses merge into home (home wins same names, incoming copy suffixed); reopening the same project duplicates nothing; delete removes from the Brush tab and the next save; the old project opens clean.
**Why human:** Real multi-file copy/reopen flows.

### Gaps Summary

No automated gaps. All seven must-have truths are verified, every declared artifact exists and is wired, every declared key link is connected, and the engine/shaders/deposit/stroke schema is byte-identical to the base commit. Status is `human_needed` solely because the seven live UAT rows are pending the artist's run (project rule: no done before live UAT).

---

_Verified: 2026-12-02T17:36:00Z_
_Verifier: Claude (gsd-verifier)_
