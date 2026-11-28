---
phase: 261128-pfd
verified: 2026-11-28T18:26:00Z
status: human_needed
score: 7/8 must-haves verified
covered_files:
  - .planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-PLAN.md
  - .planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-SUMMARY.md
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleStrokeBridge.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.restore.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/determinismContract.test.ts
  - packages/efx-watercolor/src/payload/codec.test.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.test.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
covered_digest: "v4:sha256:952e90cce36eed4933a6e8a80a47b9c0700b39a0c0a48d76f8e0f96020b09c6b"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "Undo restores the thickness byte-exactly for exactly the swept dab rects (footprint + kernel margin) and redo reapplies them; the sim stays asleep through both."
    test: "Paint and emboss a band, run a Cmd-held smoothing pass, let it settle, then Undo and Redo."
    expected: "Undo restores the emboss exactly (no residual smoothing, no erased band) and Redo re-applies it; the fluid sim stays asleep through both (no wash movement on either)."
    why_human: "vitest has no WebGL2, and no probe row exercises a smoothing stroke's undo (the only probe undo/redo row is the edge-layer scenario). The undo routing is source-pinned only — this.touch(grown, false) saves pool 0 with snapshotLayers(), whose 4th entry is this.relief.views[0] — so byte-exactness of the restore and the asleep-sim claim are runtime facts nothing automated here exercises."
human_verification:
  - test: "Undo / Redo after a Cmd-held smoothing pass (SUMMARY UAT row 4; also the behavior-unverified truth above)"
    expected: "Undo restores the emboss exactly and Redo re-applies it, with the fluid sim asleep (no wash movement on either)."
    why_human: "The relief undo round-trip has no automated test (no WebGL2 in vitest; no probe undo row for smoothing); only the source routing is pinned."
  - test: "Live flatten (SUMMARY UAT row 1)"
    expected: "In the Studio canvas, holding Cmd and dragging the brush across a painted, embossed band flattens the emboss gently where the brush passes; the paint and its colour do not move, and no band edge appears at the dab rim."
    why_human: "Visual appearance and the artist's subjective 'tres doucement' judgment."
  - test: "Repeated passes (SUMMARY UAT row 2)"
    expected: "Dragging again over the same band flattens it further; a single quick swipe barely changes it."
    why_human: "Feel of the per-pass strength is a visual/interactive judgment (the probe quantifies one pass at -20.8 % roughness; the artist decides whether that reads as gentle)."
  - test: "Bare paper (SUMMARY UAT row 3)"
    expected: "A Cmd-held stroke over bare paper gains nothing (no relief, no pigment) and the cursor reads no paint."
    why_human: "Cursor readout and live canvas state are UI behavior."
  - test: "Settle and re-render (SUMMARY UAT row 5)"
    expected: "After the stroke settles and after one forced re-render (G), the effect is unchanged."
    why_human: "Requires the live render loop and a real GL surface."
  - test: "Reopen and reload (SUMMARY UAT row 6)"
    expected: "Leave the frame and reopen the key (then reload the project): the stroke still reads as smoothing with no pigment added, and a FRESH Cmd + drag after the reopen still flattens the emboss instead of erasing it or silently doing nothing."
    why_human: "Project reopen and the same-size restore scratch re-allocation are runtime persistence/GPU-target facts with no automated test in this repo."
  - test: "Duplicate and Roto copy (SUMMARY UAT row 7)"
    expected: "Duplicate the smoothing stroke (and copy it through a Roto script): the copy is still a smoothing stroke when replayed."
    why_human: "End-to-end Studio/Roto interaction; the carriers are unit-tested, the live replay is not."
---

# Phase 261128-pfd: Cmd + drag smooths the emboss Verification Report

**Phase Goal:** Add the Cmd-held paint gesture in the Studio (Physic Paint) canvas: holding Command while dragging the brush performs a RELIEF-ONLY smoothing pass instead of painting — a gentle local blur of the existing paint-thickness (relief) field, so the rendered emboss flattens progressively as the artist brushes over it. (Quick task, no ROADMAP phase: must-haves are the PLAN frontmatter's 8 truths; the PLAN failures read "tres doucement", "au lieu de peindre", "un flou qui l'applatit doucement".)
**Verified:** 2026-11-28T18:26:00Z
**Status:** human_needed
**Re-verification:** No — initial verification (no prior VERIFICATION.md in the task directory)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Cmd + drag smooths the EXISTING emboss and adds NOTHING else: pigment, wetness, velocity, coverage, last-touch untouched; the fluid sim never wakes | ✓ VERIFIED | Latch `const smoothRelief = e.metaKey && tool === 'brush';` (Engine.ts:2901) → stamped into the stroke literal (2908); the smoothing branch is the FIRST statement of `case 'brush':` (3374-3381) and breaks before any brush read/bristle seeding; `reliefSmoothDab` (3769-3795) writes only `this.relief` (`gl.disable(gl.BLEND); g.draw(this.relief, writeRect)`) and calls `this.touch(grown, false)` (no `minAwakeUntil` extension, Engine.ts:4631); pins reject `this.ink`, `this.fixed`, `this.wet`, `this.cover`, `this.lastTouch`, `protectHistory`, `bristleSnapshot`, `brushInk`, `coverageDeposit`, `brushWet`, `splatVelocity` in the pass/branch (relief.test.ts:673-725). Behavior: the probe drives the shipped projection (toStudioStroke → adapter → scriptBegin) and measures `pigmentMean` EXACT identity at all three captures (0.064504) while relief roughness falls — PASS. |
| 2 | A gentle local DIFFUSION (5-tap cross at a fixed document-texel radius, soft round dab mask, small per-dab rate); constant field and linear ramp are fixed points; repeated passes converge; the peak never rises | ✓ VERIFIED (deviation adjudicated ACCEPTED — see below) | `reliefSmoothFS` (shaders.ts:144-169): 5-tap cross at `uTexel * uTap`, `dabMask` smoothstep, `gate`, pair-symmetric `flow`, `o0 = vec4(c + uRate * gate * flow / 5.0, ...)`. Constants in-band: KERNEL 3 (band 1-4), RATE 0.3 (band 0.04-0.30), DEADBAND 1e-4 (band 1e-4-2e-3) (Engine.ts:359/368/374; pinned relief.test.ts:606-621). Probe: roughness 0.000806 → 0.000638 (bar ≤ 0.8× = 0.0006448, PASS), second pass 0.000638 → 0.000568 (convergence), peak 0.0659 → 0.0553 → 0.0490 (never rises), mean 0.0024 at all three captures. Analytic: a linear ramp gives `avg == c` exactly ⇒ deadband `step()` = 0 ⇒ no write; `rate ≤ 0.3` with pair masks ≤ 1 bounds each written value to a convex mix of the centre and its 5-tap hull (weight ≤ 0.24) ⇒ the peak cannot rise. |
| 3 | Effect exists only where relief exists: bare paper stays exactly 0, a locally flat field writes nothing (deadband), the weight fades at the dab rim — no smooth band where the paint had no thickness | ✓ VERIFIED | Presence gate `float gate = (c > 0.0 ? 1.0 : 0.0) * step(uDeadband, abs(avg - c));` (shaders.ts:161): a bare-paper texel has c = 0 ⇒ gate = 0 ⇒ writes exactly 0; a locally flat texel has abs(avg − c) = 0 < deadband ⇒ no write. The write rect is the dab's own footprint `stampRect(x, y, r, this.dw, this.dh, 1.0)` (Engine.ts:3772), never a wider extent; the read rect grows only by `ceil(KERNEL) + 1` texels (3776-3780). Probe peak only falls (no new thickness appears); signed-emboss non-interference relation re-run PASS. Nuance (not a gap): the pair-mean weights give a one-tap symmetric shoulder inside the written dab rect (~3 document texels at ≤ half weight) where the centre mask has faded but the inner neighbour's mask has not — a softer rim over existing relief; it never writes bare paper and never widens the written rect. |
| 4 | Recorded as `smoothRelief: true` surviving record → AQTL save/load → reopen → duplicate → Roto copy → bake; a replay rebuilds the same thickness and deposits NO pigment | ✓ VERIFIED | Engine `onStrokeEnd(tool, smoothRelief)` callback (Engine.ts:3247) → recorded literal conditional spread (AquarelleCanvasLayer.tsx:785) → `toStudioStroke` conditional spread, last key (toStudioStroke.ts:290) → payload validation present-must-be-true (codec.ts:133-134) → AQTL vector-block bit 7, bit-only with no payload byte (scriptTimelineCodec.ts:235/664/1017; mask extended to 0x80, unknown flags above still fail closed at 969-970) → reopen carrier (aquarelleRecordState.ts:2470/2502) → Duplicate clone (aquarelleStrokeSelection.ts:1135) → Roto copy (physicsPaintRotoDuplicateScript.ts:216) + fail-closed schema guard (physicsPaintRotoScriptSchema.ts:627) → adapter passes it as `scriptBegin`'s 11th argument (engineAdapter.ts:512; Engine.ts:1938/1951). Tests: AQTL round-trip proves byte-length identity and a single differing byte (offset 73), absent stays absent, save-after-load byte-identical (scriptTimelineCodec.test.ts:1372-1420); determinism row "replays a relief-smoothing stroke identically and passes the flag to the engine" asserts `beginLog [true, true]` (determinismContract.test.ts:473-483); probe replays through `toStudioStroke` → `adapter.applyStroke` (probe.ts:243/285/847/920/8894) and measures the thickness change with EXACT pigment identity. Bake/replay paths replay through the same adapter seam (the only `scriptBegin` call site for recorded strokes; `StrokeWriter` only generates Roto AI strokes, never recorded payloads). |
| 5 | Undo restores the thickness byte-exactly for exactly the swept dab rects (footprint + kernel margin) and redo reapplies them; the sim stays asleep through both | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Routing present and pinned: `m = ceil(RELIEF_SMOOTH_KERNEL) + 1`; `grown` = write rect ± m clamped (Engine.ts:3776-3780); `this.touch(grown, false)` (3794) → `protectHistory(0, rect + PROTECT_MARGIN, snapshotLayers())` (4620-4632); `snapshotLayers()` lists `this.relief.views[0]` as the 4th entry (4639); pool-0 positional pairing pinned (relief.test.ts:175-231; 690-692). But no behavioral test exercises an undo→redo round-trip of a smoothing stroke (no `history.ts` test; vitest has no WebGL2; the only probe undo/redo row is the edge-layer scenario, probe.ts:6483-6510). See Human Verification item 1. |
| 6 | The scratch is never used after a document (re)creation: `createDocument()` and `Engine.restore()` null it beside `forgetLayer()` BEFORE `disposeTargets()`, so even a same-size restore re-allocates on the next dab | ✓ VERIFIED | `createDocument` (Engine.ts:1338-1340) and `restore` (1626-1628) both run the exact sequence `this.forgetLayer(); this.reliefScratch = null; this.g.disposeTargets();` — synchronous, unconditional, the null strictly before the free; `ensureReliefScratch()` (3749-3755) reuses only at identical dw/dh, disposes a stale target, allocates one lazy HALF_FLOAT_R/LINEAR document-sized target; `docTargets()` never contains the scratch (pinned relief.test.ts:631-648); the exact three-statement substring is pinned in BOTH bodies with an order assertion (relief.test.ts:651-671); `gl.ts target()` registers each deleter in `resources`, `disposeTargets()` runs and clears them all. The runtime consequence (next dab allocates instead of blitting into a deleted framebuffer) follows deterministically from the null check; the live surface stays in UAT row 6. |
| 7 | The probe relation measures a high-frequency roughness drop after one pass with the band mean preserved and the peak never rising, and pigment statistics IDENTICAL to the pre-smoothing capture | ✓ VERIFIED | Fresh capture from this tree (`261128-pfd-final`, renderer WebKit WebGL) + `compare.mjs 261128-pfd-final --relief-blur` → **RESULT: PASS**, exit 0. Readings: roughness 0.000806 → 0.000638 (≤ 0.8×) → 0.000568; mean 0.0024 = 0.0024 = 0.0024 (exact, ±5 % bar); peak 0.0659 → 0.0553 → 0.0490 (never rises); pigmentMean 0.064504 = 0.064504 = 0.064504 (exact identity). Bars in compare.mjs:1465-1528 unchanged (0.8× roughness, ±5 % mean, peak non-rising, pigment exact). |
| 8 | Discoverable in the Paint Tools shortcut list, and the live UAT rows name the exact surfaces and stay UNCLAIMED | ✓ VERIFIED | `{keys: '⌘ + drag', description: 'Smooth the emboss (no paint)'}` in the Paint Tools group (physicsPaintShortcutsHelp.ts:46-47; test file 11/11 green in the targeted run). SUMMARY section "Live UAT rows — ALL UNCLAIMED" (261128-pfd-SUMMARY.md:161-171) lists 7 rows naming live flatten, repeated passes, bare paper, undo/redo, settle/re-render, reopen, duplicate/Roto copy — none is claimed as passed. |

**Score:** 7/8 truths verified (1 present, behavior-unverified)

### Deviation Adjudication — pinned centre-mask mix vs shipped pair-symmetric flow (Rule 1)

**What the plan pinned.** Truth 2's task text pinned `mix(c, avg, uRate * mask * gate)` — the CENTRE texel's own mask weighting every neighbour's flow — with calibration bands kernel 1-4, rate 0.04-0.30, deadband 1e-4-2e-3, and the probe bars: roughness ≤ 0.8× after one pass, band mean within ±5 %, peak non-rising, pigment exact.

**What the executor shipped.** The same 5-tap cross diffusion, same soft mask, same gates, same rate/deadband bands, but each (centre, neighbour) pair carries the MEAN of the two dab masks in both directions. For interior pairs (both masks = 1) the two forms are algebraically identical; they differ only where the mask has a gradient (the dab rim).

**Why the shipped form is a property-preserving deviation, not a weakening:**

- **Truth 2's properties hold exactly.** Constant field: every `(v_i − c) = 0` ⇒ flow = 0 (fixed point). Linear ramp: the symmetric cross average equals the centre exactly ⇒ `avg − c = 0` ⇒ the deadband `step()` gate is 0 ⇒ nothing is written (fixed point). Convergence: the operator is a symmetric-conductance diffusion; the probe's second pass lowers roughness further (0.000638 → 0.000568). Peak never rises: `rate ≤ 0.3`, each pair weight `(m0 + m_i)/2 ≤ 1`, four pairs ⇒ the written value is a convex mix of the centre and its local hull with total weight ≤ 0.24.
- **Mass conservation is strengthened, not weakened.** For an undirected pair the pinned form's net flux is `(mask_c − mask_i)(v_i − v_c)/5` — nonzero and sign-indefinite, a net sink on a positive ridge under a mask gradient (measured: kernel 2 rate 0.3 eroded the band mean −8.3 % per pass, kernel 3 −16.7 %). The pair-symmetric form's net pair flux is exactly 0, leaving only the presence gate's bare-paper rim as non-conservation — measured mean EXACT (0.0024 at all three captures). The plan's own mean bar states this physics ("a blur redistributes, it never erodes").
- **The plan's own bars are jointly unsatisfiable with the pinned form in-band.** Both its roughness drop and its mean erosion scale with rate: kernel 2 measured −15.0 % vs −8.3 %, kernel 3 measured −24.0 % vs −16.7 %. Keeping the mean inside ±5 % caps the rate so that roughness reduction stays ≈ 7-9 %, below the required 20 %. No point inside the declared bands passes both bars. (The rejected form is not in the tree; its numbers are the executor's recorded measurements and cannot be re-measured without re-introducing rejected code — the verifier confirmed the shipped form passes every bar independently and the sink algebraically.)
- **Truth 3's properties hold.** Bare paper writes exactly 0 (`c > 0` gate); a locally flat field writes nothing (deadband); the write rect remains the dab footprint. The only behavioral difference at the rim is a softer, one-tap shoulder INSIDE the written rect over existing relief — the "no band edge at the dab rim" intent is preserved (arguably better), and no thickness ever appears where the paint had none.
- **Calibration stays inside the plan's declared retune space** (kernel 3 ∈ 1-4, rate 0.3 ∈ 0.04-0.30, deadband 1e-4 ∈ 1e-4-2e-3); the plan's Task 3 STEP 4 explicitly sanctioned retuning within those bands; no bar was widened, no bar skipped, no committed baseline edited (compare.mjs:1465-1528 verified unchanged), and the shader pins were updated to the shipped law with the measured reason recorded (relief.test.ts:559-604).

**Verdict: ACCEPTED.** The deviation preserves every property in truths 2 and 3, fixes a mass sink the plan's own mean bar forbids, and is the only in-band form that passes the plan's unchanged probe bars. It weakens no must-have.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/shaders.ts` | `reliefSmoothFS` law | ✓ VERIFIED | Defined at 144-169 with the law rationale; compiled as `programs.reliefSmooth` (Engine.ts:925, outside the pinned program literal). |
| `packages/efx-watercolor/src/playground/Engine.ts` | Constants, scratch, dab pass, branch, latch, scriptBegin 11th arg, onStrokeEnd arg, layer gate | ✓ VERIFIED | 355-374 constants w/ bands (359/368/374); 671 scratch field; 1102 layer gate excludes smoothing (`!s.smoothRelief`); 1338-1340 / 1626-1628 invalidation; 1938/1951 scriptBegin; 2901/2908 latch; 3247 callback; 3374-3381 branch; 3749-3795 scratch + dab pass. |
| `packages/efx-watercolor/src/playground/relief.test.ts` | Source-scan pins for the law | ✓ VERIFIED | New block 554-753: 10 pins (uniforms, cross taps, gates, pair-mask flow, output line, constants+bands, program registration, one scratch, exact null-before-dispose substring, pass shape + no-paint tokens, branch-first + routing, no rng, latch/scriptBegin/onStrokeEnd, layer gate). 33/33 green. |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | Payload types + conditional spread | ✓ VERIFIED | `smoothRelief?: true` at 133/210; conditional spread at 290, last key. |
| `packages/efx-watercolor/src/payload/codec.ts` | Present-must-be-true validation | ✓ VERIFIED | 133-134 (`undefined` or exactly `true`). |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | 11th scriptBegin arg | ✓ VERIFIED | 512: `active.stroke.engine.smoothRelief === true`. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | onStrokeEnd threading + recorded spread | ✓ VERIFIED | 731 signature; 785 conditional spread in the recorded literal. |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` | Duplicate clone carrier | ✓ VERIFIED | 1135 conditional spread; clone test 14/14. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | Reopen/restore carrier | ✓ VERIFIED | 2470/2502; restore test 22/22. |
| `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts` | Roto copy carrier | ✓ VERIFIED | 216 conditional spread. |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | Fail-closed guard | ✓ VERIFIED | 627 present-must-be-true. |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL bit 7 encode/decode | ✓ VERIFIED | 235 definition; 664 encode; 1017 decode; 1160 payload assembly; mask includes 0x80 while >0x80 still fails closed (969-970). |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | relief-blur scenario + readings | ✓ VERIFIED | 819-822 entry flag; 866-867 projection; 920-929 scenario (impasto + 15 with postFixSettle 90, two smoothing passes fixAfter:false); 8968-8994 capture; scenario list 9791. |
| `packages/efx-watercolor/probe/medium-engine/compare.mjs` | --relief-blur relation | ✓ VERIFIED | 1465-1528 bars; mode dispatch present; ran PASS. |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | Cmd + drag row | ✓ VERIFIED | 46-47 Paint Tools row; test 11/11. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| shaders.ts | Engine.ts | `reliefSmoothFS` compiled as `programs.reliefSmooth`, drawn over the scratch copy into `this.relief` | ✓ WIRED | Engine.ts:925 compile; 3782-3793 bind/draw; only write target is `this.relief`. |
| Engine.ts | Engine.ts | Brush case's FIRST statement routes `smoothRelief` into the diffusion; `touch(grown, false)` snapshots pool 0 with relief, sim asleep | ✓ WIRED | 3374-3381; 3769-3795; 4620-4639; pins relief.test.ts:673-725. |
| Engine.ts | gl.ts | `null` beside `forgetLayer()` BEFORE `disposeTargets()` frees every registered deleter; `ensureReliefScratch` re-allocates after a same-size restore | ✓ WIRED | 1338-1340, 1626-1628; gl.ts `target()` registers deleters, `disposeTargets()` runs all; pin on the exact substring in both bodies (relief.test.ts:651-671). |
| AquarelleCanvasLayer.tsx | toStudioStroke.ts | `onStrokeEnd(tool, smoothRelief)` → recorded conditional spread → payload conditional spread → engine slot | ✓ WIRED | 731/785; toStudioStroke.ts:290; bridge test green. |
| scriptTimelineCodec.ts | engineAdapter.ts | AQTL bit 7 decodes to `engine.smoothRelief === true`; adapter passes it as `scriptBegin`'s 11th arg | ✓ WIRED | 1017/664; engineAdapter.ts:512; Engine.ts:1938/1951; determinism row asserts `[true, true]`. |
| probe.ts | compare.mjs | relief-blur capture writes the 12 smoothing fields; `--relief-blur` reads them as its bars | ✓ WIRED | Fresh capture `261128-pfd-final` → PASS; readings match the SUMMARY to every digit. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `reliefSmoothDab` → `this.relief` | thickness `c`, cross taps `L/R/D/U` | The document's own R16F relief target, copied into the scratch and sampled back | Yes — probe roughness/mean/peak move on real paint thickness (0.000806 → 0.000638, peak 0.0659 → 0.0553) | ✓ FLOWING |
| Emboss display | relief field consumed by `displayFS` shade term | The same `this.relief` the pass writes | Yes — the emboss-smooth relation's exports move with the shade term; smoothing-only strokes move pigment not at all (0.064504 exact) | ✓ FLOWING |
| Recorded stroke → replay | `smoothRelief` flag | Pointer latch (`metaKey && brush`) → payload → AQTL bit → adapter → `scriptBegin` | Yes — determinism row logs the flag into the engine (`[true, true]`); probe replay drives the same projection and reproduces the smoothing | ✓ FLOWING (no hardcoded/static path found) |
| Probe readings | `reliefRoughness/Mean/Peak`, `pigmentMean` | `reliefBandStats` on the live relief field + `reliefBandAbsorbance` on ink+fixed | Yes — values computed from WebGL readbacks, re-run reproducible digit-for-digit | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Cmd-held smoothing relation (shipped projection, real WebGL2) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd-final --scenario relief-blur` then `compare.mjs 261128-pfd-final --relief-blur` | exit 0; RESULT: PASS; roughness 0.000806→0.000638→0.000568, mean 0.0024 exact ×3, peak 0.0659→0.0553→0.0490, pigment 0.064504 exact ×3 | ✓ PASS |
| Signed-emboss non-interference | `run.mjs --gate 261128-pfd-final-emboss --scenario emboss-smooth` + `compare.mjs --relief-smooth` | exit 0; RESULT: PASS; readings unchanged (mean 0.0024→0.001, peak 0.0659→0.0167, pigment 5.6404→9.5377) | ✓ PASS |
| Smoothing-law source pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts` | 33/33 passed | ✓ PASS |
| Probe contract + payload + determinism | `vitest run probe/medium-engine/harness.test.ts src/payload/toStudioStroke.test.ts src/payload/codec.test.ts src/determinismContract.test.ts` | 4 files, 302 passed | ✓ PASS |
| App flag carriers | `vitest run` on the 7 targeted app test files | 7 files, 207 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 44 files, 1193 passed, 8 skipped | ✓ PASS |
| Typechecks | `pnpm --dir packages/efx-watercolor run check`; `pnpm --dir app run typecheck` | both exit 0 | ✓ PASS |
| Cmd+drag reaches the canvas (no preemption) | Source inspection: canvas zoom viewport's capture handlers gate on middle-button / Shift+Space / Cmd+wheel only | Cmd + left-drag is not intercepted before the engine pointerdown | ✓ PASS (static) |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| relief-blur capture | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd-final --scenario relief-blur` | exit 0; `WebKit WebGL`; bake 46 ms; JSON at `/tmp/medium-engine/261128-pfd-final.json` | PASS |
| relief-blur relation | `node packages/efx-watercolor/probe/medium-engine/compare.mjs 261128-pfd-final --relief-blur` | exit 0; `RESULT: PASS — the Cmd-held smoothing relation holds` | PASS |
| emboss-smooth non-interference | `run.mjs --gate 261128-pfd-final-emboss --scenario emboss-smooth` + `compare.mjs --relief-smooth` | exit 0; `RESULT: PASS` | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| EMB-SM-01 … EMB-SM-08 | `261128-pfd-PLAN.md` frontmatter | The plan declares 8 requirement IDs and `requirements-completed: [EMB-SM-01..08]` in the SUMMARY; no central REQUIREMENTS.md/ROADMAP entry defines them (quick task, no roadmap phase) | ✓ SATISFIED (plan-declared) | The 8 must-have truths above are the plan's operative definition; 7/8 verified, 1 present-behavior-unverified (undo). No orphaned requirement found: the phase plan claims every ID it lists. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX, TODO/HACK/PLACEHOLDER, or placeholder/coming-soon markers in any of the 27 changed implementation files | — | None |
| — | — | No empty implementations, no hardcoded empty props, no console.log-only handlers on the smoothing path; the pass slice is pinned to touch only `this.relief` | — | None |

### Human Verification Required

1. **Undo / Redo after a Cmd-held smoothing pass** (SUMMARY UAT row 4; the behavior-unverified truth)
   - Test: paint and emboss a band, run a Cmd-held smoothing pass, let it settle, then Undo and Redo.
   - Expected: Undo restores the emboss exactly (no residual smoothing, no erased band) and Redo re-applies it; the fluid sim stays asleep through both.
   - Why human: no automated undo test exists for the relief channel (vitest has no WebGL2; no probe undo row for smoothing); only the source routing is pinned.

2. **Live flatten** (row 1)
   - Test: in the Studio canvas, hold Cmd and drag the brush across a painted, embossed band.
   - Expected: the emboss flattens gently where the brush passes, the paint and its colour do not move, and no band edge appears at the dab rim.
   - Why human: visual appearance and the artist's "tres doucement" judgment.

3. **Repeated passes** (row 2)
   - Test: drag again over the same band; also try a single quick swipe.
   - Expected: repeated passes flatten it further; a single quick swipe barely changes it.
   - Why human: interactive feel (the probe quantifies one pass at −20.8 % roughness).

4. **Bare paper** (row 3)
   - Test: a Cmd-held stroke over bare paper.
   - Expected: no relief, no pigment, and the cursor reads no paint.
   - Why human: live cursor readout / canvas state.

5. **Settle and re-render** (row 5)
   - Test: after the stroke settles, force one re-render (G).
   - Expected: the effect is unchanged.
   - Why human: live render loop.

6. **Reopen and reload** (row 6)
   - Test: leave the frame and reopen the key, then reload the project; then run a FRESH Cmd + drag.
   - Expected: the stroke still reads as smoothing with no pigment added; the fresh stroke still flattens the emboss instead of erasing it or silently doing nothing (same-size restore scratch re-allocation).
   - Why human: persistence + GPU-target runtime facts.

7. **Duplicate and Roto copy** (row 7)
   - Test: Duplicate the smoothing stroke and copy it through a Roto script; replay.
   - Expected: the copy is still a smoothing stroke when replayed.
   - Why human: end-to-end Studio/Roto interaction.

### Gaps Summary

None. All eight must-have truths are implemented, substantive, wired, and (for seven of them) behaviorally evidenced. The one non-verified truth — undo/redo byte-exactness with the sim asleep — is present and wired but has no automated behavioral test in this repo (no WebGL2 in vitest, no probe undo row for the smoothing path); it routes to the artist's live UAT (row 4). The Rule 1 deviation (pair-symmetric flow, kernel 3 / rate 0.3 / deadband 1e-4) is adjudicated ACCEPTED: it preserves every property in truths 2 and 3, adds exact band-mass conservation, and is the only in-band form that passes the plan's unchanged probe bars. The SUMMARY's seven live UAT rows remain UNCLAIMED — per project law this phase is automated-ready, not done, until the artist's eyes pass them.

---

_Verified: 2026-11-28T18:26:00Z_
_Verifier: Claude (gsd-verifier)_
