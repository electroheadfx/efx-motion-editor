---
phase: 261207-pan
plan: 01
subsystem: studio-paint-tip
tags: [glsl, solid-bristle, textured-tip, travel-arc, tdd, headless-chrome]

# Dependency graph
requires:
  - phase: 261207-hnq
    provides: the Solid Bristle tuning bag (alpha pair bound beside the new uniform) and the surface-uniform delivery pattern
  - phase: 261206-gjh
    provides: the surface-only gather permutation and the study tipMask replacement
provides:
  - SOLID_TIP_SAMPLE_PX = 40 exported from bristles.ts (the non-study along repeat, document texels)
  - surface-only uTipSamplePx uniform + ONE gather bind
  - the tiled non-study tipMask arm (dab-frame across, travel-arc along, upright, LOD 0)
affects: [any future change to the non-study surface tip law or its repeat]

# Actuals (#2632) — same scale as the plan estimate (chars/4 over the realized diff).
actuals:
  tokens: 4155
  tasks: 2
  commits: 1
# Measured from the on-disk ledger (#3968), not narrated.
plan_head_before: db3be6654156e535571803ee9e0b138347ae2065
plan_head_after: 297075a5ac287e8f6cf495c72fab693f173d53b1

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Tiled along-stroke sampling: the phase is the pixel's own cumulative travel arc (dab-invariant), never a per-dab offset or hash"
    - "Upright row flip (1 - y) + textureLod LOD 0, the study sampler's conventions reused on the non-study arm"
    - "Fixed law constant bound as a surface-only uniform — no tuning row, no UI"

key-files:
  created:
    - .planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts

key-decisions:
  - "D-1: the non-study arm keeps the shipped dab-frame statements verbatim for the ACROSS read only (tq.x); the recorded uTipRotation never enters the tiled phase"
  - "D-2: the along phase reuses the study branch's construction (uAlongPx - qs.y * hw over uTipStrokeAxis), so overlapping dabs land on the same phase — no step or seam at dab boundaries"
  - "D-3: the repeat is a fixed law constant (SOLID_TIP_SAMPLE_PX = 40) bound as a surface-only uniform; textureLod at LOD 0 is mandatory so the fract wrap cannot print a mip seam"

requirements-completed: [261207-pan]

coverage:
  - id: D1
    description: "Non-study tips on bristle-solid tile the chip along the stroke: dab-frame across, travel-arc along every SOLID_TIP_SAMPLE_PX = 40 document texels, upright 1 - y, LOD 0, rotation on the across read only"
    requirement: "261207-pan"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMotif.test.ts#tiles every other tip along the stroke on the surface gather (261207-pan)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#replaces the tooth operand AND the tip arm in the surface gather"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts#binds the tiled non-study along repeat exactly once (261207-pan)"
        status: pass
    human_judgment: true
    rationale: "Row continuity down/along the stroke is what the paint LOOKS like — reserved for the artist's Studio UAT rows below."
  - id: D2
    description: "All five surface programs compile in real WebGL2 and the bundled wc/default-wootha-002 mask reaches the page (tipTextureId echo, tipMix 1, tipNote null)"
    requirement: "261207-pan"
    verification:
      - kind: other
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002"
        status: pass
    human_judgment: false
  - id: D3
    description: "The 3 Solid Bristle study crops, BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL stay byte-identical; no other brush, law or UI change"
    requirement: "261207-pan"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMotif.test.ts#keeps the seeded phase byte-for-byte in every non-surface sampler"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#keeps BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL byte-identical to today"
        status: pass
    human_judgment: false

duration: ~4min
completed: 2026-12-07
status: complete
---

# Quick 261207-pan Summary: tile the non-study surface tip along the travel arc

**On the bristle-solid response with any non-study tip (e.g. Wootha 002), the chip now samples along the pixel's own cumulative travel arc every 40 document texels — the dab frame keeps the profile across the brush width (and the recorded rotation on that across read only), so the chip rows repeat down the stroke continuously instead of staggering once per dab with blank gaps between copies. The 3 Solid Bristle study crops, every other brush and the UI are untouched.**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-12-07T17:24:49Z
- **Completed:** 2026-12-07T17:27:00Z
- **Tasks:** 2 (Task 1 `type="tracer" tdd="true"`: RED then GREEN; Task 2 evidence/reporting)
- **Files modified:** 6 code (3 sources + 3 pins) + this SUMMARY

## The law as implemented

In the surface gather (`BRISTLE_GATHER_SURFACE` only, `brush.id === 'bristle-solid'`), the `uTipStudyRibbon = 0` arm of `STUDY_TIP_MASK`:

- **ACROSS** — the shipped dab-frame statements stay verbatim: `q` from the dab's `uAxis`, the `uTipAspect` squash, `a = uTipRotation`, `tq`. Only `tq.x` is sampled, so the chip's profile spans the brush width and turns with the stroke direction; the recorded rotation reaches only this across read and never the phase.
- **ALONG** — the study branch's construction: `qs` in `uTipStrokeAxis`, `hw = max(uHalfWidthPx, 1.0)`, `arcPx = uAlongPx - qs.y * hw`. The phase is dab-invariant, so overlapping dabs land on the same value — no step or seam at dab boundaries — and a bigger brush spans more repeats automatically.
- **Sample** — `vec2 suv = vec2(clamp(tq.x * 0.5 + 0.5, 0.0, 1.0), 1.0 - fract(arcPx / max(uTipSamplePx, 1.0)));` then `textureLod(uTip, suv, 0.0).r`. The upright flip (`1 - y`) matches the study sampler's convention (image top at t = 1); LOD 0 avoids an implicit-derivative mip seam at every fract wrap.
- The removed per-dab dab stamp: the e0/e1 `uPoint` hash, the jitter slice and the plain `texture(uTip, suv)` read are gone from the surface arm.
- New constant `SOLID_TIP_SAMPLE_PX = 40` in `bristles.ts` (document texels per chip height; no tuning row, no UI), declared surface-only as `uniform float uTipSamplePx;` beside the tip-alpha pair, bound once in `bindGather` as `gl.uniform1f(p.u.uTipSamplePx!, SOLID_TIP_SAMPLE_PX);` — the threat-register guard `max(uTipSamplePx, 1.0)` keeps the division defensive.

## Test evidence (measured)

- **RED (before implementation):** `solidMotif/solidMarker/engineTipIdentity` — 4 failed | 63 passed (missing arc line, uniform, bind and the one-bind count — the shipped dab-stamp arm).
- **GREEN:** same three files — 3 files passed, **67/67 tests passed**.
- **Full engine suite:** `pnpm --dir packages/efx-watercolor exec vitest run` — **50/50 files passed, 1345 passed | 8 skipped** (HEAD baseline: green).
- **Typecheck:** `pnpm --dir packages/efx-watercolor run check` — exit 0.
- **Studio dist:** `pnpm --dir packages/efx-watercolor run build` — ESM + DTS build success (local, gitignored, uncommitted); `uTipSamplePx` present in `dist/index.mjs`.
- **Compile proof (real WebGL2, headless Chrome):** `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002` — all five surface programs compiled at the first dab; the route report echo **tipTextureId `wc/default-wootha-002`, tipMix 1, tipNote null** (the real bundled mask reached the page; `tipBands` 3, along runs median 7 px). Result JSON `/tmp/medium-engine/pan-tip-tile.json`; capture PNG `/tmp/medium-engine/pan-tip-tile-pigment.png`.

## Guardrail statement

- The `uTipStudyRibbon > 0.5` study branch is untouched (the diff shows only the non-study arm); the 3 Solid Bristle crops keep the approved stroke-anchored sampler byte-identically.
- `BRISTLE_GATHER` and `BRISTLE_GATHER_NEUTRAL` are byte-identical (their pins pass unmodified; the surface-only uniform fragment and tipMask replacement never reach them).
- No other brush, law, display program, dab/concentration/surface law or UI changed; the only new uniform is a compile-time constant.

## Studio UAT — PENDING (artist)

Restart the Studio FULLY first (the surface programs compile at startup, and the app resolves the new shader text from the rebuilt dist). Then pick **Wootha 002** on the **Solid Bristle** brush:

- [ ] (a) Vertical stroke — the white row repeats continuously down the stroke with **no blank gaps** between repetitions.
- [ ] (b) Horizontal stroke — same continuity, turning with the stroke direction.
- [ ] (c) The 3 Solid Bristle study crops paint exactly as before (unchanged sampler).

**Post-UAT follow-up:** after the artist signs, update the memory `feedback_tip_law_solid_bristle.md` to record the tiled non-study law. The quick is NOT done before UAT (no done before UAT).

## Known Stubs

None — no stub, placeholder or hardcoded empty value was introduced; the tiled arm is fully wired to the constant and the mask.

## Deviations from Plan

None — plan executed exactly as written. (One in-flight wording fix: the shader comment must not repeat the `uJitter` token inside the pinned tipMask slice; reworded to "the stamp's jitter slice" before the GREEN run.)

## Self-Check: PASSED

- All 6 committed files exist and are tracked; commit `297075a5a` is an ancestor of HEAD; measured commits `db3be6654..HEAD` = 1.
- Full engine suite green (50/50 files, 1345 passed | 8 skipped), typecheck exit 0, build exit 0, harness gate `pan-tip-tile` passed with the Wootha 002 echo.
- Nothing pushed; no dev server started; vitest run only.
