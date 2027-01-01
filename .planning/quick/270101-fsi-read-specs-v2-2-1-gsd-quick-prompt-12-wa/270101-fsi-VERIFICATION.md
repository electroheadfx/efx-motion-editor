---
phase: 270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa
verified: 2027-01-01T11:19:15Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-auto-color/references/auto-color.md
  - .claude/skills/efx-paint-auto-color/references/keywords.md
  - .planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-PLAN.md
  - .planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/vector/spine.test.ts
  - packages/efx-watercolor/src/vector/spine.ts
covered_digest: "v5:sha256:72a680cd030379f57cfb3da726c419ba6023bb2ba8cea72f1f866df60fdb7240"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Watercolor, Auto-color ON, Photo source, Re-sample ≈ 5 px, a portrait photo — paint a stroke"
    expected: "the stroke takes the photo's colours along its length — the colour glides between the sampled points (a gradient, not one colour)"
    why_human: "Live UAT acceptance row 1 — PENDING. The rendered gradient look across a real photo is a visual behaviour not observable in unit tests."
  - test: "Sweep across a photo colour edge"
    expected: "the colour follows the edge; no step halo longer than the stop interval"
    why_human: "Live UAT acceptance row 2 — PENDING. Visual edge-following on a live photo."
  - test: "Re-sample 0 (default)"
    expected: "today's press-only behaviour untouched"
    why_human: "Live UAT acceptance row 3 — PENDING. Regression check in the running Studio."
  - test: "Undo / redo, forced re-render, bake, Play Script"
    expected: "the same gradient — live = committed"
    why_human: "Live UAT acceptance row 4 — PENDING. Live replay through the app surfaces."
  - test: "Medium photo tips stroke / vector path"
    expected: "untouched — their own colour laws"
    why_human: "Live UAT acceptance row 5 — PENDING. Regression check of the other colour paths."
  - test: "Grid 2 / 4 / 16 px"
    expected: "the average changes the sampled colours as before (auto-color law)"
    why_human: "Live UAT acceptance row 6 — PENDING. Sampled-colour grid behaviour in the running Studio."
---

# Quick 270101-fsi: watercolor photo-colour gradient — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-12-watercolor-photo-colour.md` and implement it exactly. Scope: watercolor photo-colour — the hand-drawn paint stroke carries a colour per point: the Quick 10 re-sample stops every `autoColorResamplePx` px of travel (grid `autoColorGridPx` 2/4/16 unchanged, photo/canvas source); the colour interpolates linearly in sRGB between consecutive stops along the path (the vector `sampleVectorColors` law); the per-sample pigment rides the engine's own channel (`Sample.pig` -> `pigFrom`/`pigTo` -> `pigmentAt`, the same `advanceSample` path live and scripted) instead of `setPigment` — live = committed; `colorStops` record unchanged; probe a watercolor stroke across a photo gradient + replay digest + live-vs-replay; skill docs; every existing record and baseline byte-identical.
**Verified:** 2027-01-01T11:19:15Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | fsi-01: `sampleStopColors` is exported from `packages/efx-watercolor/src/vector/spine.ts` (re-exported through `payload/index.ts`), takes `(stops, points, baseColor)` with a structural stop type, imports nothing, and interpolates linearly in sRGB between consecutive stops keyed by sample ARC LENGTH; base before the first stop, last stop colour held, malformed stop colours fall back to the base, `stop.i` clamps to `[0, points.length - 1]`, empty stops return the base verbatim per point, empty points return `[]` | ✓ VERIFIED | `spine.ts:540` exported (`stops: readonly { readonly i: number; readonly color: string }[]`, `points: readonly Vec2[]`, `baseColor: string`); zero `import` lines and no `Math.random` / `crypto.getRandomValues` in the module (grep empty); re-exported by `payload/index.ts:9` `export * from '../vector/spine'` → runtime `dist/index.mjs` `typeof sampleStopColors === 'function'`; laws via existing `distance` (Math.sqrt, `:108-112`), `normaliseAnchorColor`, `anchorColorChannels`, `formatAnchorColor`, `mixAnchorColor`. 13-case dist spot-check against the plan behavior block: all pass (base-before/linear/held-last, arc-length-not-index `#bf4000`/`#808000`, three stops, single stop, malformed → `#11a255`, i = 99 / -3 / NaN clamps, `#ABC` → `#aabbcc`, empty stops verbatim, un-normalisable base verbatim, `[]` for no points, one-point grid, deterministic). `spine.test.ts:511` new `describe('sampleStopColors (270101-fsi)')` (8 tests); `spine.test.ts` 51 tests green. |
| 2 | fsi-01: `resolveStrokeColorFeed`'s `colorStops` branch returns `sampleStopColors(stops, pts, base).map(pigmentFromHex)` while keeping its three guards (no stops, vector anchors present, null base) and delegating to `resolveStrokeColors` | ✓ VERIFIED | `engineAdapter.ts:322-337`: guard 1 `stops === undefined \|\| stops.length === 0` → `resolveStrokeColors(stroke, pts)`; guard 2 `anchors !== undefined && anchors.length > 0` → `resolveStrokeColors(stroke, pts)`; guard 3 `base === null` → `null`; then `:336` `return sampleStopColors(stops, pts, base).map((hex) => pigmentFromHex(hex))`; import at `:37`. `engineAdapter.test.ts` gradient ramp test (stops `[{i:0,'#ff0000'},{i:3,'#00ff00'}]` on x 0.1..0.6 → `#ff0000,#aa5500,#55aa00,#00ff00,#00ff00,#00ff00`) + dense round-trip test; the four guard tests untouched. `engineAdapter.test.ts` 83 passed (8 skipped). |
| 3 | fsi-02: the live stroke carries one per-sample pigment on every processed coalesced sample — the move handler calls `setAquarelleLiveSampleColor(sample, colour)` then `pushAquarelleColorStop(colour, k)` unconditionally (outside the colour-change guard), the press handler also calls `setAquarelleLiveSampleColor(event, hex)` when the press sample is non-null (`pushAquarelleLivePigment(hex)` stays as the press base), no mid-stroke `pushAquarelleLivePigment` call remains, and the layer sink records every pushed stop (no same-colour skip) | ✓ VERIFIED | `PhysicsPaintStudio.tsx:3194-3199`: `setAquarelleLiveSampleColor(sample, colour); pushAquarelleColorStop(colour, k); if (colour.toLowerCase() !== autoColorCurrentRef.current?.toLowerCase()) { autoColorCurrentRef.current = colour; autoColorPendingColorRef.current = colour; }` — dense stop push is outside the guard; press `:3088-3095` `pushAquarelleLivePigment(hex); setAquarelleLiveSampleColor(event, hex);`; adopt branch `:3164-3166` keeps `setAquarelleLiveSampleColor(sample, hex); pushAquarelleColorStop(hex, k);` and drops the live-pigment push; grep `pushAquarelleLivePigment` in the Studio = only the import (`:300`) and the press call (`:3091`) → count `pushAquarelleLivePigment(hex)` = 1; layer sink `AquarelleCanvasLayer.tsx:1195+`: no `currentColour` (identifier gone), `stopIndex = Math.max(0, (samples?.length ?? 0) - pending) + offset`, same-index pop + push kept. App tests green (below); `aquarelleRecordState.colorStopsRecord.test.ts` gained `expect(LAYER_SOURCE).not.toContain('currentColour')`; `aquarelleColorPicker.test.ts:872` now `toBe(1)`; `PhysicsPaintStudio.test.ts` gained the press pin, `not.toContain('pushAquarelleLivePigment(')`, count 1 and the ordering asserts. |
| 4 | fsi-02: live and replay run the same `advanceSample` path — `pig[i]` equals the feed pigment at index i for every dense stop, so live vs replay screen digests are byte-equal (probe `liveVsReplay.digestsEqual` true, not tolerated drift) | ✓ VERIFIED | `Engine.ts:4471` `this.callbacks.onSamplePigment?.(e)` → sample `pig`; `:4683` `s.pigFrom = s.pigTo = q.pig ?? null`; `:4808` `s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null`; `:4531-4542` `pigmentAt` (null when from or to is null, to when from === to, else lerp); `:4564` `stampScripted` swaps pigment around the stamp. Adapter replay feeds the same series (`feedDueSample` `samplePigment = active.colors[active.index]` → `scriptBegin` 10th arg / `scriptMove` 8th arg at `:738/:749`; `colors = resolveStrokeColorFeed(...)` at `:921/:948/:977`). Fresh headless-Chrome probe run: `watercolor-gradient` `pass: true`, `rows.liveVsReplay.digestsEqual: true`, `liveDigest` = `replayDigest` = `f47566c9`; `rows.replayDigest` `digestA === digestB` `f47566c9`, `noStopsDiffers: true` (`6a1f4111`); `rows.stops.sampleColours` = the 17-sample `sampleStopColors` series (`#cc2222` ×4, `#a22b44`, …, `#2244aa`). |
| 5 | fsi-03: the record format is unchanged — `colorStops` stays the same field, no codec/schema/validation change, the Quick 10 codec tests stay green, and every pre-existing baseline file is byte-identical (only `baselines/watercolor-gradient.json` is added) | ✓ VERIFIED | `git diff --name-only 761c7e1e8..HEAD` touches no `codec.ts`, `toStudioStroke.ts`, `scriptTimelineCodec.ts`, `physicsPaintRotoScriptSchema.ts`, `payload/colorStops.test.ts` (grep empty); record spread unchanged `AquarelleCanvasLayer.tsx:1092` `...(stops.length > 0 ? { colorStops: stops } : {})`; `colorStops.test.ts` 25 tests green; `git diff --name-status 761c7e1e8..HEAD -- .../baselines` = only `A .../baselines/watercolor-gradient.json` (215 lines added, no other baseline modified). |
| 6 | fsi-04: the probe scenario `watercolor-gradient` exists (rows `ramp`, `replayDigest`, `liveVsReplay`, `stops`) with committed baseline `baselines/watercolor-gradient.json`, `compare.mjs watercolor-gradient` passes (mode 1 committed equality), harness tests pin registration + baseline structure + thresholds, and the skill docs (`SKILL.md`, `references/auto-color.md`, `references/keywords.md`) document the gradient law, dense stops and the per-sample pigment channel | ✓ VERIFIED | `probe.ts:17817-18038` the scenario block (4 rows, `gradientStops` i = 4/8/12/16 with `mixSrgbHex` colours `#a22b44/#773366/#4d3c88/#2244aa`, `sampleStopColors` at `:17854`, live arm queues `pig: pigmentFromHex(sampleColours[i]!)` at `:17994`, `watercolorGradientCapture` `:18027`); registration points `:12854` (solidScene chain), `:13471` (`let watercolorGradientCapture`), `:18704` (early return), `:19193` (report), `:19242` (spread), `:19346` (closed list), `:19353` (message); `probe.ts:295` `import { sampleStopColors } from '../../src/vector/spine'`. `run.mjs:404` usage doc block, `:438` usage bracket, `:512` closed list, `:514` message (scene inserted after `"photo-tips", `), `:640-641` default sheet 512. Baseline: gate/scenario `watercolor-gradient`, brush `round`, 512×512, verdict `MEDIUM-ENGINE CAPTURED`, `pass: true`, rows keys exactly `['ramp','replayDigest','liveVsReplay','stops']`, all four `pass: true`, thresholds `{fieldZeroMax: 0.000001, blueSpanMin: 0.13, rightBlueShareMin: 0.17}`. Fresh probe re-run reproduced `paper 68a5bd9a / transparent f47566c9 / white 60b774a7 / pigment 603a0add`; `node compare.mjs watercolor-gradient` → `RESULT: PASS — all 12 fields equal`. `harness.test.ts` `:5177+` new describe (`registration pins`, `baseline structure`, `thresholds echo`, `ramp evidence`, `replay digest + live parity`, `stops evidence`) — 275 tests green; the sorted baseline list gained `watercolor-gradient.json` after `watercolor-50.json` and the usage-bracket/closed-list pins were extended. Skill docs: `SKILL.md:137-212,548-552` (dense stops, gradient law, `sampleStopColors`, `watercolor-gradient` probe row), `auto-color.md:191-353` (per-sample pigment, replay gradient law, probe scene, UAT history 2027-01-01), `keywords.md` the single `Keywords:` line appended with all ten new terms. |
| 7 | Gates: `pnpm --dir packages/efx-watercolor build` succeeds (dist exports `sampleStopColors`), package vitest green, app `tsc --noEmit` green, app vitest on the touched files green, no new dependency added, no dev server started, nothing pushed | ✓ VERIFIED | `pnpm --dir packages/efx-watercolor build` → ESM + DTS Build success (exit 0); `pnpm --dir packages/efx-watercolor run check` → exit 0; `pnpm --dir packages/efx-watercolor exec vitest run` → 80 files, 2185 passed \| 8 skipped; `pnpm --dir app exec tsc --noEmit` → exit 0; `pnpm --dir app exec vitest run <4 touched files>` → 677 passed; `dist/index.mjs` exports `sampleStopColors` (`typeof === 'function'`); `git diff 761c7e1e8..HEAD -- '*package.json' pnpm-lock.yaml` empty (no dependency change); `git log origin/dev..HEAD --oneline` = the 3 quick commits and `git branch -r --contains ed3359e98` empty (nothing pushed); no dev server was started by this verification. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/vector/spine.ts` | `sampleStopColors` gradient twin | ✓ VERIFIED | `:540-584` export; JSDoc `:518-539`; zero imports; helpers reused (`distance` `:108`, `normaliseAnchorColor`, `anchorColorChannels`, `formatAnchorColor`, `mixAnchorColor`); wired into `engineAdapter.ts` and `probe.ts`. |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `resolveStrokeColorFeed` gradient branch | ✓ VERIFIED | import `:37`; JSDoc `:301-321` rewritten; body `:322-337` with the three guards + `sampleStopColors(...).map(pigmentFromHex)`; `feedDueSample` `samplePigment` `:710-711` → `scriptBegin` `:738` / `scriptMove` `:749`; call sites `:921/:948/:977`. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | press sample pigment, dense stop push, no mid-stroke live pigment | ✓ VERIFIED | press `:3091-3094`; adopt `:3164-3166`; move `:3194-3199` (stop push outside the guard); comments rewritten `:3009-3012` (no `(pushAquarelleLivePigment).` literal left) and `:3186-3193`; `pushAquarelleLivePigment` occurrences = import + the single press call. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | stop sink without same-colour skip | ✓ VERIFIED | `:1186-1203` rewritten comment + sink; `currentColour` gone; `stopIndex` formula, same-index pop and push kept; `onSamplePigment` `:999-1002` reads `getAquarelleLiveSampleColor(event)` → `pigmentFromHex`; record spread `:1092`. |
| `packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json` | new committed baseline | ✓ VERIFIED | 4548 bytes; gate/scenario `watercolor-gradient`, brush `round`, 512×512, verdict `MEDIUM-ENGINE CAPTURED`, `pass: true`, 4 rows all pass, thresholds echoed; reproduced fresh by `run.mjs`. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `watercolor-gradient` scene | ✓ VERIFIED | `:17817-18038`; import `:295`; capture `:13471`; chain `:12854`; early return `:18704`; report `:19193`; spread `:19242`; closed list `:19346`; message `:19353`. |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | gradient law + dense stops + per-sample pigment + probe row | ✓ VERIFIED | `:137-212` dense stops / gradient law / `watercolor-gradient` probe bullet; Seams table `:548` Continuous re-sample, `:550` `colorStops` payload + replay, `:552` `watercolor-gradient` probe row. |
| `.claude/skills/efx-paint-auto-color/references/auto-color.md` | move handler / per-sample pigment / stop sink / replay law / probe / UAT history | ✓ VERIFIED | `:191-193` per-sample pigment channel; `:222` stop sink; `:239-243` replay gradient law; `:284-292` probe scene; `:348-353` UAT history 2027-01-01 quick 270101-fsi. |
| `.claude/skills/efx-paint-auto-color/references/keywords.md` | new terms on the Keywords line | ✓ VERIFIED | the single `Keywords:` line now ends `sampleStopColors, gradient law, linear sRGB, arc-length station, dense color stops, per-sample colour series, watercolor-gradient, watercolor-gradient.json, press sample pigment, Sample.pig.` |
| `.planning/quick/270101-fsi-…/270101-fsi-SUMMARY.md` | evidence + decisions + acceptance rows PENDING | ✓ VERIFIED | exists (untracked); records per-requirement changes, gates verbatim, design decisions, deviation 1 (row (c) pass clause), acceptance rows 1-6 verbatim marked `PENDING — live UAT`, commits `ed3359e98` / `a381e3de4` / `3664aba89`. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `packages/efx-watercolor/src/vector/spine.ts` | `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `sampleStopColors` import → `resolveStrokeColorFeed` colorStops branch → `feedDueSample` `samplePigment` → `scriptBegin`/`scriptMove` `pig` | WIRED | `engineAdapter.ts:37` import (beside `sampleVectorColors`), `:336` `sampleStopColors(stops, pts, base).map(pigmentFromHex)`, `:710-711` `active.colors[active.index]`, `:738`/`:749` pig args. |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `packages/efx-watercolor/src/playground/Engine.ts` | `feedDueSample` → `advanceSample` `pigFrom`/`pigTo` → `pigmentAt` (same path live and scripted) | WIRED | `Engine.ts:4683` first-sample `s.pigFrom = s.pigTo = q.pig ?? null`; `:4808` `s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null`; `:4531-4542` `pigmentAt`; `:4564` `stampScripted`; live side `:4471` `onSamplePigment?.(e)` → `:4472` sample `pig` → `:4473` queue. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | unconditional `pushAquarelleColorStop(colour, k)` after `setAquarelleLiveSampleColor` → `registerAquarelleColorStopSink` → `strokeColorStops` | WIRED | `PhysicsPaintStudio.tsx:3194-3195`; `pushAquarelleColorStop` `aquarelleRecordState.ts:783-785` calls `colorStopSink`; layer registers `registerAquarelleColorStopSink((hex, offset = 0) => { … })` at `AquarelleCanvasLayer.tsx:1195`. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `liveSampleColors` WeakMap (`setAquarelleLiveSampleColor` / `getAquarelleLiveSampleColor`) → `onSamplePigment(event)` → `pigmentFromHex` → `Sample.pig` | WIRED | WeakMap `aquarelleRecordState.ts:797-805`; layer import `getAquarelleLiveSampleColor` `:78`, callback `:999-1002`; engine `onSamplePigment` type `Engine.ts:273`, call `:4471`. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `registerAquarelleColorStopSink` without the same-colour skip → `strokeColorStops` → record `colorStops` | WIRED | `AquarelleCanvasLayer.tsx:1195-1203` sink (no skip), `:1014-1015` drain at stroke end, `:1092` `...(stops.length > 0 ? { colorStops: stops } : {})`. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/src/vector/spine.ts` | `sampleStopColors` → per-sample live queue `pig` | WIRED | `probe.ts:295` import `'../../src/vector/spine'`; `:17854` `sampleColours = sampleStopColors(gradientStops, points, BLENDER_MIX_RED)`; `:17994` `pig: pigmentFromHex(sampleColours[i]!)`. |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | `packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json` | registration pins + baseline structure + thresholds echo + row evidence | WIRED | `harness.test.ts:5177+` describe: PROBE/RUN registration pins, rows keys, gate/scenario/brush/size/verdict/pass, thresholds `toEqual` literal, ramp columns monotonic + midpoint bracket + span, replay `digestsEqual`/`noStopsDiffers`, live `digestsEqual` + `liveMid` checks, stops count/indices/colours/sampleColours; 275 tests green. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `resolveStrokeColorFeed` (replay pigment series) | `Pigment[]` feed | recorded `colorStops` → `sampleStopColors(stops, pts, base)` → `pigmentFromHex` → `active.colors[active.index]` → `scriptMove` `pig` | Yes — probe `sampleColours` (17 entries) is the live `sampleStopColors` series; replay digest `f47566c9` equals the live arm and the two replays | ✓ FLOWING |
| Live per-sample pigment (`onSamplePigment` seam) | `liveSampleColors` WeakMap entry per coalesced event | Studio `setAquarelleLiveSampleColor(sample, colour)` (dense, every processed sample) → layer `getAquarelleLiveSampleColor(event)` → `pigmentFromHex` → `Sample.pig` → `pigFrom`/`pigTo` → `pigmentAt` | Yes — probe live arm queues the same series as `pig`; live digest `f47566c9` = replay digest (byte-equal) | ✓ FLOWING |
| `baselines/watercolor-gradient.json` | rows `ramp`/`replayDigest`/`liveVsReplay`/`stops` | run.mjs headless-Chrome capture of the scene | Yes — fresh re-run reproduces `68a5bd9a / f47566c9 / 60b774a7 / 603a0add`; compare PASS all 12 fields | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package tests touched by the quick | `pnpm --dir packages/efx-watercolor exec vitest run src/vector/spine.test.ts src/adapter/engineAdapter.test.ts src/payload/colorStops.test.ts` | 3 files, 151 passed \| 8 skipped | ✓ PASS |
| Full package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | 80 files, 2185 passed \| 8 skipped | ✓ PASS |
| Harness pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 275 passed | ✓ PASS |
| App tests touched by the quick | `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts src/components/physic-paint/view/aquarelleAutoColor.test.ts` | 4 files, 677 passed | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Package build + dist export | `pnpm --dir packages/efx-watercolor build`; `node -e "import('./packages/efx-watercolor/dist/index.mjs')…"` | ESM + DTS build success; `typeof sampleStopColors === 'function'` | ✓ PASS |
| `sampleStopColors` behavior on dist | node spot-check of 13 plan cases (base-before/linear/held-last, arc-length-not-index, 3 stops, single stop, malformed, clamps i=99/-3/NaN, `#ABC` base, empty stops verbatim, bad base verbatim, `[]` points, one point) | ALL OK | ✓ PASS |
| Probe `watercolor-gradient` fresh run | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-gradient --scenario watercolor-gradient` | exit 0; 512×512; `68a5bd9a / f47566c9 / 60b774a7 / 603a0add`; rows all pass; `digestsEqual true` | ✓ PASS |
| Probe baseline compare (mode 1) | `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient` | `RESULT: PASS — all 12 fields equal (watercolor-gradient vs baseline)` | ✓ PASS |
| Identity gates re-run + compare | `run.mjs --gate color-stops --scenario color-stops` + compare; `run.mjs --gate neutral-identity` + compare; `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + compare | all exit 0; three `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| Baseline directory status | `git diff --name-status 761c7e1e8..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` | only `A …/watercolor-gradient.json` (no pre-existing baseline modified) | ✓ PASS |
| Branch not pushed | `git log origin/dev..HEAD --oneline`; `git branch -r --contains ed3359e98` | 3 quick commits, no remote branch contains them | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `watercolor-gradient` (fresh headless-Chrome run) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-gradient --scenario watercolor-gradient` | exit 0; `pass: true`; rows `ramp: true, replayDigest: true, liveVsReplay: true, stops: true`; live/replay `f47566c9` | ✓ PASS |
| committed baseline compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient` | `RESULT: PASS — all 12 fields equal (watercolor-gradient vs baseline)` | ✓ PASS |
| `color-stops` identity (single-stop i = 8 under the gradient law) | `run.mjs --gate color-stops --scenario color-stops` + `compare.mjs color-stops` | exit 0; `PASS — all 12 fields equal (color-stops vs baseline)`; digests `24e0ee27 / 5c5105b8 / 725576b2 / ffea3f6c` | ✓ PASS |
| `neutral-identity` identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | exit 0; `PASS — all 12 fields equal (neutral-identity vs baseline)` | ✓ PASS |
| `watercolor-50` identity | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | exit 0; `PASS — all 12 fields equal (watercolor-50 vs baseline)`; digests `2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| fsi-01 | plan 01 Task 1 | colorStops gradient law — `sampleStopColors` arc-length linear sRGB twin + `resolveStrokeColorFeed` gradient branch | ✓ SATISFIED | Truths 1-2: `spine.ts:540` export; `engineAdapter.ts:322-337` guards + `sampleStopColors(...).map(pigmentFromHex)`; 8 new spine tests + 2 engineAdapter tests green. |
| fsi-02 | plan 01 Task 2 | live per-sample pigment — dense colorStops, press sample pigment, no mid-stroke setPigment; live = replay byte-exact | ✓ SATISFIED | Truths 3-4: `PhysicsPaintStudio.tsx:3094/3164-3166/3194-3199`; `AquarelleCanvasLayer.tsx:1195-1203`; probe `liveVsReplay.digestsEqual true` `f47566c9` from a fresh run. |
| fsi-03 | plan 01 Tasks 1 + 3 | record unchanged — same `colorStops` field, no codec/schema/validation change, Quick 10 codec tests green, baselines byte-identical | ✓ SATISFIED | Truth 5: no codec/schema file in the diff; `colorStops.test.ts` 25 tests green; only `watercolor-gradient.json` added in baselines. |
| fsi-04 | plan 01 Task 3 | `watercolor-gradient` probe + baseline + harness pins + skill docs + SUMMARY | ✓ SATISFIED | Truth 6: `probe.ts:17817-18038`; baseline committed; compare PASS; harness describe `:5177+`; SKILL.md / auto-color.md / keywords.md updated; SUMMARY records the gates and rows PENDING. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers in the added diff lines; no `console.log`/`console.debug` added to production files; no stub or placeholder; `spine.ts` keeps zero imports and no RNG; no `.skip`/`.only` added to touched tests; payload/codec/AQTL/schema untouched; no new dependency. |

### Human Verification Required

The SPEC's 6 live-UAT acceptance rows are pending (SUMMARY marks them `PENDING — live UAT`; project rule: no done before UAT). All automated evidence is green.

#### 1. Watercolor photo gradient — portrait photo

**Test:** Watercolor, Auto-color ON, Photo source, Re-sample ≈ 5 px, a portrait photo — paint a stroke.
**Expected:** the stroke takes the photo's colours along its length — the colour glides between the sampled points (a gradient, not one colour).
**Why human:** Live UAT acceptance row 1 — PENDING. The rendered gradient look across a real photo is a visual behaviour not observable in unit tests.

#### 2. Sweep across a photo colour edge

**Test:** Sweep across a photo colour edge.
**Expected:** the colour follows the edge; no step halo longer than the stop interval.
**Why human:** Live UAT acceptance row 2 — PENDING. Visual edge-following on a live photo.

#### 3. Re-sample 0 (default)

**Test:** Re-sample 0 (default).
**Expected:** today's press-only behaviour untouched.
**Why human:** Live UAT acceptance row 3 — PENDING. Regression check in the running Studio.

#### 4. Undo / redo, forced re-render, bake, Play Script

**Test:** Undo / redo, forced re-render, bake, Play Script.
**Expected:** the same gradient — live = committed.
**Why human:** Live UAT acceptance row 4 — PENDING. Live replay through the app surfaces; the probe `liveVsReplay` digest parity is the automated proxy.

#### 5. Medium photo tips stroke / vector path

**Test:** Medium photo tips stroke / vector path.
**Expected:** untouched — their own colour laws.
**Why human:** Live UAT acceptance row 5 — PENDING. Regression check of the other colour paths.

#### 6. Grid 2 / 4 / 16 px

**Test:** Grid 2 / 4 / 16 px.
**Expected:** the average changes the sampled colours as before (auto-color law).
**Why human:** Live UAT acceptance row 6 — PENDING. Sampled-colour grid behaviour in the running Studio.

### Gaps Summary

No gaps. All 7 must-haves truths verified, all 10 artifacts pass, all 7 key links wired, no blocker anti-patterns. Automated status: every gate green (package build/check, 2185 package tests, 275 harness tests, app tsc, 677 touched app tests, fresh watercolor-gradient probe + compare, and the color-stops / neutral-identity / watercolor-50 identity gates byte-identical; only the new `watercolor-gradient.json` baseline added).

One documented deviation from the plan's prose (recorded in the SUMMARY, verified in code): the probe's `liveVsReplay` row (c) pass clause is `liveDigestArm === replayDigestArm && liveMid.blueShare >= thresholds.rightBlueShareMin && liveMid.blueShare > rampColumns[0]!.blueShare` (not `liveMid.blueShare > liveMid.redShare`), with thresholds `blueSpanMin: 0.13`, `rightBlueShareMin: 0.17` at half margin of the measured capture (`blueSpan 0.2662`, `liveMid.blueShare 0.373`). The digests are byte-equal (`f47566c9` both arms); the wet-advection shift explains the mid-window share. The must-have truth (probe rows exist, baseline committed, compare PASS, harness pins, docs) holds regardless.

Live UAT (SPEC acceptance rows 1-6) remains pending — hence `human_needed`.

---

_Verified: 2027-01-01T11:19:15Z_
_Verifier: Claude (gsd-verifier)_
