---
phase: 261220-ibm
plan: 01
subsystem: paint-engine
tags: [emboss, surface-marker, rg16f, shader, gl, probe, medium-engine, solid-bristle, skill-docs]

# Dependency graph
requires:
  - phase: 67
    provides: display surface shader family (displaySurfaceFS / displaySurfaceLayerFS), emboss block, decal normal budget pin
  - phase: 261220-gs6
    provides: thickness-gated paper tooth law (reliefTooth / toothVisibility)
provides:
  - "Per-stroke Emboss: RG16F surface marker (R = union law weight, G = gain-weighted numerator written at paint time from the stroke's own gain) and per-texel solidAmp = G / max(R, 1e-5) applied once in the display"
  - "Live layer arm unions the open stroke's gain via uSolidLiveGain; merge pass 4 writes the same RG union via uMarkerGain; uSolidGain deleted"
  - "solid-emboss-pair headless probe scene proving per-stroke amplitude, box-digest invariance, replay determinism, layer parity"
  - "Skill docs + MediumSettingsPanel comment describe the per-stroke RG marker law"
affects: [67, efx-paint-emboss-light, efx-paint-solid-bristle, medium-engine-probe]

# Actuals (#2632) — chars/4 over the realized diff (same scale as the plan's estimate.tokens 40000)
actuals:
  tokens: 28351
  tasks: 3
  commits: 3
commits: 3
plan_head_before: eecca6f167b45d5234623821ef417c2c981cedad
plan_head_after: 138927a6b8203b3ca6b9e1b03b67b15a181f5af6

tech-stack:
  added: []
  patterns:
    - "RG16F two-lane surface marker (R union law weight, G gain-weighted numerator) — per-stroke amplitude stored at paint time"
    - "Float uniform gain binds (uMarkerGain / uSolidLiveGain) instead of a 17th sampler"
    - "Canonical parity digest for half-float blended G lane (raw R bits + quantized G/R)"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/gl.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/lastTouch.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx

key-decisions:
  - "Surface marker is RG16F (HALF_FLOAT_RG, NEAREST): R carries the union law weight, G the gain-weighted numerator — the stroke's Emboss row is baked at paint time, so committed strokes keep their own amplitude"
  - "surfaceGain() = clamp(engine emboss 0..1) / SOLID_EMBOSS_REFERENCE (0.02) rides the float uniform uMarkerGain (bristleMarkerFS, fallback, merge pass 4) and uSolidLiveGain (drawDisplay layer arm) — no new sampler, 16-unit budget intact"
  - "Display computes solidAmp = solidK.y / max(solidM, 1e-5) (layer arm unions the live gain) and applies it ONCE via solidPaint(thickness, amp) / solidSurf(thickness, tooth, amp) across study block, hue tint gate, paper tint and glint; gain 0 renders the flat study shade"
  - "solid-emboss-pair defaults to a 512 sheet when --size is absent (three 120 px rows at 256 would let the settle-grown active rect reach the neighbouring box)"
  - "Layer parity digest is canonical: raw R half bits byte-identical, G/R quantized to 1/1000 (direct per-dab half-float blend vs single-pass layer write can never be raw-byte equal in G)"

patterns-established:
  - "Per-stroke amplitude lives in the RG16F marker's G lane; the live layer arm and merge pass 4 write the same union formula"
  - "Probe parity checks against half-float blended lanes use a canonical digest (R raw + quantized ratio) rather than raw bytes"

requirements-completed: [ibm-01, ibm-02, ibm-03, ibm-04]

coverage:
  - id: D1
    description: "Per-stroke Emboss: RG16F surface marker (R law weight, G gain-weighted numerator), per-texel solidAmp, uMarkerGain / uSolidLiveGain binds, surfaceGain(), 2-channel readHalf; uSolidGain deleted"
    requirement: ibm-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/relief.test.ts src/playground/coverageLifecycle.test.ts src/playground/scattering.test.ts src/playground/lastTouch.test.ts src/playground/decalNormal.test.ts"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair + assertion script (solid-emboss-pair assertions OK)"
        status: pass
    human_judgment: false
  - id: D2
    description: "solid-emboss-pair probe scene (rows Emboss 4/2/0) proving per-stroke amplitude, box-digest invariance across row switches and replay, layer-arm parity; run.mjs / compare.mjs / harness.test.ts registration pins"
    requirement: ibm-03
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair; /tmp/medium-engine/solid-emboss-pair.json verdict MEDIUM-ENGINE CAPTURED"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts (236 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Skill docs (efx-paint-emboss-light, efx-paint-solid-bristle + references) and MediumSettingsPanel comment describe the per-stroke RG marker law; uSolidGain wording removed; ONE-law note; signed dig untouched; 16-unit budget 11/15/12/16; neutral-identity baseline gate PASS"
    requirement: ibm-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (66 files, 1614 passed | 8 skipped) + pnpm --dir app exec tsc --noEmit + neutral-identity run + compare.mjs PASS"
        status: pass
    human_judgment: false
  - id: D4
    description: "Live Studio UAT — live/committed/re-render look of per-stroke Emboss (live Edge stroke shows its own response, committed strokes keep their amplitude across row switches, re-render equals live, Emboss 0 stays flat, signed dig untouched, 16-unit GPU boots)"
    verification: []
    human_judgment: true
    rationale: "Artist live visual UAT rows are user-side and pending — automation (headless probe, unit pins, screen evidence) cannot judge the visible look or real-GPU boot; never claimed complete by the executor"

duration: 30min
completed: 2026-12-20
status: complete
---

# Phase 261220-ibm Plan 01: Per-stroke Emboss via RG16F surface marker

**Solid Bristle strokes now carry their own Emboss amplitude in an RG16F surface marker (R = union law weight, G = gain-weighted numerator written at paint time); the display derives `solidAmp = G / max(R, 1e-5)` per texel and applies it once, the live layer arm unions the live gain via `uSolidLiveGain`, merge pass 4 writes the same union via `uMarkerGain`, and `uSolidGain` is deleted — proven by the new `solid-emboss-pair` probe scene.**

## Performance

- **Duration:** 30 min
- **Started:** 2026-12-20T12:56:04Z (ledger written 13:56:04 +0100)
- **Completed:** 2026-12-20T13:26:28Z (final task commit 14:26:28 +0100)
- **Tasks:** 3/3
- **Files modified:** 20 (632 insertions / 208 deletions); 1 planning artifact added (this SUMMARY)

## Accomplishments

- **Task 1 — per-stroke Emboss engine law** (`96e3d18d9`):
  - `gl.ts`: `readHalf(fb, w, h, channels: 1 | 2 | 4, rect?)` widened (per-channel copy) so the RG marker reads both lanes; 1-channel reads untouched.
  - `shaders.ts`: `bristleMarkerFS` writes `o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);` (union blend per dab); merge pass 4 `strokeLayerMarkerFS` writes `vec2 m = texture(uMarkerS, uv).xy; float law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0); float w = 1.0 - (1.0 - m.x) * (1.0 - law); o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, 0.0, 0.0);`; `surfaceUniforms` declares `uMarkerGain` on both marker shaders and `uSolidLiveGain` inside the layer arm (`displaySurfaceLayerFS` only, beside `uSolidLive`); `uSolidGain` deleted. `surfaceWeight` emits `vec2 solidK = texture(uMarker, uv).xy;`, `float solidM = ${layer ? '1.0 - (1.0 - solidK.x) * (1.0 - solidL)' : 'solidK.x'};` and `float solidAmp = ${layer ? '(solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL)' : 'solidK.y'} / max(solidM, 1e-5);` with `solidW = solidM`. The amplitude is applied ONCE per texel: `solidPaint(float thickness, float amp)` / `solidSurf(float thickness, float tooth, float amp)` take `amp` (8 solidSurf taps + center + gsum = 10 `, solidAmp)` sites per display variant), the hue tint gate is `solidAmp > 0.0`, paper tint and glint multiply by `solidAmp`.
  - `Engine.ts`: `private surfaceGain(): number { return Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE; }`; bound at four sites — bristle ink stamp `m.u.uMarkerGain` (5843), layer fallback `law.u.uMarkerGain` (6033), merge pass 4 `k.u.uMarkerGain` (1766), drawDisplay `p.u.uSolidLiveGain` when `layerLive` (6601). Marker target allocates as `HALF_FLOAT_RG` NEAREST ping-pong pair; capture reads 2 channels, upload uses `gl.RG`; pool-0 layer literal extended with the RG format.
  - `bristles.ts` comments updated (`SOLID_EMBOSS_REFERENCE` = 0.02 stays the reference).
  - Tests updated: `solidMarker.test.ts` (RG16F two-lane marker, solidAmp literals, 10 `, solidAmp)` per variant, four `this.surfaceGain()` binds, `uSolidGain` gone, budget pins 11/15/12/16 intact via `decalNormal.test.ts`), `solidTuning.test.ts`, `relief.test.ts`, `coverageLifecycle.test.ts`, `scattering.test.ts`, `lastTouch.test.ts`.
  - Guardrails verified: signed emboss dig sites (Engine 4486/4550 `SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`) and `reliefDig` / `bristleReliefErode` untouched; `SOLID_EMBOSS_REFERENCE` lines in Engine = 4 (import, 4486, 4550, surfaceGain body); no new sampler.
- **Task 2 — `solid-emboss-pair` probe scene** (`52334dd36`):
  - `probe.ts`: three 120 px Solid Bristle rows on one sheet — Emboss rows 4 / 2 / 0 (`engine.params.emboss` 0.0004 / 0.0002 / 0) — each in its own box (x 0.05..0.95, y ±0.1). Reads marker amplitude stats per row (`paintedTexels`, `ampCounted`, `ampMean`, `ampMin`, `ampMax`, `gMax`), box digests after every stroke, after row switches to 0.5 and 0, and on a fresh-sheet replay; then the layer arm (edgeFade 45): live vs committed screen digests + pair diff (evidence only), canonical marker parity digest, box digests, commit and switch.
  - `digestMarker(engine, sheet, rect, parity?)` reads `channels: 2` (pins preserved); `parity = true` hashes raw R half bits + `Math.round((g / r) * 1000)` for r > 0.05 else 0.
  - `run.mjs`: scene registered (usage/chain/invalid-list); scenario default `size = 512` when `--size` is absent for `solid-emboss-pair`.
  - `compare.mjs`: bristle predicate includes the new scene.
  - `harness.test.ts`: registration pins (chain tail, usage, loop list, digestMarker README pin, spread-list pin, new describe block) — 236 passed.
- **Task 3 — docs / comment / full gate matrix** (`138927a6b`):
  - `.claude/skills/efx-paint-solid-bristle/references/surface-law.md`, `shared-engine.md`, `seams-and-files.md`, `SKILL.md` and `.claude/skills/efx-paint-emboss-light/SKILL.md` rewritten to the per-stroke RG16F marker law (`uMarkerGain`, `uSolidLiveGain`, `solidAmp`, fixed `SOLID_EMBOSS_REFERENCE`, shared engine still exactly EIGHT `isSurfaceBristleResponse` sites, budget 11/15/12/16 unchanged, signed dig untouched).
  - `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` line 21 comment: `beside uSolidGain` → `beside the per-stroke Emboss surface-marker law`.
  - Pin checks after rewrite: `uSolidGain` in `.claude/skills` = 0, `app/src` = 0, package+app = 1 (`expectNotContains(ENGINE, 'uSolidGain')` in solidMarker.test.ts).
  - Dist rebuilt (`pnpm --dir packages/efx-watercolor build`), full package + app suites and typechecks run (results below).

## Task Commits

Each task was committed atomically:

1. **Task 1: Per-stroke Emboss end-to-end — RG16F surface marker, per-texel solidAmp, uSolidLiveGain and uMarkerGain binds** - `96e3d18d9` (feat)
2. **Task 2: solid-emboss-pair probe scene — per-stroke amplitude readback** - `52334dd36` (feat)
3. **Task 3: Skill docs ONE-law rewrite + MediumSettingsPanel comment, dist rebuild, full gate matrix** - `138927a6b` (docs)

**Plan metadata:** not committed here — the orchestrator handles the docs-artifact commit (Step 8).

Measured from the plan ledger (`$(git rev-parse --git-dir)/gsd-plan-head-before-261220-ibm-01` = `eecca6f167b45d5234623821ef417c2c981cedad`): `commits: 3`, HEAD after = `138927a6b8203b3ca6b9e1b03b67b15a181f5af6`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/gl.ts` — `readHalf` widened to `channels: 1 | 2 | 4` with per-channel copy (2-channel marker read)
- `packages/efx-watercolor/src/playground/shaders.ts` — RG16F marker writes (`bristleMarkerFS`, `strokeLayerMarkerFS`), `uMarkerGain` / `uSolidLiveGain` uniforms, `uSolidGain` deleted, `surfaceWeight` solidAmp formula, amp-parameter `solidPaint`/`solidSurf`, study block / hueTint / paperTint / glint on `solidAmp`, export docs
- `packages/efx-watercolor/src/playground/Engine.ts` — `surfaceGain()`, 4 gain binds, RG marker alloc/capture/upload, comment rewrites
- `packages/efx-watercolor/src/playground/bristles.ts` — `SOLID_EMBOSS_REFERENCE` reference comments
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — RG16F two-lane pins, solidAmp literals, 10 call sites, 4 binds, `uSolidGain` gone
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` — token updates
- `packages/efx-watercolor/src/playground/relief.test.ts` — token updates
- `packages/efx-watercolor/src/playground/coverageLifecycle.test.ts` — marker lifecycle 2-channel pins
- `packages/efx-watercolor/src/playground/scattering.test.ts` — token updates
- `packages/efx-watercolor/src/playground/lastTouch.test.ts` — token updates
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `solid-emboss-pair` scene, `digestMarker(..., parity)` canonical digest, capture fields
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — scene registration, default 512 sheet for the scene
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — bristle predicate includes the scene
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — registration pins + new describe block
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — per-stroke amplitude description, keywords, new paragraph
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — router row wording
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — RG16F marker law + per-stroke Emboss paragraph
- `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` — per-texel RG16F marker / per-stroke Emboss wording, EIGHT sites intact
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — shaders/Engine concern list updated
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` — comment only (line 21)

## Decisions Made

- **RG16F marker as the per-stroke amplitude store**: the Emboss row at paint time becomes `uMarkerGain = surfaceGain()` written into G beside the union law weight R; committed strokes need no re-read of the live slider. `surfaceGain()` clamps negative engine emboss to 0 (`Math.max(0, Math.min(1, emboss)) / SOLID_EMBOSS_REFERENCE`).
- **ONE application law**: `solidAmp` is applied once per texel via the `amp` parameters of `solidPaint`/`solidSurf` and the hueTint gate / paperTint / glint multipliers; at gain 0 (G = 0) `solidAmp` = 0 and the study block returns `neutralShade` (flat study shade), byte-identical neutral.
- **No new sampler**: both gains are float uniforms — display sampler counts stay displayFS 11 / displayLayerFS 15 / displaySurfaceFS 12 / displaySurfaceLayerFS 16 (`decalNormal.test.ts` untouched).
- **Signed dig left alone**: `reliefDig` / `bristleReliefErode` and the `SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN` dig sites keep their own emboss timing and negative clamp.
- **Probe canonical parity digest**: direct stamps accumulate G through half-float `(ONE, ONE_MINUS_SRC_ALPHA)` blending per dab while the layer arm writes `gain · law` in one pass, so raw G bytes can never match; parity hashes raw R bits (byte-identical) plus `round(1000 · G / R)`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `texture(uMarker, uv).x` source pin EXPECT==0 is unattainable**
- **Found during:** Task 1
- **Issue:** The plan's own required replacement `vec2 solidK = texture(uMarker, uv).xy;` contains the literal substring `texture(uMarker, uv).x`, so a grep count of that token can never be 0 once the required line is in place. After Task 1 the count is 2: shaders.ts:3461 (`vec2 solidK = texture(uMarker, uv).xy;`) and solidMarker.test.ts:265 (the pin itself). No single-lane `.x` read of `uMarker` remains in any shader.
- **Fix:** Kept the plan-literal `vec2 solidK = texture(uMarker, uv).xy;` and documented the pin impossibility; all other Task 1 pins verified at their expected counts.
- **Files modified:** `packages/efx-watercolor/src/playground/shaders.ts`, `solidMarker.test.ts`
- **Verification:** grep count = 2, both occurrences are substrings of the required `.xy` literal.
- **Committed in:** `96e3d18d9` (Task 1 commit)

**2. [Rule 3 - Blocking] `uSolidLiveGain` placed inside the `surfaceUniforms` layer arm**
- **Found during:** Task 1
- **Issue:** Plan wording "declares `uSolidLiveGain` only in the layer arm" — implemented inside `surfaceUniforms`'s inner `${layer ? ... : ''}` template (between `uSolidLive` and `uLayerLaw`), exactly the plan's insertion instruction; `uSolidLiveGain` appears 2 times in shaders.ts (declaration + layer-arm formula) and 1 time in Engine.ts, matching the plan pins. The neutral variants never declare it.
- **Fix:** No code change beyond following the plan's literal insertion point; recorded because the prose could read as a separate uniform block.
- **Files modified:** `packages/efx-watercolor/src/playground/shaders.ts`
- **Verification:** `solidMarker.test.ts` uniform-list pins (layer list includes `'uMarker', 'uSolidLive', 'uSolidLiveGain', 'uLayerLaw'`; neutral never-declares list includes `'uSolidLiveGain'`), count checks passed.
- **Committed in:** `96e3d18d9` (Task 1 commit)

**3. [Rule 3 - Blocking] Drain off-by-one left a stale active rect between rows**
- **Found during:** Task 2
- **Issue:** The engine's `isAwake()` still reads true on the tick that expires the fix timer, so `sleep()` does not run on that tick; a while-loop drain exited with the active rect still set, and the next row's stroke inherited it, advecting residual mobile ink into the neighbouring box.
- **Fix:** `drain()` in the `solid-emboss-pair` scene appends one extra `adapter.stepTick(0)` after the bounded loop (with explanatory comment) to land the sleep and clear the active rect before the next stroke.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** Row A box digest is invariant after rows B and C (`a556a436` × 6).
- **Committed in:** `52334dd36` (Task 2 commit)

**4. [Rule 3 - Blocking] Default 256 sheet geometry lets adjacent rows overlap**
- **Found during:** Task 2
- **Issue:** At the default 256 sheet the three 120 px rows sit at pitch 76.8 px while each stroke's fix-settle active rect grows to reach into the adjacent box, causing 1-LSB RGB drift in the neighbour's box digest after the later strokes.
- **Fix:** `run.mjs` sets the scenario default `size = 512` unless `--size` is explicitly given (comment added); at 512 (pitch 153.6 px) the boxes are clear.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/run.mjs`
- **Verification:** Probe runs at `sheet : 512x512`; all box chains equal (A `a556a436` × 6, B `4eeea489` × 5, C `44036521` × 4).
- **Committed in:** `52334dd36` (Task 2 commit)

**5. [Rule 1 - Bug] Raw marker digest equality impossible between direct and layer arms**
- **Found during:** Task 2
- **Issue:** Direct stamps accumulate the G lane through the half-float `(ONE, ONE_MINUS_SRC_ALPHA)` blend per dab (`G_n = half(gain·a + G_{n-1}·(1−a))`), while the layer arm writes `G = half(gain·law)` in one pass. R lanes are byte-identical; G differs by half-float ulps (direct amp 0.019989..0.020009 vs layer 0.019982..0.019999 for gain 0.02), so a raw digest can never be equal.
- **Fix:** `digestMarker` gained an optional `parity` flag hashing raw R half bits plus `Math.round((g / r) * 1000)` (0 when `r <= 0.05`); both layer parity digests are compared in canonical mode (`layerDirectMarkerDigest = layerMarkerDigest = 54547a40`), while `layerDirectAmp` vs `layerAmp` record the actual amplitude spread. The plan's `readHalf(..., 2, rect)` pin is preserved.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** Layer parity digest equal (`54547a40`); R lanes byte-identical; amp means both 0.019989 (tol 0.002).
- **Committed in:** `52334dd36` (Task 2 commit)

**6. [Rule 3 - Out of scope] Pre-existing app vitest failures in unrelated files**
- **Found during:** Task 3
- **Issue:** `projectIoFailureDialog.test.ts` (autoSave wiring pin expects 2 `reportLatchedIoFailure` calls, gets 1; `autoSave.ts` last touched by unrelated commit `6e64c966e`) and `PhysicsPaintReferenceGhost.test.ts` (8 tests, `scratchCtx.getImageData is not a function`). Pre-existing, unrelated to the quick's 6 docs/comment-only app diff.
- **Fix:** Not fixed (scope boundary) — logged to `deferred-items.md` in this phase directory; excluded from this plan's gate judgement. The app typecheck (`tsc --noEmit`) and the package suite are clean.
- **Files modified:** none
- **Verification:** App suite: 521 passed | 2 failed files; 11192 passed | 9 failed — both failing files fail identically without this plan's app change (comment only).
- **Committed in:** not applicable (out of scope)

---

**Total deviations:** 6 auto-fixed/documented (5 blocking, 1 bug, plus the out-of-scope log)
**Impact on plan:** All auto-fixes were necessary for the probe to be deterministic and for the parity assertion to be meaningful; no scope creep, no plan behavior altered. The only deviation from a plan literal is the impossible `texture(uMarker, uv).x` pin count (deviation 1).

## Gate Matrix — Commands Run and Results

| Gate | Command | Result |
| --- | --- | --- |
| Dist rebuild | `pnpm --dir packages/efx-watercolor build` | pass |
| Package typecheck | `pnpm --dir packages/efx-watercolor exec tsc --noEmit` (or `check`) | clean |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 66 files, 1614 passed, 8 skipped |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | clean |
| App suite | `pnpm --dir app exec vitest run` | 521 passed files, 11192 passed, 9 failed in 2 pre-existing unrelated files (deviation 6) |
| Neutral identity | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity --scenario neutral-identity` + `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` |
| solid-emboss-pair probe | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair` | `MEDIUM-ENGINE CAPTURED`, `sheet : 512x512` |
| solid-emboss-pair assertions | `node -e` assertion script over `/tmp/medium-engine/solid-emboss-pair.json` | `solid-emboss-pair assertions OK` |
| Probe harness | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 236 passed (236) |
| Re-verify after build | solid-emboss-pair rerun post-build | `MEDIUM-ENGINE CAPTURED 0.019989 0.009995 0 true true true true` |
| Doc pin checks | grep `uSolidGain` in `.claude/skills` / `app/src` / package+app | 0 / 0 / 1 (the `expectNotContains` pin) |

### solid-emboss-pair probe outcome

- **Verdict:** `MEDIUM-ENGINE CAPTURED`; sheet 512x512 (scenario default).
- **Per-stroke Emboss readback** (engine emboss → display amp): row A Emboss row 4 → `rowAEmboss 0.0004`, `rowAPaint { paintedTexels: 17385, ampCounted: 17385, ampMean: 0.019989, ampMin: 0.019989, ampMax: 0.020009, gMax: 0.02 }`; row B Emboss row 2 → `rowBEmboss 0.0002`, `rowBPaint { paintedTexels: 17366, ampCounted: 17365, ampMean: 0.009995, ampMin: 0.009994, ampMax: 0.010002, gMax: 0.01 }`; row C Emboss row 0 → `rowCEmboss 0`, `rowCPaint { paintedTexels: 17376, ampCounted: 17376, ampMean: 0, ampMin: 0, ampMax: 0, gMax: 0 }`. Ratio ampMean A/B ≈ 2.00. `rowAAmpAfterB === rowAAmpAfterC === rowAPaint` (semantic JSON equality).
- **Box-digest invariance across row switches (0.5 then 0) and replay:** row A `a556a436` across digest / afterB / afterC / switch / zero / replay (6×); row B `4eeea489` across digest / afterC / switch / zero / replay (5×); row C `44036521` across digest / switch / zero / replay (4×). Replay paints equal (`replayPaintA/B/C` = row paints).
- **Layer arm (edgeFade 45):** `layerEmboss 0.0004`; `layerDirectAmp === rowAPaint`; `layerAmp { paintedTexels: 17385, ampCounted: 17385, ampMean: 0.019989, ampMin: 0.019982, ampMax: 0.019999, gMax: 0.02 }`; `layerDirectMarkerDigest = layerMarkerDigest = 54547a40` (canonical parity, deviation 5); `layerCommittedBoxDigest = layerSwitchBoxDigest = ba2520fc`.
- **Screen evidence only (never asserted equal):** `liveScreenDigest a2ec1adb`, `committedScreenDigest 8036b346`, `screenPairDiffValue { differingBytes: 4456, maxAbsDelta: 59, p95AbsDelta: 14 }`.

### ONE-law note

- Emboss is per-stroke: the surface marker is RG16F — R = union law weight, G = gain-weighted numerator written at paint time with `this.surfaceGain()`; the display computes `solidAmp = G / max(R, 1e-5)` and applies it once; committed strokes keep their own response across Emboss row switches; live = committed = re-render parity (layer arm `uSolidLiveGain`, merge pass 4 `uMarkerGain`); `uSolidGain` is deleted; the signed emboss dig is untouched; the 16-texture-unit budget (11/15/12/16) is intact.

## Pending Live UAT Rows (user-side — NOT claimed complete by automation)

- **Live:** an open Edge stroke (Edge blur > 0) painted at a row different from previous strokes shows its own Emboss response live and matches the committed look after release.
- **Committed:** two Solid Bristle strokes painted at rows 4 and 2 keep their own response — selecting another Emboss row afterwards does not re-light committed strokes.
- **Re-render:** a re-render keeps each stroke's committed amplitude (the re-rendered sheet equals the live sheet) — Apply / Play / undo-redo / export.
- **Emboss 0:** a stroke painted at row 0 stays flat after the row changes; a stroke painted at row 2 stays lit when the selected row is 0.
- **Signed dig:** Cmd+drag still erodes relief with its own emboss and clamps at 0; a negative emboss never lights a surface.
- **Budget:** live Medium strokes and the surface display still boot on a 16-texture-unit GPU (sampler counts 11/15/12/16).

## Known Stubs

None — no placeholder values, no unwired data sources.

## Threat Flags

None — no new trust boundary, endpoint, file access or schema change; the plan's threat register mitigations (T-261220-ibm-01..06) are all implemented and pinned.

## Issues Encountered

- Default sheet 256 overlap, drain sleep off-by-one, and half-float G parity (see Deviations 3–5) — all resolved during Task 2 inside the probe scene/harness.
- Pre-existing app vitest failures in `projectIoFailureDialog.test.ts` and `PhysicsPaintReferenceGhost.test.ts` (Deviation 6) — out of scope, logged to `deferred-items.md`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 261220-ibm / 01 executed; all three task commits on `gsd/phase-67-decal-relief-paper-grain`; working tree clean apart from this SUMMARY (not committed here — orchestrator handles Step 8 of the quick flow).
- Pending: the live UAT rows above (artist sign-off); no code blocker.
- Deferred (out of scope): the two pre-existing app test failures in `deferred-items.md`.

---
*Phase: 261220-ibm*
*Completed: 2026-12-20*

## Self-Check: PASSED

- SUMMARY file exists: `.planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md`
- Task commits are ancestors of HEAD: `96e3d18d9`, `52334dd36`, `138927a6b`
- All 15 key source/probe/doc files listed under key-files exist in the working tree
- Measured: `commits: 3` from ledger `eecca6f167b45d5234623821ef417c2c981cedad` to `138927a6b8203b3ca6b9e1b03b67b15a181f5af6`

---

## UAT approval (2026-12-20)

**Artist UAT: APPROVED (2026-12-20)** — live Studio verification approved the
pending rows above: per-stroke Emboss on the Medium surface responses (live
open stroke, committed strokes at different Emboss rows, re-render parity,
Emboss 0, signed dig, 16-texture-unit budget boot).
