---
phase: 261210-mto
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
autonomous: true
requirements: [261210-mto]
estimate:
  tokens: 35000
  raw_tokens: 70000
  tasks: 3
  confidence: high

must_haves:
  truths:
    - "In the watercolor Move/Edit sheet entered with the default Paint scope, the Tool filter dropdown offers Eraser whenever the edit frame has lift strokes: with the bundle seam present, tool options enumerate every category present on the frame, not only those inside the current type scope (D-mto-01). Baseline: the pre-fix dialog offered only All tools + Medium under 'paint' [HEAD=not-offered EXPECT=offered]."
    - "Choosing Eraser routes the ONE shared type filter to 'lift' through the Studio bundle seam (setStrokeTypeFilter -> the selection setter): rows list the eraser strokes, the selection is pruned to the new scope, and the canvas outline/hit-test/lasso list the same set because the edition port reads aquarelleStrokeTypeFilter.value live (D-mto-03)."
    - "Choosing any paint category (Medium, Watercolor, Water, Pen, Emboss, any *-vector category) routes the scope to 'paint'; choosing All tools routes it to 'all' — the deleted Paint | Eraser | All row is restored through the one surviving dropdown (D-mto-02). The plain Select entry still defaults to 'paint': AQUARELLE_STROKE_FILTER_DEFAULT and setAquarelleSelectMode stay byte-untouched (D-mto-04)."
    - "The dialog never imports or calls the selection setter directly — the guardrail pins stay green (no parenthesized setter call in the dialog source, setter absent from the dialog's selection import region); the write crosses the optional bundle member, and an absent seam keeps the pre-fix display-only narrowing byte-identical (D-mto-03)."
    - "The tip fallback is judged against the NEW scope's rows in the same gesture: the seam runs first (a real scope change resets the fine filters), the stored tip is read fresh after it, then the tip and tool filters are written — no dropdown combination lists zero rows (D-mto-05)."
    - "The Draft seam is untouched: the bundle's settleDraft/armDraft and the dialog's Draft switch block are not modified by this plan (D-mto-06)."
    - "Studio live UAT (human, pending in the SUMMARY, never claimed passed): plain Select -> dropdown Eraser -> eraser rows with matching outline/click; pick Medium -> paint rows return; Tab cycle and the Eraser tool's Edit switch stay truthful (the switch is DERIVED from the same signal)."
  artifacts:
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "the Tool select's onChange calls bundle.setStrokeTypeFilter?.(strokeToolImpliedTypeFilter(nextTool)); the Studio wires that member to setAquarelleStrokeTypeFilter (~line 297), the ONE compare-then-write setter that prunes the selection and resets the fine filters"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "the watercolor bundle factory (const bundle: StrokeSettingsDialogBundle = {, ~line 12638) gains `setStrokeTypeFilter: setAquarelleStrokeTypeFilter,` next to the unchanged unfiltered listStrokes line (~12644); the setter is a module function, so no memo dep changes"
    - from: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      to: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      via: "aquarelleScriptStrokeEditionPort.listStrokes/hitTestStroke/lassoSelect (~lines 742-750) read aquarelleStrokeTypeFilter.value LIVE, and the dialog's typeRows (line 668) filters on the same signal — one scope drives rows, outline, hit-test and lasso"
---

<objective>
In the Studio watercolor Move/Edit stroke sheet, the Tool filter dropdown must offer Eraser. Selecting Eraser must list the frame's eraser strokes and make them selectable with rows and canvas outline/hit-test consistent, by routing the type-scope change through a Studio bundle seam (the dialog guardrail forbids the dialog from importing/calling the selection setter directly). Paint stays the default entry; the Draft seam is untouched.

Purpose: the artist's bug report (v2.2.0) — the "All tools" dropdown never recognizes Eraser strokes because rows/tool options derive from the type-filtered listing (PhysicsPaintStrokeSettingsDialog.tsx:668-672) and the global type filter defaults to 'paint' on every plain Select entry (aquarelleStrokeSelection.ts:142). Quick 261112-lq4 deleted the Paint | Eraser | All row and made the dialog derive (never override) the type filter; only the Eraser tool's top-bar Edit switch or the Tab cycle admits lift rows today. Tab (while Select is on) is the hidden workaround, not a substitute.

Output: a new pure model law (strokeToolImpliedTypeFilter) + the optional StrokeSettingsDialogBundle seam (setStrokeTypeFilter), the dialog's tool select enumerating the full frame listing and routing its category through the seam, the Studio bundle wiring to setAquarelleStrokeTypeFilter, behavior tests proving the end-to-end path (including selection pruning and the live filter the overlay/hit-test read), updated source pins, focused suites + app typecheck green. Studio visuals are user-side live UAT.

Source audit (all items COVERED):
- GOAL (bug description: dropdown offers Eraser; selecting lists eraser rows + outline/hit-test consistent; route the type change through a Studio bundle seam; Paint stays the default entry; do not touch the Draft seam; Studio UAT by the artist) — Tasks 1-3 + verification; decision trace D-mto-01..06. COVERED.
- REQ (261210-mto: one focused quick) — all tasks; requirements frontmatter. COVERED.
- RESEARCH (Level 0: no new dependency, no external integration; the seam mirrors the shipped optional bundle members; no DISCOVERY.md needed) — Task 2-3 actions cite the existing idiom. COVERED.
- CONTEXT (no CONTEXT.md for a quick; orchestrator-verified anchors re-checked on the live tree 2026-12-10: dialog 461/664-696/1218-1264, selection 142/297-326/738-751, model 309/494/569/687, Studio 12638-12644, pins at Studio.test 3328-3344, dialog.test 774-796/1085-1095, model.test 2837-2963) — Decision trace. COVERED.
- Excluded (never planned): changing AQUARELLE_STROKE_FILTER_DEFAULT or the plain Select entry (stays 'paint'); restoring a segmented Paint | Eraser | All row; touching the Draft seam (armDraft/settleDraft/draft switch); changing the Colors/Tip selects; changing the overlay/hit-test/lasso engine code; any engine/shader/paint-law file (this is selection-scope UI only); UI/CSS contract tests (project rule); new dependencies.

Assumptions (quick-task sane defaults):
- D-mto-01 (options source): when the bundle carries the seam, tool options enumerate every category present on the FULL frame listing (strokes); a bundle WITHOUT the seam keeps the legacy typeRows-derived options — the pre-fix behavior stays byte-identical for any non-routing bundle (the List tab is watercolor-only anyway).
- D-mto-02 (category -> scope map): 'lift' -> 'lift'; 'all' -> 'all'; every other category (brush, watercolor, water, pen, emboss, vector, *-vector) -> 'paint'. "All tools" becomes truthful (it includes Eraser), completing the deleted row's three segments through the one surviving dropdown. A category option never yields zero rows: it only appears when the frame carries it, and its scope is applied in the same gesture.
- D-mto-03 (seam): optional `setStrokeTypeFilter?: (filter: StrokeListTypeFilter) => void` on StrokeSettingsDialogBundle; the Studio wires it to the ONE selection setter; the dialog never imports or calls that setter itself (parenthesized-call literal stays absent from the dialog). The seam is a module function — no memo dep churn.
- D-mto-04 (defaults): AQUARELLE_STROKE_FILTER_DEFAULT stays 'paint'; setAquarelleSelectMode stays untouched (plain Select entry 'paint', Eraser-tool Edit entry 'lift'); the Lift Edit switch remains DERIVED (selectMode && filter === 'lift').
- D-mto-05 (gesture order): seam call first -> read the stored tip fresh (a real scope change reset it to 'all') -> resolve the tip against the NEW scope rows -> write tip -> write tool. Idempotent scope writes keep the stored fine filters (shipped compare-then-write law), so a same-scope category pick stays display-only.
- D-mto-06 (non-goals): Draft seam untouched; no segmented row; no second entry point; no engine changes; no UI/CSS contract tests.

Decision trace:
- D-mto-01 full-listing options (seam-gated) — Task 2(a); fallback proven by the untouched shipped tests.
- D-mto-02 category -> scope map — Task 1 (helper), Task 2(b) (use at the gesture).
- D-mto-03 seam contract + wiring — Task 1 (interface member), Task 2(b) (call), Task 3(a/b) (Studio wiring).
- D-mto-04 defaults untouched — Task 2 comment rewrite; guarded by the whole-file pin that the Studio never reads the signal's value and by not editing aquarelleStrokeSelection.ts.
- D-mto-05 gesture order — Task 2(b) + tests.
- D-mto-06 non-goals — verified in the verification section.

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md

# Read once each (patterns to mirror, not to re-derive):
@app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
@app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
@app/src/components/physic-paint/view/strokeSettingsModel.ts
@app/src/components/physic-paint/PhysicsPaintStudio.tsx

# Skill discipline:
# - Skill('efx-preact-reactivity'): the dialog reads signals only in its render body (narrow leaf reads,
#   shipped pattern); the new writes happen ONLY in the select's onChange event handler — never in the
#   render body, never in an effect; no useState; the Studio bundle gains a stable module function
#   (identity-stable, no memo invalidation).
# - No efx-studio-paint needed: nothing here changes what paint looks like (selection-scope UI only).

# Live facts verified 2026-12-10 (re-verify if the tree moved):
# - Dialog: `const strokeTypeFilter = aquarelleStrokeTypeFilter.value;` at line 461 (render-body read,
#   NOT read by the Studio body — pinned by PhysicsPaintStudio.test.ts:3325). List derivation at
#   664-696: typeRows (668) = strokes filtered by the type filter; toolOptions (672) =
#   listStrokeToolOptions(typeRows) — THE bug source. Fine-filter selects at 1218-1264; the tool
#   select's onChange is at 1247-1258. The guardrail comment at 1222-1241 says the dialog DERIVES,
#   never overrides, the type filter and already NAMES the setter (backticked, no paren — the pin
#   greps for a parenthesized call only).
# - Selection module (NOT modified by this plan): AQUARELLE_STROKE_FILTER_DEFAULT = 'paint' at 142;
#   setAquarelleStrokeTypeFilter at 297-326 (compare-then-write value; ALWAYS prunes the selection to
#   the new scope; a REAL change also resets the fine filters via resetAquarelleStrokeFineFilters;
#   1000 identical calls notify zero times); setAquarelleSelectMode entry default at 355-404; the
#   edition port at 738-751 reads aquarelleStrokeTypeFilter.value LIVE for listStrokes, hitTestStroke
#   and lassoSelect. aquarelleStrokeSelection.test.ts already pins 'the edition port lists and hits
#   through the LIVE filter' — outline/hit-test consistency follows from writing the same signal.
# - Model: StrokeListTypeFilter = 'all' | 'paint' | 'lift' at 309; tool labels ('lift' -> 'Eraser')
#   at 316-322; listStrokeToolOptions at 494; resolveStrokeToolFilter at 569; the
#   StrokeSettingsDialogBundle interface at 687 (required members through transformStrokes, then the
#   optional members starting with reorderStroke at ~708).
# - Studio: import block from './view/aquarelleStrokeSelection' spans ~290-324 (cycleAquarelleStrokeTypeFilter
#   at 312, setAquarelleSelectMode / setAquarelleStrokeSelection at ~321-322; the type setter is NOT
#   imported today). The watercolor bundle factory starts at `const bundle: StrokeSettingsDialogBundle = {`
#   ~12638 with the unfiltered `listStrokes: (frame, size) => listSelectableAquarelleStrokes(frame, size),`
#   at ~12644 (listSelectableAquarelleStrokes defaults to 'all' — the WHOLE frame).
# - Pins that MUST be updated with the behavior (and only these): PhysicsPaintStudio.test.ts:3328-3344
#   asserts the bundle slice does not contain 'aquarelleStrokeTypeFilter' (the new seam does) while
#   asserting the unfiltered listStrokes line (keep); PhysicsPaintStrokeSettingsDialog.test.ts:774-796
#   (no direct setter call — keep — plus the options-derivation story) and :1085-1095 (fine region
#   must keep 'WKWebView' and the no-parenthesized-setter pin). Shipped render tests at
#   strokeSettingsModel.test.ts:2837-2874, 2876-2917, 2930-2963, 2965+ use seam-less bundles and pin
#   the LEGACY fallback — they must stay green UNMODIFIED (D-mto-01).
# - Comments count in source pins: the dialog needs the seam member's name (setStrokeTypeFilter) but
#   must never gain the parenthesized selection-setter literal (the guardrail gate greps for it).
# - Commands: pnpm --dir app exec vitest run <paths>; pnpm --dir app run typecheck. Never run the dev
#   server (user does); never watch mode.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Model law + seam contract — category-to-scope mapping and the optional bundle member</name>
  <files>
    app/src/components/physic-paint/view/strokeSettingsModel.ts
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  </files>
  <behavior>
    - Test 1: strokeToolImpliedTypeFilter('lift') === 'lift' (Eraser keeps the lift-only scope).
    - Test 2: strokeToolImpliedTypeFilter('all') === 'all' (All tools lists every recorded tool, Eraser included).
    - Test 3: every paint-family category maps to 'paint' — 'brush', 'watercolor', 'water', 'pen', 'emboss', 'vector', 'brush-vector', 'watercolor-vector', 'water-vector', 'pen-vector'.
    - Test 4: the existing suite stays green unmodified — the seam member is OPTIONAL, so every shipped bundle fixture (createBundle base and all watercolor bundles) still typechecks without it.
  </behavior>
  <action>
    Write the failing assertions FIRST (RED — the helper does not exist), then implement to GREEN.

    (a) In strokeSettingsModel.ts, add `export function strokeToolImpliedTypeFilter(value: StrokeToolFilterValue): StrokeListTypeFilter` immediately after resolveStrokeToolFilter (~line 569, in the finer-filters block). Total mapping per D-mto-02: 'lift' -> 'lift'; 'all' -> 'all'; every other value -> 'paint'. Docblock: 261210-mto restores the deleted Paint | Eraser | All row (261112-lq4) through the one surviving Tool dropdown — All tools now truthfully includes Eraser; the plain Select entry default stays 'paint' (that default lives in aquarelleStrokeSelection.ts, untouched here).

    (b) Add the seam contract to the StrokeSettingsDialogBundle interface (~line 687) as the FIRST optional member (immediately before reorderStroke): `readonly setStrokeTypeFilter?: (filter: StrokeListTypeFilter) => void;` with a docblock — 261210-mto: the Tool select maps its category to a type scope and asks the Studio through this callback; the Studio wires the ONE selection setter (selection pruned, fine filters reset on a real change). Absent means the bundle cannot route the scope: the dropdown keeps the legacy display-only narrowing (options derived from the already type-filtered rows). Keep every existing member untouched.

    (c) In strokeSettingsModel.test.ts, add a focused describe '261210-mto — the tool select type-scope law' with the four cases above (call the helper directly; no rendering needed). Do not edit existing tests.

    Constraints: do not touch aquarelleStrokeSelection.ts (the setter and the 'paint' default are shipped law); no new imports beyond the types already in the model.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    strokeToolImpliedTypeFilter is exported and its total mapping is pinned by the new tests; StrokeSettingsDialogBundle carries the optional setStrokeTypeFilter member with its docblock; the existing model suite and app typecheck are green with every fixture unchanged.
  </done>
</task>

<task type="tracer">
  <name>Task 2: End-to-end — choosing Eraser in the sheet's Tool filter scopes the select surface to lift strokes</name>
  <files>
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  </files>
  <action>
    <!-- planner-discipline-allow: bundle.setStrokeTypeFilter?.( -->
    Wire ONE path end-to-end: plain Select sheet (scope 'paint') -> Tool dropdown offers Eraser -> choosing it flips the shared type filter through the seam -> rows, outline and hit-test all list the eraser strokes -> choosing a paint category flips back.

    (a) Options from the full frame listing when the seam exists (line ~672): replace `const toolOptions = listStrokeToolOptions(typeRows);` with `const toolOptions = listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined ? typeRows : strokes);` (D-mto-01). Rewrite the comment block above (lines ~665-671): typeRows still narrows the ROWS (the scope law), but tool options enumerate every category present on the frame when the bundle can route the scope — the Tool select is the ONE surviving entry point of the deleted Paint | Eraser | All row (All tools = all, a paint category = paint, Eraser = lift); a seam-less bundle keeps the legacy typeRows-derived options byte-identical.

    (b) Rewrite the tool select's onChange (lines ~1247-1258) as the ONE gesture per D-mto-05:
    - `const nextTypeFilter = strokeToolImpliedTypeFilter(nextTool);`
    - Call the seam FIRST: `bundle.setStrokeTypeFilter?.(nextTypeFilter);` with a comment naming the law — the Studio wires the selection setter, which prunes the selection to the new scope and resets the fine filters on a REAL change (compare-then-write).
    - Derive the APPLIED scope: `const appliedTypeFilter = bundle.setStrokeTypeFilter === undefined ? strokeTypeFilter : nextTypeFilter;`
    - Judge the tip against the NEW scope's rows: filter `strokes` by matchesStrokeTypeFilter with appliedTypeFilter, then filterStrokeListRows with `{ tool: nextTool, tip: 'all', color: 'all' }`, then listStrokeTipOptions(...).map(brushId) — replacing the current typeRows-based nextTipIds.
    - Read the stored tip FRESH after the seam call (`aquarelleStrokeTipFilter.value`) so an idempotent scope write keeps it and a real change sees the reset 'all'; then setAquarelleStrokeTipFilter(resolveStrokeTipFilter(...)) and setAquarelleStrokeToolFilter(nextTool) — both AFTER the seam call.
    - Keep the handler an event-path write only: no render-body or effect writes (efx-preact-reactivity).

    (c) Rewrite the fine-filters guardrail comment (lines ~1222-1241) without touching the controls: keep the WKWebView platform-note sentence and the Colors-select display-only sentences VERBATIM (two shipped source pins); replace the "dialog DERIVES, never overrides" paragraph with the new law — the select routes the chosen category's scope through bundle.setStrokeTypeFilter (Eraser -> lift, All tools -> all, paint categories -> paint); the dialog itself never imports or calls the selection setter (name the setter WITHOUT a parenthesized call — the guardrail pin greps for it); an absent seam keeps the display-only fallback.

    (d) Behavior tests in strokeSettingsModel.test.ts (new describe, e.g. '261210-mto — the tool select routes the type scope through the bundle seam'): build a watercolorListBundle override with `setStrokeTypeFilter: setAquarelleStrokeTypeFilter` (the setter is already imported at the top of the suite) and, following the suite's beforeEach/afterEach reset discipline, assert:
    - Bug pin: with scope 'paint' and the mixed frame, the tool select offers ['all', 'brush', 'lift'] labeled [All tools, Medium, Eraser] — Eraser is now offered under the default scope [HEAD=not-offered EXPECT=offered].
    - Choosing Eraser: aquarelleStrokeTypeFilter.value becomes 'lift'; aquarelleStrokeToolFilter.value 'lift'; the rows are exactly the Eraser row; the previously selected paint id is pruned from scriptSelectedStrokeIds; the tip filter reset to 'all'; the rendered select value is 'lift'.
    - Choosing Medium from lift: scope 'paint'; rows are the two paint rows (topmost-first order).
    - Choosing All tools: scope 'all'; rows list all three, topmost-first.
    - Tab-cycle consistency: after the gesture, cycleAquarelleStrokeTypeFilter() moves the scope on and the setter's fine-filter reset keeps the dropdown truthful (stored tool 'all', rows follow the new scope).
    - The signal flip is the SAME signal aquarelleScriptStrokeEditionPort reads live (aquarelleStrokeSelection.ts:742-750), so the outline/hit-test/lasso scope agrees — the shipped 'edition port … LIVE filter' test already pins the port side; do not modify the port.
    - Seam-absent fallback: the shipped tests at 2837-2874, 2876-2917, 2930-2963 and 2965+ use seam-less bundles and MUST stay green UNMODIFIED — they are the legacy-fallback proof.

    Constraints: do not add the selection setter to the dialog's imports (the dialog.test import-region pin greps for the bare name); never write the parenthesized setter literal into the dialog source (comments included); keep exactly one `data-testid="stroke-settings-tool-filter"`.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    With the seam injected, the end-to-end path works: under the default 'paint' scope the Tool dropdown offers Eraser; choosing it flips aquarelleStrokeTypeFilter to 'lift' (rows, selection pruning and the live filter the edition port reads all agree); choosing a paint category or All tools flips to 'paint'/'all'; the tip re-resolution runs against the new scope; seam-less bundles keep the legacy behavior (shipped tests untouched); the dialog still never calls the selection setter; focused suite and typecheck green.
  </done>
</task>

<task type="auto">
  <name>Task 3: Studio wiring + source pins + final sweep</name>
  <files>
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
  </files>
  <action>
    <!-- planner-discipline-allow: bundle.setStrokeTypeFilter?.( -->
    <!-- planner-discipline-allow: setStrokeTypeFilter: setAquarelleStrokeTypeFilter, -->
    (a) PhysicsPaintStudio.tsx — add `setAquarelleStrokeTypeFilter,` to the existing import block from './view/aquarelleStrokeSelection' (~lines 290-324, alphabetically after setAquarelleStrokeSelection). In the watercolor bundle factory (~line 12638), add `setStrokeTypeFilter: setAquarelleStrokeTypeFilter,` immediately after the unchanged `listStrokes:` line (~12644), with a comment: 261210-mto — the sheet's Tool select routes its type scope through the ONE selection setter (selection pruned, fine filters reset); the bundle's own listing stays unfiltered ('all') because the dialog owns the scope; the setter is a module function, so the identity memo gains no dependency. Do NOT touch settleDraft/armDraft or any Draft member.

    (b) PhysicsPaintStudio.test.ts:3328-3344 — update the bundle-slice pin: replace `expect(bundle).not.toContain('aquarelleStrokeTypeFilter')` with `expect(bundle).toContain('setStrokeTypeFilter: setAquarelleStrokeTypeFilter,')`; keep the unfiltered `listStrokes: (frame, size) => listSelectableAquarelleStrokes(frame, size),` pin (it proves the global/base listing) and the keepOpenOnEmpty/closeMoveMode pins; update the test title/comment to state the new law (the bundle carries ONLY the seam mention; it never reads the signal's value — the whole-file pin at 3325 still proves the Studio body never reads it).

    (c) PhysicsPaintStrokeSettingsDialog.test.ts — update the two guardrail tests:
    - In 'deletes the segmented type row — the tool dropdown is the one entry point' (774-796): keep every no-direct-setter pin; update the inner comment (the select derives options from the full frame listing when the bundle carries the seam; seam-less bundles keep the type-filtered derivation); add `expect(dialogSource).toContain('setStrokeTypeFilter?.(')` and a pin on the seam-gated options derivation, e.g. `expect(dialogSource).toContain('listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined')`, plus `expect(dialogSource).not.toContain('listStrokeToolOptions(typeRows)')`.
    - In 'keeps the type filter read-only and the platform note in the guardrail' (1085-1095): rename to the new law (the dialog never writes the type filter directly — the Tool select routes it through the bundle seam); keep the fine-region 'WKWebView' pin, the `aquarelleStrokeTypeFilter.value` read pin and the absent-parenthesized-setter pin UNCHANGED.

    (d) Run the final focused chain and record the gates in the SUMMARY: the direct-setter gate `test "$(grep -rnF 'setAquarelleStrokeTypeFilter(' app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx | wc -l)" -eq 0` [HEAD=0 EXPECT=0]; the seam call gate `grep -cF 'bundle.setStrokeTypeFilter?.(' ...PhysicsPaintStrokeSettingsDialog.tsx` [HEAD=0 EXPECT=1]; the Studio wiring gate `grep -cF 'setStrokeTypeFilter: setAquarelleStrokeTypeFilter,' ...PhysicsPaintStudio.tsx` [HEAD=0 EXPECT=1].

    Constraints: no change to aquarelleStrokeSelection.ts (the setter, the 'paint' default and the edition port stay byte-identical); no Draft member or Draft switch block touched; no engine/shader/paint-law file.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --dir app run typecheck && test "$(grep -rnF 'setAquarelleStrokeTypeFilter(' app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx | wc -l)" -eq 0</automated>
  </verify>
  <done>
    The Studio watercolor bundle carries the seam wired to the ONE selection setter; the source pins state the new law (bundle slice contains the seam and the unfiltered listStrokes; the dialog uses the seam-gated options derivation and never the parenthesized setter call); the three focused suites and app typecheck are green; gates recorded [HEAD=0 EXPECT=0 / EXPECT=1].
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Tool-select event -> shared selection scope | a UI pick in the sheet crosses into the global edit scope (rows, outline, hit-test, lasso) and prunes the current selection |
| Studio bundle -> selection setter | the view-supplied callback crosses into the shipped selection module |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261210-MTO-01 | Tampering | dialog onChange -> type scope | low | mitigate | ONE seam (bundle.setStrokeTypeFilter) -> the ONE shipped compare-then-write setter; no render-body/effect writes; selection pruning and fine-filter reset inherit the shipped law, identical to the deleted segmented row / Tab cycle |
| T-261210-MTO-02 | Spoofing | dropdown vs top-bar Edit switch state | low | mitigate | the Lift Edit switch stays DERIVED from the same signal (selectMode && filter === 'lift') — no second boolean can desync; pins keep the Studio body free of signal reads |
| T-261210-MTO-03 | Denial of service | signal write frequency | low | mitigate | idempotent writes notify zero times (shipped 1000-call test); the seam is a stable module function, so the identity memo never churns per render |
| T-261210-MTO-04 | Repudiation/Loss | selection pruned on a scope flip | low | accept | selection is session state, never document data; every scope path (Tab, Edit switch, previously the row) prunes the same way; no undo entry is created or consumed |
| T-261210-MTO-SC | Tampering | package installs | high | mitigate | no dependency is added by this plan — any install during execution requires the package-legitimacy gate + blocking human checkpoint |
</threat_model>

<verification>
1. Focused automated chain: `pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --dir app run typecheck` — green.
2. Guardrail gates (recorded in the SUMMARY):
   - `test "$(grep -rnF 'setAquarelleStrokeTypeFilter(' app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx | wc -l)" -eq 0` [HEAD=0 EXPECT=0]
   - `grep -cF 'bundle.setStrokeTypeFilter?.(' app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` [HEAD=0 EXPECT=1]
   - `grep -cF 'setStrokeTypeFilter: setAquarelleStrokeTypeFilter,' app/src/components/physic-paint/PhysicsPaintStudio.tsx` [HEAD=0 EXPECT=1]
3. Scope checks: aquarelleStrokeSelection.ts untouched (the 'paint' entry default, the setter and the edition port are shipped law); no Draft seam change (settleDraft/armDraft and the dialog's Draft switch block byte-identical); no segmented row re-added (the dialog test's removed-chrome pins stay green); no engine/shader/paint-law file touched; no dependency added; no UI/CSS contract tests (project rule).
4. Consistency evidence: the gesture flips aquarelleStrokeTypeFilter (the SAME signal the edition port reads live for listStrokes/hitTestStroke/lassoSelect — aquarelleStrokeSelection.ts:742-751, already pinned by 'the edition port lists and hits through the LIVE filter'); the dialog rows filter on the same signal — rows, outline and hit-test cannot disagree.
5. Live UAT (user-side, pending — never claim passed): in the Studio —
   - Enter Move/Edit with the normal Select surface (Edit switch / rail) on a frame that has eraser strokes: the Tool dropdown offers Eraser.
   - Choose Eraser: the list shows the eraser rows; clicking an eraser on canvas selects it and its row/outline agree; a previously selected paint stroke is deselected.
   - Choose Medium (or any paint category): the paint rows return and painting strokes select again; choose All tools: every tool lists, Eraser included.
   - Tab (while Select is on) still cycles Paint -> Eraser -> All and the dropdown follows; the Eraser tool's top-bar Edit switch reflects the 'lift' scope (derived) after choosing Eraser and off after choosing a paint category.
   - The Draft switch and its settle behavior are unchanged.
</verification>

<success_criteria>
- The Move/Edit sheet's Tool dropdown offers Eraser under the default Paint scope (when the frame has eraser strokes) and selecting it makes eraser strokes selectable with rows and canvas outline/hit-test consistent.
- Paint remains the default entry; All tools maps to the all-tools scope; paint categories map back to paint — the deleted Paint | Eraser | All row is restored through the one dropdown.
- The type-scope write crosses the Studio bundle seam wired to the shipped selection setter; the dialog never imports or calls it directly; an absent seam keeps the legacy display-only behavior.
- Draft seam untouched; no engine/paint-law change; no new dependency.
- Focused suites + app typecheck green; gates recorded; Studio UAT left pending in the SUMMARY for the artist.
</success_criteria>

<output>
Create `.planning/quick/261210-mto-v2-2-0-move-edit-tool-dropdown-must-incl/261210-mto-SUMMARY.md` when done (English; list files changed, commands run with results, gate baselines, and the pending user-side Studio UAT checklist; never mark UAT done).
</output>
