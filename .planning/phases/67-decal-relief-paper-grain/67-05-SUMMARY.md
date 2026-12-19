---
phase: 67-decal-relief-paper-grain
plan: 05
subsystem: watercolor-decal-relief
tags: [watercolor, decal-relief, shader, webgl2, paper-tooth, adapter-seam, tdd, PROJ-13]
requires:
  - 67-01
  - 67-02
  - 67-04
provides:
  - "shaders.ts decalReliefFS: document-uv decal relief deposit mirroring 67-04's decalReliefDeposit (uHeight/uPaper, uDepth/uOpacity, glslFloat-interpolated 0.25/0.5 tooth constants, clamped c = max(0, depth·mask·(H + 0.25·(uPaper.g − 0.5))), single o0) (PROJ-13, D-04/D-05/D-07/D-09/D-11/D-23/D-26)"
  - "Engine.ts: this.programs.decalRelief registered outside the pinned twenty-three-program literal; public depositDecalRelief(raster, width, height, depth, opacity) guards depth/opacity/dims, row-flips the canvas-order raster, uploads RGBA8 LINEAR, binds units 0/1 (uPaper.tex[0]), draws ONE/ONE into this.relief full-target, disables BLEND and deletes the temp texture"
  - "engineAdapter.ts: depositDecalRelief extension seam on createAquarelleEngineAdapter behind `if (disposed || !engine) return;` — total without WebGL2 and after dispose; host EngineAdapter<P> unchanged"
  - "decalReliefEngine.test.ts + engineAdapter.test.ts decal relief describe block: source-scan and seam-totality pins"
affects:
  - 67-06
  - 67-07
actuals:
  tokens: 4602
  tasks: 2
  commits: 4
plan_head_before: 7c70e6ef29db65c791a29b98be1000f64abe51c8
plan_head_after: e3bdf2ae29ce2ee641ca305e3ef2c255015f3bdf
tech-stack:
  added: []
  patterns:
    - "GPU document-uv deposit shader: interpolate the CPU calibration constants with glslFloat (one source of truth), sample uHeight at vUv (R = Height byte linear, A = opacity mask) and the engine's own uPaper.g tooth at the same document uv, clamp c at 0, write one o0"
    - "Canvas-order raster -> GL upload: copy rows into a fresh row-flipped Uint8Array (GL texture row 0 is the canvas bottom, same law as exportCanvas/paperHeight), upload caller-owned RGBA8 LINEAR, bind units 0/1, additive ONE/ONE full-target draw, disable BLEND, deleteTexture"
    - "Concrete-adapter extension seam: add the method to the returned intersection type and object behind `if (disposed || !engine) return;` without touching the host EngineAdapter<P> interface"
key-files:
  created:
    - packages/efx-watercolor/src/playground/decalReliefEngine.test.ts
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
key-decisions:
  - "decalReliefFS interpolates DECAL_RELIEF_TOOTH_WEIGHT (0.25) and DECAL_RELIEF_PAPER_HEIGHT_MID (0.5) from decalRelief.ts via glslFloat — one calibration source shared with the 67-04 CPU law; the raw template pins the interpolation expressions and the rendered export pins the numeric 0.25 / 0.5 literals."
  - "depositDecalRelief returns before any GL work on non-finite or <= 0 depth/opacity and on a raster whose width/height/length does not match the document (depth 0 = exact neutral, D-26; T-67-13); opacity clamps to 0..1 at upload and depth stays the uniform."
  - "The canvas-order raster is copied into a row-flipped Uint8Array (GL texture row 0 is the canvas bottom) and the caller-owned texture is deleted right after the draw; BLEND is disabled after the ONE/ONE draw; the deposit touches this.relief only (no touch, no pigment, no water, no rect)."
  - "The adapter seam is an extension on createAquarelleEngineAdapter only (guard `if (disposed || !engine) return;`), keeping the host EngineAdapter<P> interface untouched (T-67-14)."
patterns-established:
  - "GPU decal relief deposit: sample the placement raster at document uv (not a footprint), add the document-uv paper tooth, clamp at 0, deposit additively ONE/ONE into this.relief; depth 0 exact neutral."
  - "Pinned-literal escape hatch: register new programs on this.programs outside the pinned twenty-three-program literal (same rule as the Phase 64/261125 extension registrations)."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "decalReliefFS GPU deposit shader: document-uv uHeight/uPaper sampling, glslFloat-interpolated 0.25/0.5 tooth constants, clamped c body, single o0, no footprint uniforms, exported between reliefFS and advectVelocityFS; shaders.ts imports the constants from decalRelief.ts"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#decalReliefFS (Phase 67 / PROJ-13) > declares the document-uv deposit uniforms, interpolated tooth constants and the clamped deposit body"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#decalReliefFS (Phase 67 / PROJ-13) > has one output location and no footprint or brush-tip uniforms"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#decalReliefFS (Phase 67 / PROJ-13) > interpolates the 67-04 tooth constants from decalRelief.ts"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#decalReliefFS (Phase 67 / PROJ-13) > exports decalReliefFS immediately after reliefFS and before advectVelocityFS"
        status: pass
    human_judgment: false
  - id: D2
    description: "Engine.decalRelief program registered outside the pinned twenty-three-program literal + Engine.depositDecalRelief: depth/opacity/dimension guards, row-flipped RGBA8 LINEAR upload, uHeight/uPaper/uDepth/clamped uOpacity uniforms, additive ONE/ONE full-target draw into this.relief, BLEND disable and texture deletion in order; no touch, no pigment, no rect"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine decalRelief program registration (Phase 67 / PROJ-13) > registers the program outside the pinned twenty-three-program literal"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > guards depth, opacity and raster dimensions before GL work"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > row-flips the canvas-order raster into a raw RGBA8 LINEAR upload"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > binds uHeight, uPaper, uDepth and clamped uOpacity"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > draws additively ONE/ONE into this.relief, disables BLEND and deletes the texture in order"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/decalReliefEngine.test.ts#Engine.depositDecalRelief (Phase 67 / PROJ-13) > touches only this.relief — no touch, no pigment, and a full-target draw with no rect"
        status: pass
    human_judgment: false
  - id: D3
    description: "createAquarelleEngineAdapter depositDecalRelief extension seam: forwards to engine.depositDecalRelief behind the disposed/!engine guard, total without a WebGL2 engine and after dispose(); host EngineAdapter<P> interface untouched"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/adapter/engineAdapter.test.ts#decal relief deposit seam (Phase 67 / PROJ-13) > exposes depositDecalRelief, total even without a WebGL2 engine and after dispose"
        status: pass
    human_judgment: false
duration: 3 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 05: Decal Relief Deposit Shader and Adapter Seam Summary

**GPU decal relief deposit: `decalReliefFS` document-uv shader interpolating the 67-04 tooth constants, `Engine.depositDecalRelief` row-flipped RGBA8 additive deposit into `this.relief`, and the total `depositDecalRelief` adapter extension seam**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-19T11:05:29Z
- **Completed:** 2026-12-19T11:08:01Z
- **Tasks:** 2
- **Files modified:** 5 (1 created, 4 modified)

## Accomplishments
- `packages/efx-watercolor/src/playground/shaders.ts`: imports `{ DECAL_RELIEF_PAPER_HEIGHT_MID, DECAL_RELIEF_TOOTH_WEIGHT }` from `./decalRelief` and exports `decalReliefFS` immediately after `reliefFS` and before `advectVelocityFS` — `${HEADER}`, `layout(location=0) out vec4 o0;`, `uniform sampler2D uHeight, uPaper;`, `uniform float uDepth, uOpacity;`, the two `glslFloat`-interpolated `const float` declarations, `vec4 t = texture(uHeight, vUv);`, `float mask = t.a * uOpacity;`, the clamped `float c = max(0.0, uDepth * mask * (t.r + DECAL_RELIEF_TOOTH_WEIGHT * (texture(uPaper, vUv).g - DECAL_RELIEF_PAPER_HEIGHT_MID)));` and `o0 = vec4(c);` — the GPU mirror of 67-04's `decalReliefDeposit`.
- `packages/efx-watercolor/src/playground/Engine.ts`: `this.programs.decalRelief = this.g.program(S.decalReliefFS);` registered in the extension block outside the pinned twenty-three-program literal; `depositDecalRelief(raster, width, height, depth, opacity)` placed right after `paperHeight(...)` — guards depth/opacity/dimensions first, row-flips the canvas-order raster into a fresh `Uint8Array`, uploads `g.texture(width, height, RGBA8, flipped, gl.LINEAR)`, binds `uHeight` at unit 0 and `this.paper.tex[0]` at unit 1, sets `uDepth` and `clamp01(uOpacity)`, draws additively `ONE/ONE` into `this.relief` full-target, disables BLEND and deletes the temporary texture.
- `packages/efx-watercolor/src/adapter/engineAdapter.ts`: `depositDecalRelief(raster, width, height, depth, opacity): void` added to the returned intersection type and object (near `resetSheet`) behind `if (disposed || !engine) return;` forwarding to `engine.depositDecalRelief(...)` — the host `EngineAdapter<P>` interface is untouched.
- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts`: source-scan pins for the shader literals, interpolated constants, single output/no footprint, import line, registration outside the literal and every deposit method statement plus blend ordering; `engineAdapter.test.ts` gains the `decal relief deposit seam (Phase 67 / PROJ-13)` totality block.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Add failing test for decal relief deposit program** - `abcf23c4d` (test)
2. **Task 1 (GREEN): Implement decal relief deposit shader and engine deposit** - `1ca9c7145` (feat)
3. **Task 2 (RED): Add failing test for decal relief deposit adapter seam** - `79400964c` (test)
4. **Task 2 (GREEN): Expose depositDecalRelief adapter extension seam** - `e3bdf2ae2` (feat)

**Plan metadata:** final `docs(67-05)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts` - source-scan pins for `decalReliefFS`, the `decalRelief` program registration, and `Engine.depositDecalRelief` guards/row-flip/upload/uniforms/blend ordering
- `packages/efx-watercolor/src/playground/shaders.ts` - `decalReliefFS` document-uv decal relief deposit shader and the `./decalRelief` constant import
- `packages/efx-watercolor/src/playground/Engine.ts` - `this.programs.decalRelief` (outside the pinned literal) and public `depositDecalRelief`
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` - `depositDecalRelief` extension seam on the concrete adapter
- `packages/efx-watercolor/src/adapter/engineAdapter.test.ts` - seam totality describe block (function, no-throw without WebGL2, no-throw after dispose)

## Decisions Made

- `decalReliefFS` interpolates `DECAL_RELIEF_TOOTH_WEIGHT` (0.25) and `DECAL_RELIEF_PAPER_HEIGHT_MID` (0.5) from `decalRelief.ts` via `glslFloat` — one calibration source shared with the 67-04 CPU law; the raw template pins the interpolation expressions and the rendered export pins the numeric 0.25 / 0.5 literals.
- `depositDecalRelief` returns before any GL work on non-finite or <= 0 depth/opacity and on a raster whose width/height/length does not match the document (depth 0 = exact neutral, D-26; T-67-13); opacity clamps to 0..1 at upload and depth stays the uniform.
- The canvas-order raster is copied into a row-flipped `Uint8Array` (GL texture row 0 is the canvas bottom) and the caller-owned texture is deleted right after the draw; BLEND is disabled after the ONE/ONE draw; the deposit touches `this.relief` only (no touch, no pigment, no water, no rect).
- The adapter seam is an extension on `createAquarelleEngineAdapter` only (guard `if (disposed || !engine) return;`), keeping the host `EngineAdapter<P>` interface untouched (T-67-14).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The RED evidence classifier rejected pnpm's trailing `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` footer as non-TAP data, so both RED runs were captured with the package's `./node_modules/.bin/vitest run ... --reporter=tap` directly to obtain a clean TAP report (recorded verbatim as the `command` in the evidence records). Both records verified `RED_EVIDENCE_OK`.
- The first Task 1 GREEN assertion checked `const float DECAL_RELIEF_TOOTH_WEIGHT = 0.25;` against the raw `shaders.ts` template, which legally holds `${glslFloat(DECAL_RELIEF_TOOTH_WEIGHT)}`; the GREEN commit split the pin: the raw template asserts the interpolation expressions and the imported rendered `decalReliefFS` asserts `= 0.25;` / `= 0.5;` (no pin loosened).
- Existing pins stayed green unchanged: `relief.test.ts` (29) and `scattering.test.ts` (67) passed, and the pinned twenty-three-program literal slice contains no `decalRelief`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's GPU half is complete: `decalReliefFS`, `Engine.depositDecalRelief`, `this.programs.decalRelief`, and the `depositDecalRelief` adapter seam are in place and pinned.
- 67-06 wires the production path: bake seam + controller Height loader + per-placement deposit through the adapter seam before capture, using 67-04's placement raster.
- 67-07 retrofits the shared thickness-gated paper-tooth factor `toothGate(aboveComposite(...))` into both the brush and decal tooth terms.
- No blockers; no dependencies added.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `abcf23c4d` (`test(67-05): add failing test for decal relief deposit program`) — target `decalReliefEngine.test.ts > decalReliefFS (Phase 67 / PROJ-13) > declares the document-uv deposit uniforms, interpolated tooth constants and the clamped deposit body` failed on planned assertions (`shader decalReliefFS not declared: expected -1 to be greater than or equal to 0`; the named import resolved to undefined); 10 collected, 0 passed, 10 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-05/red-task1.json`, raw `.gsd/tdd-evidence/67-05/red-task1.raw`).
- **Task 1 GREEN:** `1ca9c7145` — descends from RED; Task 1 verify command exits 0: 106 passed (10 decalReliefEngine + 29 relief + 67 scattering), watercolor `check` exit 0.
- **Task 2 RED:** `79400964c` (`test(67-05): add failing test for decal relief deposit adapter seam`) — target `engineAdapter.test.ts > decal relief deposit seam (Phase 67 / PROJ-13) > exposes depositDecalRelief, total even without a WebGL2 engine and after dispose` failed (`expected 'undefined' to be 'function'` / Object.is equality); 57 collected, 48 passed, 1 failed (8 skipped pre-existing GPU rows); verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-05/red-task2.json`, raw `.gsd/tdd-evidence/67-05/red-task2.raw`).
- **Task 2 GREEN:** `e3bdf2ae2` — descends from RED; Task 2 verify command exits 0: adapter tests 49 passed | 8 skipped (57), watercolor `check` exit 0, tsup build success.
- **Semantic assessment:** every RED failure was an assertion inside the named target test against the missing shader/engine/adapter artifacts (missing `decalReliefFS` export, missing anchors, `depositDecalRelief` undefined); no import, syntax, fixture or load fault, no unrelated failure; the Task 1 GREEN split only moved the numeric-literal check to the rendered export while keeping the raw interpolation pinned — no existing assertion was loosened.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk: `.planning/phases/67-decal-relief-paper-grain/67-05-SUMMARY.md`
- All 5 files found on disk: `packages/efx-watercolor/src/playground/shaders.ts`, `packages/efx-watercolor/src/playground/Engine.ts`, `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts`, `packages/efx-watercolor/src/adapter/engineAdapter.ts`, `packages/efx-watercolor/src/adapter/engineAdapter.test.ts`
- All 4 task commits found in HEAD ancestry: `abcf23c4d`, `1ca9c7145`, `79400964c`, `e3bdf2ae2`
