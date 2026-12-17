# Quick Task 261217-lze: Auto-color — sample the canvas color at press and paint the stroke with it - Context

**Gathered:** 2026-12-17
**Status:** Ready for planning

<domain>
## Task Boundary

Live UAT feature request (2026-12-17, after Phase 66). A brush parameter, shown in the color palette and available on all brushes, named **Auto-color**. When it is ON, the brush samples the color under the pointer — a 2×2, 4×4 or 16×16 px grid around the pointer, average of the colors in the grid — at the moment the artist clicks to paint, sets the brush color in real time, and the stroke paints in that color until the pointer is released.

Scope: this quick is option 1 only (sample once at press, constant for the stroke). The continuous re-sampling mode ("change color every N px while dragging") is a separate later quick — do NOT build it.

</domain>

<decisions>
## Implementation Decisions

### Grid unit
- Screen (CSS) px. The 2×2 / 4×4 / 16×16 grid is measured in screen pixels around the cursor, independent of zoom — matches what the artist sees under the pointer. Document-px footprint = screen px ÷ zoom.

### Grid centre
- On the pointer: the grid is centred exactly on the press position (the first dab lands at the pointer, so the sample matches the paint location).

### After release
- The sampled color stays on the brush (it is now the brush color) — the palette swatch keeps showing it until the next press samples a new one.

### Persistence
- The Auto-color toggle + grid size persist in `app/src/lib/paintPreferences.ts`, alongside the other palette prefs.

### Claude's Discretion
- The grid-averaging law: pick ONE — per-layer grid average then composite, or per-pixel composite then average. The pipette's composite law (`sampleAquarelleStackColor`) is the source of truth for the visible composite bottom→top.
- UI placement/shape of the toggle + grid-size choice inside RightPanelColorTab (and both mount points: PhysicsPaintRightPanel.tsx:496 and PhysicsPaintDetachedTabModal.tsx:338).
- How the synchronous pigment is ensured before the first dab (set synchronously via the existing color flow, or verify tick ordering so `engine.setPigment` lands before the first dab) — must keep live = committed parity with no schema change.
- Exact guards wiring (same guards as the picker: primary button, not playing, not Move/Edit armed) and where in the capture-phase pointerdown the sampling runs.

</decisions>

<specifics>
## Specific Ideas

- Reuse the pipette sampling law in `app/src/components/physic-paint/view/aquarelleColorPicker.ts` — `sampleAquarelleStackColor({stack, clientX, clientY, paintCanvas, beneathCanvas, photoSampler})` (`:212`); its pixel read `sampleCanvasAtUv` (`:190`) is a 1×1 `getImageData(px, py, 1, 1)` that needs an N×N region read + average.
- Reuse the pick handler's plumbing at `PhysicsPaintStudio.tsx:2825` `handleAquarelleColorPick(event, stack)` — `paintCanvas` from `aquarelleEnginePortRef.current?.exportCanvas('transparent', false)`, `beneathCanvas` from `physicPaintStore.getFlattenedFrameExcluding(...)`, `photoSampler` from `createPhotoPickSampler(...)`; writes `handleActiveColorChanged(hex)` + `paintStore.setForeground(hex)`.
- Hook point: the canvas stack's capture-phase pointerdown `PhysicsPaintStudioView.tsx:280-288` `onPointerDownCapture` — runs BEFORE the engine's own pointerdown. Sampling must NOT consume the press.
- Color flow: `handleActiveColorChanged` (`PhysicsPaintStudio.tsx:2784`) → `setSettings({...current, color})` → `color` prop → `AquarelleCanvasLayer.colorRef` (`:657,686`) → per rAF tick `engine.setPigment(pigmentFromHex(colorRef.current))` (`:1427`); the recorded stroke's `color` is `colorRef.current` at stroke end (`:804`).
- Palette UI: `app/src/components/physic-paint/view/RightPanelColorTab.tsx` — the shared HSV + hex + palette picker driving Brush AND Water color through the one `onColorChange` seam (mounted in `PhysicsPaintRightPanel.tsx:496` and `PhysicsPaintDetachedTabModal.tsx:338`).
- Empty sample (nothing visible) → keep the current brush color (never `#000000`).
- Auto-color OFF → byte-identical to today's behavior.

</specifics>

<canonical_refs>
## Canonical References

- `app/src/components/physic-paint/view/aquarelleColorPicker.ts` — pipette sampling law (`sampleAquarelleStackColor`, `sampleCanvasAtUv`, `transmittancePixelToPigment`)
- `app/src/components/physic-paint/view/PhysicsPaintStudio.tsx` — pick handler `handleAquarelleColorPick` (:2825), color flow `handleActiveColorChanged` (:2784), AquarelleCanvasLayer color/pigment wiring
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — `onPointerDownCapture` (:280-288)
- `app/src/components/physic-paint/view/RightPanelColorTab.tsx` — shared palette UI seam
- `app/src/lib/paintPreferences.ts` — persisted palette prefs
- Project skills: `efx-preact-reactivity`, `efx-studio-paint`, `efx-async-orchestration`

</canonical_refs>
