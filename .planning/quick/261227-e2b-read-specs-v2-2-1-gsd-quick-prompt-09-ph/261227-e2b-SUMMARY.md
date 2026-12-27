---
phase: 261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph
plan: 01
subsystem: paint-engine
tags: [photo-placement, blend, basePickup, basePickupActive, convertUnderlay, photoBaseBound, uPhotoBase, photoBaseRaster, setUnderlay, bake, probe, medium-engine, skill-doc]

requires:
  - phase: 261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl
    provides: "the pigment-free Medium Blend stroke (case 'blender' seam, uBlend on the carrier + three gather consumers, the per-dab dabBlend flag, the convex lerp deposit)"
  - phase: 261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl
    provides: "blendIgnoreMask (default ON) and the uBlendIgnoreMask blank-paper gate in the three gather consumers"
  - phase: 261220-f3y
    provides: "the photo display-only gate: a photo frame binds the underlay basePickup false (pigment-bearing dabs never pick the photo up) and the zero-base floor"
  - phase: 261217-h8y
    provides: "the underlay pickup law: setUnderlay / convertUnderlay / basePickupActive — the ONE base pickup selector"
provides:
  - "stroke-scoped basePickupActive(): underlayTex != null && underlayBase != null && (underlayPickup !== false || dabBlend === true); convertUnderlay() converts on every frame with an underlay texture (the f3y release/return gate is gone); photoBaseBound() = underlayTex/underlayBase present && underlayPickup === false"
  - "Blend guard widened: 'if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;'"
  - "uPhotoBase uniform (bindGather: photoBaseBound() ? 1 : 0, right after uBlendIgnoreMask) + the weighted Ignore-paint-mask-OFF blank-paper gate 'a *= smoothstep(0.55, 0.85, clamp((texture(uSnapB, vUv).a + texture(uBaseB, vUv).a * uPhotoBase * (1.0 - texture(uSnapB, vUv).a)) / uBodyFloor, 0.0, 1.0));' in the 18 gate-bearing base consumers; the smear union gate (baseUnionGate) and cover target (baseUnionTarget) keep the unweighted h8y union"
  - "adapter setUnderlay(source, basePickup?) extension seam; AquarelleBakeOptions.photoBaseRaster bound via setUnderlay(raster, false) at the placement's script position (cumulative active placements, cleared at bake start and after an ON resetSheet replay, Blend-before-placement never picks it up, missing seam fails closed with reason 'failed', absent option zero change)"
  - "app createAquarellePhotoBaseRaster over a white transmittance sheet through the shipped Phase-66 stamp pipeline; wired as photoBaseRaster in bakeAquarelleScript and bakeAquarelleEventsToFrame; one shared resolvePhotoImage closure per bake"
  - "photo-blend probe scenario (rows blendOverPhoto / pigmentControl / beforePlacement), measured thresholds, baselines/photo-blend.json recorded from run.mjs only; blender / neutral-identity / watercolor-50 baselines byte-identical"
  - "skills efx-studio-paint / efx-paint-parity-cache / efx-paint-photo-placement document the photo-base pickup law and the photoBaseRaster seam"
affects: [efx-studio-paint, efx-paint-parity-cache, efx-paint-photo-placement, medium-engine probe, app physic-paint roto bake]

actuals:
  tokens: 35621
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Stroke-scoped base pickup: ONE converted underlay base texture, ONE basePickupActive() selector branching on the per-dab flag (dabBlend); a photo base (underlayPickup === false) converts on every frame and is selected for the pigment-free Blend dab only"
    - "Graph-conditioned guard widening: a private photoBaseBound() (photo base is the only base present) widens the Blend start guard without touching the blank-sheet law"
    - "One weighted blank-paper gate helper (photoBlankGate) composed into the gather base consumers: uPhotoBase 1 reads the photo as the mask, 0 reduces the gate bit-exact to the sheet-only term"
    - "Script-position bake base binding: a cumulative active-placement map keyed per stroke event (built from the script walk), bound through the adapter's optional setUnderlay seam before the stroke's first feed, with a per-replay bound counter (cleared at start and after an ON resetSheet replay); fail closed without the seam"
    - "Paired-arm probe evidence for a pickup law: colour-position row + live-vs-bake digest equality, pigment no-pickup control (digests equal with/without photo base), before-placement control (raster never called, equals blank)"

key-files:
  created:
    - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/photo-blend.json
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-parity-cache/SKILL.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md

key-decisions:
  - "The photo placement rides the SAME underlay base pair the 261217-h8y pickup law owns: convertUnderlay() converts on every frame with an underlay texture and basePickupActive() stays the ONE selector with the pigment-free Blend dab added as a second branch (underlayPickup !== false || dabBlend === true). No new payload field, event kind, codec, schema or EngineAdapter interface member."
  - "Pigment-bearing dabs on a photo frame stay 261220-f3y byte-identical: basePickupActive() is false for them (underlayPickup === false and dabBlend !== true); the f3y pins are rewritten to the stroke-scoped law and the probe pigmentControl row asserts digest equality with and without the photo base."
  - "The Blend guard widens only through a private photoBaseBound() (underlayTex/underlayBase present && underlayPickup === false): a Blend runs on an untouched photo frame; the blank-sheet law is unchanged (blender blankInert row and baseline byte-identical)."
  - "uPhotoBase weights only the Ignore-paint-mask-OFF blank-paper gate union (cs + ba*(1-cs)) in the 18 gate-bearing base consumers; 0 on painted pickup reduces the gate bit-exact to today's sheet-only term; the smear union gate and cover target keep the unweighted h8y union."
  - "Bake seam is additive and extension-only: engineAdapter gains setUnderlay(source, basePickup?) (the host EngineAdapter interface is unchanged); AquarelleBakeOptions.photoBaseRaster is optional; a missing seam fails closed with reason 'failed' and a precondition cause; placements bind cumulatively at a placement-bearing stroke's first feed (legacy + progressive timed/fallback); a Blend before the placement has no map entry; a trailing placement never binds; a null raster skips the bind."
  - "The app base raster is the photo UNDER the sheet over a white transmittance sheet through the shipped Phase-66 stamp pipeline (all-normal: one composeStampBytes + combinePhotoUnderSheetPixels; non-normal: sequential composeSingleStamp over the running result); relief shade and occlusion stay null; fail-soft (invalid size / empty placements / unresolved image / throw -> null); both controller bake option builders share one resolvePhotoImage closure."
  - "Probe thresholds re-derived from the measured capture at ~half the measured evidence (never loosened); the blend row uses blendStrength 100 (see Deviations 2); baseline recorded from run.mjs only; blender / neutral-identity / watercolor-50 baselines byte-identical."
  - "The photo-blend probe events are built with the shipped createPhotoEvent factory and the bake's photoBaseRaster option supplies the synthetic photo canvas (the probe bake does not wire compositePhotoPlacements); the beforePlacement row proves rasterCalls 0 and digest equality with the same events baked without the option."

patterns-established:
  - "A new pickup canvas joins the underlay base pickup law by branching the ONE selector on the per-dab flag — never by forking underlay conversion or adding a second base texture path."
  - "A Blend start-guard widening gated on photoBaseBound(): the Blend wakes on an untouched photo frame while the blank-sheet law stays pinned by the unmoved blender baseline."
  - "Bake-time script-position base binding: a cumulative active-placement snapshot keyed per stroke event, bound through an extension seam before the first feed, reset by a per-replay bound counter (cleared at bake start and after an ON resetSheet replay)."
  - "Paired-arm probe evidence for a pickup law: colour-position + live-vs-bake digest parity, a pigment control with equal digests with/without the photo base, and a before-placement control with zero raster calls and digest equality to the blank bake."

requirements-completed: [e2b-01, e2b-02, e2b-03, e2b-04, e2b-05, e2b-06, e2b-07]

coverage:
  - id: D1
    description: "Live stroke-scoped base pickup selector + convert decoupling: basePickupActive() = underlayTex/underlayBase present && (underlayPickup !== false || dabBlend === true); convertUnderlay() converts on every frame with an underlay texture; f3y pins rewritten to the stroke-scoped law"
    requirement: e2b-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/underlayPickup.test.ts (selector prototype table, convert pins, f3y pins); blender.test.ts"
        status: pass
      - kind: integration
        ref: "probe photo-blend row pigmentControl (digests with/without photo base equal, a003f2a9)"
        status: pass
    human_judgment: true
    rationale: "The visible Blend-over-photo pickup and the pigment no-pickup look are the artist's live UAT — SPEC acceptance rows 1-2 APPROVED (artist) 2026-12-27."
  - id: D2
    description: "Blend guard widening via photoBaseBound() — a Blend runs on an untouched photo frame; blank sheet law unchanged"
    requirement: e2b-02
    verification:
      - kind: unit
        ref: "underlayPickup.test.ts (photoBaseBound() table); blender.test.ts (BLEND_GUARD literal + guard position); relief.test.ts Cmd-held pin"
        status: pass
    human_judgment: true
    rationale: "That the Blend stroke deposits the picked-up photo colours with the brush tip and relief over an untouched photo is SPEC acceptance row 1 APPROVED (artist) 2026-12-27."
  - id: D3
    description: "uPhotoBase uniform (bindGather, photoBaseBound() ? 1 : 0) + the uPhotoBase-weighted Ignore-paint-mask-OFF blank-paper gate in the 18 gate-bearing base consumers; smear union gate / cover target keep the unweighted h8y union; 0 reduces the gate bit-exact"
    requirement: e2b-03
    verification:
      - kind: unit
        ref: "underlayPickup.test.ts (uniform declaration pins, weighted gate literal, 18-consumer count, h8y union literals unchanged); blender.test.ts (PHOTO_BASE_BIND + neutral-gather absence)"
        status: pass
    human_judgment: true
    rationale: "The Ignore-paint-mask-OFF photo-base mask reading in the live Studio is the artist's live UAT (SPEC acceptance rows 1-3) APPROVED (artist) 2026-12-27."
  - id: D4
    description: "adapter setUnderlay seam + bake photoBaseRaster ordering / cumulative active placements / replay reset / fail-closed / legacy + progressive paths + new bake test"
    requirement: e2b-04
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts (ordering, cumulative, pre-placement, trailing, replay reset, fail-closed, throw, null, absent-option)"
        status: pass
      - kind: integration
        ref: "probe photo-blend rows blendOverPhoto (live digest == bake digest 7f5d6497) and beforePlacement (rasterCalls 0, equals blank 4bec9dc5)"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, forced re-render, bake and Play Script reproduce the same result live = committed is SPEC acceptance row 3 APPROVED (artist) 2026-12-27; the bake digest equality is already pinned automatically."
  - id: D5
    description: "app createAquarellePhotoBaseRaster over a white transmittance sheet through the shipped stamp pipeline; controller wiring in bakeAquarelleScript and bakeAquarelleEventsToFrame (shared resolvePhotoImage)"
    requirement: e2b-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts (createAquarellePhotoBaseRaster describe); physicsPaintRotoPlayScriptController.photoBake.test.ts (resolver + option wiring)"
        status: pass
      - kind: integration
        ref: "probe photo-blend bake arm supplied its raster through the same option contract (rasterCalls 1)"
        status: pass
    human_judgment: true
    rationale: "The Play Script / bake visible result with a Blend over a photo placement is SPEC acceptance row 3 APPROVED (artist) 2026-12-27."
  - id: D6
    description: "photo-blend probe scenario + baselines/photo-blend.json (recorded from run.mjs only) + harness pins + neutral-identity / blender / watercolor-50 unchanged"
    requirement: e2b-06
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts (254 tests incl. the new photo-blend describe)"
        status: pass
      - kind: integration
        ref: "compare.mjs photo-blend / blender / neutral-identity / watercolor-50 PASS 12/12; baselines git-status only photo-blend.json added"
        status: pass
    human_judgment: false
  - id: D7
    description: "skill docs (3 skills) + comment-only layer-contract rewrite + full gate set green + SUMMARY.md with the 5 SPEC UAT rows PENDING"
    requirement: e2b-07
    verification:
      - kind: integration
        ref: "Task 3 automated chain (package build/check/vitest, app tsc + vitest allow-list, 4 probe compares, baselines check, cargo brush_responses/script_library, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 5 SPEC acceptance rows are the artist's live UAT and are APPROVED (artist) 2026-12-27."

duration: 36min
completed: 2026-12-27
status: complete
uat: approved
uat_approved: 2026-12-27
plan_head_before: dd2c6b29b7d311d4efe3f5ad844e224c0e80059b
plan_head_after: 2b93bc2f72114a523869cc880bb41f68ea138fae
commits: 3
---

# Phase 261227-e2b: Blend over a projected photo (SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md)

**A photo placement becomes the Blend's pickup canvas: on a photo frame the underlay base now converts on every frame and `basePickupActive()` selects it for the pigment-free Blend dab only (`dabBlend`) — pigment-bearing brushes stay byte-identical to 261220-f3y; `photoBaseBound()` widens the Blend start guard and binds `uPhotoBase` so the Ignore-paint-mask-OFF blank-paper gate counts the photo base as the mask; the bake binds an app-supplied `photoBaseRaster` through the new adapter `setUnderlay` seam at the placement's script position; the photo-blend probe proves colour position, live = committed digest parity, pigment no-pickup and Blend-before-placement with a re-recorded baseline; skills document the law.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md` (read specs v2.2.1, Quick 09).

## Performance

- **Duration:** 36 min (quick task)
- **Started:** 2026-12-27T10:36:43Z
- **Completed:** 2026-12-27T11:12:34Z
- **Tasks:** 3
- **Files changed:** 20 (18 modified, 2 created) across the 3 task commits — 4 package src/tests (Task 1), 5 app + package bake/adapter + 1 new bake test (Task 2), 9 modified + 1 baseline created (Task 3)

## The law (quick 261227-e2b)

- **§1 Stroke-scoped base pickup + convert decoupling (Task 1).** `Engine.ts`: `convertUnderlay()` converts whenever `this.underlayTex !== null` — the 261220-f3y `if (this.underlayPickup === false) { this.releaseUnderlayBase(); return; }` gate is gone. `basePickupActive()` is stroke-scoped: `this.underlayTex != null && this.underlayBase != null && (this.underlayPickup !== false || this.dabBlend === true)` — a painted underlay (`underlayPickup !== false`) is picked up by every dab as before; a photo base (`underlayPickup === false`) is picked up by the pigment-free Blend dab only (`dabBlend = s.tool === 'blender'`). A private `photoBaseBound()` = `this.underlayTex != null && this.underlayBase != null && this.underlayPickup === false` names "the only base present is a photo base". The Blend start guard is now `if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;` so a Blend runs on an untouched photo frame.
- **§2 uPhotoBase + Ignore-paint-mask-OFF weighted blank-paper gate (Task 1).** `bindGather` binds `gl.uniform1f(p.u.uPhotoBase!, this.photoBaseBound() ? 1 : 0);` right after the `uBlendIgnoreMask` bind. `shaders.ts`: `applyGatherBase` declares `uniform float uPhotoBase;` after `uBaseB`; a new `photoBlankGate` helper rewrites the gather-consumer gate literal to `a *= smoothstep(0.55, 0.85, clamp((texture(uSnapB, vUv).a + texture(uBaseB, vUv).a * uPhotoBase * (1.0 - texture(uSnapB, vUv).a)) / uBodyFloor, 0.0, 1.0));` in the 18 gate-bearing base consumers (Deposit / Cover / CoverLayer x 6 flavors). With `uPhotoBase` 0 the gate reduces bit-exact to the sheet-only term; the smear union gate (`baseUnionGate`) and cover target (`baseUnionTarget`) keep the unweighted h8y union `snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)`. Neutral gathers declare no `uPhotoBase`.
- **§3 Bake photo base seam (Task 2).** `engineAdapter.ts` exposes `setUnderlay(source, basePickup?)` as an extension seam (host `EngineAdapter` interface unchanged; `resetSheet` does not clear the underlay pair). `AquarelleBakeOptions.photoBaseRaster?: (placements) => canvas | image | null | Promise<...>` is optional. The bake builds the cumulative `photoBaseBeforeStroke` map from the event walk in script order (a photo event marks the set changed; a Dry is skipped; a stroke records only when placements changed; a Blend recorded before any placement has no entry; a trailing placement never produces one). `bindPhotoBase` runs before the placement-bearing stroke's first feed on the legacy path and per window entry on the progressive path (`setUnderlay(raster, false)`), sets the bound counter before checking null so a null raster skips without retry, clears the base at bake start (`setUnderlay(null)`), and after an ON `resetSheet` replay clears then re-binds with a fresh bound counter. An option-less bake is byte-identical; a missing seam fails closed with reason `'failed'` and a precondition cause.
- **§4 App base raster + controller wiring (Task 2).** `createAquarellePhotoBaseRaster(deps, size)` in `physicsPaintPhotoPlacementBake.ts`: invalid size -> a function that always yields null; empty placements / empty resolve -> null; a white transmittance sheet (`new Uint8Array(w*h*4).fill(255)`) stamped through the shipped Phase-66 pipeline — all-normal: one `composeStampBytes(resolved, w, h)` + `combinePhotoUnderSheetPixels(white, stampT, w, h, 'normal', presence, null, null)`; non-normal: sequential `composeSingleStamp(entry)` + `combinePhotoUnderSheetPixels(currentT, ...)` over the running result; bytes written via `createImageData` + `putImageData`; any throw -> null. Relief shade and occlusion stay null (the raster is the photo UNDER the sheet). `physicsPaintRotoPlayScriptController.ts` extracts the shared `resolvePhotoImage` closure and wires `photoBaseRaster: createAquarellePhotoBaseRaster({ resolveImage: resolvePhotoImage }, size)` in both `bakeAquarelleScript` and `bakeAquarelleEventsToFrame` beside the untouched `compositePhotoPlacements`.
- **§5 Probe + baseline (Task 3).** `probe.ts` gains the `photo-blend` scenario: a synthetic 512×512 photo canvas (white, red band x 0.2..0.36 `#cc2222`, blue band x 0.62..0.78 `#2244aa`), a pigment-free Blend stroke across both bands (size 32, blendStrength 100, dilution 50, `#2244aa`), a pigment Medium control (size 12, emboss 0) and a Blend-before-placement control. Rows: `blendOverPhoto` (live arm via `adapter.setUnderlay(photoCanvas, false)` + `renderPartialStrokes` fallback replay + the `isAwake` settle loop; bake arm with `photoBaseRaster: () => photoCanvas`; live digest == bake digest `7f5d6497`; red rect `{x0:138,x1:179,y0:236,y1:276}` colour 15352.86 / redShare 0.9996; blue rect `{x0:328,x1:369,y0:236,y1:276}` colour 105400.30 / blueShare 0.7137; far-blank rect all 0; bake ok, encodeCalls 1, rasterCalls 1, diagnostics `{path:'fallback', timelineTicks:1, simulatedTicks:3, settleTicks:2}`), `pigmentControl` (digests a003f2a9 and fields 9c30fbf4 equal with and without the photo base; rect colour 88681.79, cover 1932.67, wet 18.72), `beforePlacement` (rasterCalls 0; digest == blank 4bec9dc5 both with and without the option). Thresholds re-derived from the measured capture (table below). `run.mjs` registers the scenario (closed lists, 512 default sheet); `baselines/photo-blend.json` recorded from `run.mjs` only; `compare.mjs photo-blend` PASS 12/12.
- **§6 Layer contract comment (Task 3).** `aquarelleLayerContract.test.ts` PHOTO PICKUP GATE comment rewritten (comment only — every pinned literal and assertion untouched): the layer binds `basePickup=false`; the engine law is stroke-scoped (`basePickupActive()` selects the photo base for the pigment-free Blend dab only, `dabBlend`; pigment-bearing Medium stays 261220-f3y; the Blend guard widens through `photoBaseBound()`; `uPhotoBase` counts the photo base in the Ignore-paint-mask-OFF gate union).
- **§7 Skill docs (Task 3).** `efx-studio-paint` description keywords gain the photo-base pickup terms and the Blend entry gains the photo-base pickup paragraph (law + `photoBaseRaster` seam + probe rows); `efx-paint-parity-cache` §3 gains the stroke-scoped base pickup + bake seam paragraph; `efx-paint-photo-placement` gains the `## Blend over the photo (quick 261227-e2b)` section. Description lengths after edit: 1190 / 1315 / 1331 (under the 1536 cap).

## Task Commits

Each task was committed atomically:

1. **Task 1: Blend over a photo base — stroke-scoped base pickup, Blend guard widening, uPhotoBase blank-paper gate** - `2e52c6444` (feat) — Engine.ts, shaders.ts, blender.test.ts, underlayPickup.test.ts (+207/-58)
2. **Task 2: bake photo base — setUnderlay seam, photoBaseRaster option, app base raster + controller wiring** - `7e9b07952` (feat) — engineAdapter.ts, aquarelleBake.ts, aquarelleBake.photoBase.test.ts (new), physicsPaintPhotoPlacementBake.ts, physicsPaintPhotoPlacementBake.test.ts, physicsPaintRotoPlayScriptController.ts (+914/-13)
3. **Task 3: photo-blend probe scenario + baseline, harness pins, layer contract comment, skill docs** - `2b93bc2f7` (feat) — probe.ts, run.mjs, harness.test.ts, baselines/photo-blend.json (new), aquarelleLayerContract.test.ts, relief.test.ts, physicsPaintRotoPlayScriptController.photoBake.test.ts, 3 SKILL.md (+788/-35)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` — `basePickupActive()` stroke-scoped (`underlayPickup !== false || dabBlend === true`); new private `photoBaseBound()`; `convertUnderlay()` converts on every frame with an underlay texture (f3y release/return gate removed); Blend guard widened with `photoBaseBound()`; `bindGather` binds `uPhotoBase`.
- `packages/efx-watercolor/src/playground/shaders.ts` — `applyGatherBase` declares `uniform float uPhotoBase;`; new `photoBlankGate` helper + the weighted gate literal applied through `baseUnionGate` / `baseUnionTarget` (18 gate-bearing base consumers); smear union / cover target terms stay the unweighted h8y union.
- `packages/efx-watercolor/src/playground/underlayPickup.test.ts` — f3y describe rewritten to the stroke-scoped law; prototype selector table (painted / photo / Blend / pigment / missing texture) with `basePickupActive()` and `photoBaseBound()`; `uPhotoBase` declaration pins (base consumers only, neutral gathers absent), weighted gate literal, 18-consumer count, unchanged h8y union literals, `bindGather` bind pin; convert pins.
- `packages/efx-watercolor/src/playground/blender.test.ts` — `BLEND_GUARD` literal gains `|| this.photoBaseBound()` (+ guard position pin); `PHOTO_BASE_BIND` = `gl.uniform1f(p.u.uPhotoBase!, this.photoBaseBound() ? 1 : 0);` after the `uBlendIgnoreMask` bind; neutral gather absence.
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — `setUnderlay(source, basePickup = true)` extension seam (guarded like resetSheet; host EngineAdapter interface unchanged).
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` — `AquarelleBakeOptions.photoBaseRaster`; `photoBaseBeforeStroke` cumulative placement map; `bindPhotoBase` (per-stroke first feed, cumulative, bound counter per replay); fail-closed precondition without the `setUnderlay` seam; clear at bake start; clear + re-bind after an ON `resetSheet` replay; legacy + progressive paths.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` (new) — ordering, cumulative, pre-placement, trailing, replay reset, fail-closed, throw, null, absent-option cases (+476).
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` — `createAquarellePhotoBaseRaster(deps, size)` (white transmittance sheet, all-normal single pass / non-normal sequential, fail-soft null on invalid size / empty / no image / throw).
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts` — new `createAquarellePhotoBaseRaster` describe (white sheet identity, two normal placements collapse, non-normal sequential, unresolved / empty null, invalid size function, throw null) (+182).
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — shared `resolvePhotoImage` closure; `photoBaseRaster` option wired in `bakeAquarelleScript` and `bakeAquarelleEventsToFrame`; `compositePhotoPlacements` untouched.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts` — stale pins fixed for Task 2's import line and shared resolver (Deviation 3).
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — PHOTO PICKUP GATE comment rewritten (comment only; pinned literals untouched).
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — photo-blend scenario block, `photoBlendCapture` / `photoBlendReport`, closed-list registrations, imports (`createAquarelleBake`, `createPhotoEvent`), threshold table.
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — photo-blend usage comment, usage string, scenario guard, invalid-scenario message, 512 default sheet line.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — closed-list / usage pins updated; registerProbeTip pin (line 1850) and blender registerProbeTip pin (line 4414) updated; baselines dir list gains `photo-blend.json` (22 files); new photo-blend describe (registration literals, baseline shape, thresholds `toEqual`, blend-over-photo evidence, pigment + beforePlacement controls).
- `packages/efx-watercolor/probe/medium-engine/baselines/photo-blend.json` (new) — recorded from `run.mjs` only: `pass: true`, 3 rows, thresholds (table below), live == bake digest `7f5d6497`, pigment digest `a003f2a9` / fields `9c30fbf4`, beforePlacement digest `4bec9dc5` == blank, rasterCalls 0.
- `packages/efx-watercolor/src/playground/relief.test.ts` — stale BLEND_GUARD literal pin fixed (Deviation 3).
- `.claude/skills/efx-studio-paint/SKILL.md` — description keywords (photo placement pickup canvas, photoBaseBound, uPhotoBase, photoBaseRaster, basePickupActive); Blend entry photo-base pickup paragraph; guard sentence carries `photoBaseBound()`.
- `.claude/skills/efx-paint-parity-cache/SKILL.md` — §3 underlay paragraph gains the stroke-scoped base pickup (Blend only on a photo frame) and the bake `photoBaseRaster` seam.
- `.claude/skills/efx-paint-photo-placement/SKILL.md` — new `## Blend over the photo (quick 261227-e2b)` section (pickup canvas, bake seam, Ignore paint mask OFF counts the photo as the mask).

## Pins moved

- `underlayPickup.test.ts`: f3y describe rewritten from the underlayPickup===false display-only law to the stroke-scoped law; new prototype selector table for `basePickupActive()` / `photoBaseBound()`; `uPhotoBase` declaration pins, weighted gate literal pin, 18-consumer count, h8y union literals kept; `bindGather` bind pin.
- `blender.test.ts`: `BLEND_GUARD` literal gains `|| this.photoBaseBound()`; `PHOTO_BASE_BIND` bind pin added; neutral gathers `not.toContain('uPhotoBase')`.
- `engineAdapter.ts` / `aquarelleBake.ts`: new extension seam + option literals pinned in the new bake test.
- `run.mjs` closed lists: usage string `...|tooth-burial|blender|photo-blend]`; guard `... && scenarioRaw !== 'photo-blend'`; message inserts `"photo-blend", `; new default-sheet line `if (scenarioRaw === 'photo-blend' && sizeRaw === undefined) size = 512` beside the untouched blender line.
- `probe.ts` closed lists: registerProbeTip line `if (scenario === 'bristle-tip' || scenario === 'blender' || scenario === 'photo-blend') registerProbeTip()`; solidScene guard; readScenario guard `&& raw !== 'photo-blend'`; shared loop `if (scenario === 'photo-blend') return`; `photoBlendReport` spread in writeResult.
- `harness.test.ts`: PROBE / RUN closed-list pins; three RUN usage pins; blender description registerProbeTip pin (line 4414); line 1850 registerProbeTip pin; baselines dir list (22 files, `photo-blend.json` between `neutral-pigment.json` and `red-over-blue-50.json`); new photo-blend describe (5 tests).
- `relief.test.ts` (line 858) and `physicsPaintRotoPlayScriptController.photoBake.test.ts` — stale pins fixed (Deviation 3).

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| e2b-01 live stroke-scoped base pickup selector + convert decoupling + f3y pins rewritten | Task 1 | `underlayPickup.test.ts` selector table / convert pins; `blender.test.ts`; probe `pigmentControl` row |
| e2b-02 Blend guard widening via photoBaseBound | Task 1 | `underlayPickup.test.ts` `photoBaseBound()` table; `blender.test.ts` BLEND_GUARD; `relief.test.ts` Cmd-held pin |
| e2b-03 uPhotoBase uniform + Ignore-paint-mask-OFF weighted blank-paper gate in the 18 base consumers | Task 1 | `underlayPickup.test.ts` uniform / gate literal / count / h8y union pins; `blender.test.ts` PHOTO_BASE_BIND |
| e2b-04 adapter setUnderlay seam + bake photoBaseRaster ordering / cumulative / replay reset / fail-closed / legacy + progressive + new bake test | Task 2 | `aquarelleBake.photoBase.test.ts`; probe `blendOverPhoto` + `beforePlacement` rows |
| e2b-05 app createAquarellePhotoBaseRaster + controller wiring into both bake entry points | Task 2 | `physicsPaintPhotoPlacementBake.test.ts`; `physicsPaintRotoPlayScriptController.photoBake.test.ts` |
| e2b-06 probe photo-blend scenario + baselines/photo-blend.json + harness pins + neutral-identity / blender unchanged | Task 3 | `harness.test.ts` (254 tests); `compare.mjs photo-blend` / `blender` / `neutral-identity` / `watercolor-50` PASS; only photo-blend.json added |
| e2b-07 skill docs + layer-contract comment rewrite + full gate set + SUMMARY.md with the 5 SPEC UAT rows PENDING | Task 3 | gate table below; this file |

## Measured probe evidence (baseline) beside the chosen thresholds

Baseline echo: `gate: photo-blend`, `scenario: photo-blend`, `brush: bristle-round`, `width/height 512`, `pass: true`, `verdict: MEDIUM-ENGINE CAPTURED`, 3 rows in order `blendOverPhoto, pigmentControl, beforePlacement`; digests paper `2ef0cde0`, transparent `72bd70df`, white `97c0dc09`, pigment `44e9fa5b`, relief `6abc9dc5`; `byteLength` 1048576; `visibleAlphaSamples` 6039, worst `x=158,y=239`, `visibleAlphaMaxDelta` 0; `opaqueExportMinAlpha` 255 (surface paper).

### Rows

- **blendOverPhoto** — live digest == bake digest `7f5d6497` (`liveBakeDigestEqual: true`); red-band rect `{x0:138, x1:179, y0:236, y1:276}` colour sum 15352.862257, redShare 0.9996 (blueShare 0.0004); blue-band rect `{x0:328, x1:369, y0:236, y1:276}` colour sum 105400.302264, blueShare 0.7137 (redShare 0.2863); far-blank rect colour/relief/cover/wet all 0; bake arm `ok: true`, `encodeCalls: 1`, `rasterCalls: 1`, diagnostics `{path:'fallback', timelineTicks:1, simulatedTicks:3, skippedGapTicks:0, gapCount:0, settleTicks:2, paintSeedReplays:0}`, frame `{width:512, height:512, tick:1, eventIndex:0, strokeIndex:0, byteLength:1}`.
- **pigmentControl** — `digestsEqual: true`, `fieldsEqual: true`: with-photo and bare digests both `a003f2a9`, fields `9c30fbf4`; rect colour 88681.79041, relief 0, cover 1932.672239, wet 18.718633.
- **beforePlacement** — `sameDigest: true`, `equalsBlank: true`: blank digest `4bec9dc5`; with-option and without-option digest both `4bec9dc5`; `rasterCalls: 0`; diagnostics path `fallback`, encodeCalls 1, simulatedTicks 1, settleTicks 0.

### Thresholds: chosen value, measured value, margin

| Threshold | Chosen | Measured | Margin |
| --- | --- | --- | --- |
| fieldZeroMax | 0.000001 | 0 (far-blank rect all sums) | — |
| redBandColourMin | 7000 | 15352.862257 | 2.19x |
| blueBandColourMin | 50000 | 105400.302264 | 2.11x |
| redDominanceMin | 0.5 | 0.9996 | 2.0x |
| blueDominanceMin | 0.35 | 0.7137 | 2.04x |
| pigmentColourMin | 40000 | 88681.79041 | 2.22x |

No threshold was loosened to pass a row: each new floor sits at ~half the measured evidence (the 261227-ctf precedent).

## Gate results (Task 3 automated chain, all green)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (tsup ESM + DTS) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 75 test files passed (75); 1881 passed | 8 skipped (1889); harness.test.ts 254 tests |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| 2b app suite | full app vitest JSON + node allow-list | 11434 tests (11328 passed, 9 failed) — ONLY the two allow-listed pre-existing files: `src/lib/projectIoFailureDialog.test.ts` and `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`; node allow-list exit 0 |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (photo-blend vs baseline), exit 0; digests paper `2ef0cde0`, transparent `72bd70df`, white `97c0dc09`, pigment `44e9fa5b`, relief `6abc9dc5`; visibleAlphaSamples 6039; worst x=158,y=239; bake 2640 ms |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS 12/12 (digests paper `1a37a3b7`, transparent `29531877`, white `1ed9fa19`, pigment `86c49bbb` unchanged) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS 12/12 (paper `d2bd637a`, transparent `291d4a11`, white `6ba88334`, pigment `13b8af1d`) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS 12/12 (paper `2b4a86d7`, transparent `7f56e401`, white `bc74be59`, pigment `432f3a3f`) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | only `photo-blend.json` added |
| 4a cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 29 passed, 0 failed |
| 4b cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 30 passed, 0 failed |
| 5 skill doc greps | `grep -q photoBaseRaster` (studio-paint x3 / parity-cache x1 / photo-placement x1) + `grep -q basePickupActive` (studio-paint x2) | present; description lengths 1190 / 1315 / 1331 (< 1536 cap) |
| 6 SUMMARY | this file | exists, non-empty, contains PENDING and "does not pick the photo up" |

## Decisions Made

- The photo placement rides the SAME underlay base pair the 261217-h8y pickup law owns: `convertUnderlay()` converts on every frame with an underlay texture and `basePickupActive()` stays the ONE selector with the pigment-free Blend dab as a second branch (`underlayPickup !== false || dabBlend === true`). No new payload field, event kind, codec, schema or EngineAdapter interface member.
- Pigment-bearing dabs on a photo frame stay 261220-f3y byte-identical; the f3y pins are rewritten to the stroke-scoped law and the probe `pigmentControl` row asserts digest equality with and without the photo base.
- The Blend guard widens only through `photoBaseBound()`; the blank-sheet law is unchanged (blender `blankInert` row and baseline byte-identical).
- `uPhotoBase` weights only the Ignore-paint-mask-OFF blank-paper gate union in the 18 gate-bearing base consumers; 0 on painted pickup reduces the gate bit-exact to the sheet-only term; the smear union gate and cover target keep the unweighted h8y union.
- Bake seam is additive and extension-only: `setUnderlay(source, basePickup?)` on the adapter (host interface unchanged); a missing seam fails closed; placements bind cumulatively at a placement-bearing stroke's first feed; Blend-before-placement never picks it up; a trailing placement never binds; a null raster skips the bind.
- App base raster is the photo UNDER the sheet over a white transmittance sheet through the shipped Phase-66 stamp pipeline; relief shade and occlusion stay null; fail-soft; both controller bake builders share one `resolvePhotoImage` closure.
- Probe thresholds re-derived from the measured capture at ~half the measured evidence (never loosened); baseline recorded from `run.mjs` only; blender / neutral-identity / watercolor-50 baselines byte-identical.
- The Blend-over-photo row uses `blendStrength: 100` (see Deviations 2) — at 50 the blue band was not blue-dominant.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `convertUnderlay` slice pin follows the live code**
- **Found during:** Task 1 (plan-checker note applied before writing the test)
- **Issue:** The plan's instruction text assumed a `releaseUnderlayBase()` call in the convert path before `if (this.underlayBase === null)`. The live code has no such call in the pickup-true convert path (the old early return was removed, not replaced).
- **Fix:** The `convertUnderlay` slice pin asserts the live slice and `expectNotContains(convert, 'this.releaseUnderlayBase();')` exactly as the orchestrator's plan-checker note directed; wording deviation only, no behaviour change.
- **Files modified:** packages/efx-watercolor/src/playground/underlayPickup.test.ts
- **Committed in:** `2e52c6444` (Task 1 commit)

**2. [Rule 1 - Bug] Blend-over-photo row uses blendStrength 100 (measurement-driven)**
- **Found during:** Task 3 (first probe capture with blendStrength 50)
- **Issue:** At `blendStrength: 50` the blue-band rect measured `blueShare 0.3536` — below the blue-dominance expectation. Diagnosis: on the white gap the photo base alpha `ba = 1 - min(t)` is 0 (white → no base cover), so `liftGate` 0 → no pickup; inside the blue band the cover accumulates and caps convergence at blendWeight 0.5.
- **Fix:** The blend row (and the `beforePlacement` control, same geometry) uses `blendStrength: 100`; measured blueShare 0.7137 (threshold 0.35). The `beforePlacement` row still equals the blank digest `4bec9dc5` with `rasterCalls 0`.
- **Files modified:** packages/efx-watercolor/probe/medium-engine/probe.ts (+ baselines/photo-blend.json re-record)
- **Committed in:** `2b93bc2f7` (Task 3 commit)

**3. [Rule 1 - Bug] Stale pins fixed after Tasks 1-2 law/controller changes**
- **Found during:** Task 3 full suites (not listed in the plan's harness section)
- **Issue:** (a) `packages/efx-watercolor/src/playground/relief.test.ts` pinned the old BLEND_GUARD literal (the widened `photoBaseBound()` conjunct); (b) `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts` pinned the old import line (now also `createAquarellePhotoBaseRaster`) and the inline `resolveImage` closures (now the shared `resolvePhotoImage`); (c) `harness.test.ts` line 1850 pinned the old registerProbeTip line.
- **Fix:** Updated the three stale pins to the new literals (comment references quick 261227-e2b); no production code touched.
- **Files modified:** packages/efx-watercolor/src/playground/relief.test.ts; app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts; packages/efx-watercolor/probe/medium-engine/harness.test.ts
- **Committed in:** `2b93bc2f7` (Task 3 commit)

**4. [Rule 2 - Doc note] `photoBaseBound` stub in the ConvertHarness**
- **Found during:** Task 1 (plan-checker advisory)
- **Issue:** The ConvertHarness prototype stubs needed the new private `photoBaseBound` method beside `basePickupActive` for the prototype selector table.
- **Fix:** Added `photoBaseBound: () => boolean` to the harness interface and per-instance stubs (see `underlayPickup.test.ts` 719-720, 834-878).
- **Files modified:** packages/efx-watercolor/src/playground/underlayPickup.test.ts
- **Committed in:** `2e52c6444` (Task 1 commit)

---

**Total deviations:** 4 (3 auto-fixed Rule 1 pins/measurement, 1 Rule 2 doc note; plus the orchestrator-directed wording deviation in Deviation 1).
**Impact on plan:** No production law changed beyond the plan; the threshold table carries the measured values, the Blend row strength follows the measurement diagnosis, and the stale pins were exposed only by the Task 3 full suites and fixed minimally.

## Issues Encountered

- At `blendStrength: 50` the Blend over the synthetic photo did not make the blue band blue-dominant (blueShare 0.3536): the white gap gives `ba = 0` (white transmittance → alpha 0 → no lift gate / no pickup) and the cover accumulation caps convergence at blendWeight 0.5. Setting the blend row to `blendStrength: 100` gives blueShare 0.7137 and redShare 0.9996 (Deviations 2).
- `run.mjs` / `probe.ts` closed lists had to accept the new scenario in several places; the harness pins update caught each one.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed) and `src/lib/projectIoFailureDialog.test.ts` (1 failed) — unrelated, allow-listed in the gate check, not touched.
- Stale `baselines/red-over-blue-50.json` — not edited (pre-existing).

## Known Stubs

None — no stub, placeholder or TODO introduced; the probe rows carry real measured evidence and the skill entries describe the shipped law.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-27)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-27. Surfaces named by the rows: Studio live (Reference Paint photo placement + Blend stroke), the committed studio after close, a forced re-render, and the Play Script bake.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | A photo placed on the current key (Reference Paint) + a Blend stroke over it | the photo's colours are picked up and re-deposited — locally blended, with the brush's tip and relief; the photo stays visible outside the stroke | APPROVED |
| 2 | A Medium brush over the same photo | unchanged — the brush paints its own colour (no photo pickup; 261220-f3y) | APPROVED |
| 3 | Undo / redo, forced re-render, bake, Play Script | the same result — live = committed | APPROVED |
| 4 | A Blend stroke on plain paper / painted canvas (no photo) | unchanged — blank stays blank, the painted pickup as today | APPROVED |
| 5 | A Blend stroke recorded before the photo placement | does not pick the photo up | APPROVED |

- Live UAT status: **APPROVED** (5/5 rows) — artist live UAT 2026-12-27.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe baseline recorded, identity baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-27)

_All 5 rows above: artist APPROVED live in the Studio on 2026-12-27._

- Shipped law accepted as-is: the photo placement as the Blend's pickup canvas (stroke-scoped base pickup for the pigment-free Blend dab only; pigment-bearing brushes stay 261220-f3y), the `uPhotoBase`-weighted Ignore-paint-mask-OFF gate, the bake photo-base binding — no retune.

## Next Phase Readiness

- The Blend tool now picks up and re-deposits a photo placement's colours (pigment-free Blend dab only; pigment-bearing brushes stay 261220-f3y), live and in the bake (photo base bound at the placement's script position through the `setUnderlay` seam); the Ignore-paint-mask-OFF gate counts the photo base as the mask via `uPhotoBase`.
- Automated proof is green: package build/check/suite (75 files, 1881 passed | 8 skipped), app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares, baselines-only-photo-blend check, cargo brush_responses / script_library, skill greps.
- Open: the stale red-over-blue-50 baseline; the two pre-existing app test files.

---
*Phase: 261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph*
*Completed: 2026-12-27 — artist UAT APPROVED 2026-12-27 (5/5 rows)*

## Self-Check: PASSED

- All 21 files exist on disk (20 touched across the 3 task commits + this SUMMARY.md).
- Commits verified as ancestors of HEAD: `2e52c6444` (Task 1), `7e9b07952` (Task 2), `2b93bc2f7` (Task 3).
- Ledger measured: `plan_head_before` `dd2c6b29b7d311d4efe3f5ad844e224c0e80059b`, `plan_head_after` `2b93bc2f72114a523869cc880bb41f68ea138fae`, commits 3 (`git rev-list --count`); actuals tokens 35621 (142482 diff chars / 4).
- Coverage block: `gsd_run query uat.classify-coverage --summary ...` exit 0, valid JSON, `missing_block: false`, `errors: []`, 7 deliverables present (D1-D7).
- SUMMARY exists, non-empty, contains PENDING (5 SPEC live-UAT rows) and "does not pick the photo up".
- Full Task 3 automated chain green: package build + check + vitest (75 files, 1881 passed | 8 skipped), app tsc (exit 0), app vitest (11434 tests, 11328 passed, 9 failed — only the two allow-listed pre-existing files; one flaky 20s timeout in `src/lib/physicPaintBridge.test.ts` on the first chain attempt passed on re-run and alone), photo-blend / blender / neutral-identity / watercolor-50 compares PASS 12/12, baselines-only-photo-blend check, cargo brush_responses 29 passed / script_library 30 passed, skill greps, SUMMARY greps.
