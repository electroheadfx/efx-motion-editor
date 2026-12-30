---
phase: 261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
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
  - .planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md
autonomous: true
requirements: [rcz-01, rcz-02, rcz-03]

estimate:
  tokens: 55000
  raw_tokens: 55000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "rcz-01: the Paint-tab Dab brush group (`AquarelleGlobalsPanel.tsx`) derives the colour mode from narrow reads of `aquarellePhotoRevealEnabled.value` / `aquarellePhotoSprayEnabled.value` / `aquarelleAutoColorEnabled.value` through ONE pure precedence law `aquarelleColorModeFrom(reveal, spray, auto)` (reveal > spray > auto > normal; `aquarelleColorMode()` delegates to it with `.peek()` reads); `dabModeLocked` (mode 'photo' or 'spray') native-disables the `aquarelle-dab-brush-toggle` switch (`disabled={dabModeLocked}`) and the five `GlobalSlider` rows (`disabled={!dabBrushOn || dabModeLocked}`), each with the row-wrapper hover title 'Photo spray — the spray uses the dab with photo colour' / 'Photo reveal — the photo print does not use the dab' (`GlobalSlider` / `GlobalSwitch` gain an optional `title?: string` applied to the row div); no standing warning line; the toggle + the five `aquarellePhotoTips` values are never written by the lock — leaving spray/reveal re-enables the group with its remembered state; the panel re-renders on a colour-mode change (the three mode signals are subscribed); the dab gate at the three seams (normal|auto only) is untouched."
    - "rcz-02: ONE helper `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` in `view/aquarellePhotoSource.ts` = `listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)` (fail-closed mirror of `photoTipsPhotoAvailable`); the render-body `const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);` (PhysicsPaintStudio.tsx) still feeds `photoSourceAvailable: autoColorPhotoAvailable` (toolRail + rightPanel -> AutoColorPanel Photo button enables on a reference-only key); the press seam and the move seam compute `effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))` (new pure `effectiveAutoColorSource`: 'photo' downgrades to 'canvas' only when no photo source exists); `listPhotoObjectRows` no longer appears in the Auto-color seams; `buildAquarellePickSource` / the sampler (`createPhotoPickSampler(..., { includeHiddenReference: true })`), the `photoTipsPhotoAvailable` block and the memo dep arrays are unchanged."
    - "rcz-03: the dab gate itself, the Photo spray / Photo reveal laws, the samplers, the engine, payload / codec / Roto / AQTL, the per-response dab memory and every existing record and baseline are untouched; no new dependency; `git status --porcelain packages/efx-watercolor` is empty after the full gate chain (package build + check + vitest green; app tsc clean; full app vitest green except the tolerated pre-existing failures PhysicsPaintReferenceGhost / projectIoFailureDialog / PhysicsPaintLoopClipRail / flaky physicPaintBridge); the four skill docs describe the two new laws; `261230-rcz-SUMMARY.md` written with rcz-01..rcz-03 evidence and the spec acceptance rows 1-7 verbatim PENDING."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/aquarellePhotoSource.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/aquarellePhotoSource.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "narrow reads of aquarellePhotoRevealEnabled.value / aquarellePhotoSprayEnabled.value / aquarelleAutoColorEnabled.value -> aquarelleColorModeFrom (reveal > spray > auto > normal) -> dabModeLocked; GlobalSwitch disabled={dabModeLocked} + the five GlobalSliders disabled={!dabBrushOn || dabModeLocked}, row-wrapper title on the locked modes"
    - from: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      to: app/src/components/shared/SliderStepper.tsx
      via: "optional title prop on GlobalSlider / GlobalSwitch applied to the row wrapper div (SliderStepper has no title prop); disabled still reaches SliderStepper in its disabled prop"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarellePhotoSource.ts
      via: "const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth); the two sampling seams call effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))"
    - from: app/src/components/physic-paint/view/aquarellePhotoSource.ts
      to: app/src/components/physic-paint/view/aquarellePhotoDesignation.ts
      via: "listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null) — fail-closed mirror of the Photo spray availability"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
      via: "photoSourceAvailable: autoColorPhotoAvailable (toolRail memo L8267 + rightPanel factory L8630) -> AutoColorPanel Photo button enabled on a reference-only key (existing props, no plumbing change)"
---

<objective>
Quick 261230-rcz — artist live-UAT feedback 2026-12-30 on the dab-brush chain — `SPECS/v2.2.1/GSD-QUICK-PROMPT-21-dab-brush-gating-and-auto-color-reference.md`, implemented exactly. App-side only: no engine, payload, codec, Roto, AQTL or probe change.

Artist feedback (verbatim): "1. en mode photo spray, le Dab brush des options tab paint peut s'activer c'est pas logique, le photo spray active le dab, allumé ou éteint il marche, donc attention il faut faire quelque chose (désactivé le dab ?) 2. Le photo reveal + Dab activé, ne change rien: a faire quelque chose ici ? 3. L'auto color ne marche uniquement si la photo est paint, et ne marche pas sans la photo paint, il faudrait peut etre etre capable de peindre depuis la référence, comme c'est le cas ailleurs"

The law (from the spec):
- §1 The Paint-tab Dab brush group is native-disabled outside Solid color / Auto color (rcz-01): the panel derives the active colour mode from narrow `.value` reads of the three mode signals (`aquarellePhotoRevealEnabled`, `aquarellePhotoSprayEnabled`, `aquarelleAutoColorEnabled`) through ONE new pure precedence law `aquarelleColorModeFrom(reveal, spray, auto)` in `aquarelleAutoColor.ts` (the same law `aquarelleColorMode()` delegates to — `aquarelleColorMode()` peeks and would NOT re-render the panel); `dabModeLocked` = the mode is 'photo' or 'spray' — the `GlobalSwitch` toggle (`aquarelle-dab-brush-toggle`) and the five `GlobalSlider` rows are native disabled (`disabled` attribute), a short mixed-case hover `title` on the owning row wrapper states the reason ('Photo spray — the spray uses the dab with photo colour' / 'Photo reveal — the photo print does not use the dab'), no standing warning line; the toggle + the five `aquarellePhotoTips` values are NOT changed by the lock (leaving spray/reveal re-enables the group with its remembered state); `GlobalSlider` / `GlobalSwitch` gain an optional `title?: string` applied to the row wrapper div (the plan's settled mechanism — `SliderStepper` has no `title` prop). The dab gate at the three seams (normal|auto only), the Photo spray / Photo reveal laws and the per-response memory stay untouched.
- §2 Auto-color Photo source from the document Photo Reference (rcz-02): ONE helper `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` in `view/aquarellePhotoSource.ts` = `listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)` (mirror of the Photo spray availability `photoTipsPhotoAvailable`, fail-closed); the render-body boolean `autoColorPhotoAvailable` and the two sampling seams' `effectiveSource` checks share it (the seams stop reading `listPhotoObjectRows(...)` directly and call the new pure `effectiveAutoColorSource(requested, photoAvailable)`); the sampler is UNCHANGED (`buildAquarellePickSource` already builds `createPhotoPickSampler(..., { includeHiddenReference: true })` when `getColourReferencePhotoEvent(currentFrame) === null` — it reads the document `photoReference` track's graded source pixel); `photoSourceAvailable: autoColorPhotoAvailable` flows through the existing props to the `AutoColorPanel` Photo button; the memo deps stay correct unchanged.
- §3 Not changed (rcz-03): the dab gate itself (`normal|auto` only), Photo spray / Photo reveal laws, the samplers, the engine, payload / codec / Roto / AQTL, the per-response dab memory, every existing record and baseline byte-identical; no new dependency; `packages/efx-watercolor` untouched.

Purpose: the Paint-tab dab group reads truthfully (disabled where it cannot act, with the reason on the control) and Auto-color's Photo source works from the document Photo Reference, like Photo spray and the reveal do.

Requirement map: rcz-01 → Task 1; rcz-02 → Task 2; rcz-03 → Task 3 (with Task 1 + Task 2 gates).

Output: the mode-locked Paint-tab dab group + the shared Auto-color Photo source availability helper; updated tests green; updated skill docs; `261230-rcz-SUMMARY.md`.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-21-dab-brush-gating-and-auto-color-reference.md
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarellePhotoSource.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarellePhotoDesignation.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarellePhotoPick.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarellePhotoSource.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts

Anchors verified 2026-12-30 against HEAD 3a7906567 (branch dev; working tree clean; re-verify with a grep before editing — line numbers drift):

- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`: aquarelleAutoColor import L89 (`import { aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled } from './aquarelleAutoColor';`); `GlobalSlider` L115-151 (props label / value / min / max / invert / disabled / onChange / onCommit; root div `<div class="physics-paint-option-row aquarelle-param-row">` L137 wrapping `<SliderStepper studioBar … disabled={props.disabled === true} ariaLabel={props.label} />` L138-148 — SliderStepper has NO title prop); `GlobalSwitch` L153-178 (props label / checked / onChange / testId / disabled; root row div L161; `<button type="button" role="switch" aria-checked={…} data-testid={props.testId} disabled={props.disabled === true} onClick={() => props.onChange(!props.checked)}>` L162-175); render-body narrow reads L183-201 (`const wetAvailable = aquarelleHasWetPaint.value;` L193; `const dabBrushOn = aquarelleDabBrushEnabled.value;` L197; `const dabPhotoTips = aquarellePhotoTips.value;` L198; `const dabBrushVisible = …` L199-201); the dab group L629-685 (`{dabBrushVisible ? (` L635; `<div data-testid="aquarelle-param-group-dabBrush">` L636; `<RuleSectionHeader text="Dab brush" />` L637; the `GlobalSwitch` L638-643 testId L640; five `GlobalSlider`s L644-683, each `disabled={!dabBrushOn}` at L649 / L657 / L665 / L673 / L681; close L684-685); groups map L687-703; `<AquarelleUserResponseDialog />` L707.
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: `aquarelleDabBrushEnabled` L147 + setter L149-152 (compare-then-write); `export type AquarelleColorMode = 'photo' | 'spray' | 'auto' | 'normal';` L163; `export function aquarelleColorMode(): AquarelleColorMode` L165-169 (`peek` reads, precedence reveal > spray > auto > normal); `AutoColorAccordionId` L172; `cycleAquarelleColorMode` L204-220. No `aquarelleColorModeFrom` exists yet.
- `app/src/components/physic-paint/view/aquarellePhotoSource.ts`: imports L32-35 (`@efxlab/efx-watercolor/payload` type, `PhotoReferenceTrack` type, `getDocument` from '../../../stores/efxPaintStore', `physicPaintStore` from '../../../stores/physicPaintStore'); `photoReferencePlacement` L42-65; `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)` L74-86 (fail-closed: null on non-finite / non-positive projectWidth, missing document or `photoReference` track, or null `getReferenceSourceFrameVerdict`); `photoPrintBasePlacements` L96-100; `photoRevealFollowOpacityPercent` L107-115. It does NOT yet import `listPhotoObjectRows` or `AutoColorSource`.
- `app/src/components/physic-paint/view/aquarellePhotoDesignation.ts`: imports L15-20 (`signal` from '@preact/signals'; `AquarellePhotoEvent` type; `aquarelleStrokesRevision`, `getAquarellePhotoEventsForFrame` from './aquarelleRecordState'); `getColourReferencePhotoEvent` L92-97; `listPhotoObjectRows(playFrame)` L99-108 (`void aquarelleStrokesRevision.value;` + maps `getAquarellePhotoEventsForFrame(playFrame)`). No store imports in the aquarelleRecordState graph (verified — aquarellePhotoSource -> aquarellePhotoDesignation -> aquarelleRecordState imports only `stores/aquarelleBrushCatalog`, no mocked store) — safe for the aquarellePhotoSource.test.ts mocks.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: aquarellePhotoSource import L125 (`import { photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from './view/aquarellePhotoSource';`); aquarellePhotoDesignation import L126-133 (`listPhotoObjectRows` L132); `launchContextRef` L945-946 (`const launchContextRef = useRef<PhysicPaintLaunchContext | null>(launchContext); launchContextRef.current = launchContext;`); `const currentFrame = launchContext?.startFrame ?? 0;` L1411; `const projectCanvasWidth = launchContext?.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH;` L1924; `buildAquarellePickSource` L2914-3001 (photoSourceSampler = `createPhotoPickSampler(..., { includeHiddenReference: true })` when `getColourReferencePhotoEvent(currentFrame) === null`); press seam `handleAquarelleAutoColorSample` L3049+ — the effective-source ternary at L3068-3073 (`// quick 261218-vgz …` comment L3068-3069; `const requestedSource = aquarelleAutoColorSource.peek();` L3070; `const effectiveSource = requestedSource === 'photo' && listPhotoObjectRows(currentFrame).length === 0` L3071; `? 'canvas'` L3072; `: requestedSource;` L3073), deps L3095; move seam `handleAquarelleAutoColorMoveSample` L3105+ — the identical ternary at L3118-3121 (`const requestedSource = aquarelleAutoColorSource.peek();` L3118; `const effectiveSource = requestedSource === 'photo' && listPhotoObjectRows(currentFrame).length === 0` L3119; `? 'canvas'` L3120; `: requestedSource;` L3121), deps `[isPlaying, currentFrame]` L3190; `handleToggleAquarellePicker` L3208 (the seam-slice end marker used by the tests); `autoColorPhotoAvailable` L8234-8237 (comment L8234-8236, `const autoColorPhotoAvailable = listPhotoObjectRows(currentFrame).length > 0;` L8237); `photoRevealFollowOpacity` IIFE L8242-8249 (void reads `void efxPaintVersion.value;` L8243 + `void aquarelleStrokesRevision.value;` L8244, then `resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth)` L8246); toolRail memo L8261 (deps include `autoColorPhotoAvailable`, `photoRevealFollowOpacity`) + `photoSourceAvailable: autoColorPhotoAvailable,` L8267; rightPanel memo L8537 (deps include `launchContext?.layerId`, `efxPaintVersion.value`, `aquarelleStrokesRevision.value`, `projectCanvasWidth`, `autoColorPhotoAvailable`, `photoRevealFollowOpacity`); `photoTipsPhotoAvailable` block inside the factory L8552-8558 (`listPhotoObjectRows(currentFrame).length > 0 ||` L8553, `launchContext?.layerId !== undefined &&` L8554, `resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) !== null);` L8555, guarded compare-then-write L8556-8558); `photoSourceAvailable: autoColorPhotoAvailable,` L8630; `listPhotoObjectRows` stays used at L8553, L13802, L13986.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` (NO change): `autoColorSprayDisabled` L80-88; `AutoColorPanel` L90-167 (`photoSourceAvailable = true` default; `effectiveSource = photoSourceAvailable ? source : 'canvas'`; Photo button `unavailable = value === 'photo' && !photoSourceAvailable`, title `'No photo script on this key'` vs `'Sample the photo only'`, `disabled={disabled || unavailable}`). The prop threads unchanged: toolRail L272/357 -> PhysicsPaintAutoColorMenu L203 -> AutoColorPanel L92/130; RightPanelColorModesTab L124 -> PhysicsPaintRightPanel L555 -> PhysicsPaintDetachedTabModal L344.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`: imports L38-117 — NO '@preact/signals' import yet; './aquarelleAutoColor' import L92-100 (`aquarelleColorMode, aquarelleDabBrushEnabled, aquarellePhotoSprayEnabled, setAquarelleAutoColorEnabled, setAquarelleDabBrushEnabled, setAquarellePhotoRevealEnabled, setAquarellePhotoSprayEnabled` — no `aquarellePhotoRevealEnabled`); preact/hooks mock L135-145 (`useRef: (initial) => ({ current: initial })`, `useEffect: () => {}`); `materialize` L158-177; `walk` L179-189; `textContent` L191-218; `renderPanel` L220-222; `findTestId` L440-442; `beforeEach` L390-433 — resets `setAquarelleAutoColorEnabled(false)` L419, `setAquarellePhotoSprayEnabled(false)` L420, `setAquarellePhotoRevealEnabled(false)` L421, `setAquarelleDabBrushEnabled(false)` L422, `prefsBridge.save.mockReset()` L423, `aquarellePhotoTips.value = { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }` L424-430; the dab describe `quick 261230-llr — the Paint-tab Dab brush group` L1838-1988 (`dabGroupRaw` L1839-1843, `dabSliders` L1845-1853 — raw GlobalSlider vnodes filtered on numeric `props.value` + function `props.onChange`, `sliderByLabel` L1855-1859, `dragSlider` L1861-1863; the click test L1895-1911 calls `setAquarellePhotoSprayEnabled(true)` at L1897 then clicks the switch; sliders-with-toggle-ON test L1913-1942; visibility matrix L1944-1974; photo-free source pin L1976-1987).
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts`: `aquarelleColorMode` imported L29; `aquarellePhotoRevealEnabled` describe L312 (color mode asserts L342-398); `aquarellePhotoSprayEnabled` describe L613 (precedence test L638-645); `aquarelleDabBrushEnabled` describe L755-858.
- `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts`: hoisted state L17-21 (`document`, `referenceVerdict`, `verdictCalls`); mocks L23-34 (`../../../stores/efxPaintStore` -> `{ getDocument }`; `../../../stores/physicPaintStore` -> `{ physicPaintStore: { getReferenceSourceFrameVerdict } }`); imports L38-43; `makeTrack` L45-62; `makeVerdict` L64-66; beforeEach/afterEach L68-78.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`: `const studio = readFileSync(... './PhysicsPaintStudio.tsx')` L29; `countOccurrences` L1002; threading pins L2546-2593 (`photoSourceAvailable: autoColorPhotoAvailable,` L2552/L2579, deps L2557/L2574 — untouched, stay green); `section(source, startMarker, endMarker)` helper L4065 (in scope at L4248); the vgz UAT round 7 test L4248-4262 (`const autoColorPhotoAvailable = listPhotoObjectRows(currentFrame).length > 0;` pin L4250; `autoColorSlice = section(studio, 'const handleAquarelleAutoColorSample = useCallback(', 'const handleToggleAquarellePicker = useCallback(')` L4252-4256 — covers BOTH seams; old condition pin L4257; `? 'canvas'` pin L4258; `source: effectiveSource,` pin L4259; `photoSourceAvailable: autoColorPhotoAvailable,` pin L4261); fu7 photo-spray pins L10877-10903 (`photoTipsPhotoAvailable` strings L10884-10887, guarded echo L10892-10893, deps L10901-10902 — untouched, stay green); photo-free pins L10905-10922 (globals panel no `photoTipsPhotoAvailable` — untouched).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts`: Photo-button test L572-594 (`setAquarelleAutoColorEnabled(true)`, `setAquarelleAutoColorGridPx(4)`, `setAquarelleAutoColorSource('photo')`, `setAquarelleAutoColorMenuOpen(true)`; `collect(PhysicsPaintAutoColorMenu({ disabled: false, photoSourceAvailable: false }))` -> Photo disabled + title 'No photo script on this key' L577-583; `photoSourceAvailable: true` -> Photo enabled + aria-pressed true + title 'Sample the photo only' L588-593).
- `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` L392-439 and `PhysicsPaintToolRail.test.ts` L348-361 forward `photoSourceAvailable` — unchanged, stay green.
- Skill docs: `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` colour-modes section L9-44, reference-photo availability paragraph L66-74, Dab brush section L270+, Paint-tab UI bullet L373-390; `.claude/skills/efx-paint-auto-color/SKILL.md` description L3, Auto-color Photo source section L36-70, panel section L316-330; `.claude/skills/efx-paint-solid-bristle/SKILL.md` description L3; `.claude/skills/efx-studio-paint/SKILL.md` description L3.

Key conventions:
- Preact + @preact/signals (efx-preact-reactivity): narrow `.value` reads in render bodies, `.peek()` in handlers/setters, compare-then-write setters, no `useState`, no render-body signal writes. In the panel, the three mode `.value` reads happen once in the render body and feed the pure `aquarelleColorModeFrom` — never call `aquarelleColorMode()` there (it peeks and would not subscribe/re-render). A guard-echo style compare-then-write is not needed here (display-only).
- pnpm from the repo root only: `pnpm --dir app exec vitest run <files>`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir packages/efx-watercolor run build|check`, `pnpm --dir packages/efx-watercolor exec vitest run`. NEVER watch mode. Do NOT run the dev server — the artist runs the app. Never push.
- tsconfig `noUnusedLocals` / `noUnusedParameters` — no dead imports.
- UI copy mixed case only (no ALL-CAPS; no CSS text-transform). Exact settled titles: 'Photo spray — the spray uses the dab with photo colour' and 'Photo reveal — the photo print does not use the dab'.
- Source-text pin tests read files via `readFileSync(fileURLToPath(new URL(...)))`; `countOccurrences` counts literal substrings INCLUDING comments — never write a pinned call form (e.g. the helper name followed by an opening parenthesis) inside a comment in `PhysicsPaintStudio.tsx`.
- `listPhotoObjectRows(frame)` reads `aquarelleStrokesRevision.value` (a signal read); the reference verdict (`getDocument` + `getReferenceSourceFrameVerdict`) is NOT a signal — the render-body `void efxPaintVersion.value` read in the `photoRevealFollowOpacity` IIFE is what re-renders the Studio on reference edits and re-evaluates the availability line. Keep that IIFE and the memo dep arrays untouched.
- Tolerated pre-existing app test failures (leave alone; fix any NEW failure in a file this quick touched; do not touch unrelated failures): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (x8, `scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `src/lib/physicPaintBridge.test.ts` 20 s timeout under full-suite load.
- `packages/efx-watercolor` stays byte-identical (sources, probes, baselines) — `git status --porcelain packages/efx-watercolor` must be empty; every existing baseline digest unchanged.
- Use the Write/Edit tools — never heredocs.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Lock the Paint-tab Dab brush group in Photo spray / Photo reveal — the ONE pure precedence helper + the panel native disabled + title + tests (rcz-01)</name>
  <files>
    app/src/components/physic-paint/view/aquarelleAutoColor.ts
    app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  </files>
  <behavior>
    - RED first: the new tests (C + D) fail before the implementation (the helper, the `title` prop and the lock do not exist yet).
    - `aquarelleColorModeFrom(reveal, spray, auto)` (new export of `aquarelleAutoColor.ts`) is the ONE precedence law: reveal -> 'photo'; else spray -> 'spray'; else auto -> 'auto'; else 'normal'. The 8-combination table: (false,false,false) 'normal'; (false,false,true) 'auto'; (false,true,false) 'spray'; (false,true,true) 'spray'; (true,false,false) (true,false,true) (true,true,false) (true,true,true) all 'photo'. `aquarelleColorMode()` delegates to it (peek reads) — behavior byte-identical for every state.
    - Photo spray (spray ON) or Photo reveal (reveal ON): the `aquarelle-dab-brush-toggle` switch is native disabled (materialized button `props.disabled === true`; raw GlobalSwitch vnode `props.disabled === true`) and its row wrapper carries the title 'Photo spray — the spray uses the dab with photo colour' (spray) / 'Photo reveal — the photo print does not use the dab' (reveal); the five slider rows are native disabled (raw GlobalSlider `props.disabled === true`) with the same title; the group subtree carries exactly 6 titled nodes (1 switch row + 5 slider rows), all the same string.
    - Solid color (all modes OFF) and Auto color (auto ON, reveal/spray OFF): the toggle is NOT locked (`disabled === false`), the six row wrappers carry NO title (`title === undefined`), and the five sliders still follow the toggle (`disabled === !dabBrushOn`).
    - The lock never writes the dab state: `aquarelleDabBrushEnabled.value` and the five `aquarellePhotoTips` values are unchanged across entering and leaving spray/reveal; leaving the mode re-enables the group with its remembered toggle + values.
    - The panel re-renders on a colour-mode change: the three mode signals are subscribed through narrow `.value` reads — an `effect()` around `renderPanel()` runs once per real mode write (1 initial; 2 after spray ON from normal; still 2 on a repeated ON; 3 after spray OFF; 4 after auto ON; 5 after reveal ON), and the re-rendered tree flips the lock (disabled/title).
    - Every existing panel behavior is unchanged (hidden on the default context, the visibility matrix, the five slider writes, the photo-free source pin).
  </behavior>
  <precondition>
    `git rev-parse --short HEAD` is 3a7906567 and the working tree is clean (`git status --porcelain` empty) — the spec anchors were verified against this commit.
  </precondition>
  <action>
    RED first: extend the tests (C + D below) and run `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — the new assertions must FAIL (the helper, the title prop and the lock do not exist yet).

    Then implement (every edit lands with its test updates in the same task):
    A. `app/src/components/physic-paint/view/aquarelleAutoColor.ts`:
       1. Add the pure precedence helper beside `aquarelleColorMode` (L163-169): `export function aquarelleColorModeFrom(reveal: boolean, spray: boolean, auto: boolean): AquarelleColorMode { if (reveal) return 'photo'; if (spray) return 'spray'; return auto ? 'auto' : 'normal'; }` with a doc comment (quick 261230-rcz: the ONE colour-mode precedence as a pure boolean fold, so a render body can subscribe to the three mode signals with narrow `.value` reads and still derive the mode through the one law).
       2. `aquarelleColorMode()` (L165-169) delegates: `return aquarelleColorModeFrom(aquarellePhotoRevealEnabled.peek(), aquarellePhotoSprayEnabled.peek(), aquarelleAutoColorEnabled.peek());` — update its doc comment (four modes, delegated to `aquarelleColorModeFrom`). Behavior byte-identical.
       3. Do NOT touch the setters, `cycleAquarelleColorMode`, the dab toggle block or `persistAquarelleAutoColor`.
    B. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`:
       1. Import L89 becomes `import { aquarelleAutoColorEnabled, aquarelleColorModeFrom, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled, aquarellePhotoSprayEnabled, setAquarelleDabBrushEnabled } from './aquarelleAutoColor';`.
       2. `GlobalSlider` (L115-151): add `title?: string;` to the props type and `title={props.title}` on the root `<div class="physics-paint-option-row aquarelle-param-row">` (L137) — `SliderStepper` has no title prop, the row wrapper carries it.
       3. `GlobalSwitch` (L153-178): add `title?: string;` to the props type and `title={props.title}` on the root row div (L161).
       4. Render-body narrow reads, right after `dabBrushVisible` (L199-201):
          - `const dabColorMode = aquarelleColorModeFrom(aquarellePhotoRevealEnabled.value, aquarellePhotoSprayEnabled.value, aquarelleAutoColorEnabled.value);`
          - `const dabModeLocked = dabColorMode === 'photo' || dabColorMode === 'spray';`
          - `const dabModeLockedTitle = dabColorMode === 'spray' ? 'Photo spray — the spray uses the dab with photo colour' : dabColorMode === 'photo' ? 'Photo reveal — the photo print does not use the dab' : undefined;`
          with a keyword comment (quick 261230-rcz: the dab group locks in Photo spray / Photo reveal; narrow reads of the three mode signals so a mode change re-renders the group; the precedence stays ONE law in `aquarelleColorModeFrom`; never call `aquarelleColorMode()` here — it peeks).
       5. In the dab group (L629-685): the `GlobalSwitch` (L638-643) gains `disabled={dabModeLocked}` and `title={dabModeLockedTitle}`; each of the five `GlobalSlider`s (L644-683) changes to `disabled={!dabBrushOn || dabModeLocked}` and gains `title={dabModeLockedTitle}`. Update the group comment (L629-634) to add the quick 261230-rcz lock law (display-only: the toggle + five values are never written; leaving the mode re-enables with the remembered state; the spray owns the dab and the photo print does not use it).
       6. Do NOT read `aquarellePhotoTipsAvailable` (photo-free pin stays), do NOT touch the dab gate / seams, the `setAquarellePhotoTips` writes, the Grain block, or the groups map.
    C. `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts`: add `aquarelleColorModeFrom` to the L27-31 import and a new describe `quick 261230-rcz — aquarelleColorModeFrom (the ONE colour-mode precedence)`: the 8-combination table above, and a delegation check that `aquarelleColorMode()` equals `aquarelleColorModeFrom(aquarellePhotoRevealEnabled.peek(), aquarellePhotoSprayEnabled.peek(), aquarelleAutoColorEnabled.peek())` in the normal, auto, spray and reveal states.
    D. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`:
       1. Add `import { effect } from '@preact/signals';` at the top (the file has no '@preact/signals' import yet).
       2. In the `quick 261230-llr — the Paint-tab Dab brush group` describe (L1838-1988) add two helpers beside `dabGroupRaw`: `dabToggleRaw(): TestVNode | undefined` — the raw GlobalSwitch vnode inside `dabGroupRaw()` with `props.testId === 'aquarelle-dab-brush-toggle'`; `groupTitles(tree: TestVNode): string[]` — walk the MATERIALIZED group (`findTestId(tree, 'aquarelle-param-group-dabBrush')`), collect every string `props.title`.
       3. Update the existing test L1895-1911 (`clicking the switch flips the independent toggle…`): remove `setAquarellePhotoSprayEnabled(true);` (L1897) and the two spray assertions (spray now locks the group); keep the click -> ON, the no-persist `prefsBridge.save` check, the re-render aria-checked 'true' and the second click -> OFF, in normal mode (`aquarelleColorMode()` asserted 'normal').
       4. Add the new tests (shapes in `<behavior>`):
          - `locks the group and the five sliders in Photo spray with the title, keeping the remembered state`: tip 'bristle-round'; `setAquarelleDabBrushEnabled(true)`; `setAquarellePhotoTips({ count: 7 })`; `setAquarellePhotoSprayEnabled(true)`; render — `dabToggleRaw()!.props?.title` and every `dabSliders()` node `props?.title` equal `'Photo spray — the spray uses the dab with photo colour'`, `groupTitles(tree).length === 6` and every entry equals that string, materialized toggle `props?.disabled === true`, every `dabSliders()` node `props?.disabled === true`, raw toggle `props?.disabled === true`; `aquarelleDabBrushEnabled.value === true` and `aquarellePhotoTips.value.count === 7` (nothing written); then `setAquarellePhotoSprayEnabled(false)` — re-render: toggle `props?.disabled === false`, `groupTitles(tree)` empty, the five sliders `props?.disabled === false`, toggle still ON and count still 7.
          - `locks the group in Photo reveal with its own title and re-enables on leaving`: the same shape with `setAquarellePhotoRevealEnabled(true)` and `'Photo reveal — the photo print does not use the dab'`.
          - `stays interactive with no title in Solid color and Auto color`: normal — toggle `props?.disabled === false`, `groupTitles(tree)` empty; `setAquarelleAutoColorEnabled(true)` — same (`aquarelleColorMode()` 'auto'), sliders follow `!dabBrushOn` only.
          - `subscribes to the three colour-mode signals so a mode change re-renders the panel`: `let runs = 0; let tree: TestVNode | undefined; const dispose = effect(() => { tree = renderPanel(); runs += 1; });` (try/finally dispose) with tip 'bristle-round' — initial `runs` 1; `setAquarellePhotoSprayEnabled(true)` -> 2 and `findTestId(tree!, 'aquarelle-dab-brush-toggle')!.props?.['disabled'] === true`; a repeated `setAquarellePhotoSprayEnabled(true)` -> still 2 (compare-then-write); `setAquarellePhotoSprayEnabled(false)` -> 3; `setAquarelleAutoColorEnabled(true)` -> 4 and the toggle `disabled === false`; `setAquarellePhotoRevealEnabled(true)` -> 5 and `disabled === true` with the reveal title present.
       5. Re-run the whole file — every existing suite stays green (the default fixture has no mode ON, so the group is unlocked and the existing `disabled` expectations are untouched; the beforeEach already resets the three modes + the toggle).
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/AquarelleParamsPanel.test.tsx && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    `aquarelleColorModeFrom` is the ONE colour-mode precedence law (`aquarelleColorMode()` delegates); the Paint-tab dab group is native-disabled (toggle + five sliders) with the exact spray/reveal titles in Photo spray / Photo reveal, interactive with no title in Solid color and Auto color, the dab state untouched across the lock, and the panel re-renders on a mode change (the three mode signals subscribed); the new + existing tests pass and tsc --noEmit is clean.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Auto-color Photo source availability from the document Photo Reference — ONE shared helper + the two seams' effective source + tests (rcz-02)</name>
  <files>
    app/src/components/physic-paint/view/aquarellePhotoSource.ts
    app/src/components/physic-paint/view/aquarellePhotoSource.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
  </files>
  <behavior>
    - RED first: the new tests (C + D + E) fail before the implementation (the helpers and the Studio wiring do not exist yet).
    - `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` (new export of `view/aquarellePhotoSource.ts`) is true when `listPhotoObjectRows(frame).length > 0` (a painted photo placement) OR when `layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null` (a frame-resolved document Photo Reference); it calls `listPhotoObjectRows` with the frame.
    - Fail-closed: no placement + no document / no verdict / no layerId / an invalid projectWidth (0, negative, non-finite) -> false. A painted placement answers true even when the reference cannot resolve (invalid width, missing layer).
    - `effectiveAutoColorSource(requested, photoAvailable)` (new export): `('photo', true) -> 'photo'`; `('photo', false) -> 'canvas'`; `('canvas', true) -> 'canvas'`; `('canvas', false) -> 'canvas'`.
    - `PhysicsPaintStudio.tsx`: `const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);` (render body); the two seams compute `effectiveAutoColorSource(requestedSource, autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth))`; `autoColorPhotoSourceAvailable(` appears exactly 3 times and `effectiveAutoColorSource(` exactly 2 times in the file; `listPhotoObjectRows(` count is 0 inside the Auto-color seam slice (it stays in `photoTipsPhotoAvailable` untouched); `source: effectiveSource,` still reaches `sampleAquarelleStackColorGrid` in both seams.
    - The availability flows unchanged through `photoSourceAvailable: autoColorPhotoAvailable,` (toolRail bundle + rightPanel factory) to the `AutoColorPanel` Photo button: enabled with title 'Sample the photo only' when true, greyed with title 'No photo script on this key' when false.
    - No sampler change: `buildAquarellePickSource` stays byte-identical (`createPhotoPickSampler(..., { includeHiddenReference: true })` when `getColourReferencePhotoEvent(currentFrame) === null`); the `photoTipsPhotoAvailable` block and the memo dep arrays stay unchanged (`efxPaintVersion.value` + `aquarelleStrokesRevision.value` are already read; `autoColorPhotoAvailable` is already a dep of both memos).
  </behavior>
  <action>
    RED first: extend the tests (C + D + E below) and run `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoSource.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` — the new assertions must FAIL (the helpers and the Studio wiring do not exist yet).

    Then implement (every edit lands with its test updates in the same task):
    A. `app/src/components/physic-paint/view/aquarellePhotoSource.ts`:
       1. Header comment: add a quick 261230-rcz paragraph — the Auto-color Photo source availability mirrors the Photo spray availability (a painted placement OR a frame-resolved Photo Reference); the ONE helper shared by the render-body boolean and the two Auto-color seams; the sampler is unchanged.
       2. Imports: add `import type { AutoColorSource } from '../../../lib/paintPreferences';` (type-only — erased at runtime) and `import { listPhotoObjectRows } from './aquarellePhotoDesignation';`.
       3. After `resolvePhotoReferencePlacementAt` (L74-86) add two exports with doc comments:
          - `export function autoColorPhotoSourceAvailable(frame: number, layerId: string | undefined, projectWidth: number): boolean { return listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null); }` — comment: quick 261230-rcz, the Auto-color Photo source availability mirrors the Photo spray availability, fail-closed (no placement + no resolved reference -> false; a reference without a frame verdict stays unavailable).
          - `export function effectiveAutoColorSource(requested: AutoColorSource, photoAvailable: boolean): AutoColorSource { return requested === 'photo' && !photoAvailable ? 'canvas' : requested; }` — comment: quick 261230-rcz, the ONE effective-source law shared by the press seam and the move seam; a requested 'photo' source downgrades to 'canvas' only when the key has no photo source.
       4. Do NOT touch `resolvePhotoReferencePlacementAt`, `photoReferencePlacement`, `photoPrintBasePlacements`, `photoRevealFollowOpacityPercent`.
    B. `app/src/components/physic-paint/PhysicsPaintStudio.tsx`:
       1. Import L125 becomes `import { autoColorPhotoSourceAvailable, effectiveAutoColorSource, photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from './view/aquarellePhotoSource';`. Keep the `listPhotoObjectRows` import (L126-133) — still used at L8553, L13802, L13986.
       2. Press seam (L3068-3073): replace the comment + ternary with `// quick 261230-rcz: the effective source mirrors the Photo spray availability — a painted placement OR a frame-resolved Photo Reference; without one the requested Photo source downgrades to Canvas.` then `const requestedSource = aquarelleAutoColorSource.peek();` and `const effectiveSource = effectiveAutoColorSource(\n      requestedSource,\n      autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth),\n    );`. Keep the rest of the handler body and its dep array unchanged.
       3. Move seam (L3118-3121): the identical replacement (same wrapped call). Keep the rest of the handler and `[isPlaying, currentFrame]` unchanged.
       4. Render body (L8234-8237): replace the comment + line with a quick 261230-rcz comment (the Auto-color availability mirrors the Photo spray availability — a painted placement OR a frame-resolved Photo Reference; the memo deps below already carry `autoColorPhotoAvailable` and the render body already voids `efxPaintVersion.value` + `aquarelleStrokesRevision.value`) and `const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);`.
       5. Do NOT change: the `photoRevealFollowOpacity` IIFE (L8242-8249), the toolRail / rightPanel memo dep arrays (L8261, L8537) and their `photoSourceAvailable: autoColorPhotoAvailable,` entries (L8267, L8630), the `photoTipsPhotoAvailable` block (L8552-8558), `buildAquarellePickSource` (L2914-3001), the Auto-color sampling grids / merge.
       6. Comments in this file must never write the pinned call forms (helper name followed by `(`) — `countOccurrences` counts comments.
    C. `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts`:
       1. Add `photoRows: [] as unknown[]` and `photoRowFrames: [] as number[]` to the `vi.hoisted` state (reset them in beforeEach and afterEach).
       2. Add the module mock `vi.mock('./aquarellePhotoDesignation', () => ({ listPhotoObjectRows: (frame: number) => { state.photoRowFrames.push(frame); return state.photoRows; } }));`.
       3. Import `autoColorPhotoSourceAvailable, effectiveAutoColorSource` and add a describe `autoColorPhotoSourceAvailable + effectiveAutoColorSource (quick 261230-rcz)` with the matrix in `<behavior>`: placement only (`state.photoRows = [{ photoId: 1 }]`) -> true and `state.photoRowFrames` `[5]`; reference only (`state.document = { photoReference: makeTrack() }` + `state.referenceVerdict = makeVerdict()`) -> true with layerId 'layer-1'; neither -> false; verdict null -> false; layerId undefined -> false; invalid projectWidth (0, -5, NaN) -> false; placement true even with invalid width + undefined layer; the four `effectiveAutoColorSource` pairs.
    D. `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`:
       1. Update the test at L4248-4262 (rename to `quick 261218-vgz UAT round 7 + quick 261230-rcz: the Photo source availability mirrors Photo spray and a key without a photo source defaults Auto-color to Canvas`): replace the L4250 pin with `expect(studio).toContain('const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);');`; in the `autoColorSlice` (L4252-4256) replace the old condition + `? 'canvas'` pins with `expect(countOccurrences(autoColorSlice, 'effectiveAutoColorSource(')).toBe(2);`, `expect(countOccurrences(autoColorSlice, 'autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth),')).toBe(2);`, `expect(countOccurrences(autoColorSlice, 'listPhotoObjectRows(')).toBe(0);`, keep `expect(autoColorSlice).toContain('source: effectiveSource,');`, keep `expect(studio).toContain('photoSourceAvailable: autoColorPhotoAvailable,');`; add `expect(countOccurrences(studio, 'autoColorPhotoSourceAvailable(')).toBe(3);` and `expect(countOccurrences(studio, 'effectiveAutoColorSource(')).toBe(2);`.
       2. Leave the fu7 photo-spray pins (L10877-10903) and the photo-free pins (L10905-10922) untouched — they stay green.
       3. Leave the threading pins at L2546-2593 untouched — they stay green.
    E. `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts`: add one test in the describe that hosts the L572 Photo-button test — `quick 261230-rcz: the Photo source enables on a reference-only key (photoSourceAvailable true)`: with `setAquarelleAutoColorEnabled(true); setAquarelleAutoColorGridPx(4); setAquarelleAutoColorSource('photo'); setAquarelleAutoColorMenuOpen(true);` collect `PhysicsPaintAutoColorMenu({ disabled: false, photoSourceAvailable: true })` and assert the Photo button `disabled === false`, `aria-pressed === true`, title `'Sample the photo only'` (the availability helper's true now flows here as `photoSourceAvailable`).
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoSource.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    `autoColorPhotoSourceAvailable` is the ONE Auto-color Photo availability law (painted placement OR frame-resolved Photo Reference, fail-closed); `effectiveAutoColorSource` is the ONE seam downgrade law; the render-body `autoColorPhotoAvailable` and both sampling seams read them (3 helper calls, 0 `listPhotoObjectRows` in the seams); the Photo button enables on a reference-only key through the existing `photoSourceAvailable` prop; the sampler and memo deps are unchanged; the tests pass and tsc --noEmit is clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Skill docs to the two new laws, the full gate chain (app + package identity) and the rcz SUMMARY with the live-UAT rows PENDING (rcz-03)</name>
  <files>
    .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    .claude/skills/efx-paint-solid-bristle/SKILL.md
    .claude/skills/efx-paint-auto-color/SKILL.md
    .claude/skills/efx-studio-paint/SKILL.md
    .planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md
  </files>
  <action>
    A. `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md`:
       - The colour-modes section (L9-44): add the quick 261230-rcz lock law — the Paint-tab Dab brush group is native-disabled in Photo spray and Photo reveal (the spray drives the dab itself; the photo print does not use it); the panel reads the three mode signals (`aquarellePhotoRevealEnabled.value`, `aquarellePhotoSprayEnabled.value`, `aquarelleAutoColorEnabled.value`) with narrow reads and derives the mode through the ONE precedence `aquarelleColorModeFrom(reveal, spray, auto)`; the switch and the five sliders carry `disabled` + a row-wrapper `title` ('Photo spray — the spray uses the dab with photo colour' / 'Photo reveal — the photo print does not use the dab'); no standing warning line; the toggle + the five `aquarellePhotoTips` values are never written by the lock (leaving the mode re-enables the group with its remembered state); the three seams' dab gate stays normal|auto only.
       - The reference-photo availability paragraph (L66-74): append the quick 261230-rcz Auto-color mirror — `autoColorPhotoSourceAvailable(frame, layerId, projectWidth)` in `view/aquarellePhotoSource.ts` (`listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) !== null)`, fail-closed) is shared by the render-body `autoColorPhotoAvailable` (-> `photoSourceAvailable` -> the AutoColorPanel Photo button) and the two sampling seams via `effectiveAutoColorSource(requested, photoAvailable)` ('photo' downgrades to 'canvas' only when no photo source exists); the sampler is unchanged; a reference-only key now enables the Photo source.
       - The Dab brush Paint-tab UI bullet (L373-390): add the `title` prop on `GlobalSlider` / `GlobalSwitch` applied to the row wrapper div and the locked wiring (`disabled={dabModeLocked}` on the switch, `disabled={!dabBrushOn || dabModeLocked}` on the five sliders, `title={dabModeLockedTitle}`).
    B. `.claude/skills/efx-paint-solid-bristle/SKILL.md`: description keywords — add "Paint-tab dab group locked in Photo spray / Photo reveal (native disabled + title, aquarelleColorModeFrom, dabModeLocked)".
    C. `.claude/skills/efx-paint-auto-color/SKILL.md`: description keywords — add `autoColorPhotoSourceAvailable`, `effectiveAutoColorSource`, "Photo source availability mirrors Photo spray (painted placement OR frame-resolved Photo Reference)", "reference-only Auto-color Photo source", `aquarelleColorModeFrom`, "dab group locked in Photo spray / Photo reveal". In the Auto-color Photo source section (L36-70): add the availability paragraph (the mirror law + the two seams' helper + the unchanged sampler + the memo deps unchanged). In the panel section (L316-330): note the Photo button enables on a reference-only key; add one paragraph on the Paint-tab dab group lock, pointing to photo-tips.md.
    D. `.claude/skills/efx-studio-paint/SKILL.md`: router keywords — add `autoColorPhotoSourceAvailable`, `effectiveAutoColorSource`, "Auto-color Photo source from the document Photo Reference", `aquarelleColorModeFrom`, "dab group locked in spray/reveal".
    E. Full gate chain from the repo root, in order: `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` (green except the tolerated pre-existing failures — fix any NEW failure in a file this quick touched; do not touch unrelated failures); package identity: `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run`; identity: `git status --porcelain packages/efx-watercolor` must be EMPTY (no package source, probe or baseline edit — every existing baseline digest byte-identical); then `git status` to list the app + skill + planning edits only.
    F. Write `.planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md` in English: status, requirements rcz-01..rcz-03 with evidence for each, the files modified, the gate results verbatim, the decisions (the ONE `aquarelleColorModeFrom` precedence; the lock is display-only — state untouched; the exact titles; `GlobalSlider` / `GlobalSwitch` title on the row wrapper; `autoColorPhotoSourceAvailable` + `effectiveAutoColorSource` in aquarellePhotoSource.ts; render-body `launchContext?.layerId` vs seams `launchContextRef.current?.layerId`; memo deps unchanged with the rationale (render body voids `efxPaintVersion.value` + `aquarelleStrokesRevision.value`; `autoColorPhotoAvailable` already a dep of both memos); sampler unchanged; `photoTipsPhotoAvailable` untouched), and an "Artist live-UAT — PENDING" section with the spec acceptance rows 1-7 verbatim, each marked PENDING (automated-ready until the artist's live check):
       - 1 | Photo spray mode ON (with a photo on the key), open the Paint tab | the Dab brush group is disabled (toggle + five sliders), the title explains the spray uses the dab; the spray paints photo-coloured tips; switching back to Solid color re-enables the group with its remembered toggle/values
       - 2 | Photo reveal mode ON | the Dab brush group is disabled; leaving reveal re-enables it with its remembered state
       - 3 | Solid color or Auto color | the Dab brush group is interactive as today (dab scatter with the palette / click colour)
       - 4 | Document Photo Reference on the key, NO painted placement; Auto color ON, source Photo | the Photo button is enabled; the stroke samples the reference photo's colours (source Photo); the grid 2/4/16 and continuous Re-sample follow it
       - 5 | A painted photo placement (no reference) | the Photo source works as today
       - 6 | Neither placement nor reference | the Photo button stays greyed, Canvas is the default (unchanged)
       - 7 | Photo spray, photo reveal, dab strokes, records | unchanged — every existing record and baseline byte-identical
    Then run `git status` and report the changed files (do not commit unless the orchestrator asks).
  </action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && test -z "$(git status --porcelain packages/efx-watercolor)" && bash -c 'out=$(pnpm --dir app exec vitest run 2>&1 || true); printf "%s\n" "$out" | grep -q "Test Files" || { printf "%s\n" "app vitest did not run"; exit 1; }; fail=$(printf "%s\n" "$out" | grep -E "^ FAIL " | grep -vE "PhysicsPaintReferenceGhost|projectIoFailureDialog|PhysicsPaintLoopClipRail|physicPaintBridge" || true); if [ -n "$fail" ]; then printf "%s\n" "$fail"; exit 1; fi; printf "%s\n" "$out" | tail -4'</automated>
  </verify>
  <done>
    The four skill docs describe the two new laws; app tsc clean and the full app vitest run green except the tolerated pre-existing failures (no NEW failure in any file this quick touched); package build/check/vitest green and `git status --porcelain packages/efx-watercolor` empty (package, probes and baselines untouched); `261230-rcz-SUMMARY.md` exists with rcz-01..rcz-03 evidence and the spec acceptance rows 1-7 verbatim marked PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| colour-mode signals -> Paint-tab dab group | the group's lock is derived from the three mode signals through ONE precedence law; the lock is display-only — it must never write the toggle or the five `aquarellePhotoTips` values (the per-response state is untouched) |
| Photo source availability authority -> Auto-color sampler seams + Photo button | ONE fail-closed helper (`autoColorPhotoSourceAvailable`) feeds the render-body availability and both sampling seams (`effectiveAutoColorSource`); the sampler itself is untouched |
| package / records | no payload / codec / Roto / AQTL / record change; `packages/efx-watercolor` (sources, probes, baselines) byte-identical; no new dependency |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-rcz-01 | Tampering | dab group lock (`AquarelleGlobalsPanel.tsx` + `aquarelleColorModeFrom`) | low | mitigate | the lock is display-only: `disabled` + row-wrapper `title` derived from the three mode signals (narrow `.value` reads through the ONE precedence in `aquarelleColorModeFrom`); the toggle and the five `aquarellePhotoTips` values are never written; pinned by the mode-lock matrix and the `effect()` subscription test; `tsc --noEmit` (noUnusedLocals) catches dead imports |
| T-261230-rcz-02 | Tampering | Auto-color Photo source availability (`aquarellePhotoSource.ts` helpers + the render-body availability + the two seams) | medium | mitigate | ONE fail-closed helper (`listPhotoObjectRows(frame).length > 0 || (layerId !== undefined && resolvePhotoReferencePlacementAt(...) !== null)`), shared by `autoColorPhotoAvailable` and both seams through `effectiveAutoColorSource`; pinned by the helper matrix (aquarellePhotoSource.test.ts) and the Studio source pins (3 helper calls, 0 direct `listPhotoObjectRows(` in the seams); the sampler is unchanged |
| T-261230-rcz-03 | Tampering | residual old availability ternary / title copy | low | mitigate | the old `listPhotoObjectRows(currentFrame).length === 0` seam ternary is removed (count pin 0 in the seam slice); the exact mixed-case titles are pinned in the panel test; no ALL-CAPS copy |
| T-261230-rcz-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependency and no install task in this plan — `package.json`, lockfiles and `Cargo.toml` are untouched; the package-legitimacy gate is not triggered; no edit inside `packages/efx-watercolor` |
</threat_model>

<verification>
- `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/AquarelleParamsPanel.test.tsx` — green (the mode-lock matrix, the subscription test, the precedence table).
- `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoSource.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts` — green (the helper matrix, the seam pins, the Photo button on a reference-only key).
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir app exec vitest run` — green except the tolerated pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` x8, `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `src/lib/physicPaintBridge.test.ts`); no NEW failure.
- `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run` — green (package untouched identity check).
- `git status --porcelain packages/efx-watercolor` — empty (no package source, probe or baseline edit; every existing baseline digest byte-identical).
- `grep -n "aquarelleColorModeFrom\|dabModeLocked" app/src/components/physic-paint/view/aquarelleAutoColor.ts app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` — the pure precedence law and the lock present.
- `grep -n "autoColorPhotoSourceAvailable\|effectiveAutoColorSource" app/src/components/physic-paint/view/aquarellePhotoSource.ts app/src/components/physic-paint/PhysicsPaintStudio.tsx` — the helpers defined and used at the render-body availability + the two seams.
- `grep -n "listPhotoObjectRows(currentFrame).length === 0" app/src/components/physic-paint/PhysicsPaintStudio.tsx` — no hits (the old seam ternary is gone).
- Live UAT (artist, screenshots — no automated UI test): the acceptance rows 1-7 in the SUMMARY (the dab group disabled + titled in Photo spray / Photo reveal with its state remembered; interactive in Solid color / Auto color; the Auto-color Photo source works from a reference-only key; a painted placement works as today; neither -> Photo greyed, Canvas default; every existing record and baseline byte-identical).
</verification>

<success_criteria>
- rcz-01: `aquarelleColorModeFrom` is the ONE colour-mode precedence law (`aquarelleColorMode()` delegates); the Paint-tab dab group is native-disabled (toggle + five sliders) with the exact titles in Photo spray / Photo reveal, interactive with no title in Solid color and Auto color, the dab state untouched, and the panel re-renders on a mode change (the three mode signals subscribed).
- rcz-02: `autoColorPhotoSourceAvailable` (placement OR frame-resolved Photo Reference, fail-closed) and `effectiveAutoColorSource` are the ONE shared laws; `autoColorPhotoAvailable` and both sampling seams read them; `photoSourceAvailable` enables the AutoColorPanel Photo button on a reference-only key; the sampler and memo deps are unchanged.
- rcz-03: the dab gate, the Photo spray / Photo reveal laws, the samplers, the engine, payload / codec / Roto / AQTL, per-response memory and every existing record and baseline are untouched; app tsc clean; full app vitest green except the tolerated pre-existing failures; package build/check/vitest green with `git status --porcelain packages/efx-watercolor` empty; the four skill docs updated; `261230-rcz-SUMMARY.md` written with rcz-01..rcz-03 evidence and the acceptance rows 1-7 verbatim PENDING.
- No new dependency, no persisted key, no payload/codec/Roto/AQTL change, no CSS rule change, no dev server, no watch mode, no edit in `packages/efx-watercolor`.
</success_criteria>

<assumption_delta_decision>
no change — the lock is display-only (no persisted pref, no record change); the availability helper is fail-closed app-side only; the sampler, the memo deps and `packages/efx-watercolor` are untouched; no new dependency.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/261230-rcz-SUMMARY.md` when done
</output>
