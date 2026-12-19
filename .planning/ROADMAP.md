# Roadmap: EFX-Motion Editor

## Milestones

- ✅ **v0.1.0** — Phases 1-7 (shipped 2026-03-11)
- ✅ **v0.2.0 Pipeline Complete** — Phases 8-14 (shipped 2026-03-21)
- ✅ **v0.3.0 Audio & Polish** — Phases 15-17 (shipped 2026-03-24)
- ✅ **v0.4.0 Canvas & Paint** — Phases 18-19 (shipped 2026-03-25)
- ✅ **v0.5.0 Motion Blur & Paint Styles** — Phases 20-21 (shipped 2026-03-26)
- ✅ **v0.6.0 Various Enhancements** — Phases 22-25 (shipped 2026-04-03)
- ✅ **v0.7.0 Monorepo & Paint Enhancements** — Phases 26-33 (shipped 2026-04-05)
- ✅ **v0.8.0 Standalone Physics Paint** — Phases 34-38.1 (shipped 2026-08-01)
- ✅ **v0.9.0 PlayScript Workflow, EFX Paint Audio Preview, and macOS Identity** — Phases 39-44 (shipped 2026-08-21)
- ✅ **v1.0.0 EFX Paint Multi-Track Frames and Reveal** — Phases 45-53 (shipped 2026-10-12)
- ✅ **v1.0.1 Debt Patch Release** — quicks + inserted Phase 53.1 (shipped 2026-10-13)
- ✅ **v2.0.0 Multi-Module Paint Workstation (MAJOR)** — Phases 54-56 (shipped 2026-11-02)
- ✅ **v2.0.1 Rail Editing & v7 Timeline Rails (PATCH)** — Phase 58 + in-milestone v7 quick (shipped 2026-11-05)
- ✅ **v2.1.0 Rail Motion, Timeline Zoom, Vector Painting & Curve Editing (MINOR)** — Phases 59-62 (shipped 2026-11-14)
- ✅ **v2.2.0 Brush Tips & Medium Engine (MINOR)** — Phases 63-64 (shipped 2026-12-14)
- ⏳ **v2.2.1 Image Projection (Reference Overlay) & Megascans Decals (PATCH)** — Phases 65-67 (planned)
- ⏳ **v2.3.0 Studio API/MCP (MINOR)** — Phase 68 (planned)

## Phases

<details>
<summary>✅ v2.2.0 Brush Tips & Medium Engine (MINOR) — SHIPPED 2026-12-14</summary>

Two phases (63-64, 48 executed plans + 7 retired). 55/55 requirements satisfied (MED-17 partial accepted as the declared 64-07 deferral); audit verdict `tech_debt` with zero blocking gaps, both phases verified `passed` (233/233 must-haves), integration 54/55 and flows 6/7. The brush tip became a real imported stamp — a 512×512 mask in the machine-level user texture library, imported-only, per-stroke `textureId` in AQTL v4; paint gained weight — Viscosity, Mediums, a document-resolution thickness field lit as an emboss against a document Light, the `Body` order term over the coverage composite, Kubelka-Munk scattering, medium-grouped brushes, and a per-bristle acrylic deposit. Signed/notarized GitHub Latest published 2026-12-14 (tag `v2.2.0` → `ceed88099`).

- [x] Phase 63: Brush Tip Pipeline (17/17 plans) — completed 2026-11-17
- [x] Phase 64: Medium Engine (31/31 plans) — completed 2026-11-22

See `milestones/v2.2.0-ROADMAP.md` for full phase details.

</details>

<details>
<summary>✅ v2.1.0 Rail Motion, Timeline Zoom, Vector Painting & Curve Editing (MINOR) — SHIPPED 2026-11-14</summary>

Four phases (59-62, 67/67 plans). 38/38 requirements met or accepted (MOTN-12 undo half accepted as a deviation); audit verdict `tech_debt` with zero blocking gaps, 4/4 phases verified (109/109 must-haves), integration 37/38 and flows 4/5. Every rail animates through compositor-applied Motion keys with the v7 channel lanes; timeline zoom 0.25×-4× from one pitch authority; pen-drawn vector painting with per-vertex size and colour; painted-stroke curve editing re-baking from the recovered pre-script base across every Loop Clip occurrence. No new runtime dependencies.

- [x] Phase 59: Rail Motion Channels & v7 Interface (25/25 plans) — completed 2026-11-08
- [x] Phase 60: Studio Timeline Horizontal Zoom (6/6 plans) — completed 2026-11-09
- [x] Phase 61: Vector Painting Tool (31/31 plans) — completed 2026-11-12
- [x] Phase 62: Painted-Stroke Curve Editing (5/5 plans) — completed 2026-11-14

See `milestones/v2.1.0-ROADMAP.md` for full phase details.

</details>

<details>
<summary>✅ v2.0.1 Rail Editing & v7 Timeline Rails (PATCH) — SHIPPED 2026-11-05</summary>

One phase (58, 10/10 plans) plus the in-milestone v7 timeline-rails quick. 15/15 requirements (RAIL-01..07, VIS-01..08), audit verdict `tech_debt` with 0 gaps, integration 14/14 and flows 7/7. No `.mce` schema, document, store, or persistence change. Tag `v2.0.1` → `49b5f7e57`, signed/notarized GitHub Latest.

- [x] Phase 58: Rail editing regressions (10/10 plans) — completed 2026-11-05
- [x] v7 timeline rails (in-milestone quick 261104-bop) — completed 2026-11-04

See `milestones/v2.0.1-ROADMAP.md` for full phase details.

</details>

<details>
<summary>✅ v2.0.0 Multi-Module Paint Workstation (MAJOR) — SHIPPED 2026-11-02</summary>

Shipped as a **single Water color workstation**: the module switcher and the Krita placeholder were removed pre-publish (261102-iv5), brushes are preset-only, paper is baked into the watercolor sheet, and `efx-spectral` is off the production path. See `milestones/v2.0.0-ROADMAP.md` for full phase details and the accepted supersessions.

- [x] Phase 54: Preact 11 update (5/5 plans) — completed 2026-10-14
- [x] Phase 55: efx-paint-host (engine-1 host split) (10/10 plans) — completed 2026-10-15
- [x] Phase 56: efx-watercolor (engine 2, paint-aquarelle, clean-room) (11/11 plans) — completed 2026-10-21
- [x] QUICK-01: audio-trim-to-view (in-milestone quick) — completed 2026-11-02

</details>

<details>
<summary>✅ v1.0.1 Debt Patch Release (quicks + inserted Phase 53.1) — SHIPPED 2026-10-13</summary>

PATCH milestone per the semver ladder locked 2026-10-12 (PATCH for debt, MINOR for features). Quicks-first: 6 debt quicks + 1 inserted phase (53.1 frame-model fix) + release. 13/13 v1 requirements approved.

- [x] Quick 1 (261012-c9a): Display-class save token — SAVE-01..03, UAT approved 2026-10-12
- [x] Quick 2 (261012-d6q): Video disk-reference law — VID-01..03, UAT approved 2026-10-12
- [x] Quick 3 (261012-exn): Document-sound decode readiness — SND-01..02, UAT approved 2026-10-12
- [x] Quick 4 (261012-kxg): Export video readiness — VID-04, UAT approved 2026-10-13
- [x] Quick 5 (261013-ctd): Export mux duration law — EXP-01, UAT approved 2026-10-13
- [x] Phase 53.1 (frame-model-fix): Law-1..4 / I-1..5, 6 plans, UAT 5/5 approved 2026-10-13
- [x] Quick 6 (261013-fdh): Field-drop-hole closure N1-N4 + TS↔Rust field-diff contract — MBL-01, pinned 2026-10-13
- [x] Release (261012-hw3): REL-01 version single-source + REL-02 signed/notarized GitHub Latest, published 2026-10-13

</details>

<details>
<summary>✅ v1.0.0 EFX Paint Multi-Track Frames and Reveal (Phases 45-53) — SHIPPED 2026-10-12</summary>

See `milestones/v1.0.0-ROADMAP.md` for full phase details.

</details>

<details>
<summary>✅ v0.9.0 PlayScript Workflow, EFX Paint Audio Preview, and macOS Identity (Phases 39-44) — SHIPPED 2026-08-21</summary>

See `milestones/v0.9.0-ROADMAP.md` for full phase details.

</details>

<details>
<summary>✅ v0.8.0 Standalone Physics Paint (Phases 34-38.1) — SHIPPED 2026-08-01</summary>

See `milestones/v0.8.0-ROADMAP.md` for full phase details.

</details>

---

### ⏳ v2.2.1 Image Projection (Reference Overlay) & Megascans Decals (Planned)

**Milestone Goal:** Stamp a full-colour image into the current key of the current track from Studio's reference-mode placement surface — place it with the existing reference tools (move, resize, rotate, transparency), a Paint button stamps it, and every stamp accumulates on the same current key — with Quixel Megascans decal packs converted on import into their Specular/Glossiness PBR set, the decal's height feeding the relief map mixed with the document paper texture, and the relief-and-light upgrade (PROJ-14..17: brush relief legibility, thickness-gated paper tooth, Cmd-held relief erosion, raking light response).

**Source of truth:** `SPECS/v2.2.1/image-projection-decals.md` (index `SPECS/v2.2.1/README.md`) — requirements PROJ-01..17, design questions (§5), guardrails (§7). No research phase: the spec is this milestone's research; its §5 design questions stay open for discuss/planning and the spec is frozen once discuss engages.

- [x] **Phase 65: Reference Source Import & Megascans Decal Conversion** - A PNG/JPEG pick or a Quixel Megascans decal pack becomes the project reference source, the pack converted on import into its Specular/Glossiness PBR set in the project image library (completed 2026-12-16)
- [x] **Phase 66: Reference Placement & Paint Stamp** - The existing reference tools place the source and the Photo Reference modal's Paint button stamps it into the current track's current key — source-over, straight alpha, repeatable, no brush path (completed 2026-12-17)
- [ ] **Phase 67: Relief, Grain & Light Response** - A decal's height feeds the relief field mixed with the document paper tooth; the paper-tooth term is thickness-gated by transparency above the paper; brush relief legibility (additive crest glint, shadow floor, smoothed normal); Cmd-held relief erosion; a raking-light response — every neutral identity exact

**Guardrails (§7):** Preview = render — the ghost and the stamp share one transform mapping · exact neutrality — no Paint: the key image is byte-identical to the baseline · relief neutral — relief depth 0 leaves the relief field byte-identical · determinism — same source bytes + transform + opacity ⇒ identical pixels · straight (non-premultiplied) alpha is the contract · undo restores the key image exactly · recover the durable base before every script mutation (parity-cache law) · Preact signals only, no `useState` (`efx-preact-reactivity`); `vitest run` never watch; do not start the dev server · chunk budget 2 MB — new UI/decoder modules ride the Studio lazy boundary · Rust `MceProject` mirrored in the same change when a manifest key is added.

**Out of scope (§6):** no brush/tip involvement (no engine dab/deposit, no RGBA tip management, no `deriveMask`/tip-import change); no PBR shading of the converted Specular/Gloss/Normal/AO maps (the relief is the one shading input; normal/gloss/spec are carried, not lit); no image bytes in scripts and no copy of the source beyond the existing library import; no tiling, animated/moving projections or live/streaming decal layer; no new document render target beyond the key image and no `.mce` schema break (additive only; Rust `MceProject` mirrored in the same change if a field is added); no multi-key / multi-track projection in one action.

**Skills:** `efx-studio-paint` (router) → `efx-paint-parity-cache` (KEY = CACHE; recover the durable base before every script edit), `efx-paint-emboss-light` (relief field, Light, exact neutrals); `efx-preact-reactivity` for any Preact surface; `efx-studio-tips` untouched (no tip path).

---

### ⏳ v2.3.0 Studio API/MCP (Planned)

**Milestone Goal:** Expose the shipped Studio model through an external API/MCP surface, designed against the model v2.2.0 finalises.

- [ ] **Phase 68: Studio API/MCP** - An external API/MCP surface drives the Studio from outside the app on the shipped model

---

## Phase Details

### Phase 65: Reference Source Import & Megascans Decal Conversion

**Goal**: The reference source becomes a real project asset: picking a PNG or JPEG through the existing single-select picker view makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus one `_Height` asset from bump and displacement when present, single fallback otherwise) as library assets referenced by path — deterministic, pure, re-runnable, recording the JSON `colorSpace` per map with linearisation on use, and honoring the OpenGL (green-up) normal convention.

**Depends on**: Nothing

**Requirements**: PROJ-01, PROJ-02, PROJ-11

**Success Criteria** (what must be TRUE):
  1. Picking a PNG or JPEG image through the existing single-select picker view imports it into the project image library and shows it as the placed reference image, honoring alpha when the source is RGBA; Confirm emits exactly one id, and after a decal conversion the Diffuse tile is auto-selected.
  2. Importing a Quixel Megascans decal pack (`<id>.json` + maps) converts it on import into its Specular/Glossiness PBR set — Diffuse (`basecolor`), Specular, Glossiness (`gloss`), Opacity (alpha), AO, Normal — as library assets referenced by path: each map records the JSON `colorSpace` (linearised on use), the normal is OpenGL green-up decoded `2c − 1` and masked by opacity, and one `_Height` asset is built from BOTH `bump` and `displacement` when present (fallback to whichever single one exists) for the relief phase.
  3. Conversion is deterministic, pure and re-runnable: the same pack bytes produce identical converted maps, and a re-run leaves the project image library unchanged.
  4. The source remains a library reference by absolute path (never copied into the `.mce`): image bytes never enter a script, and a missing asset shows the existing missing state.

**Plans:** 17/17 plans complete (7 executed, 8 gap-closure)
**Wave 1**
- [x] 65-01-PLAN.md — Rust decal conversion service (Diffuse, thumbnail, fail-closed validation), IPC seam types and the four `.mce` wire types

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 65-02-PLAN.md — Rust decal converter: full PBR set + `_Height`, staging/cancel/progress events, determinism and sips oracle
- [x] 65-05-PLAN.md — Decal result wire guards, bridge decal branch and imageStore decal refs
- [x] 65-07-PLAN.md — `decal_sets` manifest key both languages, fail-closed reader, dual-language field contract

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 65-06-PLAN.md — Reference hydration fallback, picker Diffuse tile/JSON routing, projectStore manifest emit/hydrate
- [x] 65-08-PLAN.md — Rust decal rollback restores pre-existing outputs and the originals preflight fails closed on duplicate basenames

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 65-03-PLAN.md — Reference picker hardening, inline progress bar/cancel, Diffuse auto-select, listing/JSON/source-facts contract
- [x] 65-04-PLAN.md — Reopen loads decal refs, manifest resolver order, missing state, integrity pins
- [x] 65-10-PLAN.md — Queued-pack cancel stops the bridge loop with pending cancels and decal requests drop the 15 s timeout

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 65-09-PLAN.md — Render-stable picker conversion cancel across the refresh window and styled inline progressbar
- [x] 65-11-PLAN.md — Cancel honored through the originals move and before commit; partial-copy cleanup, backup-leftover report, case-insensitive duplicate-basename preflight

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 65-12-PLAN.md — Batch-scoped pending cancels, per-pack exclusivity and identity-checked finish; bridge registers the batch before converting

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 65-13-PLAN.md — Decal inactivity watchdog with progress reset and guarded main-realm result emit
- [x] 65-14-PLAN.md — Picker awaits batch registration before converting; Studio wires the registration port

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 65-15-PLAN.md — Batch-id-scoped cancel registry, normalized pack-folder identity, guarded dispatch, abort-safe registration await and encode-progress watchdog

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 65-16-PLAN.md — Optional decal opacity: packs without an opacity map convert as opaque (G-65-4)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 65-17-PLAN.md — Fail closed when a decal output destination collides with a pack source (CR-10)

**Design questions open for discuss (§5)**: q6 converted image home (library asset name, thumbnail, re-runnable) · q7 modal/picker UX for importing a decal pack.

**Guardrails**: deterministic, pure, re-runnable conversion; OpenGL (green-up) normal convention; no image bytes in scripts; chunk budget 2 MB (decoder rides the Studio lazy boundary).

**UI hint**: yes

### Phase 66: Reference Placement & Paint Stamp

**Goal**: Users place the imported source with the existing reference tools — move, resize, rotate via the transform handles, transparency via the overlay opacity — with the ghost showing exactly what Paint will stamp; the Photo Reference modal's Paint button stamps the placed image into the current track's current key image, honoring transform, overlay opacity and image alpha, and the placement stays usable so repeated Paints accumulate on the same key — with no brush path anywhere in the flow.

**Depends on**: Phase 65

**Requirements**: PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12

**Success Criteria** (what must be TRUE):
  1. The existing reference tools place the source — move, resize, rotate via the transform handles, transparency via the overlay opacity — and the ghost shows exactly what Paint will stamp (preview = render, one shared transform mapping).
  2. The Paint button in the Photo Reference modal stamps the placed image into the current track's current key image, honoring the transform, the overlay opacity and the image alpha — a raster composite on the key, never a brush: no engine dab/deposit, no tip changes (`deriveMask`/tip import untouched), no RGBA tip management.
  3. After a Paint the placement stays usable: moving the source and Painting again, or picking another image and Painting, accumulates every projection on the same current key.
  4. Paint always targets the current track and the current key (the selected real key of the active track) and is disabled with a visible reason when there is no current key (including a generated/interpolated cell).
  5. The composite law holds: source-over at the key's resolution with `alpha = source alpha × overlay opacity`, straight (non-premultiplied) alpha, transparent texels leave the key pixels untouched, same source bytes + transform + opacity ⇒ identical pixels — and with no Paint the key image is byte-identical to the baseline.

**Plans:** 8/8 plans complete (4 executed, 2 gap-closure executed, 2 gap-closure pending)
**Wave 1**
- [x] 66-01-PLAN.md — Reference Paint stamp core (tracer): shared placement + prefiltered sampler, straight-alpha compositor, dialog Paint button + Cmd/Ctrl+Enter, Studio key write

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 66-02-PLAN.md — Paint availability resolver and native disabled matrix wired through the dialog and Studio
- [x] 66-04-PLAN.md — Reference ghost migration onto the shared placement and prefiltered sampler (preview = render parity)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 66-03-PLAN.md — Scripted-key confirmation + rasterize/purge ordering, repeat accumulation and no-brush contract

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 66-05-PLAN.md — Gap closure: Paint handler race and failure-state integrity (CR-01, CR-02, CR-03, CR-05, WR-02, IN-01, IN-02)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 66-06-PLAN.md — Gap closure: Paint decode-readiness availability and confirmation disable gating (WR-01, IN-03)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 66-07-PLAN.md — Gap closure: decode failure latch, tri-state decode status, gated Studio leaf decode probe (CR-01)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 66-08-PLAN.md — Gap closure: key-scoped purge serial accounting, key-aware script ownership, post-encode ownership re-check in both directions (WR-01, WR-02)

**Design questions open for discuss (§5)**: q1 stamp seam (resolved by quick 261217-s2u) · q2 preview = render parity · q3 resampling (scale/rotation sampling) · q4 composite space (straight alpha; source larger/smaller than the key) · q7 modal UX (Paint button placement, disabled reasons, keyboard) · q8 generated/interpolated cells.

**Guardrails**: preview = render; exact neutrality; straight alpha; determinism; no brush path; chunk budget 2 MB (new UI rides the Studio lazy boundary); Preact signals only, no `useState`.

**UI hint**: yes

### Phase 67: Relief, Grain & Light Response

**Goal**: The relief-and-light upgrade of v2.2.1: a decal's height (the converted `_Height` asset) feeds the key's relief map, mixed with the document's paper tooth (`uPaper.g`) — depth 0 exact neutral — while the paper-tooth term is thickness-gated by what remains transparent above the paper (one shared gate law for brush and decal deposits); the brush relief reads on dark pigments and thick strokes at high Emboss amplitude (additive crest glint, shadow floor, smoothed normal); the Cmd-held relief-only stroke erodes/digs the relief (negative deposit, clamped at c = 0); and the Light panel drives a physical Lambert raking-light response with every existing neutral identity exact.

**Depends on**: Phase 65, Phase 66

**Requirements**: PROJ-13, PROJ-14, PROJ-15, PROJ-16, PROJ-17

**Success Criteria** (what must be TRUE):
  1. A painted decal's height feeds the relief map mixed with the document's paper texture: `relief = depth · (H + 0.25·(uPaper.g − 0.5))` at document uv, gated by the stamp mask (source alpha × overlay opacity), positive-offset `c = depth · H` (1:1 at 100%), additive like a dab — so the Light/emboss shades decal relief and paper grain together; the relief consumes only the combined `_Height` asset (+ its A opacity mask); Spec/Gloss/Normal/AO stay carried, not lit.
  2. Relief depth 0 leaves the relief field byte-identical (exact neutral); a source without a height map leaves the relief field unchanged; the relief mixture follows the document's paper origin/scale and is deterministic in the Paint inputs (same source bytes + transform + opacity ⇒ identical relief).
  3. The paper-tooth term is thickness-gated by what remains transparent above the paper — full grain where thin/semi-transparent, zero where opaque or built from stacked strokes, exact neutral at full coverage — through ONE gate law shared by brush deposits and decal deposits.
  4. Brush relief legibility: crests lift above the unshaded pigment (additive glint), shadows never crush to black (shade floor), the relief normal is smoothed (wider central-difference stride — no 1-texel speckle or pixelization), and live, committed and re-render agree.
  5. The Cmd-held relief-only stroke erodes/digs the relief (negative `reliefFS` deposit: brush Emboss amount × pen pressure, tip footprint, tooth gate, clamped at c = 0, deterministic replay, repurposed `smoothRelief` flag); the Light panel drives a physical Lambert raking-light response (grazing elevation → strong crest highlight and shadow) with all neutral identities exact (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0).

**Plans:** 11/11 plans executed

Plans:
**Wave 1**
- [x] 67-01-PLAN.md — Brush relief legibility + light response law, relief-shade probe (PROJ-14, PROJ-17)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 67-02-PLAN.md — Cmd-held relief erosion (dig) reusing the reliefFS footprint (PROJ-16)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 67-03-PLAN.md — Relief depth wire contract: event payload, AQTL v10, schema, codec + photo-event fixtures (PROJ-13)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 67-08-PLAN.md — Record-state reliefDepth input + photo-event fixture sweep (PROJ-13)
- [x] 67-09-PLAN.md — PhotoReferenceTrack.reliefDepth + fail-closed parser + track-literal sweep (PROJ-13)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 67-10-PLAN.md — setPhotoReferenceReliefDepth store setter + canonical display fingerprint (PROJ-13)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 67-11-PLAN.md — Modal Relief depth row + Studio wiring + ripple-closing tsc gate (PROJ-13)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 67-04-PLAN.md — Decal relief deposit law + placement-height raster (PROJ-13)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 67-05-PLAN.md — decalReliefFS shader + Engine.depositDecalRelief + adapter seam (PROJ-13)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 67-06-PLAN.md — Decal relief bake wiring across all three frame paths (PROJ-13)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 67-07-PLAN.md — Shared thickness-gated paper-tooth gate for brush and decal deposits (PROJ-15)

**Design questions (§5)**: q5 PBR map use and q9 relief composition are RESOLVED in `67-CONTEXT.md` (additive tooth w = 0.25 at document uv, stamp mask, positive-offset encoding, 1:1 amplitude, additive, Height only).

**Guardrails**: relief neutral (depth 0 byte-identical); one shading input (no PBR shading of spec/normal/AO); exact neutral identities preserved (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0); live = committed = re-render; determinism; no new render target beyond the key image. The prior "existing Light/emboss law untouched" guardrail is SUPERSEDED by PROJ-14/15/16/17 — the emboss/light law is now in scope to change, with its neutral identities kept exact.

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 65. Reference Source Import & Megascans Decal Conversion | 17/17 | Complete    | 2026-12-16 |
| 66. Reference Placement & Paint Stamp | 8/8 | Complete    | 2026-12-17 |
| 67. Relief, Grain & Light Response | 11/11 | In Progress | - |
| 68. Studio API/MCP | 0/0 | Planned | — |

---

**Execution Order:** 63 → 64 (v2.2.0) → 65 → 66 → 67 (v2.2.1) → 68 (v2.3.0). Global numbering continues; Phase 57 is retired and never reused.
