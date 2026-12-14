# Milestone v2.2.0 — Project Summary

**Generated:** 2026-12-14
**Purpose:** Team onboarding and project review
**Milestone:** v2.2.0 — Brush Tips & Medium Engine (MINOR)
**Status:** Complete — 2/2 phases, 48/48 executed plans (+7 retired), 55/55 requirements satisfied with one declared partial path (MED-17). Milestone audit (2026-12-14) verdict `tech_debt` — zero blocking gaps, four recorded deferred items. Release published 2026-12-14 — v2.2.0 signed/notarized GitHub Latest (tag `v2.2.0` → `ceed88099`), downloaded-artifact verification PASS; archive pending (`/gsd-complete-milestone`).

---

## 1. Project Overview

**What this is:** EFX Motion Editor is a macOS desktop application for creating cinematic stop-motion films from photography keyframes. Users import key photographs, arrange them into timed sequences, add overlay layers (static images, image sequences, videos, paint/rotopaint) with blend modes and keyframe animation, apply cinematic FX and GLSL shader effects, import audio with waveform and beat-synced editing, and draw frame-by-frame with a physical watercolour engine. Everything previews in real time and exports as PNG image sequences or video (ProRes/H.264/AV1).

Alongside the photo pipeline stands the **Water color Studio** — its own window (the main window hides while it is open) — where a deterministic multi-track paint document, a Roto timeline, a reusable Scripts library, and a document sound track turn hand-drawn animation into Loop Clips on the main timeline.

**Core value:** The complete stop-motion-to-cinema pipeline must work end-to-end — import key photographs, arrange them into timed sequences, preview in real time, export as PNG image sequences.

**Stack baseline:** Tauri 2.11.x (Rust) + Preact 11 + `@preact/signals` (exactly one `preact` copy workspace-wide — bumped in-milestone to preact 11.3.0 / `@preact/signals` 2.12.0, plus xstate 6.0.0-beta.12 and effect 4.2.1) + Vite 5 + Tailwind CSS v4, in a pnpm monorepo (`app/` + `packages/`). Workspace packages: `efx-paint-host` (engine-agnostic Studio script law: generic `StudioStroke<P>` / `EngineAdapter<P>` over a 60 Hz integer tick grid), `efx-watercolor` (the shipping paint engine), and `efx-spectral` (off the production path since v2.0.0). Rendering is Canvas 2D compositing plus WebGL2 for blur/shaders/motion blur and the paint engine. Project format is the references-only `.mce` package (manifest + `layers/*.json` + `frames/*.webp`).

**Where v2.2.0 sits:** v2.1.0 made every rail animatable, added timeline zoom, vector painting and curve editing. v2.2.0 is a **MINOR** milestone on the paint side with two axes:

1. **Brush Tip Pipeline (Phase 63)** — an imported PNG/JPG becomes the actual brush tip: a real 512×512 mask in a machine-level user texture library, rebuilt at app start, painting the same footprint live, baked and replayed.
2. **Medium Engine (Phase 64)** — paint gains weight: a Viscosity global, named Mediums, a real paint-thickness field lit as an emboss, a `Body` order term, a Kubelka-Munk scattering term, medium-grouped brushes, and a per-bristle acrylic deposit.

The milestone also carried a large in-milestone quick arc (Solid Bristle / surface responses / brush-library evolution, tip clones, tip offset, dependency bumps, README rewrite) — recorded as supersessions in the audit, not part of the phase requirement set.

**Source of truth:** `SPECS/v2.2.0-brush-tips/` (specs 01–02) and `SPECS/v2.2.0-medium-engine/` (specs 03–08 + `better-acrylic.md`), amended by `63-CONTEXT.md` / `64-CONTEXT.md` / `64-CONTRACT-AMENDMENTS.md`.

---

## 2. Architecture & Technical Decisions

### 2.1 Brush Tip Pipeline (Phase 63)

- **An imported PNG/JPG becomes the actual brush tip — a 512×512 mask in a machine-level user texture library.** `importTip` decodes once at import through one path (magic sniff, 64 MB / 64 MP pre-decode caps), derives the mask by one pinned two-branch law — **alpha** when any alpha < 250, otherwise **luminance with polarity from mean luminance over opaque pixels** — and writes it content-addressed as a lossless WebP at `~/.config/efx-motion/brushes/<sha256>.webp` with a `catalog.json`. Source art is discarded; only the derived mask is stored.
  - **Why:** the user's core expectation — "the imported image becomes the actual brush tip" — the stroke footprint must visibly change, not just the label.
  - **Supersession:** quick `261116-inu` (UAT approved 2026-11-16) moved the whole mechanism to the **machine-level library**: 512×512 masks (262,144 bytes), the `.mce` `brushPack` carrier and per-project mask assets removed, the three built-in tips (`wc/builtin-bristle`, `wc/builtin-chalk`, `wc/builtin-sponge`) deleted. The library is **imported-only**. `TIP-01/03/04/05` remain the shipped law; `TIP-02/06..17` describe the earlier per-project carrier and are attributed to that quick.
  - **Where:** `packages/efx-watercolor/src/brushes/deriveMask.ts`, `importTip.ts`, `maskRegistry.ts`, `pack.ts`; `app/src-tauri/src/commands/brush_library.rs`; `app/src/lib/brushLibrary.ts`, `efxPaintBrushImport.ts`; `app/src/stores/aquarelleBrushCatalog.ts`.

- **One tip mapping for live, bake and replay.** `buildBrushForStroke` resolves the mask (`resolveMask(textureId) ?? base.tip`) and builds a masked tip from `CUSTOM_BASE` with rotation; the eight `toolOverrides` multipliers still apply identically. The engine uploads masks with mipmaps (row-flipped, `generateMipmap`).
  - **Why:** a single mapping is the only way live paint, bake and replay can raster identically.
  - **Where:** `packages/efx-watercolor/src/playground/brushBridge.ts`, `Engine.ts`.

- **Per-stroke `textureId` and integer-degree rotation travel in the stroke snapshot (AQTL v4).** AQTL v4 writes a presence-prefixed `engine.textureId` (v3 is readable, v1/v2 refused by name); the value is carried through save/restore, duplicate/clone, play/apply/bake, and AQTL versioning is fail-closed.
  - **Why:** the SNP1 restore wholesale-replaces the timeline on every Studio boot, so any field the AQTL body omits is silently stripped before Save Script captures it (G-63-5, the one UAT issue — root-caused and closed by plan 63-15, retested pass as UAT row 7).
  - **Where:** `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`, `studioScriptSnapshotCodec.ts`, `aquarelleRecordState.ts`.

- **Machine-scoped catalog, rebuilt at app start, degrade never abort.** `await loadBrushLibrary()` runs in `main.tsx` before the first render; the catalog and mask registry are replace-only (never append), a missing/corrupt/wrong-size mask degrades to a greyed unavailable chip with the neutral round fallback (never a crash, never blank paint), and delete is confirm-gated + container-scoped.
  - **Why:** a fresh install reproduces any project from the machine library; a broken texture must never block the app or the open.
  - **Where:** `app/src/main.tsx`, `brushLibrary.ts`, `WatercolorTextureStrip.tsx`, `PhysicsPaintTextureModal.tsx`.

- **The script carrier is metadata-only and fail-closed.** Roto scripts carry the tip id and rotation, never mask bytes; `isTipRecord` refuses `mask`/`asset` (tolerating legacy `maskDataUrl` on read only). A machine without the texture replays with the response tip silently (UAT row 9 confirmed the silent fallback as final intent); re-importing the same content-addressed id restores the recorded look.
  - **Where:** `packages/efx-watercolor/src/brushes/pack.ts`, `physicsPaintRotoScriptSchema.ts`.

- **Withheld-save latch for refused snapshot restores (gap-closure plan 63-16/63-17).** A refused snapshot read/decode latches `refusedRestore` and withholds every routine save until a successful commit; a latched binding's close is refused once per **latch episode** (bind-incremented counter + pure `admitsWithheldClose` gate) with the informed copy "closing again will discard the unsaved script"; the withheld-content check is scoped to this track's live keys and session anchors.
  - **Why:** silently closing after a failed restore writes a project missing the user's work. The failure must be loud and sticky (CR-01/CR-02/CR-03/WR-13/WR-15).
  - **Where:** `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts`, `PhysicsPaintStudio.tsx`.

- **No `.mce` brush carrier survives.** `mceFieldContract.test.ts` declares no `.mce` root `brushPack` in either language; a legacy manifest opens; a save never re-emits it. The retired ids resolve nowhere (`noRetiredTextureIds.test.ts`).

### 2.2 Medium Engine (Phase 64)

- **Viscosity is additive — never a redefinition of `flow`.** One 0..100 global raises the water dissipation coefficient and suppresses spread (`0.12 × (1 − v·0.9)` → 0.012 at max), applied at exactly two engine sites, snapshotted per stroke like `lift`; neutral default is bit-identical.
  - **Where:** `packages/efx-watercolor/src/playground/params.ts` (`toEngineParams`), `Engine.ts`.

- **Medium records are plain serializable data and every application is ONE write.** `MEDIUMS` ships the built-ins over the canonical medium keys (amended 10 → 14, and later reshaped by quick `261124-iq9` to two media — Watercolor, Gouache — two brush groups, 20 medium keys). Selecting a medium is one spread write to the live params bag plus the selected id — never a cascade of per-key setters, never a selection edit. A manual tweak keeps the medium selected; re-picking the already-selected medium re-applies its full record. The medium id is advisory — the per-stroke params snapshot is authoritative.
  - **Where:** `packages/efx-watercolor/src/playground/mediums.ts`, `app/src/components/physic-paint/view/aquarelleRecordState.ts` (`applyAquarelleMedium`), `aquarellePaintControls.ts`.

- **Thickness is ONE document-resolution half-float channel (R16F), lit as an emboss.** Each dab deposits `P.emboss × amount × RELIEF_GAIN` through its own tip footprint; deposits accumulate additively across strokes. `displayFS` lights the one-texel gradient with a document-level **Light** (azimuth / elevation / intensity in the renamed **Paper & Light** tab), ships ON at the upper-left direction `paperLightFS` already uses, and zero thickness lights to exactly 1.0 (emboss is a gradient term, never a flat multiply, so `emboss = 0` is byte-identical). The `Emboss` row is capped at 15 (`EMBOSS_MAX = 15`, artist post-UAT decision). Thickness is captured in the engine snapshot and protected for undo alongside the pigment.
  - **Why:** "heavy paint has visible body" must be visible the moment a heavy medium is picked, not hidden behind a knob.
  - **Where:** `Engine.ts` (relief target, deposit, snapshotLayers), `shaders.ts` (`displayFS`), `app/src/components/physic-paint/view/RightPanelPaperTab.tsx`, `aquarelleParamVisibility.ts`.

- **The document light is a render parameter, never stored in paint.** Optional additive `document.light` in TS + Rust under the field-diff pin; fail-closed parser; one store mutation (`setDocumentLight`) with a gesture ledger (one drag = one write); joins the canonical revision (`light:...`) and the cache content fingerprint (`lightSignature` / `lightCacheTerm`), so a light change is a cache miss and a deterministic re-bake. Every enumerated render path carries it — live, reveal Play bake, Apply/stroke-edit bake, committed/cached frames, single-flight relight — **except** the Play-Script dialog consume bake `bakeAquarelleScript`, the declared 64-07 deferral (MED-17 partial).
  - **Where:** `app/src/efx-paint/document/paintDocumentLight.test.ts`, `documentLightGesture.ts`, `committedFrameRelight.ts`, `useRotoFramePersistenceCoordinator.ts`, `studioScriptSnapshotController.ts`.

- **`Body` gives order — one shared perceptual curve drives both erode and scatter.** `Body` is a 0..100 canonical global, **bag-only with no UI row** (artist ruling, quick `261121-mtu`), defaulting to 0; at 0 no cover pass runs and the render is bit-identical. The one sixth-power `bodyCurve` (`BODY_CURVE_EXPONENT = 6`, `scattering.ts`) drives both:
  - the **cover pass** on non-bristle responses — erodes settled pigment + thickness under the stroke's own tip footprint, full at the core, partial at the edges, **before** the dab deposits (thickness/standings protected for undo; undo restores both pools end-to-end — UAT row 2), and
  - the **scattering** `S` (below), so Body 100 covers+scatters, Body 50 lightens without erasing (glaze).
  The **bristle** responses keep the shipped Body-independent delivery law — the dab attenuates ink by `(1 − a)` inside `bristleInk`, no separate cover pass (amendment 4).
  - **Where:** `packages/efx-watercolor/src/playground/scattering.ts`, `Engine.ts` (`coverPass`, `coverageDeposit`), `aquarelleParamVisibility.ts`.

- **Coverage composite (Spike 001) — the approved contract replacing the Lift-program reuse.** ONE persistent one-channel coverage target pair plus small programs (`coverDepositFS`, `coverMaskFS`, `advectCoverFS`, `bodyCoverFS`, `coverClearFS`) replaces the per-stroke `preInk` snapshot and app-level punch. Coverage advects with the ink, joins pool 0 / `snapshotLayers` / `travel`, is destroyed by Lift, and is carried into the live/commit sheet alpha through `readCoverage` (direct read / transparent scratch / null fail-open). The committed/export storage alpha is **opaque**; the display alpha is the **darkness** of the visible pigment (`visible alpha = 1 − min(RGB)`) — the artist's 2026-11-21 parity law, named so the probes measure what ships; coverage lives only in the coverage raster (a probe-only instrument, never an export channel).
  - **Where:** `Engine.ts`, `shaders.ts`, `physicsPaintRotoAlphaMerge.ts`, `probe/medium-engine/alphaLaw.ts`.

- **Scattering is broadband and free of new passes.** The single scalar `S` rides the existing `inkB.a` (mobile) / `fixedB.a` (settled) channels; `scatteringDeposit(P.body, amount)` runs at every deposit site, the existing ink advection transports it and `settleFS` carries it into the settled layer (`oB = vec4(B.rgb * uSettle, B.a * uSettle)`). `displayFS` reconstructs each band with the Kubelka-Munk layer-over-background form from one broadband `scatter = iB.a + fB.a`; `SCATTER_EPSILON = 1e-3` switches to the exact legacy exponential below it, so `S = 0` runs the old maths literally and is pixel-buffer bit-identical. The white-gouache channel is retired from deposit, settle and composite paths.
  - **Where:** `Engine.ts`, `shaders.ts`, `scattering.ts`, `scattering.test.ts` (negative pins).

- **Brush groups — compile-time tag, library sections, one-write group→medium seam.** `BrushPreset` carries a compile-time `group?: MediumId` (absent reads watercolor; nothing persisted, no Rust/format change). The library renders one section per group in fixed order (empty groups skipped, always expanded, no filter/search). Picking a response happens in `pickAquarelleBrush`: one store write **only when the group changes**, so switching inside a group keeps the user's manual global tweaks. 23 presets shipped at verification (15 existing classified + 8 new: `gouache-round`, `gouache-flat`, `pastel-soft`, `conte-hard`, `graphite-pencil`, `graphite-6b`, `bristle-flat`, `bristle-round`); later quick `261124-iq9` reshaped to two groups, later quicks added further responses.
  - **Where:** `packages/efx-watercolor/src/playground/brushes.ts`, `app/src/components/physic-paint/view/WatercolorBrushLibrary.tsx`, `brushGroups.ts`, `brushGroupMedium.ts`, `aquarellePaintControls.ts`.

- **Acrylic bristle deposit (Spike 002) — a per-bristle carrier + 5-nearest gather.** The two bristle responses stop being stamped tips: a deterministic bristle set generated from the recorded `traceSeed` (fixed RNG call order) with per-bristle `1 × 256` reservoirs; three passes per dab — carrier (samples the canvas before the deposit), gather over the dab rectangle (ink deposit + coverage write + Body mask off one shared `BRISTLE_GATHER` snippet), and touch refresh. A document-sized `R32F` last-touch ping-pong pair (cleared to a sentinel one week old) drives `wetness = exp(−age / wetSeconds) · coverage`, so Dry genuinely stops the mixing. `Feather` is a new canonical global; `pickup`/`refill` join the canonical set; `wetSeconds` stays a record-only value. Trails come from pickup alone (no §3.3 RGB smear). A texture tip **composes** with the gather (gap ruling G-03); every non-bristle response stays byte-identical (D-26).
  - **Where:** `packages/efx-watercolor/src/playground/bristles.ts`, `lastTouch*.ts`, `Engine.ts`, `shaders.ts`; spike reference `.planning/spikes/002-acrylic-bristle-deposit/`.

- **Probe harness as a first-class acceptance instrument.** `packages/efx-watercolor/probe/medium-engine/` runs headless-Chrome captures: law blocks (opaque export alpha, darkness-only display alpha), scenario invariants (crossCoverage, paperWhite, lumaRatio, …), and committed baselines. `neutral-identity` proves byte-identity at the neutral default; fresh captures pass every law block and scenario invariant, while the committed-baseline mode is expected-red by stated deferral (WR-03).
  - **Where:** `probe/medium-engine/{probe.ts,run.mjs,compare.mjs,alphaLaw.ts,harness.test.ts}`, `baselines/*.json`.

- **The amendment/supersession apparatus.** `64-CONTRACT-AMENDMENTS.md` records thirteen contract amendments from the UAT round and gap closures; `deferred/RETIRED.md` records waves 3–8 (plans 64-32..64-38) as **retired** by the artist's 2026-11-22 ruling (the Studio render law is validated; not deferred work, not to be revived without a new ruling). The four real deferrals are 64-07 (Play-Script dialog bake light), WR-03 (stale baselines), IN-06 (dead seed path), 64-14 (white-over-blue drift).

### 2.3 Milestone-level precedents reused

- **Per-stroke params snapshot authoritative; medium id advisory** — a project opens on another machine identically.
- **Bit-identity is a numeric contract, not a visual one** — `S = 0`, `emboss = 0`, `Body = 0`, viscosity at default, `Feather = 0`, and every non-bristle response each get pixel-buffer comparisons.
- **Replay determinism** is the acceptance bar for every term; the pinned **paper seed** (optional additive document field, light precedent) closed the pre-existing replay-equality gap Spike 002 proved on the current engine.
- **Both `.mce` languages or it does not exist** — every new persisted field (document `light`, paper seed, per-stroke canonical keys) is declared in TS and Rust under the field-diff pin; the per-stroke keys ride the opaque params bag the Rust side round-trips as a `Value`.
- **Probe methodology** — one engine per page for cost gates; `bakeMs`/`renderMs` measured, never gated; prove neutrality before believing a delta.

---

## 3. Phases Delivered

| Phase | Name | Status | One-Liner |
|-------|------|--------|-----------|
| 63 | Brush Tip Pipeline | ✅ Complete — 17/17 plans, 2026-11-17 | An imported PNG/JPG becomes the real 512×512 brush-tip mask in the machine-level user texture library, rebuilt at app start and replayed live, baked and reopened (machine-scoped supersession by 261116-inu) |
| 64 | Medium Engine | ✅ Complete — 31/31 executed plans (+7 retired), 2026-11-22 | Viscosity, Mediums, a thickness field lit as an emboss, a Body order term, Kubelka-Munk scattering, medium-grouped brushes, and the acrylic per-bristle deposit make paint read dense, heavy and opaque |

**Phase 63 — what landed**
- Mask derivation law (`deriveMask`, 512×512, two branches), import pipeline with 64 MB / 64 MP caps and corrupt-header refusal, module-level mask registry, `buildBrushForStroke` single mapping, mipmapped upload.
- Machine-level user texture library: Rust `brush_library.rs` content-addressed `<sha256>.webp` writes + lenient scan, boot scan before first render, machine-scoped `aquarelleBrushCatalog`, replace-only catalog/registry, per-tip unavailable degradation, confirm-gated container-scoped delete.
- Per-stroke `textureId` + rotation through the snapshot and AQTL v4 (v3 read, v1/v2 refused), restore/reopen/duplicate/clone/play/bake parity.
- Script carrier metadata-only + fail-closed; retired built-ins absent; no `.mce` `brushPack` in either language.
- Withheld-save latch hardening: CR-01/CR-02/CR-03/WR-12/WR-13/WR-15 (refused-restore latch, latch episode, own-track scope, no routine save while withheld).
- Verification passed 27/27 must-haves; UAT 10 rows — 9 pass + 1 issue (G-63-5) resolved by plan 63-15 and re-tested as row 7 pass; Nyquist COMPLIANT.

**Phase 64 — what landed**
- Viscosity global at two engine sites, per-stroke snapshot, neutral identity; five Medium records (later two) with one-write application and the Paint-tab dropdown.
- Thickness R16F channel deposited through the tip; emboss composite with document Light (Paper & Light tab); `document.light` persisted in both languages, revision + cache term, light on every enumerated render path.
- `Body` order term (bag-only, default 0) — shared `bodyCurve`, cover pass with tip-footprint erosion, coverage composite (Spike 001) with lifecycle/undo/Lift, `B` scattering riding `inkB.a`/`fixedB.a`, Kubelka-Munk display with `S = 0` exact legacy branch, white-gouache retired.
- Brush groups: compile-time `group` tag, sections, one-write group→medium seam, 15 classified + 8 new responses (23 presets).
- Acrylic bristle extension (plans 64-21..64-24): deterministic bristle set, reservoirs, 5-nearest gather, Body-bristle-modulated cover, `Feather`, `pickup`/`refill`, last-touch `R32F` pair, pinned paper seed.
- Gap-closure rounds: 64-13..64-17 (coverage addendum/Spike 001), 64-18..64-20 (light gesture/committed frames/coverage-film coherence), 64-25..64-28 (coverage merge, last-touch carry/clock, relight refusal, digest/floor), 64-29..64-31 (visible-gap instruments, sheet-cache symmetry, coverage-raster law). Waves 3–8 retired by artist ruling.
- Verification passed 206/206 must-haves (re-verified after the 2026-11-22 amendments); UAT 14/14 passed; security 136/136 threats closed; Nyquist COMPLIANT.

**Beyond the phases — in-milestone quicks (2026-11-15 → 2026-12-14, 86 quick directories)**
The milestone ran a large UAT-driven quick arc after the two phases. Highlights:
- **Brush texture identity / library:** imported-only textures (261116-inu), brush defaults and Studio identity (261122-gys, 261124-tje), two media/two groups/20 keys (261124-iq9), default tips (261127-uxj), Brush-tab Settings entry hidden (quick 137), parent custom tips + 4 children each to built-ins — 44 built-ins / 120 `.mask` files (261214-go7).
- **Solid Bristle / surface responses:** shared Medium surface engine for the bristle responses with Pen 1B on its own fast path (261209-fze, 261209-hck), stable tip heading (261209-q4m), Pressure size (261209-ndg), tip motif (261206-q3u), Motion blur as real directional blur (261208-ize), Sampling S1 law (261208-hyo, 261208-h8g), tip-offset three-mode switch + document-state SolidTuning (261213-tpo), per-tip variation clones + `studio-tips` CLI (261212-p1x), response defaults retuned (quicks 139/140), dynamic sampling pressure withdrawn (261209-qxd + rlo reverted), plus dozens of edge/emboss/feather tuning quicks.
- **Editor/Studio UX:** canvas chrome batch, stroke list, lasso (261130 batch), sidebar tab drag-detach (261207-h1u), tool-aware Settings modal (261207-hnq), mini FG/BG color picker callout (261210-fzs), Move/Edit Eraser dropdown (261210-mto), Motion boundaries gate + Spline icon (261210-p1l), stroke border / mouse preview fidelity (261210-ptw/qvw), wireframe suppression (261210-rfv, UAT pending).
- **Workflow & release prep:** lazy path-edit conversion (261211-gp1), Draft clean exit (261211-gem), dependency bumps — preact 11.3.0, `@preact/signals` 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1 (261214-min), README v2.2.0 rewrite + docs/ split (quick 143).

---

## 4. Requirements Coverage

### Brush Tip Pipeline (TIP) — Phase 63 (17 requirements)

- ✅ **TIP-01** — Imported PNG/JPG becomes the actual brush tip; selecting it changes the footprint to that texture.
- ✅ **TIP-03** — One pinned two-branch derivation law (alpha < 250; else luminance with polarity from mean).
- ✅ **TIP-04** — 64 MP refusal before decode; corrupt-with-header refused without crash (plus 64 MB file cap).
- ✅ **TIP-05** — `buildBrushForStroke` is the single live/bake mapping.
- ✅ **TIP-02, TIP-06..TIP-17** — satisfied, **superseded by quick 261116-inu** (UAT-approved 2026-11-16): masks are 512×512 in the machine-level user texture library; the `.mce` `brushPack` carrier, per-project mask assets and the three built-in tips are removed; the script carrier is metadata-only; the library is scanned at app start before the first render; a missing texture on another machine replays with the response tip (silent — UAT row 9 confirmed final intent); re-importing the same content-addressed texture restores the look; catalog/registry replace-only, no ghost mask.

### Medium Engine (MED) — Phase 64 (38 requirements)

- ✅ **MED-01..06** — Viscosity global (0..100), neutral default bit-identical, dissipation-raises-only at two sites, spread `0.12 × (1 − v × 0.9)`, per-stroke snapshot, settled pigment untouched.
- ✅ **MED-07..13** — Medium records as plain data; `watercolor` = today's defaults; five built-ins (amended to 14 keys; later reshaped to two media by 261124-iq9); one-write apply; recorded strokes immutable; per-stroke snapshot authoritative; dropdown first row of the Paint tab, manual tweak keeps selection.
- ✅ **MED-14..18** — Thickness R16F channel deposited through the tip and accumulating; emboss lit with one-texel gradient, shade 1 at zero; emboss canonical + snapshotted; light is a document render param persisted optionally and in the cache fingerprint; thickness in snapshot/undo; export parity under the named darkness-only law.
- ✅ **MED-19..25** — `Body` canonical 0..100, bag-only/no UI row (amended); Body 0 takes no cover pass; non-bristle cover erodes settled pigment under the tip before deposit; bristle delivery law per amendment 4; cover touches settled pool + thickness only; snapshot/replay determinism; undo restores eroded pigment + thickness; no target/texture for Body (amendment 8; cover programs supersession recorded).
- ✅ **MED-26..31** — Compile-time `group` tag; fixed-order sections, empty skipped; group→medium one write only on change; 15 classified + 8 new responses; texture axis unchanged.
- ✅ **MED-32..38** — `S` rides `inkB.a`/`fixedB.a`; `Body` derives it; advection + settle transport; Kubelka-Munk broadband composite; `S = 0` bit-identical with `SCATTER_EPSILON = 1e-3`; scattering + order compose; white-gouache retired; replay determinism + export parity.
- ⚠️ **MED-17 (partial path)** — Document light is applied on live paint, reveal Play bake, Apply/stroke-edit bake, committed/cached frames and single-flight relight; the **Play-Script dialog consume bake** (`bakeAquarelleScript`) still renders with `DEFAULT_LIGHT` — declared deferral 64-07, excluded from UAT row 5.

**Coverage:** 55/55 requirements satisfied (17 TIP + 38 MED) under the 3-source cross-reference; zero orphaned requirements.
**Audit scores:** requirements 55/55 · phases 2/2 · integration 54/55 (98.2%) · flows 6/7.
**Deferred future requirements (v2, not in this milestone):** TIP-F01 (tip delete/GC UI), TIP-F02 (medium-neutral vocabulary rename), MED-F01 (true paint height field), MED-F02 (more medium presets).

---

## 5. Key Decisions Log

### Phase 63 — Brush Tip Pipeline (`63-CONTEXT.md`)

| ID | Decision | Why |
|----|----------|-----|
| D-01..05 | Import row inside `WatercolorBrushLibrary`; `BrushesDocker.tsx` stays unmounted (the specs' "docker" = the library); sectioned grid (presets → texture → custom); eraser popover stays preset-only; every mask-backed card shows a painted-stroke thumbnail | One live catalog shared by modal + right-panel tab; no id translation; a project-scoped mask never enters an erase stroke |
| D-06..09 | Three supplied 1024² JPEGs baked to compile-time constants; contrast normalized on bake only; the two-branch derivation shared by bake and import | Compile-time constants cannot drift; imported stamps keep their own faint look |
| D-10..16 | Lossless WebP asset at `brushes/<sha256>.webp` (content-addressed); no inline base64; higher-effort `WebPLosslessCodec`; `frames/` MEDIA lock never widened; no stale pruning; roto scripts carry mask as base64 data URL (later superseded to metadata-only); import marks dirty but is not undoable; re-import distinct entries, one asset | Refs-only package law holds with package-internal assets; source image never enters the project |
| D-17..20 | Mask decode/registration inside the project-open await before replay; per-tip failure never aborts; one aggregate warning line (later dropped); opening replaces catalog/registry | Painting before registration is impossible by construction |
| D-21..23 | Mask-backed tip is the STAMP (builds from `CUSTOM_BASE` + `toolOverrides`); no gating/bypassing of multipliers; "no texture as before" is the preset catalog | One mapping path keeps the Settings sliders alive for new brushes |

### Phase 64 — Medium Engine (`64-CONTEXT.md`, `64-CONTRACT-AMENDMENTS.md`, gap rulings)

| ID | Decision | Why |
|----|----------|-----|
| D-01..05 | Medium dropdown first row of the Paint tab; writes only the declared keys (never `size`, never `lift`); no "edited" marker, re-pick re-applies; ONE write to the live params bag + selected id; group pick shares the write only on group change | Cause and effect in one stack; a medium switch is never a selection edit |
| D-06..09 | Light rows in the Paper & Light tab; `emboss` a globals row; light per paint-layer document setting; light ON by default at the upper-left direction, zero thickness lights to exactly 1.0 | Headline "heavy paint has visible body" is visible the moment acrylic is picked; bit-identity preserved independently |
| D-10..13 | Thickness = dab ink × emboss; cover erases uniformly (no paper-tooth gate; bristle-modulated for bristle responses); pen/vector strokes deposit no thickness / no cover; one document texel gradient | Relief always agrees with the visible trace; zoom never changes the emboss (no shimmer) |
| D-14..17 | One shared perceptual curve `f(body)` drives `S` and the cover amount (sixth power); `paperCol` stays a final RGB multiply; granulation/edge scale `S`; `S ≈ 0` early-out using today's exact exponential | Opaque paint both scatters and replaces; one control must move both; S=0 gate trivial |
| D-18..20 | Short uppercase section headers; no collapse; no group indication beyond the selected card | Keeps the two axes (response vs medium) from blurring (later reshaped to two groups by 261124-iq9) |
| D-21..30 | Bristle-modulated cover; `Feather` new canonical global; live-pickup boundary declared (session sheet only); last-touch `R32F` pair with week-old sentinel; "water in acrylic" is a record retune; gather for the two bristle responses only; trails from pickup alone (no RGB smear); delivery-law amendment for the bristle slicing; split UAT rows | The reference's physical end: each bristle carries paint, picks up what is under it, deposits on the paper threshold; cost bounded (+~103 ms bake, 0 B frame cache) |
| G-01..G-06 | Criticals first; Body stays bag-only; texture composes with the gather; coefficient smear stays out of scope; emboss capped at 15; UAT rows 11–14 remain the artist's live judgment | Artist rulings 2026-11-22; waves 3–8 retired |
| Discretion | `feather`/`pickup`/`refill` join the canonical set and Paint tab; `wetSeconds` record-only; paper seed as optional additive document field | Closes the replay-equality gap; pickup/refill are the knobs that carry the "clean start, muddy middle, dry scrape" feel |

### Milestone-level precedents

- The machine-scoped texture library is the source of truth for tips; the `.mce` never carries brush bytes (261116-inu).
- The per-stroke params snapshot is authoritative; medium id is advisory; a project reproduces identically on any machine.
- Bit-identity is a numeric contract (pixel-buffer comparisons for every identity case), not a visual one.
- One `bodyCurve` couples order and opacity; one shared `S` scalar; no alpha compositing; no second engine.
- The named darkness-only parity law is the acceptance matrix's export law.
- Supersessions are recorded with the pivot, the date and the approver — never silently dropped.

---

## 6. Tech Debt & Deferred Items

### Deferred items recorded by the milestone audit (2026-12-14)

1. **MED-17 — Play-Script dialog bake ignores document light** (`bakeAquarelleScript`; `physicsPaintRotoPlayScriptController.ts:558, 2701-2703`). Declared 64-07 deferral; excluded from UAT row 5. Fix requires a port signature change + staged-cache key decision.
2. **WR-03 — 17 committed probe baselines stale** (five MISSING reference fields, stale digests). Expected-red by design; the single re-capture authority (64-36) was retired by the 2026-11-22 ruling.
3. **IN-06 — dead seed path not removed** (`seedAquarelleEngine`, adapter injected engine/clock seam, `yieldToHostMs`; re-exported from `packages/efx-watercolor/src/index.ts:18`, called only by `liveSeed.test.ts`). Written deferral in `deferred-items.md`.
4. **64-14 — white-over-blue criterion-1 baseline drift** (`coveredPaperWhitePct` 0.88 vs 0 bar; coverage advection reaching thinner film). Recorded model-consistency question, non-blocking; fresh captures pass law blocks and scenario invariants.

### Retired (closed work, not deferred)

- **Waves 3–8 (plans 64-32..64-38)** — acrylic edge/water laws and their gates, retired as obsolete by the artist's 2026-11-22 ruling. Kept in `deferred/` with `RETIRED.md`; not to be revived without a new artist ruling.

### Resolved post-phase

- **64-17 `physicPaintBridge.test.ts` full-suite flake** fixed by quick 261202-gwp (2026-12-02).

### Phase 63 info-level debt

- Stale ROADMAP SC2 prose still says "and a warning" (UAT row 9 confirmed silent response-tip fallback as final).
- 63-UAT rows 2/3/4/6 retain pre-supersession wording (passed before 261116-inu).
- Stale comments: 192×192 / per-project mask mentions across `ipc.ts`, `types/physicPaint.ts`, `physicPaintBridge.ts`, `efxPaintPersistence.ts`, `project_io.rs`.
- Dead IPC wrappers (Rust commands still registered); dead short-body fallback in `studioScriptSnapshotCodec.ts` (WR-14); 63-REVIEW-DISPOSITION rows still marked open though fixed; 63-16 prose schema nit.
- Accepted residual: short textured strokes can differ slightly live vs replay (tick sampling) — declared loss, 261116-inu.

### Stale roadmap prose (Info)

- `ROADMAP.md` header/lines still read "(Planned)" for v2.2.0; line 200 says "24 of 38 executed"; line 136 keeps the stale "and a warning" clause. Bookkeeping only; the audit refreshed AUTHORITATIVE `REQUIREMENTS.md` checkboxes/traceability.

### Carried debt from earlier milestones

The full list lives in `PROJECT.md` §Known technical debt. None of it blocks v2.2.0. Notable items include dual paper fingerprint, dead `efx-spectral`, orphan package files, two call sites passing a directory to `openProject`, and pre-existing test/typecheck items.

---

## 7. Getting Started

**Prerequisites:** macOS (Apple Silicon is the shipping target), Node 24.x, pnpm, Rust toolchain.

**Run the app** (the project owner runs the dev server in this repo; agents should not):

```bash
pnpm install
pnpm tauri dev          # full Tauri app (Rust + Vite)
pnpm dev                # Vite front-end only
```

**Test and verify** (never run Vitest in watch mode):

```bash
pnpm --filter efx-motion-editor exec vitest run          # full app suite (490/492 files + host 78/78 at quick 261214-min; 2 pre-existing failures deferred)
pnpm --filter efx-motion-editor run typecheck            # tsc --noEmit
pnpm --filter efx-motion-editor exec vitest run <path>   # one file
pnpm --filter @efxlab/efx-watercolor run test            # package suite (probe harness included)
cargo test --manifest-path app/src-tauri/Cargo.toml      # Rust suites
```

Watercolor package tests run through the same Vitest workspace; the medium-engine probe harness runs via `packages/efx-watercolor/probe/medium-engine/run.mjs` (headless Chrome, one engine per page).

**Key directories**

- `packages/efx-watercolor/src/brushes/` — mask derivation (`deriveMask.ts`), import (`importTip.ts`), mask registry, script carrier (`pack.ts`).
- `packages/efx-watercolor/src/playground/` — the shipping engine: `Engine.ts`, `shaders.ts`, `params.ts`, `mediums.ts`, `scattering.ts`, `bristles.ts`, `lastTouch*.ts`, `brushes.ts`.
- `packages/efx-watercolor/probe/medium-engine/` — the probe harness and committed baselines.
- `app/src/components/physic-paint/` — the Studio: `PhysicsPaintStudio.tsx`, `view/` (globals panel, brush library, Paper & Light tab, timeline, dialogs), `roto/` (physical model, script base/replay/bake), `engine/` (canvas layers, relight, sheet signature), `snapshot/` (`studioScriptSnapshotController.ts` withheld-save latch).
- `app/src/components/physic-paint/performance/` — `scriptTimelineCodec.ts` (AQTL v4) and `studioScriptSnapshotCodec.ts`.
- `app/src/lib/brushLibrary.ts`, `app/src/stores/aquarelleBrushCatalog.ts`, `app/src/lib/efxPaintBrushImport.ts` — the machine-level texture library client side.
- `app/src-tauri/src/commands/brush_library.rs`, `services/project_io.rs`, `services/frame_codec.rs` — the Rust side (content-addressed mask I/O, package transactions).
- `app/src/efx-paint/` — the v1.0 paint document and compositor; `packages/efx-paint-host/` — the engine-agnostic Studio script law.
- `.planning/phases/63-brush-tip-pipeline/` and `64-medium-engine/` — plans, summaries, verification, UAT, reviews, deferred records.
- `SPECS/v2.2.0-brush-tips/` and `SPECS/v2.2.0-medium-engine/` — the milestone's specs; `docs/medium-engine.md` and `docs/brush-tips.md` — the user-facing docs.

**Where to look first**

1. `docs/medium-engine.md` and `docs/brush-tips.md` for the shipped feature surface (README v2.2.0 rewrite).
2. `63-CONTEXT.md` / `64-CONTEXT.md` / `64-CONTRACT-AMENDMENTS.md` for the design laws and the 13 recorded amendments.
3. `packages/efx-watercolor/src/playground/scattering.ts` (`bodyCurve`, `SCATTER_EPSILON`) and `mediums.ts` for the Medium model.
4. `packages/efx-watercolor/src/playground/Engine.ts` for the dab loop (coverPass → deposit → relief → gather), target layout and `snapshotLayers`.
5. `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` for AQTL v4 and the per-stroke `textureId` / medium keys.
6. `packages/efx-watercolor/src/brushes/deriveMask.ts` and `importTip.ts` for the mask derivation and import caps.
7. `.claude/skills/efx-studio-paint` (the paint skill family router) before touching anything that affects what the paint looks like.

**Conventions that will bite if ignored**

- Preact + `@preact/signals`, not React. No `useState`; compare-then-write setters; narrow signal reads; never write signals in a render body. Read the `efx-preact-reactivity` skill before touching components.
- Every new `.mce` field must be declared in **both** TS and Rust and pinned; serde silently drops undeclared keys.
- Strokes persist as opaque AQTL binary (v4 now): a new field needs the codec, both declarations, and a round-trip pin.
- Bit-identity is a contract: `S = 0`, `emboss = 0`, `Body = 0`, viscosity default, `Feather = 0`, and every non-bristle response must stay byte-identical. Prove neutrality before believing a delta.
- The paint skill family (`efx-studio-paint` → `efx-paint-edge-layer`, `efx-paint-fibers`, `efx-paint-emboss-light`, `efx-paint-solid-bristle`, `efx-paint-parity-cache`) holds the laws — load before touching paint.
- The light is a render parameter (never stored in paint) and enters the cache fingerprint; a light change is a cache miss.
- `vitest run`, never watch; do not start the server; build from `packages/efx-watercolor/src/`, never `dist/`.
- Use `bd` for task tracking, not markdown TODO lists; GSD artifacts and commits follow the lifecycle in `.claude/gsd-core/`.

---

## Stats

- **Timeline:** 2026-11-15 → 2026-12-14 (30 days)
- **Phases:** 2 / 2 complete · **Plans:** 48 / 48 executed (+7 retired, 64-32..64-38)
- **Commits:** 1,332 (single author: Laurent Marques; 339 feat)
- **Files changed:** 2,488 files, +615,997 / −13,279 (includes `.planning/` and `.claude/` artifacts)
  - **Code only** (`app/` + `packages/`): 593 files, +163,719 / −5,891
- **Requirements:** 55 / 55 satisfied (17 TIP + 38 MED; 1 partial path — MED-17)
- **Verification:** Phase 63 27/27 must-haves · Phase 64 206/206 must-haves; Nyquist 2/2 COMPLIANT
- **UAT:** Phase 63 10 rows (9 pass + 1 issue resolved, re-tested pass) · Phase 64 14/14 passed · plus 86 in-milestone quick directories (many UAT-approved)
- **Security:** Phase 64 136/136 threats closed (with Phase 63 security report present)
- **Milestone audit:** 2026-12-14 — verdict `tech_debt`; requirements 55/55, phases 2/2, integration 54/55, flows 6/7; 4 deferred items; 0 blocking gaps
- **Tests at close:** app 492/492 files (10,431 tests) + host 78/78 tests pass — release gates 2026-12-14, the two stale fixtures from quick 261214-min repaired in the release bump; package and probe suites green
- **Release state:** version 2.2.0 on all five surfaces; `v2.2.0` tag (`ceed88099`) and signed/notarized GitHub Latest published 2026-12-14 (downloaded-artifact verification PASS); archive pending (`/gsd-complete-milestone`)

---

*Generated from `.planning/PROJECT.md`, `ROADMAP.md`, `REQUIREMENTS.md`, the two phase `CONTEXT.md` / `VERIFICATION.md` / `UAT.md` sets, the milestone audit `v2.2.0-MILESTONE-AUDIT.md`, `STATE.md`, `RETROSPECTIVE.md`, and git history 01fa3a46f..85d2aac47.*
