# Solid Bristle — production quicks (v2.2.0, in-milestone)

**Status:** Q1 done (261206-bz1); Q2 delivered through its corrective chain
(261206-dui superseded → 261206-gjh → motif 261206-q3u); Q3 folded into Q4
(2026-12-07). **Date:** 2026-12-05, revised 2026-12-07.
**Milestone:** v2.2.0 — Brush Tips & Medium Engine. These are in-milestone quicks
(`/gsd-quick --full`); do not archive the milestone before they pass.

**Sources:** spikes 007–012 (011 closed PARTIAL; 012 the dry-bristle study);
the study's **only canonical reference** — the spike clone's build at
`.planning/spikes/012-dry-bristle-hybrid/brush-demo/dist/index.html` (open this
page; its sources and probes are git-tracked in the same folder); the shipped
tip law **quick 261203-h8x** (`origin/dev cd3eeb06e`, docs `328d97878`); this
folder's `better-acrylic.md`.

---

## Decision

- The port is **tip-first**. The study is the **look reference**, not the
  implementation. The engine's tip pipeline is the carrier.
- The arc-clump hybrid stays a spike control; it is **not** the production path.
- The study's relief system (float film height + buried paper tooth + rich
  surface pass) is **adapted in Q2**, gated to the new response.
- Every quick is **additive and gated**: one preset row + gated laws; existing
  brushes stay byte-identical.

## Frozen seams (all quicks)

1. **Tip law 261203-h8x** — the adaptive stroke-anchored textured-tip sampling:
   `alongPx = uAlongPx − qs.y·hw` in the stroke frame (`uTipStrokeAxis`),
   per-stroke phase, `uTipAlongStretch` L = 150, analytic curvature
   (`uTipCurvature`), AQTL v6 record/replay; marker absent = shipped bytes.
   **Reuse it; never re-derive, replace or "improve" it.** Textured tips opt
   into `tipStrokeAnchored`; procedural tips keep the shipped footprint.
2. **Existing brushes and mediums** — zero byte change when the new response is
   not selected. Identity digests: acrylic
   `1379f37c / 5572b9d4 / f3726c85 / f015702d`; watercolor
   `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`.
3. **No cover/coverage fiber factor** (the 2026-11-28 transparency bug stays
   dead); watercolor untouched.
4. **No reference tip asset** in tracked files; no dev server; the artist runs Studio;
   no push.
5. **The study is CPU/2D** — its per-dab stamp is not ported as sampling. The
   engine's tip law is the implementation; the study only supplies the look and
   the natural laws.

## Engine anchors (verified 2026-12-05)

- `packages/efx-watercolor/src/playground/brushes.ts`: `BRUSH_PRESETS` (436),
  `BRISTLE_RESPONSE_IDS` (341, explicit list — never a prefix predicate),
  `BrushDefaults` landing bag (21), `roughness` (dry-media re-threshold),
  `stampJitter`, `textureId`, `tipStrokeAnchored`; procedural `bristleTip` (302).
- `packages/efx-watercolor/src/brushes/tips.ts` + `maskRegistry.ts`: tip records,
  mask registry (`wc/default-*`), procedural fallback; a response id never
  enters the registry.
- `packages/efx-watercolor/src/playground/shaders.ts`: `BRISTLE_GATHER`;
  `tipMask` + `uTipMix` (1266–1322); `uTipStrokeAnchored` / `uTipAlongStretch`
  / `uTipStrokeAxis` / `uTipCurvature` (1277–1338).
- `packages/efx-watercolor/src/playground/Engine.ts`: relief target **R16F**
  (1030), per-dab relief (`bristleReliefPass` 3643), `reliefFS`; display 5-tap
  emboss (shaders 2992–3033); paper RGBA8 (r lit relief, g height, b mottle,
  a fleck).

## Sequence

**Q1 → Q2 (corrective chain) → Q4 (Q3 folded in).** Q2 proper was UAT-failed and
delivered through its corrective quicks (Q2b, then the motif-stability quick);
Q3's remainder moved into Q4. Each quick ends with a Studio state the artist
paints; the Studio UAT is the gate.

---

## Q1 — Solid Bristle tip tracer (`--full`)

**Goal.** One selectable Solid Bristle response painting through the shipped
per-bristle gather and the shipped tip pipeline. No new pass, no new target, no
clump law.

**Scope.**
- Add `bristle-solid` to `BRUSH_PRESETS` (group acrylic) with a defaults landing
  bag mapping the study's values onto the existing controls (size, load, pickup,
  dry, emboss, grain, feather, fiber, edgeBlur), and add the id to
  `BRISTLE_RESPONSE_IDS`.
- Tip: ship the procedural `bristleTip` as the default; the existing texture
  pick may bind a `wc/default-*` mask through `textureId`, with
  `tipStrokeAnchored` enabled when textured. Set `roughness > 0` (the dry-media
  re-threshold). No reference tip asset.
- The tip composes with `BRISTLE_GATHER` through `uTipMix`: the tip says where,
  the gather says how much.

**Gates.**
- New row inactive / not selected → identity digests byte-identical (frozen
  seam 2).
- Per-stroke determinism: same seed → same stroke.
- The shipped tip-law bars on the new tip: **BEAD-GONE**, **CONTINUITY
  no-regression**, **ACROSS non-collapse** (261203-h8x probe).
- Studio UAT: the brush is selectable and paintable.

**Non-goals.** Record fields beyond the existing AQTL v6; pressure beyond the
existing per-row `pressureLink` (default 0); packaged cost; UI sliders.
**Stop.** If the shipped gather + tip cannot carry the dry-bristle look, report
the measured gap before adding any new law.

**Launch.**
```text
/gsd-quick --full
v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer).
Read SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md §Q1 and execute it.

Non-negotiables: the 261203-h8x tip law (origin/dev cd3eeb06e; docs 328d97878)
is frozen — reuse tipStrokeAnchored, never re-derive; existing brushes stay
byte-identical; no reference tip asset; no new pass/target; no dev server; no push.
Gates: identity digests, per-stroke determinism, BEAD-GONE / CONTINUITY /
ACROSS non-collapse, Studio UAT.
```

---

## Q2 — Relief map adaptation (`--full`)

> **Delivered by the corrective chain (2026-12-06/07).** Q2 proper was UAT-failed
> and superseded; Q2b (261206-gjh) + the motif-stability quick (261206-q3u) shipped
> the per-pixel surface isolation, the Emboss-driven amplitude, the artist's
> bundled tips and the deterministic, pressure-invariant sampling. Read this
> section as history for the corrective quicks.

**Goal.** The Solid Bristle response renders the study's relief system — a
float film-height map coupled to the paper tooth plus the rich surface pass —
gated to the response. Existing brushes keep the shipped relief bytes.

**Scope.**
1. **Map / accumulation.** The study's film height (`Δh = min(1 − h, added ×
   0.45)`, the tooth gated into `h`) vs Studio's R16F per-dab thickness. Decide
   **R16F vs R32F by measurement**; keep the engine's target unless the gate
   proves a precision need.
2. **Tooth coupling.** One paper tooth drives the deposit gate and the lit
   relief (`naturalDryContact` + burial: `tooth × paperDepth × exp(−film ×
   400)`). The existing paper path is untouched for existing brushes.
3. **Surface pass.** Port the study's law into the display: `surface = film ×
   relief + buried tooth`, central differences at ±1 and ±2 px, wide diffuse
   normal, 8-direction groove occlusion (radii 3/7), hue-tinted shadow, Blinn
   gloss with the flat-paper subtraction. Gate it to the Solid Bristle response
   (or a display mode) so existing brushes render the shipped bytes.
4. Record it as a **NEW law**, not a G0 port.

**Gates.** Raw relief digest byte-identical for existing brushes; new-response
relief present; live↔committed parity; per-stroke determinism; packaged cost at
1080²/2K with the 8-way occlusion measured and within the engine budget; Studio
UAT.

**Frozen.** The 261203-h8x tip sampling (no tip changes in this quick).
**Non-goals.** The Q1 tracer, record fields beyond the existing,
pickup/pressure, UI sliders. No new render target unless the measurement proves
it; no engine change for existing brushes.
**Dependency.** Q1's response row.

**Launch.**
```text
/gsd-quick --full
v2.2.0 in-milestone — Solid Bristle Q2 (relief map adaptation).
Read SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md §Q2 and execute it.

Frozen: the 261203-h8x tip sampling — no tip changes in this quick; existing
brushes keep the shipped relief bytes and the raw relief digest. The study's
relief law is a NEW law, gated to the Solid Bristle response.
Gates: raw relief identity, new-response relief, live↔committed parity,
determinism, packaged cost at 1080²/2K, Studio UAT.
```

---

## Q3 — folded into Q4 (2026-12-07)

> Q3's remaining scope was too small for its own cycle. The AQTL v6
> record/replay gate, the pickup-hue check and the `pressureLink` decision moved
> into Q4 (finish). The marker/film persistence (sheet snapshot, undo,
> capture/restore), determinism and live↔committed parity by construction are
> already delivered by the Q2 corrective chain.

---

## Q4 — Finish (light, trimmed 2026-12-07)

**Goal.** Ship-ready: packaged cost, final Studio UAT, docs.

**Already delivered — do not redo:** the library landing defaults (Emboss 1 /
Pickup 100 / Feather noise 5), tips 01/02 (01 default, 02 switchable through the
existing pick), the light defaults 125/75/1 and the surface calibration.
**Deliberate non-goal:** the study's full slider panel (bristles, drag,
viscosity, length, flow jitter, depletion, hair pitch, sweep flow). The
response exposes the existing Studio controls only.

**Scope.**
- **Record/replay (AQTL v6, from Q3).** A recorded Solid Bristle stroke replays
  byte-identically after a record round-trip: the deterministic sampling phase,
  the bundled tip `textureId` / `tipStrokeAnchored`, and the surface/marker
  state (the marker rebuilds from the replayed dabs; the surface is
  sheet-level). Confirm no new record fields are needed beyond AQTL v6 — add
  one only if the replay gate proves it.
- **Pickup hue (from Q3).** Verify the gather's pickup/smear hue on the new
  response at Pickup 100 in the final UAT.
- **`pressureLink` (from Q3).** Expose the row (default 0 = pressure-invariant,
  like the study) and take the artist's decision.
- **Packaged cost.** Measure the built .app at 1080² and 2K (bakeMs/renderMs
  deltas plus the surface display draw) and report the delta against the
  shipped engine; must stay within the engine budget.
- **Final Studio UAT.** The artist's closing pass — tips 01/02, the defaults,
  light 125/75/1, mixed sheets, undo/redo, pickup.
- **Docs.** The brush/response entry, the study-derived laws and calibration
  notes, release notes.

**Gates.** Same seed → byte-identical replay after a record round-trip; pickup
hue stable; `pressureLink` behaves as decided; packaged cost measured and
within the engine budget; the artist's final Studio UAT; docs updated.
**Frozen.** Tip law; identity digests.

**Launch.**
```text
/gsd-quick
v2.2.0 in-milestone — Solid Bristle Q4 (finish; Q3 folded in).
Read SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md §Q4 and execute it.
Packaged cost at 1080²/2K on the built app; AQTL v6 record/replay
byte-identical (deterministic phase, tip textureId, marker rebuild); pickup hue
at Pickup 100; the pressureLink decision (default 0 = pressure-invariant);
final Studio UAT; docs. The landing defaults, tips 01/02 and the texture pick
are already delivered — do not redo; the study's full slider panel is out of
scope.
No tip or relief law changes. No dev server; no push.
```

---

## Rulings

- **`pressureLink`**: per-row, default 0 (pressure-invariant, like the study);
  Q3 exposes the row and the artist's UAT decides whether pen pressure enters
  the bristle contact.
- **Tip default** (resolved 2026-12-06): the artist's own square crops of the
  demo tip, bundled as `wc/default-bristle-solid` (bristle-01, default) and
  bristle-02 (switchable). The artist authorized the asset; the redistribution
  licence remains a release gate.
- **Relief precision** (resolved in Q2): R16F held (d1 median 39 / 27.5 ulps
  against a bar of 4); no R32F target.
- **Study slider panel** (decided 2026-12-07): out of scope for v2.2.0 — the
  response exposes the existing Studio controls only.

## Spike handoff

- 011 CLOSED PARTIAL. 012 closes as **HANDOFF** (the tip technique is chosen;
  the arc-clump hybrid stays a control). No spike 013.
- The 012 study clone and probes remain the record; the production plan is this
  file.
