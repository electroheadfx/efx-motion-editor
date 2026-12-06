---
phase: 261206-gjh
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
  - packages/efx-watercolor/src/playground/liveSeed.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/lastTouch.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - scripts/gen-bristle-solid-mask.mjs
  - app/src/assets/brush-tips/bristle-solid.mask
  - app/src/assets/brush-tips/manifest.json
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/stores/builtinBrushTips.test.ts
  - app/src/stores/builtinBrushTips.ts
  - app/src/stores/aquarelleBrushCatalog.test.ts
  - app/src/lib/brushLibrary.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - .planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md
autonomous: true
requirements: [261206-gjh]
estimate:
  tokens: 78000
  raw_tokens: 96000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "Per-pixel isolation (D-1): on a mixed sheet the pre-existing Medium/Watercolor pixels are byte-identical in the same session before and after a Solid Bristle stroke lands (region digest equality), while the solid stroke's own texels alone gain the study surface; a texel whose marker weight is 0 renders the shipped neutral shade exactly."
    - "Emboss drives amplitude: row 0 = no surface response (the light-pair luma response is exactly 0 and marker texels render the neutral program's output), rows 1 → 2 → 5 are strictly monotone, row 2 (engine 0.02, gain 1) is the study reference look, and the widened study clamp removes the Q2 saturation that made Emboss inert above 0."
    - "The per-texel marker is written by BOTH deposit paths (direct bristleInk re-drawing the bristleCover gather with uCoverTarget 1, and a fourth mergeStrokeLayer pass with the edge-fade uniform forced to 0), is carried by captureWhole/uploadWhole and SheetSnapshot (markerContent), dropped by clear/resetSheet, copied by resize, and undone/redone through the three pool-0 lists grown together from six to seven entries."
    - "Live↔committed parity: committing an open Solid Bristle layer changes no on-screen pixel (live screen digest equals committed screen digest at the same view), and the direct-path marker equals the layer-path marker for the same dabs (the corrected G5 instrument — exports can never stand in for the live layer)."
    - "Default tip: Solid Bristle's defaults.textureId is the generated bundled wc/default-bristle-solid; with no user pick the deposit shows broken, dotted bristle lanes (tipLaw BAR-BEAD-GONE, BAR-CONTINUITY and BAR-ACROSS pass at the moved cell) through the FROZEN 261203-h8x anchored sampling, and the reference tip asset is never used."
    - "Existing brushes stay byte-identical: neutral-identity and watercolor-50 match their committed baselines, no committed baseline file is refreshed, and displayFS/displayLayerFS (the neutral permutations) declare none of the new uniforms."
    - "Evidence exists: the SUMMARY records the measured surface response at emboss 0/1/2/5, the isolation parity digests, the marker statistics, the display cost medians at 1080² and 2K against the 8.3 ms / 16.7 ms bar (or a recorded STOP + breakdown), and the four Studio UAT rows left pending."
  artifacts:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - scripts/gen-bristle-solid-mask.mjs
    - app/src/assets/brush-tips/bristle-solid.mask
    - app/src/assets/brush-tips/manifest.json
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - app/src/stores/builtinBrushTips.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - .planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "drawDisplay picks the surface permutation when markerContent || (layerLive && this.brush.id === 'bristle-solid'), binds uMarker at texture unit 14, uSolidGain (max(0, min(1, params.emboss)) / 0.02) and, on the layer arm, uSolidLive — every study-only term is marker-weighted and gain-scaled"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/history.ts
      via: "pool-0 formats gains a HALF_FLOAT_R marker entry positionally paired with the marker snapshotLayers() view (this.marker.read.views[0]) and the marker travel() pair — the marker enters all three lists SIXTH (last-touch stays FIFTH), making cover SEVENTH and last; the marker pair joins docTargets before the cover pair so coverage stays last"
    - from: app/src/assets/brush-tips/manifest.json
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "the generated bristle-solid.mask (262,144 bytes) registers as wc/default-bristle-solid at app boot; the preset's default textureId resolves through resolveStrokeBrush's mask registry and aquarelleRecordState records tipStrokeAnchored automatically"
    - from: scripts/gen-bristle-solid-mask.mjs
      to: app/src/assets/brush-tips/bristle-solid.mask
      via: "the committed deterministic Node generator (seeded PRNG, no reference asset) produces the exact committed 262,144-byte asset byte-for-byte on every run"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "digestMarker (readHalf over internals.marker), regionDigest, solidSurfaceReport (dual-light export delta) and costReport read the engine's marker target and display render"
---

<objective>
Ship Solid Bristle Q2b — the corrective for the UAT-rejected Q2 (261206-dui): the study surface law becomes PER-PIXEL (a marker layer written only by the bristle-solid deposit, D-1's whole-sheet re-light REJECTED), Emboss stops being inert and drives the surface amplitude at every row, and the response ships a NEW generated deterministic default tip whose mask carries the dotted lanes — all while every existing brush renders byte-identically and the frozen 261203-h8x tip sampling is never touched.

Purpose: the four rulings in 261206-gjh-CONTEXT.md are settled and non-negotiable: (1) Gating — per-pixel law marker, mixed sheets keep each stroke's law (D-1 rejected); (2) Amplitude — the Emboss row (0..5, engine /100) drives the study surface with 0 = no response and the study preset (engine 0.02) = the reference look, the paper term following the same gain; (3) Default tip — a generated 512x512 mask (study clump statistics only, never the reference asset) bundled as wc/default-bristle-solid and set as the row default textureId, frozen anchored sampling reused as-is; (4) Lane character — the mask's dot field supplies the dotted deposit, no procedural dot law.

Output: the marker sheet-state layer (allocation, history lists 6→7, capture/restore, both write paths), the blended display generator (neutral shade verbatim + gained study shade mixed per texel by the marker, hue/paper/glint marker- and gain-weighted, unit 14 + boot assert), the regenerated test pin set (solidMarker.test.ts replaces surfaceLaw.test.ts; every touched literal updated, none deleted silently), the committed mask generator + asset + manifest entry + preset default, the probe instruments and the full Q2b gate matrix, and 261206-gjh-SUMMARY.md with Studio UAT rows (a)-(d) left PENDING.

Source audit (all items COVERED):
- GOAL (261206-gjh-CONTEXT task boundary: execute the four corrective directions) — Task 1 (per-pixel marker + Emboss amplitude), Task 2 (generated default tip + dotted lanes), Task 3 (gates + evidence). COVERED.
- REQ (per-pixel isolation; Emboss-driven amplitude with 0 = none and monotone 0/1/2/5; generated mask default with frozen sampling; mask-carried dots; existing-brush byte identity; live↔committed parity; determinism; cost 8.3 ms @1080² / 16.7 ms @2K; UAT rows pending) — Tasks 1–3. COVERED.
- RESEARCH (F1 marker integration sites incl. both deposit paths; F2 display blend anatomy + neutral-generator preservation; F3 Emboss chain and the /100 → 0.02 gain mapping; F4 mask format/registry/frozen law; F5 probe gates; F6 pin blast radius; pitfalls 1–8; resolved defaults: HALF_FLOAT_R NEAREST marker, negative emboss → gain 0, unit 14 + MAX_TEXTURE_IMAGE_UNITS ≥ 16 boot assert, 262,144-byte asset, near-full dot alpha) — Tasks 1–3. COVERED.
- CONTEXT (D-1 rejection; Gating/Amplitude/Default tip/Lane character rulings; Claude's discretion constrained to existing-brush byte identity, live-committed parity and the cost bar) — Tasks 1–3. COVERED.
- Excluded (never planned): any change to the 261203-h8x tip sampling or tip-law code (frozen); any reuse or derivative of the reference tip asset; a procedural dot law on the deposit (the mask carries the dots); refreshing or deleting a committed probe baseline; DocumentSnapshot format work beyond the sheet capture it already carries.

Decision trace:
- D-1 (per-pixel law marker; whole-sheet sheet-sticky re-light REJECTED) — Task 1 storage/history/write/blend; Task 3 isolation gate.
- Gating ruling: the marker is written ONLY by the bristle-solid deposit path; every other brush never writes it and marker-empty sheets keep the shipped display program byte-identically — Task 1 (both paths, program pick), Task 3 (neutral-identity baseline).
- Amplitude ruling: the Emboss row drives study height (0 = none, 2 = reference, 5 = strong), baked study gains replaced by the row, shade clamp widened, negative emboss yields gain 0, the paper term follows the gain — Task 1 (uSolidGain + widened clamp), Task 3 (monotone sweep, emboss-0 exactness).
- Default tip ruling: NEW generated deterministic 512x512 mask from the measured clump statistics (~7 lanes across, dotted along, dot ~8 px, ~12% solid coverage), bundled as wc/default-bristle-solid, set as the Solid Bristle row default textureId; frozen anchored sampling; existing tips/manifests untouched — Task 2.
- Lane character ruling: the mask's dot field supplies the dotted deposit; the gather's tooth/relief path and the frozen tip sampling stay the only consumers — Task 2 (generator), Task 3 (tipLaw bars).
- Discretion (marker format HALF_FLOAT_R NEAREST via the relief/lastTouch pattern; markerContent lifecycle; display blend structure; generator recipe/encoding; probe report names additive): resolved per RESEARCH F1–F5 and implemented in Tasks 1–3.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-CONTEXT.md
@.planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-RESEARCH.md
@.planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md
@SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md
@.planning/spikes/012-dry-bristle-hybrid/study-src/renderer.js
@.planning/spikes/012-dry-bristle-hybrid/study-src/engine.js
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/brushes.ts
@packages/efx-watercolor/src/playground/surfaceLaw.test.ts
@packages/efx-watercolor/src/playground/lastTouch.test.ts
@packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
@app/src/stores/builtinBrushTips.ts
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs
@packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
</context>

<tasks>

<task type="tracer">
  <name>Task 1: Per-pixel solid-surface marker end-to-end — storage, history, both write paths, capture/restore, blended display, Emboss gain</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/surfaceLaw.test.ts, packages/efx-watercolor/src/playground/liveSeed.test.ts, packages/efx-watercolor/src/playground/coverageLifecycle.test.ts, packages/efx-watercolor/src/playground/lastTouch.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/scattering.test.ts</files>
  <action>
Wire ONE solid-stroke path end-to-end through every layer the phase touches: a marker layer target that records which texels the Solid Bristle response painted, carried by the sheet-state machinery, and a display blend that mixes the shipped neutral shade with the gained study shade per texel (D-1: per-pixel law marker; the whole-sheet sheet-sticky re-light of 261206-dui is REJECTED and its boolean is retired everywhere — the SheetSnapshot slot, capture/restore, the two clear/reset sites, the beginBristles assignment and the drawDisplay pick).

Storage (Engine.ts). The LayerId union has EIGHT members today ('lastTouch' is the eighth); append a NINTH 'marker' AFTER 'lastTouch'. Allocate it in allocateTargets following the relief/lastTouch sheet-state pattern: a NEAREST half-float single-channel pair (g.double with [HALF_FLOAT_R], gl.NEAREST) — NEAREST because the display reads one texel per texel and the law never interpolates. The pair exists on every sheet as engine state (like relief/lastTouch); the CONTEXT guarantee that other brushes never touch it means no other code path writes its bytes.

History — grow all three positionally-paired pool-0 lists AND the arithmetic pin together from six to seven (getting this wrong copies the wrong layer into an atlas). allocateHistory pool-0 formats becomes [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_R, HALF_FLOAT_R]: the marker's HALF_FLOAT_R is the SIXTH entry, sitting between lastTouch's FLOAT_R (FIFTH) and cover's closing HALF_FLOAT_R (SEVENTH and last); documents stays 2; update the grow-together comment. snapshotLayers INSERTS this.marker.read.views[0] as the SIXTH entry — after lastTouch (which stays FIFTH) and BEFORE cover.read (which becomes SEVENTH and last). travel's pool-0 map inserts [this.marker.read.views[0], this.marker.write.views[0]] between the lastTouch pair and the cover pair (the marker pair is the SIXTH pool-0 entry; cover stays SEVENTH and last). docTargets inserts this.marker.read, this.marker.write between the lastTouch pair and the cover pair (cover stays last — its committed pins depend on it). resize's copy list copies the marker read half alongside relief/lastTouch.

Capture/restore. captureWhole's layers record gains marker: read(this.marker.read.views[0], 1). uploadWhole uploads both halves (for (const t of [this.marker.read, this.marker.write]) up(t.tex[0], gl.RED, whole.layers.marker);) and then RE-DERIVES the marker-content flag from the uploaded bytes (any nonzero half => this.markerContent = true, else false) so undo, resize, DocumentSnapshot restore and applyWhole all share one truth. SheetSnapshot replaces the retired boolean slot with markerContent: boolean; captureSheet returns it, restoreSheet restores it, clear() and resetSheet() set this.markerContent = false (the marker bytes are wiped by docTargets membership); remove the beginBristles assignment entirely (content, not the brush id, picks the program).

Write paths (both, gated to 'bristle-solid'). Direct path: in bristleInk, after the existing cover draw into cover.read, re-bind the bristleCover gather with uCoverTarget = 1.0 and the SAME blend (gl.ONE, gl.ONE_MINUS_SRC_ALPHA) and the same rect, drawing into this.marker.read — the marker accumulates the gather alpha exactly like the cover channel but weighted by 1, not bodyAlpha, so the LAW is independent of global opacity; set this.markerContent = true on the first write. Layer path: mergeStrokeLayer gains a FOURTH pass after the three existing passes and before the copy-backs: bind strokeLayerCover with uCoverS = this.marker.read.tex[0] (unit 0) and uCoverL = this.layerFilm.tex[0] (unit 1), uOutSize, then upload uEdgeFade = 0 EXPLICITLY (never bindLayerAlpha — the law marker must not be weighted by the global transparency; the live display weights by the raw layer cover, which is what makes commit a no-op), bind edgeBlurUniforms so the same slbCover blur the display reads applies, draw into this.marker.write over the merged rect, and blit this.marker.write.views[0] back to this.marker.read.views[0] with the other three copy-backs; gate on the open stroke's brush being 'bristle-solid' and set markerContent = true. No other path writes or clears it except the sheet lifecycle above.

Display blend (shaders.ts). Keep displaySource(false) and displaySource(true) byte-identical — the neutral permutations must not even DECLARE the new uniforms/samplers; the surface permutation (the displaySurfaceFS / displaySurfaceLayerFS exports, keep their names) becomes the blended program:
- Declare, in the surface permutation only, uniform sampler2D uMarker and uniform float uSolidGain; in the layer surface permutation additionally uniform float uSolidLive. uMarker binds at texture unit 14.
- Hoist the layer weight input: beside float layerAeff = 0.0; declare float layerCoverVis = 0.0; and assign it the block's own clamped clamped slbCover(uLayerCover, uv) value inside the layerMix block, so the blend reads the exact per-texel layer cover the merge will commit.
- Compute the marker weight: non-layer arm m = texture(uMarker, uv).x; layer arm m = 1.0 − (1.0 − texture(uMarker, uv).x) * (1.0 − uSolidLive * layerCoverVis) — equal to the merge's 1 − (1 − marker)·(1 − layerCover) when uSolidLive is 1, so committing changes no pixel. Then solidW = (uSolidGain > 0.0) ? m : 0.0 (negative/signed erase-emboss yields gain 0 and paints no inverted surface).
- Compute the shipped neutral shade FIRST, with the neutral block's exact math verbatim (the central-difference emboss with EMBOSS_GAIN, the Blinn spec sheen, clamp [0.0, EMBOSS_SHADE_MAX]) into neutralShade. Then, guarded by if (uFlat < 0.5 && solidW > 0.0 && uSolidGain > 0.0), compute the study shade exactly as the Q2 arm does BUT with solidPaint/solidSurf multiplied by uSolidGain (return uSolidGain * (...) from both helpers so normals, 8-direction groove occlusion AND the burial paper term all follow the gain), and with the study clamp WIDENED from [0.55, 1.45] to [0.0, 2.0] (the Q2 clamp saturated at every Emboss >= 1 because the baked gains already exceeded it — the widened band is what makes the row monotone). Combine shade = neutralShade + solidW * (studyShadeC − neutralShade) (exact neutral at solidW 0). At uSolidGain 0 the guard skips the study block so shade is neutralShade exactly — a marker texel on an emboss-0 sheet renders the shipped neutral output.
- hueTint: inside the same guard, compute the study hue-lit and lit = mix(lit, hueLit, solidW); never apply it when the guard is skipped. paperTint: paperCol *= 1.0 + solidW * uSolidGain * (studyPaper − 1.0) with studyPaper = (0.976 + 0.035 * paper.g) * (1.0 + 0.10 * (shade − 1.0) − 0.25 * occ * uLightIntensity) — the paper/occlusion lift follows the marker AND the gain and is exactly 1 at gain 0. glint: col += solidW * uSolidGain * uLightIntensity * specT * 0.06 * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 − uFlat); — additive zero at solidW 0 or gain 0.

Engine display. Replace the retired program-pick block with: solidPick = this.markerContent || (layerLive && this.brush.id === 'bristle-solid'); when solidPick, lazily build the two surface programs (keep the existing lazy field pattern) and pick the layer or non-layer one. For blended programs only, bind uMarker at unit 14 (g.bindTex(14, this.marker.read.tex[0])), upload uSolidGain = Math.max(0, Math.min(1, this.params.emboss)) / 0.02, and on the layer arm uSolidLive = this.brush.id === 'bristle-solid' ? 1 : 0. Document beside the upload that display amplitude follows the CURRENT /100 Emboss of the active selection (applyLiveConfig pushes aquarelleParams, so the sheet-level Emboss row drives the look) and that the same row scaled the deposit. Add a boot assert in the Engine constructor after the GL context exists: getParameter(MAX_TEXTURE_IMAGE_UNITS) >= 16, else throw a clear error (unit 14 plus headroom).

Tests — retirement without loss. Delete surfaceLaw.test.ts and create solidMarker.test.ts that (a) CARRIES FORWARD the still-valid describes from the old file — section 1's neutral byte-identical pins ('keeps the shipped emboss block in displayFS and displayLayerFS' and 'carries none of the study surface tokens', whose token list gains 'uMarker', 'uSolidGain' and 'uSolidLive'), the generator's surface-gated-empty-fallback pin, the gather tooth-gate permutation pins, the gather's brush-strict surface-consumer binding pins, and the Solid Bristle calibration-constant pins; retarget the header — and (b) pins the new law: the NINE-member LayerId union with 'marker' appended after 'lastTouch', the seven formats with the marker SIXTH, the SIXTH-entry snapshotLayers view (last-touch FIFTH, marker SIXTH, cover SEVENTH and last), the travel pair before cover, the marker pair before cover in docTargets, captureWhole/uploadWhole marker carry + re-derived markerContent, clear/reset drop, the two write-path gates (uCoverTarget 1 in the direct path; uEdgeFade 0 in the merge pass), the display picks, unit 14, the boot assert, the surface variants' new declarations (uMarker in the sampler lists, uSolidGain and uSolidLive in the uniforms), a neutral no-new-declarations pin (displayFS and displayLayerFS declare none of uMarker/uSolidGain/uSolidLive — the replacement for the retired 'no calibration uniform' pin), and a structural negative pin that the retired boolean no longer appears in Engine.ts (see verify). The Q2-only pins retire deliberately, not silently: the four-way sticky pick, the sticky-flag lifecycle and the 'declares the same uniforms as the neutral variants' calibration ban are replaced by the blended-program pins above. Update the exact literals everywhere they are pinned: liveSeed.test.ts (both captureSheet return pins now carry markerContent: this.markerContent), coverageLifecycle.test.ts (the LayerId literal, the formats literal, the snapshotLayers literal, the travel literal, and the arithmetic gate — three toBe(6) become toBe(7) with the equality chain intact — plus the 'six formats'/'six entries' titles becoming seven with last-touch FIFTH, marker SIXTH, cover SEVENTH and last), lastTouch.test.ts (the LayerId union literal in 1/8, the formats literal in 2/8 and the snapshotLayers literal in 3/8; its fourth/fifth-entry pins pass unchanged — last-touch stays FIFTH), relief.test.ts (the LayerId union literal), scattering.test.ts (the exact allocateHistory formats literal and the exact snapshotLayers return literal around its 471-481 lifecycle pins, plus the comment that names surfaceLaw.test.ts now names solidMarker.test.ts; its cover-last endsWith pin around 528 must still pass unchanged). No pin is deleted: every touched test asserts the new law, never a weakened one.
  </action>
  <precondition>The existing committed probe baselines under packages/efx-watercolor/probe/medium-engine/baselines are the identity oracle for this task; they are read-only inputs and must not be refreshed.</precondition>
  <reversibility rating="costly">The WholeDoc layer record and SheetSnapshot shape change (seventh channel + markerContent) is a saved-format break under the repo's clean-break law; the engineering default is already settled in CONTEXT's resolved defaults, so no checkpoint is inserted.</reversibility>
  <verify>
    <automated>pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/liveSeed.test.ts src/playground/coverageLifecycle.test.ts src/playground/lastTouch.test.ts src/playground/relief.test.ts src/playground/scattering.test.ts && pnpm --filter @efxlab/efx-watercolor exec vitest run && pnpm --filter @efxlab/efx-watercolor build && test "$(grep -v '^[[:space:]]*//' packages/efx-watercolor/src/playground/Engine.ts | grep -c 'surfaceLaw')" = "0"</automated>
    [HEAD=8 EXPECT==0] the final test clause above is the retired-boolean count gate: the Q2 sheet-sticky boolean must be gone from Engine.ts code (comment-only mentions are stripped by the grep -v filter).
  </verify>
  <done>Package suite and build exit 0; the retired sticky boolean count in Engine.ts is 0; the LayerId union has NINE members ('marker' after 'lastTouch') and the marker pair is the SIXTH entry of all three seven-entry pool-0 lists (last-touch FIFTH, marker SIXTH, cover SEVENTH and last) with the arithmetic gate at 7; both deposit paths set markerContent and write marker bytes (direct: uCoverTarget 1; merge: uEdgeFade 0, fourth pass + blit); capture/restore/clear/reset/resize carry or drop the marker and the flag; the blended surface programs declare uMarker/uSolidGain (and uSolidLive on the layer arm) while displayFS/displayLayerFS declare none of them; the display uses neutralShade + solidW*(study − neutral) with gain-scaled study heights and the widened clamp.</done>
</task>

<task type="auto">
  <name>Task 2: Generated default tip — deterministic mask generator, bundled asset, manifest entry, row default textureId</name>
  <files>scripts/gen-bristle-solid-mask.mjs, app/src/assets/brush-tips/bristle-solid.mask, app/src/assets/brush-tips/manifest.json, packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/brushes.test.ts, app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts, app/src/stores/builtinBrushTips.test.ts, app/src/stores/builtinBrushTips.ts, app/src/stores/aquarelleBrushCatalog.test.ts, app/src/lib/brushLibrary.test.ts</files>
  <action>
Build the reference-look default tip from the STUDY STATISTICS ONLY (never the reference asset): a committed deterministic Node generator, the 512x512 R8 mask it writes, the manifest entry, the preset default, and the updated pins.

Generator (scripts/gen-bristle-solid-mask.mjs, NEW). Plain Node ESM, zero dependencies, no network, no reference asset — a fixed named seed drives one PRNG (e.g. mulberry32) so every run is byte-identical. Write exactly TIP_MASK_BYTES (262,144 = 512 x 512 x 1). Respect the frozen sampling's orientation: the mask's X axis maps ACROSS the stroke and its Y axis maps ALONG it (tipMaskFS samples suv = vec2(acrossX * 0.5 + 0.5 + jitter, along * 0.5 + 0.5 + phase)), so lanes are vertical bands along X and the dots march along Y. Recipe from the measured clump statistics (474x910 reference: ~7 lanes across, ~16 dots per column, dot length ~8 px, 12.4 % solid coverage): seven lanes sharing ~70 % of the across width with a small deterministic per-lane jitter; dots with length ~8 texels and period ~32-40 texels along Y with the measured duty/pitch/jitter; interior alpha NEAR-FULL (255) so the frozen roughness carve (th = uRough * 0.45; at roughness 0.4 that is 0.18 and the smoothstep full-open at 0.68) does not erase them; integer lane widths and integer periods so fract(suv) wraps seamlessly with no seam. Target ~12 % solid coverage overall (accept 10-15 % measured). The script accepts --out <path> (tests write elsewhere), defaults to app/src/assets/brush-tips/bristle-solid.mask, and prints the measured solid-coverage fraction, lane count and a digest to stdout for the gate to read.

Asset + manifest. Generate and commit app/src/assets/brush-tips/bristle-solid.mask (exact 262,144 bytes). Insert { "id": "wc/default-bristle-solid", "name": "Solid Bristle", "file": "bristle-solid.mask" } as the FIRST manifest entry: slug-lexicographic order is the manifest law (scripts/build-brush-tips.ts header) and 'default-bristle-solid' sorts before the current first 'default-wootha-002'. Touching nothing else: existing entries, existing masks and every other brush's default texture stay byte-identical.

Preset default. In packages/efx-watercolor/src/playground/brushes.ts set the bristle-solid bag's textureId to 'wc/default-bristle-solid' (precedent: bristle-fiber-soft already carries 'wc/default-wootha-050'). Do NOT touch the tip-law code: tipMaskFS, tipStrokeAnchored, uTipAlongStretch and every sampling constant stay exactly as shipped by 261203-h8x. The app already records tipStrokeAnchored automatically whenever a non-null textureId resolves (aquarelleRecordState), so the frozen anchored law rides the default with no new code.

Pins (update, never weaken). brushes.test.ts: the bristle-solid bag literal's textureId becomes the bundled id; rewrite the bundled-tips pin to assert FIVE bundled tips (the four Wootha ids + wc/default-bristle-solid) and TWO procedural ones (bristle-round, bristle-acrylic — Solid Bristle is no longer procedural), keeping the pen no-key pin and the 16-key bag shape. app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts: the static 'bristle-solid' bag table's textureId becomes the bundled id and the two header law lines that call Solid Bristle procedural are corrected (the dynamic expectations flow from the table). app/src/stores/builtinBrushTips.test.ts: every 22-tip count pin becomes 23 (manifest length and the unique-id/unique-name set sizes at 98-100, the loaded count at 122, the maskEntries length at 142, the skipped list at 187, the port-call counts at 203 and 215), the DERIVED 21-count pins (the wrong-length-asset skips at 152/155/157 and the null-answer skip at 169) become 22, the first-entry pin at 106 becomes { id: 'wc/default-bristle-solid', name: 'Solid Bristle' }, and the Wootha name pattern at 104 applies to the Wootha entries only (pin the new first entry's name 'Solid Bristle' explicitly) — every Wootha pin stays as strict as today; if the run surfaces any further count or first-entry pin, update it — never relax it. app/src/stores/aquarelleBrushCatalog.test.ts (expect(loaded.loaded).toBe(22) at 266) and app/src/lib/brushLibrary.test.ts (expect(loaded.loaded).toBe(22) at 285): both load the REAL manifest through a fake port, so both counts become toBe(23). app/src/stores/builtinBrushTips.ts: the header/docstring wording "the 22 Wootha tips" becomes the 23 bundled tips (22 Wootha + the generated Solid Bristle). No other bundled tip, mask or manifest entry changes.
  </action>
  <verify>
    <automated>node scripts/gen-bristle-solid-mask.mjs --out /tmp/gjh-a.mask && node scripts/gen-bristle-solid-mask.mjs --out /tmp/gjh-b.mask && cmp /tmp/gjh-a.mask /tmp/gjh-b.mask && cmp /tmp/gjh-a.mask app/src/assets/brush-tips/bristle-solid.mask && test "$(wc -c < app/src/assets/brush-tips/bristle-solid.mask | tr -d ' ')" = "262144" && node -e "const m=require('./app/src/assets/brush-tips/manifest.json');if(m.tips.length!==23)throw new Error('manifest length '+m.tips.length);if(m.tips[0].id!=='wc/default-bristle-solid')throw new Error('first entry '+m.tips[0].id);const ids=m.tips.map(t=>t.id);const sorted=[...ids].sort();if(ids.some((v,i)=>v!==sorted[i]))throw new Error('manifest not slug-lexicographic');console.log('manifest: 23 tips, first wc/default-bristle-solid, slug sorted');" && pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/brushes.test.ts && pnpm --filter @efxlab/efx-watercolor exec vitest run && pnpm --filter @efxlab/efx-watercolor build && pnpm --filter efx-motion-editor exec vitest run src/stores/builtinBrushTips.test.ts src/stores/aquarelleBrushCatalog.test.ts src/lib/brushLibrary.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts</automated>
  </verify>
  <done>The generator reproduces the committed asset byte-for-byte on two runs and the committed asset is exactly 262,144 bytes; the generator's printed solid coverage is 10-15 % and the lane/dot structure follows the measured statistics; the manifest has 23 entries, slug-lexicographically sorted, with wc/default-bristle-solid first; the bristle-solid preset's default textureId is wc/default-bristle-solid; the frozen tip-law code is untouched; the package and app suites are green with every pin updated to the new law.</done>
</task>

<task type="auto">
  <name>Task 3: Gates and evidence — isolation, Emboss monotonicity, parity, tip law, identity, determinism, cost; SUMMARY with pending UAT rows</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts, .planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md</files>
  <action>
Add the Q2b instruments (all report fields ADDITIVE and OUTSIDE compare.mjs's FIELDS so committed baselines keep comparing clean; durations are printed, never compared) and run the gate matrix. Declare `solid-mixed`, `solid-twin` and `solid-parity` in BOTH closed scenario lists (run.mjs's `--scenario` chain and probe.ts's readScenario) appended after the current tail (`edge-blur`), with the three names inserted in the two error MESSAGES before the pinned `"edge-rim", "pickup-under" or "bristle-tip"` tail clause so the existing message pins stay verbatim (the r9p placement rule). Update harness.test.ts's now-stale tail pin (`"raw !== 'relief-blur' && raw !== 'edge-blur')"` in both files) to the new chain tail (solid-parity) — deliberate, never relaxed.

Operand gate — this is what lets the new scenarios carry the default tip. run.mjs's `--texture` gate (706-708) exits 1 unless `--scenario bristle-tip`, yet the verify below passes `--texture wc/default-bristle-solid` to solid-mixed and solid-parity. WIDEN the gate to accept `bristle-tip`, `solid-mixed` and `solid-parity`, update the usage text at line 188 ("bristle-tip only" becomes those three scenarios) and the operand comment above the gate, and keep the same non-empty-id and unknown-mask refusals; update harness.test.ts's matching pin and the '32.' law comment/title (the `--texture is only valid with --scenario bristle-tip` expectContains at ~1817). The flag is the ONLY path that carries the bundled mask bytes to the page: readBundledTipMask resolves the id through app/src/assets/brush-tips/manifest.json and the query ships tipMaskId/tipMaskB64; probe.ts's registerBundledProbeTip is a no-op without them, so a stroke would otherwise carry an unregistered texture id and photograph the fallback. solid-twin paints no solid stroke and takes no --texture.

Instruments in probe.ts:
- digestMarker(): FNV-1a over readHalf of internals.marker.read (the digestReliefTarget pattern) — the committed-law weight per texel.
- regionDigest(box): FNV over a box of an exported canvas; the isolation twin uses it.
- solidSurfaceReport() — emitted on `--scenario bristle-tip` with the resolved brush bristle-solid (the surfacePrecisionReport emission condition; the emboss sweep reads it from there) and additively on solid-mixed: after painting the solid stroke, export the canvas twice within the SAME session with the engine light intensity set to 1 and to 0 (the deposit is light-independent and the harness deterministic), compute mean/max/p95 |Δluma| over texels where the export carries paint (meanAbsDelta is the sweep reading), and emit flat numbers. At the sheet's Emboss row this is the surface amplitude reading.
- digestScreen(): the corrected G5 instrument — render the on-screen display (target null) and gl.readPixels the default framebuffer in the same task, FNV-1a. Exports structurally bind the shipped program and can never show the live layer, so screen pixels are the only honest live state.
- costReport(): median of >= 3 full display renders on the scenario's own sheet at the run size — solid-mixed emits mixedMedianMs on the mixed sheet, solid-twin emits pairOnlyMedianMs on the pair-only twin; durations are printed evidence only (never compare.mjs fields); the SUMMARY records the delta.
- scenario 'solid-mixed': paint the shipped round/watercolor pair, capture regionDigest over the pair's box (isolationBoxBefore) and the full digest (digestFullBefore), then paint the solid stroke with the bundled default tip in a DISJOINT region, capture the same box digest again (isolationBoxAfter) and the full digest (digestFullAfter) plus digestMarker/solidMarkerReport.
- scenario 'solid-twin' (the round-only twin — a STANDALONE scenario so its sheet runs the shipped neutral program for its whole life): paint only the shipped round/watercolor pair with the same geometry, seed and size as solid-mixed's first phase, capture the SAME pair box digest as twinBoxDigest, and the costReport pairOnlyMedianMs. The verify compares twinBoxDigest to solid-mixed's box digest — equal.
- scenario 'solid-parity': paint a solid stroke through an OPEN layer, digestScreen() the live frame, close the stroke (commit), digestScreen() again (liveScreenDigest / committedScreenDigest must be equal); run the direct-path twin at Opacity 100 (stored edgeFade 0, Edge blur 0 → direct path) and the layer twin at Opacity 55 (stored edgeFade > 0 opens the layer through layerStrokeActive's edgeFade arm; Edge blur 0 → blur off) for the SAME dabs, and emit directMarkerDigest / layerMarkerDigest — equal, because the merge's marker pass weights by the raw cover with uEdgeFade 0 and the direct path weights by 1. One parameterization per twin: the direct twin is opened by nothing (edgeFade 0, edgeBlur 0), the layer twin by edgeFade only (edgeBlur stays 0).

Gates (cwd at checkout root; every command exits nonzero on any bar failure):
- Isolation (D-1): run solid-mixed AND solid-twin at 1080, then a node assertion: isolationBoxBefore === isolationBoxAfter (pre-existing strokes byte-identical after the solid stroke lands) AND digestFullBefore !== digestFullAfter (the solid stroke did paint) AND gjh-twin.twinBoxDigest === gjh-mixed.isolationBoxBefore (the mixed sheet's pair region is byte-identical to the fresh neutral-program twin's box).
- Mixed display parity at marker 0: the same isolation assertion doubles as the m=0 proof — on the mixed sheet the blended program runs everywhere, yet the non-marker region is byte-identical to its pre-stroke capture and to the neutral-program twin.
- Emboss monotonicity: four runs of --scenario bristle-tip --brush bristle-solid --texture wc/default-bristle-solid --size 1080 with --emboss 0, 1, 2, 5 (labels gjh-emboss-0/1/2/5); assert via node: solidSurfaceReport present on each; mean response at 0 is EXACTLY 0 (max too); response(1) > response(0), response(2) > response(1), response(5) > response(2), each step with a visible margin; the emitted surfacePrecision block is recorded (reliefMean/d1/d2) as the swept deposit diagnostic; pairwise digestPigment distinct across the four captures.
- Live↔committed parity: run solid-parity at 1080; assert liveScreenDigest === committedScreenDigest and directMarkerDigest === layerMarkerDigest (record both pairs).
- Tip law (frozen sampling, mask-carried dots): node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep gjh-solid-q2b --brush bristle-solid --texture wc/default-bristle-solid (the label must not start with 'tip-law'); the sweep must exit 0 with BAR-BEAD-GONE, BAR-CONTINUITY and BAR-ACROSS passing, and the printed ratios recorded. No tip-law file is edited.
- Existing-brush identity (no refresh): node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity then node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity; node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 then node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50; and `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` empty (no committed baseline refreshed).
- Determinism: repeat the mixed capture as gjh-mixed-det and compare.mjs gjh-mixed --other gjh-mixed-det — digest-identical.
- Cost: run solid-mixed at --size 1080 and --size 2048; from costReport assert mixedMedianMs <= 8.3 ms at 1080 and <= 16.7 ms at 2K; record both mixed medians and the twin's pairOnlyMedianMs (the delta is evidence, never a bar). If a bar is exceeded, STOP: write the measured numbers and the breakdown into the SUMMARY and report it — never tune the bar and never silently optimise.
- Suites: pnpm --filter @efxlab/efx-watercolor exec vitest run (green; harness.test.ts is included — its widened-`--texture` operation pin and the two closed-list tail pins are updated deliberately with the scenario additions, never relaxed).

SUMMARY (.planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md): status complete with the measured numbers (isolation digests including the twin box, response per emboss row, parity digests, tipLaw ratios, identity results, determinism digests, cost medians against the bar plus the pairOnlyMedianMs evidence), the pin blast radius actually applied (surfaceLaw.test.ts retired into solidMarker.test.ts; liveSeed/coverageLifecycle/lastTouch/relief/scattering literals; brushes/aquarelleBrushDefaults textureId; builtinBrushTips + aquarelleBrushCatalog + brushLibrary 22→23 with the derived 21→22 counts; harness.test.ts operand/tail pins), and the Studio UAT rows (a)-(d) recorded as PENDING (human_needed, never done):
(a) Mixed sheet — existing Medium/Watercolor strokes plus a Solid Bristle stroke: the solid stroke shows broken, dotted bristle lanes with granular deposits; the existing strokes keep their exact prior look (no whole-sheet re-light).
(b) Emboss 0/1/2/5 on a solid stroke: 0 = flat, no surface response; 1 visibly different from 0; 2 = the study reference look; 5 = strongest; monotone, with the paper lift responding too.
(c) Default tip: with no user texture pick the brush paints reference-style dotted lanes (not straight continuous stripes); a picked user texture still honors the frozen anchored sampling.
(d) Undo/redo on the mixed sheet: undo of a solid stroke restores the pre-stroke look exactly; redo restores it; resize and clear stay sane.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-mixed --scenario solid-mixed --brush bristle-solid --texture wc/default-bristle-solid --size 1080 && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-twin --scenario solid-twin --size 1080 && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-mixed-det --scenario solid-mixed --brush bristle-solid --texture wc/default-bristle-solid --size 1080 && node -e "const fs=require('node:fs');const rd=g=>JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8'));const a=rd('gjh-mixed');const t=rd('gjh-twin');if(a.isolationBoxBefore!==a.isolationBoxAfter)throw new Error('isolation: pre-existing strokes changed');if(a.digestFullBefore===a.digestFullAfter)throw new Error('mixed: the solid stroke painted nothing');if(t.twinBoxDigest!==a.isolationBoxBefore)throw new Error('twin: pair box differs from the mixed pair box');if(typeof a.costReport!=='object')throw new Error('costReport missing');if(a.costReport.mixedMedianMs>8.3)throw new Error('COST STOP: 1080 median '+a.costReport.mixedMedianMs+' > 8.3 ms');console.log('isolation + twin + mixed paint + cost@1080 within bar');" && node packages/efx-watercolor/probe/medium-engine/compare.mjs gjh-mixed --other gjh-mixed-det && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-cost-2k --scenario solid-mixed --brush bristle-solid --texture wc/default-bristle-solid --size 2048 && node -e "const fs=require('node:fs');const r=JSON.parse(fs.readFileSync('/tmp/medium-engine/gjh-cost-2k.json','utf8')).costReport;if(r.mixedMedianMs>16.7)throw new Error('COST STOP: 2K median '+r.mixedMedianMs+' > 16.7 ms');console.log('cost@2K within bar');" && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-parity --scenario solid-parity --brush bristle-solid --texture wc/default-bristle-solid --size 1080 && node -e "const fs=require('node:fs');const p=JSON.parse(fs.readFileSync('/tmp/medium-engine/gjh-parity.json','utf8'));if(p.liveScreenDigest!==p.committedScreenDigest)throw new Error('parity: commit changed the screen');if(p.directMarkerDigest!==p.layerMarkerDigest)throw new Error('parity: direct vs layer marker differs');console.log('live-committed + marker parity hold');" && for e in 0 1 2 5; do node packages/efx-watercolor/probe/medium-engine/run.mjs --gate gjh-emboss-$e --scenario bristle-tip --brush bristle-solid --texture wc/default-bristle-solid --size 1080 --emboss $e || exit 1; done && node -e "const fs=require('node:fs');const rd=e=>JSON.parse(fs.readFileSync('/tmp/medium-engine/gjh-emboss-'+e+'.json','utf8'));const [r0,r1,r2,r5]=[0,1,2,5].map(e=>rd(e).solidSurfaceReport.meanAbsDelta);if(!(r0===0))throw new Error('emboss 0 response not exactly 0: '+r0);if(!(r1>r0&&r2>r1&&r5>r2))throw new Error('emboss response not strictly monotone: '+[r0,r1,r2,r5]);const d=[0,1,2,5].map(e=>rd(e).digestPigment);if(new Set(d).size!==4)throw new Error('emboss captures not pairwise distinct');console.log('emboss monotone 0<1<2<5, emboss0 exact zero');" && node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep gjh-solid-q2b --brush bristle-solid --texture wc/default-bristle-solid && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50 && test -z "$(git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines)" && pnpm --filter @efxlab/efx-watercolor exec vitest run</automated>
    [HEAD=0 EXPECT==0 GUARD MUTATION: append one byte to packages/efx-watercolor/probe/medium-engine/baselines/neutral-identity.json -> the git-status clause above must go red; restore from a /tmp backup, the `git status --porcelain` gate on the baselines directory must pass again] The git-status clause guards the committed probe baselines against any refresh: run this mutation once during execution (clause red while mutated, green at rest), never refresh a baseline to make a compare pass.
  </verify>
  <done>Isolation (mixed before/after AND the twin box), mixed-paint, determinism, parity (screen + marker), the emboss monotone sweep with the exact-zero emboss-0 reading, the tipLaw moved-cell bars, the committed-baseline identity checks with no baseline file touched, both cost bars (or a recorded STOP + breakdown), and the full package suite (harness.test.ts included) all pass; the SUMMARY records every measured number and the four Studio UAT rows pending.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| build-time mask asset -> app boot | the new bristle-solid.mask + manifest entry cross from the repo into the app's bundled tip registry |
| engine internals -> display shader | the marker/gain uniforms are engine-written sheet state; no user input reaches the generated GLSL |
| probe operands -> harness | test-only flags; local /tmp artifacts |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261206-gjh-01 | Tampering | app/src/assets/brush-tips/manifest.json + bristle-solid.mask | medium | mitigate | Generator determinism cmp (two runs + committed asset) and the exact 262,144-byte size gate; the boot loader's existing fail-closed TIP_MASK_BYTES + registerMask gate rejects any malformed asset |
| T-261206-gjh-02 | Tampering | generated display GLSL (shaders.ts) | low | mitigate | uSolidGain/uSolidLive are CPU-clamped floats (Math.max/min around params.emboss; a 0/1 brush-id switch); no user string reaches the shader; the marker sampler reads engine-written bytes only |
| T-261206-gjh-03 | Denial of service | marker pair memory (document-sized R16F) | low | mitigate | NEAREST HALF_FLOAT_R pair only (~4 B/px, the relief/lastTouch budget class); allocated at sheet allocation, never per stroke; cost bars measured with a STOP-and-report rule |
| T-261206-gjh-04 | Tampering | test pin integrity (surfaceLaw.test.ts retirement) | medium | mitigate | solidMarker.test.ts carries the still-valid describes forward; every touched literal asserts the NEW law; the retirement is enforced by the count gate recorded in Task 1's verify (HEAD baseline beside it); no pin silently deleted |
| T-261206-gjh-SC | Tampering | npm/pip/cargo installs | high | mitigate | none in this quick — the generator uses Node built-ins only and no dependency is added; if any install surfaces, stop before installing and apply the package-legitimacy gate |
</threat_model>

<verification>
1. Package suite green after each engine-side task: pnpm --filter @efxlab/efx-watercolor exec vitest run; build green (SheetSnapshot interface changed).
2. Pin blast radius applied, none weakened: solidMarker.test.ts replaces surfaceLaw.test.ts; liveSeed/coverageLifecycle/lastTouch/relief/scattering exact literals updated; brushes/aquarelleBrushDefaults textureId pins updated; builtinBrushTips 23 + new first entry. The retirement is enforced by Task 1's count gate (baseline recorded beside it); no pin silently deleted.
3. Identity: neutral-identity and watercolor-50 match committed baselines; no file under probe/medium-engine/baselines is modified.
4. Isolation and parity: same-session region digests unchanged outside the solid stroke and equal to the fresh round-only twin's box digest; live screen digest equals committed screen digest; direct marker equals layer marker for the same dabs.
5. Amplitude: emboss-0 light-pair response exactly 0; strictly increasing at 1 < 2 < 5; widened study clamp in place; negative emboss yields gain 0.
6. Tip: tipLaw moved-cell sweep passes BEAD-GONE / CONTINUITY / ACROSS with the generated mask; frozen sampling untouched (no tip-law file edited).
7. Cost: mixed display medians <= 8.3 ms at 1080² and <= 16.7 ms at 2K, or a recorded STOP with numbers; determinism digest-identical; SUMMARY complete with UAT rows pending.
</verification>

<success_criteria>
- A mixed sheet keeps each stroke's law: existing Medium/Watercolor pixels byte-identical around a new Solid Bristle stroke, whose own texels alone show the study surface (D-1 per-pixel marker).
- Emboss drives the surface at every row: 0 = none (exact), 1/2/5 monotone, 2 = the study reference look, no saturation; the paper lift follows the same gain.
- The marker rides the full sheet lifecycle (allocation, three pool-0 lists at seven entries, capture/restore, clear/reset, resize, undo/redo) and both deposit paths write it identically.
- Solid Bristle ships the generated wc/default-bristle-solid mask as its default tip through the frozen anchored sampling, with existing tips untouched.
- All gates pass with recorded numbers; no committed baseline refreshed; no dev server, no watch mode, no push.
- 261206-gjh-SUMMARY.md records the evidence and leaves Studio UAT rows (a)-(d) pending for the artist.
</success_criteria>

<output>
Create `.planning/quick/261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co/261206-gjh-SUMMARY.md` when done; keep the Studio UAT rows (a)-(d) recorded as pending (human_needed) — automated gates never mark them done.
</output>
