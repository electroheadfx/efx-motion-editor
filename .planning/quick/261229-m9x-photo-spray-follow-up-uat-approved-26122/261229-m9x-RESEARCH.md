# Quick 261229-m9x — Photo spray follow-up (fu7): Research

**Researched:** 2026-12-29
**Domain:** efx-watercolor engine + Studio paint (follow-up to quick 261229-fu7, UAT-approved)
**Confidence:** HIGH for anchors (every cited line was read in the working tree this session); MEDIUM for the three assumptions in the Assumptions Log.

## Summary

Fu7 shipped the per-stroke `photoTips` bag (`{ count, spread, sizeJitter }`) + paired `tipColors` series, a Paint-tab "Photo tips" group, a 2-tab Auto-color dropdown (Auto color | Photo reveal), a 3-mode bare-R cycle, and the `photo-tips` probe scene/baseline. This quick reworks it into "Photo spray": a 3rd dropdown tab + 4th colour mode, two new optional bag fields (`rotationJitter`, `opacityJitter`) with presence-gated seeded rng draws, availability widened to include a frame-resolved Photo Reference, a bundled 1_LARGE dab-image default for chip-less spray strokes, and probe/skill-doc updates.

The anchors are all in place and the seams are clean. The three load-bearing laws the planner must encode: (1) new rng draws are **presence-gated** (`!== undefined`), never value-gated, so fu7 bags (fields absent) keep the exact 3-draw order and digests; (2) opacity jitter targets `bristleBodyAlpha` (the GAP-1 paint-opacity share), never `amount`; (3) the dab-image default must set `textureId` on the Engine Brush (via the bridge), otherwise the mask is uploaded unflipped and the gather never mixes it.

**Primary recommendation:** make `aquarelleColorMode()` the ONE spray authority (add `'spray'` + a session-only `aquarellePhotoSprayEnabled` signal in `aquarelleAutoColor.ts`), carry the two optional fields through every `{ count, spread, sizeJitter }` literal with conditional spreads, bump AQTL 17→18 with an in-pair flags byte (no new per-stroke presence byte), inject the bundled mask id (`wc/default-oil-large`) in `resolveStrokeBrush` when the bag is present and no chip resolved, and re-record ONLY `baselines/photo-tips.json` from `run.mjs`.

## Constraints (task + CLAUDE.md)

Task constraints (verbatim): "no backward-compat shims (clean break allowed); signals only (efx-preact-reactivity); vitest run only; never run the dev server."

## Project Constraints (from CLAUDE.md)

- pnpm only (never npm); `app/` is the app dir.
- Vitest `run` only — never watch. Never run the dev server.
- Preact + `@preact/signals` only (no `useState`); consult `efx-preact-reactivity` (compare-then-write setters, narrow signal reads, no render-body signal writes, idempotent).
- UI copy is never uppercase — no `text-transform: uppercase`, no ALL-CAPS source strings ("Photo spray", "Dabs", "Spread", "Size jitter", "Rotation jitter", "Opacity jitter").
- Painting never interrupted (no stalls).
- Watercolor package rebuild after `src` edits: `pnpm --dir packages/efx-watercolor run build` before app gates (dist tests).
- GSD artifacts in English.
- Probe baselines are recorded from `run.mjs` only — never hand-edited.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Colour mode (normal / photo reveal / auto color / photo spray) + R cycle + exclusivity | app signals (`view/aquarelleAutoColor.ts`) | — | module-level signal authority; `aquarelleColorMode()` is the one reader |
| 3-tab dropdown UI + rename + new sliders | app view (`view/PhysicsPaintAutoColorButton.tsx`) | `aquarelleRecordState.ts` setters | component already reads signals directly (`reveal` at :83) |
| Bag schema / validation / fresh clones | package payload (`payload/toStudioStroke.ts`, `payload/codec.ts`) | AQTL codec, Roto schema | fail-closed at every boundary |
| Per-tip rotation / opacity jitter | engine (`playground/Engine.ts` stamp tip loop) | — | seeded rng determinism, live = replay = bake |
| Bundled 1_LARGE mask + manifest | app asset + store (`assets/brush-tips/`, `stores/builtinBrushTips.ts`) | package `brushes/maskRegistry.ts` | per-realm boot registration |
| Dab-image default for chip-less spray strokes | package bridge (`playground/brushBridge.ts` `resolveStrokeBrush`) | — | ONE resolution shared by live / bake / replay (`buildBrushForStroke :302`) |
| Reference-photo availability | app (`view/aquarellePhotoSource.ts` `resolvePhotoReferencePlacementAt`) + Studio rightPanel memo echo | record gate, live config, press seam read the shared signal | echo guarded compare-then-write |

## Standard Stack

No new dependencies; no `package.json` / lockfile changes. Existing tools only: Vitest (`run`), `pnpm --dir packages/efx-watercolor run build`, the medium-engine probe (`packages/efx-watercolor/probe/medium-engine/run.mjs`), and a one-off ImageMagick 7.1.2-24 invocation to derive the mask (see Environment Availability). **Package Legitimacy Audit: not applicable (zero new packages).**

---

## Workstream 1 — Mode rework + rename

### Verified anchors (current state)

- `app/src/components/physic-paint/view/aquarelleAutoColor.ts:98` — `export type AquarelleColorMode = 'photo' | 'auto' | 'normal';`
- `:100-103` — `aquarelleColorMode()`: `if (aquarellePhotoRevealEnabled.peek()) return 'photo'; return aquarelleAutoColorEnabled.peek() ? 'auto' : 'normal';`
- `:112-125` — `cycleAquarelleColorMode()`: `case 'photo': setAquarelleAutoColorEnabled(true); persistAquarelleAutoColor();` / `case 'auto': setAquarelleAutoColorEnabled(false); persistAquarelleAutoColor();` / `default: setAquarellePhotoRevealEnabled(true);` (normal → reveal, session-only).
- `:65-72` — `setAquarelleAutoColorEnabled(next)`: `if (next && aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);` before the compare-then-write early return.
- `:84-89` — `export const aquarellePhotoRevealEnabled = signal(false);` and setter (does NOT clear auto — the "flip law leaves the stored Auto-color state untouched under reveal", comment `:94-97`).
- `:200-205` — `deactivateAquarelleAutoColorForManualPick()`: `if (aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false); if (!aquarelleAutoColorEnabled.peek()) return; setAquarelleAutoColorEnabled(false); persistAquarelleAutoColor();`
- `:185-190` menu open signal; `:234-245` `persistAquarelleAutoColor()` (persists `enabled`, `gridPx`, `source`, `resamplePx`, `photoRevealOpacity` — spray is session-only like reveal, so it does NOT join the persisted prefs).
- `aquarelleAutoColor.test.ts:330` — test name `'cycleAquarelleColorMode walks photo -> auto -> normal -> photo'` (asserts normal→photo, photo→auto, auto→normal).
- `view/PhysicsPaintAutoColorButton.tsx`:
  - `:83` `const reveal = aquarellePhotoRevealEnabled.value;`
  - `:125-135` trigger class `is-on` / `is-photo-reveal` and title `'Photo reveal on — press R or pick Auto color to paint again'` (also `:450,465` in the test).
  - `:144-172` tablist with exactly two `role="tab"` buttons: `Auto color` (onClick `setAquarelleAutoColorEnabled(true); persistAquarelleAutoColor();`) and `Photo reveal` (onClick `setAquarellePhotoRevealEnabled(true)`).
  - `:173-203` Photo reveal panel (`aria-label="Photo reveal options"`, slider `ariaLabel="Photo reveal opacity override"`, `Default` reset); `:204-265` Auto color panel (sample size segmented, source segmented, `Re-sample` slider).
- Test pins that will fail until updated: `PhysicsPaintAutoColorButton.test.ts:216` `expect(tabs(nodes)).toHaveLength(2);`; `:399` `'two tabs + three sizes + two sources'` = 7; `:758` `expect((COMPONENT_SOURCE.match(/role="tab"/g) ?? []).length, 'TWO tabs').toBe(2);`; `:310-372` reveal-tab session-only test (the "flip law" pin); `:606-622` tablist/tabpanel counts; `:450,465` title text.
- Paint-tab group to remove — `view/AquarelleGlobalsPanel.tsx:629-670` (`{photoTipsVisible ? ( <div data-testid="aquarelle-param-group-photoTips"> ... ) : null}`), labels `Photo tips` (:637, :639), `Tips` (:646), `Spread` (:654), `Size jitter` (:662), toggle testId `aquarelle-photo-tips-toggle` (:640) — panel reads `aquarelleSelectedTipId` (:188) and `photoTipsVisible` (`isPhotoTipsGroupVisible`, :197).
- `view/aquarelleParamVisibility.ts:440-442` — `export function isPhotoTipsGroupVisible(tool: AquarelleTool, brushId: string): boolean { return tool !== 'lift' && isSurfaceBristleResponseId(brushId); }` (the task's "8 Medium surface responses" predicate — reuse it for tab enablement; the group visibility fn can be dropped or reused as "Photo spray mode applicable").
- Response-id signal: `view/aquarelleRecordState.ts:342` — `export const aquarelleSelectedTipId = signal<string | null>(DEFAULT_TIP_ID);`
- State to reshape: `aquarelleRecordState.ts:411-423` — `export interface AquarellePhotoTipsState { enabled: boolean; count: number; spread: number; sizeJitter: number; }` default `{ enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 }`; `:442-466` `setAquarellePhotoTips` (count round/clamp 2..8, spread/sizeJitter finite-clamp 0..1, compare-then-write on all four fields).
- `aquarellePhotoTips.value.enabled` readers (all must move to the new mode): `aquarelleRecordState.ts:2006`; `engine/AquarelleCanvasLayer.tsx:473`; `PhysicsPaintStudio.tsx:3203` (press seam); `AquarelleGlobalsPanel.tsx:641,643`.
- Threading that becomes dead once the panel group is removed: `view/PhysicsPaintRightPanel.tsx:137,261,623`; `view/WatercolorModuleSection.tsx:16,20`; `view/PhysicsPaintDetachedTabModal.tsx:384`; tests `PhysicsPaintRightPanel.test.ts:1368-1426`, `PhysicsPaintStudio.test.ts:10768-10862`, `AquarelleGlobalsPanel.test.ts:1740-1863`, `aquarelleParamVisibility.test.ts:705-744`.
- Text-exclusion tests referencing the removed testId: `view/panelSplitShell.test.tsx:132-134`, `view/AquarelleParamsPanel.test.tsx:247-249` (`textContentExcluding(tree, 'aquarelle-param-group-photoTips')`).

### Recommended shape (prescriptive)

- Add `export const aquarellePhotoSprayEnabled = signal(false);` + compare-then-write setter in `aquarelleAutoColor.ts` (session-only, never persisted — same class as reveal).
- `AquarelleColorMode = 'photo' | 'auto' | 'spray' | 'normal'`; `aquarelleColorMode()`: reveal → `'photo'`; spray → `'spray'`; auto → `'auto'`; else `'normal'`.
- `cycleAquarelleColorMode()`: `normal → photo reveal ON`; `photo → auto ON (persist) clearing reveal`; `auto → spray ON clearing auto (persist)`; `spray → normal (clear spray)`.
- Exclusivity (see Open Question 1 for the asymmetry): auto ON clears reveal + spray; manual pick (`deactivateAquarelleAutoColorForManualPick`) also clears spray.
- Drop `enabled` from `AquarellePhotoTipsState` (the mode replaces the toggle); the signal becomes the slider bag only: `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }`.
- Record gate / live config / press seam all gate on `aquarelleColorMode() === 'spray'` AND `aquarellePhotoTipsAvailable.value` (plus the existing tool/response predicates).
- Dropdown: 3 tabs `Auto color` | `Photo reveal` | `Photo spray`; the Photo spray tab activates the mode (session-only, no persist) and is natively disabled when `!aquarellePhotoTipsAvailable.value || !isSurfaceBristleResponseId(aquarelleSelectedTipId.value ?? '')` (or `disabled` prop from the Studio). Panel rows inside the Photo spray tab: `Dabs` (2..8, default 5), `Spread` (0..100 %, default 50 %), `Size jitter` (0..100 %, default 40 %), `Rotation jitter` (0..100 %, default 100 %), `Opacity jitter` (0..100 %, default 100 %) — write `/100` through `setAquarellePhotoTips`, `Dabs` passes the integer count.
- `PhysicsPaintAutoColorButton` reads signals directly (`reveal` precedent at :83) — read `aquarellePhotoSprayEnabled.value`, `aquarellePhotoTipsAvailable.value`, `aquarellePhotoTips.value`, `aquarelleSelectedTipId.value`; no new prop threading needed. Title/class strings for the spray state mirror the reveal pattern (mixed case).
- Deleting the Paint-tab group removes `isPhotoTipsGroupVisible` and the `photoTipsPhotoAvailable` prop chain (right panel → WatercolorModuleSection → AquarelleGlobalsPanel + detached modal); keep `aquarellePhotoTipsAvailable` as the ONE shared availability echo.

---

## Workstream 2 — `rotationJitter` + `opacityJitter`

### Engine anchors (verified)

- Bag type `packages/efx-watercolor/src/payload/toStudioStroke.ts:116-120`:
  `export interface AquarellePhotoTips { count: number; spread: number; sizeJitter: number; }`
  constants `:123-125`: `PHOTO_TIPS_COUNT_MIN = 2`, `PHOTO_TIPS_COUNT_MAX = 8`, `PHOTO_TIPS_MAX_COLORS = 4096`.
- Tip loop `packages/efx-watercolor/src/playground/Engine.ts:5582-5595`:
  - `const tips: { x: number; y: number; r: number }[] = [];`
  - `if (b.photoTips === undefined) { tips.push({ x: dx, y: dy, r: dr }); }` — **zero rng draws** on the bag-absent path.
  - else `for (let k = 0; k < photoTips.count; k++) { const a = frame + this.rng() * Math.PI * 2; const m = Math.sqrt(this.rng()) * photoTips.spread * dr; const tr = dr * (1 - photoTips.sizeJitter * this.rng()); tips.push({ x: dx + (Math.cos(a) * m) / aspect, y: dy + Math.sin(a) * m, r: tr }); }` — exactly **3 rng draws per tip** in order (angle, radius, size).
- Per-tip `angle`: `eachDab` calls `fn(dx, dy, dr, this.brushAngle(s));` once per dab (`Engine.ts:5841`) — the same `angle` flows to every per-tip call inside the loop: `carrierPass` (:5616), `coverPass` (:5623), `bristleInk` (:5647), `coverageDeposit`/`photoInk`/`brushInk` (:5648-5650), `bristleTouch` (:5654), unified-relief `bindGather` (:5681), `bristleReliefErode` (:5716, :5730), `reliefErode` (:5717, :5731, :5751), `bristleReliefPass` (:5720), `brushRelief` (:5721), `brushWet` (:5740). Rotation jitter must compute ONE per-tip `tipAngle = angle + (u − 0.5) · 2π · rotationJitter` and substitute it at every one of these calls inside the tip loop (never call `brushAngle` per tip; never touch `eachDab`).
- Opacity target — `Engine.ts:5505-5507`:
  `const bristleBodyAlpha = bristle ? BRISTLE_BODY_ALPHA_FLOOR + (1 - BRISTLE_BODY_ALPHA_FLOOR) * clamp(P.body, 0, 1) : 0;`
  used at `:5647` (`bristleInk(tip.x, tip.y, tip.r, angle, bristleBodyAlpha, ...)`) and `:5701` (`gl.uniform1f(p.u.uCoverTarget!, bristleBodyAlpha);` in the unified-relief pass). Inside `bristleInk` (`:7072` signature, `bodyAlpha` param) it is forwarded to `bristleLayerInk` (:7092) and `gl.uniform1f(c.u.uCoverTarget!, bodyAlpha);` (:7128) — comment `:7119-7120` "the SAME weight as the ink, so the layer alpha tracks its paint". `amount` instead feeds `c0`/`c1` (:5611-5612) and cover/relief amounts — **do not jitter `amount`** (it would also jitter relief/ridge/scatter).
  → per-tip opacity factor: `tipBodyAlpha = bristleBodyAlpha * (1 − opacityJitter · u)` passed to both `:5647` and `:5701` (so ink and cover alpha stay one weight; `bristleInk` itself is unchanged).
- Draw-order law (task, verbatim): "Draw the extra seeded rng per tip ONLY when the field is present (bags without the new fields keep the fu7 draw order exactly)." Presence-gate with `!== undefined` (a present `0` still draws), append AFTER the 3 existing draws in a fixed order (rotation first, then opacity, matching the task's field order). Recommended: the tip list gains optional `rot`/`opacity` members only when the fields are present (`tips: { x; y; r; angle?; opacity? }[]`), or carry per-tip values in parallel locals.
- Formula (task, verbatim): "rotation jitter rotates each tip's dab angle by (u − 0.5)·2π·rotationJitter; opacity jitter multiplies each tip's deposit opacity by 1 − opacityJitter·u."

### Schema / carriers (every literal `{ count, spread, sizeJitter }` found — verified)

| File:lines | What |
|---|---|
| `payload/toStudioStroke.ts:388-394` | `toStudioStroke` copy: `{ count: s.photoTips.count, spread: s.photoTips.spread, sizeJitter: s.photoTips.sizeJitter }` → add conditional new fields |
| `payload/toStudioStroke.ts:345` / `:225` | stroke payload / engine payload `photoTips?: AquarellePhotoTips` (type grows optional fields) |
| `payload/codec.ts:132-157` | `isValidPhotoTips` — add optional `rotationJitter`/`opacityJitter` finite 0..1 when present |
| `payload/codec.ts:329-338` | wire clone `{ count, spread, sizeJitter }` → conditional new fields |
| `roto/physicsPaintRotoScriptSchema.ts:1014-1024` | `isValidPhotoTips` (mirror) — same addition; refusals `:652-654`, guard `:812-814` |
| `performance/scriptTimelineCodec.ts:1121-1177` (writer), `:1662-1704` (reader) | AQTL pair block; see below |
| `view/aquarelleRecordState.ts:2002-2012` (snapshot), `:3535` (restore), `:3838` (getRecorded) | snapshot gate + copies |
| `view/aquarelleStrokeSelection.ts:1195-1203`, `:1267-1268` | selection duplicate copy |
| `roto/physicsPaintRotoDuplicateScript.ts:191-199`, `:259-260` | Roto duplicate |
| `roto/physicsPaintRotoPlayScriptController.ts:4671-4679`, `:4722-4723` | Play Script / bake |
| `engine/AquarelleCanvasLayer.tsx:473-479` (live config), `:1004-1005` (onStrokeEnd pair) | live + record |
| `playground/brushBridge.ts:125` (options type), `:163` (`normalizePhotoTips`), `:254-262` (attach `{ count, spread, sizeJitter }`) | engine brush |
| `playground/brushes.ts:210` | `photoTips?: { count: number; spread: number; sizeJitter: number };` |
| `probe/medium-engine/probe.ts` entry types + scene bag (`:17774`) | probe; harness pins `harness.test.ts:4948-4951` |

App state: `view/aquarelleRecordState.ts:411-423` add `rotationJitter: 1, opacityJitter: 1` defaults; `:442-466` setter normalises both new fields finite-clamp 0..1 (non-finite keeps current, compare-then-write on all fields).

### AQTL (verified)

- `performance/scriptTimelineCodec.ts:231` — `export const SCRIPT_TIMELINE_BINARY_VERSION = 17;`; writer `:1292` `writer.u16(SCRIPT_TIMELINE_BINARY_VERSION);`
- Writer pair block `:1121-1177`: ONE presence byte per stroke (`writer.u8(0)` absent / `writer.u8(1)` present), then `writer.u8(count)` (:1168), `writer.f64(spread)` (:1169), `writer.f64(sizeJitter)` (:1170), `writer.u16(tipColors.length)` (:1171), 3×u8 per colour (:1173-1175). Validation fail-closed before any byte (`:1130-1166`).
- Reader `:1662-1704`: `if (version >= 17) { const present = reader.presence('engine.photoTips'); ... photoTips = { count, spread, sizeJitter }; }` — prefix-block pattern (`photoFluid` at `:1657-1660` `if (version >= 16)`).
- Bump to 18; keep the `version >= 17` read path decodeable. **Recommended layout:** keep the ONE presence byte and append an in-pair flags byte after `sizeJitter` (bit0 = rotationJitter present → f64, bit1 = opacityJitter present → f64). Adding the byte inside the pair body (present-only) avoids a 9th per-stroke presence byte, which `studioScriptSnapshotController.test.ts:187-196` (`v3AqtlContainer`, `const rotationAt = body.length - 28;` — "the eight presence bytes added after v3") strips by fixed count. If instead a new per-stroke presence byte is added, that helper's strip count must change too.
- Version/offset pins to update: `scriptTimelineCodec.test.ts:487` (`expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(17)`) + `getUint16(4,true)` pins at `:1249, 1436, 1554, 1596, 1639, 1974`; `scriptTimelineCodec.photo.test.ts:137-138, 212-213`; `scriptTimelineCodec.colorStops.test.ts:89, 214`; `scriptTimelineCodec.photoTips.test.ts:101, 295`; byte-offset constants `scriptTimelineCodec.photoTips.test.ts:85-97` (`PHOTO_TIPS_PRESENCE = 82`, `PHOTO_TIPS_COUNT = 83`, `PHOTO_TIPS_SPREAD = 84`, `PHOTO_TIPS_SIZE_JITTER = 92`, `TIP_COLORS_COUNT = 100`, `TIP_COLORS_FIRST = 102`) and the block at `:104-145`; `studioScriptSnapshotCodec.test.ts:519-520, 533, 546, 556` (comments/fixtures about the photoTips presence byte).

---

## Workstream 3 — Reference-photo availability

### Verified anchors

- `PhysicsPaintStudio.tsx:8488-8491` (inside `rightPanelPropsMemo.resolve([...], () => {...})` started at `:8475`):
  `const photoTipsPhotoAvailable = listPhotoObjectRows(currentFrame).length > 0;`
  `if (aquarellePhotoTipsAvailable.peek() !== photoTipsPhotoAvailable) { aquarellePhotoTipsAvailable.value = photoTipsPhotoAvailable; }`
  Memo deps include `launchContext?.layerId`, `efxPaintVersion.value`, `aquarelleStrokesRevision.value` (all on the `:8475` list). `currentFrame = launchContext?.startFrame ?? 0` (`:1412`); `projectCanvasWidth = launchContext?.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH` (`:1921`).
- `view/aquarellePhotoSource.ts:73-85` — `resolvePhotoReferencePlacementAt(layerId, frame, projectWidth)`: null unless `Number.isFinite(projectWidth) && projectWidth > 0`, a document with a `photoReference` track, and `physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame) !== null`. Comment `:71` "`visibleInStudio` is never read."
- Reactivity source: `stores/efxPaintStore.ts:89-92` `_notifyChange(): efxPaintVersion.value++; _markProjectDirty?.();` — document mutations bump the version the memo already subscribes to.
- Photo source sampler already reads the hidden reference — `PhysicsPaintStudio.tsx:2953-2968` (inside `buildAquarellePickSource`, `:2894`, deps `[currentFrame, projectCanvasWidth, projectCanvasHeight]` `:2981`): `const referenceEvent = getColourReferencePhotoEvent(currentFrame); photoSourceSampler = referenceEvent === null ? createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight, { includeHiddenReference: true }) : createPlacementPickSampler([referenceEvent], projectCanvasWidth, projectCanvasHeight);`
- Press seam `PhysicsPaintStudio.tsx:3201-3212` `handleAquarellePhotoTipsPress`: early-out when `!aquarellePhotoTips.peek().enabled || !aquarellePhotoTipsAvailable.peek() || aquarelleActiveTool.peek() === 'lift'` → `pushAquarellePhotoTipSource(null)`; else `const { photoSourceSampler } = buildAquarellePickSource(); pushAquarellePhotoTipSource(photoSourceSampler ?? (() => null));` — test pin `PhysicsPaintStudio.test.ts:10848` `expect(handler).toContain('!aquarellePhotoTipsAvailable.peek() ||');`.
- Snapshot gate `aquarelleRecordState.ts:2002-2012`: `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId) && aquarellePhotoTipsAvailable.value && aquarellePhotoTips.value.enabled`.
- Live config gate `AquarelleCanvasLayer.tsx:473`: `photoTips: aquarellePhotoTips.value.enabled && aquarellePhotoTipsAvailable.value ? {...} : undefined`.

### Recommended change

- `const photoTipsPhotoAvailable = listPhotoObjectRows(currentFrame).length > 0 || (launchContext?.layerId ? resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) !== null : false);` — placement OR frame-resolved reference, NOT the background photo. Add `projectCanvasWidth` to the memo dep list (it is a launch constant, harmless).
- Stamp echo consumers unchanged in shape: snapshot gate, live config, press seam (now reading the spray mode instead of `.enabled`), and the new dropdown tab's enabled state (reads `aquarellePhotoTipsAvailable.value` directly).

---

## Workstream 4 — 1_LARGE dab image

### Verified anchors

- Mask law: `packages/efx-watercolor/src/brushes/deriveMask.ts` — `MASK_ALPHA_THRESHOLD = 250` (:39), `MASK_POLARITY_MEAN_THRESHOLD = 128` (:42), `TIP_MASK_EDGE = 512` (:49), `TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE` (:52); `deriveMask(rgba, pixelCount)` (:63-97) takes the alpha branch when ANY pixel alpha < 250 (mask = alpha verbatim), else the luminance branch.
- `importTip.ts` (read pre-compaction) — `deriveMask` is the ONE conversion; decode downscales to 512×512 RGBA (`imageSmoothingQuality 'high'`).
- One-off scripts (not wired into any build): `scripts/build-brush-tips.ts` (per PNG: `magick <src> -filter Lanczos -resize 512x512! -depth 8 rgba:-` → `deriveMask` → `<slug>.mask` 262,144 B + manifest); `scripts/gen-bristle-solid-mask.mjs` (single-file alpha extract: `magick … -alpha extract -depth 8 gray:-`, `--src --out --rotate --magick`, prints bytes/stats/FNV digest).
- Source asset `SPECS/v2.2.1/1_LARGE_800x800_tip.png` — 800×800 8-bit RGBA; alpha min 0, max 1, mean 41.82/255 (~16.4 % non-zero) → **alpha branch** of `deriveMask` → the mask is plain alpha (so `-alpha extract -depth 8 gray:-` after the 512×512! Lanczos resize is equivalent — see Assumption A2).
- Asset home `app/src/assets/brush-tips/` (`*.mask` + `manifest.json`, row `{ id, name, file }`; `builtinBrushTips.ts:25`). Loader `stores/builtinBrushTips.ts`: `import.meta.glob<string>('../assets/brush-tips/*.mask', { query: '?url', ... eager: true })` (:106-110); `isBundledBrushTipId` requires `wc/default-` (:135-137); per entry length === `TIP_MASK_BYTES` (:180) and `registerMask(id, mask)` (:188); `loadBuiltinBrushTips` (:287-300) is called from `main.tsx:10`; `builtinMaskEntries()` (:93) is unioned by `stores/aquarelleBrushCatalog.ts:48`.
- Registry `brushes/maskRegistry.ts`: `registerMask` (:47-52, false + no mutation unless non-empty id and `mask.length === TIP_MASK_BYTES`), `resolveMask` (:78-80, identity contract), `replaceMaskRegistry` (:59-66), `maskGeneration` (:88-90). Header law (:11) "an unresolved texture id falls back to that preset's own procedural tip."
- Built-in list: `view/WatercolorTextureStrip.tsx:194` `const bundled = builtinBrushTips.value;` → `:223` `textureSections(bundled, imports, unavailableIds)` → chips. A new manifest entry appears there with no strip change.
- Manifest test laws `stores/builtinBrushTips.test.ts:133-192`: unique ids/names/files; `tips[0..2]` pinned `wc/default-bristle-solid(-02/-03)`; wootha ids sorted, last `wc/default-wootha-charcoal-023`; other ids need unique non-empty names (the `WOOTHA_NAME` regex only applies to `wc/default-wootha-*`). **Append the new entry at the end** (not before index 3). No collision for `oil-large` / `Oil Large` / `1_LARGE` anywhere [VERIFIED: grep, 0 hits].
- Bridge resolution `playground/brushBridge.ts`:
  - `resolveStrokeBrush(brushId, textureId, seed, textureRotation, tipStrokeAnchored, tipOffset, solidPressureSize, photoTips)` (:212-267): `const base = presetFor(brushId); const resolved = resolveTextureMask(textureId); const mask = resolved?.mask ?? null; return { ...buildBrush({ ...base, tip: mask ?? base.tip }, seed), textureId: resolved?.resolvedId ?? null, ... }`; the photoTips attach is gated `photoTips !== undefined && isSurfaceBristleResponse(base)` (:254-262).
  - `buildBrushForStroke` (:302-320) is the ONE call on live and bake paths.
  - `resolveTextureMask` (:195-204): null unless `textureId` non-empty and `resolveMask(textureId)` non-null, else clone-id fallback (`baseIdForCloneId`).
  - Header fallback law (:13): `tip = textureId ? resolveMask(textureId) ?? base.tip : base.tip` — an unregistered id silently falls back to the procedural tip.
- Engine Brush `textureId` side effects (all verified in `Engine.ts`): row flip `const tipSource = b.textureId != null ? tipRowsForUpload(b.tipData, b.tipSize) : b.tipData;` (:3714); gather mix `gl.uniform1f(p.u.uTipMix!, this.brush.textureId != null ? 1 : 0);` (:6867); study ribbon `isStudyTipTexture(this.brush.textureId) ? 1 : 0` (:6971) with `STUDY_TIP_TEXTURE_IDS = new Set([SOLID_TIP_TEXTURE_ID, 'wc/default-bristle-solid-02', 'wc/default-bristle-solid-03'])` (`brushes.ts:419-423`) → the new id takes the dab-space footprint law; live-only hold-tail `const holdTail = surfaceStroke && typeof s.pointerId === 'number' && s.pointerId !== SCRIPT_POINTER && this.brush.textureId != null && !this.bristleEndCap && !s.ending && !stampMode;` (:5083-5092) plus corner warm (:5100-5103); GPU tip cache key `` `${b.id}|${b.textureId ?? ''}` `` (`brushes.ts:219-220`); `tipTexture` mipmaps (:3716-3721, ~349 KB VRAM per distinct chain).

### Recommended change

- Derive `oil-large.mask` (262,144 B) once from the PNG (alpha extract after the 512×512! Lanczos resize — or a tiny tsx script calling `deriveMask`), add `app/src/assets/brush-tips/oil-large.mask`, append `{ "id": "wc/default-oil-large", "name": "Oil Large", "file": "oil-large.mask" }` to the manifest **tail**.
- Export ONE shared constant from the package (e.g. `PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'`) so the bridge, the manifest test and the probe agree.
- In `resolveStrokeBrush`: when `photoTips !== undefined && isSurfaceBristleResponse(base)` and NO chip resolved (`mask === null` — recommend gating on `textureId === null || textureId === ''`, keeping the unknown-chip fallback law verbatim), resolve `resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID)`; when non-null use it as `tip` **and** set `textureId: PHOTO_SPRAY_DEFAULT_TEXTURE_ID` (so the flip at :3714 and `uTipMix` at :6867 run, exactly like a picked chip). If the mask is not registered (Node realm), the existing fallback gives the procedural tip — no crash, no silent wrong orientation.
- An explicitly selected chip still wins (mask resolved from it first). The recorded `textureId` stays `null` (`aquarelleRecordState.ts:2017` `textureId: selection.textureId,`) — bridge injection keeps the payload shape and the `isTexturedBristleResponse` record marker (`brushBridge.ts:275-281`) untouched.
- Existing fu7 records (bag present, `textureId` null) will pick up the oil-large mask on reload — deliberate (clean break allowed); see Byte-identical flags.
- The probe process must register the mask (read `oil-large.mask` + `registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, bytes)`) for the scene to exercise the dab image; otherwise the bridge falls back to the procedural tip and the baseline would NOT change (false confidence).
- Live-look note: non-null `textureId` turns `holdTail` ON for live surface strokes (:5083-5092) — look-ahead tail + corner warm; replay (SCRIPT_POINTER) is excluded, so live = replay digests still hold. Verify visually in UAT.

---

## Workstream 5 — Probe + docs

### Verified anchors

- `probe/medium-engine/probe.ts` (scene from `:17758` `if (scenario === 'photo-tips') {`): `:17774` `const photoTipsBag: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 }`; source `:17777-17778` `(u, _v) => u < 0.5 ? BLENDER_MIX_RED : BLENDER_MIX_BLUE`; capture `:18071-18082` `photoTipsCapture = { brush: BLENDER_SCENE_BRUSH, thresholds, rows: { colourPosition, replayDigest, liveVsReplay, perf }, pass }`; shared-loop early return `:18121` `if (scenario === 'photo-tips') return`.
- Harness `probe/medium-engine/harness.test.ts` (describe at `:4934`): registration string pins `:4939-4957`; `PHOTO_TIPS_ROWS = ['colourPosition', 'replayDigest', 'liveVsReplay', 'perf']` `:4937` (order pinned `:4961`); baseline `gate`/`scenario`/`brush: 'bristle-round'`/`width: 512`/`height: 512` `:4962-4966`; **thresholds echo pinned exactly** `:4975-4981` `{ fieldZeroMax: 0.000001, leftRedShareMin: 0.49, rightBlueShareMin: 0.45, leftColourMin: 3500, rightColourMin: 21000 }`; row evidence `:4984-5041` (comparative, not literal digests).
- `run.mjs` pins echoed by the harness: usage bracket `'|photo-blend|color-stops|photo-tips]'` (`:4956`), `scenarioRaw !== 'photo-tips'` (`:4954`), `"photo-tips", ` (`:4955`), `scenarioRaw === 'photo-tips' && sizeRaw === undefined` (`:4957`) — default sheet 512.

### Recommended change

- The new jitter fields are absent from the existing bag → **no digest change from jitter alone**; digest change comes only from the dab-image default (after registering the mask in the probe).
- Add a jitter row (or scenario arms) exercising `rotationJitter` + `opacityJitter` present (e.g. bag `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }`) plus a re-baseline of the main rows for the dab-image look: re-record **only** `baselines/photo-tips.json` via `run.mjs --gate photo-tips --scenario photo-tips`. Update `PHOTO_TIPS_ROWS` and the harness evidence block for any added row; keep the thresholds (or re-derive at ~half the measured values and echo them in the capture + harness pins, the fu7 law).
- Baselines other than `photo-tips.json` (blender, neutral-identity, watercolor-50, color-stops, photo-blend, …) must stay byte-identical — the no-bag control (`digestNoBag`) proves the neutral path.
- Skill docs:
  - `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` — rewrite for "Photo spray" (3-tab dropdown, 4-mode R cycle, `Dabs` label, `rotationJitter`/`opacityJitter` fields + draw-order law + bristleBodyAlpha target, reference-photo availability, dab-image default + bundled `wc/default-oil-large`, probe updates).
  - `.claude/skills/efx-paint-solid-bristle/SKILL.md:3` (description keyword line naming "Photo tips — the per-stroke photoTips bag (count 2..8 / spread / sizeJitter)… the Paint-tab Photo tips group") and `:27` router row `| Photo tips — … | references/photo-tips.md |`.
  - `.claude/skills/efx-paint-auto-color/SKILL.md:3` (description keywords: "two-tab dropdown … Photo tips … Photo tips group") and `:165-179` section "Photo tips — shares the Photo source sampler" (and the `two-tab dropdown` keyword).

---

## Byte-identical / baseline-violation flags (requested)

1. **Old fu7 records with the bag** (`{count, spread, sizeJitter}`, no new fields): engine rng draws unchanged → same digests; **but** the dab-image default changes their look on reload (textureId null + bag present → oil-large mask). Deliberate clean break; document in the Summary.
2. **Neutral path (bag absent)**: zero new rng draws; no default mask (bridge gate is `photoTips !== undefined`) → every other probe baseline and `digestNoBag` stay byte-identical.
3. **Probe**: only `baselines/photo-tips.json` may change, recorded from `run.mjs` only.
4. **AQTL v17→18**: v17 bodies must still decode (`if (version >= 17)` reader block preserved); the "v16 decodes, upgrades on re-encode" test (`scriptTimelineCodec.photoTips.test.ts:274-295`) asserts re-encode writes the current version (`getUint16(4,true) === 17` currently). Update the version pins listed in WS2.
5. **Snapshot test helper**: `studioScriptSnapshotController.test.ts:172-196` `v3AqtlContainer` strips exactly 8 post-v3 presence bytes (`rotationAt = body.length - 28`). An in-pair flags byte keeps the strip at 8; a new per-stroke presence byte breaks it.
6. **App state defaults**: `aquarellePhotoTips` default becomes `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }` (no `enabled`) — update every `{ enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 }` / `{ enabled: true, … }` fixture (e.g. `AquarelleGlobalsPanel.test.ts:384,1831`, `PhysicsPaintRightPanel.test.ts:1371`, `aquarelleRecordState.photoTipsRecord.test.ts:49,138,145,…`, `scriptTimelineCodec.photoTips.test.ts` bag literals stay valid since new fields are optional).
7. **Manifest**: append only — `builtinBrushTips.test.ts:179-191` pins the first three entries and the last wootha entry.
8. **Buttont test pins**: 2 tabs → 3 tabs (counts at `PhysicsPaintAutoColorButton.test.ts:216,399,758`; source regex at :758), title strings `:450,465`.
9. **New default values are 1 (100 %)** per the task — every new spray stroke is fully jitter-active; old records read absent = 0 (off). Not a violation, but a fact to state in the docs.

---

## Common Pitfalls

### Pitfall 1: Rotation jitter drawn per dab instead of per tip
`eachDab` calls `this.brushAngle(s)` once per dab (`Engine.ts:5841`). The task says per-tip angle. Compute the per-tip angle inside the tip loop from the dab `angle`; substituting a new `brushAngle` call would change the draw count and the baked footprint.

### Pitfall 2: Opacity jitter on `amount` instead of `bristleBodyAlpha`
`amount` drives `c0`/`c1` (:5611-5612) and relief/ridge (:5465-5470, not quoted here) — jittering it jitters thickness and scatter too. The paint-opacity share is `bristleBodyAlpha` (:5505-5507), used at :5647 (`bristleInk` bodyAlpha) and :5701 (`uCoverTarget`); scale both by the same per-tip factor.

### Pitfall 3: Value-gating the new rng draws
`if (rotationJitter)` (truthy) skips the draw for a present `0`, changing the subsequent draw stream for that bag vs the law "present ⇒ draw". Use `!== undefined`; draw nothing when the field is absent (fu7 digests).

### Pitfall 4: Mask without `textureId` in the bridge
Replacing only `tip` leaves `textureId` null → `tipRowsForUpload` flip skipped (:3714) → the image is stamped vertically inverted relative to chips; `uTipMix` = 0 (:6867) → the gather mixes nothing. Set `textureId` to the bundled id when the default mask supplies the tip.

### Pitfall 5: Probe without a registered mask
The probe runs in Node, no app boot → `resolveMask('wc/default-oil-large')` is null → bridge silent fallback (:13) → procedural tip → "unchanged baseline" that hides the new look. Register the mask in the probe before the scene.

### Pitfall 6: Missing a carrier
Every `{ count, spread, sizeJitter }` literal drops the new fields on round-trip (see the WS2 table). Grep for `sizeJitter` after the change and verify each site spreads the optional fields conditionally.

### Pitfall 7: Stale `enabled` readers
`aquarellePhotoTips.value.enabled` is read at `aquarelleRecordState.ts:2006`, `AquarelleCanvasLayer.tsx:473`, `PhysicsPaintStudio.tsx:3203` — a forgotten reader leaves the spray mode half-wired.

### Pitfall 8: Render-body signal writes
`aquarellePhotoTipsAvailable` is a guarded compare-then-write echo in the rightPanel memo (:8489-8491) — keep that shape; no other render-body writes.

### Pitfall 9: Dead prop threading and obsolete tests
Removing the Paint-tab group orphans the `photoTipsPhotoAvailable` prop chain and the tests listed in WS1 (`AquarelleGlobalsPanel.test.ts:1740-1863`, `aquarelleParamVisibility.test.ts:705-744`, `PhysicsPaintRightPanel.test.ts:1368-1426`, `PhysicsPaintStudio.test.ts:10768-10862`, `panelSplitShell.test.tsx:132-134`, `AquarelleParamsPanel.test.tsx:247-249`).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| 512 mask derivation | custom thresholding | `deriveMask` (`brushes/deriveMask.ts`) or the `gen-bristle-solid-mask.mjs` alpha-extract pattern | alpha-branch law, `TIP_MASK_BYTES` exact |
| Default dab image path | an Engine-side special case | `resolveStrokeBrush` in `brushBridge.ts` + registered mask | ONE resolution shared by live/bake/replay, flip + gather law included |
| Mode authority | a second "spray on" boolean read ad hoc | `aquarelleColorMode()` in `aquarelleAutoColor.ts` | R cycle, exclusivity, trigger state, gates read one function |
| Availability test | re-deriving reference verdict | `resolvePhotoReferencePlacementAt` (`aquarellePhotoSource.ts:73-85`) | fail-closed law incl. projectWidth and `visibleInStudio` never read |
| Baseline numbers | hand-edited JSON | `run.mjs --gate photo-tips --scenario photo-tips` | harness pins relationships and thresholds |

---

## Code Examples

Current cycle (to be extended) — `app/src/components/physic-paint/view/aquarelleAutoColor.ts:112-125`:

```ts
export function cycleAquarelleColorMode(): void {
  switch (aquarelleColorMode()) {
    case 'photo':
      setAquarelleAutoColorEnabled(true);
      persistAquarelleAutoColor();
      return;
    case 'auto':
      setAquarelleAutoColorEnabled(false);
      persistAquarelleAutoColor();
      return;
    default:
      setAquarellePhotoRevealEnabled(true);
  }
}
```

Current tip list (to be extended with per-tip angle/opacity) — `packages/efx-watercolor/src/playground/Engine.ts:5582-5595`:

```ts
const tips: { x: number; y: number; r: number }[] = [];
if (b.photoTips === undefined) {
  tips.push({ x: dx, y: dy, r: dr });
} else {
  const photoTips = b.photoTips;
  const frame = s.azimuth ?? this.tipStrokeAngle;
  const aspect = this.dw / this.dh;
  for (let k = 0; k < photoTips.count; k++) {
    const a = frame + this.rng() * Math.PI * 2;
    const m = Math.sqrt(this.rng()) * photoTips.spread * dr;
    const tr = dr * (1 - photoTips.sizeJitter * this.rng());
    tips.push({ x: dx + (Math.cos(a) * m) / aspect, y: dy + Math.sin(a) * m, r: tr });
  }
}
```

Current bridge attach — `packages/efx-watercolor/src/playground/brushBridge.ts:253-263`:

```ts
...(photoTips !== undefined && isSurfaceBristleResponse(base)
  ? {
      photoTips: {
        count: photoTips.count,
        spread: photoTips.spread,
        sizeJitter: photoTips.sizeJitter,
      },
    }
  : {}),
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| ImageMagick `magick` | one-off 1_LARGE mask derivation | ✓ `/opt/homebrew/bin/magick` | 7.1.2-24 Q16-HDRI aarch64 | reuse `deriveMask` in a tsx/node script |
| Node | vitest, tooling | ✓ | v24.15.0 | — |
| pnpm | package build / app gates | ✓ | — | — |

The `.mask` is committed (asset); `magick` is needed only at authoring time. Existing scripts `scripts/build-brush-tips.ts` and `scripts/gen-bristle-solid-mask.mjs` are dev-only and wired into no build step.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | No test pins a literal manifest tip count or the manifest length (only the laws + first three / last wootha entries in `builtinBrushTips.test.ts:133-192`); `aquarelleBrushCatalog.test.ts` and `brushLibrary.test.ts` mention `brush-tips` and were not read | WS4 | a pinned count would fail after appending — check those two files before appending |
| A2 | For 1_LARGE the `deriveMask` result equals `magick … -alpha extract -depth 8 gray:-` after the 512×512! Lanczos resize (alpha branch = alpha verbatim; PNG alpha min 0 / max 1 / mean 41.82) | WS4 | mask bytes/contrast differ — derive via `deriveMask` itself to be safe |
| A3 | Photo Reference source setters mutate through `efxPaintStore` (`_notifyChange()` → `efxPaintVersion.value++`, `efxPaintStore.ts:89-92`), so the rightPanel memo re-resolves when a reference appears/changes | WS3 | availability echo goes stale until another dep (`aquarelleStrokesRevision.value`) changes — verify the reference setter calls `_notifyChange` |

## Open Questions

1. **Exclusivity asymmetry.** The current pinned law is asymmetric: `setAquarelleAutoColorEnabled(true)` clears reveal (`aquarelleAutoColor.ts:65-72`), but entering Photo reveal does NOT clear stored Auto-color (`:84-89`; test `PhysicsPaintAutoColorButton.test.ts:310` "selecting the Photo reveal tab is session-only: reveal ON, stored Auto-color state untouched"). The task says "Modes exclusive (entering one clears the others, the existing auto-color/photo-reveal law; a manual colour pick also leaves photo spray)".
   - What we know: reveal wins in `aquarelleColorMode()` while both flags are ON (`:100-103`); the flip-law test pin forbids reveal from writing Auto-color state.
   - What's unclear: whether entering Photo spray clears stored Auto-color (with persist), and whether entering Photo reveal must now clear Auto-color (breaking the pinned law), or "exclusive" keeps the existing asymmetry (entering auto/spray clears the others; entering reveal stays non-destructive, session-only; manual pick clears reveal + spray).
   - Recommendation: keep reveal's pinned non-destructive behavior; make spray act like reveal (session-only, clears reveal; precedence reveal > spray > auto); auto ON clears reveal + spray; manual pick clears reveal + spray + auto.

## Sources

### Primary (HIGH confidence)
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts:50-125, 183-245` — colour-mode signals, `aquarelleColorMode`, `cycleAquarelleColorMode`, `deactivateAquarelleAutoColorForManualPick`, persistence.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx:83-269` — trigger, 2-tab tablist, panels.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx:188-197, 629-670` — Photo tips group (to remove).
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts:440-442` — `isPhotoTipsGroupVisible`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts:342, 411-466, 1975-2045, 3535, 3838` — state, setter, snapshot gate, copies.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:455-493, 1004-1005` — live config.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx:1412, 1921, 2886-2890, 2894-2981, 3195-3212, 8455-8515` — frame/width, R cycle, pick source, press seam, availability echo.
- `app/src/components/physic-paint/view/aquarellePhotoSource.ts:55-117` — `resolvePhotoReferencePlacementAt`, reveal-opacity helpers.
- `packages/efx-watercolor/src/playground/Engine.ts:3699-3728, 5075-5110, 5505-5756, 5814-5843, 6848-6878, 7060-7140` — tip texture, holdTail, stamp/tip loop, eachDab, gather uniforms, bristleInk.
- `packages/efx-watercolor/src/playground/brushBridge.ts:1-60, 195-320` — resolution + photoTips attach.
- `packages/efx-watercolor/src/playground/brushes.ts:153-225, 391-431` — Brush fields, `brushTipCacheKey`, `STUDY_TIP_TEXTURE_IDS`.
- `packages/efx-watercolor/src/payload/toStudioStroke.ts:108-125, 219-228, 340-400`; `packages/efx-watercolor/src/payload/codec.ts:125-166, 320-345`.
- `packages/efx-watercolor/src/brushes/maskRegistry.ts:1-91`; `brushes/deriveMask.ts:39-97` (pre-compaction read).
- `app/src/stores/builtinBrushTips.ts:1-315`; `app/src/assets/brush-tips/manifest.json` head/tail.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts:231, 1108-1182, 1650-1712`.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts:652-654, 812-814, 1005-1032`.
- `packages/efx-watercolor/probe/medium-engine/probe.ts:17741-17820, 18055-18135`; `harness.test.ts:4925-5043`.
- Test pins: `PhysicsPaintAutoColorButton.test.ts`, `aquarelleAutoColor.test.ts:330`, `AquarelleGlobalsPanel.test.ts:1735-1863`, `aquarelleParamVisibility.test.ts:703-744`, `PhysicsPaintRightPanel.test.ts:1365-1426`, `PhysicsPaintStudio.test.ts:10768-10862`, `aquarelleRecordState.photoTipsRecord.test.ts`, `scriptTimelineCodec*.test.ts`, `studioScriptSnapshotController.test.ts:172-196`, `builtinBrushTips.test.ts:130-200`, `physicsPaintRotoScriptSchema.test.ts:1088-1234`, `payload/photoTips.test.ts`, `playground/enginePhotoTips.test.ts`, `adapter/engineAdapter.test.ts:1505-1593`.
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` (180 lines), `SKILL.md:3,27`, `.claude/skills/efx-paint-auto-color/SKILL.md:3,165-179`.
- `.planning/STATE.md` head; `.planning/PROJECT.md`; `.planning/quick/261229-fu7-.../261229-fu7-SUMMARY.md` head/follow-ups.

### Secondary (MEDIUM confidence)
- `scripts/build-brush-tips.ts`, `scripts/gen-bristle-solid-mask.mjs`, `SPECS/v2.2.1/1_LARGE_800x800_tip.png` properties, `importTip.ts` — read pre-compaction this session, not re-opened.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new deps; every anchor read in-tree.
- Architecture: HIGH — seams and carriers enumerated; mask-derivation equivalence (A2) and test side files (A1) MEDIUM.
- Pitfalls: HIGH — each derived from verbatim code lines (draw order, bodyAlpha, textureId side effects).

**Research date:** 2026-12-29
**Valid until:** 2027-01-28 (stable codebase; re-verify line numbers if fu7-adjacent code changes)
