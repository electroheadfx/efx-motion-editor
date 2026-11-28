---
phase: 261128-pfd
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.test.ts
  - packages/efx-watercolor/src/payload/codec.test.ts
  - packages/efx-watercolor/src/determinismContract.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleStrokeBridge.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.restore.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - .planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-SUMMARY.md
autonomous: true
requirements: [EMB-SM-01, EMB-SM-02, EMB-SM-03, EMB-SM-04, EMB-SM-05, EMB-SM-06, EMB-SM-07, EMB-SM-08]
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Holding Cmd while dragging the brush in the Studio canvas smooths the EXISTING emboss where there is relief and adds NOTHING else: pigment, wetness, velocity, coverage and last-touch are untouched, and the fluid sim is never woken (touch(wake=false), no splatVelocity, no brushWet)."
    - "The smoothing is a gentle local DIFFUSION of the relief field, not a replace: each texel mixes toward the 5-tap cross average at a fixed document-texel radius inside a soft round dab mask, at a small per-dab rate; a constant field and a linear ramp are fixed points, repeated passes converge toward the local mean, and the peak never rises."
    - "The effect exists only where relief exists: bare paper stays exactly 0, a locally flat field writes nothing (deadband), and the weight fades to zero at the dab rim — no smooth band appears where the paint had no thickness."
    - "The gesture is recorded as a stroke-script flag (smoothRelief: true) that survives record -> AQTL binary save/load -> reopen -> duplicate -> Roto script copy -> bake; a replay rebuilds the same thickness and deposits NO pigment."
    - "Undo restores the thickness byte-exactly for exactly the swept dab rects (footprint + kernel margin) and redo reapplies them; the sim stays asleep through both."
    - "The smoothing scratch is never used after a document (re)creation: `createDocument()` and `Engine.restore()` null the field beside `forgetLayer()` BEFORE `disposeTargets()` frees every engine target, so even a same-size `restore()` (dimensions unchanged — the probe restore row, the Roto rollback path, a project reopen) re-allocates on the next smoothing dab instead of blitting into a deleted framebuffer and mixing the band toward zero."
    - "The probe relation measures a high-frequency roughness drop after one pass with the band mean preserved and the peak never rising, and pigment statistics IDENTICAL to the pre-smoothing capture."
    - "The gesture is discoverable in the Paint Tools shortcut list, and the live UAT rows name the exact surfaces (live flatten, repeated passes, undo/redo, settle/re-render parity, reopen) and stay UNCLAIMED until the artist looks."
  artifacts:
    - path: packages/efx-watercolor/src/playground/shaders.ts
      provides: "reliefSmoothFS: the 5-tap cross diffusion shader (soft round dab mask, deadband, presence gate, convex mix), documented as the Cmd-held relief-only law"
    - path: packages/efx-watercolor/src/playground/Engine.ts
      provides: "RELIEF_SMOOTH_KERNEL/RATE/DEADBAND constants, the lazy reliefScratch target, its invalidation beside forgetLayer() in createDocument/restore (before disposeTargets), reliefSmoothDab/ensureReliefScratch, the stamp() brush-case smoothing branch, the metaKey latch, the scriptBegin 11th argument, the onStrokeEnd second argument and the layer gate"
    - path: packages/efx-watercolor/src/playground/relief.test.ts
      provides: "the source-scan pins for the smoothing law (shader tokens, one scratch allocation, the scratch invalidation on BOTH full-clear (re)creation paths, one pass, the branch's no-paint reachability, the latch, undo routing, the unchanged drawRelief/relief-allocation counts)"
    - path: packages/efx-watercolor/src/payload/toStudioStroke.ts
      provides: "smoothRelief?: true on AquarelleStrokePayload and AquarelleStroke plus the conditional projection spread"
    - path: packages/efx-watercolor/src/payload/codec.ts
      provides: "the present-must-be-true validation for smoothRelief (vectorDrawn precedent)"
    - path: packages/efx-watercolor/src/adapter/engineAdapter.ts
      provides: "the 11th scriptBegin argument from the recorded stroke's engine slot"
    - path: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      provides: "the onStrokeEnd(tool, smoothRelief) threading and the conditional literal spread that records the flag"
    - path: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      provides: "the clone carrier so Duplicate keeps a smoothing stroke a smoothing stroke"
    - path: app/src/components/physic-paint/view/aquarelleRecordState.ts
      provides: "the reopen/restore carrier so a saved project replays the flag"
    - path: app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
      provides: "the Roto script copy carrier"
    - path: app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
      provides: "the fail-closed present-must-be-true guard at the Roto script boundary"
    - path: app/src/components/physic-paint/performance/scriptTimelineCodec.ts
      provides: "AQTL vector-block flag bit 7 (bit-only, no payload byte) encode/decode"
    - path: packages/efx-watercolor/probe/medium-engine/probe.ts
      provides: "the relief-blur scenario (impasto, then smoothing pass, then a second pass) and the reliefRoughness reading"
    - path: packages/efx-watercolor/probe/medium-engine/compare.mjs
      provides: "the --relief-blur relation: roughness drop, mean preserved, peak non-increasing, pigment identity"
    - path: app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
      provides: "the Cmd + drag Paint Tools row"
  key_links:
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "reliefSmoothFS is compiled as programs.reliefSmooth and drawn by reliefSmoothDab over the reliefScratch copy; the only write target is this.relief"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the stamp() brush case's FIRST statement routes a smoothRelief stroke into the diffusion branch, which calls touch(grownRect, false) — undo pool 0 snapshots this.relief and the sim stays asleep"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/gl.ts
      via: "createDocument()/restore() null this.reliefScratch beside forgetLayer() BEFORE g.disposeTargets() runs every registered deleter (gl.ts registers each target's deleter in target(), frees all in disposeTargets()); ensureReliefScratch() therefore re-allocates after a SAME-SIZE restore — where the w/h check cannot fire — instead of blitting into a deleted framebuffer"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: packages/efx-watercolor/src/payload/toStudioStroke.ts
      via: "onStrokeEnd(tool, smoothRelief) -> the recorded literal's conditional spread -> toStudioStroke's conditional spread -> the payload's engine slot"
    - from: app/src/components/physic-paint/performance/scriptTimelineCodec.ts
      to: packages/efx-watercolor/src/adapter/engineAdapter.ts
      via: "AQTL vector-block bit 7 decodes to engine.smoothRelief === true; the adapter passes it as scriptBegin's 11th argument, so a reloaded timeline replays the smoothing stroke as smoothing"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/compare.mjs
      via: "reliefCapture writes reliefRoughness/reliefMean/reliefPeak/pigmentMean for the relief-blur scenario; --relief-blur reads those fields as its bars"
---

<objective>
Add the Cmd-held paint gesture in the Studio (Physic Paint) canvas: holding Command while dragging the brush performs a RELIEF-ONLY smoothing pass instead of painting — a gentle local blur of the existing paint-thickness (relief) field, so the rendered emboss flattens progressively as the artist brushes over it.

Purpose: the artist's request (verbatim): "Ajouter cmd + paint pour lisser l'emboss tres doucement au lieu de peindre (en peignant un flou qui l'applatit doucement). Auparavant il avait été implémenté puis abandonné parce que lissage d'emboss était trop brutale. Peut etre existe-t-il encore le code." The abandoned 261123-jak/kpy modifier (reverted in ca6ad738d) failed on three measured counts: it wrote relief with no ink (exposing the paint dab's paper-tooth gate and tip crumble), it composed with gl.MAX (which REPLACED the local height instead of enhancing it), and even anchored correctly it produced a smooth band the paint did not have. This quick ships the artist's own reading — "painting a blur that gently flattens it": a 5-tap DIFFUSION of the EXISTING thickness, identically zero where the field is flat, zero on bare paper, no pigment, no water, no sim wake — so the relief is the paint's own texture, only softened.

Output: the engine law and its shader, the per-stroke flag across every record/replay/persist boundary, a probe relation, a shortcuts row, and a SUMMARY whose live UAT rows stay UNCLAIMED.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/skills/efx-studio-paint/SKILL.md
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/relief.test.ts
@packages/efx-watercolor/src/playground/gl.ts
@packages/efx-watercolor/src/payload/toStudioStroke.ts
@packages/efx-watercolor/src/payload/codec.ts
@packages/efx-watercolor/src/adapter/engineAdapter.ts
@packages/efx-watercolor/src/determinismContract.test.ts
@app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@app/src/components/physic-paint/performance/scriptTimelineCodec.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/compare.mjs

**Locked law (this quick; do not weaken):**
1. A BLUR, never a replace and never a MAX: each texel mixes toward the 5-tap cross average at a fixed DOCUMENT-texel radius, `mix(c, avg, rate * mask * gate)`. A constant field is a fixed point (delta 0) and a LINEAR ramp is a fixed point too (a symmetric cross average of a linear ramp equals the centre value) — only curvature/high-frequency detail decays. That is what keeps it "the paint's own texture, softened" instead of a flat band.
2. Presence and flat-identity gates: a texel whose current thickness is 0 is never written (bare paper stays bit-exact; the deposit law's old sin — relief with no ink — cannot recur), and a delta below the deadband writes nothing (a locally flat field is byte-identical).
3. Ceiling: the output is a convex mix of the centre and its own neighbours, so it never exceeds the local 5-tap max — the global peak never rises. Rate < 1, mask <= 1: stable, and repeated passes converge toward the local mean.
4. Relief ONLY. No brushInk/coverageDeposit/bristleInk, no coverPass, no brushWet, no bristleTouch, no carrierPass/bristleTravel/beginBristles, no splatVelocity. Undo is `touch(rect, false)` — pool 0 snapshots `this.relief`, and `wake = false` never wakes the fluid sim.
5. The flag rides the stroke script so replay rebuilds the SAME thickness and deposits NO pigment: `Stroke.smoothRelief` latched from `e.metaKey` at pointerdown (tool `brush` only) -> `scriptBegin`'s 11th argument -> `onStrokeEnd`'s second argument -> the recorded `AquarelleStroke.smoothRelief === true` -> payload -> AQTL bit 7 -> adapter -> replay.
6. The undo-protected rect is exactly each dab's WRITE footprint grown by the kernel margin (the texels the pass can change), protected once per dab through `touch`.
7. Calibration start values (retunable ONLY by the probe and the artist's UAT, never by guess): kernel radius 2 document texels (band 1-4), per-moving-dab rate 0.12 (band 0.04-0.30), deadband 5e-4 (band 1e-4-2e-3). The test file mirrors the shipped numbers.
8. The scratch is per-document, never per-engine: every path that frees ALL targets (`createDocument`, `restore`) nulls `reliefScratch` first, and `ensureReliefScratch()` re-allocates lazily — a freed framebuffer is never blitted into and a deleted texture (reads 0) is never sampled, at any dimensions, same-size restores included.

**Current anchors (verify by reading; line numbers drift):**
- `Engine.ts`: constants block ~309-345 (`RELIEF_BUMP` 309, `RELIEF_GAIN` 333, `RELIEF_ERODE` 334, `RELIEF_ERODE_NEGATIVE` 342, `EMBOSS_PRESS_FLOOR` 344); `interface Stroke` ~366-392; engine callbacks ~214-221 (`onStrokeEnd?(tool: Tool): void;` at 220); `scriptBegin` ~1872-1900 (10 params, `pigment?` last); pointerdown stroke literal ~2830-2843; `stamp()` ~3292 (brush case 3297, reliefAmount 3336, eachDab 3401, relief deposit/erode 3450-3461); `stampRect` ~3793; `layerStrokeActive` ~1052; `openLayer`/`ensureLayer`/`forgetLayer` ~1079-1123; `touch` ~4481 and `snapshotLayers` ~4495; `brushRelief` 3589; `drawRelief` ~3574; `allocateTargets` ~932-990 (`this.relief = g.target(...)` at 945); `disposeTargets()` sites ~1283/1565/2801; `resizeDocument` ~1315-1360; program registry ~811-880 (new programs go OUTSIDE the literal — scattering.test.ts pins its count at twenty-three).
- `Engine.ts` document (re)creation + the target lifecycle the scratch rides (261128-pfd): `createDocument()` ~1274-1297 (the 261125-kvl comment 1280-1281, `forgetLayer()` 1282, `g.disposeTargets()` 1283, `allocateTargets()` 1284); `restore()` ~1553-1598 (same pair at 1564-1565; `this.dw = w; this.dh = h;` only at 1566 — a SAME-SIZE restore never changes the dimensions, so an ensureReliefScratch w/h check alone cannot catch it); `applyWhole()` ~1440-1456 and `resizeDocument()` ~1330-1351 free `docTargets()` entries only (never the scratch); `destroy()` ~2790-2802 is terminal (`destroyed = true`, frame loop cancelled). `gl.ts`: `target()` registers every target's deleter (~112-116), `disposeTarget()` ~292-295, `disposeTargets()` ~297-301 runs and clears ALL registered deleters.
- `shaders.ts`: `HEADER`/`vUv` conventions and `stampFS` uniforms at 1-100 (`uniform float uAspect, uRadius, ...`; `p.x *= uAspect;`), `reliefFS` 83-115, display emboss block ~2479-2770 (5 relief taps at ±1 texel), `strokeLayerReliefFS` near 1230's `mergeStrokeLayer`.
- `gl.ts`: `target(w,h,formats,filter)` 84, `double` 120, `draw(target, rect?)` 147, `blit(srcView, sx, sy, dstView, dx, dy, w, h)` 184, `disposeTarget` 292 (the scratch precedent), `disposeTargets` 298.
- `relief.test.ts` pins that MUST stay green unchanged: one `this.relief = g.target(...)` allocation (128-132), `docTargets` ordering (135-160), pool-0 pairing (203-231), exactly three `this.drawRelief(` sites and one each of `this.brushRelief(`/`this.bristleReliefPass(`/`this.reliefErode(`/`this.bristleReliefErode(` (425-439), Lift's `drawRelief` call (397-402).
- `toStudioStroke.ts`: `AquarelleStrokePayload` 87, `AquarelleStroke` 166, the projection's conditional spreads 260-274 (`...vectorDrawn` last).
- `codec.ts`: `isStrokeShape` 110-140 (`vectorDrawn` present-must-be-true at 129-130).
- `engineAdapter.ts`: `feedDueSample` 470-530; the ONE `engine.scriptBegin(...)` call ~495-510.
- `aquarelleRecordState.ts`: the reopen rebuild ~2450-2505 (field-by-field, `vectorDrawn` at 2467/2498).
- `aquarelleStrokeSelection.ts`: `cloneAquarelleStrokeForDuplicate` 1088-1140 (`vectorDrawn` spread at 1132).
- `physicsPaintRotoDuplicateScript.ts`: the engine copy ~195-225 (`vectorDrawn` at 213).
- `physicsPaintRotoScriptSchema.ts`: `isEnginePayloadAquarelleStroke` ~598-632.
- `scriptTimelineCodec.ts`: flag constants 215-237 (`VECTOR_FLAG_DRAWN = 1 << 4`, legacy 5/6 accepted-and-discarded), encode block 650-660, reserved check ~950-960 (`if ((flags & ~VECTOR_FLAGS_MASK) !== 0)`), decode result 1000-1006, engine merge 1145-1147, header doc ~264. `scriptTimelineCodec.test.ts` reserved-bit test 794-803 (currently assumes 0x80 is reserved).
- `probe.ts`: `ScriptEntry` 738 (captureRelief 810), `makeStroke` 834-860, `embossSmoothScript` 870-877, scenario select ~8767, `reliefCapture` 8852-8866, `reliefBandStats` 6693-6718, scenario list ~9637; `run.mjs` scenario usage/lists 368/435/437; `compare.mjs` `reliefSmoothFailures` 1381-1412 and mode dispatch 2575.
- App shortcut rows: `physicsPaintShortcutsHelp.ts` group 'Paint Tools' 33-46 (`{keys: '⌥ + click', description: 'Pick a color temporarily'}` precedent).

**Guardrails.** Do NOT start the dev server (the artist runs it). `vitest run` only, never watch (`pnpm --dir app run test` IS watch — use `exec vitest run`). Never push. Commit only the files named per task, listing them explicitly — never `git add -A`; never stage `.beads/`. Do not touch `params.ts`, medium records, `aquarelleParamVisibility.ts` or any UI slider: the gesture has no persisted document field beyond the per-stroke flag. Do not revive the reverted erode modifier; the signed Emboss slider and its probe relation stay exactly as they ship.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The Cmd-held relief-smoothing law, end-to-end on the live path — diffusion shader, scratch pass and its document-recreation lifecycle, dab branch, latch, source pins</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/relief.test.ts</files>
  <read_first>packages/efx-watercolor/src/playground/shaders.ts lines 1-120 (HEADER conventions and stampFS/reliefFS uniforms) and the display emboss block (five relief taps at ±1 texel); packages/efx-watercolor/src/playground/Engine.ts lines 300-400 (relief constants and the Stroke interface), 1860-1915 (scriptBegin), 2813-2860 (pointerdown stroke literal), 3292-3470 (the brush case), 3793-3810 (stampRect), 4481-4502 (touch/snapshotLayers), 3560-3600 (drawRelief/brushRelief), 1040-1145 (layer gate + lazy targets), 925-1000 (allocateTargets), 1274-1298 (createDocument) and 1553-1600 (restore) — the forgetLayer + disposeTargets pairs and the 261125-kvl comment beside them; packages/efx-watercolor/src/playground/gl.ts in full (target registration ~112-116, disposeTarget ~292, disposeTargets ~298); packages/efx-watercolor/src/playground/relief.test.ts in full (every existing pin the change must not break).</read_first>
  <behavior>
    Write these pins FIRST (RED against today's source), then implement until they pass. All are source-scan pins because vitest has no WebGL2 — the byte-level proof is the Task 3 probe and the live UAT.
    - The shader: `S.reliefSmoothFS` exists; it declares exactly the uniforms uRelief (sampler2D), uTexel, uPoint (vec2) and uAspect, uRadius, uRate, uTap, uDeadband (float); its body reads the centre from uRelief at vUv, samples the four cross taps at `uTexel * uTap`, computes `avg = (c + L + R + D + U) / 5.0`, a soft round mask `1.0 - smoothstep(0.0, 1.0, dot(p, p) / (uRadius * uRadius))` with p.x aspect-scaled, a gate that is zero unless `c > 0.0` and unless `abs(avg - c)` reaches uDeadband, and writes `o0 = vec4(mix(c, avg, uRate * <mask> * <gate>), 0.0, 0.0, 0.0);`. No discard, no output above 1.0, no uniform beyond those eight.
    - The constants: exactly one declaration each of RELIEF_SMOOTH_KERNEL (2), RELIEF_SMOOTH_RATE (0.12) and RELIEF_SMOOTH_DEADBAND (5e-4) in Engine.ts, in the RELIEF_* block, each with a comment naming the calibration band.
    - The program: `reliefSmooth: this.g.program(S.reliefSmoothFS)` sits OUTSIDE the `this.programs = { ... }` literal (the literal-count pin in scattering.test.ts stays at twenty-three).
    - The scratch: exactly one field `reliefScratch: Target | null = null`; exactly one allocation `this.reliefScratch = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR)` inside `ensureReliefScratch()`, which reuses the existing field only when it is non-null AND `reliefScratch.w === this.dw && reliefScratch.h === this.dh`, and otherwise allocates (disposing a non-null stale target through `this.g.disposeTarget(...)` first); the existing `/this\.relief\s*=/` count stays 1 (the scratch name must not match that pattern) and the scratch is NOT added to docTargets().
    - The scratch lifecycle across document (re)creation (the SAME-SIZE-restore hazard): `this.reliefScratch = null;` appears exactly once inside `sliceBetween(ENGINE_SOURCE, 'private createDocument(', 'private resetPaintState(')` and exactly once inside `sliceBetween(ENGINE_SOURCE, 'restore(s: DocumentSnapshot)', 'get zoom()')`; in BOTH slices the null's index and `this.forgetLayer()`'s index are each strictly less than that slice's `this.g.disposeTargets()` index, and the null is a bare unconditional assignment (no `if`). This is what proves the invalidation is wired on the same-mod-dimension restore path: `Engine.restore()` keeps `dw`/`dh` unchanged for a same-size snapshot, so the `ensureReliefScratch` w/h check cannot fire there — only the null can. `gl.ts` is the reason: `target()` registers each target's deleter and `disposeTargets()` runs and clears them ALL, so after either site every target the scratch field could hold is freed. Do NOT pin or require anything inside `destroy()` (it is terminal: `destroyed = true`, frame loop cancelled, no dab can follow).
    - The pass: exactly one `private reliefSmoothDab(` and one `private ensureReliefScratch(`; the pass computes the write rect with `stampRect(..., 1.0)` and a grown read rect = write rect expanded by `Math.ceil(RELIEF_SMOOTH_KERNEL) + 1` texels per side, clamped to the sheet; it calls `g.blit(this.relief.views[0], grown.x0, grown.y0, scratch.views[0], grown.x0, grown.y0, grown.x1 - grown.x0, grown.y1 - grown.y0)`, binds the program on texture unit 0 with the scratch texture and the eight uniforms, calls `gl.disable(gl.BLEND)`, then `g.draw(this.relief, writeRect)`, then `this.touch(grown, false)` — never `protectHistory` directly, never `wake = true`.
    - The branch: inside `case 'brush':`, the FIRST statement is the smoothRelief branch (before `const b = this.brush` and before the bristle predicate/beginBristles), it loops `this.eachDab(...)` calling only the pass, and the slice from `case 'brush': {` to `case 'water': {` contains exactly one `this.reliefSmoothDab(`, while the same slice contains none of the smoothing branch reaching paint: assert the branch slice (from the `if (s.smoothRelief)` line to its `break;`) contains no brushInk/coverageDeposit/bristleInk/coverPass/brushWet/bristleTouch/carrierPass/bristleTravel/beginBristles/splatVelocity/reliefAmount token.
    - Determinism shape: neither reliefSmoothDab nor ensureReliefScratch contains `this.rng(` or `Math.random` (the existing determinism scan also covers src/playground Math.random).
    - The latch: attachInput's pointerdown computes `const smoothRelief = e.metaKey && tool === 'brush';` and stamps it into the stroke literal; `scriptBegin` gains the 11th parameter `smoothRelief = false` (after `pigment?`) and stamps it; `Callbacks.onStrokeEnd` becomes `(tool: Tool, smoothRelief?: boolean): void` and the ending block passes `s.smoothRelief`; `layerStrokeActive` begins `!s.smoothRelief &&` so a smoothing stroke never opens the layer and never merges.
    - The untouched pins: the three `this.drawRelief(` sites, the one each of brushRelief/bristleReliefPass/reliefErode/bristleReliefErode, the relief/docTargets/pool-0 block and the Lift drawRelief call all stay exactly as today (the new pass never calls drawRelief — it has its own draw).
  </behavior>
  <action>
    STEP 1 — Write the pins in `packages/efx-watercolor/src/playground/relief.test.ts` inside a new describe block ("Cmd-held relief smoothing (261128-pfd)"), RED first: run the file and confirm they fail for the right reason. Add the law header to the file's top comment.

    STEP 2 — `packages/efx-watercolor/src/playground/shaders.ts`: add `export const reliefSmoothFS` after reliefFS. It reuses the HEADER (vUv) and mirrors stampFS's aspect convention: p = vUv - uPoint; p.x *= uAspect; q2 = dot(p, p) / (uRadius * uRadius); mask = 1.0 - smoothstep(0.0, 1.0, q2). Read c = texture(uRelief, vUv).r; the four taps at vUv ± vec2(uTexel.x * uTap, 0.0) / ± vec2(0.0, uTexel.y * uTap); avg = (c + left + right + up + down) / 5.0; delta = avg - c; the gate = (c > 0.0 ? 1.0 : 0.0) * step(uDeadband, abs(delta)); write o0 = vec4(mix(c, avg, uRate * mask * gate), 0.0, 0.0, 0.0). Comment the law: a diffusion of the EXISTING thickness; a constant field and a linear ramp are fixed points; bare paper is never written; the convex mix bounds the peak; this replaces the retired relief-with-no-ink / gl.MAX / smooth-band readings of 261123-jak/kpy. Do NOT restate retired numbers.

    STEP 3 — `packages/efx-watercolor/src/playground/Engine.ts`:
    (a) constants beside the RELIEF block: RELIEF_SMOOTH_KERNEL = 2 (document texels; calibration band 1-4), RELIEF_SMOOTH_RATE = 0.12 (per moving dab at the mask centre; band 0.04-0.30), RELIEF_SMOOTH_DEADBAND = 5e-4 (absolute delta; band 1e-4-2e-3), each with a why-comment.
    (b) the Stroke interface gains `smoothRelief: boolean;` (comment: Cmd-held relief-only smoothing; fixed at stroke start, never re-read mid-stroke); both stroke literals (pointerdown and scriptBegin) pass it.
    (c) pointerdown: `const smoothRelief = e.metaKey && tool === 'brush';` immediately before the literal (Cmd is free on the paint canvas: ScriptStrokeOverlay is unmounted unless select/move is armed, and Alt is the colour picker's).
    (d) `scriptBegin(..., pigment?: Pigment, smoothRelief = false)`: stamp it into the literal.
    (e) `Callbacks.onStrokeEnd?(tool: Tool, smoothRelief?: boolean)` and the ending block's call becomes `this.callbacks.onStrokeEnd?.(s.tool, s.smoothRelief)` (the stroke is nulled before the call — this is why the flag is an argument).
    (f) `layerStrokeActive` begins with `!s.smoothRelief &&`.
    (g) a private `reliefScratch: Target | null = null;` field beside the other document targets (but NOT in docTargets), `ensureReliefScratch(): Target` (returns the field only when it is non-null and its w/h match `dw/dh`; otherwise allocates, disposing a non-null stale target through `this.g.disposeTarget` first), and `private reliefSmoothDab(x: number, y: number, r: number, rate: number): void` implementing the pass exactly as pinned — blit into the scratch, bind `this.programs.reliefSmooth` on unit 0, set uRelief=0, uTexel=(1/dw, 1/dh), uPoint=(x,y), uAspect=dw/dh, uRadius=r, uRate=rate, uTap=RELIEF_SMOOTH_KERNEL, uDeadband=RELIEF_SMOOTH_DEADBAND, disable blend, `g.draw(this.relief, writeRect)`, `this.touch(grown, false)`.

    (g2) invalidate the scratch wherever every target is freed — the chosen mechanism is the null-beside-forgetLayer route (mirrors the file's own 261125-kvl discipline; no new counter state). In `createDocument()` and in `restore(s: DocumentSnapshot)`, insert `this.reliefScratch = null;` immediately after `this.forgetLayer();` and BEFORE `this.g.disposeTargets();`, and extend each existing 261125-kvl comment with one 261128-pfd sentence: the smoothing scratch is document-sized and lives OUTSIDE docTargets(), so a same-size (re)creation — `restore()` above all, where `dw/dh` never change and the ensureReliefScratch dimension check therefore cannot fire — must never hand the pass a framebuffer `disposeTargets()` just deleted (a deleted texture samples as 0, which would mix the emboss toward zero and erase it). Null ONLY there — `disposeTargets()` performs the free; never clear or dispose the target yourself (the file's rule: never touch a target about to be freed). `destroy()` gets no invalidation (terminal engine: `destroyed = true`, frame loop cancelled, no dab can follow). `resizeDocument()` and `applyWhole()` free `docTargets()` entries only, so the scratch survives them alive; any real size change is caught by `ensureReliefScratch`'s w/h check.
    (h) the brush case's FIRST statement: `if (s.smoothRelief) { const rate = RELIEF_SMOOTH_RATE * (moving ? 1 : clamp(dt * 8, 0, 1)); this.eachDab(s, x, y, r, (dx, dy, dr) => this.reliefSmoothDab(dx, dy, dr, rate)); break; }` — the rate rides the shared moving/dwell law; nothing else runs.
    (i) register the program OUTSIDE the literal: `this.programs.reliefSmooth = this.g.program(S.reliefSmoothFS);` beside the other outside-literal programs.

    STEP 4 — run the package gates, fix only these three files, then commit them explicitly by name: `git add packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/Engine.ts packages/efx-watercolor/src/playground/relief.test.ts` (never -A, never push). Message: `feat(261128-pfd): the Cmd-held relief-smoothing law`.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/scattering.test.ts src/determinismContract.test.ts</automated>
    <automated>pnpm --dir packages/efx-watercolor check</automated>
  </verify>
  <done>The new shader compiles into the program set outside the pinned literal; the smoothing branch runs ONLY the diffusion pass and a wake-free touch; the metaKey latch, scriptBegin 11th argument, onStrokeEnd second argument and the layer gate are in place; the scratch is nulled beside forgetLayer() in createDocument and restore BEFORE disposeTargets, so a same-size restore re-allocates on the next smoothing dab instead of using a freed framebuffer; the smoothing pins are green and every pre-existing relief/drawRelief/allocation/docTargets/pool-0 pin is unchanged; the package typecheck passes.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The flag survives every record / replay / persist boundary — payload, codec, adapter, record literal, clone/restore/duplicate carriers, AQTL bit 7, Roto guard</name>
  <files>packages/efx-watercolor/src/payload/toStudioStroke.ts, packages/efx-watercolor/src/payload/codec.ts, packages/efx-watercolor/src/adapter/engineAdapter.ts, packages/efx-watercolor/src/payload/toStudioStroke.test.ts, packages/efx-watercolor/src/payload/codec.test.ts, packages/efx-watercolor/src/determinismContract.test.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/engine/aquarelleStrokeBridge.test.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.restore.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts</files>
  <read_first>packages/efx-watercolor/src/payload/toStudioStroke.ts (both interfaces and the projection's conditional spreads); packages/efx-watercolor/src/payload/codec.ts lines 100-145 (isStrokeShape); packages/efx-watercolor/src/adapter/engineAdapter.ts lines 470-535 (feedDueSample and the ONE scriptBegin call); packages/efx-watercolor/src/determinismContract.test.ts lines 30-110 (the engine stand-in) and 290-460 (the replay rows); app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx lines 700-800 (the recorded literal) and aquarelleStrokeBridge.test.ts lines 230-265 (the literal extraction); app/src/components/physic-paint/view/aquarelleStrokeSelection.ts lines 1088-1140; app/src/components/physic-paint/view/aquarelleRecordState.ts lines 2440-2510; app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts lines 185-230; app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts lines 590-635; app/src/components/physic-paint/performance/scriptTimelineCodec.ts lines 210-240, 640-670, 945-1010, 1140-1150; scriptTimelineCodec.test.ts lines 690-830 and 1260-1300.</read_first>
  <behavior>
    Write these contract pins FIRST (RED), then implement:
    - toStudioStroke: a runtime stroke carrying smoothRelief: true projects `smoothRelief: true` into the payload's engine slot; an absent flag leaves the exact pre-change key set (no `smoothRelief: undefined` residue); the projection is conditional on `=== true` (the vectorDrawn precedent).
    - codec isStrokeShape: absent is valid; `true` is valid; `false`, `'true'`, `1` and null are refused (present-must-be-true, mirroring vectorDrawn).
    - determinism contract: the engine stand-in's scriptBegin gains the 11th parameter and records it; one new row proves a smoothing stroke replays byte-identically on two fresh adapters AND that both replays passed `smoothRelief === true` to scriptBegin while the recorded stroke kept the flag.
    - AQTL: a stroke with smoothRelief encodes vector-block bit 7 and decodes back to `smoothRelief: true` with NO payload byte (encoded size identical to the flagless stroke); clear bit decodes to an absent key; bits 5/6 still accepted-and-discarded; bit 8 (0x100) is now the next reserved bit and is still refused — rewrite the existing "0x80 is reserved" test accordingly.
    - The record literal: the hand-painted literal carries the conditional spread gated on the engine's second argument, so an ordinary stroke writes no key (the bridge test's "writes no anchors key" family gains a smoothing row).
    - The carriers: cloneAquarelleStrokeForDuplicate, the reopen rebuild in aquarelleRecordState and the Roto duplicate copy each keep `smoothRelief: true` (extend their existing test files: clone.test.ts, restore.test.ts, physicsPaintRotoDuplicateScript.test.ts — or a new `.smoothRelief.test.ts` following the `.vectorDrawn.test.ts` precedent).
    - The Roto schema guard refuses a present non-true smoothRelief and accepts absent/true (physicsPaintRotoScriptSchema.test.ts).
  </behavior>
  <action>
    STEP 1 — `packages/efx-watercolor/src/payload/toStudioStroke.ts`: add `smoothRelief?: true` to BOTH interfaces (AquarelleStrokePayload and AquarelleStroke) with a doc comment stating it is true only for a Cmd-held relief-only smoothing stroke, absent on every paint stroke, and a rendering-input marker that never carries a .mce field of its own; add the conditional spread beside vectorDrawn in the projection (`...(s.smoothRelief === true ? { smoothRelief: true as const } : {})`), keeping it LAST so every pre-existing key position is unchanged.

    STEP 2 — `packages/efx-watercolor/src/payload/codec.ts`, in isStrokeShape beside the vectorDrawn rule: `const smoothRelief = engine['smoothRelief']; if (smoothRelief !== undefined && smoothRelief !== true) return false` with the same comment style (fail-closed, the vectorDrawn precedent).

    STEP 3 — `packages/efx-watercolor/src/adapter/engineAdapter.ts`: pass the flag as `engine.scriptBegin(...)`'s 11th argument (`active.stroke.engine.smoothRelief === true`) with a one-line comment naming quick 261128-pfd.

    STEP 4 — pins in `toStudioStroke.test.ts`, `codec.test.ts` and `determinismContract.test.ts` (the stand-in records the 11th argument; the new replay row builds a stroke via the shared makeStroke helper plus the flag).

    STEP 5 — `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`: the engine callback becomes `onStrokeEnd(tool, smoothRelief)`; the recorded literal gains `...(smoothRelief === true ? { smoothRelief: true as const } : {})` (comment: a Cmd-held smoothing stroke must replay as smoothing, never as paint). Add the smoothing row to `aquarelleStrokeBridge.test.ts`.

    STEP 6 — the three field-by-field carriers, each a single conditional spread in its existing position: `aquarelleStrokeSelection.ts` (cloneAquarelleStrokeForDuplicate, beside vectorDrawn), `aquarelleRecordState.ts` (the reopen rebuild: read `engine.smoothRelief === true ? true : undefined`, spread beside vectorDrawn), `physicsPaintRotoDuplicateScript.ts` (the Roto copy, beside vectorDrawn). Extend their tests.

    STEP 7 — `physicsPaintRotoScriptSchema.ts`, in isEnginePayloadAquarelleStroke: refuse a present non-true value (comment: the package codec's rule, duplicated deliberately — a saved Roto script can reach this guard without the codec). Extend its test file.

    STEP 8 — `scriptTimelineCodec.ts`: add `const VECTOR_FLAG_SMOOTH_RELIEF = 1 << 7;` with a comment that it is a BIT-ONLY marker (no payload byte, like DRAWN), add it to VECTOR_FLAGS_MASK, encode `if (engine.smoothRelief === true) flags |= VECTOR_FLAG_SMOOTH_RELIEF;` beside DRAWN, decode `if ((flags & VECTOR_FLAG_SMOOTH_RELIEF) !== 0) result.smoothRelief = true;` and extend the return type, merge `...(vector.smoothRelief === true ? { smoothRelief: true as const } : {})` beside vectorDrawn, and update the header doc's bit table (bit 7 smoothing; bit 8 the next reserved). Update `scriptTimelineCodec.test.ts`: the reserved-bit test now refuses 0x100 and accepts 0x80; add the bit-only round-trip with the size-identity assertion; keep the legacy 5/6 rows.

    STEP 9 — run the gates and commit exactly these files by name (never -A, never .beads/, never push). Message: `feat(261128-pfd): carry the relief-smoothing flag through every boundary`.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/payload/toStudioStroke.test.ts src/payload/codec.test.ts src/determinismContract.test.ts</automated>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/view/aquarelleRecordState.restore.test.ts src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/engine/aquarelleStrokeBridge.test.ts</automated>
    <automated>pnpm --dir app run typecheck</automated>
    <automated>pnpm --dir packages/efx-watercolor check</automated>
  </verify>
  <done>Every contract pin is green: the projection writes the flag only when true; the wire codec and the Roto guard refuse a present non-true value; the AQTL bit round-trips with no size change and bit 8 stays refused; the clone/restore/duplicate carriers keep the flag; the adapter passes it as scriptBegin's 11th argument and the replay row proves determinism; both typechecks pass.</done>
</task>

<task type="auto">
  <name>Task 3: The numeric gate, the gesture's discoverability and the live UAT rows — relief-blur probe relation, Cmd + drag help row, SUMMARY</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts, app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts, app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts, .planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-SUMMARY.md</files>
  <read_first>packages/efx-watercolor/probe/medium-engine/probe.ts lines 730-900 (ScriptEntry, makeStroke, embossSmoothScript), 6680-6725 (reliefBandStats), 8755-8790 (scenario select), 8845-8875 (reliefCapture), 9450-9480 and 9555-9580 (report assembly), 9615-9650 (scenario list/usage); packages/efx-watercolor/probe/medium-engine/run.mjs lines 355-445 (usage and both scenario lists); packages/efx-watercolor/probe/medium-engine/compare.mjs lines 130-180, 1375-1420 and 2545-2600 (mode dispatch and the signed-emboss relation); packages/efx-watercolor/probe/medium-engine/harness.test.ts (the two-list agreement pins); app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts lines 25-60 (the Paint Tools group) and its test file.</read_first>
  <action>
    STEP 1 — `probe.ts`: add `readonly smoothRelief?: true` to ScriptEntry (comment: quick 261128-pfd, the Cmd-held relief-only smoothing stroke) and thread it through makeStroke's toStudioStroke call with the conditional spread. Add a `reliefBlurScript(brushId?)` scenario builder beside embossSmoothScript: entry 1 lays the +15 impasto with captureRelief 'before'; entry 2 is the SAME path with smoothRelief: true and captureRelief 'after'; entry 3 repeats the smoothing stroke with captureRelief 'after2' (the convergence row). Extend the `captureRelief` type with 'after2' and `reliefCapture` to accept it, guard the capture on `scenario === 'emboss-smooth' || scenario === 'relief-blur'` (keep each scenario's own field set clean: the emboss-smooth JSON stays byte-shaped as today), and add a `reliefRoughness` reading to reliefBandStats (defined on the box INTERIOR where all four cross taps at RELIEF_SMOOTH_KERNEL texels are in-box: mean |h - (h + L + R + D + U)/5| over the same readHalf buffer). Write `reliefRoughnessBefore/After/After2` beside the existing mean/peak/pigment fields for the relief-blur scenario only. Add 'relief-blur' to the scenario select, the closed list at 9637, and the usage text.

    STEP 2 — `run.mjs`: add 'relief-blur' to the usage line, the closed-list validation and the error message (both files declare the list; harness.test.ts pins they agree — extend that pin's expected set if it enumerates).

    STEP 3 — `compare.mjs`: add `--relief-blur` mode + `reliefBlurFailures(data)` declaring the bars BEFORE any capture: reliefMeanBefore > 0 (the impasto landed), reliefRoughnessBefore > 0 (there is fine detail to smooth), reliefRoughnessAfter <= reliefRoughnessBefore * 0.8 (one pass visibly softens the fine relief — the GENTLE bar; this is deliberately not the signed-emboss relation's 0.5 halving), reliefRoughnessAfter2 <= reliefRoughnessAfter (repeated passes keep converging), reliefMeanAfter and reliefMeanAfter2 within ±5 % of reliefMeanBefore (the band's mass is preserved — a blur redistributes, it never erodes), reliefPeakAfter <= reliefPeakBefore AND reliefPeakAfter2 <= reliefPeakBefore (the peak never rises), and pigmentMeanAfter === pigmentMeanBefore AND pigmentMeanAfter2 === pigmentMeanBefore (the smoothing stroke adds NO pigment — exact identity; if readback rounding ever forces it, the executor may relax to >= 0.999 ONLY with the measured reason recorded in the SUMMARY). Update the usage string and the mode-dispatch comment.

    STEP 4 — run the gate through the real engine and READ the numbers before touching the constants: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd --scenario relief-blur` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs 261128-pfd --relief-blur`. If a bar fails, retune ONLY within the declared bands (kernel 1-4, rate 0.04-0.30, deadband 1e-4-2e-3), mirror the shipped numbers in relief.test.ts, and re-run Task 1's gate. Never widen a bar to hide a failure; a roughness that will not fall means the pass is not running (check the probe stroke carries the flag through the adapter).

    STEP 5 — `physicsPaintShortcutsHelp.ts`: add `{keys: '⌘ + drag', description: 'Smooth the emboss (no paint)'}` to the 'Paint Tools' group after the ⌥ + click row, and the matching row in its test.

    STEP 6 — write `.planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-SUMMARY.md`: the artist's request verbatim, why the 261123-jak/kpy reading failed (the three measured defects), the shipped law (expressions as shipped, final calibration numbers), the undo rect, the scratch lifecycle (nulled beside forgetLayer() in createDocument/restore before disposeTargets, re-allocated lazily — a freed framebuffer is never used), the flag chain, the probe readings (roughness/mean/peak/pigment at before/after/after2), the gate results with counts, and the live UAT rows ALL UNCLAIMED, each naming its surface: (1) live, Cmd + drag over a painted embossed band — the emboss flattens gently where the brush passes, the paint and its colour do not move, and no band edge appears at the dab rim; (2) repeated passes flatten more, a single quick swipe barely changes it; (3) bare paper under the Cmd stroke gains nothing and the cursor reads no paint; (4) Undo restores the emboss exactly and Redo re-applies it with the sim asleep; (5) after the stroke settles and after one forced re-render the effect is unchanged; (6) leave and reopen the key (and reload the project) — the stroke still reads as smoothing, with no pigment added, and a FRESH Cmd + drag after the reopen still flattens the emboss instead of erasing it or silently doing nothing (the same-size restore re-allocates the scratch); (7) Duplicate the stroke (and copy it through a Roto script) — the copy is still a smoothing stroke. Do NOT claim any row as passed.

    STEP 7 — run the final gates and commit the probe/help files explicitly by name (never -A, never .beads/; the SUMMARY is left for the orchestrator's own commit flow). Never push.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd --scenario relief-blur && node packages/efx-watercolor/probe/medium-engine/compare.mjs 261128-pfd --relief-blur</automated>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts</automated>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts</automated>
  </verify>
  <done>The relief-blur capture exists and its relation passes through the real engine: roughness falls after one pass and keeps falling after a second, the mean stays within ±5 %, the peak never rises, and the pigment statistics are identical; both scenario lists agree; the Paint Tools help lists Cmd + drag; the SUMMARY records the law, the readings and the seven UNCLAIMED live UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded stroke payload -> engine replay | a persisted/reloaded stroke's `smoothRelief` flag selects which engine path runs; a malformed value must be refused rather than misread |
| engine params -> shader uniforms | numeric radius/rate/deadband cross into GLSL; all are engine-computed constants or clamped values, never user strings |
| host script JSON -> Roto schema guard | saved Roto scripts re-enter through a validator before replay |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-pfd-01 | Tampering | AQTL vector-block bit 7 / payload `smoothRelief` | low | mitigate | present-must-be-true in `isStrokeShape` and the Roto schema guard; the bit is a marker, not a value; a forged flag can at most smooth relief (never inject pigment, never write ink) |
| T-261128-pfd-02 | Tampering | `reliefSmoothFS` uniforms | low | mitigate | all operands are engine-computed (document size, dab radius, shipped constants); no user-supplied shader text; the mix weight is rate·mask·gate with rate <= 1 and mask <= 1 |
| T-261128-pfd-03 | Denial of service | per-dab blit + draw | low | accept | one blit + one scissored draw per dab on the smoothing path only; the mask rect is the dab footprint, never the sheet; no new persistent allocation (the scratch is lazy, at most one live, and invalidated beside forgetLayer() at every full-clear (re)creation) |
| T-261128-pfd-SC | Tampering | npm/pip/cargo installs | high | mitigate | no package installs in this quick; any install would require the package-legitimacy audit and a blocking human checkpoint before proceeding |
</threat_model>

<verification>
- `pnpm --dir packages/efx-watercolor exec vitest run` — the full package suite (source pins, payload/codec contracts, determinism rows).
- `pnpm --dir packages/efx-watercolor check` and `pnpm --dir packages/efx-watercolor build`.
- `pnpm --dir app exec vitest run` and `pnpm --dir app run typecheck`.
- The probe: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd --scenario relief-blur` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs 261128-pfd --relief-blur`.
- Manual (UNCLAIMED): the seven live UAT rows in the SUMMARY.
</verification>

<success_criteria>
- Cmd + drag on the Studio canvas smooths the existing emboss and deposits nothing: no pigment, no water, no sim wake; bare paper stays exactly 0; a locally flat field is byte-identical.
- The law is a 5-tap diffusion inside a soft dab mask at a small per-dab rate; constant fields and linear ramps are fixed points; repeated passes converge; the peak never rises; no band edge at the rim.
- The smoothing scratch is never reused after a document (re)creation: both full-clear paths (`createDocument`, `restore` — a same-size restore included) null it before `disposeTargets`, and `ensureReliefScratch` re-allocates lazily; no freed framebuffer is ever blitted into.
- The flag survives record -> AQTL save/load -> reopen -> duplicate -> Roto copy -> bake, with two independent replays byte-identical and pigment-free.
- Undo/redo restore and re-apply the thickness byte-exactly over exactly the swept dab rects, with the sim asleep.
- The probe relation passes (roughness falls, mean preserved, peak non-increasing, pigment identity) and the shortcut is listed.
- Every task's verify command passes; the SUMMARY's live UAT rows are UNCLAIMED and name their surfaces.
</success_criteria>

<output>
Create `.planning/quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/261128-pfd-SUMMARY.md` when done, with the live UAT rows UNCLAIMED.
</output>
