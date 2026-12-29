---
phase: 261229-m9x-photo-spray-follow-up-uat-approved-26122
plan: 01
subsystem: paint-engine
tags: [photo-spray, photoTips, rotationJitter, opacityJitter, aquarellePhotoSprayEnabled, aquarelleColorMode, three-tab-dropdown, AQTL-v18, copyPhotoTips, PHOTO_SPRAY_DEFAULT_TEXTURE_ID, wc/default-oil-large, oil-large-mask, reference-photo-availability, probe-jitter-row, photo-tips-baseline, skill-doc]

requires:
  - phase: 261229-fu7
    provides: "the photoTips bag (count/spread/sizeJitter) + tipColors pair, the projected-dab tip loop, the shared Auto-color Photo source sampler, the photo-tips probe scenario + baseline, the 2-tab Auto-color dropdown and the 3-mode bare-R cycle"
  - phase: 261227-ikj
    provides: "colorStops (AQTL v14) + the AQTL v14..v17 writer/reader chain the v18 flags byte plugs into"
  - phase: 261228-qv5
    provides: "the Auto-color trigger click = open/close menu only law + the is-photo-reveal CSS cue order"
provides:
  - "Photo spray colour mode: aquarellePhotoSprayEnabled (session-only), AquarelleColorMode 'photo' | 'spray' | 'auto' | 'normal' (precedence reveal > spray > auto), 4-mode bare-R cycle normal -> photo reveal -> auto color -> photo spray -> normal, exclusivity (auto ON clears reveal + spray; manual pick clears all; reveal clears spray only, never writes stored Auto-color)"
  - "3-tab Auto-color dropdown (Auto color | Photo reveal | Photo spray) with the native-disabled Photo spray tab + 5-row panel (Dabs 2..8, Spread / Size jitter / Rotation jitter / Opacity jitter 0..100 %, defaults 100 %) and the is-photo-spray trigger cue; Paint-tab Photo tips group + isPhotoTipsGroupVisible + photoTipsPhotoAvailable thread deleted"
  - "photoTips optional rotationJitter + opacityJitter (0..1): payload AquarellePhotoTips + copyPhotoTips (absent stays absent) + PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'; codec fail-closed validation; normalizePhotoTips optional handling; brushBridge default dab image (bag present + surface response + no texture chip); Engine presence-gated rotation-then-opacity rng draws and tip.angle / tip.bodyAlpha on every per-tip call"
  - "aquarellePhotoTips five-field state (enabled dropped, defaults 5 / 0.5 / 0.4 / 1 / 1), compare-then-write setter, spray-gated snapshot + layer live config + press seam"
  - "Photo spray availability = painted photo placement OR frame-resolved Photo Reference (resolvePhotoReferencePlacementAt !== null); projectCanvasWidth joins the rightPanel memo deps"
  - "oil-large.mask (262144 bytes, wc/default-oil-large 'Oil Large', manifest entry appended last) + builtinBrushTips listing; bridge default dab image for chip-less Photo spray strokes"
  - "carriers via copyPhotoTips (aquarelleStrokeSelection, Roto duplicate, Play Script controller, recordState restore/getRecorded); Roto schema optional-field 0..1 finite guards; AQTL v18 (flags byte after sizeJitter: bit0 rotation, bit1 opacity, unknown bits refused; reads 3..18; version pins 18)"
  - "probe: spray default mask via page query (sprayMaskId/sprayMaskB64, registerSprayDefaultProbeMask, resolveMask guard throw), jitter row of deterministic equalities only, re-derived thresholds (2380 / 13580), re-recorded baselines/photo-tips.json, harness pins (5-entry PHOTO_TIPS_ROWS)"
  - "skill docs: references/photo-tips.md rewritten for Photo spray, efx-paint-solid-bristle SKILL.md + efx-paint-auto-color SKILL.md updated"
affects: [packages/efx-watercolor payload/codec/playground/Engine/brushBridge/brushes/probe, app aquarelleAutoColor, PhysicsPaintAutoColorButton, aquarelleRecordState, AquarelleCanvasLayer, AquarelleGlobalsPanel, PhysicsPaintRightPanel, WatercolorModuleSection, PhysicsPaintDetachedTabModal, PhysicsPaintStudio, aquarelleParamVisibility, aquarelleStrokeSelection, Roto schema/duplicate/Play Script, scriptTimelineCodec (AQTL v18), assets/brush-tips, skill docs efx-paint-solid-bristle + efx-paint-auto-color]

actuals:
  tokens: 300000
  basis: touched
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Presence-gated seeded rng: the extra draws happen ONLY when the optional field is present (rotation then opacity after the fu7 three draws) — never value-gated, so 0 is a stored value and a 3-field bag keeps the fu7 draw order byte-identical"
    - "Optional bag members carried by conditional spreads (copyPhotoTips): a 3-field bag stays 3 fields through every carrier, a 5-field bag stays 5; absent is never coerced to 0"
    - "AQTL in-pair flags byte (v18): bit0 rotation, bit1 opacity, unknown bits refused; optional f64s follow the flags then the colour count/table; version >= 18 reads the flags, v17 bodies decode with the fields absent"
    - "Session-only colour mode beside the persisted one: aquarellePhotoSprayEnabled never joins the persisted prefs (same class as Photo reveal); aquarelleColorMode() is the ONE spray authority for snapshot / live config / press seam"
    - "Probe jitter row: deterministic equalities only (digest/arm/call-count), zero wall-clock assertions; dab-image look re-baselined from run.mjs only"
    - "Default dab image via the existing Engine Brush textureId field (resolveStrokeBrush): bag present + surface response + no texture chip -> resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID); explicit chip wins; unregistered falls back to the procedural tip"

key-files:
  created:
    - app/src/assets/brush-tips/oil-large.mask
  modified:
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/assets/brush-tips/manifest.json
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "Locked exclusivity ruling implemented as planned: entering Photo reveal clears the spray signal ONLY and never writes stored Auto-color (the pinned flip law stays); entering Photo spray clears reveal and, when Auto-color is ON, turns it OFF + persists; Auto-color ON clears reveal + spray; a manual colour pick clears reveal + spray + auto; precedence reveal > spray > auto; Photo spray is session-only (never persisted); bare R cycles normal -> photo reveal -> auto color -> photo spray -> normal; default stays normal colour."
  - "Jitter draws are presence-gated (rotationJitter !== undefined / opacityJitter !== undefined) after the fu7 three draws — a 3-field bag keeps the fu7 draw order byte-identical, an absent field draws nothing and reads ?? 0, a present 0 still draws; rotation adds (u - 0.5) * 2pi * rotationJitter to the tip's dab angle; opacity multiplies the deposit opacity by 1 - opacityJitter * u via tip.bodyAlpha (bristleInk + the uCoverTarget cover uniform); every other per-tip call reads tip.angle."
  - "AQTL v18 keeps the fu7 pair presence byte and appends a flags byte (bit0 rotation, bit1 opacity, unknown bits refused) after sizeJitter, then the optional f64s rotation (101..108) / opacity (109..116), then the colour count/table; reads 3..18; v17 bodies decode with the fields absent and every version pin reads 18."
  - "The default dab image is the internal Built-in mask wc/default-oil-large ('Oil Large', 262144 bytes) derived from SPECS/v2.2.1/1_LARGE_800x800_tip.png (gen-bristle-solid-mask --rotate 0 -> app/src/assets/brush-tips/oil-large.mask, manifest entry appended LAST, listed by builtinBrushTips). resolveStrokeBrush attaches it via the existing textureId field only when the bag is present AND the brush is a surface response AND no texture chip was selected; an explicit chip wins; an unregistered mask falls back to the procedural tip (no crash)."
  - "Photo spray availability = a painted photo placement OR a frame-resolved Photo Reference (resolvePhotoReferencePlacementAt(layerId, currentFrame, projectCanvasWidth) !== null); the availability echo, snapshot gate, press seam and live config share aquarellePhotoTipsAvailable; projectCanvasWidth joins the rightPanel memo deps; placement + reference only — the background photo does not count."
  - "Deliberate clean break: an old fu7 record with a 3-field bag and no texture chip now picks up the oil-large default mask on reload — its look changes; the 3-field bag still draws in the fu7 order byte-identically (same digests for the same bag)."
  - "Probe thresholds re-derived at about half the measured capture after the dab-image look change — shares unchanged (leftRedShareMin 0.49, rightBlueShareMin 0.45), colour mines lowered to leftColourMin 2380 (measured 4774.06) and rightColourMin 13580 (measured 27169.78); the jitter row asserts deterministic equalities only (digests, both-run stability, replay digest equality, per-arm sourceCalls 545 === tipColorsLength === 5 x 109 dabs) with no wall-clock gate."
  - "Photo spray hover cue uses #c084fc (not #c4b5fd) — the retired Loop Clip purple family is forbidden by pre-existing absence pins in PhysicsPaintLoopClipRail.test.tsx.test.ts and PhysicsPaintWorkflowStrip.test.ts (Rule 1 deviation fix, see Deviations)."

patterns-established:
  - "Presence-gated seeded draw order for optional bag fields — extra rng consumption only when the field is present (never truthy-gated), keeping older bag shapes byte-identical."
  - "One colour-mode authority (aquarelleColorMode()) read by the UI, the snapshot, the layer live config and the press seam; session-only modes stay out of persisted prefs."
  - "AQTL in-pair flags byte + optional f64s before the colour table; fail-closed writer, guarded reader, older version bodies decode with fields absent."

requirements-completed: [m9x-01, m9x-02, m9x-03, m9x-04, m9x-05, m9x-06, m9x-07, m9x-08]

coverage:
  - id: D1
    description: "rotationJitter + opacityJitter payload/codec/brushBridge/Engine: presence-gated draws, tip.angle / tip.bodyAlpha, copyPhotoTips, default dab image resolution"
    requirement: m9x-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoTips.test.ts; playground/brushBridge.test.ts (default dab-image matrix); playground/enginePhotoTips.test.ts (presence-gated draws, 3-field digest unchanged)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Photo spray colour mode + 3-tab Auto-color dropdown + five-row Photo spray panel + Paint-tab group removal + is-photo-spray cue"
    requirement: m9x-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts; PhysicsPaintAutoColorButton.test.ts; AquarelleGlobalsPanel.test.ts; PhysicsPaintRightPanel.test.ts; PhysicsPaintStudio.test.ts; AquarelleParamsPanel.test.tsx; panelSplitShell.test.tsx; aquarelleParamVisibility.test.ts"
        status: pass
    human_judgment: true
    rationale: "The 3-tab dropdown, the Photo spray sliders, the R-cycle UX and the trigger cue are the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D3
    description: "App state: aquarellePhotoSprayEnabled 4-mode authority, five-field bag setter, snapshot/live-config/press seam on the spray mode, carriers + Roto schema + AQTL v18"
    requirement: m9x-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts; roto/physicsPaintRotoScriptSchema.test.ts; performance/scriptTimelineCodec.photoTips.test.ts (flags byte, offsets, refusals, v17 decode, v16 upgrade)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Reference-photo availability: aquarellePhotoTipsAvailable echoes painted placement OR frame-resolved Photo Reference; projectCanvasWidth memo dep; seam/live/snapshot share the signal"
    requirement: m9x-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts; PhysicsPaintStudio.test.ts (availability echo)"
        status: pass
    human_judgment: true
    rationale: "That a frame-resolved Photo Reference (no painted placement) enables the Photo spray tab and paints photo colours is the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D5
    description: "oil-large.mask (262144 bytes) + manifest wc/default-oil-large 'Oil Large' + builtinBrushTips listing + bridge default dab image for chip-less Photo spray strokes"
    requirement: m9x-06
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/brushBridge.test.ts; app/src/stores/builtinBrushTips.test.ts; asset gate wc -c = 262144"
        status: pass
    human_judgment: true
    rationale: "The Oil Large dab-image look on a chip-less Photo spray stroke (and an explicit chip overriding it) is the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D6
    description: "Probe: spray default mask registration via page query + jitter row (deterministic equalities only) + re-derived thresholds + re-recorded baselines/photo-tips.json + harness pins"
    requirement: m9x-07
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips + compare.mjs photo-tips (all 12 fields equal); probe/medium-engine/harness.test.ts (267 passed); blender / neutral-identity / watercolor-50 compare PASS"
        status: pass
    human_judgment: false
  - id: D7
    description: "Skill docs (references/photo-tips.md rewritten for Photo spray + both SKILL.md updated) + full gate set + SUMMARY with PENDING UAT rows"
    requirement: m9x-08
    verification:
      - kind: other
        ref: "keyword greps PASS; full gate chain PASS; this file carries the artist follow-up acceptance rows PENDING"
        status: pass
    human_judgment: false

duration: ~35min
completed: 2026-12-29
status: complete
plan_head_before: b627f7054bc457371a528a645e1fad1258fecc4d
commits: 4
plan_head_after: 86f260ed1c6fd84f75b7386456a8196a56c26738
---

# Phase 261229-m9x: Photo spray — 3rd Auto-color tab + 4-mode R cycle, rotation/opacity jitter, reference-photo availability, Oil Large default dab image

**Photo tips becomes Photo spray: third tab of the Auto-color dropdown (Auto color | Photo reveal | Photo spray) with a 4-mode bare-R cycle (normal → photo reveal → auto color → photo spray → normal), the photoTips bag gains optional rotationJitter + opacityJitter (presence-gated seeded draws, 3-field bags byte-identical), Photo spray unlocks on a painted placement OR a frame-resolved Photo Reference, and the bundled 1_LARGE cut becomes the Built-in mask wc/default-oil-large ("Oil Large") — the default dab image of a chip-less Photo spray stroke. AQTL bumps to v18 (flags byte); probe gains the jitter row and a re-recorded photo-tips baseline; blender / neutral-identity / watercolor-50 stay byte-identical.**

Contract: quick description `261229-m9x` (artist follow-up to UAT-approved 261229-fu7).

## Performance

- **Duration:** ~35 min (quick task, 3 tasks)
- **Started:** 2026-12-29T16:29:40+01:00 (plan base `b627f7054`)
- **Completed:** 2026-12-29 (17:0x +01:00)
- **Tasks:** 3/3
- **Files changed:** 56 unique files across the 3 task commits — 1 created (`oil-large.mask`), 55 modified (Task 1: 15 files; Task 2: 22; Task 3: 21; `physicsPaintStudio.css` + `PhysicsPaintAutoColorButton.test.ts` touched by Tasks 2 and 3). Plus one separate Beads-recall chore commit `86f260ed1`. SUMMARY.md left uncommitted for the orchestrator docs commit.

## Accomplishments

- **Mode rework (m9x-01, m9x-02) — Task 2.** `aquarellePhotoSprayEnabled` (session-only, never persisted) + `AquarelleColorMode = 'photo' | 'spray' | 'auto' | 'normal'` with precedence reveal > spray > auto; `cycleAquarelleColorMode` walks normal → photo reveal → auto color → photo spray → normal; exclusivity: auto ON clears reveal + spray, a manual colour pick clears reveal + spray + auto, entering reveal clears spray ONLY (never writes stored Auto-color — the pinned flip law stays). The Auto-color dropdown is a three-tab strip (Auto color | Photo reveal | Photo spray); selecting Photo spray calls `setAquarellePhotoSprayEnabled(true)`; the trigger click still only opens/closes the menu. The Photo spray panel carries five SliderStepper rows — Dabs (2..8, integer), Spread, Size jitter, Rotation jitter, Opacity jitter (0..100 %, defaults 100 %, value / 100) — all disabled when `disabled || sprayTabDisabled`; the tab is native-disabled unless tool ≠ lift, one of the 8 Medium surface responses and `aquarellePhotoTipsAvailable`. Trigger cue `is-photo-spray` (violet `#a78bfa`, hover `#c084fc`) placed after the `.is-photo-reveal` rules. Paint-tab Photo tips group, `isPhotoTipsGroupVisible` and the `photoTipsPhotoAvailable` thread deleted.
- **Jitter fields end-to-end (m9x-03, m9x-04) — Tasks 1 + 3.** `AquarellePhotoTips` gains optional `rotationJitter` + `opacityJitter` (0..1); `copyPhotoTips` preserves absent optional keys (conditional spreads — a 3-field bag stays 3 fields through every carrier); `PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'` in `toStudioStroke.ts`; codec validates the optionals fail-closed; `normalizePhotoTips` validates + clamps, a non-finite option drops the whole bag; Roto schema refuses invalid optionals at both boundaries; carriers (`aquarelleStrokeSelection`, `physicsPaintRotoDuplicateScript`, `physicsPaintRotoPlayScriptController`, recordState restore/getRecorded) copy via `copyPhotoTips`. Engine: presence-gated draws — `rotU = rotationJitter !== undefined ? rng() : 0` then `opU = opacityJitter !== undefined ? rng() : 0` after the fu7 three draws — rotation `angle + (rotU - 0.5) * 2π * (rotationJitter ?? 0)` on `tip.angle`; opacity `bristleBodyAlpha * (1 - (opacityJitter ?? 0) * opU)` on `tip.bodyAlpha` (bristleInk + the `uCoverTarget` cover uniform); every per-tip call reads `tip.angle`.
- **Reference-photo availability (m9x-05) — Task 2.** `aquarellePhotoTipsAvailable` echoes painted placement (`listPhotoObjectRows(currentFrame).length > 0`) OR a frame-resolved Photo Reference (`resolvePhotoReferencePlacementAt(layerId, currentFrame, projectCanvasWidth) !== null`); `projectCanvasWidth` joins the rightPanel memo deps; snapshot gate, layer live config and press seam all read the shared signal / `aquarelleColorMode() === 'spray'`.
- **Dab image 1_LARGE (m9x-06) — Tasks 1 + 2.** `app/src/assets/brush-tips/oil-large.mask` (exactly 262 144 bytes, derived from `SPECS/v2.2.1/1_LARGE_800x800_tip.png` via `gen-bristle-solid-mask.mjs --rotate 0`); `manifest.json` appends LAST `{ id: "wc/default-oil-large", name: "Oil Large", file: "oil-large.mask" }`; `builtinBrushTips` lists it; `resolveStrokeBrush` attaches the mask via the Engine Brush `textureId` only when the bag is present + surface response + no texture chip (`textureId` null/empty); an explicit chip wins; an unregistered mask falls back to the procedural tip.
- **AQTL v18 + carriers (m9x-04) — Task 3.** AQTL v18 (`SCRIPT_TIMELINE_BINARY_VERSION = 18`, `READ_VERSIONS` 3..18): the fu7 pair presence byte stays; a flags byte is appended after sizeJitter — bit0 rotation present, bit1 opacity present, unknown bits refused — then the optional f64 rotation (bytes 101..108) and opacity (109..116), then the colour count (117..118) and the first colour (119); without optionals the count sits at 101 and the first colour at 103. v17 bodies decode with the fields absent and re-encode as v18. Every version pin reads 18 (`scriptTimelineCodec.test.ts`, `.photo.test.ts`, `.colorStops.test.ts`, `studioScriptSnapshotCodec.test.ts` pins).
- **Probe + docs (m9x-07, m9x-08) — Task 3.** `run.mjs` reads the manifest entry `wc/default-oil-large` through the existing `readBundledTipMask` (262 144-byte guard) and passes `sprayMaskId`/`sprayMaskB64` on the photo-tips query; `probe.ts` adds `readSprayDefaultMask` + `registerSprayDefaultProbeMask` (loud throw on mismatch / refusal) before the stroke window and guards `resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID) !== null` in the scene; a `jitter` row (appended LAST) records deterministic equalities only across 7 arms; thresholds re-derived; `baselines/photo-tips.json` copied verbatim from the run; harness pins updated (`PHOTO_TIPS_ROWS = ['colourPosition','replayDigest','liveVsReplay','perf','jitter']`, `import { registerMask, resolveMask }`, the mask-transport pins, the two new `it` blocks). Skill docs: `references/photo-tips.md` rewritten for Photo spray, both SKILL.md files updated.

## Measured evidence (baseline `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json`)

512×512, brush `bristle-round`, verdict `MEDIUM-ENGINE CAPTURED`, `pass: true`, 1048576 bytes. Digests: paper `3b9d2354`, transparent `60c4867c`, white `f46dbb85`, pigment `35163704`, relief `6abc9dc5`; `visibleAlphaMaxDelta` 0 (6098 samples, worst `x=154,y=240`). Latest run: bake 6009 ms, render 31 ms. `compare.mjs photo-tips` → `RESULT: PASS — all 12 fields equal`.

### Thresholds with margins (re-derived at ~half the measured capture after the dab-image look change)

| Threshold | Value | Measured | Margin |
| --- | --- | --- | --- |
| `fieldZeroMax` | 0.000001 | far rect all sums 0 | at ceiling |
| `leftRedShareMin` | 0.49 | 0.9872 | 2.01× |
| `rightBlueShareMin` | 0.45 | 0.9095 | 2.02× |
| `leftColourMin` | 2380 | 4774.059264 | 2.01× |
| `rightColourMin` | 13580 | 27169.783069 | 2.00× |

(Pre-look-change fu7 values for reference: left colour 7149.39 at min 3500, right colour 42063.55 at min 21000; the shares were 0.9886 / 0.8991 — unchanged mins.)

### colourPosition

| Region | rect | colour sum | red | blue | redShare | blueShare |
| --- | --- | --- | --- | --- | --- | --- |
| left (u < 0.5) | 169,236 → 225,276 | 4774.059264 | 1430.61 | 18.54 | 0.9872 | 0.0128 |
| right (u > 0.5) | 287,236 → 343,276 | 27169.783069 | 114.72 | 1153.49 | 0.0905 | 0.9095 |
| far (blank) | 10,20 → 72,82 | 0 | 0 | 0 | 0 | 0 |

Photo read counts: `tipsRed` 285, `tipsBlue` 260 (545 emitted tips = 109 dabs × count 5); `sourceMinU` 0.2879, `sourceMaxU` 0.6944.

### replayDigest / liveVsReplay

- `digestA` = `digestB` = `digestC` = `7ea5362d`; `digestNoBag` = `ecffa8da` (differs); `replaysEqual` true, `directReplayEquals` true, `noBagDiffers` true; `feedCalls` 545 === `tipColorsLength` 545 (`feedCallsOk` true).
- live: `liveDigest` = `replayDigest` = `7ea5362d` (`digestsEqual` true); live right rect blueShare 0.9095; `tipColorsLength` 545 === `sourceCalls` 545 (one read per emitted tip).

### perf — per-stamp cost count 2..8 (109 dabs each; ms reported, no wall-clock gate; deterministic read count === count × dabs asserted)

| count | dabs | callCount | expectedCalls | perStampMs | ms |
| --- | --- | --- | --- | --- | --- |
| 2 | 109 | 218 | 218 | 0.9982 | 108.8 |
| 3 | 109 | 327 | 327 | 1.2972 | 141.4 |
| 4 | 109 | 436 | 436 | 1.6459 | 179.4 |
| 5 | 109 | 545 | 545 | 1.8560 | 202.3 |
| 6 | 109 | 654 | 654 | 2.1440 | 233.7 |
| 7 | 109 | 763 | 763 | 2.5450 | 277.4 |
| 8 | 109 | 872 | 872 | 2.9055 | 316.7 |

### jitter row — deterministic equalities only (7 arms, count-5 bag, 109 dabs, sourceCalls 545 every arm)

- Digests: base `7ea5362d` === colour arm; rotationJitter 1 `d2c2f1d3`; opacityJitter 1 `3bda6afa`; both (run 1 = run 2 = replay) `45ccee5e`; rotationJitter 0 = opacityJitter 0 `cb954d82`.
- Booleans all true: `baseStable`, `rotationDiffers`, `opacityDiffers`, `bothDiffers`, `bothStable`, `bothReplayEquals`, `zeroRotationDiffers`, `zeroOpacityDiffers`, `callCountsEqual`, `callsMatchLength`, `pass`; per-arm `tipColorsLength === sourceCalls === 545` and `dabs` 109.
- Arm evidence (right-band colour sum, ms): base 27169.78 / 207.8; rotationJitter 1 27816.58 / 209.7; opacityJitter 1 21811.04 / 207.1; both (run 1) 22177.62 / 205.0; both (run 2) 22177.62 / 208.5; rotationJitter 0 25555.35 / 198.9; opacityJitter 0 25555.35 / 201.5. Present 0 still draws (differs from absent/base) — the presence gate is `!== undefined`, never truthy.

## Task Commits

Each task was committed atomically (code only; docs/SUMMARY left for the orchestrator):

1. **Task 1: Package end-to-end — rotation/opacity jitter fields + presence-gated draws + oil-large default dab image** — `5e7aab600` (feat) — 15 files (+613/−97)
2. **Task 2: App — Photo spray colour mode, 3-tab Auto-color dropdown, five-field bag + oil-large default dab image** — `a73f5f62f` (feat) — 22 files (+1058/−525)
3. **Task 3: Carriers + Roto schema + AQTL v18 + probe jitter row + skill docs** — `53956247b` (feat) — 21 files (+1039/−231)

**Plan metadata:** `86f260ed1` (chore(beads): refresh 67-BEADS-RECALL generated_at — CLAUDE.md standing rule, separate commit). SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

**Measured commits:** `git rev-list --count b627f7054bc457371a528a645e1fad1258fecc4d..HEAD` = 4 (3 task commits + the Beads-recall chore) — `plan_head_before` `b627f7054bc457371a528a645e1fad1258fecc4d`, `plan_head_after` `86f260ed1c6fd84f75b7386456a8196a56c26738`.

## Gate results (Task 3 Section J automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS — build ok |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS — check ok |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 80 test files, 2137 passed \| 8 skipped, 0 failed |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS — no type errors |
| 2b app suite | full app vitest JSON + node allow-list | PASS — 11667 tests, 11561 passed, 9 failed; only the two allow-listed pre-existing files (projectIoFailureDialog.test.ts 1, PhysicsPaintReferenceGhost.test.ts 8) |
| 3a photo-tips | `run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` | PASS — `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)` |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — `RESULT: PASS — all 12 fields equal (blender vs baseline)` |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — `RESULT: PASS — all 12 fields equal (watercolor-50 vs baseline)` |
| 3e baselines scope | git check (only photo-tips.json changed) | PASS — ` M photo-tips.json` only under baselines/ |
| 4 skill doc greps | Photo spray ×3 docs; rotationJitter / opacityJitter / wc/default-oil-large in photo-tips.md | PASS |
| 5 SUMMARY | this file | exists, non-empty, artist follow-up acceptance rows PENDING |

Harness (`packages/efx-watercolor/probe/medium-engine/harness.test.ts`): 267 tests passed.

## Files Created/Modified

**Created:**
- `app/src/assets/brush-tips/oil-large.mask` — 262 144-byte built-in dab mask (wc/default-oil-large, "Oil Large")

**Package (`packages/efx-watercolor`):**
- `src/payload/toStudioStroke.ts` — optional rotationJitter/opacityJitter on AquarellePhotoTips, `copyPhotoTips`, `PHOTO_SPRAY_DEFAULT_TEXTURE_ID`, conditional copies
- `src/payload/codec.ts` — fail-closed optional-field validation + clones preserving absent keys
- `src/playground/brushes.ts` — Brush.photoTips optional members
- `src/playground/brushBridge.ts` — normalizePhotoTips optional handling; resolveStrokeBrush default dab image (bag present + surface response + no chip)
- `src/playground/Engine.ts` — presence-gated rotation-then-opacity rng draws; `tip.angle` / `tip.bodyAlpha` on every per-tip call
- `src/payload/photoTips.test.ts`, `src/playground/brushBridge.test.ts`, `src/playground/enginePhotoTips.test.ts` — new pins + tests
- `src/playground/{coverage,coverageLifecycle,edgeRidge,photoPrint,pressureThickness,relief,scattering}.test.ts` — Engine source pins moved to tip.angle / tip.bodyAlpha

**App (`app/src/components/physic-paint`):**
- `view/aquarelleAutoColor.ts` (+ test) — aquarellePhotoSprayEnabled, 4-mode aquarelleColorMode / cycleAquarelleColorMode, exclusivity, manual pick
- `view/PhysicsPaintAutoColorButton.tsx` (+ test) — 3-tab dropdown, Photo spray panel (Dabs, Spread, Size jitter, Rotation jitter, Opacity jitter), is-photo-spray cue
- `view/aquarelleRecordState.ts` (+ photoTipsRecord test) — five-field aquarellePhotoTips, spray-gated snapshot, carriers
- `engine/AquarelleCanvasLayer.tsx` — live config five-field bag on the spray mode
- `PhysicsPaintStudio.tsx` (+ test) — reference-photo availability echo (projectCanvasWidth memo dep), press seam spray gate
- `view/AquarelleGlobalsPanel.tsx` (+ test), `view/aquarelleParamVisibility.ts` (+ test), `view/PhysicsPaintRightPanel.tsx` (+ test), `view/WatercolorModuleSection.tsx`, `view/PhysicsPaintDetachedTabModal.tsx`, `view/AquarelleParamsPanel.test.tsx`, `view/panelSplitShell.test.tsx` — Paint-tab Photo tips group + thread deleted
- `physicsPaintStudio.css` — is-photo-spray trigger cue rules after the is-photo-reveal rules; hover `#c084fc`
- `view/aquarelleStrokeSelection.ts`, `roto/physicsPaintRotoDuplicateScript.ts`, `roto/physicsPaintRotoPlayScriptController.ts` — copyPhotoTips carriers
- `roto/physicsPaintRotoScriptSchema.ts` (+ test) — optional-field 0..1 finite guards
- `performance/scriptTimelineCodec.ts` (+ `.test.ts`, `.photo.test.ts`, `.colorStops.test.ts`, `.photoTips.test.ts`) — AQTL v18 flags byte, optional f64s, reads 3..18, version pins 18
- `performance/studioScriptSnapshotCodec.test.ts`, `snapshot/studioScriptSnapshotController.test.ts` — version pin / strip comment updates
- `assets/brush-tips/manifest.json` — wc/default-oil-large entry appended last

**Probe (`packages/efx-watercolor/probe/medium-engine`):**
- `probe.ts` — readSprayDefaultMask + registerSprayDefaultProbeMask, resolveMask guard, jitter row (7 arms), thresholds 2380 / 13580
- `run.mjs` — reads wc/default-oil-large via readBundledTipMask, passes sprayMaskId/sprayMaskB64 on the photo-tips query
- `harness.test.ts` — PHOTO_TIPS_ROWS 5 entries incl. 'jitter', mask-transport + jitter pins
- `baselines/photo-tips.json` — re-recorded verbatim from run.mjs

**Skill docs:**
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` — rewritten for Photo spray
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — keywords + router row
- `.claude/skills/efx-paint-auto-color/SKILL.md` — 3-tab dropdown + Photo spray section

## Decisions Made

- Locked exclusivity ruling as planned: reveal clears spray only (never writes stored Auto-color); auto ON clears reveal + spray; manual colour pick clears reveal + spray + auto; precedence reveal > spray > auto; spray session-only; R cycle normal → photo reveal → auto color → photo spray → normal.
- Presence-gated draws (`!== undefined`), fixed order rotation then opacity after the fu7 three draws; present 0 still draws; absent reads `?? 0`.
- Opacity jitter targets `bristleBodyAlpha` via `tip.bodyAlpha` (bristleInk + uCoverTarget); rotation jitter targets `tip.angle`; every per-tip call reads `tip.angle`.
- AQTL v18 flags byte after sizeJitter (bit0 rotation, bit1 opacity, unknown bits refused); reads 3..18; v17 decodes with fields absent.
- Default dab image wc/default-oil-large ("Oil Large") attaches via the Engine Brush textureId only for bag-present surface responses with no chip; explicit chip wins; unregistered falls back to the procedural tip.
- Availability = painted placement OR frame-resolved Photo Reference; background photo excluded.
- Probe thresholds re-derived at ~half the measured values after the dab-image look change; jitter row deterministic equalities only.
- CSS hover cue `#c084fc` (avoiding the retired Loop Clip `#c4b5fd` absence pins) — see Deviations.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Photo spray hover cue colour collided with pre-existing retired-colour absence pins**
- **Found during:** Task 3 Section J gate (full app vitest JSON allow-list)
- **Issue:** Task 2's CSS gave `.physics-paint-icon-button.physics-paint-auto-color-button.is-photo-spray:hover:not(:disabled)` the Tailwind violet-300 hover `#c4b5fd`. Pre-existing tests assert the whole stylesheet never contains `#c4b5fd` (the retired Loop Clip purple family): `PhysicsPaintLoopClipRail.test.tsx.test.ts` (2 failing assertions) and `PhysicsPaintWorkflowStrip.test.ts` (1 failing assertion). 3 unexpected app test failures.
- **Fix:** Changed the hover `color` / `border-color` to `#c084fc` (base cue stays `#a78bfa`) and moved the two `sprayHover` pins in `PhysicsPaintAutoColorButton.test.ts` to the same value. `#c084fc` is absent from the stylesheet and not forbidden by any absence pin.
- **Files modified:** `app/src/components/physic-paint/physicsPaintStudio.css`, `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts`
- **Verification:** full app vitest JSON gate re-run — only the two allow-listed pre-existing failing files remain (11667 tests, 11561 passed, 9 failed); `PhysicsPaintLoopClipRail` and `PhysicsPaintWorkflowStrip` pass.
- **Committed in:** `53956247b` (Task 3 commit).

---

**Total deviations:** 1 auto-fixed (Rule 1 bug).
**Impact on plan:** Cosmetic only (hover tint); no law, no behavior change; the trigger cue rules and ordering are as planned.

## Issues Encountered

- First full app vitest run after the CSS fix hit a flaky 20 s timeout in `src/lib/physicPaintBridge.test.ts` ("63-05 brush-tip realm channels import round trip…") under parallel load; the file passed in isolation (222 passed | 1 skipped, 3.1 s) and the next full run was green — no code change.
- Harness test initially failed on the pre-existing `import { registerMask } from '../../src/brushes/maskRegistry'` source pin after adding `resolveMask` to the probe import; pin updated to the exact new import line and the harness re-ran green (267 tests).

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failures: `scratchCtx.getImageData is not a function`) and `src/lib/projectIoFailureDialog.test.ts` (1 failure: latch count 1 vs 2) — allow-listed in the gate check, untouched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Threat surface scan

No new security-relevant surface beyond the plan's threat_model (T-261229-m9x-01…06): optional-field validation fail-closed at codec / Roto / AQTL v18 (unknown flag bits refused), presence-gated draw order (determinism), spray gated on availability (tab disabled + press seam + snapshot/live config), dab-image default resolveMask length guard + probe loud throw, spray never persisted, baseline recorded from run.mjs only. No new dependencies.

## Live UAT — artist follow-up acceptance rows (all APPROVED, artist live UAT 2026-12-29)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-29 (follow-up to the 7/7 approved fu7).

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Auto-color dropdown | three tabs Auto color \| Photo reveal \| Photo spray; selecting Photo spray activates the mode; the trigger click still only opens/closes the menu; the trigger shows the violet Photo spray cue | APPROVED |
| 2 | Photo spray panel | sliders Dabs (2..8), Spread (0..100 %), Size jitter (0..100 %), Rotation jitter (0..100 %), Opacity jitter (0..100 %) live in the Photo spray tab; the Paint-tab Photo tips group is gone; mixed-case copy | APPROVED |
| 3 | Bare R | cycles normal → photo reveal → auto color → photo spray → normal; modes exclusive; a manual colour pick leaves Photo spray; default stays normal colour | APPROVED |
| 4 | Rotation jitter (default 100 %) | each tip's dab angle is rotated a random full-circle orientation — (u − 0.5)·2π·rotationJitter; 0 = off | APPROVED |
| 5 | Opacity jitter (default 100 %) | each tip's deposit opacity varies 1 − opacityJitter·u (0..100 %); 0 = off | APPROVED |
| 6 | Photo Reference only (no painted placement) | the Photo spray tab is enabled and the stroke scatters photo-coloured dabs of the reference | APPROVED |
| 7 | Photo spray ON, no texture chip | the projected dabs scatter the Oil Large dab image (wc/default-oil-large, listed in Built-in tips); an explicitly picked chip still wins | APPROVED |
| 8 | Non-Medium response or no photo | the Photo spray tab is disabled / inert — no silent single-colour strokes | APPROVED |

- Live UAT status: **APPROVED** (8/8 rows) — artist live UAT 2026-12-29.
- Deterministic pre-UAT state: all gates green (this SUMMARY — package build/check/vitest, app tsc, app vitest allow-list, four probe runs/compares, baselines scope check, doc greps).
- Clean break note: old fu7 records with a 3-field bag and no texture chip now pick up the oil-large default mask on reload — their look changes; a 3-field bag still draws in the fu7 order byte-identically.

## Live UAT — artist APPROVED (2026-12-29)

- Artist verdict: approved — 8/8 follow-up rows accepted as shipped (artist confirmation 2026-12-29: "approbated UAT and all previous quicks").

## Next Phase Readiness

- Photo spray end-to-end: colour mode + 3-tab dropdown + five-slider panel + jitter fields (payload/codec/Roto/AQTL v18/bridge/Engine) + reference-photo availability + Oil Large default dab image + probe jitter row + skill docs.
- Probe: `photo-tips` baseline re-recorded from run.mjs only; thresholds echoed in the capture + pinned in harness.test.ts; blender / neutral-identity / watercolor-50 byte-identical.
- Open: the two pre-existing app test files.

---
*Phase: 261229-m9x-photo-spray-follow-up-uat-approved-26122*
*Completed: 2026-12-29 — artist UAT APPROVED 2026-12-29 (8/8 rows)*

## Self-Check: PASSED

- Created files exist: `app/src/assets/brush-tips/oil-large.mask`, `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md`, `.planning/quick/261229-m9x-photo-spray-follow-up-uat-approved-26122/261229-m9x-SUMMARY.md` — FOUND (3/3).
- Commits exist (ancestors of HEAD): `5e7aab600`, `a73f5f62f`, `53956247b`, `86f260ed1` — FOUND (4/4).
- `git rev-list --count b627f7054bc457371a528a645e1fad1258fecc4d..HEAD` = 4 — matches `commits: 4`.
- 8 follow-up UAT rows APPROVED (artist) 2026-12-29.
