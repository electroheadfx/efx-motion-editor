# Memory Recall (MemPalace)

_Wing: efx_motion_editor · Mode: augment · Transport: mcp (bm25 fallback — vector index disabled, 2% HNSW drift)_

## Prior decisions

- **Phase 50 D-12 (overlay opacity):** the reference overlay opacity is a persisted display preference on the photo/reference track (survives save/reopen alongside `visibleInStudio`), live preview during drag, commit on release (same release-commit pattern as track opacity, Phase 48); it is NOT an undoable document mutation and never touches the flattened raster — `drawer_efx-motion-editor_decisions_c134cd1da674b0eb5d25d90a` (50-CONTEXT.md).
- **Phase 50 D-13 (transform):** reference display transform with direct canvas manipulation — position X/Y, scale X/Y, rotation — drag to move, corner handles to scale, rotation handle; reuses the main editor's TransformOverlay pattern. Lock toggle: locked by default (painting works normally); unlocking enters reference-transform mode. Default = centered at natural size, no rotation. Transform + lock state persist as display properties — same drawer.
- **Phase 50 D-06 (ghost exclusion):** the reference ghost is monitor paint only and NEVER enters the flattened raster, main preview, or export — `drawer_efx-motion-editor_planning_7b5c121a844afb60fcaad4ae` (50-04-PLAN.md). Phase 66's Paint stamp is the deliberate NEW key-write path that puts reference pixels into a key raster (explicitly not the ghost path).
- **Phase 50 D-11:** `visibleInStudio` eye toggle on the Photo row; the Photo row is not selectable as a track (never the active Paint track) — `drawer_efx-motion-editor_planning_a7be478d81105024438e75d8` (50-03-PLAN.md).
- **Phase 52 (reveal):** the reveal rail bakes the reference "as placed" (the same transform the ghost/transform handles use); authoring workflow places/adjusts the reference at reduced opacity as a guide — `drawer_efx-motion-editor_decisions_cd1afacfbc1c8cc01daea0f8` (52-CONTEXT.md).
- **Phase 62 (durable-base authority):** `aquarelleScriptBaseAuthority.ts` is the ONE durable pre-script base authority (fail-closed `durable-base-unknown`); `aquarelleScriptReplay.ts` owns the fixed undo/redo replay order (invalidate → ensure-base → prepare → restore → reset → rebake); `physicsPaintRotoScriptRebake.ts` bakes composited over the durable base with the pigment-alpha law — `drawer_efx_motion_editor_decisions_512d0cb07a2edcc68e5c2319` (62-CONTEXT.md).
- **Phase 61 (script copy semantics):** a cloned key's script copy is RECORD-ONLY — cloned bytes already equal base∘script, and `ensureAquarelleDurableBase` inverts them on the next durable edit; applying the script again would double-paint — `drawer_efx_motion_editor_planning_4377cc3d9556c61dec3f38ba` (61-24-PLAN.md).
- **Phase 66 KG facts (valid_from 2026-12-16):** Paint button = footer primary, stamp icon, Cmd/Ctrl+Enter, capsule feedback; Paint rasterizes the key (purges aquarelle script + durable base, Cancel-first confirm when scripted); stamp clips at key bounds, prefiltered downscale + bilinear rotation shared with ghost; disabled = native disabled + per-state title (no source/key/cell/hidden/opacity 0/playing) — `mempalace_kg_query(entity="Phase 66")`.

## Patterns

- Ghost draw path: semi-transparent overlay ON TOP of the composite in the onion-ghost family at the overlay opacity (default 0.5), transformed by the reference display transform; fails closed with a missing-source capsule; hidden during playback — `drawer_efx-motion-editor_planning_ce66ac3da4844a41c074c18f` (50-04-PLAN.md).
- Reference persistence: `photoReference` track serializes through the canonical document serialization and parses back deep-equal; `revision` field feeds dependent cache keys (REF-04) — `drawer_efx-motion-editor_planning_8e76c14605dc32db41e04235` (50-01-PLAN.md).
- Aquarelle capture seam (Phase 64): pigment coverage channel — capture/export seam is the reference for how a key raster is produced and committed — `drawer_efx_motion_editor_milestones_d7c78dbc9f5c26e268c343a0` (64-15-SUMMARY.md).
- Aquarelle Lift/erase transaction (Phase 64): flush → base selection → punch → merge commit → post-ack durable write, with the Lift refusal copy — `drawer_efx_motion_editor_planning_be0e1f0e95f3d65dfcc23b63` (64-15-PLAN.md). The same flush-before-write ordering discipline applies to any key writer.
- Save path flush discipline (Phase 52.2): `projectStore`'s `requestPhysicPaintFlush()` must run before the write set is computed, otherwise the Studio's pending edits are saved as stale content — `drawer_efx-motion-editor_planning_ecee40faca814d5fe7f7005d` (52.2-07-PLAN.md).

## Surprises / gotchas

- Durable-base ownership scope (Phase 63 WR-15): `hasWithheldContent()`'s durable-base arm counts only keys this binding owns — live key ids plus session anchors' values; an unknown (null/absent) live key map stays conservative (every base counts) — `drawer_efx_motion_editor_milestones_be83d6c8f6b855db8c5c3d8c` (63-17-SUMMARY.md). Relevant when the Paint script purge touches `aquarelleDurableBaseByKeyRef`.
- The reference ghost deliberately never writes into the raster; the Phase 66 stamp is a new write path and must keep the Phase 50 D-06 ghost invariants untouched for every existing consumer.
- Durable edits crossing async waits need semantic re-validation, not object identity: flush commits republish the document (fresh launch/context objects), so identity comparisons go stale while the edit target is unchanged — relevant to the Paint handler's `stillValid()` after `flushAquarellePixels` (66-VERIFICATION gaps, CR-01).
- MemPalace vector search is currently disabled (HNSW/sqlite drift, 769 drawers missing); recall ran on BM25/sqlite fallback only — results are lexical, not semantic.
