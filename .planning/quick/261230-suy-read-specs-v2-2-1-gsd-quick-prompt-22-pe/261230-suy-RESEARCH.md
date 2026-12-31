# Quick 22: Pen 1B photo reveal / spray / dab + Dab brush in Photo reveal — Research

**Researched:** 2026-12-30
**Domain:** efx-watercolor WebGL engine (shader permutations + tip loop) + app record/live gates
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Probe rows**
- The two new probe rows are plain Pen 1B strokes with the photo colour options — photo reveal (photoPrint) and photo spray / reveal+dab — NOT a new brush. They use the existing Pen 1B brush id and a photo base bound via `engine.setPhotoBase` (the photo-blend scene precedent).
- Append the rows to the existing `photo-tips` scenario; re-record `baselines/photo-tips.json`. Every existing baseline digest stays byte-identical.

**Pen 1B spray/dab tip source**
- Pen 1B uses its OWN tip: its texture selection when chosen, else its procedural / default tip — never the surface default dab image. `sprayDefaultMask` stays surface-only. `solidPressureSize` stays surface-only.

**Flag naming**
- The pointerdown-only Stroke flag is named `sprayCmdPrint: boolean` exactly as the spec suggests. Default false in the `scriptBegin` literal and the pointerdown literal; set true ONLY where the pointerdown Cmd override retools a spray press to `photoPrint` (Engine.ts:4338). Never recorded.

### Claude's Discretion
- Any remaining implementation mechanics (exact test names, probe row key names, helper internals) following the spec.

### Specific Ideas
- Spec is the authority: `SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md` — anchors verified against `cd9938729` (HEAD).
- `SURFACE_BRISTLE_RESPONSE_IDS` stays the 8 surface responses; Pen 1B never compiles a surface permutation (2026-12-09 ruling stands). The pen print runs the NEUTRAL print gather.
- Quick 21 lock narrows to Photo spray only: `dabModeLocked = dabColorMode === 'spray'`; the reveal lock and its title leave.

### Canonical References
- SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md (the task law, requirement sections, acceptance table, gates)
- .claude/skills/efx-paint-photo-placement/SKILL.md (photo placement print law)
- .claude/skills/efx-paint-solid-bristle/references/shared-engine.md + references/photo-tips.md (surface routing, photoTips bag)
- .claude/skills/efx-paint-auto-color/SKILL.md (colour-mode gates)

### Deferred Ideas (OUT OF SCOPE)
- None recorded in CONTEXT.md.
</user_constraints>

## Summary

Quick 22 widens three photo/dab paths to Pen 1B (`'pen'`) and lets the Photo reveal stroke scatter under the Dab brush. **All spec anchors match HEAD `cd9938729`**; the only drift is cosmetic (`AquarelleGlobalsPanel.tsx` dab-group JSX is 660-717, spec wrote 660-713). Every named new symbol (`gatherPrintNeutral`, `printGatherNeutralProgram`, `sprayCmdPrint`, `BRISTLE_PRINT_GATHER_NEUTRAL`, `bristle*PrintNeutralFS`, `isBristleResponseId`) is confirmed net-new.

Engine: (a) print guard admits `isBristleResponse(this.brush)`; (b) 4 new neutral print shader exports derived from the **extended** `BRISTLE_GATHER` via the shipped `photoPrintDeposit`/`Cover`/`Marker` helpers; (c) `gatherProgram` non-surface print branch inserted between lines 6764 and 6765 (before `basePickupActive`); (d) tip-loop condition keyed on new pointerdown-only `sprayCmdPrint`; (e) `tipColorSource` condition. App: new `isBristleResponseId`, attach gate `isBristleResponse(base) || isWatercolorResponse(base)`, three spray gates + `isDabBrushResponseId('brush')` switch to it, dab colour-mode arm gains `photo` (snapshot / live bind / press seam), Globals panel lock spray-only.

**Primary recommendation:** follow the spec verbatim; the one real trap is the name `BRISTLE_GATHER_NEUTRAL` — it is the NON-extended gather (no `g.shape`), so `BRISTLE_PRINT_GATHER_NEUTRAL` must derive from `BRISTLE_GATHER`, never from `BRISTLE_GATHER_NEUTRAL`.

## Critical Pitfalls

### P1 — `BRISTLE_GATHER_NEUTRAL` collision (derive from `BRISTLE_GATHER`)
- `shaders.ts:2216` `export const BRISTLE_GATHER = bristleGatherSource(true);` (extended — computes `g.shape`)
- `shaders.ts:2218` `export const BRISTLE_GATHER_NEUTRAL = bristleGatherSource(false);` — NOT extended, no `g.shape`. [VERIFIED: packages/efx-watercolor/src/playground/shaders.ts:2216-2218]
- Print alpha reads `g.shape` — [VERIFIED: shaders.ts:4590] `'float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * uPrintOpacity * step(1.0 / 255.0, texture(uPrintB, vUv).a);'`
- The helpers substitute the exact `BRISTLE_GATHER` substring — [VERIFIED: shaders.ts:4597-4609] `photoPrintDeposit`/`photoPrintCover` `.replace(BRISTLE_GATHER, () => gather)`; `photoPrintMarker` 4636-4638 does the same.
- New exports beside 2269-2272: `export const BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`;`
- New FS beside 4611-4646: `bristleDepositPrintNeutralFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_NEUTRAL)`, `bristleCoverPrintNeutralFS = photoPrintCover(bristleCoverFS, …)`, `bristleCoverLayerPrintNeutralFS = photoPrintCover(bristleCoverLayerFS, …)`, `bristleMarkerPrintNeutralFS = photoPrintMarker(bristleMarkerFS, …)`.
- Do NOT touch existing shader exports or the helpers — surface print shaders are hash-pinned (P10).

### P2 — `gatherProgram` insert point (Engine.ts:6764 → 6765)
- Line 6764 is the `}` closing the `isSurfaceBristleResponse` block; line 6765 is [VERIFIED: Engine.ts:6765] `if (this.basePickupActive()) return this.baseGatherProgram(which, false);`
- Insert between them, mirroring the surface print branch at [VERIFIED: Engine.ts:6733]:
  `if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherNeutralProgram(which);`
- Only the four `which` values — `bristleRelief` (present in the union, Engine.ts:6719) is NOT print-swapped; relief stays on `bristleReliefUnifiedFS = bristleReliefUnifiedSource(BRISTLE_GATHER)` (shaders.ts:4651).
- Existing pin at photoPrint.test.ts:542-548 requires `surfaceAt < printAt < baseAt` (slice `private gatherProgram(` → `private featherLawActive(`) and `printGatherProgram` defined above `gatherProgram` (513-516). Put `printGatherNeutralProgram` immediately after `printGatherProgram` (6681-6716), before `gatherProgram` (6718).

### P3 — Layer path is the same `gatherProgram` (no separate code)
- `layerStrokeActive` already admits Pen 1B + photoPrint — [VERIFIED: Engine.ts:1781-1783] `return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive()) && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);`
- `bristleLayerInk` gathers via `this.gatherProgram('bristleDeposit')` (7383), `'bristleCoverLayer'` (7414), fallback `'bristleMarker'` (7442) — the new branch covers all three.

### P4 — `printGatherNeutralProgram` + `gatherPrintNeutral` field
- Field beside the print lazy fields — [VERIFIED: Engine.ts:955-958] `private gatherPrint: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;` → add `private gatherPrintNeutral: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;`
- Method `private printGatherNeutralProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {` — single lazy literal of the 4 `*PrintNeutralFS` programs; **no offset / corner variants** (Pen 1B has `tipOffset === 1`, no corner — surface-only features).

### P5 — Tip loop condition (Engine.ts:5640) + seeded draw order
- Current [VERIFIED: Engine.ts:5640]: `if (b.photoTips === undefined || this.dabPhotoPrint) {`
- New: `if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {`
- Scatter branch untouched; draw order must stay: [VERIFIED: Engine.ts:5647-5651] `const a = frame + this.rng() * Math.PI * 2;` → `const m = Math.sqrt(this.rng()) * photoTips.spread * dr;` → `const tr = dr * (1 - photoTips.sizeJitter * this.rng());` → `const rotU = photoTips.rotationJitter !== undefined ? this.rng() : 0;` → `const opU = photoTips.opacityJitter !== undefined ? this.rng() : 0;`
- Non-print path unchanged (`dabPhotoPrint` false → identical condition). Recorded photoPrint + bag replays scatter (replay flag false); recorded photoPrint without bag stays single-tip.

### P6 — Tip colour source (Engine.ts:5672)
- Current [VERIFIED: Engine.ts:5672]: `b.photoTips !== undefined && !this.dabPhotoPrint && this.tipColorSource !== null`
- New: `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null`
- Reveal+dab: press seam pushes `() => null`; the layer wrapper — [VERIFIED: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:1215-1216] `const resolved = (hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase();` / `strokeTipColors.push(resolved);` — records one base-colour hex per tip → pair gate [VERIFIED: AquarelleCanvasLayer.tsx:1093-1095] `...(snap.photoTips !== undefined && tipColors.length > 0 ? { photoTips: snap.photoTips, tipColors } : {}),`
- Spray Cmd print: flag true → source never called → `tipColors` empty → pair absent → replay single neutral tip (orb-2 law preserved).

### P7 — `sprayCmdPrint` insertion points (pointerdown-only, never recorded)
- `Stroke` interface: add `sprayCmdPrint: boolean;` next to `smoothRelief` / `photoFluid` ([VERIFIED: Engine.ts:533] `smoothRelief: boolean;`, [VERIFIED: Engine.ts:540] `photoFluid: boolean;`).
- `scriptBegin` literal (`Engine.ts:2985-2996`): add `sprayCmdPrint: false,`.
- Pointerdown literal (`Engine.ts:4351-4362`): the retool at [VERIFIED: Engine.ts:4338] `if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';` mutates `tool` — compute the boolean **before** that line, e.g. `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;`, then put `sprayCmdPrint,` in the literal. Never test `tool` after 4338.
- Never recorded: no record/codec/payload change; replay strokes enter via `scriptBegin` → false.
- `photoSprayArmed` is armed by [VERIFIED: AquarelleCanvasLayer.tsx:569] `engine.setPhotoSprayArmed(sprayEnabledForSelection);` — after req 2 widens `sprayEnabledForSelection`, Pen 1B spray arms it, so Cmd press retools on Pen 1B spray (acceptance row 6). No extra change.

### P8 — Predicate + attach gate
- `isBristleResponseId(brushId)` = `isBristleResponse(presetFor(brushId))` — add beside [VERIFIED: brushBridge.ts:331-333] `export function isSurfaceBristleResponseId(brushId: string): boolean { return isSurfaceBristleResponse(presetFor(brushId)) }` and `isWatercolorResponseId` (341-343); re-export in `index.ts:77-87` (list lines 78-82: `buildBrushForStroke, isDabBrushResponseId, isSurfaceBristleResponseId, isTexturedBristleResponse, isWatercolorResponseId,`).
- `resolveStrokeBrush` attach gate ONLY — [VERIFIED: brushBridge.ts:299-301] `...(photoTips !== undefined && (photoSurface || isWatercolorResponse(base)) ? { photoTips: copyPhotoTips(photoTips) } : {}),` → `isBristleResponse(base)` in place of `photoSurface` (add the import). `sprayDefaultMask` stays surface-only — [VERIFIED: brushBridge.ts:256-259] `photoTips !== undefined && photoSurface && (textureId === null || textureId === '')`; `solidPressureSize` stays surface-only (290-292 `solidPressureSize !== undefined && photoSurface`). Rewrite comment 293-298.
- `isDabBrushResponseId` — [VERIFIED: brushBridge.ts:352-356] `if (tool === 'brush') return isSurfaceBristleResponseId(brushId)` → `return isBristleResponseId(brushId)`; `'watercolor'` untouched; update comment 345-351 ("Pen 1B is in neither family").
- `isBristleResponse` = 9 bristles — [VERIFIED: brushes.ts:397] `const BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen']);`

### P9 — Guard (Engine.ts:5404) + comment
- Current [VERIFIED: Engine.ts:5404]: `if (this.dabPhotoPrint && ((!isSurfaceBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;`
- New: `if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;`
- Rewrite the comment at 5400-5403 (still says "Pen 1B stays excluded"). `isBristleResponse` already imported in Engine.ts (used at 1783). Shared print law unchanged: `bristleInk` `if (!this.dabPhotoPrint)` arms (7174/7207/7223); marker stays surface-only (7241 `if (isSurfaceBristleResponse(this.brush))`).

### P10 — Byte-identical baseline guardrail
- Every engine change is gated on `this.dabPhotoPrint` (guard, gatherProgram branch) or on `b.photoTips` with the flag (tip loop, tipColorSource) → non-print / non-bag paths evaluate exactly as before. Additive shader exports only — never edit `BRISTLE_GATHER`, `BRISTLE_GATHER_NEUTRAL`, `BRISTLE_PRINT_UNIFORMS` or the `photoPrint*` helpers.

## Integration Points (app gates)

| File | Line | Current (verbatim) | Change |
|---|---|---|---|
| `view/aquarelleRecordState.ts` | 2107 | `isSurfaceBristleResponseId(selection.brushId) &&` | → `isBristleResponseId(selection.brushId) &&` (spray arm) |
| | 2110 | `(colorMode === 'normal' \|\| colorMode === 'auto') &&` | → add `\|\| colorMode === 'photo'` (dab arm) [VERIFIED: aquarelleRecordState.ts:2103-2119] |
| | imports 58-59 | `isDabBrushResponseId,` / `isSurfaceBristleResponseId,` | add `isBristleResponseId,` — KEEP `isSurfaceBristleResponseId` (still used at 2078 tipOffset, 2089 solidPressureSize) |
| `engine/AquarelleCanvasLayer.tsx` | 513 | `isSurfaceBristleResponseId(selection.brushId);` | → `isBristleResponseId(selection.brushId);` (`sprayEnabledForSelection`, 510-513) |
| | 516 | `(colorMode === 'normal' \|\| colorMode === 'auto') &&` | → add `\|\| colorMode === 'photo'` (`dabEnabledForSelection`, 514-518) [VERIFIED: AquarelleCanvasLayer.tsx:510-518] |
| | imports 30-31 | `isDabBrushResponseId,` `isSurfaceBristleResponseId,` | swap line 31 to `isBristleResponseId,` (only use was 513) |
| `PhysicsPaintStudio.tsx` | 3231 | `(mode === 'normal' \|\| mode === 'auto')` | → add `\|\| mode === 'photo'` (press seam; `() => null` source unchanged) [VERIFIED: PhysicsPaintStudio.tsx:3229-3245] |
| `view/PhysicsPaintAutoColorPanels.tsx` | 86 | `!isSurfaceBristleResponseId(aquarelleSelectedTipId.value)` | → `!isBristleResponseId(aquarelleSelectedTipId.value)`; import line 20 swap [VERIFIED: PhysicsPaintAutoColorPanels.tsx:80-88] |
| `view/AquarelleGlobalsPanel.tsx` | 216 | `const dabModeLocked = dabColorMode === 'photo' \|\| dabColorMode === 'spray';` | → `const dabModeLocked = dabColorMode === 'spray';` |
| | 217-221 | `const dabModeLockedTitle = dabColorMode === 'spray' ? 'Photo spray — the spray uses the dab with photo colour' : dabColorMode === 'photo' ? 'Photo reveal — the photo print does not use the dab' : undefined;` | → spray-only ternary, else `undefined`; comments 206-210 and 655-659 mention the reveal lock — rewrite [VERIFIED: AquarelleGlobalsPanel.tsx:211-221, 660-717] |

Unchanged (verified): `aquarelleStrokeTool()` (1002-1006, reveal → `'photoPrint'`); bag bind 555-563; `setPhotoSprayArmed` 569; pair gate 1093-1095; tip-source wrapper 1208-1219; `dabBrushVisible` 203-205 (predicate widens); tipOffset / solidPressureSize snapshot gates 2077-2080, 2088-2091.

## Tests to Rewrite (not delete)

| File | Where | What changes |
|---|---|---|
| `packages/.../photoPrint.test.ts` | 376-378 `PRINT_GUARD`; 667-668 | new guard literal (P9); assertion `"brushGroupOf(this.brush) !== 'watercolor'"` stays, add `isBristleResponse(this.brush)` |
| | 666-710 admission test | "Pen 1B stays out" → pen admitted (697-702 `isBristleResponse(pen)` true satisfies the guard) |
| | 512-549 gatherProgram pins | add `private gatherPrintNeutral:`, `private printGatherNeutralProgram(`, the 4 Neutral FS literals; keep surface assertions |
| | 954-963 pointerdown pin 957 | keep; add `sprayCmdPrint` pin (computed before the retool) |
| | 971-974 orb-2 pins | 972 → `'if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {'`; 973 → `'b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null'` |
| `packages/.../brushBridge.test.ts` | 682-698 | pen now attaches the bag (`'photoTips' in pen` true), still never the default mask (`pen.textureId === null`, `pen.tipData === DEFAULT_MASK` false) |
| | 775-779 | `isDabBrushResponseId('pen', 'brush')` → true; `('pen', 'watercolor')` stays false |
| | 791-799 root exports | add `isBristleResponseId`; 452-471 `isSurfaceBristleResponseId('pen') === false` unchanged |
| `packages/.../enginePhotoTips.test.ts` | new behaviour tests | print + bag scatters (per-tip calls / digest), sprayCmdPrint → single tip + no source call, source called for print-scatter; fixture via `engine.setPhotoBase(canvas)` (Engine.ts:2792) |
| `app/.../aquarelleRecordState.photoTipsRecord.test.ts` | 382 | matrix `['round', 'pen', 'flat']` — pen now yields the bag (normal/auto/photo dab); keep cross-family drops |
| | 659-669 | "with the toggle ON in Photo reveal mode, dab contributes no bag" → reveal + dab now yields the bag |
| | 695-719 | pen drop test (711-712) → pen attaches; add spray-mode-still-locks-dab |
| `app/.../AquarelleGlobalsPanel.test.ts` | 1965-1990 | reveal lock test → reveal interactive (no title, toggle enabled); 2014-2041 subscription test flips (2036/2037); 2092-2095 pen on Medium shows the dab group; keep spray lock + title |
| `app/.../PhysicsPaintAutoColorMenu.test.ts` | 1172-1174; 1406 | pen spray disabled → enabled; `toContain('isSurfaceBristleResponseId')` → `isBristleResponseId` |
| `app/.../RightPanelColorModesTab.test.ts` | 378-380 | pen spray tab disabled → enabled |

## Probe Integration (`packages/efx-watercolor/probe/medium-engine/`)

- Scenario `photo-tips` starts at `probe.ts:17809`; rows assembled at 18240-18256 (`rows: { colourPosition, replayDigest, liveVsReplay, perf, jitter }`, `pass:` conjunction). Append two rows (key names discretion) and fold their `pass` in.
- Strokes are driven engine-direct: `engine.scriptBegin('brush', first.x, first.y, first.p, 'Stroke')` + `live.queue.push(...)` + `engine.tick(END_DT)` + `engine.scriptEnd()` (e.g. 17949+). `'photoPrint'` is a first-class `Tool` — [VERIFIED: Engine.ts:94] `export type Tool = 'brush' | 'water' | 'blender' | 'lift' | 'photoPrint';` and [VERIFIED: Engine.ts:631] `photoPrint: 'Photo print'` label. Pen 1B print row: `engine.setBrush(buildBrushForStroke('pen', …))`, `engine.setPhotoBase(canvas, 1)`, `engine.scriptBegin('photoPrint', …)`.
- `engine.setPhotoBase(source, opacity = 1)` exists — [VERIFIED: Engine.ts:2792] `setPhotoBase(source: HTMLCanvasElement | HTMLImageElement | null, opacity = 1): void {` — and is **not called anywhere in probe.ts today** (grep: zero hits). The photo-blend scene's synthetic canvas precedent is probe.ts:17255 (`document.createElement('canvas')`) + `createPhotoEvent` at 17273 — but it binds `adapter.setUnderlay(photoCanvas, false)` (17482/17512), the UNDERLAY path, not the photo base; do not reuse it for the print row.
- Synthetic 2-colour source already in the scenario: [VERIFIED: probe.ts:17835-17836] `const photoTipsSource = (u: number, _v: number): string => u < 0.5 ? BLENDER_MIX_RED : BLENDER_MIX_BLUE` — draw onto a canvas for `setPhotoBase`.
- `run.mjs` writes only `/tmp/medium-engine/<gate>.json` (never `baselines/`); re-record = copy to `baselines/photo-tips.json`. Command: `node run.mjs --gate photo-tips --scenario photo-tips` (default sheet 512, run.mjs:631; ships `wc/default-oil-large`, run.mjs:1106-1110).
- `baselines/photo-tips.json` holds whole-canvas digests (`digestPaper 3b9d2354`, `digestTransparent 60c4867c`, `digestWhite f46dbb85`, `digestPigment 35163704`, `digestRelief 6abc9dc5`, `byteLength 1048576`, `visibleAlphaSamples 6098`, `visibleAlphaWorstAt "x=154,y=240"`) → appending rows changes them; that IS the re-record. `compare.mjs` is generic (digests + alpha-law FIELDS, no photo-tips special case) — every OTHER `baselines/*.json` must stay byte-identical (skill doc: "the baselines git check only allows `photo-tips.json` changed", photo-tips.md:485-486).

## Skill Docs to Update

- `.claude/skills/efx-paint-photo-placement/SKILL.md:168-170` — "Pen 1B stays excluded (neither a surface response nor a watercolor response)" → admitted via `isBristleResponse`; document the 4 neutral print gathers + non-surface branch.
- `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md:51-57` — "Pen 1B exception … Do not re-add `pen` to the surface set" → add: photo/dab tools now admitted; surface routing unchanged.
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md:361-364` — "Pen 1B / Blend / Water / Lift stay out." + attach gate `isSurfaceBristleResponse(base) || isWatercolorResponse(base)` → `isBristleResponse(base)`; three spray gates; probe scene 428-501; baseline line 442-443; dab lock spray-only; reveal + dab scatter.
- `.claude/skills/efx-paint-auto-color/SKILL.md:250-253` — dab gate `(colorMode === 'normal' || colorMode === 'auto')` → `normal | auto | photo`; 263-266 record gate; 426-434 Paint-tab dab group lock (reveal arm removed); description keywords line 3.

## Validation Architecture

| Property | Value |
|---|---|
| Framework | vitest |
| Package tests | `pnpm --dir packages/efx-watercolor exec vitest run` |
| App tests | `pnpm --dir app exec vitest run` |
| Type check | `pnpm --dir app exec tsc --noEmit` |
| Package build/check | package vitest + build/check green (spec Gates) |
| Probe | `cd packages/efx-watercolor/probe/medium-engine && node run.mjs --gate photo-tips --scenario photo-tips`, copy → `baselines/photo-tips.json`, `node compare.mjs photo-tips` exits 0 |

- CLAUDE.md: `vitest run` only — never watch mode; do not run the server.
- Wave 0 gaps: none — existing files rewritten + new tests in `enginePhotoTips.test.ts` / `brushBridge.test.ts`. Spec §Gates lists the new unit requirements (isBristleResponseId 9 true; isDabBrushResponseId('pen','brush') true; buildBrushForStroke pen bag + never default mask; snapshot gate; live gates; autoColorSprayDisabled; GlobalsPanel lock; engine pins + behaviour).

## Package Legitimacy Audit

None — no new package installed (engine + app code only).

## Environment Availability

Skipped — no external dependencies; vitest / tsc / probe run via existing pnpm scripts.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| — | None — all claims verified against HEAD cd9938729 this session or cited from the spec | — | — |

## Open Questions

None — the spec is the task law; the one drift (Globals JSX end 717 vs 713) is cosmetic.

## Sources

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md` (task law)
- Engine.ts, shaders.ts, brushBridge.ts, brushes.ts, index.ts — verified at HEAD cd9938729 (quotes inline)
- App gates: aquarelleRecordState.ts, AquarelleCanvasLayer.tsx, PhysicsPaintStudio.tsx, PhysicsPaintAutoColorPanels.tsx, AquarelleGlobalsPanel.tsx
- probe.ts, run.mjs, baselines/photo-tips.json, compare.mjs
- Skill docs: efx-paint-photo-placement, efx-paint-solid-bristle (shared-engine, photo-tips), efx-paint-auto-color

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries; every anchor verified.
- Architecture: HIGH — branch ordering, layer path, seeded draw order read from source.
- Pitfalls: HIGH — shader naming collision, flag insertion order, test pins read from source.

**Research date:** 2026-12-30
