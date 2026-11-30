---
phase: 261130-frh
plan: 01
status: complete
subsystem: ui
tags: [preact, toolbar, sidebar, physics-paint, brand-mark, accent-export, single-click-card, source-scan-pins]

requires:
  - quick: 261006-dfy
    provides: "the Physics Paint sidebar card (Layer / Current frame rows, accent borderLeft, double-click launch)"
  - quick: 261112-hfk
    provides: "the EFX mark sitting in the Studio top bar — /img/efx-logo.png, alt EFX Motion, 30x30 (PhysicsPaintTopBar.tsx)"
provides:
  - "Editor top bar: the 30x30 EFX Motion mark (the Studio asset) as the first toolbar child, before New"
  - "Editor top bar: the Export button on the theme accent pair bg-(--color-accent) / hover:bg-(--color-accent-hover), warm literal gone"
  - "Physics Paint sidebar card: single-click launch through the unchanged guarded bridge, no launch button, Edit + live frame row, valid-only orange hover, valid-gated role/tabIndex/Enter/Space, inert when invalid"
affects: [editor-toolbar, sidebar-physics-paint, live-uat]

actuals:
  tokens: 3522
  tasks: 2
  commits: 4
plan_head_before: 0f81122fa70bd43175c85691581a6e18d168d679
plan_head_after: 76744a48a907e50f7234af12393992c29915c5aa
commits: 4

tech-stack:
  added: []
  patterns:
    - "Source-scan pin with comment stripping: read the .tsx at collection time and strip block+line comments before every assertion, so a negative scan (no warm literal, no onDblClick) can never trip on documentation"
    - "Valid-gated card contract: role/tabIndex/onKeyDown all keyed on the SAME validContext predicate that already gates the warning copy, with a nested-control stopPropagation guard so Delete Roto can never bubble into the card"
    - "Class-owned resting background: move backgroundColor out of the inline style into bg-(--sidebar-input-bg) so a Tailwind hover class can win (inline styles beat classes)"
    - "Space-safe keyboard activation on a role=button div: handleCardKeyDown preventDefaults AND stopPropagations, because CanvasArea's window-level Space handlers skip only INPUT/TEXTAREA/contentEditable"

key-files:
  created:
    - app/src/components/layout/Toolbar.brandAndExport.test.ts
  modified:
    - app/src/components/layout/Toolbar.tsx
    - app/src/components/sidebar/PhysicPaintProperties.tsx
    - app/src/components/sidebar/PhysicPaintProperties.test.ts

key-decisions:
  - "The mark reuses the Studio asset byte-for-byte (src /img/efx-logo.png, alt EFX Motion, width/height 30, h-[30px] w-[30px] object-contain) — no new asset, no import, no separator (none requested)."
  - "Export wears the accent as its RESTING colour (no active-state conditional): the artist asked for a non-warm Export action; icon, title and handler are byte-identical."
  - "The card's resting background moved from an inline style to bg-(--sidebar-input-bg): an inline background-color would defeat the hover class, and the plan requires the resting surface unchanged — the class resolves to the same token value."
  - "The hover tint uses the arbitrary-hex + slash-opacity idiom hover:bg-[#FF6633]/15 (the established bg-[#8B5CF6]/30 form): no bg-(--var)/opacity combination exists in the codebase and #FF6633 IS --color-dot-orange."
  - "The launch button was removed WHOLE (no reuse of its title on the card by copy-paste risk): the positive title pin 'Open Roto paint at the current editor frame.' moved onto the card element itself."
  - "handleCardKeyDown stops propagation on the handled keys only: CanvasArea's window-level Space handlers do not skip a focused role=button div, so Space must not double-fire playback."
  - "Delete Roto keeps its own stopPropagation guard even though it is currently a SIBLING of the clickable card — the guard holds the invariant if the layout is later nested, and the pin counts exactly two stopPropagation sites."

requirements-completed: [261130-frh]

coverage:
  - id: D1
    description: "Editor top bar renders the 30x30 EFX Motion mark before New and the Export button wears the accent / accent-hover pair with its icon, title and handler unchanged; no warm literal left"
    requirement: "261130-frh"
    verification:
      - kind: unit
        ref: "app/src/components/layout/Toolbar.brandAndExport.test.ts — 'renders the 30×30 EFX Motion mark before the New button' + 'wears the accent / accent-hover token pair and keeps its icon, title and handler'"
        status: pass
    human_judgment: true
    rationale: "The pins prove the source markup and class pair; only the artist can judge the rendered mark (undistorted, ~30x30) on the dark and light themes and the accent hover in the live app."
  - id: D2
    description: "Physics Paint card opens the Studio on one click through the unchanged guarded bridge; inert (no role, no tab stop, no hover, no pointer) when invalid; Edit + live frame row; Delete Roto conditional with its own click guard"
    requirement: "261130-frh"
    verification:
      - kind: unit
        ref: "app/src/components/sidebar/PhysicPaintProperties.test.ts — 'single-click card contract (261130-frh)' describe (8 pins) plus the 9 retained contract pins"
        status: pass
    human_judgment: true
    rationale: "Source pins cannot observe the actual launch, the real hover tint, the live frame number update while stepping, or that Space does not also start playback — the 9 live UAT rows are the gate."
---

# Quick 261130-frh: Editor chrome polish and one-click Physics Paint card

**The editor top bar now leads with the 30x30 EFX Motion mark (the Studio asset) and an accent-blue Export; the Physics Paint sidebar card launches the Studio in ONE click — launch button gone, Edit + live frame row, valid-only orange hover, keyboard-operable, inert when invalid.**

Three concrete affordance fixes the artist asked for, editor-only: brand presence in the editor, a non-warm Export action, and a Studio entry that no longer needs a double-click or a separate button. No Studio component, store, engine, persistence or schema file was touched.

## What shipped

### Task 1 — `b673f363e` (test/RED) + `f15a2dfb4` (feat/GREEN)

`app/src/components/layout/Toolbar.tsx`:

- The EFX Motion mark is the FIRST child of the toolbar root, before New:
  `<img src="/img/efx-logo.png" alt="EFX Motion" width={30} height={30} class="h-[30px] w-[30px] shrink-0 object-contain" />`
  — the identical asset and size PhysicsPaintTopBar.tsx renders (cited in a one-line comment). No import, no dependency, no separator.
- The Export button's class string became exactly
  `flex items-center justify-center rounded-[5px] bg-(--color-accent) hover:bg-(--color-accent-hover) w-8 h-8 cursor-pointer transition-colors`
  (was `bg-[#F97316] hover:brightness-125`). The Download icon (`Download size={16} class="text-white"`), the `title="Export (Cmd+Shift+E)"` and the editorMode toggle onClick are byte-identical. The orange literals in ExportProgress.tsx / ExportView.tsx / AddFxMenu.tsx are out of scope and untouched.

New pin `app/src/components/layout/Toolbar.brandAndExport.test.ts` (2 tests): mark src/alt/size present, mark index < New-title index, `F97316` absent, the 400-char slice before the Export title carries both accent tokens, `Download size={16}` present — every assertion on comment-stripped source.

### Task 2 — `034f54280` (test/RED) + `76744a48a` (feat/GREEN)

`app/src/components/sidebar/PhysicPaintProperties.tsx`:

- The full-width accent launch button and its busy label are removed entirely. "Delete Roto" stays, behind `hasCurrentRotoFrame ?`, with its title, its disabled/cursor classes, and a new `onClick={(event) => { event.stopPropagation(); deleteCurrentRotoFrame(); }}` (sibling today, guard holds the invariant if nested tomorrow).
- The card div binds `onClick={handleOpenCanvas}` directly; `handleOpenCanvas`'s first line `if (!validContext || opening) return;` is verbatim — that is BOTH the inert-when-invalid rule and the no-double-open/busy guard. Both double-click handlers (card body + name label) are deleted; clicking the layer name now opens too.
- Card class tail: `${validContext && !opening ? 'cursor-pointer hover:bg-[#FF6633]/15' : 'cursor-default'}`; the resting background moved from inline style to `bg-(--sidebar-input-bg)` so the hover can win; the `borderLeft: '2px solid var(--color-accent)'` stays inline exactly as shipped.
- Accessibility/inertness: `role={validContext ? 'button' : undefined}`, `tabIndex={validContext ? 0 : undefined}`, `aria-busy={opening ? 'true' : undefined}`, `onKeyDown={validContext ? handleCardKeyDown : undefined}`; `handleCardKeyDown` handles `Enter` and `' '`, `preventDefault()`, `stopPropagation()` (the CanvasArea Space guard), then opens.
- The second row's left label reads `Edit`; its right value stays `{currentFrame}` with tabular-nums (live timeline read).
- Untouched: invalid-context warning copy, apply-error line and its listener, blend-mode/opacity controls, display-name derivation.

`app/src/components/sidebar/PhysicPaintProperties.test.ts` rewritten: the double-click describe and the launch-button label pin are gone; 9 retained pins (action titles, bridge single-path + payload slice, warning copy, disabled classes, SliderStepper/opacity, display name, accent border, no-accent-hex) stay; a new `single-click card contract (261130-frh)` describe carries 8 pins (no onDblClick, exactly one `onClick={handleOpenCanvas}`, the guard verbatim, no busy label, `>Edit<` + no "Current frame" + `{currentFrame}`, `bg-(--sidebar-input-bg)` + the exact inline borderLeft, exactly one `hover:bg-[#FF6633]/15` + the exact class tail, role/tabIndex/onKeyDown/aria-busy/Enter/Space, exactly two `stopPropagation` sites with the Delete block guard, `hasCurrentRotoFrame ?`).

## Gate results (verbatim, final tree)

1. **Diff scope** — `git diff --stat 0f81122fa..HEAD` names exactly the four declared files; no PhysicsPaintTopBar.tsx, no Studio component, no store, no engine, no persistence/schema file:

```
 .../layout/Toolbar.brandAndExport.test.ts          | 54 +++++++++++++++
 app/src/components/layout/Toolbar.tsx              |  4 +-
 .../sidebar/PhysicPaintProperties.test.ts          | 79 ++++++++++++++++------
 .../components/sidebar/PhysicPaintProperties.tsx   | 48 ++++++-------
 4 files changed, 138 insertions(+), 47 deletions(-)
```

2. **Typecheck** — `pnpm --dir app run typecheck` exit 0 (run at both GREEN checkpoints and again on the final tree).

3. **Task 1 pins** — `pnpm --dir app exec vitest run src/components/layout/Toolbar.brandAndExport.test.ts src/components/layout/Toolbar.noModuleSwitcher.test.ts`:

```
 Test Files  2 passed (2)
      Tests  6 passed (6)
```

4. **Task 2 pins** — `pnpm --dir app exec vitest run src/components/sidebar/PhysicPaintProperties.test.ts`:

```
 Test Files  1 passed (1)
      Tests  17 passed (17)
```

5. **Full app suite** — `pnpm --dir app exec vitest run`, run TWICE (once concurrently with the pin runs, once alone):

```
 Test Files  2 failed | 467 passed | 2 skipped (471)
      Tests  2 failed | 9927 passed | 1 skipped | 96 todo (10026)
```

The two failures are the SAME in both runs:

- `src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts > Lift pointerdown gate (261028-k03 D3) > records the ENGINE-resolved tool per stroke, never a stale carried value` — the documented pre-existing stale pin (its fixture calls `onStrokeEnd(tool)` while the source ships `onStrokeEnd(tool, smoothRelief)` since `1bf43b285`; STATE.md 2026-11-29 baseline).
- `src/lib/physicPaintBridge.test.ts > 63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` — the known pre-existing full-suite load/timing flake in an UNTOUCHED file. It PASSES in isolation: `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` → `Test Files 1 passed (1)` / `Tests 186 passed | 1 skipped (187)` / `Duration 3.75s`. STATE.md records the identical flake on prior quicks over unrelated code: 261129-fxe ("one parallel-load flake (186/186 in isolation)") and 261129-h22 ("bridge flake did not reproduce"), and 261128-owc targeted this very file's bounded-wait under full-suite load. Reported, not silenced — this diff touches no bridge, no store, no engine code.

## TDD gate evidence

Both tasks ran RED → GREEN with `RED_EVIDENCE_OK` verdicts from `gsd_run check tdd-red-evidence` (evidence records under `.gsd/tdd-evidence/261130-frh/`, gitignored):

| Task | RED target | Verdict | GREEN commit |
|------|-----------|---------|--------------|
| 1 | `261130-frh editor Toolbar brand mark > renders the 30×30 EFX Motion mark before the New button` (2 tests, 2 failed) | `RED_EVIDENCE_OK` (target_test_failed) | `f15a2dfb4` |
| 2 | `single-click card contract (261130-frh) > binds a single click on the card to the guarded open path` (17 tests, 7 failed, 10 retained pins passing) | `RED_EVIDENCE_OK` (target_test_failed) | `76744a48a` |

## Task Commits

1. **Task 1 RED** — `b673f363e` (test)
2. **Task 1 GREEN** — `f15a2dfb4` (feat)
3. **Task 2 RED** — `034f54280` (test)
4. **Task 2 GREEN** — `76744a48a` (feat)

## Deviations from Plan

None — plan executed exactly as written. (Wording-level choices only: the Delete Roto guard comment sits above the button in a JSX expression position rather than inside the attribute list, and the `handleCardKeyDown` guard is written `if (event.key === 'Enter' || event.key === ' ')` to carry the plan's two positive pins verbatim.)

## Issues Encountered

- **vitest `--reporter=tap-flat` emits malformed TAP for this file** (multiline `actual` values are written at column 0, so the classifier reported `Non-TAP data in report` / `Malformed TAP`). Per the RED evidence contract's reporter guidance, the planned target was RERUN with the supported JUnit reporter (`--reporter=junit --outputFile=...`), and the unmodified XML was submitted — `RED_EVIDENCE_OK` for both tasks. The tap capture was preserved separately, not edited to parse.
- **`physicPaintBridge.test.ts` full-suite flake** — see Gate 5 above; passes 186/186 in isolation, pre-existing and out of this quick's scope.

## Known Stubs

None — no hardcoded empty values, no placeholder copy, no unwired data sources. The card reads `timelineStore.currentFrame.value` live and the mark is a build-time static asset.

## Threat Flags

None — no new network, auth, file-access or persistence surface. The mark is a static public asset; the Export class is a static theme token; card activation reuses the existing bridge whose launch request is re-validated fail-closed.

## Live UAT rows — PENDING the artist (NOTHING claimed passed)

1. Editor top bar shows the EFX Motion mark at the far left, before New, ~30×30, undistorted, on the dark and light themes.
2. Export button is accent blue; hover lightens to accent-hover; Download icon white; title reads Export (Cmd+Shift+E); Cmd+Shift+E still toggles the Export view.
3. One click anywhere on the Physics Paint card (Layer row, layer name, frame row) opens the Studio at the current frame.
4. Two rapid clicks do not open a second Studio / no re-open while opening.
5. Invalid context: the card shows the existing warning, has no orange hover and no pointer cursor, is not keyboard-focusable, and clicking does nothing.
6. The card row reads "Edit" + the current frame number; stepping the timeline updates the number live.
7. Delete Roto appears only when the current frame has a roto frame; clicking it deletes that frame and never opens the Studio.
8. Keyboard: with a valid card, Tab reaches it; Enter and Space each open the Studio, and Space does NOT also start playback.
9. The resting card background is unchanged from before; the hover tint is orange and clears on leave.

## Files Created/Modified

- `app/src/components/layout/Toolbar.tsx` (modified) — mark before New; Export on the accent pair
- `app/src/components/layout/Toolbar.brandAndExport.test.ts` (created) — 2 source-scan pins
- `app/src/components/sidebar/PhysicPaintProperties.tsx` (modified) — one-click card contract
- `app/src/components/sidebar/PhysicPaintProperties.test.ts` (modified) — 8 new pins + 9 retained pins

---
*Quick: 261130-frh*
*Completed: 2026-11-30 (automated-ready; live UAT pending)*

## Self-Check: PASSED

- All 4 source/test files exist; SUMMARY.md exists.
- All 4 task commits are ancestors of HEAD (76744a48a).
- Working tree clean except the untracked quick-task planning dir (orchestrator docs commit).
