# Quick Task 261217-h8y: pickup over the committed key cache — painting on a reference-stamped key blends with the image - Context

**Gathered:** 2026-12-17
**Status:** Ready for planning

<domain>
## Task Boundary

pickup over the committed key cache — painting on a reference-stamped key blends with the image

## Symptom (live UAT, 2026-12-17, Phase 66)

After the Photo Reference Paint stamps an image into a key, a yellow stroke painted over the stamped image stays flat yellow — no pickup/blend with the image colours. Yellow over blue strokes painted in the same session blends correctly (green mix). Painting over the stamped image behaves like painting on a blank track above the image: the image is not the canvas of the paint.

Spec intent: the stamped image must be ON the paint cache/canvas — a stroke crossing it picks up its colours like it does over paint.

## Root cause (traced — do not re-derive)

- Pickup reads ONLY the engine sheet: `bristleCarrierFS` samples `uInkA + uFixedA` / `uInkB + uFixedB` (`packages/efx-watercolor/src/playground/shaders.ts:852-858`), weights the three taps by `uCover` (`:908-925`), gates on `liftGate` (`:925`) and `wetAt` (`:876`), and mixes on `pickup` (`:957`). The gather's smear reads the same layers through the `bristleCanvasFS` snapshot (`shaders.ts:797`). Blank sheet → `uCover` 0 → `canvasAlpha` 0 → `liftGate` 0 → `pickup` 0.
- The reference Paint writes the stamp into the key payload (committed raster), then ends the live sheet session — `PhysicsPaintStudio.tsx:11233` `aquarelleResetSheetRef` → `AquarelleCanvasLayer.tsx:1330` `resetSheet` → `engine.clear()` (required so the next capture merge doesn't overwrite the stamp).
- The stored raster is bound ONLY as the display underlay: `Engine.ts:6294-6296` binds `uUnderlay` inside `drawDisplay` only (live-compositor, render-only seam `t' = t_sheet × t_base^(1 − cover)`). The pickup shaders never sample it.
- This is the documented KEY = CACHE residual in `.claude/skills/efx-paint-parity-cache/SKILL.md`: "On a first-visit key (blank sheet) the first strokes do not pick up the committed base… The sanctioned direction for base pickup without a re-render is a pickup-side read of the committed cache image (shader change + UAT), never a replay."

## Direction (sanctioned — pickup-side read of the committed cache image)

Make the committed cache image (the underlay already bound by `Engine.setUnderlay` / `AquarelleCanvasLayer.syncUnderlay`, `Engine.ts:2258`) a pickup canvas source in the watercolor engine, gated exactly like the display seam:
- Where the sheet has paint, the sheet wins; where it has none, the base image is the canvas — same law as the display's `t' = t_sheet × t_base^(1 − cover)`: absorbance coefficients add, `c_eff = c_sheet + c_base · (1 − cover)`.
- The carrier (`bristleCarrierFS`) and the gather snapshot (`bristleCanvasFS` + the smear path) must read the same canvas — one source, preview = pickup.
- The base texels must pass the wet gate (`wetAt`, last-touch age × cover) and the `liftGate` cover weight like live paint under the hold-wet law; white texels are no pigment. Decide how a base texel reads wet — do not leave the gate closed.
- The underlay texture is sRGB (display space): the pickup path needs the sheet's 7-absorbance-coefficient space (convert the decoded image once, or an equivalent read).
- Do NOT seed a sheet from the raster or adopt one: that would push the display through the 7-coefficient reconstruction instead of the raw image.

## Guardrails

- Load the skill family first: `Skill("efx-studio-paint")` router → `efx-paint-parity-cache` (KEY = CACHE, capture merge, underlay rules).
- KEY = CACHE: never replay strokes; never rebuild a sheet by replaying the script.
- Display law unchanged — no double count; the base read follows the same gate as the display underlay (unbound while `aquarelleSheetSeeded`).
- Byte-identical baselines with no underlay bound (`uUnderlayOn` 0): neutral-identity and `probe/medium-engine` baselines must stay exact.
- Exports and committed captures stay stroke-only (the underlay is a live-compositor-only seam; the pickup read must not leak into exports).
- No brush/tip/deposit law changes beyond the pickup canvas read; no new UI.
- `vitest run` only — never watch; do not start the dev server.

## Acceptance (live UAT, user side)

1. Paint a reference on a key, then paint a yellow stroke over the stamped image → the stroke picks up the image colours (blend), same as yellow over blue strokes.
2. Same-session blue → yellow pickup unchanged.
3. A key re-opened on its committed cache (first visit, blank sheet) → its first stroke picks up the base.
4. Capture merge / reload / re-render keep the stamped image; export unchanged; probe baselines green.

</domain>

<decisions>
## Implementation Decisions

### Base wetness
- A committed-base texel reads ALWAYS WET: its wetness is its normalized cover weight only, with the age term treated as 0 (no drying window, no hold-wet gating). Pickup over the cached image works any time on the key — minutes after opening it, not just at bind time.

### Coefficient conversion
- The sRGB underlay is converted once, on the GPU, at `setUnderlay` time: one full-screen pass renders the decoded underlay into two 7-absorbance-coefficient textures (same coefficient layout as the sheet's inkA/inkB pair). Both the carrier and the gather snapshot read those coefficient textures — no per-tap conversion in the pickup shaders.

### Base lift weight
- A base texel's weight in the `liftGate` cover channel is the display's own darkness alpha `1 − min(t)` (the same alpha law as `rasterAlpha.ts` / displayFS mode 4). A pale image lifts softly, a dense image lifts at full strength; white texels are zero pigment.

### Claude's Discretion
- Exact coefficient-texture formats/units (must match the ink/fixed coefficient semantics), the conversion pass's placement in the engine (program, texture lifecycle, disposal with `underlayTex`), how the base sample is merged with the sheet sample in the three-tap weighting, and the `bristleCanvasFS`/smear wiring details.
- Whether/how the conversion pass and its textures are refreshed when the underlay URL changes (the existing `setUnderlay` re-upload path).

</decisions>

<specifics>
## Specific Ideas

- Display seam to mirror exactly: `displayFS` mode 4 underlay branch (shaders.ts:3801-3811): `tNew = fromSRGB(lit); tBase = fromSRGB(texture(uUnderlay, uv).rgb); cov = cover; all = min(tNew * pow(tBase, 1 - cov), 1)`.
- Underlay is an opaque transmittance raster (white = no pigment), uploaded RGBA8 with UNPACK_FLIP_Y_WEBGL (`Engine.setUnderlay`, Engine.ts:2258-2279).
- The underlay is bound only while the sheet is blank (`syncUnderlay` binds null while `aquarelleSheetSeeded` or when the cache eye hides it — AquarelleCanvasLayer.tsx:1039-1069). The base pickup read must follow that same gate.
- The sheet's coefficient space: `spectral.ts` (`pigmentFromHex`: sRGB → uncompand → spectral.js 38-band upsampling → −ln → BASIS projection onto 7 coefficients); `coeffsToLinear` is the forward reconstruction.
- Same-paint gate (`samePaint`, cosine 0.975..0.995) compares brush pigment to the canvas coefficients — base coefficients join `canvasA`/`canvasB` for that comparison too.

</specifics>

<canonical_refs>
## Canonical References

- `.claude/skills/efx-studio-paint/SKILL.md` — the one dab law and the paint skill router
- `.claude/skills/efx-paint-parity-cache/SKILL.md` — KEY = CACHE law, the underlay-binds-only-under-blank-sheet rule, and the documented first-visit pickup residual this task closes
- `.claude/skills/efx-paint-parity-cache/references/compositing-parity.md` (if present)
- Description root-cause citations: `packages/efx-watercolor/src/playground/shaders.ts:797,852-858,876,908-925,957`; `Engine.ts:2258-2279,6294-6296`; `AquarelleCanvasLayer.tsx:1039-1069,1330`; `PhysicsPaintStudio.tsx:11233`

</canonical_refs>
