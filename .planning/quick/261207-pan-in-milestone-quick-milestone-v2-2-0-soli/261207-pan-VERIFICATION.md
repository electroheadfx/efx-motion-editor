---
phase: 261207-pan
verified: 2026-12-07T17:30:25Z
status: human_needed
score: 6/6 must-haves verified
covered_files: [".planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-PLAN.md", ".planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/bristles.ts", "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts", "packages/efx-watercolor/src/playground/shaders.ts", "packages/efx-watercolor/src/playground/solidMarker.test.ts", "packages/efx-watercolor/src/playground/solidMotif.test.ts"]
covered_digest: "v4:sha256:64d6ab90d9a5c0bda0699df94854bdab6fe2e26d88af2ac9727bedd09b647fa8"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Restart the Studio fully (surface programs compile at startup and resolve the new shader text from dist), then paint a VERTICAL stroke with Wootha 002 on the Solid Bristle brush"
    expected: "The chip's rows repeat continuously down the stroke with no blank gaps between repetitions"
    why_human: "Row continuity is what the paint LOOKS like — the visual continuity judgment is reserved for the artist's Studio UAT by the task goal (no done before UAT)"
  - test: "Paint a HORIZONTAL stroke with Wootha 002 on the Solid Bristle brush"
    expected: "Same continuity along the stroke, the repeat turning with the stroke direction"
    why_human: "Rendered row continuity and orientation are visual judgments; the source law and the measured 40-texel period prove construction, not the artist's look"
  - test: "Paint with each of the 3 Solid Bristle study crops on the Solid Bristle brush"
    expected: "They paint exactly as before — the approved stroke-anchored sampler is unchanged"
    why_human: "Before/after look comparison of the study crops against the shipped build is a visual judgment"
---

# Quick 261207-pan Verification Report

**Task Goal:** In-milestone quick — milestone v2.2.0 (Solid Bristle / Medium engine). Add along-stroke tip sampling to the non-Solid-Bristle tips on the 'bristle-solid' response only, and stop stamping them once per dab. Keep the dab frame ACROSS (mask X across the stroke, rotation on the across read only); replace the ALONG axis with a continuous stroke-anchored sampling repeating the chip along the travel every SOLID_TIP_SAMPLE_PX (start 40, new bristles.ts constant, bound as a uniform beside the tip-alpha pair); phase = cumulative travel arc (uAlongPx minus along-offset via uTipStrokeAxis), fract'd, never per-dab; upright row flip (sample at 1 - y); LOD 0. Guardrails: touch ONLY the uTipStudyRibbon=0 branch of the surface tipMask + one constant + one uniform bind + source pins; the 3 Solid Bristle study crops' sampler is untouched; no other brush, law or UI. vitest run only; surface programs must compile in WebGL2 via the headless-Chrome harness. Artist Studio UAT (Wootha 002: vertical/horizontal continuity; 3 study crops unchanged) remains PENDING — no done before UAT.
**Verified:** 2026-12-07T17:30:25Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | On bristle-solid with a NON-study tip (uTipStudyRibbon = 0), the surface gather samples the chip ALONG the stroke continuously: mask X stays the dab-frame across, mask Y is the travel arc repeating every SOLID_TIP_SAMPLE_PX = 40 at 1 - fract(phase), no per-dab phase or hash | ✓ VERIFIED | `packages/efx-watercolor/src/playground/shaders.ts:1283-1306` — non-study arm rewritten to the exact tiled law (the dab-stamp e0/e1 hash, jitter slice and plain `texture(uTip, suv)` read are removed); pin `solidMotif.test.ts` "tiles every other tip along the stroke on the surface gather (261207-pan)" asserts the exact lines plus negatives, green. Probe on rendered pixels: `tipAutocorr.topPeakLagPx: 40`, `topPeakR: 0.7203` — the repeat period is the 40-texel travel constant, not the 1.72 px dab spacing |
| 2 | The phase is the study branch's construction uAlongPx - qs.y * hw over uTipStrokeAxis, never the dab offset — overlapping dabs land on the same phase, no step/seam at dab boundaries, bigger brush spans more repeats | ✓ VERIFIED | `shaders.ts:1299-1301`: `qs` from `uTipStrokeAxis`, `hw = max(uHalfWidthPx, 1.0)`, `arcPx = uAlongPx - qs.y * hw` — identical construction to the study arm (line 1255-1266); pin asserts each line verbatim |
| 3 | The recorded uTipRotation applies to the ACROSS read only; it never enters the tiled phase | ✓ VERIFIED | `shaders.ts:1297-1302`: `a = uTipRotation` feeds `tq`; only `tq.x` enters `suv`, the Y term depends solely on `fract(arcPx / max(uTipSamplePx, 1.0))` |
| 4 | The 3 study crops (uTipStudyRibbon = 1) take the approved sampler byte-identically; BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL keep the shipped dab-stamp law byte-identically; no other uniform, law, brush or UI changes | ✓ VERIFIED | Commit `297075a5a` diff: the study branch body untouched (only JS comment prose above it changed); `SOLID_GATHER_UNIFORMS` and the `STUDY_TIP_MASK` replacement are `surface`-gated (`shaders.ts:1199-1220, 1896`), so the non-surface exports are unchanged by construction; pins "keeps the seeded phase byte-for-byte in every non-surface sampler" and "keeps BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL byte-identical to today" green; commit touches only the 6 declared code files + one Beads planning artifact |
| 5 | All five surface programs compile in real WebGL2 (headless-Chrome harness) and a bundled wc/default-wootha-002 mask provably reaches the page (tipTextureId echo, tipMix 1, tipNote null) | ✓ VERIFIED | Re-ran the harness myself: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002` exit 0, renderer "WebKit WebGL", verdict "MEDIUM-ENGINE CAPTURED"; the fresh report echo is `tipTextureId: wc/default-wootha-002`, `tipMix: 1`, `tipNote: null` |
| 6 | The artist's Studio UAT (Wootha 002: vertical/horizontal continuity; 3 study crops unchanged) is recorded PENDING in the SUMMARY — not marked done here | ✓ VERIFIED | `261207-pan-SUMMARY.md:132-140` — the three UAT rows are unchecked with "The quick is NOT done before UAT (no done before UAT)" |

**Score:** 6/6 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/bristles.ts` | SOLID_TIP_SAMPLE_PX = 40 with doc comment beside the tip-alpha pair | ✓ VERIFIED | Line 366-371: exported constant, document-texels doc comment, "no tuning row, no UI" |
| `packages/efx-watercolor/src/playground/shaders.ts` | Surface-only uniform declaration + rewritten non-study tipMask arm | ✓ VERIFIED | `uniform float uTipSamplePx;` at 1213 in the surface-only `SOLID_GATHER_UNIFORMS`; tiled arm 1283-1306 exact per plan |
| `packages/efx-watercolor/src/playground/Engine.ts` | One import + one bind beside the tip-alpha pair | ✓ VERIFIED | Import at line 36 (alphabetical, between SOLID_EMBOSS_REFERENCE and SOLID_TOOTH_HI); `gl.uniform1f(p.u.uTipSamplePx!, SOLID_TIP_SAMPLE_PX);` at 4680 immediately after the uTipAlphaHi bind; comment does not repeat the token (the one-bind count pin) |
| `packages/efx-watercolor/src/playground/solidMotif.test.ts` | Tiled-law pin with exact lines and dab-stamp negatives | ✓ VERIFIED | New it asserts the dab-frame lines, qs/hw/arcPx, the exact suv/t2 lines, th/return, the surface declaration, and 6 negatives (`uJitter`, `uDisplaceSeed`, e0/e1, plain texture read); green |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | Surface token list + bind assertions updated | ✓ VERIFIED | Section 9 token list adds arcPx/suv/t2/uTipSamplePx tokens; new bind test asserts the exact bind line and the Engine import entry; green |
| `packages/efx-watercolor/src/playground/engineTipIdentity.test.ts` | Exactly ONE uTipSamplePx bind from the compile-time constant | ✓ VERIFIED | New it asserts `ENGINE_SOURCE.split('uTipSamplePx').length - 1 === 1` and the exact bind line; green |
| `.planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md` | Measured evidence, guardrails, pending UAT | ✓ VERIFIED | Exists on disk (untracked — the orchestrator bundles it); measured counts match my independent runs; UAT rows pending |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `bristles.ts` | `Engine.ts` | SOLID_TIP_SAMPLE_PX imported and bound unconditionally as uTipSamplePx in bindGather, beside the uTipAlphaLo/uTipAlphaHi pair | ✓ WIRED | Engine.ts:36 import; Engine.ts:4680 bind directly after the alpha pair (4674-4675) |
| `Engine.ts` | `shaders.ts` | The uTipSamplePx bind feeds the surface-only uniform; the non-study arm divides the travel arc by it (max-guarded) | ✓ WIRED | shaders.ts:1213 declaration inside the `surface ?` fragment; shaders.ts:1302 `fract(arcPx / max(uTipSamplePx, 1.0))` |
| `shaders.ts` | `Engine.ts` | gatherProgram selects surface permutations ONLY for brush.id === 'bristle-solid'; the uTipStudyRibbon gate keeps the 3 crops on the approved sampler | ✓ WIRED | Engine.ts:4516 brush-strict selection of the five surface programs; Engine.ts:4686 binds uTipStudyRibbon = 1 only for bristle-solid + isStudyTipTexture; shaders.ts:1896 replaces tipMask only when `surface` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| Surface tipMask tiled arm (`BRISTLE_GATHER_SURFACE`) | `arcPx` / `suv` / `t2` | Real stroke state: `uAlongPx` (cumulative stroke distance), `uTipStrokeAxis`, `uHalfWidthPx`, and the compile-time `uTipSamplePx` bound from `SOLID_TIP_SAMPLE_PX` | Yes — probe import of the bundled Wootha 002 mask paints and the rendered along profile autocorrelates at exactly the 40-texel period (`topPeakLagPx: 40`, r 0.7203) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| The three pin files green in full | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/engineTipIdentity.test.ts` | 3 files passed, 67/67 tests passed | ✓ PASS |
| Full engine suite green | `pnpm --dir packages/efx-watercolor exec vitest run` | 50/50 files passed, 1345 passed \| 8 skipped (the 8 skips are `describe.skipIf(!gpu)` WebGL2 blocks in the unrelated adapter test — no requirement-linked test disabled) | ✓ PASS |
| Typecheck | `pnpm --dir packages/efx-watercolor run check` | `tsc --noEmit` exit 0 | ✓ PASS |
| Dist build (fresh text for the Studio) | `pnpm --dir packages/efx-watercolor run build` | exit 0; `dist/index.mjs` contains `uTipSamplePx` | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| Medium-engine headless-Chrome compile proof (real bundled Wootha 002 mask) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002` | exit 0; verdict "MEDIUM-ENGINE CAPTURED"; renderer "WebKit WebGL"; report `/tmp/medium-engine/pan-tip-tile.json` echo `tipTextureId: wc/default-wootha-002`, `tipMix: 1`, `tipNote: null`, `tipBands: 3`, along runs median 7 px, `tipAutocorr.topPeakLagPx: 40 @ 0.7203` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261207-pan | 261207-pan-PLAN.md | Tile the non-study surface tips along the travel arc; keep the dab frame across; study crops, other brushes and UI untouched; UAT pending | ✓ SATISFIED | Truths 1-6 above; no orphans — quicks never update ROADMAP (ROADMAP.md line 112) and REQUIREMENTS.md holds no quick-level entry |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| solidMotif.test.ts | 261207-pan | yes | 0 | no | Value (exact shader lines + negatives) | OK |
| solidMarker.test.ts | 261207-pan | yes | 0 | no | Value (exact token list + exact bind line) | OK |
| engineTipIdentity.test.ts | 261207-pan | yes | 0 | no | Value (exact bind + one-occurrence count) | OK |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0. **Insufficient assertions:** 0. Runtime behavior beyond source pins is covered by the headless-Chrome probe (rendered pixel periodicity).

### Decision Coverage

Skipped — the quick task directory holds no CONTEXT.md (no `<decisions>` block to audit).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `packages/efx-watercolor/src/playground/Engine.ts` | 4681-4685 | Stale comment: the uTipStudyRibbon bind's comment still describes the 0-branch as "the shipped dab-space footprint law (whole chip over the brush, turning with the stroke direction)", which 261207-pan has replaced | ℹ️ Info | Documentation drift only; the bind itself is correct and the shader arm is verified. Not touched because the guardrail limited source edits to the named items |

No TBD/FIXME/XXX debt markers, TODO/HACK/PLACEHOLDER, placeholder copy, empty implementations or console-log-only code in any of the six modified files. No stub or hollow-prop patterns in the rewritten arm.

### Human Verification Required

### 1. Vertical row continuity (Wootha 002 on Solid Bristle)

**Test:** Restart the Studio FULLY (surface programs compile at startup and resolve the new shader text from the rebuilt dist). Then pick Wootha 002 on the Solid Bristle brush and paint a vertical stroke.
**Expected:** The chip's rows repeat continuously down the stroke with no blank gaps between repetitions.
**Why human:** Row continuity is what the paint looks like — the visual judgment is reserved for the artist's Studio UAT by the task goal (no done before UAT).

### 2. Horizontal row continuity (Wootha 002 on Solid Bristle)

**Test:** Paint a horizontal stroke with Wootha 002 on the Solid Bristle brush.
**Expected:** Same continuity along the stroke, the repeat turning with the stroke direction.
**Why human:** Rendered continuity and orientation are visual judgments; the source law and measured 40-texel period prove construction, not the artist's look.

### 3. The 3 Solid Bristle study crops unchanged

**Test:** Paint with each of the 3 Solid Bristle study crops on the Solid Bristle brush.
**Expected:** They paint exactly as before — the approved stroke-anchored sampler is unchanged.
**Why human:** A before/after look comparison of the study crops is a visual judgment.

### Gaps Summary

No gaps. Every must-have truth is verified against the codebase: the non-study surface tipMask arm implements the exact tiled law (dab frame across with the recorded rotation on the across read only, travel-arc along at 1 - fract(arc / 40), upright flip, LOD 0), the constant/uniform/bind are in place and counted once, the study branch and both non-surface gathers are byte-identical, and the headless-Chrome harness compiles the surface programs and echoes the real Wootha 002 mask with a measured 40-texel along period. The only open items are the artist's Studio UAT rows, which the task goal explicitly keeps pending (no done before UAT).

---

_Verified: 2026-12-07T17:30:25Z_
_Verifier: Claude (gsd-verifier)_
