---
phase: 261229-orb-photo-spray-photo-reveal-follow-up-uat-2
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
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
  - .planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md
autonomous: true
requirements:
  - orb-01
  - orb-02
  - orb-03
  - orb-04
  - orb-05
  - orb-06
estimate:
  tokens: 52000
  raw_tokens: 52000
  tasks: 3
  confidence: low
assumption_delta_decision:
  primary_noun: "the Cmd-modifier meaning on the paint canvas (smoothRelief relief dig and watercolor photo-print photoFluid) and the Auto-color dropdown / rail swatch presentation"
  decision: no-change
  rationale: "Trigger swaps + presentation only. The Engine latches change their modifier condition (smoothRelief: e.metaKey -> e.shiftKey; photoFluid: e.metaKey -> !e.metaKey) while the recorded Stroke flags keep their names, shape and meaning (smoothRelief = relief-only dig; photoFluid: true = fluid reveal applied), so scriptBegin/onStrokeEnd plumbing, AQTL v16, Roto schema, replay and bake are untouched; the H peek op shape keeps its fields with opacity forced to 1; the three colour-mode signals and AquarelleColorMode are unchanged; the Auto-color dropdown keeps its three role=tab buttons, aria-selected / .active laws and panels and only widens to 260 px with leading icons; the rail swatch gains the presentation state 'spray' in its existing data-color-source (mirroring the existing colour mode — SprayCan replaces the FG square for Photo spray, Image replaces Pipette for the Auto-color canvas source). No payload field, codec rule, Roto schema, AQTL version, preference key or engine law is added or made optional; no new dependency."
must_haves:
  truths:
    - "orb-01 Auto-color dropdown 260 px + tab icons: .physics-paint-auto-color-menu is width: 260px; the scoped tab rule .physics-paint-auto-color-tabs .physics-paint-options-tab carries gap: 3px and padding: 0 2px so the three tabs (Auto color | Photo reveal | Photo spray) fit one 28 px row; each role=tab button carries a leading 14 px aria-hidden lucide icon before its label — Image #f59e0b (Auto color), ImagePlus #38bdf8 (Photo reveal), SprayCan #a78bfa (Photo spray); no fourth Color tab; aria-selected / .active / disabled laws, the three panels, trigger cues (is-on, is-photo-reveal, is-photo-spray), titles and the open/close law unchanged; the is-photo-spray hover #c084fc untouched."
    - "orb-02 Rail swatch colour-source: ForegroundBackgroundSwatch colour-source union is 'manual' | 'canvas' | 'photo' | 'reveal' | 'spray' with computed precedence photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual' (mirrors aquarelleColorMode()); canvas and photo render Image #f59e0b (Pipette retired from the component), reveal renders ImagePlus #38bdf8, spray renders SprayCan #a78bfa in place of the FG square with title 'Photo spray — press R to return to paint', manual renders the FG colour square; background square + mini picker unchanged; aquarellePhotoSprayEnabled is a narrow .value read in the render body."
    - "orb-03 Relief dig Cmd -> Shift: Engine pointerdown latch defines const smoothRelief = e.shiftKey && tool === 'brush'; (was e.metaKey); the recorded smoothRelief marker (Stroke literal, scriptBegin 11th param smoothRelief = false, onStrokeEnd arg, AQTL bit 7, Roto schema) and replay/bake unchanged; photoPrint.test.ts / relief.test.ts / blender.test.ts pins updated to the shiftKey literal; determinism replay stays green."
    - "orb-04 Photo reveal Cmd inversion (watercolor group): Engine pointerdown latch defines const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor'; — normal watercolor photoPrint stroke = FLUID reveal (photoFluid: true; aquarelle water/physics effects), Cmd held at the press = PLAIN print (photoFluid: false; photo pixels without aquarelle effects, transparency per Photo opacity max value and pen pressure); Medium group always plain (Cmd = same as normal); the stamp local, wet gate, dilution gate and splat gate are unchanged and read s.photoFluid; no codec/schema/AQTL change — recorded photoFluid: true keeps meaning 'fluid reveal applied'."
    - "orb-05 H peek at 100%: planPhotoPeekDraws sets opacity: 1 for every op instead of event.opacity (placements and colorGrade intact, pending-decode skip intact); PhysicsPaintPhotoPeekLayer still draws op.opacity through drawReferencePlacementGraded (layer source and deps pins unchanged); aquarellePhotoPeek.test.ts pins [1, 1] and toBe(1); peek stays display-only (D-06)."
    - "orb-06 Shortcuts help + docs: physicsPaintShortcutsHelp.ts Paint Tools rows are {keys: '⇧ + drag', description: 'Erode the relief (no paint)'} followed by {keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'}; the R row is {keys: 'R', description: 'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'}; H stays {keys: 'H', description: 'Hold to show photo'}; physicsPaintShortcutsHelp.test.ts asserts the updated keys array and all four descriptions; the seven skill docs updated (Shift dig, inverted watercolor Cmd law, 260 px three-tab icons, swatch Image/ImagePlus/SprayCan, 4-mode R, full-opacity peek); stale Cmd-held comments reworded in the six app files (comment-only)."
  artifacts:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/determinismContract.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.ts
    - app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
      to: app/src/components/physic-paint/physicsPaintStudio.css
      via: "the .physics-paint-auto-color-menu width 260px plus the scoped tab rule gap 3px / padding 0 2px let the three 14 px icon+label tabs fit one 28 px row"
    - from: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      to: app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
      via: "aquarellePhotoRevealEnabled / aquarellePhotoSprayEnabled / aquarelleAutoColorEnabled + aquarelleAutoColorSource drive the colour-source state (precedence reveal > spray > auto > manual, mirroring aquarelleColorMode()) — SprayCan #a78bfa for spray, Image #f59e0b for canvas + photo"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/payload/toStudioStroke.ts
      via: "the pointerdown latches (e.shiftKey smoothRelief; !e.metaKey watercolor photoFluid) feed the unchanged Stroke fields -> payload / AQTL v16 / Roto schema / replay; photoFluid: true keeps meaning fluid reveal applied"
    - from: app/src/components/physic-paint/view/aquarellePhotoPeek.ts
      to: app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx
      via: "planPhotoPeekDraws yields opacity 1; the layer draws op.opacity through drawReferencePlacementGraded with the placement's own grade"
    - from: app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
      to: .claude/skills/efx-paint-decal-relief/SKILL.md
      via: 'the shortcut help row text quoted in the skill matches verbatim: "⇧ + drag — Erode the relief (no paint)"'
---

<objective>
Implement the artist's 2026-12-29 follow-up to the approved 261229-m9x Photo spray UAT: the Auto-color dropdown widens to 260 px and gains a leading lucide icon on each of its three tabs (Auto color Image #f59e0b, Photo reveal ImagePlus #38bdf8, Photo spray SprayCan #a78bfa); the rail colour-source thumb gains the Photo spray state (SprayCan #a78bfa) and replaces Pipette with Image for the Auto-color canvas source (precedence reveal > spray > auto > manual); the relief dig moves from Cmd to Shift (`smoothRelief = e.shiftKey && tool === 'brush'`); the watercolor photo-print Cmd meaning inverts (normal watercolor photo-print = FLUID reveal, Cmd held at the press = PLAIN print; Medium group unchanged); the bare-H peek always shows the photo at FULL opacity (opacity: 1) instead of the placement's compositing opacity; shortcuts help and skill docs follow.

Purpose: the artist asked for the three colour modes to read at a glance — a wider three-tab dropdown with per-mode icons (matching the trigger cue colours), a rail thumb that shows the Photo spray mode with the SprayCan cue, the plain-vs-fluid reveal under a modifier that does not collide with the new Cmd meaning (Shift takes the relief dig; Cmd on a watercolor photo-print now opts OUT of the water effects), an H peek that shows the photo at 100% so the artist can judge the full photo rather than the compositing mix, and help/docs that match the live bindings.

Output: package Engine latch swap + updated pins + peek opacity 1 (Task 1); 260 px three-tab icon dropdown + rail swatch colour-source Map + SprayCan + tests (Task 2); shortcuts help + test + seven skill docs + stale Cmd comment sweep + full gate chain + SUMMARY (Task 3).

The law (settled for this plan):
- §1 Dropdown + tab icons: `.physics-paint-auto-color-menu` width `184px` -> `260px`; the scoped tab rule `.physics-paint-auto-color-tabs .physics-paint-options-tab` gains `gap: 3px;` and `padding: 0 4px;` -> `padding: 0 2px;` so the three icon+label tabs fit one 28 px row. The three tabs stay exactly as they are (Auto color | Photo reveal | Photo spray — no fourth Color tab); each tab button prepends a 14 px `aria-hidden="true"` lucide icon before its label: `<Image size={14} color="#f59e0b" aria-hidden="true" />`, `<ImagePlus size={14} color="#38bdf8" aria-hidden="true" />`, `<SprayCan size={14} color="#a78bfa" aria-hidden="true" />`. All tab laws (aria-selected, `.active`, disabled, panel selection) and the trigger cue classes/titles/listeners are unchanged; the `is-photo-spray` hover colour `#c084fc` is untouched.
- §2 Rail swatch colour-source: `ForegroundBackgroundSwatch` gains a `'spray'` colour-source state: union `'manual' | 'canvas' | 'photo' | 'reveal' | 'spray'`, computed `photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'` — precedence reveal > spray > auto > manual, mirroring `aquarelleColorMode()`. `photoSpray` is a narrow `aquarellePhotoSprayEnabled.value` read in the render body (a `.peek()` would not subscribe). Icons: manual -> FG colour square (unchanged); canvas and photo -> `Image` #f59e0b (Pipette retired from this component); reveal -> `ImagePlus` #38bdf8 (unchanged); spray -> `SprayCan` #a78bfa replaces the FG colour square. Titles: existing manual/canvas/photo/reveal strings stay verbatim; spray title is `'Photo spray — press R to return to paint'`. Background square + mini picker unchanged.
- §3 Relief dig Cmd -> Shift: the `attachInput` pointerdown latch becomes `const smoothRelief = e.shiftKey && tool === 'brush';`. The recorded `smoothRelief` marker (Stroke field, scriptBegin 11th arg `smoothRelief = false`, onStrokeEnd 2nd arg, AQTL bit 7, Roto schema) and replay are unchanged — nothing downstream reads the modifier. Shift has no canvas conflict (Shift+Space pan is a capture-phase takeover in `PhysicsPaintCanvasZoomViewport`; `useAquarellePhotoPeek` refuses modifier-held keys).
- §4 Photo reveal Cmd inversion (watercolor group): the pointerdown latch becomes `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`. Normal (no Cmd) watercolor photoPrint = FLUID reveal (the aquarelle water/physics effects — `photoFluid: true`); Cmd held at the press = PLAIN print (photo pixels without aquarelle effects, transparency per Photo opacity max value and pen pressure — the existing plain-print law `printPress(uEdgePress)` + `applyPhotoRevealOpacity`; `photoFluid: false`). The Medium group is unchanged (always plain; Cmd = same as normal; `brushGroupOf(this.brush) !== 'watercolor'` keeps `photoFluid` false). No downstream code changes: the stamp local, wet gate, dilution gate and splat gate all key off `s.photoFluid`; recorded `photoFluid: true` keeps meaning "fluid reveal applied" and is read from the record on replay/bake (no codec/schema/AQTL/Roto change).
- §5 H peek at 100%: `planPhotoPeekDraws` sets `opacity: 1` for every op (instead of `event.opacity`); the placement, `colorGrade: photoPeekColorGrade(event)` and pending-decode skip are unchanged. `PhysicsPaintPhotoPeekLayer` still draws `op.opacity` through `drawReferencePlacementGraded` (its source and deps pins stay valid). Peek stays display-only (D-06).
- §6 Shortcuts help + docs: `physicsPaintShortcutsHelp.ts` Paint Tools gains `{keys: '⇧ + drag', description: 'Erode the relief (no paint)'}` where the ⌘ relief-dig row was, followed by `{keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'}`; the R row becomes `{keys: 'R', description: 'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'}`; H stays `{keys: 'H', description: 'Hold to show photo'}`. Skill docs updated for the Shift dig, the inverted watercolor Cmd law, the 260 px three-tab icon dropdown, the swatch states, the 4-mode R cycle and the full-opacity peek.

Requirement map:
- orb-01 Auto-color dropdown widen + tab icons — Task 2 A/B/C
- orb-02 Foreground swatch colour-source (Image / SprayCan 'spray' state) — Task 2 D/E
- orb-03 Relief dig Cmd -> Shift (Engine latch + tests + docs) — Task 1 A/C/E + Task 3 C
- orb-04 Photo reveal Cmd inversion (watercolor photoFluid) — Task 1 A/C/E
- orb-05 H peek at 100% — Task 1 F/G
- orb-06 Shortcuts help + skill docs (+ stale Cmd wording sweep) — Task 3 A/B/C/D

Scope note (estimate): one plan, 3 tasks — Task 1 tracer `tdd="true"` package end-to-end + peek (10 files), Task 2 app UI `tdd="true"` dropdown + swatch (5 files), Task 3 help + docs + sweep + full gates + SUMMARY (16 files). ~52k tokens projected (confidence low — no calibration samples); no new dependencies; no payload/codec/schema/AQTL version change; each task keeps a single concern and its own gate command.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@app/src/components/physic-paint/view/aquarelleAutoColor.ts
@app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
@app/src/components/physic-paint/view/aquarellePhotoPeek.ts
@app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
@app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
@app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts

Anchors verified 2026-12-29 against HEAD 46ba4dc84 (branch dev; re-verify with a grep before editing — line numbers drift):
- packages/efx-watercolor/src/playground/Engine.ts: pointerdown latch block 4293-4303 (`const smoothRelief = e.metaKey && tool === 'brush';` and `const photoFluid = e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`); Stroke literal 4304-4315 records `smoothRelief,` / `photoFluid,`; onStrokeEnd JSDoc 275-283; Stroke field comments 527-538 (incl. "Fixed at stroke start from the pointer's metaKey"); layerStrokeActive comment 1753-1755; scriptBegin JSDoc + signature 2944-2952 (trailing `smoothRelief = false, photoFluid = false`); dig branch `if (s.smoothRelief) {` 5363-5368; stamp local `const photoFluid = s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor';` 5390-5394; wet gate `if (!this.dabPhotoPrint || photoFluid) {` 5746-5750; dilution gate `if (wet > 0 && (!this.dabPhotoPrint || photoFluid) && brushGroupOf(b) === 'watercolor') {` 5760-5765; splat gate `if (!this.dabPhotoPrint || photoFluid) {` 5772-5778.
- packages/efx-watercolor/src/playground/photoPrint.test.ts: pins 457 (`toContain` smoothRelief) and 462 (`not.toContain` smoothRelief+photoPrint); comment 853-861; `describe('photo-print Cmd fluid reveal (2026-12-28 UAT round 4)', ...)` 862; photoFluid pin 866; smoothRelief pin 871; threading pins 874-885 and gates test 886-900 (UNCHANGED strings).
- packages/efx-watercolor/src/playground/relief.test.ts: header points 9-10 (36-47, "Cmd + drag DRAWS THE RELIEF DOWN"); comment block 835-845; `describe('Cmd-held relief erosion (PROJ-16)', ...)` 846; it title 847; pin 1021; further pins 1026-1041 (scriptBegin signature, onStrokeEnd arg positions, layerStrokeActive — UNCHANGED).
- packages/efx-watercolor/src/playground/blender.test.ts: pin 279.
- packages/efx-watercolor/src/determinismContract.test.ts: comments 240-242; it title 477-483 ('replays a relief-erosion (Cmd-held dig) stroke identically...'); comments 509-512.
- packages/efx-watercolor/src/payload/toStudioStroke.ts: Cmd-held comments 234, 248, 364, 372, 505.
- packages/efx-watercolor/src/adapter/engineAdapter.ts: comments 741, 745.
- app/src/components/physic-paint/view/aquarellePhotoPeek.ts: header 1-19; `planPhotoPeekDraws` 93-113 with `opacity: event.opacity,` at 108; `PhotoPeekDrawOp { image, placement, opacity, colorGrade }`.
- app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts: test 147 'preserves script order and carries each event own opacity and grade' with pin 173 `expect(ops.map((op) => op.opacity)).toEqual([0.4, 0.9]);`; test 188 'accepts a photoReferencePlacement source placement and carries its opacity and grade (quick 261228-jgk)' with pin 211 `expect(ops[0].opacity).toBe(0.55);`.
- app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts: test title 40; source pin 44 (drawReferencePlacementGraded line — stays valid); deps pin 47.
- app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx: header 26-38; import 53 `import { Palette } from 'lucide-preact';`; tablist 182-186; tabs 187-219 (labels 198 'Auto color', 208 'Photo reveal', 218 'Photo spray'); panels 221-375; trigger 159-179 (classes is-on / is-photo-reveal / is-photo-spray, titles).
- app/src/components/physic-paint/physicsPaintStudio.css: `.physics-paint-auto-color-menu` 1684-1699 (`width: 184px;` at 1693); `.is-photo-reveal` 1661-1669; `.is-photo-spray` 1674-1682 (hover `#c084fc` — must NOT change); base `.physics-paint-options-tab` 2163-2184 (inline-flex); comment 2250-2253 (two-tab strip, 184 px); `.physics-paint-auto-color-menu .physics-paint-auto-color-tabs` 2255-2258 (height 28px; padding 0); scoped `.physics-paint-auto-color-tabs .physics-paint-options-tab` 2260-2267 (`flex: 1 1 0; height: 28px; padding: 0 4px; font-size: 11px; line-height: 28px; white-space: nowrap;`).
- app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts: imports 9-12 (vitest/node only — no lucide import yet); helpers `textOf` 96-111 (returns '' for childless vnodes — icon vnodes contribute nothing, so `tabByText` keeps working), `tabByText` 127-132, `cssBlock` 141-146; width pin 463 `expect(menuRule).toContain('width: 184px');`; three-tab open-menu test 216-297; scoped tab CSS test ~801-849 (menuTabs height 28 / padding 0; tab flex 1 1 0, height 28, font-size 11; active border-bottom-color `#181a1e !important`; panel flex / column / gap 8px); m9x describe 853+.
- app/src/components/sidebar/ForegroundBackgroundSwatch.tsx: import 3 `import {Image, ImagePlus, Pipette} from 'lucide-preact';`; header 24-32; narrow reads 41-43 (`aquarelleAutoColorEnabled`, `aquarelleAutoColorSource`, `aquarellePhotoRevealEnabled`); colorSource 44-50 (`photoReveal ? 'reveal' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'`); sourceIcon 81-88 (canvas -> Pipette #f59e0b; photo -> Image #f59e0b; reveal -> ImagePlus #38bdf8; manual -> null); titles 133-141 (manual / canvas / photo / reveal 'Photo reveal — press R to return to paint').
- app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts: lucide import 16 `import { Image, ImagePlus, Pipette } from 'lucide-preact';`; constants 74-83 (`FG_TITLE_MANUAL`, `FG_TITLE_CANVAS`, `FG_TITLE_PHOTO`, `FG_TITLE_REVEAL = 'Photo reveal — press R to return to paint'`, `BG_TITLE`); `iconOf` 102 (expects a single visible child); beforeEach 121-130 resets auto/source/reveal; canvas test 149-168 ('Auto-color canvas: Pipette #f59e0b on the #1f2937 chip with the canvas title', `expect(icon?.type).toBe(Pipette)`); photo test 170-183; reveal test 185-197; precedence 199-213; BG test 215-239; click tests 241-282; imports `setAquarelleAutoColorEnabled, setAquarelleAutoColorSource, setAquarellePhotoRevealEnabled` 50-53 from `../physic-paint/view/aquarelleAutoColor`.
- app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts: Paint Tools group 33-58; comment 46 `// 67-02 (PROJ-16): Cmd-held strokes erode the relief (the dig) and paint nothing.`; row 47 `{keys: '⌘ + drag', description: 'Erode the relief (no paint)'},`; R comment 53-54; R row 55 `{keys: 'R', description: 'Cycle colour mode: photo reveal → Auto-color → normal'},`; H row 56 `{keys: 'H', description: 'Hold to show photo'},`.
- app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts: keys array 73-93 (line 84 `'⌘ + drag'`); test 96-100 (`keys === '⌘ + drag'` description 'Erode the relief (no paint)').
- Stale "Cmd-held" comment sites (comment-only): app/src/components/physic-paint/view/aquarelleRecordState.ts 3520, 3522; app/src/components/physic-paint/view/aquarelleStrokeSelection.ts 571, 1246, 1249; app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts 229, 232; app/src/components/physic-paint/performance/scriptTimelineCodec.ts 99, 424; app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx 1019, 1023; app/src/components/physic-paint/view/scriptStrokeEdition.ts 129-134.
- Skill docs: .claude/skills/efx-paint-photo-placement/SKILL.md (description 3 keywords; 188 'unless the Cmd-held fluid reveal is armed'; fluid-reveal bullet 190-207 — line 192 `e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush)`, 193 'Medium's Cmd stays the smoothRelief dig', 200 'The plain reveal (Cmd up) stays fluid-free'; two-tab dropdown bullet 208-221 — 209 'two-tab strip (Auto color | Photo reveal)', 210 'scoped to the 184 px menu'; colour-source thumb 281-287 — 282 Pipette #f59e0b; hold-to-peek 288-307 — 301 `drawReferencePlacementGraded` with the placement's opacity and own grade); .claude/skills/efx-paint-auto-color/SKILL.md (keywords 3; 193-196 exclusivity bullet incl. 'photo reveal → Auto-color → normal colour' and `aquarelleColorMode()` `photo` | `auto` | `normal`; three-tab dropdown bullet 209-233 — 212 '184 px menu'; rail thumb 253-255 'Pipette #f59e0b; Auto-color photo = `Image` #f59e0b; Photo reveal = `ImagePlus` #38bdf8'; Seams row 287 'two-tab Auto color | Photo reveal dropdown...'); .claude/skills/efx-paint-emboss-light/SKILL.md (98 `(reliefDig, Cmd+drag)`; 367 UAT row `Cmd+drag → live`; leave Cmd+Z at 184/463); .claude/skills/efx-studio-paint/SKILL.md (line 3 keywords; 372-374 'Cmd-held fluid reveal is armed (2026-12-28 UAT round 4...' clause; 393-395 rail swatch sentence); .claude/skills/efx-paint-decal-relief/SKILL.md (107 heading '## Relief erosion — Cmd+drag digs the thickness field (67-02)'; 109 'A Cmd-held (`s.smoothRelief`) stroke replaces...'; 119 'Shortcut help: "⌘ + drag — Erode the relief (no paint)".'); .claude/skills/efx-paint-decal-relief/references/decal-relief.md (561 '- Relief erosion (67-02): Cmd+drag negative-uAmount dig replaces the old smoothing.'); .claude/skills/efx-paint-solid-bristle/references/verification-gates.md (130 'Cmd+drag → live;').

Key conventions:
- pnpm only, from the repo root (`pnpm --dir <dir> ...`); never vitest watch (`exec vitest run`); do NOT run the dev server (the user runs it).
- Run `pnpm --dir packages/efx-watercolor run build` before any app gate (the app consumes the built package).
- Preact + @preact/signals only (no useState); narrow `.value` reads in render bodies subscribe, `.peek()` does not; compare-then-write setters; no render-body signal writes.
- UI copy is mixed case only ("Auto color", "Photo reveal", "Photo spray", "Photo opacity", "Default").
- No new dependencies: package.json, lockfiles and Cargo.toml untouched.
- Clean break allowed, no backward-compat shims — but no recorded format changes here: payload, codec, AQTL version, Roto schema and persisted prefs keys stay as they are; the recorded `smoothRelief` / `photoFluid` flags keep their names and meaning.
- TDD: Tasks 1-3 are `tdd="true"` — write/update the failing tests first (RED), then implement (GREEN).
- Live UAT rows are recorded verbatim as PENDING in the SUMMARY (artist sign-off is human, never self-certified).
- Use the Write / Edit tools for file changes (no heredocs); UI layout is live-UAT territory — only update existing CSS pins, do not add new CSS-contract tests beyond those two touched files.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Package end-to-end — Engine latches (Shift relief dig; watercolor photo-print fluid by default, Cmd = plain print) + H peek full opacity</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/photoPrint.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/blender.test.ts, packages/efx-watercolor/src/determinismContract.test.ts, packages/efx-watercolor/src/payload/toStudioStroke.ts, packages/efx-watercolor/src/adapter/engineAdapter.ts, app/src/components/physic-paint/view/aquarellePhotoPeek.ts, app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts, app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts</files>
  <behavior>
    - Engine source: the pointerdown latch block defines `const smoothRelief = e.shiftKey && tool === 'brush';` and `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`.
    - The recorded flags and their plumbing are byte-identical: the Stroke literal still records `smoothRelief` / `photoFluid`, the `scriptBegin` signature still ends `smoothRelief = false, photoFluid = false`, `onStrokeEnd` args, AQTL v16, Roto schema and replay/bake paths are untouched.
    - Downstream gates stay untouched: `const photoFluid = s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor';`, wet gate `if (!this.dabPhotoPrint || photoFluid) {`, dilution gate `if (wet > 0 && (!this.dabPhotoPrint || photoFluid) && brushGroupOf(b) === 'watercolor') {`, splat gate `if (!this.dabPhotoPrint || photoFluid) {`; dig branch `if (s.smoothRelief) {`.
    - Peek: planPhotoPeekDraws yields `opacity: 1` for every op (two events with placement opacity 0.4 / 0.9 -> `[1, 1]`; a photoReferencePlacement op with opacity 0.55 -> `opacity === 1`), script order, placements and `colorGrade` intact; the layer still draws `op.opacity` through `drawReferencePlacementGraded`.
    - Package gates green: build, check and the listed vitest files (incl. determinismContract replay and toStudioStroke / engineAdapter suites).
    - App peek tests green (aquarellePhotoPeek.test.ts, PhysicsPaintPhotoPeekLayer.test.ts).
  </behavior>
  <action>TDD: update the test pins first (RED against the current Engine.ts), then edit Engine.ts and aquarellePhotoPeek.ts to GREEN.

A. packages/efx-watercolor/src/playground/Engine.ts — in the attachInput pointerdown latch block (~4293-4303) replace the two latch literals: `const smoothRelief = e.metaKey && tool === 'brush';` -> `const smoothRelief = e.shiftKey && tool === 'brush';`; `const photoFluid = e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';` -> `const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';`. Reword the two comment paragraphs directly above them to state the new laws: Shift held at the press = relief-only erosion (brush only); a watercolor photo-print press is the FLUID reveal by default and Cmd held at the press makes it a PLAIN print (photo pixels without watercolor effects); the Medium group stays plain with or without Cmd.

B. Leave byte-identical: the Stroke object literal that records `smoothRelief,` / `photoFluid,` (~4304-4315), the scriptBegin signature and JSDoc (~2944-2952, trailing params `smoothRelief = false, photoFluid = false`), the onStrokeEnd argument order, the AQTL v16 presence byte, the Roto schema, the dab gates (stamp local ~5390, wet gate ~5746, dilution gate ~5760, splat gate ~5772) and the dig branch `if (s.smoothRelief) {` (~5363) — only the comments at those sites are reworded (step C).

C. Comment-only rewording in Engine.ts (no behaviour edits), at the anchor sites: onStrokeEnd JSDoc ~275-283; the Stroke field comments ~527-538 (incl. the "Fixed at stroke start from the pointer's metaKey" sentence); the layerStrokeActive comment ~1753-1755; the scriptBegin JSDoc ~2944-2952; the dig-branch comment ~5363-5368; the stamp-local comment ~5390-5394; the wet-gate comment ~5746-5750; the dilution-gate comment ~5760-5765; the splat-gate comment ~5772-5778. Rule: `smoothRelief` = "Shift-held at the press"; `photoFluid` = "the normal (no Cmd) watercolor photo-print fluid reveal — Cmd held at the press is the plain print".

D. Comment-only rewording in packages/efx-watercolor/src/payload/toStudioStroke.ts (~234, 248, 364, 372, 505) and packages/efx-watercolor/src/adapter/engineAdapter.ts (~741, 745): same rule as C.

E. Test pins (packages/efx-watercolor/src/playground/):
- photoPrint.test.ts: the ~457 pin becomes `expect(ENGINE_SOURCE).toContain("const smoothRelief = e.shiftKey && tool === 'brush';");`; the ~462 negative pin becomes `expect(ENGINE_SOURCE).not.toContain("const smoothRelief = e.shiftKey && tool === 'brush' || tool === 'photoPrint';");`; reword the ~853-861 comment block, the ~862 describe title, the ~863 it title (currently 'latches photoFluid at pointerdown on a watercolor photo-print Cmd press only' — reword to the no-Cmd press, e.g. 'latches photoFluid at pointerdown on a watercolor photo-print press without Cmd (Cmd = plain print)') and the ~870 inline comment ("Medium's Cmd stays the smoothRelief dig" -> Shift) to the inversion (normal watercolor print = fluid reveal; Cmd-held = plain print); the ~866 pin becomes `"const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';"`; the ~871 pin becomes `"const smoothRelief = e.shiftKey && tool === 'brush';"`. Leave the threading pins (~874-885) and the gates test (~886-900) untouched.
- relief.test.ts: header points 9-10 (~36-47) Cmd + drag -> Shift + drag; describe title ~846 and it title ~847 Cmd-held -> Shift-held; pin ~1021 -> `"const smoothRelief = e.shiftKey && tool === 'brush';"`. Leave the scriptBegin / onStrokeEnd / layerStrokeActive pins (~1026-1041) untouched.
- blender.test.ts: pin ~279 -> `"const smoothRelief = e.shiftKey && tool === 'brush';"`.
- determinismContract.test.ts: reword the Cmd-held comments / it title (~240-242, ~477-483, ~509-512) to Shift-held; no assertion changes; the replay tests must stay green.

F. app/src/components/physic-paint/view/aquarellePhotoPeek.ts — in `planPhotoPeekDraws` replace `opacity: event.opacity,` with `opacity: 1,`; update the header/JSDoc to state the peek always shows the photo at full opacity (100%) regardless of the placement's compositing opacity, grade via `photoPeekColorGrade(event)` unchanged.

G. Tests: aquarellePhotoPeek.test.ts — pin ~173 -> `expect(ops.map((op) => op.opacity)).toEqual([1, 1]);` and retitle the test (~147) to full opacity + own grade; pin ~211 -> `expect(ops[0].opacity).toBe(1);` and retitle the test (~188); the grade assertions stay. PhysicsPaintPhotoPeekLayer.test.ts — retitle the test (~40) to full opacity; the source pin (~44) and deps pin (~47) stay; do NOT modify PhysicsPaintPhotoPeekLayer.tsx.</action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/relief.test.ts src/playground/blender.test.ts src/determinismContract.test.ts src/payload/toStudioStroke.test.ts src/adapter/engineAdapter.test.ts && pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoPeek.test.ts src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts</automated>
  </verify>
  <done>Engine.ts latches `e.shiftKey` for `smoothRelief` and `!e.metaKey` for `photoFluid` (watercolor group only — Medium unchanged); the recorded flags, scriptBegin / onStrokeEnd plumbing, AQTL v16, Roto schema and replay paths are byte-identical; the three photoFluid dab gates and the dig branch are unchanged; `planPhotoPeekDraws` returns `opacity: 1` with grades and placements intact; package build + check green; photoPrint / relief / blender / determinismContract / toStudioStroke / engineAdapter suites pass; both peek test files pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Auto-color dropdown — 260 px menu + leading tab icons (Image/ImagePlus/SprayCan); rail swatch colour-source Map + SprayCan</name>
  <files>app/src/components/physic-paint/physicsPaintStudio.css, app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx, app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts, app/src/components/sidebar/ForegroundBackgroundSwatch.tsx, app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts</files>
  <behavior>
    - Dropdown CSS: `.physics-paint-auto-color-menu` is `width: 260px;`; the scoped tab rule `.physics-paint-auto-color-tabs .physics-paint-options-tab` carries `gap: 3px;` and `padding: 0 2px;` (height 28px, font-size 11px, flex 1 1 0, line-height 28px, white-space nowrap stay); the is-photo-spray rules (incl. hover `#c084fc`) are untouched.
    - Dropdown tabs: still exactly three role=tab buttons (Auto color | Photo reveal | Photo spray — no fourth Color tab); each button's leading child is the icon vnode: Auto color -> Image, Photo reveal -> ImagePlus, Photo spray -> SprayCan, all size 14, aria-hidden 'true', colour #f59e0b / #38bdf8 / #a78bfa; aria-selected, `.active`, disabled logic, panel selection, trigger cues (`is-on`, `is-photo-reveal`, `is-photo-spray`), titles and the menu open/close law are unchanged.
    - Swatch: colour-source union `'manual' | 'canvas' | 'photo' | 'reveal' | 'spray'`; computed `photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'`; canvas and photo both render the Image icon #f59e0b (no Pipette), reveal renders ImagePlus #38bdf8, spray renders SprayCan #a78bfa in place of the FG colour square (size 16, aria-hidden 'true'); manual renders the FG colour square; spray title `'Photo spray — press R to return to paint'`; the existing manual/canvas/photo/reveal titles stay verbatim; background square + mini picker unchanged.
    - State transitions (Auto-color OFF, `autoColorSource` at its default canvas): `setAquarellePhotoSprayEnabled(true)` -> data-color-source 'spray'; `setAquarellePhotoRevealEnabled(true)` -> 'reveal' (reveal wins — the reveal setter clears spray); `setAquarellePhotoRevealEnabled(false)` -> 'manual' (the reveal setter clears spray on entry and never restores it on exit — aquarelleAutoColor.ts:92-96 — so with auto OFF the precedence formula yields 'manual'); `setAquarellePhotoSprayEnabled(true)` again -> 'spray'; `setAquarellePhotoSprayEnabled(false)` -> 'manual'; `setAquarellePhotoSprayEnabled(true)` then `setAquarelleAutoColorEnabled(true)` -> 'canvas' (auto ON clears spray).
    - Both app test files pass.
  </behavior>
  <action>TDD: update the two test files first (RED), then implement to GREEN.

A. app/src/components/physic-paint/physicsPaintStudio.css:
- `.physics-paint-auto-color-menu` (~1693): `width: 184px;` -> `width: 260px;`.
- The scoped tab selector `.physics-paint-auto-color-tabs .physics-paint-options-tab` (~2260-2267): add `gap: 3px;` and change `padding: 0 4px;` to `padding: 0 2px;`. Keep every other declaration of that rule and of `.physics-paint-auto-color-menu .physics-paint-auto-color-tabs` (~2255) as they are.
- Reword the comment block (~2250-2253) to the three-tab strip on the 260 px menu. Do not touch `.physics-paint-auto-color-button.is-photo-spray` (hover `#c084fc` stays) or `.is-photo-reveal`.

B. app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx:
- Import (~53) becomes `import { Image, ImagePlus, Palette, SprayCan } from 'lucide-preact';`.
- Inside the three `<button role="tab">` (tablist ~182-220) prepend the icon before the label text: Auto color -> `<Image size={14} color="#f59e0b" aria-hidden="true" />`; Photo reveal -> `<ImagePlus size={14} color="#38bdf8" aria-hidden="true" />`; Photo spray -> `<SprayCan size={14} color="#a78bfa" aria-hidden="true" />`.
- Nothing else changes: three tabs, aria-selected / `.active` / disabled laws, the three tabpanels, trigger cue classes, titles, onTriggerClick and the open-state listeners stay exactly as they are. Reword the header comment (~26-38) for the three-tab 260 px icon strip.

C. app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts:
- Add `Image, ImagePlus, SprayCan` to a lucide-preact import.
- Width pin (~463): `expect(menuRule).toContain('width: 260px');`.
- In the three-tab open-menu test (~216-297) assert each tab's first child is the expected icon vnode (`type`, `props.size === 14`, `props.color`, `props['aria-hidden'] === 'true'`). `tabByText` / `textOf` keep working — icon vnodes have no children and contribute ''.
- In the scoped tab CSS test (~801-849) update the tab padding pin to `padding: 0 2px` (the old pin was `0 4px` if present) and add a `gap: 3px` pin. Keep the three-tab count and the panel assertions unchanged.

D. app/src/components/sidebar/ForegroundBackgroundSwatch.tsx:
- Import (~3) becomes `import {Image, ImagePlus, SprayCan} from 'lucide-preact';` (Pipette is no longer referenced in the file after this change — confirm with a search before dropping it).
- Add `aquarellePhotoSprayEnabled` to the aquarelleAutoColor import; read `const photoSpray = aquarellePhotoSprayEnabled.value;` in the render body beside the existing narrow reads (~41-43).
- Widen the colour-source union to `'manual' | 'canvas' | 'photo' | 'reveal' | 'spray'` and compute (~44-50) `photoReveal ? 'reveal' : photoSpray ? 'spray' : autoColorOn ? (autoColorSource === 'photo' ? 'photo' : 'canvas') : 'manual'` (precedence reveal > spray > auto > manual, mirroring `aquarelleColorMode()`).
- sourceIcon (~81-88): canvas and photo -> `<Image size={16} color="#f59e0b" aria-hidden="true" />`; reveal -> ImagePlus #38bdf8 unchanged; spray -> `<SprayCan size={16} color="#a78bfa" aria-hidden="true" />`; manual -> null.
- Titles (~133-141): add the spray branch `'Photo spray — press R to return to paint'`; keep manual / canvas / photo / reveal titles verbatim.
- Keep the background square, the mini picker and the click handlers untouched; update the header JSDoc (~24-32) for the fifth state.

E. app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts:
- Lucide import (~16) becomes `{ Image, ImagePlus, SprayCan }`; import `setAquarellePhotoSprayEnabled` from `../physic-paint/view/aquarelleAutoColor` and add `FG_TITLE_SPRAY = 'Photo spray — press R to return to paint'`; reset `setAquarellePhotoSprayEnabled(false)` in beforeEach (~121-130).
- The canvas test (~149-168) now expects `Image` (title `FG_TITLE_CANVAS` unchanged); the photo test (~170-183) stays `Image`.
- Add a spray test: `setAquarellePhotoSprayEnabled(true)` (auto OFF) -> data-color-source 'spray', chip, SprayCan icon with size 16 / colour #a78bfa / aria-hidden 'true', title `FG_TITLE_SPRAY`.
- Add a transitions test using the sequence in <behavior> (spray -> reveal -> manual -> spray -> manual -> canvas, Auto-color OFF and default canvas source), asserting data-color-source at each step (no persistence assertions). The reveal-OFF step asserts 'manual' — the reveal setter clears spray on entry and never restores it, so re-arm spray with `setAquarellePhotoSprayEnabled(true)` before expecting 'spray' again.
- BG setups list (~215-239) gains a spray setup. Keep the precedence and click tests as they are.</action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts</automated>
  </verify>
  <done>`.physics-paint-auto-color-menu` is 260 px wide; the three tabs (Auto color | Photo reveal | Photo spray) render on one 28 px row with leading 14 px aria-hidden icons Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa; tab laws, panels and trigger cues unchanged; the swatch has the 'spray' colour-source state with precedence reveal > spray > auto > manual, Image #f59e0b for canvas + photo, ImagePlus #38bdf8 for reveal, SprayCan #a78bfa + 'Photo spray — press R to return to paint' for spray, FG square for manual, BG + mini picker unchanged; both test files pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Shortcuts help + skill docs + stale Cmd wording sweep + full gate chain + SUMMARY</name>
  <files>app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts, app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/view/scriptStrokeEdition.ts, .claude/skills/efx-paint-photo-placement/SKILL.md, .claude/skills/efx-paint-auto-color/SKILL.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-paint-decal-relief/SKILL.md, .claude/skills/efx-paint-decal-relief/references/decal-relief.md, .claude/skills/efx-paint-solid-bristle/references/verification-gates.md, .planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md</files>
  <behavior>
    - Help catalog: Paint Tools carries `{keys: '⇧ + drag', description: 'Erode the relief (no paint)'}` and, directly after it, `{keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'}`; the R row is `{keys: 'R', description: 'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'}`; H stays `{keys: 'H', description: 'Hold to show photo'}`; no other group changes.
    - Help test asserts the full Paint Tools keys array (with `'⇧ + drag'` then `'⌘ + drag'`) and the relief / plain-print / R / H descriptions.
    - Skill docs describe Shift+drag relief dig, the watercolor photo-print Cmd inversion (normal = fluid, Cmd = plain; Medium always plain; Medium's Shift stays the dig), the 260 px three-tab icon dropdown, the swatch states (Image / ImagePlus / SprayCan, precedence), the 4-mode R cycle and the full-opacity peek.
    - Stale "Cmd-held" comments reworded in the six app files (comment-only, no behaviour change).
    - Full gate chain green; SUMMARY written with PENDING UAT rows.
  </behavior>
  <action>A. app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts:
- Replace the Paint Tools block at ~46-47 with a comment and two rows in this order (same position in the list, after `⌥ + click` and before `X`): comment noting 67-02 (PROJ-16) Shift-held strokes erode the relief (the dig) and paint nothing; `{keys: '⇧ + drag', description: 'Erode the relief (no paint)'},`; comment noting Cmd held at the press in the watercolor photo-print stroke is the plain print (photo pixels, no water effects); `{keys: '⌘ + drag', description: 'Photo reveal: plain photo print without water effects'},`.
- R row (~55): `{keys: 'R', description: 'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'},`.
- Update the comment at ~53-54 (four-mode cycle: normal -> Photo reveal -> Auto color -> Photo spray). H row (~56) unchanged.

B. app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts:
- Keys array (~73-93): replace the `'⌘ + drag'` line with `'⇧ + drag',` then `'⌘ + drag',` (keeping the surrounding order: `'⌥ + click'`, the two drag rows, `'X'`, …). Update the inline comment above them.
- Update the ~96-100 test: find `keys === '⇧ + drag'`, description `'Erode the relief (no paint)'`.
- Add assertions: `'⌘ + drag'` description `'Photo reveal: plain photo print without water effects'`; R description `'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'`; H description `'Hold to show photo'`.

C. Skill docs — exact edits:
1. .claude/skills/efx-paint-photo-placement/SKILL.md: description keywords (~3) — `Cmd fluid reveal` -> `watercolor fluid reveal`, `two-tab dropdown` -> `three-tab dropdown`, add `full-opacity peek`, `SprayCan`, `Image`. Line ~188 — the "unless the Cmd-held fluid reveal is armed (next bullet)" clause becomes the normal watercolor photo-print is the fluid reveal and the Cmd-held press is the plain print (next bullet). Fluid-reveal bullet (~190-207) — rewrite for the inverted law: condition `!e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor'`; normal watercolor photoPrint = fluid reveal (aquarelle water/physics effects); Cmd held at the press = plain print (photo pixels without aquarelle effects, transparency per Photo opacity max value and pen pressure — the existing plain-print law `printPress(uEdgePress)` + `applyPhotoRevealOpacity`); the Medium group is always plain (Cmd = same as normal); Medium's Shift is the `smoothRelief` dig (Shift replaced Cmd for the relief dig); recorded `photoFluid: true` means "fluid reveal applied" and replay/bake read it from the record (no codec change). Dropdown bullet (~208-221) — three-tab strip (Auto color | Photo reveal | Photo spray) on a 260 px menu with leading tab icons Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa; tab/panel laws unchanged. Colour-source thumb bullet (~281-287) — states manual | canvas | photo | reveal | spray with precedence reveal > spray > auto > manual; canvas and photo = `Image` #f59e0b (Pipette retired from the swatch); reveal = `ImagePlus` #38bdf8; spray = `SprayCan` #a78bfa with title "Photo spray — press R to return to paint". Hold-to-peek bullet (~288-307) — peek draws the photo at FULL opacity (100%) regardless of the placement compositing opacity; `planPhotoPeekDraws` yields `opacity: 1`; grade unchanged; the layer calls `drawReferencePlacementGraded` with `op.opacity`.
2. .claude/skills/efx-paint-auto-color/SKILL.md: keywords (~3) — add `260 px menu`, `SprayCan`, `Image`; keep `three-tab dropdown`. Exclusivity bullet (~193-196) — bare R cycles the four paint colour modes normal -> Photo reveal -> Auto-color -> Photo spray -> normal; `aquarelleColorMode()` returns `photo` | `spray` | `auto` | `normal`. Three-tab dropdown bullet (~209-233) — 260 px menu, leading tab icons Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa, scoped tab gap 3 px + padding 0 2 px on one 28 px row. Rail thumb bullet (~253-255) — manual = FG square; Auto-color canvas OR photo = `Image` #f59e0b; Photo reveal = `ImagePlus` #38bdf8; Photo spray = `SprayCan` #a78bfa; precedence reveal > spray > auto > manual. Seams row (~287) — three-tab Auto color | Photo reveal | Photo spray dropdown; add `SprayCan`.
3. .claude/skills/efx-paint-emboss-light/SKILL.md: ~98 `(reliefDig, Cmd+drag)` -> `(reliefDig, Shift+drag)`; ~367 UAT row `Cmd+drag → live` -> `Shift+drag → live`. Leave the Cmd+Z mentions (~184, ~463).
4. .claude/skills/efx-studio-paint/SKILL.md: line ~3 keywords — `Cmd fluid reveal` -> `watercolor fluid reveal, Cmd plain print` and add `SprayCan`, `Image`, `260 px three-tab menu`; ~372-374 rewrite the reveal clause (normal watercolor photo-print latches `photoFluid`, watercolor group only; the Cmd-held press is the plain print; Medium's Shift stays the `smoothRelief` dig; the dab pushes `brushWet` + …); ~393-395 rail swatch sentence — `ImagePlus` sky in reveal, `SprayCan` violet in Photo spray, `Image` orange for the Auto-color canvas/photo sources.
5. .claude/skills/efx-paint-decal-relief/SKILL.md: heading ~107 "## Relief erosion — Shift+drag digs the thickness field (67-02)"; ~109 "A Shift-held (`s.smoothRelief`) stroke replaces…"; ~119 shortcut quote "⇧ + drag — Erode the relief (no paint)".
6. .claude/skills/efx-paint-decal-relief/references/decal-relief.md ~561: "Relief erosion (67-02): Shift+drag negative-uAmount dig replaces the old smoothing."
7. .claude/skills/efx-paint-solid-bristle/references/verification-gates.md ~130: `Cmd+drag → live` -> `Shift+drag → live`.

D. Comment-only sweep in the six app files (reword the old Cmd trigger comments; no code changes; never touch the Cmd+drag stroke-move references in PhysicsPaintStudio.tsx or the Cmd+Z undo mentions): app/src/components/physic-paint/view/aquarelleRecordState.ts (~3520, 3522); app/src/components/physic-paint/view/aquarelleStrokeSelection.ts (~571, 1246, 1249); app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts (~229, 232); app/src/components/physic-paint/performance/scriptTimelineCodec.ts (~99, 424); app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx (~1019, 1023); app/src/components/physic-paint/view/scriptStrokeEdition.ts (~129-134). Rule: `smoothRelief` "Cmd-held" -> "Shift-held"; `photoFluid` "Cmd-held … fluid-reveal" -> "normal (no Cmd) watercolor photo-print fluid reveal; the Cmd-held print is plain".

E. Full gate chain (run from the repo root): `pnpm --dir packages/efx-watercolor run build`; `pnpm --dir packages/efx-watercolor run check`; `pnpm --dir packages/efx-watercolor exec vitest run`; `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` — full app suite; only the two pre-existing failures are tolerated: src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts and src/lib/projectIoFailureDialog.test.ts; every other test file must pass (if a third file fails, fix it before writing the SUMMARY). Never run the dev server; never vitest watch.

F. Write .planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md with: the delivered changes per item (orb-01..orb-06), the new literals (`e.shiftKey` smoothRelief, `!e.metaKey` photoFluid, `opacity: 1`), gate results verbatim, record notes (no payload/codec/schema/AQTL version/prefs-key change; recorded `photoFluid: true` now means fluid reveal on a normal watercolor print; `smoothRelief` now latched by Shift), and a PENDING live-UAT checklist (never self-certified): Shift+drag erodes the relief and paints nothing; normal watercolor Photo reveal stroke = fluid reveal; Cmd+drag = plain photo print (transparency per Photo opacity + pen pressure); bare H peek shows the photo at 100% opacity; Auto-color dropdown 260 px, three tabs on one row with icons Image/ImagePlus/SprayCan; rail swatch: Auto-color canvas/photo = Image #f59e0b, Photo reveal = ImagePlus #38bdf8, Photo spray = SprayCan #a78bfa with "Photo spray — press R to return to paint"; shortcuts modal: ⇧ + drag relief, ⌘ + drag plain print row, R four-mode row, H row.</action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/view/aquarellePhotoPeek.test.ts src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts && pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/relief.test.ts src/playground/blender.test.ts src/determinismContract.test.ts src/payload/toStudioStroke.test.ts src/adapter/engineAdapter.test.ts</automated>
  </verify>
  <done>Shortcuts help catalog and its test reflect ⇧ + drag relief dig, the ⌘ + drag plain-print row, the four-mode R row and the unchanged H row; all seven skill files updated; the six app comment sites reworded (comment-only); full gate chain green (package build + check + full package vitest; app tsc + full app vitest with only the two allowed pre-existing failures); SUMMARY written with gate results and the PENDING live-UAT checklist.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| DOM pointerdown latch seam (Engine attachInput) -> Stroke record / AQTL / replay | the modifier-to-flag mapping changes (Shift = smoothRelief; no-Cmd = photoFluid) while the recorded bytes keep their shape |
| Preact signals -> rail swatch display | a session-only mode signal (aquarellePhotoSprayEnabled) drives the colour-source thumb state and title |
| Photo placements -> H peek overlay | display-only draw ops; the peek now forces opacity 1 over the placement's compositing opacity |
| Shortcut catalog + skill docs -> artist-facing guidance | help rows and docs must match the live bindings |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261229-orb-01 | Tampering | Engine.ts pointerdown latches (smoothRelief / photoFluid) | medium | mitigate | Only the two latch conditions change (e.shiftKey; !e.metaKey) — the Stroke literal, scriptBegin / onStrokeEnd plumbing, AQTL v16 byte, Roto schema and replay/bake paths are byte-identical; tests pin the new literals and the determinism replay stays green. |
| T-261229-orb-02 | Spoofing | ForegroundBackgroundSwatch colour-source state | low | mitigate | Narrow `.value` reads subscribe to all three mode signals; precedence reveal > spray > auto > manual mirrors aquarelleColorMode(); transition tests assert data-color-source at each step; no persistence side effects. |
| T-261229-orb-03 | Information disclosure | H peek drawn at 100% opacity | low | accept | Display-only aid (D-06) — never enters the sheet, capture, export or flattened raster; the artist asked for full opacity to judge the photo; no persisted data changes. |
| T-261229-orb-04 | Tampering | shortcut help rows + skill docs vs live bindings | medium | mitigate | physicsPaintShortcutsHelp.test.ts pins the new keys array and the relief / plain-print / R / H descriptions; the decal-relief skill quote matches the help row verbatim; skill docs updated in the same task. |
| T-261229-orb-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependencies — package.json, lockfiles and Cargo.toml untouched; no install task exists in this plan. |
</threat_model>

<verification>
- Package gates: pnpm --dir packages/efx-watercolor run build, run check and exec vitest run pass (Engine latch pins, determinism replay, toStudioStroke / engineAdapter suites).
- App gates: pnpm --dir app exec tsc --noEmit clean; pnpm --dir app exec vitest run with only the two pre-existing failing files (PhysicsPaintReferenceGhost.test.ts, projectIoFailureDialog.test.ts) allowed.
- Behaviour gates: photoPrint.test.ts pins `e.shiftKey` smoothRelief and `!e.metaKey` photoFluid; the three photoFluid dab gates and the dig branch unchanged; aquarellePhotoPeek.test.ts pins opacity [1, 1] and 1; PhysicsPaintPhotoPeekLayer source pin unchanged.
- UI gates: PhysicsPaintAutoColorButton.test.ts pins the 260 px width, three tabs with the Image / ImagePlus / SprayCan leading icons and the scoped tab gap / padding; ForegroundBackgroundSwatch.test.ts pins the five colour-source states, precedence and the spray title.
- Docs: physicsPaintShortcutsHelp.test.ts pins the ⇧ + drag / ⌘ + drag / R / H rows; all seven skill files updated.
- SUMMARY exists with gate results, the record notes and the artist UAT rows marked PENDING.
</verification>

<success_criteria>
- All 6 requirements are delivered: (1) Auto-color dropdown widened to 260 px with three icon tabs, (2) rail swatch colour-source Map + SprayCan 'spray' state, (3) relief dig moved Cmd -> Shift (Engine latch + help row + docs), (4) watercolor photo-print Cmd inversion (normal = fluid, Cmd = plain print; Medium unchanged), (5) H peek at 100% opacity, (6) shortcuts help + skill docs (+ stale Cmd comment sweep).
- No format change: payload, codec, AQTL version, Roto schema, persisted prefs keys and the recorded `smoothRelief` / `photoFluid` markers are untouched; replay/bake read the recorded flags; `photoFluid: true` still means "fluid reveal applied".
- Three tabs stay (Auto color | Photo reveal | Photo spray — no Color tab); tab laws, panels, trigger cues and the open/close law unchanged; the is-photo-spray hover colour #c084fc untouched.
- Swatch precedence reveal > spray > auto > manual; BG square + mini picker unchanged.
- Peek stays display-only (D-06) and forces opacity 1 with grade preserved.
- Help catalog rows match the docs verbatim; full gate set green; SUMMARY written with PENDING UAT rows.
</success_criteria>

<assumption_delta_decision>
No-change: trigger swaps + presentation only. The Engine latches change their modifier condition (smoothRelief: e.metaKey -> e.shiftKey; photoFluid: e.metaKey -> !e.metaKey) while the recorded Stroke flags keep their names, shape and meaning (`smoothRelief` = relief-only dig; `photoFluid: true` = fluid reveal applied), so scriptBegin/onStrokeEnd plumbing, AQTL v16, Roto schema, replay and bake are untouched; the H peek op shape keeps its fields with opacity forced to 1; the three colour-mode signals and AquarelleColorMode are unchanged; the Auto-color dropdown keeps its three role=tab buttons, aria-selected / .active laws and panels and only widens to 260 px with leading icons; the rail swatch gains the presentation state 'spray' in its existing data-color-source (mirroring the existing colour mode — SprayCan replaces the FG square for Photo spray, Image replaces Pipette for the Auto-color canvas source). No payload field, codec rule, Roto schema, AQTL version, preference key or engine law is added or made optional; no new dependency.
</assumption_delta_decision>

<output>
Create `.planning/quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/261229-orb-SUMMARY.md` when done
</output>
