# Quick Task 261227-e2b: Quick 09 — Blend over a projected photo - Context

**Gathered:** 2026-12-27
**Status:** Ready for planning

<domain>
## Task Boundary

Read SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md and implement it exactly. Scope: Blend over a projected photo — on a frame whose script holds a photo placement (AquarellePhotoEvent), the pigment-free Blend stroke (Quick 08) reads the photo placement as its pickup canvas: the underlay base conversion runs and the base carrier pickup is active for the Blend stroke only (261220-f3y stays byte-identical for every pigment-bearing brush; the f3y pins are rewritten to the stroke-scoped law); the Blend deposits the picked-up photo colours through the shipped convex lerp (bristleInk / bristleDepositFS), never additive, never darker, blank stays blank; live = committed — the bake binds the photo placement's base raster at its script position before replaying the following events; no new payload field; probe a Blend stroke across a photo placement (colour-position measure, live-vs-bake digest, f3y pins green, neutral identity); skill docs updated.

</domain>

<decisions>
## Implementation Decisions

### Live gate seam
- Per-dab engine flag (user choice, recommended): decouple convert from select — the underlay base is still converted on a photo frame (`convertUnderlay` runs; `underlayBase` stays available), while `basePickupActive()` becomes `underlayBase exists AND (underlayPickup OR active dab is the pigment-free Blend, dabBlend)`.
- Pigment dabs on a photo frame select exactly today's non-base path — 261220-f3y stays byte-identical for pigment-bearing brushes.
- A Blend dab selects the base carrier/gather programs (the photo placement is the Blend's pickup canvas).

### Bake base supply
- App-supplied raster callback (user choice, recommended): the app produces the placement's base raster through the existing placement pipeline (grade / blend / opacity applied — the photo as it sits under the sheet) and hands it to the bake through a new optional bake option.
- The bake binds the raster through the engine's underlay base conversion at the placement's script position (event index), before replaying the events that follow it.

### Bake scoping & ordering
- Blend-scoped, cumulative, ordered (user choice, recommended): the photo base binds at the placement's event index; only Blend dabs select it (pigment dabs never — parity with live 261220-f3y); a Blend recorded before the placement picks nothing; multiple active placements composite cumulatively into the bound base (what the live underlay carries).

### Ignore paint mask OFF + photo base (research open question)
- Photo counts as the mask (user choice, recommended): with Ignore paint mask OFF (`blendIgnoreMask` 0) the blank-paper gate reads the union sheet-cover ∪ photo base (the same `ba + cs·(1−ba)` union as `baseUnionGate`), scoped to the photo base only.
- Painted frames keep today's OFF law byte-identical; ON (default) unchanged.

### Claude's Discretion
- Exact seam names/signatures (new optional bake option, engine flag), the under-sheet raster's exact pixel composition, and the probe row layout — the plan settles them against the live anchors.

</decisions>

<specifics>
## Specific Ideas

- Spec is the law: `SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md` (all 6 sections + acceptance table + gates + non-goals).
- No new payload field, no new event kind, no codec/schema change; a Blend stroke is a normal stroke record.
- No Blend redefinition (Quick 08's law is the Blend); no photo-tips change (Quick 11); no photo pickup for pigment-bearing brushes (261220-f3y holds).

</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md` — the task spec (anchors verified against `aa0df5faa`).
- `SPECS/v2.2.1/GSD-QUICK-PROMPT-08-blend-pigment-free-medium.md` — the shipped Blend law (Quick 08).
- 261220-f3y pins: `packages/efx-watercolor/src/playground/underlayPickup.test.ts`, `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` (PHOTO PICKUP GATE).
- 261217-h8y underlay base pickup law (setUnderlay / convertUnderlay / basePickupActive).

</canonical_refs>
