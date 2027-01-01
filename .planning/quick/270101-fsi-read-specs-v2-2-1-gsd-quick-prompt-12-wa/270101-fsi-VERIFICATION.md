---
phase: 270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa
verified: 2027-01-01T11:43:50Z
status: passed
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
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/vector/spine.test.ts
  - packages/efx-watercolor/src/vector/spine.ts
covered_digest: "v5:sha256:b04476e4d8d60a3d3e4b3992f4791da079b2f898a308f81976d9c1342301392c"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 7/7
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Quick 270101-fsi: watercolor photo-colour gradient — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-12-watercolor-photo-colour.md` and implement it exactly. Scope: watercolor photo-colour — the hand-drawn paint stroke carries a colour per point: the Quick 10 re-sample stops every `autoColorResamplePx` px of travel (grid `autoColorGridPx` 2/4/16 unchanged, photo/canvas source); the colour interpolates linearly in sRGB between consecutive stops along the path (the vector `sampleVectorColors` law); the per-sample pigment rides the engine's own channel (`Sample.pig` -> `pigFrom`/`pigTo` -> `pigmentAt`, the same `advanceSample` path live and scripted) instead of `setPigment` — live = committed; `colorStops` record unchanged; probe a watercolor stroke across a photo gradient + replay digest + live-vs-replay; skill docs; every existing record and baseline byte-identical.
**Verified:** 2027-01-01T11:43:50Z
**Status:** passed
**Re-verification:** Yes — tree refresh after the prior pass at HEAD `08159983b` (the only delta is the `references/auto-color.md` UAT-history entry replacing "live UAT PENDING" with the UAT round 1 `cfa642d77` note and the artist approval record)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | fsi-01: `sampleStopColors` is exported from `packages/efx-watercolor/src/vector/spine.ts` (re-exported through `payload/index.ts`), takes `(stops, points, baseColor)` with a structural stop type, imports nothing, and interpolates linearly in sRGB between consecutive stops keyed by sample ARC LENGTH; base before the first stop, last stop colour held, malformed stop colours fall back to the base, `stop.i` clamps to `[0, points.length - 1]`, empty stops return the base verbatim per point, empty points return `[]` | ✓ VERIFIED | Unchanged since the prior pass (no code delta; git status shows only `auto-color.md` + this report). `spine.ts:540` export; zero `import` lines and no RNG (grep empty); re-exported `payload/index.ts:9`; rebuilt `dist/index.mjs` `typeof sampleStopColors === 'function'` (checked this pass). `spine.test.ts` describe present; `spine.test.ts` 51 tests green this pass. |
| 2 | fsi-01: `resolveStrokeColorFeed`'s `colorStops` branch returns `sampleStopColors(stops, pts, base).map(pigmentFromHex)` while keeping its three guards (no stops, vector anchors present, null base) and delegating to `resolveStrokeColors` | ✓ VERIFIED | `engineAdapter.ts:37` import (beside `sampleVectorColors`); `:322-337` — guard 1 absent/empty stops → `resolveStrokeColors`, guard 2 anchors defined and non-empty → `resolveStrokeColors`, guard 3 null base → `null`; `:336` `return sampleStopColors(stops, pts, base).map((hex) => pigmentFromHex(hex))`; call sites `:921/:948/:977`. `engineAdapter.test.ts` 83 tests (8 skipped) green this pass. |
| 3 | fsi-02: the live stroke carries one per-sample pigment on every processed coalesced sample — the move handler calls `setAquarelleLiveSampleColor(sample, colour)` then `pushAquarelleColorStop(colour, k)` unconditionally (outside the colour-change guard), the press handler also calls `setAquarelleLiveSampleColor(event, hex)` when the press sample is non-null (`pushAquarelleLivePigment(hex)` stays as the press base), no mid-stroke `pushAquarelleLivePigment` call remains, and the layer sink records every pushed stop (no same-colour skip) | ✓ VERIFIED | `PhysicsPaintStudio.tsx:3094` `setAquarelleLiveSampleColor(event, hex)` in the press block; grep `pushAquarelleLivePigment(` in the Studio = 1 (the press call only); move handler `setAquarelleLiveSampleColor(sample, colour)` then unconditional `pushAquarelleColorStop(colour, k)`, change guard only writes the refs. Layer sink `AquarelleCanvasLayer.tsx:1201` `const stopIndex = (samples?.length ?? 0) + offset;` (UAT round 1 fix `cfa642d77`), no same-colour skip (`currentColour` absent), same-index pop + push kept. Touched app tests 677 passed this pass. |
| 4 | fsi-02: live and replay run the same `advanceSample` path — `pig[i]` equals the feed pigment at index i for every dense stop, so live vs replay screen digests are byte-equal (probe `liveVsReplay.digestsEqual` true, not tolerated drift) | ✓ VERIFIED | `Engine.ts` pig channel unchanged (`onSamplePigment` callback `:273`, queue plant `:4472`, first-sample `:4684`, `advanceSample` `:4809`, `pigmentAt` `:4532`). Fresh captures from the prior pass at this HEAD (`/tmp/medium-engine/watercolor-gradient.json`, 12:41) re-compared this pass: `compare.mjs watercolor-gradient` → `RESULT: PASS — all 12 fields equal`, baseline carries `liveVsReplay.digestsEqual: true` (`liveDigest` = `replayDigest` = `f47566c9`), `replayDigest` pass, `stops` pass (4 stops at [4, 8, 12, 16]). |
| 5 | fsi-03: the record format is unchanged — `colorStops` stays the same field, no codec/schema/validation change, the Quick 10 codec tests stay green, and every pre-existing baseline file is byte-identical (only `baselines/watercolor-gradient.json` is added) | ✓ VERIFIED | `git diff --name-only 761c7e1e8..HEAD` touches no `payload/codec.ts`, `toStudioStroke.ts`, `scriptTimelineCodec.ts`, `physicsPaintRotoScriptSchema.ts`, `payload/colorStops.test.ts` (grep empty); `payload/colorStops.test.ts` 25 tests green this pass; `git diff --name-status 761c7e1e8..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` = only `A …/watercolor-gradient.json`; identity compares re-run this pass on the captures from the prior run at this HEAD: `color-stops`, `neutral-identity`, `watercolor-50` all `RESULT: PASS — all 12 fields equal`. |
| 6 | fsi-04: the probe scenario `watercolor-gradient` exists (rows `ramp`, `replayDigest`, `liveVsReplay`, `stops`) with committed baseline `baselines/watercolor-gradient.json`, `compare.mjs watercolor-gradient` passes (mode 1 committed equality), harness tests pin registration + baseline structure + thresholds, and the skill docs (`SKILL.md`, `references/auto-color.md`, `references/keywords.md`) document the gradient law, dense stops and the per-sample pigment channel | ✓ VERIFIED | `probe.ts` `:12854` scenario chain, `:17817` block, `:18704` early return, `:295` `sampleStopColors` import; baseline exists and compares PASS (above); `harness.test.ts` 275 tests green this pass (registration pins, baseline structure, thresholds echo); skill docs: `SKILL.md` / `auto-color.md` / `keywords.md` carry the gradient law + dense stops + per-sample pigment channel. **This refresh's delta:** `references/auto-color.md:352-361` UAT-history entry now reads "UAT round 1 `cfa642d77` (dense stop index = `samples.length + offset` — the `pendingSampleCount` subtraction broke strict ascent on an undrained queue, save refused `engine.colorStops`); UAT APPROVED (artist) 2027-01-01 (6/6 rows)" — the prior pass's info item (stale "live UAT PENDING") is resolved; no "PENDING" remains in the file; the text matches the SUMMARY's "APPROVED (artist live UAT 2027-01-01)" rows 1-6 table. SUMMARY records the approval (6/6 rows); `STATE.md` records it. |
| 7 | Gates: `pnpm --dir packages/efx-watercolor build` succeeds (dist exports `sampleStopColors`), package vitest green, app `tsc --noEmit` green, app vitest on the touched files green, no new dependency added, no dev server started, nothing pushed | ✓ VERIFIED | Re-run this pass at HEAD `08159983b`: `pnpm --dir packages/efx-watercolor exec vitest run` on spine + engineAdapter + colorStops → 3 files, 151 passed \| 8 skipped; harness → 275 passed; `pnpm --dir app exec vitest run` on the 4 touched files → 4 files, 677 passed; `pnpm --dir app exec tsc --noEmit` → exit 0; `dist/index.mjs` exports `sampleStopColors` (`typeof === 'function'`); `git diff --name-only 761c7e1e8..HEAD -- '*package.json' pnpm-lock.yaml` empty (no dependency change); `git log origin/dev..HEAD --oneline` = 7 commits, `git branch -r --contains HEAD` empty (nothing pushed); package build + `run check` and the full 80-file package suite (2185 passed \| 8 skipped) were green at this same HEAD in the prior pass and no code file changed since; no dev server started by this verification. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/vector/spine.ts` | `sampleStopColors` gradient twin | ✓ VERIFIED | `:540` export; zero imports; no RNG; wired into `engineAdapter.ts:37/:336` and `probe.ts:295/:17854`; dist export verified this pass. |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `resolveStrokeColorFeed` gradient branch | ✓ VERIFIED | import `:37`; JSDoc `:311`; `:336` `sampleStopColors(...).map(pigmentFromHex)` behind the three guards; 83 tests green. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | press sample pigment, dense stop push, no mid-stroke live pigment | ✓ VERIFIED | press `:3094` `setAquarelleLiveSampleColor(event, hex)`; adopt + move push the dense stop unconditionally; `pushAquarelleLivePigment(` occurrences = 1 (press). |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | stop sink without same-colour skip | ✓ VERIFIED | `:1201` `stopIndex = (samples?.length ?? 0) + offset` (UAT round 1 fix `cfa642d77`), no skip, no `currentColour`, same-index pop + push kept. |
| `packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json` | new committed baseline | ✓ VERIFIED | exists; `compare.mjs watercolor-gradient` PASS all 12 fields; only baseline added in `761c7e1e8..HEAD`. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `watercolor-gradient` scene | ✓ VERIFIED | `:17817` block; `:18704` early return; `:12854` closed chain; harness pins green. |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | gradient law + dense stops + per-sample pigment + probe row | ✓ VERIFIED | documents dense stops, the `stopIndex = samples.length + offset` note, per-sample pigment, gradient law, `watercolor-gradient` probe. |
| `.claude/skills/efx-paint-auto-color/references/auto-color.md` | move handler / per-sample pigment / stop sink / replay law / probe / UAT history | ✓ VERIFIED | `:352-361` UAT-history entry updated this refresh: Quick 12 gradient law + UAT round 1 `cfa642d77` + "UAT APPROVED (artist) 2027-01-01 (6/6 rows)" (stale "live UAT PENDING" removed). |
| `.claude/skills/efx-paint-auto-color/references/keywords.md` | new terms on the Keywords line | ✓ VERIFIED | single `Keywords:` line ends with the ten new terms (`sampleStopColors … Sample.pig.`). |
| `.planning/quick/270101-fsi-…/270101-fsi-SUMMARY.md` | evidence + decisions + UAT record | ✓ VERIFIED | committed (`165892ef6`, updated `08159983b`); "APPROVED (artist live UAT 2027-01-01)" rows 1-6 all APPROVED; UAT round 1 fix `cfa642d77` recorded. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `packages/efx-watercolor/src/vector/spine.ts` | `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `sampleStopColors` import → `resolveStrokeColorFeed` colorStops branch → `feedDueSample` `samplePigment` → `scriptBegin`/`scriptMove` `pig` | WIRED | `engineAdapter.ts:37` import, `:336` `sampleStopColors(stops, pts, base).map(pigmentFromHex)`; call sites `:921/:948/:977`. |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `packages/efx-watercolor/src/playground/Engine.ts` | `feedDueSample` → `advanceSample` `pigFrom`/`pigTo` → `pigmentAt` (same path live and scripted) | WIRED | `Engine.ts` unchanged: `:4684` first-sample, `:4809` `s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null`, `:4532` `pigmentAt`, `:4565` scripted, live `:4472` `onSamplePigment?.(e)`. Probe live digest `f47566c9` = replay digest. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | unconditional `pushAquarelleColorStop(colour, k)` after `setAquarelleLiveSampleColor` → `registerAquarelleColorStopSink` → `strokeColorStops` | WIRED | Studio move handler pushes the stop outside the colour-change guard; `pushAquarelleColorStop` `aquarelleRecordState.ts:783-785` calls the sink; layer registers it at `AquarelleCanvasLayer.tsx:1199`. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `liveSampleColors` WeakMap (`setAquarelleLiveSampleColor` / `getAquarelleLiveSampleColor`) → `onSamplePigment(event)` → `pigmentFromHex` → `Sample.pig` | WIRED | WeakMap `aquarelleRecordState.ts:797-805`; layer callback `:999-1002`; engine `onSamplePigment` `Engine.ts:273/:4472`. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `registerAquarelleColorStopSink` without the same-colour skip → `strokeColorStops` → record `colorStops` | WIRED | Sink `:1199-1204` (no skip; `stopIndex = (samples?.length ?? 0) + offset` after `cfa642d77`), record spread `:1092`; validation boundary `physicsPaintRotoScriptSchema.ts:647/:996` (strict ascent) satisfied; artist re-test passed (SUMMARY rows). |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/src/vector/spine.ts` | `sampleStopColors` → per-sample live queue `pig` | WIRED | `probe.ts:295` import; `:17854` `sampleColours = sampleStopColors(gradientStops, points, BLENDER_MIX_RED)`; live arm queues `pig: pigmentFromHex(sampleColours[i]!)`. |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | `packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json` | registration pins + baseline structure + thresholds echo + row evidence | WIRED | harness 275 tests green this pass. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `resolveStrokeColorFeed` (replay pigment series) | `Pigment[]` feed | recorded `colorStops` → `sampleStopColors(stops, pts, base)` → `pigmentFromHex` → `scriptMove` `pig` | Yes — `sampleColours` (17 entries) live series; replay digest `f47566c9` equals the live arm and two replays | ✓ FLOWING |
| Live per-sample pigment (`onSamplePigment` seam) | `liveSampleColors` WeakMap entry per coalesced event | Studio `setAquarelleLiveSampleColor(sample, colour)` (dense) → layer `getAquarelleLiveSampleColor(event)` → `pigmentFromHex` → `Sample.pig` → `pigFrom`/`pigTo` → `pigmentAt` | Yes — probe live arm queues the same series as `pig`; live digest = replay digest byte-equal | ✓ FLOWING |
| `baselines/watercolor-gradient.json` | rows `ramp`/`replayDigest`/`liveVsReplay`/`stops` | run.mjs headless-Chrome capture of the scene | Yes — the capture compare PASS all 12 fields (this pass) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Dist export | `node -e "import('.../dist/index.mjs')…"` | `sampleStopColors: function` | ✓ PASS |
| Package vitest — gradient law + adapter + codec | `pnpm --dir packages/efx-watercolor exec vitest run src/vector/spine.test.ts src/adapter/engineAdapter.test.ts src/payload/colorStops.test.ts` | 3 files, 151 passed \| 8 skipped | ✓ PASS |
| Harness pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 1 file, 275 passed | ✓ PASS |
| App tests touched by the quick | `pnpm --dir app exec vitest run <4 touched files>` | 4 files, 677 passed | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Baseline compare (mode 1) | `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| Identity compares | `compare.mjs color-stops` / `neutral-identity` / `watercolor-50` | all `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| Baseline directory status | `git diff --name-status 761c7e1e8..HEAD -- …/baselines` | only `A …/watercolor-gradient.json` | ✓ PASS |
| Working tree delta | `git status --porcelain` | only `M references/auto-color.md` + `M 270101-fsi-VERIFICATION.md` | ✓ PASS |
| Branch not pushed | `git log origin/dev..HEAD --oneline`; `git branch -r --contains HEAD` | 7 commits ahead; no remote branch contains HEAD | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `watercolor-gradient` baseline equality | `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient` | PASS all 12 fields (capture from the prior pass at this HEAD, 12:41) | ✓ PASS |
| `color-stops` identity (single-stop i = 8 under the gradient law) | `compare.mjs color-stops` | `PASS — all 12 fields equal` | ✓ PASS |
| `neutral-identity` identity | `compare.mjs neutral-identity` | `PASS — all 12 fields equal` | ✓ PASS |
| `watercolor-50` identity | `compare.mjs watercolor-50` | `PASS — all 12 fields equal` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| fsi-01 | plan 01 Task 1 | colorStops gradient law — `sampleStopColors` arc-length linear sRGB twin + `resolveStrokeColorFeed` gradient branch | ✓ SATISFIED | Truths 1-2: `spine.ts:540`; `engineAdapter.ts:322-337`; tests green. |
| fsi-02 | plan 01 Task 2 | live per-sample pigment — dense colorStops, press sample pigment, no mid-stroke setPigment; live = replay byte-exact | ✓ SATISFIED | Truths 3-4: Studio press/move anchors, layer `stopIndex = (samples?.length ?? 0) + offset`, probe `digestsEqual true`. |
| fsi-03 | plan 01 Tasks 1 + 3 | record unchanged — same `colorStops` field, no codec change, codec tests green, baselines byte-identical | ✓ SATISFIED | Truth 5: no codec/schema in diff; `colorStops.test.ts` 25 green; only `watercolor-gradient.json` added; three identity compares PASS. |
| fsi-04 | plan 01 Task 3 | `watercolor-gradient` probe + baseline + harness pins + skill docs + SUMMARY | ✓ SATISFIED | Truth 6: compare PASS; harness 275 green; skill docs updated incl. the refreshed UAT-history entry; SUMMARY records the approval (6/6 rows). |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers or `console.log`/`console.debug` in the lines added since plan head; no stub; `spine.ts` zero imports, no RNG; no `.skip`/`.only` added; payload/codec/AQTL/schema untouched; no new dependency | — | None |
| — | — | The prior pass's Info item (stale "live UAT PENDING" in `references/auto-color.md`) is **resolved** — the entry now records the UAT round 1 `cfa642d77` fix and the artist approval (2027-01-01, 6/6 rows); no "PENDING" remains | — | None |

### Advisory (New Scope, Unevidenced)

None.

### Human Verification Required

None — the SPEC acceptance rows 1-6 were live-UAT verified by the artist on 2027-01-01 (6/6 APPROVED, recorded in the SUMMARY's "Artist live-UAT — APPROVED" section, in `references/auto-color.md`, and in `STATE.md`), after the UAT round 1 fix `cfa642d77`. No programmatic-only items remain (`behavior_unverified: 0`).

### Gaps Summary

No gaps. Tree refresh re-verification at HEAD `08159983b`: the only delta since the prior passed pass is the `references/auto-color.md` UAT-history entry update (the previous report's Info item — stale "live UAT PENDING" replaced by the UAT round 1 `cfa642d77` note and "UAT APPROVED (artist) 2027-01-01 (6/6 rows)"), which is accurate against the SUMMARY approval record. No code, record, baseline, or test changed. Quick regression re-checks are all green: 151 package tests on spine/engineAdapter/colorStops, 275 harness pins, 677 touched app tests, app `tsc --noEmit` exit 0, dist exports `sampleStopColors`, baseline compares PASS for `watercolor-gradient` and the three identity gates, only `watercolor-gradient.json` added to baselines, branch not pushed.

---

_Verified: 2027-01-01T11:43:50Z_
_Verifier: Claude (gsd-verifier)_
