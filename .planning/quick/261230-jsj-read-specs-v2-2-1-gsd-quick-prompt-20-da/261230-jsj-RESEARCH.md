# Quick Task 261230-jsj: Dab brush — projected multi-tip dab with the normal colour (Medium + Watercolor) — Research

**Researched:** 2026-12-30
**Domain:** Studio paint engine (`packages/efx-watercolor`) + Preact signals Studio UI (`app/`)
**Confidence:** HIGH — all anchors re-verified against HEAD `05a1150be`; internal phase, no external libraries.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Record representation — OPTION (a): repeated base-colour tipColors
- The dab stroke records `photoTips` + a `tipColors` series where every entry is the stroke's base colour (one entry per emitted tip), reusing the existing present-iff pair law.
- Mechanism: dab mode installs a **null-returning tip-colour source** — the layer's existing wrapper (`registerAquarellePhotoTipSourceSink`, AquarelleCanvasLayer.tsx) already pushes `(hex ?? strokeBaseColor).toLowerCase()` per emitted tip (the null-sample fallback), so the recorded series is the base colour repeated. The engine keeps the base pigment for a null sample (shipped fallback).
- ZERO codec / Roto schema / AQTL change. All existing pair tests stay green; existing records stay byte-identical.
- Validation caps: count × dabs entries ≤ PHOTO_TIPS_MAX_COLORS (4096) — the existing cap.
- Do NOT pick (b) bag-only: no codec rewrite, no AQTL version bump.

#### Watercolor opacityJitter — per-tip deposit scale (non-bristle mapping)
- Map opacityJitter onto the non-bristle (watercolor) arm per tip: scale the tip's deposit amount by `(1 − opacityJitter × opU)` — the tip's pigment coefficients c0/c1 (computed from `amount`) and the cover density follow the same per-tip alpha.
- The bristle arm's `tipBodyAlpha` law stays byte-identical. The `opU` draw order (rotation then opacity, presence-gated) is unchanged.
- NOT Medium-only: all five sliders change the stroke on both Medium and Watercolor.

#### Shared slider state — one aquarellePhotoTips state for both modes
- Dab brush and Photo spray share the one `aquarellePhotoTips` state and the same five sliders (values are per-session, not per-mode; switching mode keeps the same five values).
- No split per-mode state. No persisted preference (dab is session-only like reveal/spray).

### Claude's Discretion
- Response predicate name + export from the package root (e.g. `isWatercolorResponseId` / combined `isDabBrushResponseId(brushId, tool)`) — spec delegates the name; export it.
- Spray-only marker shape for the Cmd-print gate (e.g. require the photo base bound — `photoPrintBound()` — or a dedicated spray flag bound by the layer); fail-closed; the orb-2 Photo spray Cmd-print law keeps working.
- FG-thumb cue for `data-color-source="dab"`: Lucide glyph beside `SprayCan` + mixed-case title.
- Shortcuts help R-entry copy for the fifth mode.
- Whether the Photo spray default dab image (`wc/default-oil-large`) extends to watercolor responses — default: keep the surface-only gate (watercolor keeps its own preset tip) unless justified.
- Any remaining implementation mechanics (exact gate plumbing, test names) following the spec.

### Deferred Ideas (OUT OF SCOPE)
None recorded in CONTEXT.md.
</user_constraints>

## Summary

The phase adds a fifth session-only colour mode `dab` to the exclusive colour-mode ring (reveal > spray > dab > auto > normal) that reuses the photo-spray projected multi-tip `photoTips` bag with every tip painted in the stroke's base colour, on the Medium tool's 8 surface responses AND the Watercolor tool's 11 watercolor-group responses. Locked option (a) means **zero codec / Roto / AQTL change**: dab mode pushes a **null-returning** tip-colour source (`() => null`) through the existing Studio press seam, and the layer's existing wrapper (`AquarelleCanvasLayer.tsx:1186-1197`) records `tipColors` = base hex repeated per emitted tip — the present-iff pair law already validates and replays it (`resolveTipColorFeed` holds the last colour).

Engine work is surgical: (1) `coverRect` drops the `bristle &&` guard so watercolor tips are covered by their spread; (2) the non-bristle arm maps `opacityJitter` per tip by scaling the tip deposit (`c0`/`c1` + cover density) by `1 − opacityJitter × opU`, gated on a present bag so the bag-free path stays byte-identical; (3) the Cmd-print gate gets a dedicated spray-only marker — **`photoPrintBound()` is NOT a valid marker** (Pitfall 1). Four source-text-pin tests pin the exact engine lines being edited and must change in lockstep.

## Anchor Verification — spec vs HEAD `05a1150be`

| Spec anchor | Actual (HEAD) | Status |
|---|---|---|
| `view/aquarelleAutoColor.ts` 113, 116-125, 134, 136-140, 143, 150, 174, 283 | same (setter 115-125; `aquarelleAccordionIdForColorMode` 150-161; `cycleAquarelleColorMode` 174-190; `deactivateAquarelleAutoColorForManualPick` 283-289) | exact |
| `view/PhysicsPaintAutoColorPanels.tsx` 46, 56, 73, 196 | **47, 59, 75-83, 206** | drift +1…+10 |
| `view/PhysicsPaintAutoColorMenu.tsx` accordion spray 238 | 238 | exact |
| `view/RightPanelColorModesTab.tsx` 40, 95 | 40, 95 | exact |
| `sidebar/ForegroundBackgroundSwatch.tsx` 74-84, 145 | 73-81, 145 | drift −1 |
| `view/aquarelleRecordState.ts` 423, 443, 452, ~2017 | 423-429, **439**, **448**, 2017-2029 | drift −4 |
| `engine/AquarelleCanvasLayer.tsx` 538, 1191, 1071 | 538-546, 1186-1197, 1071-1073 | exact/near |
| `PhysicsPaintStudio.tsx` 3214, 8538 | 3214-3225, 8534-8540 | exact |
| `brushBridge.ts` 243-290, 249, 253, ~282, 328 | **234-300**, 249, **255-258**, **296-298**, 328-330 | drift (widened) |
| `playground/Engine.ts` 4319, 5565, 5619-5660, 3021, 3027, 5385 | 4319, 5565, **5618-5798**, 3020-3024, 3027-3033, 5385 | exact/near |
| `playground/brushes.ts` `brushGroupOf` 483, `SURFACE_BRISTLE_RESPONSE_IDS` 551 | 483-485; **`SURFACE_BRISTLE_RESPONSE_IDS` is in `bristles.ts:551-560`** (8 ids), `brushes.ts` imports it | wrong file |
| `adapter/engineAdapter.ts` 352 | 352-360 | exact |
| `payload/toStudioStroke.ts` 116, 135-136, 137, 145, 152 | 116, 135-136, 137, 145, 152-160 | exact |
| `payload/codec.ts` 133, 169 | 133-167, 169-176 | exact |
| `roto/physicsPaintRotoScriptSchema.ts` 648-654 / 812-814; `scriptTimelineCodec.ts` 245 | exact; `SCRIPT_TIMELINE_BINARY_VERSION = 18` | exact |
| `AquarelleToolRow.tsx` 36, 39; `physicsPaintShortcutsHelp.ts` 60 | `{ id: 'brush', label: 'Medium' }` 36; `{ id: 'watercolor', label: 'Watercolor' }` 39; R entry 60 | exact |

## Key Findings

### 1. Mode ring and exclusivity — `view/aquarelleAutoColor.ts`
- `AquarelleColorMode` (134) today `'photo' | 'spray' | 'auto' | 'normal'`; add `'dab'` → `'photo' | 'spray' | 'dab' | 'auto' | 'normal'`, precedence `reveal > spray > dab > auto > normal` in `aquarelleColorMode()` (136-140). [VERIFIED: app/src/components/physic-paint/view/aquarelleAutoColor.ts:134-140]
- Add `aquarelleDabBrushEnabled` + `setAquarelleDabBrushEnabled(next)` following the spray idiom `setAquarellePhotoSprayEnabled` 115-125: side effects before the compare-then-write early return; entering dab clears reveal + spray and turns auto OFF (calls `persistAquarelleAutoColor()` once when auto was ON). Sibling setters that turn on auto/spray/reveal must clear dab; `deactivateAquarelleAutoColorForManualPick` (283-289) also clears dab (spec line 32). [VERIFIED: view/aquarelleAutoColor.ts:115-125, 283-289]
- `persistAquarelleAutoColor` (320-329) writes exactly five keys — dab must NOT be persisted. Never persisted (spec §1, non-goals).
- `cycleAquarelleColorMode` (174-190): `normal → auto → photo → spray → dab → normal`. [VERIFIED: 174-190]
- `AutoColorAccordionId` (143) gains `'dab'`; `AUTO_COLOR_SUB_TAB_LABELS` is a `Record<AutoColorAccordionId, string>` (47) so TS forces `'Dab brush'`; `aquarelleAccordionIdForColorMode` (150-161) maps `'dab' → 'dab'`; `activateAutoColorMode` (59) `'dab'` → `setAquarelleDabBrushEnabled(true)`. [VERIFIED: PhysicsPaintAutoColorPanels.tsx:47, 59]

### 2. Response predicate — avoid the `brushGroupOf` trap
- `brushGroupOf` is `preset.group ?? DEFAULT_MEDIUM_ID` [VERIFIED: packages/efx-watercolor/src/playground/brushes.ts:483-485] and `DEFAULT_MEDIUM_ID = 'watercolor'` [VERIFIED: .../playground/mediums.ts:91]. A `brushGroupOf(...) === 'watercolor'` predicate would wrongly include untagged presets — use an explicit id list like `SURFACE_BRISTLE_RESPONSE_IDS` (8 ids) [VERIFIED: .../playground/bristles.ts:551-560].
- Watercolor response ids (11): `round, detail, rigger, flat, hake, filbert, mop, sponge, spatter, sumi, dagger`.
- Recommended exports from `playground/index.ts` (root does `export * from './playground'`): `WATERCOLOR_RESPONSE_IDS`, `isWatercolorResponseId(brushId)`, and combined `isDabBrushResponseId(brushId, tool)` — `tool === 'brush'` → `isSurfaceBristleResponseId(brushId)`; `tool === 'watercolor'` → `isWatercolorResponseId(brushId)`; everything else false. The `tool` argument is the **app** tool id (`'brush'` = Medium, `'watercolor'` = Watercolor — AquarelleToolRow.tsx:36, 39), NOT the engine tool (watercolor maps to engine `'brush'` via `engineToolForAquarelleTool`).
- Pen 1B: in `BRISTLE_RESPONSE_IDS` (`SURFACE + 'pen'`) but not in surface → excluded by construction. [VERIFIED: brushes.ts:397-416] Blend / Water / Lift false.
- Existing helper for the surface family: `isSurfaceBristleResponseId` = `isSurfaceBristleResponse(presetFor(brushId))` [VERIFIED: brushBridge.ts:328-330].

### 3. Dab gate points (snapshot, live binding, press seam, bridge, UI gate)
- **Snapshot** `aquarelleRecordState.ts:2017-2029` currently:
  ```ts
  const photoTips =
    aquarelleActiveTool.value !== 'lift' &&
    isSurfaceBristleResponseId(selection.brushId) &&
    aquarellePhotoTipsAvailable.value &&
    aquarelleColorMode() === 'spray'
      ? { count: …, spread: …, sizeJitter: …, rotationJitter: …, opacityJitter: … }
      : undefined;
  ```
  Change to: spray branch unchanged (surface + available), plus dab branch — mode `'dab'` + tool not `'lift'` + `isDabBrushResponseId(brushId, activeTool)` and **NO `aquarellePhotoTipsAvailable`**. `buildAquarelleStrokePayload` 2044-2081 spreads the conditional `photoTips`. [VERIFIED: view/aquarelleRecordState.ts:2017-2029, 2044-2081]
- **Live binding** `AquarelleCanvasLayer.tsx:538-546` gate `aquarelleColorMode() === 'spray' && aquarellePhotoTipsAvailable.value` → add the dab branch (same predicate). `applyLiveConfig` re-runs inside the capture-phase pointerdown listener (1615) before the engine sees the press, plus init (1150) and 1781. Also builds the live brush via `buildBrushForStroke(selection.brushId, { … photoTips })` at 502-547. [VERIFIED: engine/AquarelleCanvasLayer.tsx:538-546, 1615]
- **Press seam** `PhysicsPaintStudio.tsx:3214-3225`: outside `mode === 'spray' && available && tool !== 'lift'` it calls `pushAquarellePhotoTipSource(null)`; the spray branch pushes `buildAquarellePickSource().photoSourceSampler ?? (() => null)`. **Dab MUST push `() => null` (a function), not `null`** — `null` makes the sink call `engine.setTipColorSource(null)` and no wrapper runs, so `strokeTipColors` stays empty and the pair (and bag) is dropped at `onStrokeEnd` (Pitfall 4). [VERIFIED: PhysicsPaintStudio.tsx:3214-3225]
- **Bridge** `brushBridge.resolveStrokeBrush` (234-300): `photoSurface = isSurfaceBristleResponse(base)` (249) stays the gate for `sprayDefaultMask` (255-258) and `solidPressureSize` spread (289-291) — the oil-large default stays surface-only (recommended discretion answer: no justification to change; dab never samples the mask anyway because the colour comes from the null-returning source). Extend only the photoTips attach (296-298) from `photoTips !== undefined && photoSurface` to `photoTips !== undefined && (photoSurface || isWatercolorResponseId(base.id))`; watercolor only ever receives a bag from the dab gate. [VERIFIED: playground/brushBridge.ts:234-300]
- **UI gate** `autoColorDabDisabled(disabled)` beside `autoColorSprayDisabled` (`disabled || !aquarellePhotoTipsAvailable.value || aquarelleActiveTool.value === 'lift' || aquarelleSelectedTipId.value === null || !isSurfaceBristleResponseId(aquarelleSelectedTipId.value)` — Panels 75-83): drop the photo-availability check, use `isDabBrushResponseId(aquarelleSelectedTipId.value, aquarelleActiveTool.value)`; Lift and null tip stay out. [VERIFIED: PhysicsPaintAutoColorPanels.tsx:75-83]

### 4. Record — option (a), zero codec change
- Layer wrapper [VERIFIED: engine/AquarelleCanvasLayer.tsx:1186-1197]:
  ```ts
  const unregisterPhotoTipSourceSink = registerAquarellePhotoTipSourceSink((source) => {
    if (source === null) { engine.setTipColorSource(null); return; }
    engine.setTipColorSource((u, v) => {
      const hex = source(u, 1 - v);
      const resolved = (hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase();
      strokeTipColors.push(resolved);
      return resolved;
    });
  });
  ```
  With the dab `() => null` source, every tip records `strokeBaseColor` (lowercase) and the engine converts it via `tipPigmentFor` → base pigment. `onStrokeEnd` writes `snap.photoTips !== undefined && tipColors.length > 0 ? { photoTips: snap.photoTips, tipColors } : {}` (1071-1073; `strokeBaseColor` 949, `strokeTipColors` 953). [VERIFIED: AquarelleCanvasLayer.tsx:949-953, 1071-1073]
- Replay: `resolveTipColorFeed(colors)` (engineAdapter 352-360) iterates and holds the last colour; repeated identical hex is fine. [VERIFIED: adapter/engineAdapter.ts:352-360]
- `isValidTipColors` (codec 169-176) has **no uniqueness constraint** → repeated hex passes; cap `PHOTO_TIPS_MAX_COLORS = 4096` (toStudioStroke 137; `PHOTO_TIPS_COUNT_MIN/MAX` 135-136; `PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'` 145). [VERIFIED: payload/codec.ts:169-176; payload/toStudioStroke.ts:135-145]
- **No edits**: `payload/codec.ts`, `roto/physicsPaintRotoScriptSchema.ts` (pair rules 648-654 / 812-814), `performance/scriptTimelineCodec.ts` (`SCRIPT_TIMELINE_BINARY_VERSION = 18` at 245; pair marker 1138-1144), carriers `physicsPaintRotoDuplicateScript.ts` (192-200, 260-261), `physicsPaintRotoPlayScriptController.ts` (4687-4695, 4738-4739), `view/aquarelleStrokeSelection.ts` (1196-1204, 1269-1270). Existing records stay byte-identical.

### 5. Engine changes — `packages/efx-watercolor/src/playground/Engine.ts`
- **(a) `coverRect`** (5565): `r * (1 + b.sizeJitter + b.scatter + (bristle && b.photoTips !== undefined ? b.photoTips.spread : 0))` → drop `bristle &&` → `(b.photoTips !== undefined ? b.photoTips.spread : 0)`. Bag-free brushes evaluate 0 (byte-identical), bristle+bag unchanged, watercolor+bag now covered. It sits inside the `if (coverAmount > 0 || bristle)` block (coverAmount 5513, coverDensity 5519). [VERIFIED: Engine.ts:5513-5519, 5565]
- **(b) watercolor `opacityJitter`** (locked decision): the per-tip alpha exists only as `const tipBodyAlpha = bristleBodyAlpha * (1 - (photoTips.opacityJitter ?? 0) * opU);` (5632) pushed into the bristle tip tuple, so it is inert on the non-bristle arm. Fix per tip on the non-bristle arm only: `scale = 1 − (b.photoTips.opacityJitter ?? 0) × opU`, `tipAmount = amount × scale`; build `c0`/`c1` from `tipAmount` (currently `const c0 = [c[0] * amount, …]` / `c1 = [c[4] * amount, …]`, 5652-5653) and pass `tipAmount` to `coverageDeposit` (`coverDensity` 5519, `coverageDeposit` 6178-6235) / `brushInk`; gate everything on `b.photoTips !== undefined` so bag-free strokes are byte-identical. Bristle `tipBodyAlpha` law untouched; `opU` draw order (rotation then opacity, presence-gated) untouched. Deposit arm 5688-5691; `brushWet` 5781-5783; relief dilution 5791-5794. [VERIFIED: Engine.ts:5632, 5652-5653, 5688-5691, 5781-5794, 6178-6235]
- **(c) Cmd-print gate** (4319): `if (e.metaKey && tool === 'brush' && this.brush.photoTips !== undefined) tool = 'photoPrint';` — bag is no longer a spray marker; replace with a dedicated spray-only marker (Pitfall 1). The photoPrint guard at 5385 already admits watercolor (`(!isSurfaceBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound()`), so the dab stroke must be stopped by the marker. `dabPhotoPrint = s.tool === 'photoPrint'` 5364; `dabPhotoPrintPress` 5368; `photoPrintBound` 2690-2692; `setTipColorSource` 3020-3024; `tipPigmentFor` 3027-3033. [VERIFIED: Engine.ts:4319, 5364-5385, 2690-2692, 3020-3033]
- Tips build 5618-5635 (3 seeded draws per tip + presence-gated rotation then opacity draws) and tip loop 5642-5798 already run per tip inside `eachDab` (5857+) for any response — no response branching needed beyond (a)/(b).

## Pitfalls

1. **`photoPrintBound()` is NOT a valid spray marker.** `syncPhotoBase` (AquarelleCanvasLayer.tsx:1363-1426) binds the photo base under `reveal ? 'reveal' : spray ? 'spray' : printStrokes.length > 0 ? 'script' : 'off'` — gate `'script'` binds the base whenever the frame holds recorded photoPrint strokes, even while the artist is in dab mode → `photoPrintBound()` true → Cmd+dab would wrongly fire photoPrint. Use a dedicated marker, fail-closed: e.g. `engine.setPhotoSprayArmed(mode === 'spray')` set in `applyLiveConfig` (re-runs at capture pointerdown 1615 before the engine listener; default false), gate `e.metaKey && tool === 'brush' && sprayArmed`; or a `photoSpray` flag carried on the Brush from `resolveStrokeBrush`. Update the source pin `photoPrint.test.ts:956-958` (`"if (e.metaKey && tool === 'brush' && this.brush.photoTips !== undefined) tool = 'photoPrint';"`), and re-check pins at 377, 910-924, 965-968.
2. **`brushGroupOf` trap** — `DEFAULT_MEDIUM_ID = 'watercolor'`; never derive the watercolor family from `brushGroupOf` (Finding 2).
3. **rng draw order** — no extra rng draws when the bag is absent; `opU` draw order unchanged; otherwise the `photo-tips` digest baseline and every other probe baseline move.
4. **Push `() => null`, not `null`** at `handleAquarellePhotoTipsPress` in dab mode — plain `null` skips the recording wrapper → empty `tipColors` → pair dropped → bag lost from the record (and replay).
5. **Source-text pins in lockstep**: `playground/enginePhotoTips.test.ts` line 923 (`tipBodyAlpha` — keep byte-identical), 931 (`coverRect` line — changes), 938-941 (`tips.push` lines — only if the touched pushes change); `playground/photoPrint.test.ts` 956-958 (+ above).
6. **Tool ids** — app `'brush'` = Medium, `'watercolor'` = Watercolor; engine tool for watercolor is `'brush'` (`engineToolForAquarelleTool`). Predicates take the app tool.
7. **UI wiring** — `PhysicsPaintRightPanel.tsx` top-pane Color tab glyph switch 486-498 falls through to `SprayCan` (needs a dab branch; `colorModeId`/`colorModeTabLabel` derive at 282-283); `RightPanelColorModesTab.tsx` needs `'dab'` in `COLOR_MODE_TAB_IDS` (40), its gate special-case (95), a branch in 111-134, a panel branch, and the narrow `void` read (70-72); `PhysicsPaintAutoColorMenu.tsx` needs the fifth accordion (`data-accordion="dab"`, glyph beside `SprayCan`, summary disabled via the dab gate at 245, active accordion 89, `void` reads 81-83); `ForegroundBackgroundSwatch.tsx` `colorSource` 73-81, `sourceIcon` 108-115, `data-color-source` 145, title 165+.
8. **Shortcuts help R entry** (`physicsPaintShortcutsHelp.ts:60`) is already stale (`'Cycle colour mode: normal → Photo reveal → Auto color → Photo spray'` vs the 7c0 cycle order) — write the five-mode order `normal → Auto color → Photo reveal → Photo spray → Dab brush → normal`, mixed case.

## Integration Points & Files

**App** — `view/aquarelleAutoColor.ts`; `view/PhysicsPaintAutoColorPanels.tsx` (new `DabBrushPanel`, clone `PhotoSprayPanel` 206-309 minus the Photo opacity row, ariaLabels `"Dab brush …"`); `view/PhysicsPaintAutoColorMenu.tsx`; `view/RightPanelColorModesTab.tsx`; `view/PhysicsPaintRightPanel.tsx`; `sidebar/ForegroundBackgroundSwatch.tsx`; `view/physicsPaintShortcutsHelp.ts`; `view/aquarelleRecordState.ts` (snapshot 2017-2029; imports line 78); `engine/AquarelleCanvasLayer.tsx` (applyLiveConfig 538-546); `PhysicsPaintStudio.tsx` (press seam 3214-3225; R handler 2899-2901 needs no change — it calls `cycleAquarelleColorMode`).
**App tests to extend** — `view/aquarelleAutoColor.test.ts` (cycle 334, accordion map 531, spray describe 601), `RightPanelColorModesTab.test.ts`, `PhysicsPaintAutoColorMenu.test.ts`, `aquarelleRecordState.photoTipsRecord.test.ts`, `scriptTimelineCodec.photoTips.test.ts`, `ForegroundBackgroundSwatch.test.ts`.
**Package** — `playground/brushes.ts` / `bristles.ts` + `playground/index.ts` (predicate exports; existing exports at 21/43/75-77: `brushGroupOf`, `SURFACE_BRISTLE_RESPONSE_IDS`, `buildBrushForStroke`, `isSurfaceBristleResponseId`, `isTexturedBristleResponse`); `playground/brushBridge.ts` (attach gate 296-298); `playground/Engine.ts` (coverRect 5565, non-bristle opacityJitter, Cmd-print gate + spray marker); new/updated tests per spec Gates line 112.
**Probe** — `probe/medium-engine/probe.ts` photo-tips scene (17792+; `BLENDER_SCENE_BRUSH = 'bristle-round'`), baseline `probe/medium-engine/baselines/photo-tips.json` (digestPaper `3b9d2354`, digestTransparent `60c4867c`, digestWhite `f46dbb85`, digestPigment `35163704`, digestRelief `6abc9dc5`) must stay unchanged; outputs JSON to `/tmp/medium-engine/<gate>.json`, diffed by `compare.mjs` against `baselines/*.json`; every existing baseline digest unchanged.
**Skills** — `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` (new Dab brush section), `efx-paint-solid-bristle/SKILL.md` (keywords), `efx-paint-auto-color/SKILL.md` (five colour modes, dab exclusivity), `efx-studio-paint/SKILL.md` (router keywords).

## Project Constraints (from CLAUDE.md)

- Preact + `@preact/signals` only — never React patterns; consult `efx-preact-reactivity` before touching signals/setters; no `useState`.
- Load `efx-studio-paint` (then the focused paint skill) before changing what the paint looks like; the paint skills before any look/capture/bake change.
- UI copy is never uppercase (no `text-transform: uppercase`, no ALL-CAPS source strings) — mixed case.
- Tests: `vitest run` only (never watch); pnpm (not npm) in `app/`; no test-config hacks; no UI/CSS contract tests.
- Do not run the dev server (the user runs it).

## Gates (spec lines 110-115)

- `pnpm --dir packages/efx-watercolor run build` / `run check` / `exec vitest run`
- `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run`
- Package unit tests: bag + no tip source → every tip base pigment (live == replay digest); watercolor non-bristle arm per tip; coverRect spread reach for non-bristle; Cmd-print gate false on dab (bag present, no spray marker) / true on spray; predicate (8 surface + 11 watercolor, Pen 1B false); `resolveStrokeBrush` attach gate (watercolor bag attached; oil-large default mask stays surface-only).
- App unit tests: mode signal + exclusivity + 5-mode R cycle; accordion id/label/activation; `autoColorDabDisabled` (no photo requirement); snapshot gate (dab + surface or watercolor + not lift → bag; spray unchanged); panel rows bound to shared state; FG cue `data-color-source="dab"`; shortcuts help entry.
- Payload/codec (option a): existing pair tests stay green. Probe: `photo-tips` and every existing baseline unchanged.

## Sources

- SPEC `SPECS/v2.2.1/GSD-QUICK-PROMPT-20-dab-brush-normal-colour.md` (the task law; anchors re-verified) and `261230-jsj-CONTEXT.md`.
- Source files at HEAD `05a1150be` read this session (cited inline with `[VERIFIED: path:lines]`). No web / Context7 lookups — internal phase.

## Metadata

**Confidence breakdown:** Stack/mechanism HIGH (all anchors + quotes read from source); Architecture HIGH (existing seams traced end-to-end: state → snapshot → layer → engine → record → replay); Pitfalls HIGH (derived from actual gate code, incl. the `photoPrintBound` false-positive and the `brushGroupOf` default).
**Research date:** 2026-12-30 · **Valid until:** next change to the photoTips / colour-mode code.
