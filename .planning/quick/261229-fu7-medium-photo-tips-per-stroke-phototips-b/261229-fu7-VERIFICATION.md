---
phase: 261229-fu7-medium-photo-tips-per-stroke-phototips-b
verified: 2026-12-29T13:22:44Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-auto-color/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/photo-tips.md"
  - ".planning/quick/261229-fu7-medium-photo-tips-per-stroke-phototips-b/261229-fu7-PLAN.md"
  - ".planning/quick/261229-fu7-medium-photo-tips-per-stroke-phototips-b/261229-fu7-SUMMARY.md"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts"
  - "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts"
  - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts"
  - "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts"
  - "app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx"
  - "app/src/components/physic-paint/view/AquarelleParamsPanel.test.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx"
  - "app/src/components/physic-paint/view/WatercolorModuleSection.tsx"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts"
  - "app/src/components/physic-paint/view/aquarelleParamVisibility.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"
  - "app/src/components/physic-paint/view/panelSplitShell.test.tsx"
  - "packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/probe/medium-engine/run.mjs"
  - "packages/efx-watercolor/src/adapter/engineAdapter.test.ts"
  - "packages/efx-watercolor/src/adapter/engineAdapter.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBakeFailure.test.ts"
  - "packages/efx-watercolor/src/bake/aquarelleHiddenStroke.test.ts"
  - "packages/efx-watercolor/src/determinismContract.test.ts"
  - "packages/efx-watercolor/src/payload/codec.ts"
  - "packages/efx-watercolor/src/payload/photoTips.test.ts"
  - "packages/efx-watercolor/src/payload/toStudioStroke.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.test.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.ts"
  - "packages/efx-watercolor/src/playground/brushes.ts"
  - "packages/efx-watercolor/src/playground/coverage.test.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/edgeRidge.test.ts"
  - "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts"
  - "packages/efx-watercolor/src/playground/photoPrint.test.ts"
  - "packages/efx-watercolor/src/playground/pressureThickness.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
covered_digest: "v5:sha256:173705ae8f1d543e8785b9a5e9ff7f3608f7f0e83dc99afccd206a268375dbe8"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "SPEC row 1 — Photo tips ON, a portrait photo, a Medium response, paint strokes over the face"
    expected: "each stroke is made of several scattered tips; their colours follow the photo where they land"
    why_human: "Live UAT row (artist sign-off in the running app; project rule: no done before live UAT). SUMMARY row PENDING. The engine tests and the probe two-colour scene prove the projected tips and per-tip photo colour programmatically; the portrait result is the artist's visual acceptance."
  - test: "SPEC row 2 — Size jitter > 0"
    expected: "the tips of one stroke differ in size (\"plus ou moins petites\")"
    why_human: "Live UAT row. The tr = dr * (1 - sizeJitter * u) radius law is pinned by enginePhotoTips.test.ts; visual acceptance is the artist's. SUMMARY row PENDING."
  - test: "SPEC row 3 — Brush size / Max size / pressure"
    expected: "the hand keeps the detail control — small sizes paint eyes / mouth / highlights"
    why_human: "Live UAT row. The dab schedule and size controls are unchanged by design (no schedule change in the diff); the hand-feel check is the artist's. SUMMARY row PENDING."
  - test: "SPEC row 4 — Sweep across a colour edge (dark / light)"
    expected: "tips on both sides carry their side's colour; pickup blends them — no flat mosaic"
    why_human: "Live UAT row. The probe colourPosition row proves left red-dominant / right blue-dominant on the synthetic edge; the in-app edge sweep is the artist's. SUMMARY row PENDING."
  - test: "SPEC row 5 — Undo / redo, forced re-render, bake, Play Script"
    expected: "the same tips, the same colours — live = committed"
    why_human: "Live UAT row. Probe replayDigest + liveVsReplay rows prove digest parity and feedCalls === tipColors.length; the in-app undo/redo/bake/Play Script run is the artist's. SUMMARY row PENDING."
  - test: "SPEC row 6 — Photo tips OFF"
    expected: "the Medium paints exactly as today (byte-identical)"
    why_human: "Live UAT row. Default toggle OFF (signal default), bag absent = zero rng draws, neutral-identity probe compare PASS and no other baseline changed; the visual check is the artist's. SUMMARY row PENDING."
  - test: "SPEC row 7 — No photo on the frame"
    expected: "the toggle is greyed; no silent single-colour strokes"
    why_human: "Live UAT row. The toggle is native-disabled when photoTipsPhotoAvailable is false (AquarelleGlobalsPanel.test.ts) and the press seam pushes null without a photo; the visual check is the artist's. SUMMARY row PENDING."
---

# Quick 261229-fu7 Verification Report

**Phase Goal:** Medium photo tips — per-stroke photoTips bag (count, spread, sizeJitter) on the 8 Medium surface responses (implement SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md exactly).
**Verified:** 2026-12-29T13:22:44Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Projected dab: a photo-tips stroke's eachDab runs count times per dab (2..8); each tip lands in an isotropic disc of radius spread x r around the dab centre, seeded from `s.azimuth ?? tipStrokeAngle`, aspect-corrected (`dx + cos(a)*m/aspect`), radius `dr*(1 - sizeJitter*u)`; each tip is a full Medium dab (carrierPass + bristleInk + relief/ridge + wet) reusing the dab angle; three seeded rng draws per tip only when the bag is present (bag-absent = single tip, zero draws). | ✓ VERIFIED | `Engine.ts` coverRect spread term 5536 (`... + (bristle && b.photoTips !== undefined ? b.photoTips.spread : 0)`); prelude once per dab 5556-5571 (bristleTravel + tipOffsetDabAllowed hoisted out of the tip loop); tip list 5582-5595: `const frame = s.azimuth ?? this.tipStrokeAngle; const aspect = this.dw / this.dh; for (let k = 0; k < photoTips.count; k++) { const a = frame + this.rng() * Math.PI * 2; const m = Math.sqrt(this.rng()) * photoTips.spread * dr; const tr = dr * (1 - photoTips.sizeJitter * this.rng()); tips.push({ x: dx + (Math.cos(a) * m) / aspect, y: dy + Math.sin(a) * m, r: tr }); }` — absent branch one `{x: dx, y: dy, r: dr}` with zero draws; per-tip loop 5601-5756 runs carrierPass + bristleInk + relief/ridge/wet with `(tip.x, tip.y, tip.r)` and the dab's `angle` (never re-calls brushAngle). `enginePhotoTips.test.ts` 33 pass: determinism (two engines, same seed → identical digest + identical source-call coordinates), count tips per dab, aspect-corrected disc bounds, sizeJitter radius law, bag-absent zero source calls and digest equals no-bag control. Probe perf row: count 2..8 callCount 218..872 === expectedCalls. |
| 2 | Per-tip colour + pigment: at each tip the engine asks `tipColorSource(x, y)` (normalized document uv, y-up); a non-null `#rrggbb` swaps `this.pigment` to `tipPigmentFor(hex)` (one-entry memo over `pigmentFromHex`) around that tip's carrierPass + bristleInk; c/c0/c1 computed per tip; beginBristles stays per stroke; null sample keeps the stroke's current pigment (never black); try/finally restores the base pigment; blend and dab schedule unchanged. | ✓ VERIFIED | `Engine.ts` fields 860-865 (`tipColorSource`, `tipPigmentHex`, `tipPigment`); `setTipColorSource` 3001-3005; `tipPigmentFor` memo 3008-3014 (returns cached pigment if hex === tipPigmentHex, else `pigmentFromHex(hex)`); try/finally per-tip loop 5601-5756 — `basePigment = this.pigment`, per tip resets to base, `hex = b.photoTips !== undefined && this.tipColorSource !== null ? this.tipColorSource(tip.x, tip.y) : null`, swaps to `tipPigmentFor(hex)` when non-null, `c/c0/c1` from `this.pigment.coeffs` inside the loop, finally restores. `beginBristles` untouched (per stroke). `enginePhotoTips.test.ts` pins two-colour source left red-dominant / right blue-dominant, null sample keeps base pigment (no black), bag-absent zero source calls. |
| 3 | Record + replay: `tipColors` (strict `#rrggbb`, emission order, 1..4096) present iff `photoTips`. Layer onStrokeEnd records the pair all-or-nothing; payload copies both fresh (lift drops both); codec validates fail-closed (count safe integer 2..8, spread/sizeJitter finite 0..1, tipColors 1..4096 strict #rrggbb, present-iff) and clones; Roto schema refuses at both boundaries (`engine.photoTips` / `engine.tipColors`); AQTL v17 appends the pair marker after photoFluid (reads 3..17, truncation-guarded); replay installs `resolveTipColorFeed(tipColors)` right before scriptBegin (fresh iterator per scriptBegin, reset in configure via `setTipColorSource(null)`): short series holds last colour, extras ignored, never re-samples the photo. | ✓ VERIFIED | `toStudioStroke.ts`: `AquarellePhotoTips` 116, `PHOTO_TIPS_COUNT_MIN=2` / `MAX=8` / `MAX_COLORS=4096` 123-125, fields 225/231 + 345/350, conditional fresh copies 388-396 (lift-gated, all-or-nothing), spread 478-479. `codec.ts`: `isValidPhotoTips` 132-157, `isValidTipColors` 159-166, present-iff 263-268, `cloneStrokeForWire` 329-338. Roto schema: import 11, `describeEngineRefusal` 640-642 (`'engine.photoTips'` / `'engine.tipColors'`), boolean guard 800-802, validators 1002-1020. AQTL: `SCRIPT_TIMELINE_BINARY_VERSION = 17` 231, `READ_VERSIONS` 3..17 257, writer pair block fail-closed 1121-1177, reader 1662-1704 (count/spread/sizeJitter range guard + `colourCount * 3 > reader.remaining` truncation guard), spreads 1740-1741. Adapter: `resolveTipColorFeed` 352-360; configure resets `setTipColorSource(null)` 642 and lifts photoTips 630; feedDueSample installs the feed before `scriptBegin` 722-725. Layer pair spread 1004-1006 (`snap.photoTips !== undefined && tipColors.length > 0 ? { photoTips, tipColors } : {}`). Tests: `photoTips.test.ts` 47 pass; `scriptTimelineCodec.photoTips.test.ts` 10 pass; Roto schema suite 62 pass; `engineAdapter.test.ts` nearby suite 100 pass \| 8 skipped; `aquarelleRecordState.photoTipsRecord.test.ts` 15 pass. |
| 4 | Paint-tab Photo tips group: visible only for the 8 Medium surface responses (`isPhotoTipsGroupVisible(tool, brushId) = tool !== 'lift' && isSurfaceBristleResponseId(brushId)`); hidden for watercolor, lift, Pen 1B and other tools. Toggle default OFF; defaults Tips 5, Spread 50 %, Size jitter 40 %; toggle native-disabled without a photo; sliders disabled when toggle off or no photo; per-stroke snapshot semantics; moving rows afterwards never re-bakes. | ✓ VERIFIED | `aquarelleParamVisibility.ts` 440-441. `AquarelleGlobalsPanel.tsx`: `disabled` on GlobalSlider 122/146 and native disabled button on GlobalSwitch 158/168; group 635-670 (`data-testid="aquarelle-param-group-photoTips"`, toggle testId `aquarelle-photo-tips-toggle`, checked `enabled && available`, disabled `!available`, Tips 2..8, Spread 0-100 → /100, Size jitter 0-100 → /100, sliders disabled `!available \|\| !enabled`). `aquarelleRecordState.ts`: state 411-466 (defaults `{enabled:false,count:5,spread:0.5,sizeJitter:0.4}`), `aquarellePhotoTipsAvailable` 433, snapshot gate 2002-2012 (lift + surface response + available + enabled), payload spread 2060. Threading: Studio 8488-8491 (echoes `listPhotoObjectRows(currentFrame).length > 0` into `aquarellePhotoTipsAvailable`) → RightPanel 623 → WatercolorModuleSection → panel; detached modal 384; memo dep `aquarelleStrokesRevision.value` 8475. Tests: `AquarelleGlobalsPanel.test.ts` 66 pass; `aquarelleParamVisibility.test.ts` 40 pass. |
| 5 | Probe + neutral identity: new photo-tips scenario (512 sheet, bristle-round, two-colour synthetic photo red left / blue right in engine uv, stroke across u = 0.5) measures colourPosition, replayDigest (two adapter replays digest-equal; counting engine-direct replay digest-equal with `feedCalls === tipColors.length`; no-bag control differs), liveVsReplay (live arm digest-equal to replay, right rect blue-dominant) and perf (per-stamp ms at count 2..8 reported without a wall-clock threshold + deterministic photo read count === count x dabs). Baselines/photo-tips.json recorded from run.mjs only; every other baseline byte-identical; closed-list entries appended LAST; harness pins updated. | ✓ VERIFIED | `probe.ts`: ScriptEntry fields 910-913/968-969, carry 10199-10200/10211-10212, solidScene guard 12796, capture 13410-13412, scene 17741-18120, early return 18121, report 18609/18657, readScenario 18761. `run.mjs`: usage 397/430, guard 504/506, default sheet 631. `baselines/photo-tips.json` new — verifier `git diff` shows ONLY photo-tips.json changed under baselines/ (+230 lines); thresholds `{fieldZeroMax:1e-6, leftRedShareMin:0.49, rightBlueShareMin:0.45, leftColourMin:3500, rightColourMin:21000}`; rows pass true; perf 2..8 callCount 218..872 === expectedCalls. Verifier-run `run.mjs --gate photo-tips --scenario photo-tips` → `compare.mjs photo-tips`: PASS all 12 fields equal. Verifier-run neutral-identity run + compare: PASS all 12 fields equal. `harness.test.ts` 265 pass (closed-chain pins 3562-3563, usage pins 3941/4143/4184/4415/4716/4847, baselines listing 4657 with 24 entries, new describe 4934+). |
| 6 | Docs + gates + SUMMARY: `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` (new) + SKILL.md router row and description mention + `.claude/skills/efx-paint-auto-color/SKILL.md` shared photo source note; full gate set green; SUMMARY records measured thresholds / photo read counts / per-stamp costs and the 7 SPEC acceptance rows verbatim as PENDING. | ✓ VERIFIED | `references/photo-tips.md` 11896 bytes, 179 lines, substantive (law sections + keywords); `efx-paint-solid-bristle/SKILL.md` description line 3 keywords + router row line 27; `efx-paint-auto-color/SKILL.md` shared-sampler section 165+. Verifier-run gates: package build PASS, package check exit 0, app `tsc --noEmit` exit 0, package tests (payload 47 + engine 33 pass; adapter/engine/nearby 100 pass \| 8 skipped), app tests (aquarelleParamVisibility 40, scriptTimelineCodec.photoTips 10, Roto schema 62, photoTipsRecord 15, AquarelleGlobalsPanel 66 = 193 pass; PhysicsPaintStudio 539, RightPanel 47, aquarelleStrokeSelection 130, scriptTimelineCodec family 804 pass), probe harness 265 pass, probe photo-tips + neutral-identity run/compare PASS. `SUMMARY.md` 38107 bytes: 7 SPEC rows verbatim PENDING (lines 348-354, 17 PENDING mentions), 5 deviations documented (line 322), measured thresholds + per-stamp cost table recorded. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | `AquarellePhotoTips` + constants + fields + conditional fresh copies | ✓ VERIFIED | Interface 116; `PHOTO_TIPS_COUNT_MIN` 2 / `MAX` 8 / `MAX_COLORS` 4096 123-125; payload fields 225/231, stroke fields 345/350; conditional all-or-nothing copies 388-396 gated `s.tool !== 'lift'`; spread 478-479 |
| `packages/efx-watercolor/src/payload/codec.ts` | fail-closed validators + present-iff + clone fresh | ✓ VERIFIED | `isValidPhotoTips` 132-157, `isValidTipColors` 159-166 (strict `/^#[0-9a-fA-F]{6}$/`), present-iff in `isStrokeShape` 263-268, `cloneStrokeForWire` 329-338 |
| `packages/efx-watercolor/src/playground/brushes.ts` | `Brush.photoTips` | ✓ VERIFIED | Optional field at 210 |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | normalizePhotoTips + gated attach | ✓ VERIFIED | `normalizePhotoTips` 163-176 (round+clamp); attached only `photoTips !== undefined && isSurfaceBristleResponse(base)` 254-262; `buildBrushForStroke` 311 |
| `packages/efx-watercolor/src/playground/Engine.ts` | tip colour source + memo + projected dab + coverRect spread | ✓ VERIFIED | Fields 860-865; `setTipColorSource` 3001-3005; `tipPigmentFor` 3008-3014; coverRect spread 5536; prelude 5556-5571; tip list 5582-5595; per-tip try/finally loop 5601-5756; `enginePhotoTips.test.ts` 33 pass |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `resolveTipColorFeed` + configure reset + feed install before scriptBegin | ✓ VERIFIED | `resolveTipColorFeed` 352-360 (last colour held, extras ignored); configure `setTipColorSource(null)` 642 + photoTips 630; feedDueSample 722-725 |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | signal + setter + sink twin + snapshot/payload + carriers + availability signal | ✓ VERIFIED | State 411-466 compare-then-write clamped; sink 696-715; `aquarellePhotoTipsAvailable` 433; snapshot gate 2002-2012; payload 2060; restore carriers 3535-3536/3574-3575; getRecorded carriers 3838-3839/3870-3871; 15 tests pass |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | live bag + wrapper recording + pair spread + cleanup | ✓ VERIFIED | applyLiveConfig bag 473-479 (with `aquarellePhotoTipsAvailable.value` gate); `strokeTipColors` 886; drain + `setTipColorSource(null)` 924-926; pair spread 1004-1006; sink wrapper 1118-1129 (flips v `source(u, 1 - v)`, records lowercase `#rrggbb`, returns resolved colour so live = recorded series); cleanup 1744 |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | `isPhotoTipsGroupVisible` | ✓ VERIFIED | 440-441 `tool !== 'lift' && isSurfaceBristleResponseId(brushId)`; 40 tests pass |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | Photo tips group + disabled support | ✓ VERIFIED | Group 635-670; GlobalSlider disabled 122/146; GlobalSwitch native disabled 158/168; 66 tests pass |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | press seam + availability echo + threading | ✓ VERIFIED | `handleAquarellePhotoTipsPress` 3201-3212 (peek reads; off / unavailable / lift → push null; else `buildAquarellePickSource().photoSourceSampler ?? (() => null)`); `aquarellePhotoTipsAvailable` echo 8489-8490; memo dep 8475; canvasStackPropsMemo deps 12301; `onPhotoTipsPress` 12401; return 8558 |
| `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` | `onPhotoTipsPress` prop wired on pointerdown capture | ✓ VERIFIED | Prop 110; call 338 immediately after `onAutoColorSample`, before `onInputIntent`; non-consuming |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | pair guards at both boundaries | ✓ VERIFIED | Import 11; refusal 640-642; boolean guard 800-802; duplicated validators 1002-1020; 62 tests pass |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v17 writer/reader | ✓ VERIFIED | VERSION 17 at 231; READ_VERSIONS 3..17 at 257; writer fail-closed 1121-1177; reader 1662-1704 (range + truncation guard); spreads 1740-1741; 10 new tests pass; version pins 16→17 bumped in 4 files |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | photo-tips scene + rows + registration | ✓ VERIFIED | ScriptEntry 910-913/968-969; carry 10199-10200/10211-10212; guard 12796; capture 13410-13412; scene 17741-18120; early return 18121; report 18609/18657; readScenario 18761 |
| `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json` | baseline recorded from run.mjs only | ✓ VERIFIED | New file; compare PASS all 12 fields equal; only baseline changed (git diff) |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` | new skill reference | ✓ VERIFIED | 11896 bytes / 179 lines; carries photoTips bag, projected dab law, per-tip pigment, tipColors record, probe rows, neutral identity |
| `.planning/quick/261229-fu7-medium-photo-tips-per-stroke-phototips-b/261229-fu7-SUMMARY.md` | SUMMARY with measured evidence + 7 SPEC rows PENDING | ✓ VERIFIED | Exists (38107 bytes); 7 SPEC rows verbatim PENDING lines 348-354; 5 deviations documented |
| Carrier edits (outside the 18 listed artifacts) | fresh pair copies all-or-nothing | ✓ VERIFIED | `aquarelleStrokeSelection.ts` 1195-1203/1267-1268; `physicsPaintRotoDuplicateScript.ts` 191-199/259-260; `physicsPaintRotoPlayScriptController.ts` 4671-4679/4722-4723; threading `WatercolorModuleSection.tsx` 16/20, `PhysicsPaintRightPanel.tsx` 137/261/623, `PhysicsPaintDetachedTabModal.tsx` 384 |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `PhysicsPaintStudio.tsx` | `PhysicsPaintStudioView.tsx` | `onPhotoTipsPress` on the stack pointerdown capture (non-consuming, after `onAutoColorSample`, before `onInputIntent`): `handleAquarellePhotoTipsPress` peeks `aquarellePhotoTips` + `aquarellePhotoTipsAvailable`; off/unavailable/lift → `pushAquarellePhotoTipSource(null)`; else `buildAquarellePickSource().photoSourceSampler ?? (() => null)` | WIRED | Handler 3201-3212; memo deps 12301; prop 12401; View prop 110, call 338 |
| `aquarelleRecordState.ts` | `AquarelleCanvasLayer.tsx` | `registerAquarellePhotoTipSourceSink` / `pushAquarellePhotoTipSource` twin; layer wraps `(u, v) => source(u, 1 - v)` (app uv y-down), pushes the resolved lowercase colour into `strokeTipColors` per emitted tip, returns it; onStrokeEnd clears the engine source and writes the `{ photoTips, tipColors }` pair all-or-nothing | WIRED | Sink 696-715; layer wrapper 1118-1129; drain + clear 924-926; pair 1004-1006 |
| `AquarelleCanvasLayer.tsx` | `payload/toStudioStroke.ts` | onStrokeEnd pair spread → `toStudioStroke` conditional fresh copies (lift gates both) → codec present-iff + clone → Roto schema both guards → AQTL v17 writer/reader | WIRED | Layer 1004-1006; toStudioStroke 388-396; codec 263-268/329-338; Roto 640-642/800-802; AQTL 1121-1177/1662-1704 |
| `adapter/engineAdapter.ts` | `playground/Engine.ts` | configure resets `setTipColorSource(null)` + passes lift-gated photoTips; feedDueSample installs `resolveTipColorFeed(engine.tipColors)` before `scriptBegin` (fresh iterator); Engine tip loop calls `tipColorSource(tx, ty)` → `tipPigmentFor(hex)` → pigment swap around carrierPass + bristleInk | WIRED | Adapter 630/642/722-725; Engine 3001-3014, 5601-5756 |
| `playground/brushBridge.ts` | `playground/Engine.ts` | `BrushStrokeOptions.photoTips` → `resolveStrokeBrush` attaches `Brush.photoTips` only when `isSurfaceBristleResponse(base)` → eachDab reads `b.photoTips` to build the tip list | WIRED | Bridge 218/254-262/311; Engine 5582-5595; brushBridge tests pass |
| `probe/medium-engine/probe.ts` | `baselines/photo-tips.json` | photo-tips scenario capture (rows colourPosition, replayDigest, liveVsReplay, perf) recorded from `run.mjs --gate photo-tips --scenario photo-tips`, checked by `compare.mjs photo-tips` + `harness.test.ts` | WIRED | Verifier-run run + compare: PASS; harness 265 pass; baseline only change under baselines/ |

### Data-Flow Trace (Level 4)

N/A — no rendered dynamic-data list artifact in this feature. The only UI is three sliders + a toggle bound to `aquarellePhotoTips` / `aquarellePhotoTipsAvailable` signals (defaults pinned in `aquarelleRecordState.photoTipsRecord.test.ts`); the dynamic data path (photo pixel → per-tip pigment) is proven by the engine tests and the probe live-vs-replay arm, not by a component render.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| photo-tips probe scenario rows + baseline match | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` | RESULT: PASS — all 12 fields equal | ✓ PASS |
| neutral identity — existing baselines unchanged | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | RESULT: PASS — all 12 fields equal | ✓ PASS |
| baselines dir only gained photo-tips.json | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` / `git diff` | only photo-tips.json added (+230 lines) | ✓ PASS |
| payload codec photoTips accept/refuse matrix + toStudioStroke round-trip | `pnpm --dir packages/efx-watercolor exec vitest run src/payload/photoTips.test.ts` | 47 passed | ✓ PASS |
| engine projected dab determinism / per-tip pigment | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/enginePhotoTips.test.ts` | 33 passed | ✓ PASS |
| adapter replay feed + nearby engine/adapter regression | `pnpm --dir packages/efx-watercolor exec vitest run src/adapter/engineAdapter.test.ts` (+ neighbouring engine tests) | 100 passed \| 8 skipped | ✓ PASS |
| package build + type-check | `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| app type-check | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| app Photo tips group visibility + defaults + disabled | `pnpm --dir app exec vitest run src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts` | 66 + 40 passed | ✓ PASS |
| snapshot / payload record + restore carriers | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | 15 passed | ✓ PASS |
| AQTL v17 round-trip / refusal / truncation | `pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts` | 10 passed | ✓ PASS |
| Roto schema both boundaries + AQTL family + studio wiring | `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` (+ scriptTimelineCodec family, PhysicsPaintStudio, RightPanel, aquarelleStrokeSelection) | 62 + 804 + 539 + 47 + 130 passed | ✓ PASS |
| probe harness pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 265 passed | ✓ PASS |

Not re-run by the verifier: full package vitest suite and full app vitest suite (targeted files + the SUMMARY's recorded full gate run cover the touched code; the verifier's probe re-runs cover the evidence).

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `photo-tips` scenario (new) | `run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` | PASS — all 12 fields equal; rows colourPosition / replayDigest / liveVsReplay / perf pass | PASS |
| neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal | PASS |
| blender | not re-run by verifier (SUMMARY records run + compare green; baselines unchanged) | SKIP (not run) | ? SKIP (not run) |
| watercolor-50 | not re-run by verifier (SUMMARY records run + compare green; baselines unchanged) | SKIP (not run) | ? SKIP (not run) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| fu7-01 | Task 1 A | payload bag + constants + fields + conditional copies | ✓ SATISFIED | toStudioStroke 116, 123-125, 225/231, 345/350, 388-396, 478-479 |
| fu7-02 | Task 1 B | codec fail-closed validation (present-iff) + clone fresh | ✓ SATISFIED | codec 132-166, 263-268, 329-338; 47 tests |
| fu7-03 | Task 1 C | Brush + BrushStrokeOptions + normalizePhotoTips + bridge gating | ✓ SATISFIED | brushes 210; brushBridge 163-176, 218, 254-262, 311 |
| fu7-04 | Task 1 D/E | Engine tip colour source + memo + projected dab + coverRect spread | ✓ SATISFIED | Engine 860-865, 3001-3014, 5536, 5556-5756; 33 tests |
| fu7-05 | Task 1 F | adapter replay feed (`resolveTipColorFeed`, reset at scriptBegin/configure) | ✓ SATISFIED | engineAdapter 352-360, 630, 642, 722-725; adapter tests pass |
| fu7-06 | Task 2 A/C, Task 3 A | app live path: signal + setter + sinks + snapshot/payload + carriers + press seam + layer wrapper/recording | ✓ SATISFIED | aquarelleRecordState 411-466, 696-715, 2002-2012, 2060, 3535-3536, 3838-3839; Studio 3201-3212; View 338; layer 473-479, 886, 924-926, 1004-1006, 1118-1129 |
| fu7-07 | Task 2 B | Paint-tab Photo tips group + visibility + photo availability threading | ✓ SATISFIED | aquarelleParamVisibility 440-441; AquarelleGlobalsPanel 635-670; threading RightPanel 623 / WatercolorModuleSection 16,20 / DetachedTabModal 384; Studio 8489-8490 |
| fu7-08 | Task 2 A, Task 3 B/C/D | carriers + Roto guards + AQTL v17 | ✓ SATISFIED | aquarelleStrokeSelection 1195-1203/1267-1268; RotoDuplicate 191-199/259-260; PlayScriptController 4671-4679/4722-4723; schema 640-642/800-802/1002-1020; codec 231/257/1121-1177/1662-1704/1740-1741 |
| fu7-09 | Task 4 A-D | probe scenario + baseline + harness pins | ✓ SATISFIED | probe.ts scene 17741-18120; run.mjs; baselines/photo-tips.json new; harness 265 pass; run+compare PASS |
| fu7-10 | Task 4 E/F | skill docs + full gate set + SUMMARY | ✓ SATISFIED | references/photo-tips.md new; SKILL.md router/description; auto-color note; gates pass; SUMMARY with 7 PENDING rows |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `packages/efx-watercolor/src/payload/photoTips.test.ts` | fu7-01/02 | 47 | 0 | No | Value | PASS |
| `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts` | fu7-04 | 33 | 0 | No | Behavioral (digest + rect colour sums + coordinate args) | PASS |
| `packages/efx-watercolor/src/adapter/engineAdapter.test.ts` | fu7-05 | pass | 0 (8 skipped pre-existing elsewhere in suite) | No | Behavioral (replay digest parity) | PASS |
| `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` | fu7-06/08 | 15 | 0 | No | Value | PASS |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` | fu7-07 | 40 | 0 | No | Value (matrix) | PASS |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` | fu7-07 | 66 | 0 | No | Behavioral (render + disabled states) | PASS |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts` | fu7-08 | 10 | 0 | No | Value (round-trip / refusal / truncation) | PASS |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` | fu7-08 | 62 | 0 | No | Value (both boundaries) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | fu7-09 | 265 | 0 | No | Behavioral (baseline pins) | PASS |

**Disabled tests on requirements:** 0.
**Circular patterns detected:** 0 — expected values come from measured probe captures (baselines recorded from run.mjs, thresholds at ~half measured values) and independently derived colour sums, not from the system under test.
**Insufficient assertions:** 0 — engine and probe tests assert behavioural outcomes (digest equality, two-colour rect dominance, call/counter equalities).

### Decision Coverage

CONTEXT.md carries a `<decisions>` block; the warning-only `check.decision-coverage-verify` gate was not run (optional). Decisions honoured in the codebase: isotropic disc spread (not grid), measure-first single-pixel `readImagePixelHex` sampler (no ImageData cache added — perf row deterministic equality only), toggle default OFF with Tips 5 / Spread 50 % / Size jitter 40 %, trip defaults proven in `aquarelleRecordState.photoTipsRecord.test.ts`. No not-honoured decision found.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD` / `FIXME` / `XXX` debt markers in any changed file | — | — |
| — | — | No stub / placeholder / hollow-prop code found in the changed files | — | — |

### Human Verification Required

1. **SPEC row 1 — Photo tips ON, a portrait photo, a Medium response, paint strokes over the face**
   - Expected: each stroke is made of several scattered tips; their colours follow the photo where they land
   - Why human: live UAT row (artist sign-off in the running app). SUMMARY row PENDING.
2. **SPEC row 2 — Size jitter > 0**
   - Expected: the tips of one stroke differ in size ("plus ou moins petites")
   - Why human: live UAT row. SUMMARY row PENDING.
3. **SPEC row 3 — Brush size / Max size / pressure**
   - Expected: the hand keeps the detail control — small sizes paint eyes / mouth / highlights
   - Why human: live UAT row. SUMMARY row PENDING.
4. **SPEC row 4 — Sweep across a colour edge (dark / light)**
   - Expected: tips on both sides carry their side's colour; pickup blends them — no flat mosaic
   - Why human: live UAT row. SUMMARY row PENDING.
5. **SPEC row 5 — Undo / redo, forced re-render, bake, Play Script**
   - Expected: the same tips, the same colours — live = committed
   - Why human: live UAT row. SUMMARY row PENDING.
6. **SPEC row 6 — Photo tips OFF**
   - Expected: the Medium paints exactly as today (byte-identical)
   - Why human: live UAT row. SUMMARY row PENDING.
7. **SPEC row 7 — No photo on the frame**
   - Expected: the toggle is greyed; no silent single-colour strokes
   - Why human: live UAT row. SUMMARY row PENDING.

### Gaps Summary

No gaps. All 6 must-haves, 18 listed artifacts (plus the carrier edits), 6 key links and 10 requirements (fu7-01..fu7-10) are VERIFIED against the codebase; the probe photo-tips scenario and the neutral-identity compare pass; the only baseline change is the new `photo-tips.json`. Status is `human_needed` because the 7 SPEC acceptance rows are live UAT (artist sign-off), pending by design — as instructed, pending human UAT is not counted as a gap.

Non-blocking observations (not gaps):
- Code-review fix WR-01 adds a photo-availability gate (`aquarellePhotoTipsAvailable`) to the snapshot gate (aquarelleRecordState.ts 2005), the live brush bag (AquarelleCanvasLayer.tsx 473) and the press seam (PhysicsPaintStudio.tsx 3204) — a consistent tightening of SPEC §3 / row 7 (no silent single-colour tips); `aquarellePhotoTipsAvailable` is echoed from `photoTipsPhotoAvailable` in Studio 8489-8490.
- Code-review fix WR-02 makes the layer wrapper return the resolved recorded colour (fallback `strokeBaseColor ?? colorRef.current`, lowercased) instead of a bare null, so live paints exactly the recorded series (live = replay) on a null sample (AquarelleCanvasLayer.tsx 1122-1127).
- Probe scene deviation (SUMMARY line 268, Rule 1 auto-fix): the photo-tips scene mirrors the shipped Medium record's tank shape (`refill: 0, load: 100, dry: 70`) — documented in SUMMARY and the skill reference; the baseline was recorded from run.mjs after the fix.
- The SUMMARY records 5 auto-fixed deviations (line 322), including 4 Task 1-3 test-contract/pre-existing fallout items — no code gap.

---

_Verified: 2026-12-29T13:22:44Z_
_Verifier: Claude (gsd-verifier)_
