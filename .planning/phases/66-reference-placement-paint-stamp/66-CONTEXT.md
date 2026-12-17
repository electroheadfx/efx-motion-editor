# Phase 66: Reference Placement & Paint Stamp - Context

**Gathered:** 2026-12-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Users place the imported reference source with the existing reference tools — move, resize, rotate via the transform handles, transparency via the overlay opacity — with the ghost showing exactly what Paint will stamp; the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring the transform, the overlay opacity and the image alpha. The placement stays usable so repeated Paints accumulate on the same key. No brush path anywhere in the flow.

Delivers:

- **Placement** with the existing reference tools (move/resize/rotate handles, overlay opacity slider) — preview = render: the ghost and the stamp share one transform mapping and the same sampling.
- **Paint button** in the Photo Reference modal: a full-width primary footer button that raster-composites the placed source into the current track's current key image — source-over, straight alpha, repeatable.
- **Current-key targeting** with explicit disabled states and per-state reasons (no source, empty cell, generated/interpolated cell, hidden reference, opacity 0%, playback, missing asset).
- **Scripted key handling**: Paint rasterizes the key directly — script + durable base purged (Raster-action precedent), no confirmation modal (D-09 superseded 2026-12-17, commit `451af6bf0`).
- **Composite law**: source-over at the key's resolution, `alpha = source alpha × overlay opacity`, straight (non-premultiplied) alpha, transparent texels leave the key pixels untouched, deterministic; no Paint ⇒ key image byte-identical.

Requirements in scope: **PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12**.

Does **not** add:

- Undo / redo (PROJ-08), key-script interplay / durability (PROJ-09), sheet-cache invalidation (PROJ-10) — Phase 67 ("Projection Commit Integrity").
- Relief × paper-grain mix (PROJ-13) — Phase 68.
- Brush/tip path (PROJ-12): no engine dab/deposit, no `deriveMask`/tip-import change, no RGBA tip management.
- PBR shading of the converted Specular/Gloss/Normal/AO maps; image bytes in scripts; tiling / animated projections / live decal layer; a new document render target beyond the key image; a `.mce` schema break; multi-key / multi-track projection in one action.

</domain>

<decisions>
## Implementation Decisions

### Paint button UX

- **D-01:** **The Paint button is a full-width primary footer button** at the bottom of the Photo Reference dialog content, below the existing Import/Replace + Remove actions row (`physics-paint-photo-reference-actions`). Label **"Paint"** with a **stamp-style icon** — no brush imagery (consistent with "no brush path").
- **D-02:** **Shortcut = Cmd/Ctrl+Enter, modal-focused only.** The chord fires only while the Photo Reference modal is focused (the modal already owns a keydown handler for Escape). No new global shortcut, no single-key shortcut.
- **D-03:** **Post-Paint feedback = a transient Studio operation capsule message** (e.g. "Painted to key"). No persistent message or warning line added to the modal; nothing on success beyond the capsule.

### Disabled states (PROJ-06)

- **D-04:** **Disabled controls use the native `disabled` attribute with a specific per-state reason in the button `title`** (never a styled-but-enabled button). Locked reasons:
  - no source → `No source imported` (existing copy)
  - empty cell at the current frame → `No key at this frame`
  - generated/interpolated cell → `Interpolated cell — select a real key`
  - reference hidden in Studio → `Reference hidden in studio`
  - overlay opacity 0% → `Overlay opacity is 0%`
  - playback (isPlaying) → disabled with a visible reason
  - missing source asset → disabled (existing missing state; spec verification §8.8)
  - (no current key generally → disabled with a visible reason; PROJ-06)
- **D-05:** **Reference hidden in Studio (`visibleInStudio` false) disables Paint.** The ghost is the preview — no ghost, no paint; it keeps the preview = render contract.
- **D-06:** **Overlay opacity 0% disables Paint** (reason `Overlay opacity is 0%`): `alpha = source alpha × 0` would leave the key byte-identical, so the click would be an invisible no-op.
- **D-07:** **Playback disables Paint** with a visible reason: the ghost is not drawn during playback (D-14 of Phase 50) and the current key is unstable while the playhead moves.

### Scripted key fate (q1 stamp seam, shared with Phase 67)

- **D-08:** **Paint rasterizes the key.** The stamp composites onto the key's **rendered image** (exactly what the ghost shows) and the key's aquarelle **script is purged** — the Raster-action precedent (quick-261025-awl): both script stores + durable base cleared; engine ledger cleared and the retained raster reloaded BEFORE any purge, every pre-purge failure changes nothing. The key becomes a flat raster; later strokes start a fresh script over the stamped raster (the post-Raster partial-arrival ledger path). **Undo (Phase 67) must also restore the purged script** (the undo descriptor pairs image + script + durable base). — **Reversibility:** costly — the Phase 67 undo descriptor and cache invalidation must pair the stamp with a script purge; changing the fate later rewires undo and the durable-base rules.
- **D-09 (superseded 2026-12-17, commit `451af6bf0`):** **Paint directly — no confirmation.** Live UAT showed the Cancel-first confirmation modal was unreliable, and the user chose direct Paint: every Paint click and Cmd/Ctrl+Enter stamps immediately, on scripted keys too (the script + durable base are still purged silently per D-08). Original decision: the first Paint on a scripted key opens a Cancel-first confirmation (Raster header-action precedent) naming that the script will be cleared.

### Stamp geometry (q3 resampling, q4 composite space)

- **D-10:** **Clip at the key bounds.** The source is drawn at its natural size × transform (the same mapping the ghost uses); pixels beyond the key's edges are simply not written. No auto-fit, no key resize, no rescale.
- **D-11:** **Resampling = prefiltered downscale (area/mipmap-like) + bilinear rotation**, with the **ghost sharing the same sampling/mapping** so preview = render holds at any zoom (a 4K decal shrunk onto a 1080p key must not alias/shimmer). — **Reversibility:** costly — the sampling law is shared by ghost + stamp; changing it later touches both surfaces and the preview-parity proof.

### Locked by the milestone spec (do not re-litigate)

- **D-12:** **Composite law (PROJ-07):** source-over at the key's resolution; `alpha = source alpha × overlay opacity`; straight (non-premultiplied) alpha; transparent texels leave the key pixels untouched; same source bytes + transform + opacity ⇒ identical pixels; with no Paint the key image is byte-identical to the baseline.
- **D-13:** **Preview = render (PROJ-03):** the ghost and the stamp share ONE transform mapping (not two) — `transform.x/y` in project px from canvas center, `rotation` degrees, `scaleX/scaleY` on the natural source size, `zoom` = project→working scale (`getReferenceBounds` / `transformBoundsCore` geometry).
- **D-14:** **Target (PROJ-06):** always the current track and the current key — the selected real key of the active track (`currentPhysicalCell` kind `real` at the current frame); disabled with a visible reason when there is no current key, including a generated/interpolated cell.
- **D-15:** **Repeat (PROJ-05):** after a Paint the placement stays usable — moving the source and Painting again, or picking another image and Painting, accumulates every projection on the same current key. The single-select reference picker (Phase 65 D-16) means one placed image at a time.
- **D-16:** **No brush path (PROJ-12):** the image is never a brush tip or a stroke tool — no engine dab/deposit, no tip changes (`deriveMask`/tip import untouched), no RGBA tip management.
- **D-17:** **Phase 65 carry (65-CONTEXT D-09 note):** the reference hydrate's 2048-px decode cap must NOT re-downscale the source at stamp time — ghost/render parity. The stamp uses the same decoded source the ghost draws from (`physicPaintStore.getDecodedImage` / the resolved source verdict).

### Claude's Discretion

- ~~Exact confirmation dialog markup/copy for the scripted-key confirmation beyond the Cancel-first contract~~ (moot — D-09 superseded; no confirmation surface).
- Exact stamp-style icon glyph (lucide) and CSS for the footer button; the capsule message copy ("Painted to key" is the example).
- Exact wording where the user gave examples ("e.g.") for the disabled reasons.
- Where the composite code lives (pure module vs renderer helper), the concrete resampling implementation satisfying D-11 (the law, not the filter kernel), and how the ghost and stamp share the sampling code.
- How the composited key image is re-encoded into the key payload (WebP-lossless bytes contract, `PhysicPaintRotoRealKeyPayload` width/height), subject to the determinism law (D-12).
- How "the key's resolution" is resolved in px (key payload width/height vs project resolution) — the shared mapping converts project px → key px.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone spec + planning

- `SPECS/v2.2.1/image-projection-decals.md` — the milestone source of truth: PROJ-01..13, §5 design questions (q1/q2/q3/q4/q7/q8 for this phase), §6 out of scope, §7 guardrails, §8 verification plan, §9 anchors.
- `SPECS/v2.2.1/README.md` — milestone index.
- `.planning/REQUIREMENTS.md` — PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12 (this phase); v2 deferred; out of scope; traceability.
- `.planning/ROADMAP.md` §"Phase 66: Reference Placement & Paint Stamp" — goal, success criteria, open design questions, guardrails.
- `.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md` — Phase 65 decisions carried: D-06 (RGBA: A = opacity mask, straight alpha), D-09 (the 2048 decode-cap carry note), D-15 (library-style ref, no copy), D-16 (single-select reference picker).

### Reference placement, ghost and transform mapping

- `app/src/efx-paint/document/efxPaintDocument.ts` — `PhotoReferenceTrack` (`sourceFrameRefs`, `visibleInStudio`, `opacity`, `transform`, `transformLocked`) / `PhotoReferenceTransform` (`x`, `y`, `scaleX`, `scaleY`, `rotation`).
- `app/src/stores/efxPaintStore.ts` — `setPhotoReferenceSource`, `setPhotoReferenceOpacity`, `setPhotoReferenceTransform`, `setPhotoReferenceVisible`, `setPhotoReferenceTransformLocked`, `clearPhotoReference`.
- `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` — the modal controller + ports (opacity draft signal, toggles, source facts); the Paint button's controller seam.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` — the Photo Reference modal (Overlay opacity slider, Locked/Visible toggles, source chip, Import/Replace + Remove actions); gains the Paint button (D-01) and Cmd/Ctrl+Enter (D-02).
- `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` — `drawReferenceGhost`, `shouldDrawReferenceGhost` (the ghost decision: null track / hidden / playing / missing source; draw at `track.opacity`, transformed by `track.transform`, zoomed).
- `app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx` — the ghost leaf canvas (store version clocks in its own effect).
- `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` — `transformBoundsCore`, `getReferenceBounds`, `getBackgroundBounds` — THE shared display-transform geometry (project px → working space by `zoom`).
- `app/src/components/physic-paint/view/PhysicsPaintReferenceTransformHandles.tsx` — the move/resize/rotate handles (working-space bounds via `getReferenceBounds`).
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — mounts `PhysicsPaintReferenceGhostLayer` (the `referenceGhost` prop).

### Key model, current key, write path

- `app/src/stores/physicPaintStore.ts` — `getRotoRealKeyRecord`, `getRotoRealKeyRecordByAppFrame`, `getRotoRealKeyRecords`, `upsertRealRotoKeyFrame`, `getRotoPhysicalProjection` (cells: real / generated / empty), `getReferenceSourceFrameVerdict`, `getDecodedImage`, `_decodeEfxAssetBytes` (2048-px cap — D-17 carry).
- `app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts` — `PhysicPaintRotoRealKeyPayload` (`frameIndex`, `appFrame`, `bytes?` | `media?`, `width?`, `height?`) and `PhysicPaintRotoRealKeyRecord`.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `studioActiveTrackId`, `selectedKeyId`, `currentPhysicalCell` / `currentFrameSelectionKind` (`real-key` | `generated-interpolation` | `empty`), `handleAquarelleCaptureFrame` (capture write path), `rasterOneKeyCore` (quick-261025-awl, ~line 10899), durable-base refs (`aquarelleDurableBaseByKeyRef`, `aquarelleRecoveredBaseKeyIdsRef`).
- `app/src/components/physic-paint/engine/aquarelleSheetSignature.ts` — sheet signature/cache (Phase 67 invalidation, PROJ-10).
- `app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx` — the Raster header action (Cancel-first confirmation precedent, quick-261025-awl).
- `.planning/milestones/v2.0.0-quick/261025-awl-auto-mode-switch-on-frame-is-detect-that/261025-awl-SUMMARY.md` — the Raster-action precedent: capture → verify → clear engine ledger + reload → purge both script stores; durable base cleared.

### Project laws / skills

- `.claude/skills/efx-paint-parity-cache/SKILL.md` — KEY = CACHE (a key opens on its committed cache; strokes are NEVER replayed), recover the durable base before every script mutation, capture merge, sheet cache laws.
- `.claude/skills/efx-studio-paint/SKILL.md` — the paint skill router (load first before touching paint surfaces).
- `.claude/skills/efx-preact-reactivity/SKILL.md` — signals-only reactivity rules for any Preact surface.
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — relief field / Light (Phase 68, not this phase).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`transformBoundsCore` / `getReferenceBounds`** (`PhysicsPaintReferenceTransform.ts`) — the ONE shared display-transform geometry: center `(canvas/2 + x·zoom)`, rotate by `rotation`°, scale `scaleX/scaleY` on the base rect. The stamp must reuse this mapping (D-13), not fork it.
- **`drawReferenceGhost` / `shouldDrawReferenceGhost`** (`PhysicsPaintReferenceGhost.ts`) — the ghost's draw decision (null track / `visibleInStudio` false / playing / missing verdict → no draw) and its exact transform chain (`translate → rotate → scale → drawImage` at `image.width·zoom`). The stamp shares mapping + sampling with it (D-11).
- **`PhysicsPaintPhotoReferenceDialog` + `usePhysicsPaintPhotoReferenceController`** — the modal and its ports-based controller (signals-only opacity draft; compare-then-write store ops). The Paint button's state (disabled reasons) slots in here.
- **`physicPaintStore.getRotoPhysicalProjection(layerId, trackId).cells[frame]`** — the O(1) physical cell per frame: `kind: 'real' | 'generated' | 'empty'` (+ `keyId`); `currentPhysicalCell` / `currentFrameSelectionKind` in `PhysicsPaintStudio.tsx` derive the selection kind used for the disabled states (D-04, D-14).
- **`getRotoRealKeyRecordByAppFrame` / `getRotoRealKeyRecord`** — resolve the current key record (`payload: PhysicPaintRotoRealKeyPayload` with `bytes` (WebP lossless) or `media`, `width`, `height`).
- **`upsertRealRotoKeyFrame(layerId, trackId, frame, renderedFrame)`** — the key write seam (capture path). Phase 66 writes the stamped image through this seam; Phase 67 adds undo/cache pairing.
- **`rasterOneKeyCore`** (quick-261025-awl, `PhysicsPaintStudio.tsx` ~10904) — the ordered Raster purge: capture → verify retained raster → clear engine ledger + reload → purge both script stores → clear durable-base entries. The stamp's script purge (D-08) follows this ordering contract.
- **`getDecodedImage` / `getReferenceSourceFrameVerdict`** — the decode-once shared cache and the frame-aligned source verdict (single image ref from Phase 65 D-16); the stamp reads the same decoded source the ghost draws (D-17).
- **Native `disabled` + `title`** controls (existing `:disabled` CSS rules) — the disabled-state idiom (D-04).
- **Studio operation capsule** — the transient message surface for the post-Paint message (D-03).

### Established Patterns

- Preact signals only, no `useState`; compare-then-write; identity-stable effect deps; narrow signal reads in leaf effects (`efx-preact-reactivity`).
- Inactive = native HTML `disabled` + explanatory `title`; never a styled-but-enabled button.
- No standing warning lines — transient capsule for feedback; persistent wording only for states the artist did not cause.
- Cancel-first confirmation precedent (Raster header action) for destructive conversions.
- Determinism / bit-identity gates; `vitest run` never watch; do not start the dev server; chunk budget 2 MB — new UI rides the Studio lazy boundary.
- Disk-reference law: heavy media never enters the `.mce`; absolute paths; missing file → existing missing state.
- Fail-closed total parsers; named failure copy.

### Integration Points

- **Photo Reference modal** (`PhysicsPaintPhotoReferenceDialog.tsx` + controller) — Paint button (footer), Cmd/Ctrl+Enter, per-state disabled reason (direct Paint — no confirmation; D-09 superseded).
- **Ghost layer / draw** (`PhysicsPaintReferenceGhost*.ts(x)`) — shares the stamp's sampling/mapping (D-11, D-13).
- **Current key resolution** (`PhysicsPaintStudio.tsx`: `currentPhysicalCell`, `currentFrameSelectionKind`, `studioActiveTrackId`, `selectedKeyId`) — target + disabled states.
- **Key image write seam** (`physicPaintStore.upsertRealRotoKeyFrame`; payload `PhysicPaintRotoRealKeyPayload` width/height/bytes) — the stamp composite lands here.
- **Script purge seam** (`rasterOneKeyCore` ordering; `aquarelleDurableBaseByKeyRef`, `aquarelleRecoveredBaseKeyIdsRef`) — purge on Paint when the key carries a script.
- **Studio operation capsule** — transient post-Paint message.

</code_context>

<specifics>
## Specific Ideas

- User (Paint button): full-width primary footer button below Import/Replace + Remove; label "Paint" with a stamp icon; Cmd/Ctrl+Enter modal-focused; transient Studio capsule message after a Paint.
- User (disabled hidden): "Disabled while hidden, with a native-disabled reason (e.g. 'Reference hidden in studio'). The ghost is the preview; no ghost, no paint — it keeps the preview = render contract."
- User (opacity 0%): "Disabled with reason (e.g. 'Overlay opacity is 0%'); alpha = source alpha × 0 leaves the key byte-identical."
- User (playing): "Disabled while playing, with a visible reason (ghost is not drawn during playback; current key is unstable)."
- User (no-key copy): "Specific per state ('No key at this frame' / 'Interpolated cell — select a real key' / 'No source imported'), shown as native-disabled title on the button."
- User (script fate): "Raster-only the key. The stamp composites onto the key's rendered image (exactly what the ghost shows) and the key's aquarelle script is purged (Raster-action precedent: both script stores + durable base cleared). Undo (Phase 67) must restore the script too."
- User (confirmation — superseded 2026-12-17: direct Paint, see D-09): "Confirm when scripted. First Paint on a key carrying a script opens a Cancel-first confirmation (Raster header action precedent): the script will be cleared. Keys without a script (and later Paints after the purge) stamp immediately."
- User (source extent): "Clip at key bounds. Drawn at natural size × transform, same as the ghost; pixels beyond the key edges are not written. No auto-fit, no key resize."
- User (sampling): "Prefiltered downscale (area/mipmap-like) + bilinear rotation, with the ghost sharing the same sampling/mapping so preview = render holds at any zoom."
- Phase 65 carry (D-09 note): the reference hydrate's 2048 decode cap must not re-downscale the source at stamp time (ghost/render parity — carried into Phase 66).

</specifics>

<deferred>
## Deferred Ideas

- Nothing new — discussion stayed within phase scope. (Existing out-of-scope line: undo/redo · key-script interplay · cache invalidation → Phase 67; relief × paper mix → Phase 68; sequence sources, PBR shading → v2 requirements.)

### Reviewed Todos (not folded)

- `261024-frame-fade-compositing.md` — "Frame fade — compositing/export cumulative-frame crossfade (separate from opacity)". Matched only on keywords `opacity`/`source` (score 0.6); already reviewed and not folded in Phases 63, 64 and 65 — unrelated to the reference stamp. Reviewed again here, not folded.

</deferred>

## Post-verification live UAT fixes (2026-12-16/17)

Changes made directly on the branch after `66-VERIFICATION.md` (live UAT is the authority):

- `5dd16c314` — CR-02: after a successful Paint, reload the displayed base and the repaint merge base from the committed stamped bytes and bump `physicPaintVersion` (a cache-only publish never reached the canvas).
- `5b2b457a2` — end the aquarelle sheet session at the Paint commit (`aquarelleResetSheetRef`) so the next stroke re-reads the stamped key as its capture merge base.
- `5993d443e` → reverted by `f862132db` — the after-Paint reference auto-hide disabled the Paint button until Visible was toggled back.
- `f862132db` — stamp into the key's opaque transmittance sheet (`keyPixelsToTransmittance` white-mats the decoded key before the compose; a blank key decodes all-transparent, so the raw compose wrote a real-alpha photo the underlay rejected).
- `451af6bf0` — `flushAquarellePixels` opens the capture flush gate (`flushLivePixels`) BEFORE awaiting in-flight captures (they otherwise waited out the 6 s `CAPTURE_PRODUCE_QUIET_MS` quiet window — the "first Paint doesn't show, the second shows both" bug); D-09 confirmation modal removed — Paint stamps directly (click and Cmd/Ctrl+Enter).

---

*Phase: 66-Reference Placement & Paint Stamp*
*Context gathered: 2026-12-16*
