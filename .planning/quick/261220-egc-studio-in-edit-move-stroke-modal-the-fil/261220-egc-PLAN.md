---
phase: 261220-egc
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
  - .claude/skills/efx-paint-photo-placement/SKILL.md
autonomous: true
requirements:
  - egc-01
  - egc-02
  - egc-03
estimate:
  tokens: 26000
  raw_tokens: 52000
  tasks: 2
  confidence: med
must_haves:
  truths:
    - "The List tab's Tool filter offers 'All strokes' (option value 'all'): it lists every stroke of the frame (paint + erasers) and its Select all selects exactly those listed rows — the photo-object row is never part of the selection. (egc-02, egc-03)"
    - "The Tool filter offers 'Photo' (option value 'photo') only when the frame has photo placements; picking Photo keeps the photo row(s) visible, hides the stroke rows and both stroke empty-state messages, and natively disables Select all. (egc-01)"
    - "The dropdown display never lies about the scope: default select-mode entry (scope 'paint') displays 'Paint', the Eraser scope entry displays 'Eraser', scope 'all' displays 'All strokes'; the 'paint' option routes scope 'paint', every paint-family category routes 'paint', 'lift' routes 'lift', 'all' routes 'all', and 'photo' routes NO scope write. (egc-02)"
    - "The Select all control is a visible mixed-case labelled button ('Select all' text beside the ListChecks icon, --labelled chrome) that selects exactly the listed stroke rows so Backspace deletes the selection from a button focus target. (egc-03)"
    - "Photo rows still render above the stroke rows under every filter (261217-s2u UAT behaviour unchanged); the default type filter ('paint'), the selection prune law and the overlay/hit-test scope are untouched; no render-body signal write is introduced."
  artifacts:
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
    - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
    - .claude/skills/efx-paint-photo-placement/SKILL.md
  key_links:
    - from: app/src/components/physic-paint/view/strokeSettingsModel.ts
      to: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      via: "listStrokeToolOptions(strokes, { hasPhotos }) -> toolOptions (photo, paint, then canonical categories) -> option map rendered through strokeToolFilterLabel; explicit first option uses ALL_STROKES_FILTER_LABEL"
    - from: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "tool select onChange -> strokeToolImpliedTypeFilter (photo -> null skips the write) -> bundle.setStrokeTypeFilter (Studio wires setAquarelleStrokeTypeFilter) -> setAquarelleStrokeToolFilter"
    - from: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "Select all onClick -> setAquarelleStrokeSelection(displayedIds) -> Backspace -> deleteSelectedScriptStroke -> Studio handleAquarelleDeleteStrokes"
    - from: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      to: app/src/components/physic-paint/view/strokeSettingsModel.ts
      via: "effectiveTool derivation: resolveStrokeToolFilter(stored, toolOptions), else the active aquarelleStrokeTypeFilter scope when offered, else 'all'"
---

<objective>
Answer the artist's 261220-egc request on the Studio Move/Edit Stroke settings dialog (List tab):
1. The Tool filter gains a Photo option (egc-01): offered only when the frame has photo placements; picking it lists the photo row(s) and hides the stroke rows.
2. The Tool filter gains an All strokes option (egc-02): the old 'all' entry is renamed and lists every stroke on the frame (paint + erasers), so Select all selects every stroke and never the photo object. The dropdown display becomes scope-truthful (a Paint option for the default paint scope; Eraser for the lift scope).
3. A visible labelled Select all button (egc-03) selects the listed stroke rows so Backspace deletes them.

Purpose: the artist can filter the list to the photo placement, filter to all strokes, click one visible Select all button, and press Backspace to delete the listed strokes without touching the photo object.
Output: model filter vocabulary + dialog wiring + labelled Select all button + updated/new tests (vitest run) + typecheck green + photo-placement skill line synced.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
Project: /Users/lmarques/Dev/efx-motion-editor (Preact + @preact/signals, NOT React; app in app/; pnpm workspace; Tauri desktop app).
Roadmap: quick task 261220-egc (no milestone phase; do NOT update ROADMAP.md). No CONTEXT.md/RESEARCH.md exists for this quick task; the description is the sole authority.
State: .planning/STATE.md
CLAUDE.md rules: never start the dev server; run vitest only via vitest run (never watch); follow efx-preact-reactivity (module signals, compare-then-write setters, no useState, signal writes only in event handlers, no render-body signal writes); UI copy is never uppercase (mixed case: 'All strokes', 'Paint', 'Photo', 'Select all'); no new dependencies.

Source audit (every ask is covered by exactly one requirement id):
- egc-01 "the filter doesn't have Photo in list" -> a Photo option in the Tool filter (only when the frame has photo placements); picking it hides the strokes and their empty-state text.
- egc-02 "I want too a filter: All strokes" -> the 'all' option is relabelled 'All strokes' and lists every stroke (paint + erasers); plus the scope-truthful 'Paint' option and the derived effective value so the dropdown never claims 'All strokes' while listing paint rows only.
- egc-03 "Select all button ... and delete all with backspace" -> the icon-only select-all button becomes a labelled button with the visible text 'Select all'; clicking it selects the listed stroke rows (never the photo row); Backspace then deletes the selection (existing path).
- Not requested, intentionally unchanged: photo rows remain visible above the stroke rows under every filter (261217-s2u UAT behaviour); AQUARELLE_STROKE_FILTER_DEFAULT stays 'paint'; setAquarelleSelectMode / setAquarelleStrokeTypeFilter untouched; no ROADMAP edit; no new dependency.

Where things live at HEAD:
- app/src/components/physic-paint/view/strokeSettingsModel.ts — ALL_TOOL_FILTER_LABEL = 'All tools' (line 469), ALL_TIP/ALL_COLOR labels (470-471); STROKE_FILTER_ORDER (478-492); StrokeToolFilterValue = ScriptStrokeFilterValue | 'all' (494); listStrokeToolOptions (497-506, Pick has no 'kind'); StrokeListFilter (531-536); filterStrokeListRows (539-549); resolveStrokeToolFilter (572-577); strokeToolImpliedTypeFilter (587-591); strokeToolFilterLabel (411-417); strokeRowFilterValue (384-408). Pure module: no Preact, no signals.
- app/src/components/physic-paint/view/aquarelleStrokeSelection.ts — AquarelleStrokeToolFilter = ScriptStrokeFilterValue | 'all' (158), signal (160), setAquarelleStrokeToolFilter (172-175), resetAquarelleStrokeFineFilters (188-192), setAquarelleStrokeTypeFilter (298-327: compare-then-write, prunes the selection and resets the fine filters on a REAL change), AQUARELLE_STROKE_FILTER_DEFAULT = 'paint' (143), setAquarelleSelectMode (356-400: entry resets fine filters to 'all' and sets scope 'paint'). Type-only import from './strokeSettingsModel' exists at 109-112; ScriptStrokeFilterValue is imported at 62 and used ONLY in the type alias at 158.
- app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx — model imports (9-69), selection imports (89-102: reads aquarelleStrokeToolFilter / aquarelleStrokeTypeFilter signals, writes via setAquarelleStrokeToolFilter / setAquarelleStrokeTipFilter, type AquarelleStrokeToolFilter); strokes (673), typeRows (677), toolOptions (686), effectiveTool (687), toolRows (688), tipOptions (689), effectiveTip (690-693), tipRows (697), colorOptions (702), effectiveColor (703), listRows (704), displayedIds (713), listSummary (714), photoRows (716); tool select (1268-1310: onChange 1273-1304, options 1306-1309 with the explicit option value "all" using ALL_TOOL_FILTER_LABEL); select-all button (1335-1348: icon-only ListChecks, data-testid="stroke-settings-select-all-filtered", aria-label/title "Select all filtered strokes", disabled={displayedIds.length === 0}, onClick={() => setAquarelleStrokeSelection(displayedIds)}); photo rows (1353-1402, unconditional); empty states (1403-1410: strokes.length === 0 -> 'No strokes on this frame.', listRows.length === 0 -> 'No strokes match this filter.'); FINE_FILTERS_ROW_STYLE (348: flex row, gap 6, padding '0 12px 10px').
- app/src/components/physic-paint/physicsPaintStudio.css — .physics-paint-stroke-settings-header-button at 7236 (22px square chrome) and the existing --labelled modifier at 7270 (width auto; padding 0 8px; gap 5px; line-height 1; text-transform none; font-size 10px; font-weight 500; letter-spacing 0). Precedent markup: app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx 346-358 (class pair + icon + span word 'Reset'). No CSS edit is needed for this quick task.
- Studio wiring (unchanged): app/src/components/physic-paint/PhysicsPaintStudio.tsx ~13437-13553 — listStrokes: listSelectableAquarelleStrokes, setStrokeTypeFilter: setAquarelleStrokeTypeFilter, listPhotoObjects: listPhotoObjectRows, designatePhotoObject, deletePhotoObject, deleteStrokes: handleAquarelleDeleteStrokes (the SAME handler as the dialog trash and Backspace).
- Keyboard: app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts — isPhysicsPaintShortcutTarget (117-123: a button target is VALID, input/textarea/select/contentEditable targets are excluded); Backspace/Delete branch (240-252: requires actions.deleteSelectedAquarelleStroke() and no [aria-modal="true"] in the document). The dialog root is role="dialog" WITHOUT aria-modal (PhysicsPaintStrokeSettingsDialog.tsx 988-1002), so after clicking Select all (focus on the button) Backspace reaches deleteSelectedScriptStroke. Tests: physicsPaintStudioKeyboard.test.ts 1195-1245 (describe '261022-pim aquarelle stroke delete shortcut'), TestHTMLElement stubbed as HTMLElement/Element at 125-127.
- Photo rows are designation rows, not selection rows: PhotoObjectRow has no mutationId (app/src/components/physic-paint/view/aquarellePhotoDesignation.ts 22-27); displayedIds comes only from listRows (dialog 713), so the photo object can never enter the selection.

Source pins that MUST keep passing:
- app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts 822-831: the selection import block and the dialog source never contain setAquarelleStrokeTypeFilter (it appears only as setStrokeTypeFilter?.(); the imported setter name followed by an open paren is forbidden); the dialog contains 'aquarelleStrokeTypeFilter.value'; contains the substring 'listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined' ON ONE LINE; does NOT contain 'listStrokeToolOptions(typeRows)'; the 'data-testid="stroke-settings-tool-filter"' count is exactly 1.
- Same file 1715-1728 (261217-s2u): count of 'stroke-settings-photo-row-' in the dialog source is 1; the dialog contains the EXACT line `const photoRows = bundle.listPhotoObjects?.(bundle.playFrame) ?? [];` (it may move, the text must stay identical); the lucide-preact import line stays byte-identical (`CopyPlus, Eye, EyeOff, Image, ListChecks, SlidersHorizontal, Spline, SplinePointer, Trash2, X`); source order summary < photo row < stroke row.
- Same file 1662-1837 (261217-s2u photo-row tests, seam-less paintedBundle, scope entered with setAquarelleSelectMode(true)): stay green because photo rows keep rendering under every filter and the stroke rows they list remain listed under the derived effectiveTool — do NOT gate the photo rows by the filter.
- strokeSettingsModel.test.ts pins that do NOT change: 803-807 (no useState in dialog), 1088-1091 (no setScriptStrokeSelection / ScriptStrokeEditionPort in dialog), 1791 (aquarelleStrokeTypeFilter.value), 3034-3045 (stored 'pen' under scope 'all' renders value 'all' and writes nothing), 3094-3128 (every offered tool/tip combination yields rows), 3392-3399 (sentence-case CSS).
- strokeSettingsModel.test.ts pins that DO change (enumerated in Task 1): import line 35; line 2150-2162; 2414-2418; 2514-2518; 2611-2614; 2841-2878; 2880-2901; 3453-3475.

Test harness facts (strokeSettingsModel.test.ts): module-level beforeEach 193-230 resets the type filter to 'all' and calls resetAquarelleStrokeFineFilters(); renderDialog / childrenOf / findByTestId helpers; watercolorListBundle 2695-2704 is SEAM-LESS (no setStrokeTypeFilter -> display-only path: toolOptions derive from typeRows and a pick cannot change the scope); routedBundle 3426-3428 wires setStrokeTypeFilter: setAquarelleStrokeTypeFilter (the Studio seam); FRAME_STROKES 2668-2693: ids 7 and 9 are kind 'paint' tool 'brush', id 8 is kind 'lift' tool 'lift'. In the seam-less path the effectiveTool scope fallback makes 'All strokes' unreachable under the default paint scope (truthful: the host scope blocks it) — use the ROUTED bundle for every test that must switch the scope.
</context>

<tasks>

<task type="tracer">
  <name>Task 1: List filter gains All strokes / Paint / Photo with a scope-truthful dropdown — model to dialog end-to-end</name>
  <files>
    app/src/components/physic-paint/view/strokeSettingsModel.ts
    app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts
  </files>
  <read_first>
    app/src/components/physic-paint/view/strokeSettingsModel.ts (lines 380-620)
    app/src/components/physic-paint/view/aquarelleStrokeSelection.ts (lines 55-70, 109-115, 136-200, 291-330, 344-405)
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx (lines 1-104, 340-355, 660-720, 1240-1415)
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts (lines 1-140, 193-240, 2140-2240, 2392-2440, 2450-2530, 2598-2625, 2660-2710, 2820-3050, 3080-3130, 3400-3560)
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts (lines 795-835, 1660-1840)
  </read_first>
  <action>
    Per egc-01 and egc-02. TDD: start RED by adding the new failing dialog-level tests in strokeSettingsModel.test.ts (a new describe 'quick 261220-egc — Photo / Paint / All strokes filters', placed after the 261031-euf empty-selection describe), run the suite to see them fail, then implement model -> selection type -> dialog -> update the pinned expectations, then re-run green.

    A. Model (strokeSettingsModel.ts).
    1. Rename ALL_TOOL_FILTER_LABEL to ALL_STROKES_FILTER_LABEL with value 'All strokes'. Add PHOTO_FILTER_LABEL = 'Photo' and PAINT_FILTER_LABEL = 'Paint' beside it (mixed case, CLAUDE.md UI copy rule). Update the nearby doc comments and every comment that still calls the entry 'All tools' or describes the old option contract (including the strokeToolImpliedTypeFilter comment at 579-586 and the option-derivation comment at 473-477).
    2. Types: export type StrokeToolFilterOption = ScriptStrokeFilterValue | 'paint' | 'photo'; export type StrokeToolFilterValue = StrokeToolFilterOption | 'all'.
    3. listStrokeToolOptions: widen the Pick to include 'kind' and add an optional second parameter `options: { readonly hasPhotos?: boolean } = {}`. Output order: push 'photo' FIRST when options.hasPhotos === true; then push 'paint' when at least one input stroke has kind === 'paint'; then the present categories in STROKE_FILTER_ORDER. Return type StrokeToolFilterOption[]. Inputs stay untouched; NEW array.
    4. filterStrokeListRows: tool 'paint' matches stroke.kind === 'paint'; tool 'photo' matches NO row (photo placements are not strokes); 'all' and every category value behave exactly as today. StrokeListFilter.tool stays StrokeToolFilterValue.
    5. resolveStrokeToolFilter keeps its compare-then-return body; options parameter becomes readonly StrokeToolFilterOption[] and stored stays StrokeToolFilterValue (a stored 'paint'/'photo' resolves to itself only while offered, else 'all').
    6. strokeToolFilterLabel(value: StrokeToolFilterValue): return ALL_STROKES_FILTER_LABEL for 'all', PHOTO_FILTER_LABEL for 'photo', PAINT_FILTER_LABEL for 'paint', then the existing emboss / vector / tool branches.
    7. strokeToolImpliedTypeFilter(value: StrokeToolFilterValue): StrokeListTypeFilter | null — 'photo' returns null (display-only narrowing, NO scope write); 'lift' returns 'lift'; 'all' returns 'all'; 'paint' and every paint-family category fall to the existing default branch returning 'paint'. Update its doc comment to record the new 'paint' and null-'photo' cases.

    B. Selection type (aquarelleStrokeSelection.ts).
    8. Replace the alias body: export type AquarelleStrokeToolFilter = StrokeToolFilterValue, importing the type from './strokeSettingsModel' (add it to the existing type-only import list at 109-112) and remove the now-unused ScriptStrokeFilterValue import at line 62. Do NOT touch the signals, AQUARELLE_STROKE_FILTER_DEFAULT ('paint' stays), setAquarelleSelectMode, setAquarelleStrokeTypeFilter or resetAquarelleStrokeFineFilters.

    C. Dialog (PhysicsPaintStrokeSettingsDialog.tsx).
    9. Imports: swap ALL_TOOL_FILTER_LABEL for ALL_STROKES_FILTER_LABEL; add type StrokeToolFilterValue to the model import list. Do not import PHOTO_FILTER_LABEL / PAINT_FILTER_LABEL (they are rendered through strokeToolFilterLabel).
    10. Move the EXACT line `const photoRows = bundle.listPhotoObjects?.(bundle.playFrame) ?? [];` (with its s2u comment) from line 716 to just above the toolOptions derivation (before line 686). The text must stay byte-identical (source-pinned).
    11. toolOptions line keeps the pinned prefix on ONE line: `const toolOptions = listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined ? typeRows : strokes, { hasPhotos: photoRows.length > 0 });`
    12. Replace the effectiveTool line with a read-only, scope-truthful derivation (no signal write in the render body): `const resolvedTool = resolveStrokeToolFilter(strokeToolFilter, toolOptions);` then `const effectiveTool: StrokeToolFilterValue = resolvedTool !== 'all' ? resolvedTool : (strokeTypeFilter !== 'all' && toolOptions.includes(strokeTypeFilter) ? strokeTypeFilter : 'all');` — default select-mode entry (scope 'paint') displays 'Paint', the Eraser scope entry displays 'Eraser', scope 'all' displays 'All strokes'.
    13. Option JSX (1306-1309): the explicit first option uses ALL_STROKES_FILTER_LABEL; the toolOptions.map keeps rendering strokeToolFilterLabel(tool) so Photo and Paint arrive through toolOptions in model order (Photo, Paint, then canonical categories).
    14. onChange (1273-1304): after `const nextTool = event.currentTarget.value as AquarelleStrokeToolFilter;` compute `const nextTypeFilter = strokeToolImpliedTypeFilter(nextTool);` then call the seam ONLY for a non-null filter: `if (nextTypeFilter !== null) bundle.setStrokeTypeFilter?.(nextTypeFilter);` (picking 'photo' routes NO seam call). appliedTypeFilter becomes `nextTypeFilter === null ? strokeTypeFilter : bundle.setStrokeTypeFilter === undefined ? strokeTypeFilter : nextTypeFilter`. Keep the tip re-resolution and `setAquarelleStrokeToolFilter(nextTool)` unchanged; update the inline comment block above the select to the new option vocabulary (Photo is display-only and routes no scope write; Paint routes the paint scope; All strokes routes the unfiltered scope; Eraser routes the lift-only scope).
    15. Empty states (1403-1410): when effectiveTool === 'photo' render null for the stroke-rows branch AND both stroke empty-state messages (the list is the photo rows only, which already show nothing of the strokes); otherwise keep the existing strokes.length === 0 / listRows.length === 0 / listRows.map chain. Photo rows (1353-1402) stay unconditional — do NOT gate them by the filter. Never import or call setAquarelleStrokeTypeFilter in this file (source-pinned absent).

    D. New failing-first tests (strokeSettingsModel.test.ts, new describe 'quick 261220-egc — Photo / Paint / All strokes filters').
    16. Model unit tests: listStrokeToolOptions([]) is []; listStrokeToolOptions on a paint+lift fixture starts with 'paint' (['paint','brush','lift'] on MIXED_ROWS-like rows); with { hasPhotos: true } it starts ['photo','paint',...]; a lift-only fixture with { hasPhotos: true } is ['photo']; filterStrokeListRows with tool 'paint' returns the paint-kind rows only, with tool 'photo' returns []; strokeToolFilterLabel('paint') is 'Paint', ('photo') is 'Photo', ('all') is 'All strokes'; strokeToolImpliedTypeFilter('paint') is 'paint' and ('photo') is null; the three label constants hold 'All strokes' / 'Paint' / 'Photo'.
    17. Dialog end-to-end tests (use renderDialog + childrenOf + findByTestId as the file already does):
        - Default entry (setAquarelleSelectMode(true), seam-less watercolorListBundle, FRAME_STROKES): the tool select value is 'paint' and its option values are ['all','paint','brush','lift'] with labels [ALL_STROKES_FILTER_LABEL, 'Paint', 'Medium', 'Eraser']; the rows are the two paint strokes.
        - Photo option present only with placements: a bundle with listPhotoObjects returning one PhotoObjectRow (photoId 1, label 'Photo 1', opacityPercent 50) renders option values ['all','photo','paint',...]; the same bundle without listPhotoObjects renders no 'photo' option.
        - Picking Photo: fire the tool select onChange with currentTarget.value 'photo' -> aquarelleStrokeToolFilter.value is 'photo'; the rendered dialog shows the photo row testid 'stroke-settings-photo-row-1', renders NO stroke row, NO 'stroke-settings-list-empty-frame', NO 'stroke-settings-list-empty-filter', natively disables the select-all button, and leaves aquarelleStrokeTypeFilter.value unchanged (no scope write).
        - Picking All strokes (ROUTED bundle with setStrokeTypeFilter: setAquarelleStrokeTypeFilter, FRAME_STROKES): from the default paint entry fire onChange 'all' -> aquarelleStrokeTypeFilter.value is 'all', aquarelleStrokeToolFilter.value is 'all', the tool select value is 'all', and the rendered rows are every stroke topmost-first including the eraser id 8.
        - Picking Paint from the lift scope (routed bundle): setAquarelleSelectMode(true, 'lift') or setAquarelleStrokeTypeFilter('lift'), fire onChange 'paint' -> scope 'paint' and the paint rows only.
        - Seam-less scope honesty: under the seam-less bundle with scope 'lift' the select value is 'lift' (label 'Eraser') when a lift row exists.

    E. Update the pinned expectations in strokeSettingsModel.test.ts (same change, same task).
    18. Import line 35: ALL_TOOL_FILTER_LABEL -> ALL_STROKES_FILTER_LABEL, add PHOTO_FILTER_LABEL and PAINT_FILTER_LABEL.
    19. Test 2150-2162: listStrokeToolOptions([]) stays []; MIXED_ROWS becomes ['paint','brush','lift']; the six-row fixture becomes ['paint','brush','watercolor','water','pen','lift'].
    20. Test 2414-2418: becomes ['paint','brush','lift','vector','brush-vector','water-vector'] (and [] stays []).
    21. Test 2514-2518: [PAINTED, RELIEF, LIFT] becomes ['paint','brush','lift','emboss']; [DRAWN, RELIEF, PAINTED] becomes ['paint','brush','emboss','vector']; [RELIEF] becomes ['paint','emboss'].
    22. Test 2611-2614: [WASH, ACRYLIC] becomes ['paint','brush','watercolor'].
    23. Test 2841-2878: under scope 'lift' (seam-less typeRows = the lift stroke only) values ['all','lift'] labels [ALL_STROKES_FILTER_LABEL,'Eraser']; under scope 'paint' values ['all','paint','brush'] labels [ALL_STROKES_FILTER_LABEL,'Paint','Medium'] (and the select value is 'paint').
    24. Test 2880-2901: values ['all','paint','brush','lift'] labels [ALL_STROKES_FILTER_LABEL,'Paint','Medium','Eraser'] (value stays 'all' under scope 'all').
    25. Test 3453-3475 (mto routed, default paint scope): values ['all','paint','brush','lift'] labels [ALL_STROKES_FILTER_LABEL,'Paint','Medium','Eraser'] and the select value is 'paint'; the rows stay [9,7].
    26. Keep every other test green without edits (3034-3045 stored 'pen' -> value 'all' still holds; 3094-3128 now also iterates 'paint'; 3477-3560 mto flows unchanged; the s2u dialog tests in PhysicsPaintStrokeSettingsDialog.test.ts unchanged).
  </action>
  <acceptance_criteria>
    - The Tool filter renders 'All strokes' (value 'all') first, then Photo (value 'photo', ONLY when listPhotoObjects returns rows), Paint (value 'paint', only when a paint-kind stroke exists), then the present categories in canonical order; a stored value the current rows do not offer resolves read-only to the truthful scope value (default paint -> 'paint', lift -> 'lift', scope all -> 'all', else 'all').
    - filterStrokeListRows treats 'paint' as kind === 'paint' and 'photo' as matching no stroke; strokeToolImpliedTypeFilter returns null for 'photo', 'lift' for 'lift', 'all' for 'all', 'paint' for 'paint' and every paint category; the dialog only calls the seam for non-null filters and never calls setAquarelleStrokeTypeFilter directly.
    - Picking Photo shows the photo row(s), hides the stroke rows and both stroke empty-state messages, natively disables Select all and leaves the type scope signal unchanged; picking All strokes through the routed bundle flips the scope to 'all' and lists every stroke including the eraser.
    - Photo rows remain unconditional (s2u dialog tests and source pins pass untouched); the dialog keeps the exact pinned photoRows line, the pinned listStrokeToolOptions prefix on one line, a single 'stroke-settings-tool-filter' testid, and no render-body signal write.
    - strokeSettingsModel.test.ts (including the new describe and the updated pins) and PhysicsPaintStrokeSettingsDialog.test.ts pass; app typecheck passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed test fails or typecheck fails; the dropdown can display 'All strokes' while listing paint-only rows; picking Photo writes the type scope or hides the photo rows; photo rows become conditional on the filter; the dialog imports or calls setAquarelleStrokeTypeFilter; a render-body signal write or useState was introduced; a pinned source string changed (photoRows line, listStrokeToolOptions prefix, lucide import line, photo-row testid count).</fails_when>
  <done>The List tab's Tool filter offers All strokes, Photo (only with placements) and Paint truthfully for the active scope; Photo lists only the photo row(s); All strokes lists every stroke (paint + erasers); the tests and typecheck pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Visible labelled Select all button — selects the listed strokes, never the photo, Backspace deletes</name>
  <files>
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts
    app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
    .claude/skills/efx-paint-photo-placement/SKILL.md
  </files>
  <read_first>
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx (lines 1330-1352)
    app/src/components/physic-paint/view/PhysicsPaintRailMotionModal.tsx (lines 344-360)
    app/src/components/physic-paint/physicsPaintStudio.css (lines 7236-7283)
    app/src/components/physic-paint/view/strokeSettingsModel.test.ts (lines 2969-3005)
    app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts (lines 16-50, 120-130, 1192-1246)
    app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts (lines 117-123, 235-252)
    .claude/skills/efx-paint-photo-placement/SKILL.md (the UI and lifecycle section)
  </read_first>
  <behavior>
    - Test 1: the select-all button renders the visible mixed-case word "Select all" after the ListChecks icon, wears the --labelled modifier class beside the base header-button class, and keeps data-testid="stroke-settings-select-all-filtered", aria-label and title "Select all filtered strokes".
    - Test 2: with a routed bundle and photo rows present, choosing All strokes then clicking Select all selects exactly every listed stroke id (paint + eraser, e.g. Set([9,7,8])) and no other id; choosing Photo then renders the button natively disabled (disabled === true) with no stroke rows listed.
    - Test 3: in physicsPaintStudioKeyboard.test.ts, Backspace and Delete with the event target a button element (no aria-modal in the document) call deleteSelectedAquarelleStroke once and preventDefault once, while a select target stays excluded.
  </behavior>
  <action>
    Per egc-03. TDD: add Test 1-3 first and watch them fail, then implement.

    1. Dialog button (PhysicsPaintStrokeSettingsDialog.tsx 1335-1348): change the class to 'physics-paint-stroke-settings-header-button physics-paint-stroke-settings-header-button--labelled' (the exact class pair of PhysicsPaintRailMotionModal.tsx 346-358; the modifier already exists at physicsPaintStudio.css 7270 — do not add or edit any CSS), keep the ListChecks icon with aria-hidden, and append a span element whose text child is 'Select all' after the icon. Keep type="button", data-testid, aria-label, title, disabled={displayedIds.length === 0}, the onPointerDown stopPropagation guard and onClick={() => setAquarelleStrokeSelection(displayedIds)} byte-identical. Do not touch FINE_FILTERS_ROW_STYLE.
    2. strokeSettingsModel.test.ts: add the new behaviour tests inside the egc describe from Task 1 (or extend the existing select-all test at 2969-3004):
       - visible text and chrome: childrenOf(selectAll) contains a span whose props.children is 'Select all'; String(selectAll.props.class) contains 'physics-paint-stroke-settings-header-button--labelled'; the aria-label and title assertions stay 'Select all filtered strokes'.
       - All strokes + photos: routed bundle (setStrokeTypeFilter: setAquarelleStrokeTypeFilter) with FRAME_STROKES and listPhotoObjects returning one PhotoObjectRow; setAquarelleSelectMode(true); fire the tool select onChange with currentTarget.value 'all'; click the select-all onClick -> scriptSelectedStrokeIds.value equals new Set([9, 7, 8]) (all strokes including the eraser; the photo row has no mutationId and never enters the selection); then fire onChange 'photo' -> the re-rendered select-all button has disabled === true and no stroke rows render while the photo row still does.
    3. physicsPaintStudioKeyboard.test.ts: inside the '261022-pim aquarelle stroke delete shortcut' describe (1195-1245) add it.each(['Backspace', 'Delete'])('routes %s to the stroke delete with focus on a button target', key) using new TestHTMLElement('button') as the event target and handlers {...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true)} -> deleteSelectedAquarelleStroke called once, preventDefault called once, deleteRotoKey not called (a button is a valid shortcut target per isPhysicsPaintShortcutTarget; the Stroke settings dialog has no aria-modal).
    4. Skill doc sync (.claude/skills/efx-paint-photo-placement/SKILL.md, the 'Strokes list' bullet in the 'UI and lifecycle' section): state that the List tab's Tool filter offers All strokes, Paint and Photo (Photo offered only when the frame has photo placements; Photo lists the photo row only), the photo-object row stays visible above the stroke rows under every filter and is never part of Select all, and the labelled Select all button selects the listed stroke rows so Backspace/Delete removes them. Keyword-rich standards style, two or three lines, no incident narrative.
  </action>
  <acceptance_criteria>
    - The select-all button renders the visible text 'Select all' with the --labelled modifier class (mixed case, existing CSS, no CSS edit) and keeps its testid, aria-label, title, native disabled gate, pointer guard and onClick selection write.
    - With the routed bundle, All strokes + Select all selects every listed stroke id (paint + ers) and no photo id; Photo disables the button natively and hides the stroke rows while the photo row stays.
    - physicsPaintStudioKeyboard.test.ts proves button-target Backspace/Delete routes to deleteSelectedAquarelleStroke; the new tests fail before the implementation and pass after.
    - The skill line documents the filter options and the photo row's exclusion from Select all.
    - strokeSettingsModel.test.ts and physicsPaintStudioKeyboard.test.ts pass; app typecheck passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed test fails or typecheck fails; the Select all button loses its icon, testid, aria-label/title or disabled gate; the selection includes a non-stroke id or misses the eraser under All strokes; the button stays icon-only; a new CSS rule or useState is added; the Backspace-from-button path is broken.</fails_when>
  <done>The Select all control is a visible labelled button that selects exactly the listed strokes (never the photo object) under every filter, the keyboard path from a button focus target deletes the selection on Backspace/Delete, and the tests, typecheck and skill line are in place.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| User pointer/keyboard -> Tool filter select + Select all button -> selection signals | dropdown picks route the shared type scope and rewrite the selection; Backspace/Delete deletes the selected strokes |
| Dialog -> Studio bundle seam (setStrokeTypeFilter) | the optional seam crosses from the dialog into setAquarelleStrokeTypeFilter (selection prune + fine-filter reset) |
| Bundle photo seam (listPhotoObjects) -> dialog list | read-only photo rows rendered above the strokes |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261220-egc-01 | Tampering | Tool filter value -> strokeToolImpliedTypeFilter -> bundle.setStrokeTypeFilter -> aquarelleStrokeSelection | low | mitigate | the implied-scope map stays a closed pure switch in the model: photo -> null (no seam call), lift -> 'lift', all -> 'all', every paint value -> 'paint' default branch; the dialog crosses only the optional bundle seam and never imports or calls setAquarelleStrokeTypeFilter (source-pinned); the seam setter itself stays compare-then-write with selection prune and fine-filter reset on a real change |
| T-261220-egc-02 | Tampering | Select all button -> setAquarelleStrokeSelection -> Backspace delete path | medium | mitigate | the selection ids are derived only from the rendered stroke rows (listRows); photo rows carry no mutationId so the photo object can never enter the selection; the button is natively disabled when nothing is listed; deletion rides the existing deleteSelectedScriptStroke path (select mode + non-empty selection, no aria-modal, same handler as the dialog trash); no new deletion route is added |
| T-261220-egc-03 | Information disclosure | Photo row rendered under the new Photo filter | low | accept | the same photo row fields (label, opacity percent, designated state) already render under every filter since 261217-s2u; no new data leaves the dialog and no persistence, network or IPC surface is added |
| T-261220-egc-04 | Repudiation | Stored fine filter rendering | low | accept | the effective tool value is a read-only render derivation; the stored signal is only written in the select onChange event handler, and the delete path stays undoable through the shipped stroke delete handler |
| T-261220-egc-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependency: the change uses existing modules only (lucide-preact ListChecks already imported, the --labelled CSS modifier already present); the plan contains no package-install task, so no legitimacy checkpoint is needed |
</threat_model>

<verification>
Per-task gates (cwd = repo checkout root):
- Task 1: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts && pnpm --filter efx-motion-editor run typecheck`
- Task 2: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts && pnpm --filter efx-motion-editor run typecheck`

Behavioural checklist (maps to the artist's wording):
- "filter doesn't have Photo in list" -> the Tool filter offers 'Photo' when the frame has placements; picking it lists the photo row(s) only (egc-01).
- "a filter: All strokes ... select all except photo object" -> 'All strokes' (option value 'all') lists every stroke (paint + erasers) through the routed scope; Select all selects the listed stroke ids only; the photo row is never selected (egc-02, egc-03).
- "Select all button ... delete all with backspace" -> labelled Select all button; Backspace from the button focus target deletes the selection through deleteSelectedScriptStroke (egc-03).
- Truthful scope display: default entry shows 'Paint', Eraser entry shows 'Eraser', All strokes shows 'All strokes'; choosing Photo writes no scope (egc-02).
</verification>

<success_criteria>
- egc-01: the List tab's Tool filter offers Photo only when listPhotoObjects returns rows; picking it keeps the photo row(s), hides the stroke rows and both stroke empty-state messages, disables Select all and routes no scope write.
- egc-02: the 'all' option is labelled 'All strokes' and lists every stroke; a Paint option represents the default paint scope; the dropdown value is derived truthfully from the stored fine filter and the active type scope; strokeToolImpliedTypeFilter maps photo -> null, lift -> 'lift', all -> 'all', paint values -> 'paint'; the default entry scope ('paint') and the mto seam law are unchanged.
- egc-03: the Select all button is visibly labelled 'Select all' (ListChecks icon, --labelled chrome); clicking it selects exactly the displayed stroke ids — all strokes incl. erasers under All strokes, never the photo object; Photo renders it natively disabled; Backspace/Delete from a button target deletes the selection.
- Gates: both per-task commands pass; all pinned source strings listed in context still pass; photo rows stay unconditional; no CSS edit, no new dependency, no ROADMAP edit.
- SUMMARY records the gates and hands the live UAT rows to the user (open the Move/Edit stroke dialog on a frame with a photo placement and strokes: check the dropdown order All strokes / Photo / Paint / Medium / Eraser…; pick Photo -> photo row only, no stroke rows, no 'No strokes…' text, Select all greyed; pick All strokes -> all rows incl. erasers, Select all visible with its word, click it then press Backspace -> all strokes deleted, photo placement survives; reopen -> dropdown reads Paint by default; Eraser Edit switch -> reads Eraser).
</success_criteria>

<output>
Create `.planning/quick/261220-egc-studio-in-edit-move-stroke-modal-the-fil/261220-egc-SUMMARY.md` when done
</output>
