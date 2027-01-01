---
phase: 270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/vector/spine.ts
  - packages/efx-watercolor/src/vector/spine.test.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-auto-color/references/auto-color.md
  - .claude/skills/efx-paint-auto-color/references/keywords.md
  - .planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md
autonomous: true
requirements: [fsi-01, fsi-02, fsi-03, fsi-04]
estimate:
  tokens: 95000
  raw_tokens: 95000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "fsi-01: sampleStopColors is exported from packages/efx-watercolor/src/vector/spine.ts (re-exported through payload/index.ts), takes (stops, points, baseColor) with a structural stop type, imports nothing, and interpolates linearly in sRGB between consecutive stops keyed by sample ARC LENGTH; the base colour precedes the first stop, the last stop colour is held, malformed stop colours fall back to the base, stop.i clamps to [0, points.length - 1], empty stops return the base verbatim per point, empty points return []."
    - "fsi-01: resolveStrokeColorFeed's colorStops branch returns sampleStopColors(stops, pts, base).map(pigmentFromHex) while keeping its three guards (no stops, vector anchors present, null base) and delegating to resolveStrokeColors."
    - "fsi-02: the live stroke carries one per-sample pigment on every processed coalesced sample — the move handler calls setAquarelleLiveSampleColor(sample, colour) then pushAquarelleColorStop(colour, k) unconditionally (outside the colour-change guard), the press handler also calls setAquarelleLiveSampleColor(event, hex) when the press sample is non-null (pushAquarelleLivePigment(hex) stays as the press base), no mid-stroke pushAquarelleLivePigment call remains, and the layer sink records every pushed stop (no same-colour skip)."
    - "fsi-02: live and replay run the same advanceSample path — pig[i] equals the feed pigment at index i for every dense stop, so live vs replay screen digests are byte-equal (probe liveVsReplay.digestsEqual true, not tolerated drift)."
    - "fsi-03: the record format is unchanged — colorStops stays the same field, no codec/schema/validation change, the Quick 10 codec tests stay green, and every pre-existing baseline file is byte-identical (only baselines/watercolor-gradient.json is added)."
    - "fsi-04: the probe scenario watercolor-gradient exists (rows ramp, replayDigest, liveVsReplay, stops) with committed baseline baselines/watercolor-gradient.json, compare.mjs watercolor-gradient passes (mode 1 committed equality), harness tests pin registration + baseline structure + thresholds, and the skill docs (SKILL.md, references/auto-color.md, references/keywords.md) document the gradient law, dense stops and the per-sample pigment channel."
    - "Gates: pnpm --dir packages/efx-watercolor build succeeds (dist exports sampleStopColors), package vitest green, app tsc --noEmit green, app vitest on the touched files green, no new dependency added, no dev server started, nothing pushed."
  artifacts:
    - "packages/efx-watercolor/src/vector/spine.ts (sampleStopColors)"
    - "packages/efx-watercolor/src/adapter/engineAdapter.ts (resolveStrokeColorFeed gradient branch)"
    - "app/src/components/physic-paint/PhysicsPaintStudio.tsx (press sample pigment, dense stop push, no mid-stroke live pigment)"
    - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx (stop sink without same-colour skip)"
    - "packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json"
    - "packages/efx-watercolor/probe/medium-engine/probe.ts (watercolor-gradient scene)"
    - ".claude/skills/efx-paint-auto-color/SKILL.md"
    - ".claude/skills/efx-paint-auto-color/references/auto-color.md"
    - ".claude/skills/efx-paint-auto-color/references/keywords.md"
    - ".planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md"
  key_links:
    - from: packages/efx-watercolor/src/vector/spine.ts
      to: packages/efx-watercolor/src/adapter/engineAdapter.ts
      via: "sampleStopColors import → resolveStrokeColorFeed colorStops branch → feedDueSample samplePigment → scriptBegin/scriptMove pig"
    - from: packages/efx-watercolor/src/adapter/engineAdapter.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "feedDueSample → advanceSample pigFrom/pigTo → pigmentAt (the same path live and scripted)"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "unconditional pushAquarelleColorStop(colour, k) after setAquarelleLiveSampleColor → registerAquarelleColorStopSink → strokeColorStops"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      via: "liveSampleColors WeakMap (setAquarelleLiveSampleColor / getAquarelleLiveSampleColor) → onSamplePigment(event) → pigmentFromHex → Sample.pig"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "registerAquarelleColorStopSink without the same-colour skip → strokeColorStops → record colorStops"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/vector/spine.ts
      via: "sampleStopColors → per-sample live queue pig"
    - from: packages/efx-watercolor/probe/medium-engine/harness.test.ts
      to: packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json
      via: "registration pins + baseline structure + thresholds echo + row evidence"
---

<objective>
Implement SPECS/v2.2.1/GSD-QUICK-PROMPT-12-watercolor-photo-colour.md exactly: a hand-drawn watercolor paint stroke carries a colour per point — dense arc-length gradient colour stops on the record, the per-sample pigment on the engine's own channel (Sample.pig → pigFrom/pigTo → pigmentAt), live = committed byte-exact.

Law (spec §1-§7, authoritative):
- §1 sampling unchanged: Quick 10 cadence (re-sample every autoColorResamplePx CSS px of travel, grid autoColorGridPx 2/4/16, canvas/photo source, null sample keeps the colour and anchors the distance, stop { i, color } strict #rrggbb with strictly ascending i).
- §2 gradient: the colorStops branch of resolveStrokeColorFeed resolves per-sample pigments by linear sRGB interpolation between consecutive stops ALONG THE PATH — the sampleVectorColors / mixAnchorColor twin (component-wise sRGB mix, base colour before the first stop, held at first/last stop), station = sample ARC LENGTH (the sampleVectorWidths mapping), never sample index.
- §3 live = committed: the per-sample pigment rides Sample.pig → pigFrom/pigTo → pigmentAt through the same advanceSample path live and scripted — NOT mid-stroke setPigment; UI colour writes stay at each stop.
- §4 record: the colorStops record is unchanged; no codec/schema change.
- §5 scope: hand-drawn paint strokes (watercolor priority); Medium photoTips untouched; vector paths keep the anchor colour law.
- §6 probe: watercolor stroke across a photo gradient (red→blue) — ramp colour position across stop intervals, replay digest, live-vs-replay screen digest, stop count/positions, every existing baseline digest unchanged, Quick 10 codec tests green.
- §7 skill docs: efx-paint-auto-color SKILL.md + references/auto-color.md do NOT yet describe the Quick 12 law (see Context anchors).

Design decisions (settled):
- Timing mechanism = dense stop recording (spec §3's dense per-sample reads option): one colorStops entry per processed coalesced pointer sample carrying that sample's causal live colour (the existing round-2 blend ramp). The move handler pushes setAquarelleLiveSampleColor(sample, colour) then pushAquarelleColorStop(colour, k) unconditionally; the layer sink's same-colour skip is removed; the mid-stroke pushAquarelleLivePigment calls are removed (the press push stays); the press handler also plants setAquarelleLiveSampleColor(event, hex) when the press sample is non-null. Result: live pig[i] = colour(i) and replay feed[i] = colour(i) for every i → same advanceSample/pigmentAt path → byte-exact digest. The press sample pigment is REQUIRED for parity: without it live sample 0 has pig null, so sample 1's pigFrom is null → the engine falls back to the flat base pigment while replay ramps base → colour(1).
- Arc-length gradient twin: new exported helper sampleStopColors in vector/spine.ts (zero imports, inline structural stop type, reuses the private distance / normaliseAnchorColor / anchorColorChannels / formatAnchorColor / mixAnchorColor).
- Accepted residual corner (document in SUMMARY): a null press sample that adopts at sample j > 0 (no press colour) — live sample j has pigFrom null → the engine paints the flat base over that sample's dabs while replay ramps base → hex across the same segment. One sample's dabs; the probe uses a base prefix (first stop at i = 4) and never exercises it.
- Sparse records (Quick 10) keep resolving through the same function: base before the first stop, the last stop held — the existing single-stop engineAdapter test (i = 8) stays green unmodified, and the color-stops replay scene (single stop i = 8, base red) resolves identically, so its baseline stays byte-identical.

Requirement map: fsi-01 → Task 1 (gradient law); fsi-02 → Task 2 (live per-sample pigment); fsi-03 → Task 1 + Task 3 (record unchanged, codec tests green, baselines byte-identical); fsi-04 → Task 3 (probe + baseline + harness + skill docs + SUMMARY).

Output: sampleStopColors + gradient resolveStrokeColorFeed, dense-stop live path, the watercolor-gradient probe scene + baseline, harness pins, skill docs, 270101-fsi-SUMMARY.md.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@SPECS/v2.2.1/GSD-QUICK-PROMPT-12-watercolor-photo-colour.md
@packages/efx-watercolor/src/vector/spine.ts
@packages/efx-watercolor/src/vector/spine.test.ts
@packages/efx-watercolor/src/adapter/engineAdapter.ts
@packages/efx-watercolor/src/adapter/engineAdapter.test.ts
@packages/efx-watercolor/src/payload/index.ts
@app/src/components/physic-paint/PhysicsPaintStudio.tsx
@app/src/components/physic-paint/PhysicsPaintStudio.test.ts
@app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@app/src/components/physic-paint/view/aquarelleAutoColor.ts
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
@app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts
@app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs
@packages/efx-watercolor/probe/medium-engine/harness.test.ts
@packages/efx-watercolor/probe/medium-engine/compare.mjs
@packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json
@.claude/skills/efx-paint-auto-color/SKILL.md
@.claude/skills/efx-paint-auto-color/references/auto-color.md
@.claude/skills/efx-paint-auto-color/references/keywords.md

Anchors verified 2027-01-01 against HEAD 761c7e1e8 (branch dev). Line numbers drift — re-grep before editing.

- packages/efx-watercolor/src/vector/spine.ts — distance 108-112 (Math.sqrt(dx*dx + dy*dy)); normaliseAnchorColor 299-309 (regex 3/6/8 hex, expands #rgb, drops alpha, lowercase, undefined on bad input); anchorColorChannels 402-408 (0..1 channels); formatAnchorColor 411-419 (Math.round(clamped * 255), padStart 2); mixAnchorColor 422-432 (component-wise linear); colorAtStation 438-457; sampleVectorColors 474-507 (append sampleStopColors after line 507; the file currently ends at 507 + an empty line 508, no imports).
- packages/efx-watercolor/src/vector/spine.test.ts — sampleVectorColors describe 444-501; determinism scan 507-522 (reads spine.ts source: must NOT contain Math.random or crypto.getRandomValues).
- packages/efx-watercolor/src/payload/index.ts — `export * from '../vector/spine'` (sampleStopColors becomes public; no barrel edit).
- packages/efx-watercolor/src/adapter/engineAdapter.ts — spine import lines 34-39 (sampleVectorColors at 37); resolveStrokeColors 288-298; resolveStrokeColorFeed JSDoc 300-316, body 317-342 (three guards 321-330, held-step loop 331-341 with stopIndex/current); feedDueSample scriptBegin 733 (10th arg samplePigment) and scriptMove 754 (8th arg samplePigment); call sites 926, 953, 982 (replay reads the feed per sample through the engine's pig channel).
- packages/efx-watercolor/src/adapter/engineAdapter.test.ts — describe 'resolveStrokeColorFeed (261227-ikj)' 799-867 with header comment 787-797; helpers point(x) at 800 and stopsProjected(colorStops) at 802 (base of makeStrokePayload is '#2244aa'); tests: 805 null, 811 delegates, 822 held-step ramp from [{i:0,'#ff0000'},{i:3,'#00ff00'}] over pts x=0.1..0.6 → must become the gradient ramp, 839 single stop i=8 over base (10 pts x=0.1+i*0.02) stays green UNMODIFIED, 850 null base, 857 anchors + colorStops follows the vector path.
- app/src/components/physic-paint/PhysicsPaintStudio.tsx — imports 299-311 (pushAquarelleColorStop, pushAquarelleLivePigment, setAquarelleLiveSampleColor among them); comment 3006-3010 ends "(pushAquarelleLivePigment)."; press handler handleAquarelleAutoColorSample 3049-3095 — press colour write block 3085-3089 (`if (hex !== null) { handleActiveColorChanged(hex); paintStore.setForeground(hex); pushAquarelleLivePigment(hex); }`); move handler handleAquarelleAutoColorMoveSample 3105-3192 — adopt branch 3151-3160 (`autoColorBlendRef.current = null; autoColorCurrentRef.current = hex; autoColorPendingColorRef.current = hex; setAquarelleLiveSampleColor(sample, hex); pushAquarelleLivePigment(hex); pushAquarelleColorStop(hex, k); continue;`), blend target 3165, `if (colour === null) continue;` 3178, comment 3179-3183, setAquarelleLiveSampleColor(sample, colour) 3184, change guard 3185-3190 (`if (colour.toLowerCase() !== autoColorCurrentRef.current?.toLowerCase()) { autoColorCurrentRef.current = colour; autoColorPendingColorRef.current = colour; pushAquarelleLivePigment(colour); pushAquarelleColorStop(colour, k); }`); stroke end 3193-3207; 'pushAquarelleLivePigment(hex)' occurs exactly 2x (3088 press, 3157 adopt) and 'pushAquarelleLivePigment(colour)' once (3188).
- app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx — pendingPressColor 973 / strokeBaseColor 974 / strokeColorStops 975; onStrokeSample 986-994; onSamplePigment 999-1002 (`const hex = getAquarelleLiveSampleColor(event); return hex === null ? null : pigmentFromHex(hex);`); live pigment sink 1182-1185 (if (!painting) pendingPressColor = hex; engine.setPigment(pigmentFromHex(hex))); comment 1186-1194; color stop sink 1195-1203 — stopIndex from (samples?.length ?? 0) - pending + offset, same-colour skip lines 1199-1200 (const currentColour = ...; if (currentColour === hex.toLowerCase()) return;), same-index pop 1201, push 1202.
- app/src/components/physic-paint/PhysicsPaintStudio.test.ts — test 'quick 261227-ikj: continuous Auto-color threads move/end capture seams without consuming the move' 4268-4355: pressSlice 4283-4297, moveSlice 4299-4335 (pins 4320-4324: blend target, lerpAutoColorHex, setAquarelleLiveSampleColor(sample, colour);, pushAquarelleColorStop(colour, k);, pushAquarelleColorStop(hex, k); and negations 4329-4335), endSlice 4337-4347; helpers countOccurrences and section exist in the file.
- app/src/components/physic-paint/view/aquarelleColorPicker.test.ts — test 'the Studio wires the handler and the synchronous live-pigment push' 861-874: comment 864-865; line 872 `expect(countOccurrences(studio, 'pushAquarelleLivePigment(hex)')).toBe(2);`.
- app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts — LAYER_SOURCE const 167; describe 'quick 261227-ikj layer source pins' 170-184; describe 'quick 261227-ikj UAT round 2 — the per-sample colour door' 227-255 (onSamplePigment(event) x1, getAquarelleLiveSampleColor(event) x1, stop index literal, registerAquarelleColorStopSink((hex, offset = 0) => x1).
- app/src/components/physic-paint/view/aquarelleAutoColor.ts — autoColorResampleDue 267-277; lerpAutoColorHex 279-296 (lowercase #rrggbb, u clamped, u=0 → from, u=1 → to byte-exact).
- app/src/components/physic-paint/view/aquarelleRecordState.ts — registerAquarelleLivePigmentSink ~720, pushAquarelleLivePigment 727, registerAquarelleColorStopSink ~779, pushAquarelleColorStop(hex, offset = 0) 783-785, liveSampleColors WeakMap, setAquarelleLiveSampleColor 799, getAquarelleLiveSampleColor 803 — NO change needed.
- app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx — 318 div onPointerDownCapture; 335 `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` — the press handler runs in the capture phase on the same native PointerEvent the engine sees (WeakMap key = that event identity).
- packages/efx-watercolor/src/playground/Engine.ts — pushSample calls onSamplePigment at 4471 before onStrokeSample; onSamplePigment callback 273; first-sample branch s.pigFrom = s.pigTo = q.pig ?? null 4683; advanceSample s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null 4808; pigmentAt: null when from or to is null, to when from === to, else lerp; exportCanvas(background, texture, includeOpenLayer) 3162.
- packages/efx-watercolor/probe/medium-engine/probe.ts — BRUSH_ID = 'round' 368 (watercolor); SETTLE_TICKS = 8 369; STROKE_PARAMS 379-390; digestCanvas 484; ScriptEntry 798-919 (tool has NO 'brush' member — omit tool for a brush; brushId 835; colorStops 911); paramsBag 923-935; makeStroke 937-976 (tool defaults 'brush', brushId defaults BRUSH_ID, colorStops spreads conditionally); pinStrokeStart 3830; END_DT 8579, END_TICK_MS 8580; EndLiveEngine + configureLiveEnd(engine, bag, mut, brushId = 'bristle-round', color = END_COLOR, tipOffset?) 8805-8832; BLENDER_SCENE_BRUSH / BLENDER_MUTATION_BASE 0x6d65b2 / BLENDER_ROW_Y 0.5 / BLENDER_MIX_RED '#cc2222' / BLENDER_MIX_BLUE '#2244aa' 10155-10163; blenderStrokeParams 10180; blenderEntry 10196-10219 (hardcodes BLENDER_SCENE_BRUSH and tool 'blender' — do NOT use for the watercolor scene); blenderRun(y, x0, x1, p = 1, count = 17) 10222-10230; blenderRectSums 10346-10366; blenderMixColumnSplit(engine, sheet, rect, redColor, blueColor) 10929+; solidScene closed chain 12851; capture lets 13464 (colorStopsCapture) / 13467 (photoTipsCapture); color-stops scene block 17581-17795 (mirror its local helpers settleAll / freshSheet / rectUV / liveDigest / region); photo-tips comment 17796-17812, block starts 17813; early returns 18457 (color-stops) / 18459 (photo-tips); report consts 18946-18948; spread list 18994-18995 (...colorStopsReport, ...photoTipsReport,); closed list 19099; invalid message 19106.
- packages/efx-watercolor/probe/medium-engine/run.mjs — usage doc comments: color-stops 391-396, photo-tips 397-403; usage string 430 (scenario bracket ends `|color-stops|photo-tips]`); closed list 504 (ends `&& scenarioRaw !== 'photo-tips'`); invalid message 506; default sheet 512: color-stops 628-629, photo-tips 630-631.
- packages/efx-watercolor/probe/medium-engine/harness.test.ts — header 1-30 (pins run on comment-stripped source); closed-list pins 3562 (PROBE tail `&& raw !== 'photo-tips')`) and 3563 (RUN tail `&& scenarioRaw !== 'photo-tips')`); usage-bracket pins 3941, 4143, 4184, 4415, 4716, 4847, 4977 (each literal ends `|...|color-stops|photo-tips]`); message pin 4976 (`'"photo-tips", '`); baselines sorted list 4638-4663 (24 names) — insert 'watercolor-gradient.json' after 'watercolor-50.json' and before 'white-over-blue.json'; neutral digests pin 4665-4668; color-stops describe 4827-4909 (mirror its registration + baseline-structure + thresholds-echo + evidence-rows shape); photo-tips describe 4947+.
- packages/efx-watercolor/probe/medium-engine/compare.mjs — untouched: mode 1 compares `/tmp/medium-engine/<gate>.json` against the committed baseline field by field; no per-scenario registration.
- .claude/skills/efx-paint-auto-color/SKILL.md — 'Continuous re-sample (quick 261227-ikj)' section lines 103-183 (still describes the Quick 10 held-step replay "the latest stop with stop.i <= i", stops recorded only on colour change, no gradient law); Seams table lines ~500-530 (rows Continuous re-sample, Per-sample live pigment, colorStops payload + replay, color-stops probe, Tests).
- .claude/skills/efx-paint-auto-color/references/auto-color.md — 'Continuous re-sample (quick 261227-ikj)' section (Prefs, State, Capture seams, Studio move handler, Per-sample live pigment, Frozen pick source, Stop sink, colorStops validation at the three boundaries, Per-sample pigment replay, Bristle carrier step law, Probe scene); 'Persistence'; 'UAT history'.
- .claude/skills/efx-paint-auto-color/references/keywords.md — one long 'Keywords:' line (append the new terms at the end).

Key conventions:
- TDD: write/update the tests first (RED), then implement (GREEN). Package tests: `pnpm --dir packages/efx-watercolor exec vitest run [files]`; app tests: `pnpm --dir app exec vitest run [files]`; `vitest run` only — never watch mode; never run the dev server.
- Rebuild the package after Task 1 and again at the start of Task 2: `pnpm --dir packages/efx-watercolor build` (app tsc resolves the package's dist exports — sampleStopColors is a new public export via payload/index.ts → dist).
- Never push. Commit only the files this quick touches; .planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md is a pre-existing modification — leave it untouched.
- spine.ts purity: zero imports (mirror helpers, never import), no Math.random / crypto.getRandomValues (determinism scan in spine.test.ts). Math.trunc / min / max / round are allowed.
- Do not edit unrelated pinned lines in test files; the baseline JSON is recorded only from run.mjs output (never hand-edited) — the thresholds constant in probe.ts is the one authored value (half-margin of the measured capture, echoed by the harness).
- UI copy is never uppercase; Preact + signals only (no useState); use the Write/Edit tools, never heredocs.
- If app vitest surfaces failures outside the touched files, record the pre-existing failing files in the SUMMARY and fix any new failure inside files this quick touches.
- The spec's acceptance table (rows 1-6) is live UAT — record it verbatim in the SUMMARY marked PENDING (no "done" before live UAT).
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: colorStops gradient law — sampleStopColors arc-length linear sRGB twin + resolveStrokeColorFeed gradient branch (fsi-01)</name>
  <files>packages/efx-watercolor/src/vector/spine.ts, packages/efx-watercolor/src/vector/spine.test.ts, packages/efx-watercolor/src/adapter/engineAdapter.ts, packages/efx-watercolor/src/adapter/engineAdapter.test.ts</files>
  <behavior>
    - sampleStopColors(stops, points, baseColor) is exported from packages/efx-watercolor/src/vector/spine.ts (public through payload/index.ts), has zero imports, and is determinism-safe (no RNG).
    - Base-before-first + linear + held-last: stops [{ i: 0, color: '#ff0000' }, { i: 3, color: '#00ff00' }] on row x = [0, 0.25, 0.5, 0.75, 1], y = 0.5, base '#000000' → ['#ff0000', '#aa5500', '#55aa00', '#00ff00', '#00ff00'].
    - Arc length, not index: same stops on row x = [0, 0.25, 0.5, 1], y = 0.5 → ['#ff0000', '#bf4000', '#808000', '#00ff00'] (stop i = 3 sits at station 1; station 0.25 → u = 0.25 → r 191, g 64; an index-proportional mapping would read '#aa5500' at point 1).
    - Three stops: [{ i: 0, color: '#ff0000' }, { i: 2, color: '#0000ff' }, { i: 4, color: '#00ff00' }] on row x = [0, 0.25, 0.5, 0.75, 1], y = 0.5 → ['#ff0000', '#800080', '#0000ff', '#008080', '#00ff00'].
    - Single stop: [{ i: 2, color: '#ff0000' }] on row x = [0, 0.25, 0.5, 0.75, 1], base '#2244aa' → ['#2244aa', '#2244aa', '#ff0000', '#ff0000', '#ff0000'] (base before the stop, held after).
    - Malformed stop colour falls back to the base: [{ i: 1, color: '#xyz' }, { i: 3, color: '#00ff00' }] on row x = [0, 0.25, 0.5, 0.75, 1], base '#2244aa' → ['#2244aa', '#2244aa', '#11a255', '#00ff00', '#00ff00'].
    - Clamping: [{ i: 99, color: '#00ff00' }] on row x = [0, 0.25, 0.5], base '#2244aa' → ['#2244aa', '#2244aa', '#00ff00']; [{ i: -3, color: '#00ff00' }] and [{ i: Number.NaN, color: '#00ff00' }] on the same row → ['#00ff00', '#00ff00', '#00ff00'] (clamped to 0).
    - Base normalisation + empty inputs: [{ i: 2, color: '#ff0000' }] on 5-point row x = [0, 0.25, 0.5, 0.75, 1], base '#ABC' → ['#aabbcc', '#aabbcc', '#ff0000', '#ff0000', '#ff0000']; empty stops → base verbatim per point; base 'not-a-colour' → 'not-a-colour' verbatim per point; empty points → [].
    - One-point grid with [{ i: 0, color: '#ff0000' }] → ['#ff0000']; two calls deep-equal.
    - resolveStrokeColorFeed: dense stops [{ i: 0, color: '#ff0000' }, { i: 1, color: '#aa5500' }, { i: 2, color: '#55aa00' }, { i: 3, color: '#00ff00' }] on pts x = [0, 0.25, 0.5, 0.75, 1, 1.25], y = 0.5 → pigments of ['#ff0000', '#aa5500', '#55aa00', '#00ff00', '#00ff00', '#00ff00'] (every sample lands on its stop; later samples hold it).
    - resolveStrokeColorFeed gradient over the existing fixture: stops [{ i: 0, color: '#ff0000' }, { i: 3, color: '#00ff00' }] on pts x = 0.1..0.6 (step 0.1), y = 0.5 → pigments of ['#ff0000', '#aa5500', '#55aa00', '#00ff00', '#00ff00', '#00ff00'].
    - The four unchanged resolveStrokeColorFeed tests stay green unmodified: null stops → null; absent stops → resolveStrokeColors; single stop i = 8 over base (10 pts x = 0.1 + i * 0.02) → base for 0..7, stop colour for 8..9; null base → null; anchors + colorStops → resolveStrokeColors.
  </behavior>
  <precondition>Repo at HEAD 761c7e1e8 on branch dev; working tree clean apart from the quick directory and the pre-existing .planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md modification.</precondition>
  <action>
Work in packages/efx-watercolor only. Write the tests first (RED), then the implementation (GREEN).

A. packages/efx-watercolor/src/vector/spine.ts — append sampleStopColors after sampleVectorColors (the file ends at line 507; 508 is an empty line). Add a short section comment in the module's voice (270101-fsi — the colorStops gradient twin of sampleVectorColors). Signature: `export function sampleStopColors(stops: readonly { readonly i: number; readonly color: string }[], points: readonly Vec2[], baseColor: string): readonly string[]`. The module has NO imports and must keep none — inline the structural stop type, never import AquarelleColorStop; Vec2 is already defined in this module. The function is pure and total:
1. points.length === 0 → return [].
2. stops.length === 0 → return points.map(() => baseColor) (verbatim, not normalised).
3. const normalisedBase = normaliseAnchorColor(baseColor); if undefined → return points.map(() => baseColor) (verbatim).
4. const baseChannels = anchorColorChannels(normalisedBase).
5. stations[0] = 0; stations[i] = stations[i - 1] + distance(points[i - 1], points[i]) for i from 1 — reuse the private distance (Math.sqrt of dx*dx + dy*dy), never Math.hypot.
6. stopStations[k] = stations[clamp(Number.isFinite(stop.i) ? Math.trunc(stop.i) : 0, 0, points.length - 1)] — stop.i is a sample index mapped onto that sample's arc-length station; non-finite → 0; clamp to [0, points.length - 1].
7. stopColors[k] = anchorColorChannels(normaliseAnchorColor(stop.color) ?? normalisedBase) — a malformed stop colour falls back to the base channels.
8. Per point i with station = stations[i], in this order:
   - !Number.isFinite(station) || station < stopStations[0] → baseChannels (the base colour precedes the first stop — note the strict `<`, unlike colorAtStation's `<=`, so a stop at station 0 paints the stop colour at station 0 and the base only before it).
   - stopStations.length === 1 → stopColors[0] (held at the single stop).
   - station >= stopStations[stopStations.length - 1] → stopColors[last] (held at the last stop).
   - loop k = 0 .. last - 1: start = stopStations[k], end = stopStations[k + 1]; if (station > end) continue; span = end - start; span <= 0 → stopColors[k + 1]; else mixAnchorColor(stopColors[k], stopColors[k + 1], (station - start) / span); break after the first bracket.
   - fallthrough (no bracket hit) → stopColors[last].
9. Emit formatAnchorColor(channels) per point.
Reuse the existing private helpers (distance, normaliseAnchorColor, anchorColorChannels, formatAnchorColor, mixAnchorColor) — never re-implement hex parsing or mixing. No Math.random / crypto.getRandomValues (the determinism scan reads this file). Write a JSDoc naming the law: linear sRGB between consecutive stops along the path; station = sample arc length (the sampleVectorWidths mapping); stop.i = sample index; base colour before the first stop; held at the first/last stop; malformed stop colour → base; un-normalisable base → verbatim; empty stops → verbatim; empty points → []; never throws. No barrel edit needed — payload/index.ts already does export * from '../vector/spine'.

B. packages/efx-watercolor/src/adapter/engineAdapter.ts — add sampleStopColors to the ../vector/spine import (lines 34-39, beside sampleVectorColors). Rewrite the resolveStrokeColorFeed JSDoc (lines 300-316): the Quick 12 gradient law — the colorStops branch resolves sample i through sampleStopColors (linear sRGB between consecutive stops along the path, station = arc length, base before the first stop, held at the last), so the replay feed IS the committed per-sample colour series; live Auto-color strokes record dense stops (one per processed sample) so feed[i] equals the live colour(i) and live = committed by the ramp law itself; the three guards and the vector-anchor path are unchanged. Replace the body after the three guards (lines 331-341, the held-step loop with stopIndex/current) with `return sampleStopColors(stops, pts, base).map((hex) => pigmentFromHex(hex))`. Keep the three guards verbatim in order: stops absent/empty → resolveStrokeColors(stroke, pts); anchors defined and non-empty → resolveStrokeColors(stroke, pts); resolveStrokeBaseColor(stroke) null → null.

C. packages/efx-watercolor/src/vector/spine.test.ts — add `describe('sampleStopColors (270101-fsi)')` after the sampleVectorColors describe (ends line 501) and before the determinism scan describe (line 503+). Use a helper like `const row = (xs: number[]) => xs.map((x) => ({ x, y: 0.5 }))` and cover, with the exact expected arrays in the behavior block (binary-exact coordinates are chosen so float accumulation adds no noise): base-before/linear/held-last, the arc-length-not-index proof, three stops, single stop, malformed stop colour → base, clamping (i = 99, i = -3, NaN), base normalisation ('#ABC' → '#aabbcc'), empty stops, un-normalisable base, empty points, one-point grid, determinism. Import sampleStopColors from './spine' in the existing import list.

D. packages/efx-watercolor/src/adapter/engineAdapter.test.ts — in the describe 'resolveStrokeColorFeed (261227-ikj)' (799-867): rewrite the header comment (787-797) to the gradient law (drop "the latest stop with stop.i <= i"); replace the test at 822 (title 'resolves [red, red, red, green, ...] from stops [{ i: 0 }, { i: 3 }] over the base') with the gradient ramp test: same stops, same pts (x = 0.1..0.6 step 0.1), expected pigments of ['#ff0000', '#aa5500', '#55aa00', '#00ff00', '#00ff00', '#00ff00'], title naming the arc-length linear sRGB ramp; add the dense round-trip test from the behavior block. Leave the other four tests (805, 811, 839, 850, 857) untouched. No new imports needed (pigmentFromHex is already imported).

Do NOT touch payload/codec.ts, toStudioStroke.ts, scriptTimelineCodec.ts, physicsPaintRotoScriptSchema.ts, or payload/colorStops.test.ts — the record shape is unchanged (fsi-03).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/vector/spine.test.ts src/adapter/engineAdapter.test.ts src/payload/colorStops.test.ts && pnpm --dir packages/efx-watercolor build && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>sampleStopColors is exported from spine.ts with zero imports and every spine test (old + new) passes; resolveStrokeColorFeed resolves through sampleStopColors keeping its three guards and the four unchanged tests; the package builds (dist carries the new export), package tsc --noEmit is clean, and the Quick 10 colorStops codec tests are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: live per-sample pigment — dense colour stops, press sample pigment, no mid-stroke setPigment (fsi-02)</name>
  <files>app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/view/aquarelleColorPicker.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts</files>
  <behavior>
    - Press handler (non-null hex): after pushAquarelleLivePigment(hex) it calls setAquarelleLiveSampleColor(event, hex) — the press sample carries pig = the press hex (the base), so live sample 0's pigFrom/pigTo equals the replay feed[0].
    - Move handler: after setAquarelleLiveSampleColor(sample, colour) it calls pushAquarelleColorStop(colour, k) unconditionally for EVERY processed sample (outside the colour-change guard); the guard body keeps only the autoColorCurrentRef and autoColorPendingColorRef writes.
    - The adopt branch keeps setAquarelleLiveSampleColor(sample, hex) and pushAquarelleColorStop(hex, k) and drops pushAquarelleLivePigment(hex).
    - No pushAquarelleLivePigment call anywhere in the move handler; the only remaining Studio call is the press push — countOccurrences(studio, 'pushAquarelleLivePigment(hex)') becomes 1.
    - The layer colour-stop sink records every pushed stop (the same-colour skip is deleted); stopIndex = (samples.length - pending) + offset, the same-index replace and push stay; LAYER_SOURCE no longer contains the identifier currentColour.
    - New pins: pressSlice contains 'setAquarelleLiveSampleColor(event, hex);'; moveSlice does NOT contain 'pushAquarelleLivePigment('; countOccurrences(moveSlice, 'pushAquarelleColorStop(colour, k);') === 1; ordering inside moveSlice — indexOf('setAquarelleLiveSampleColor(sample, colour);') is less than indexOf('pushAquarelleColorStop(colour, k);') which is less than indexOf('if (colour.toLowerCase() !== autoColorCurrentRef.current?.toLowerCase()) {'.
  </behavior>
  <precondition>Task 1 merged and pnpm --dir packages/efx-watercolor build has succeeded (the app resolves the rebuilt package dist).</precondition>
  <action>
Write/patch the tests first (RED where a new pin is not yet satisfied), then edit the two sources. No change to aquarelleRecordState.ts (sinks and the WeakMap are already right).

1. app/src/components/physic-paint/PhysicsPaintStudio.tsx:
   - Press handler (lines 3085-3089): inside the non-null hex block, after pushAquarelleLivePigment(hex); add setAquarelleLiveSampleColor(event, hex); (keep handleActiveColorChanged(hex) and paintStore.setForeground(hex)). The event is the native capture-phase PointerEvent — the same identity the engine's pointermove reads back through onSamplePigment.
   - Adopt branch (lines 3151-3160): delete ONLY the pushAquarelleLivePigment(hex); line (3157). Keep autoColorBlendRef.current = null; autoColorCurrentRef.current = hex; autoColorPendingColorRef.current = hex; setAquarelleLiveSampleColor(sample, hex); pushAquarelleColorStop(hex, k); continue;
   - Per-sample push (lines 3178-3190): after setAquarelleLiveSampleColor(sample, colour); (3184) insert pushAquarelleColorStop(colour, k); — dense, one stop per processed sample, ascending i. Shrink the change guard (3185-3190) so its body is only autoColorCurrentRef.current = colour; autoColorPendingColorRef.current = colour; (delete the guard's pushAquarelleLivePigment(colour); and the guard's pushAquarelleColorStop(colour, k); — the stop moved above the guard).
   - Rewrite the comment at 3179-3183 to the Quick 12 dense-stop law: one colour per pointer sample; the sample carries its own pigment (the layer's onSamplePigment seam) AND a colorStops entry is recorded for every processed sample (ascending i); the stop IS the committed per-sample colour (the spec's arc-length gradient law interpolates a sparse record along the path); the guard only tracks the colour in effect and the deferred stroke-end colour. The rewrite must NOT contain the literal pushAquarelleLivePigment(hex) or pushAquarelleLivePigment(colour).
   - Rewrite the comment at 3006-3010: the palette/state colour of the last re-sample lands once at stroke end; the live per-sample pigment rides the queued sample through the onSamplePigment seam (setAquarelleLiveSampleColor, a WeakMap keyed by the event) and the recorded dense colorStops carry the same series for replay; the engine base pigment is still set synchronously at the press (the press live-pigment push). Also drop the literal "(pushAquarelleLivePigment)." from this comment so the Studio carries the push literal only at the press call site.
   - Optionally append one sentence to the move-handler header comment (3096-3104): a dense colorStops entry per processed sample is recorded beside the per-sample pigment so replay replays the identical series.
   - Do NOT touch the grid-sampling guards, autoColorResampleDue, lerpAutoColorHex, the stroke-end handler, or the sampler counts pinned in tests.

2. app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:
   - Colour-stop sink (lines 1195-1203): delete the same-colour skip lines 1199-1200 (const currentColour = ...; if (currentColour === hex.toLowerCase()) return;). Keep the stopIndex computation (1196-1198), the same-index pop (1201) and strokeColorStops.push({ i: stopIndex, color: hex }); (1202).
   - Rewrite the comment at 1186-1194: the Studio pushes one stop per processed pointer sample (dense — the record is the per-sample colour series); the sink records every push (no same-colour skip); the stop index is the drained sample count plus the coalesced batch offset; a push on the same index replaces the previous stop so i stays unique/ascending. Drop the sentence that a colour in effect is not recorded.
   - Leave onStrokeSample (986-994), onSamplePigment (999-1002), the live pigment sink (1182-1185) and the stroke-end colorStops spread untouched.

3. Tests:
   - app/src/components/physic-paint/PhysicsPaintStudio.test.ts — in 'quick 261227-ikj: continuous Auto-color threads move/end capture seams without consuming the move' (4268-4355): add to the pressSlice asserts `expect(pressSlice).toContain('setAquarelleLiveSampleColor(event, hex);');`; add to the moveSlice asserts `expect(moveSlice).not.toContain('pushAquarelleLivePigment(');`, `expect(countOccurrences(moveSlice, 'pushAquarelleColorStop(colour, k);')).toBe(1);`, and the three indexOf ordering checks from the behavior block; update the comment at 4317-4319 to the Quick 12 dense-stop law. All existing pins (4320-4324 included) must remain true — do not delete them.
   - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts — line 872: expect countOccurrences(studio, 'pushAquarelleLivePigment(hex)') toBe(1); update the comment 864-865 to say the press handler is the single live-pigment push (the move seam carries the per-sample pigment on the sample).
   - app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts — in 'quick 261227-ikj layer source pins' (170-184) add `expect(LAYER_SOURCE).not.toContain('currentColour');`. Leave the other pins untouched.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor build && pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts src/components/physic-paint/view/aquarelleAutoColor.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>The press sample carries the base pigment; every processed move sample pushes one dense stop right after its live sample colour; the change guard only tracks the colour in effect and the deferred stroke-end colour; no mid-stroke pushAquarelleLivePigment remains (Studio count of pushAquarelleLivePigment(hex) is 1); the layer sink records every pushed stop; the four touched app test files pass and app tsc --noEmit is clean.</done>
</task>

<task type="auto">
  <name>Task 3: probe watercolor-gradient scenario + baseline + harness pins + skill docs + SUMMARY (fsi-03, fsi-04)</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts, packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json, .claude/skills/efx-paint-auto-color/SKILL.md, .claude/skills/efx-paint-auto-color/references/auto-color.md, .claude/skills/efx-paint-auto-color/references/keywords.md, .planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md</files>
  <precondition>Tasks 1 and 2 merged; pnpm --dir packages/efx-watercolor build succeeded; git status shows only the quick directory plus the pre-existing 67-BEADS-RECALL.md modification.</precondition>
  <action>
A. packages/efx-watercolor/probe/medium-engine/probe.ts — register and implement the watercolor-gradient scene, mirroring the color-stops scene (17581-17795):
 1. Import `import { sampleStopColors } from '../../src/vector/spine'` at the top imports.
 2. Next to colorStopsCapture (13464) add `let watercolorGradientCapture: Record<string, unknown> | null = null`.
 3. solidScene closed chain (12851): append ` || scenario === 'watercolor-gradient'`.
 4. New block `if (scenario === 'watercolor-gradient') { ... }` directly after the color-stops block's closing brace (17795) and before the photo-tips comment (17796). Scene contents:
    - First line: engine.setSolidTuning({ pressureSize: 0 }).
    - const gradientParams = blenderStrokeParams({ size: 12, emboss: 0 }) — a watercolor bag (do NOT pin refill: that is the Medium carrier law).
    - const points = blenderRun(0.5, 0.3, 0.7, 1, 17) — x = 0.3 + i * 0.025, y = 0.5, 17 samples, 0.025 uv per sample.
    - Dense-stop cadence: one stop every 0.1 uv of travel → indices 4, 8, 12, 16 (stations 0.1, 0.2, 0.3, 0.4). Define a local helper mixSrgbHex(from, to, u) that parses two #rrggbb strings per channel, computes Math.round(fromChannel + (toChannel - fromChannel) * u) clamped 0..255, and formats lowercase #rrggbb with padStart(2, '0'). Stop colour at index i = mixSrgbHex(BLENDER_MIX_RED, BLENDER_MIX_BLUE, (points[i].x - 0.3) / 0.4); the four colours are '#a22b44' (i = 4), '#773366' (i = 8), '#4d3c88' (i = 12), '#2244aa' (i = 16) — pin exactly these strings.
    - const gradientStops = [{ i: 4, color: '#a22b44' }, { i: 8, color: '#773366' }, { i: 12, color: '#4d3c88' }, { i: 16, color: '#2244aa' }] derived through mixSrgbHex.
    - const gradientEntry: ScriptEntry = { color: BLENDER_MIX_RED, points, mutationId: BLENDER_MUTATION_BASE + 0xa0, params: gradientParams, brushId: BRUSH_ID, colorStops: gradientStops } — a plain ScriptEntry literal (do NOT use blenderEntry: it hardcodes the bristle brush and defaults tool 'blender'); omit the tool key (makeStroke defaults to 'brush'); brushId = BRUSH_ID ('round', the watercolor brush).
    - const noStopsEntry: ScriptEntry = { color: BLENDER_MIX_RED, points, mutationId: BLENDER_MUTATION_BASE + 0xa0, params: gradientParams, brushId: BRUSH_ID } (the replay control).
    - const sampleColours = sampleStopColors(gradientStops, points, BLENDER_MIX_RED) — the committed per-sample series; the live arm feeds it as pig and the replay derives the same series through resolveStrokeColorFeed.
    - Local helpers copied from the color-stops scene: settleAll (for tick 0..SETTLE_TICKS stepTick(tick); adapter.fix(); drain while adapter.isAwake() with a 1200 cap on stepTick(0); final stepTick(0)); freshSheet (adapter.resetSheet(); pinStrokeStart(engine); internals minAwakeUntil = 0, growCarry = 0, maskCounter = 0, brushNow = { x: 0, y: 0, r: 0 }); rectUV(u0, v0, u1, v1) rounding against sheet; liveDigest() = digestCanvas(engine.exportCanvas('transparent', true, true)).digest.
    - gradientRegion(rect): sums = blenderRectSums(engine, sheet, rect); split = blenderMixColumnSplit(engine, sheet, rect, BLENDER_MIX_RED, BLENDER_MIX_BLUE); totals red/blue summed over split.red/split.blue; total = red + blue; returns { rect, sums, red: round2(red), blue: round2(blue), redShare: total > 0 ? round4(red / total) : 0, blueShare: total > 0 ? round4(blue / total) : 0 }.
    - thresholds = { fieldZeroMax: 0.000001, blueSpanMin: <authored>, rightBlueShareMin: <authored> } — derive both from the measured capture at half margin (blueSpanMin ≈ half the measured blueShare(0.6) − blueShare(0.5) span, rightBlueShareMin ≈ half the measured rightmost column blueShare; round like the 261227-ikj half-margin precedent), record the measured numbers in the comment above the constant, re-run until the committed capture carries the final thresholds and every row passes.
    - Row (a) ramp: five columns at x = 0.5, 0.525, 0.55, 0.575, 0.6 — gradientRegion(rectUV(x - 0.008, 0.46, x + 0.008, 0.54)) each. Pass: blueShare strictly increasing across the five columns; the middle column strictly between the first and the last (col[2].blueShare > col[0].blueShare and col[2].blueShare < col[4].blueShare — a ramp, not a step); blueSpan (round4 of col[4].blueShare - col[0].blueShare) at least thresholds.blueSpanMin. Row shape: { columns: [five region objects], blueSpan, pass }.
    - Row (b) replayDigest: freshSheet + adapter.applyStroke(makeStroke(gradientEntry)) + settleAll → digestA; repeat → digestB; freshSheet + adapter.applyStroke(makeStroke(noStopsEntry)) + settleAll → digestNoStops. Row { digestA, digestB, digestNoStops, replaysEqual: digestA === digestB, noStopsDiffers: digestNoStops !== digestA, pass: both }.
    - Row (c) liveVsReplay: replay arm — freshSheet + applyStroke(makeStroke(gradientEntry)) + settleAll → replayDigest = liveDigest(), replayMid = gradientRegion(rectUV(0.56, 0.46, 0.67, 0.54)); live arm — freshSheet(); configureLiveEnd(engine, paramsBag(gradientEntry), gradientEntry.mutationId, BRUSH_ID, BLENDER_MIX_RED); const live = engine as unknown as EndLiveEngine; first = points[0]; adapter.advanceClock(END_TICK_MS); engine.scriptBegin('brush', first.x, first.y, first.p, 'Stroke'); engine.tick(END_DT); loop i = 1..16: adapter.advanceClock(END_TICK_MS); pt = points[i]; live.queue.push with { x: pt.x, y: pt.y, p: pt.p, t: live.clock(), tx: 0, ty: 0, w: 1, pig: pigmentFromHex(sampleColours[i]!) }; engine.tick(END_DT); then engine.scriptEnd(); adapter.advanceClock(END_TICK_MS); engine.tick(END_DT); settleAll(); liveDigestArm = liveDigest(); liveMid = gradientRegion(rectUV(0.56, 0.46, 0.67, 0.54)). Pass: liveDigestArm === replayDigest AND liveMid.blueShare >= thresholds.rightBlueShareMin AND liveMid.blueShare > liveMid.redShare. Row { replayDigest, liveDigest, digestsEqual, replayMid, liveMid, pass }. The live arm NEVER calls setPigment mid-stroke and NEVER swaps pigment via a callback — the pigment rides each queued sample's pig (the same channel the live Studio uses through onSamplePigment).
    - Row (d) stops: { count: gradientStops.length, indices: gradientStops.map((s) => s.i), colours: gradientStops.map((s) => s.color), sampleColours, pass: count === 4 && indices deep-equal [4, 8, 12, 16] && every colour matches the strict #rrggbb form }.
    - watercolorGradientCapture = { brush: BRUSH_ID, thresholds, rows: { ramp, replayDigest, liveVsReplay, stops }, pass: the conjunction of the four row passes }. (brush: BRUSH_ID overrides the top-level brush field when spread.)
 5. After the color-stops early return (18457): add `if (scenario === 'watercolor-gradient') return`.
 6. After colorStopsReport (18946): `const watercolorGradientReport = scenario === 'watercolor-gradient' && watercolorGradientCapture !== null ? watercolorGradientCapture : {}`; spread `...watercolorGradientReport,` immediately after `...colorStopsReport,` (18994).
 7. Closed list (19099): append ` && raw !== 'watercolor-gradient'` after the photo-tips term. Invalid message (19106): insert `"watercolor-gradient", ` after `"photo-tips", ` (before `"edge-rim", `).

B. packages/efx-watercolor/probe/medium-engine/run.mjs:
 - Usage doc comments: after the photo-tips block (397-403) append a `[--scenario watercolor-gradient]` block — "quick 270101-fsi: the watercolor per-sample colour gradient evidence scene (dense arc-length colorStops on a watercolor stroke across a red→blue gradient: ramp colour position, replay digest, live-vs-replay parity); default sheet 512".
 - Usage string (430): inside the scenario bracket change `|color-stops|photo-tips]` to `|color-stops|photo-tips|watercolor-gradient]`.
 - Closed list (504): append ` && scenarioRaw !== 'watercolor-gradient'` after the photo-tips term.
 - Invalid message (506): insert `"watercolor-gradient", ` after `"photo-tips", `.
 - Default sheet: after line 631 add the comment `// quick 270101-fsi: the watercolor-gradient evidence scene's default sheet is 512.` and `if (scenarioRaw === 'watercolor-gradient' && sizeRaw === undefined) size = 512`.
 - compare.mjs: NO change (mode 1 compares the committed baseline to a fresh capture; no per-scenario registration).

C. packages/efx-watercolor/probe/medium-engine/harness.test.ts:
 - Closed-list pins 3562-3563: extend the PROBE tail to ` && raw !== 'watercolor-gradient')` and the RUN tail to ` && scenarioRaw !== 'watercolor-gradient')` (single-line literals, both sides updated in the same edit as probe.ts/run.mjs).
 - Usage-bracket pins 3941, 4143, 4184, 4415, 4716, 4847, 4977: extend each literal's tail to `...|color-stops|photo-tips|watercolor-gradient]`. The message pin 4976 ('"photo-tips", ') stays valid because "watercolor-gradient" is inserted AFTER it.
 - Baselines sorted list (4638-4663): insert 'watercolor-gradient.json' after 'watercolor-50.json' and before 'white-over-blue.json'. Leave the neutral digest pins (4665-4668) untouched.
 - Add describe 'medium-engine probe — watercolor-gradient scenario' after the photo-tips describe, mirroring the color-stops describe shape: load the baseline; registration pins on PROBE and RUN — `if (scenario === 'watercolor-gradient') {`, `if (scenario === 'watercolor-gradient') return`, `let watercolorGradientCapture`, `const watercolorGradientReport = scenario === 'watercolor-gradient' && watercolorGradientCapture !== null ? watercolorGradientCapture : {}`, `...watercolorGradientReport,`, `|| scenario === 'watercolor-gradient'`, `&& raw !== 'watercolor-gradient'`, `sampleStopColors`, `'../../src/vector/spine'`; on RUN — `scenarioRaw !== 'watercolor-gradient'`, `"watercolor-gradient", `, `|color-stops|photo-tips|watercolor-gradient]`, `scenarioRaw === 'watercolor-gradient' && sizeRaw === undefined`. Baseline asserts: gate and scenario 'watercolor-gradient', brush 'round', width/height 512, verdict 'MEDIUM-ENGINE CAPTURED', pass true; rows keys exactly ['ramp', 'replayDigest', 'liveVsReplay', 'stops']; thresholds toEqual the literal object authored in probe.ts; ramp: 5 columns, strictly increasing blueShare, midpoint inside first/last, blueSpan at least thresholds.blueSpanMin; replayDigest: digestA === digestB, replaysEqual true, noStopsDiffers true, digestNoStops different; liveVsReplay: digestsEqual true, liveDigest === replayDigest, liveMid.blueShare at least thresholds.rightBlueShareMin and greater than liveMid.redShare; stops: count 4, indices [4, 8, 12, 16], colours ['#a22b44', '#773366', '#4d3c88', '#2244aa'], sampleColours length 17 with sampleColours[0] === '#cc2222' (base before the first stop), sampleColours[4] === '#a22b44', sampleColours[16] === '#2244aa'.
 - Baseline flow: run `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-gradient --scenario watercolor-gradient` from the repo root (writes /tmp/medium-engine/watercolor-gradient.json), read the capture, set thresholds at half margin in probe.ts, re-run, then copy /tmp/medium-engine/watercolor-gradient.json VERBATIM to packages/efx-watercolor/probe/medium-engine/baselines/watercolor-gradient.json (never hand-edit the JSON), pin the thresholds literal in harness, run `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient` (expect exit 0) and the harness tests.
 - Identity gates after the new scenario is registered: re-run and compare `neutral-identity` and `watercolor-50 --size 1080`, and re-run+compare `color-stops` (its single-stop i = 8 feed resolves identically under the gradient law — its committed baseline must stay byte-identical).

D. Skill docs (keyword-rich standards style, not incident reports):
 - .claude/skills/efx-paint-auto-color/SKILL.md — in the 'Continuous re-sample (quick 261227-ikj)' section (103-183): add the Quick 12 gradient law (dense colorStops: one stop per processed coalesced sample pushed unconditionally via pushAquarelleColorStop(colour, k) after setAquarelleLiveSampleColor(sample, colour); layer sink records every push — no same-colour skip; replay resolves through sampleStopColors in packages/efx-watercolor/src/vector/spine.ts — linear sRGB between consecutive stops ALONG THE PATH, station = sample arc length (the sampleVectorWidths mapping), stop.i maps to that sample's station clamped, base colour before the first stop, held at the last stop, malformed stop colour falls back to the base — the twin of sampleVectorColors / mixAnchorColor); update the per-sample live pigment bullet (the press sample carries its own pigment via setAquarelleLiveSampleColor(event, hex) beside the press pushAquarelleLivePigment(hex); no mid-stroke pushAquarelleLivePigment — the pigment rides the queued sample through onSamplePigment → Sample.pig → pigFrom/pigTo → pigmentAt; live = committed byte-exact because dense stops put every sample exactly on a stop); rewrite the Replay / bake bullet to the gradient law (drop "the latest stop with stop.i <= i, else the base colour"); add the watercolor-gradient probe bullet (baselines/watercolor-gradient.json, rows ramp, replayDigest, liveVsReplay, stops). Seams table: update the Continuous re-sample row to name sampleStopColors / dense stops; update the colorStops payload + replay row to add sampleStopColors; add a watercolor-gradient probe row beside the color-stops probe row.
 - .claude/skills/efx-paint-auto-color/references/auto-color.md — in the 'Continuous re-sample (quick 261227-ikj)' section: update 'Studio move handler' (dense stop per processed sample; the guard keeps only the ref writes; no mid-stroke live-pigment push), 'Per-sample live pigment' (press sample pigment; the engine channel; the note that the hold-step flag stays retired), 'Stop sink' (no same-colour skip — every push recorded; same-index replace), 'Per-sample pigment replay' (the sampleStopColors gradient law — arc length, base before first stop, held at the last, malformed → base), 'Probe scene' (add the watercolor-gradient row beside color-stops), 'UAT history' (add a 2027-01-01 quick 270101-fsi entry: Quick 12 gradient law — dense stops, arc-length linear sRGB interpolation via sampleStopColors, press sample pigment; watercolor live = committed byte-exact; live UAT PENDING).
 - .claude/skills/efx-paint-auto-color/references/keywords.md — append to the Keywords line: sampleStopColors, gradient law, linear sRGB, arc-length station, dense color stops, per-sample colour series, watercolor-gradient, watercolor-gradient.json, press sample pigment, Sample.pig.

E. .planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md — record: what changed per requirement fsi-01..fsi-04; the gate commands and their outcome verbatim (package build + check + vitest, app tsc + vitest, probe runs, compare outputs, baseline git status showing only watercolor-gradient.json); the design decisions (dense stops mechanism as the spec §3 dense per-sample reads option; press sample pigment; sampleStopColors arc-length law; the accepted residual corner: a null press sample adopting at sample j > 0 — live sample j has pigFrom null so its dabs paint the flat base while replay ramps base → hex across that segment; the probe's base prefix avoids it); the SPEC acceptance table rows 1-6 VERBATIM, each marked PENDING — live UAT (no "done" before live UAT).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-gradient --scenario watercolor-gradient && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-gradient && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50 && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate color-stops --scenario color-stops && node packages/efx-watercolor/probe/medium-engine/compare.mjs color-stops && node -e "const{execFileSync}=require('child_process');const out=execFileSync('git',['status','--porcelain','--','packages/efx-watercolor/probe/medium-engine/baselines'],{encoding:'utf8'}).trim();const bad=out.split('\n').filter(l=>l.trim()&&!l.includes('watercolor-gradient.json'));if(bad.length){console.error('unexpected baseline changes:',bad);process.exit(1)}console.log('baselines: only watercolor-gradient.json added')"</automated>
  </verify>
  <done>The watercolor-gradient scenario runs (ramp strictly increasing blueShare with the midpoint bracketed, replay digests equal and the no-stops control different, live-vs-replay digests byte-equal, 4 stops at [4, 8, 12, 16]); baselines/watercolor-gradient.json exists verbatim from run.mjs; compare.mjs passes for watercolor-gradient, neutral-identity, watercolor-50 and color-stops; the baseline git status shows only watercolor-gradient.json; the package suite (incl. harness pins) is green and package build + check pass; the skill docs describe the gradient law; the SUMMARY records gates, decisions and the SPEC acceptance rows PENDING live UAT.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded colorStops → replay pigment feed | Recorded stop data is consumed by resolveStrokeColorFeed on replay; malformed stop colours or indices must never throw or emit a non-hex colour |
| pointer event → per-sample colour WeakMap | The capture-phase pointer event keys the live per-sample colour WeakMap; the engine's pointermove reads the same event identity |
| live timing ↔ playback/bake | The live per-sample pigment series (queued sample pig) must equal the replay feed series byte-for-byte — any drift shows as live ≠ committed |
| probe capture → committed baseline | The baseline is generated by run.mjs and must match a fresh capture (compare mode 1) and the harness pins |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-270101-01 | Tampering / Denial of service | sampleStopColors (vector/spine.ts) | low | mitigate | Total and pure: non-finite or out-of-range stop.i clamps to 0..points.length-1; a malformed stop colour falls back to the base; an un-normalisable base returns verbatim; no throws; zero imports, no RNG (determinism scan); unit tests cover clamp, malformed, empty and un-normalisable inputs |
| T-270101-02 | Tampering | dense stop index (Studio move handler + layer sink) | low | mitigate | stopIndex = drained sample count + coalesced batch offset (k) keeps i strictly ascending; the live document's same-index replace keeps i unique; the recording validation boundaries (payload codec, Roto schema, AQTL codec) are unchanged and still fail-closed; the WeakMap key is the native event identity shared by the capture seam and the engine's pointermove |
| T-270101-03 | Repudiation | live vs replay pigment series | medium | mitigate | Live and replay use the same series: dense stops put every sample exactly on a stop so feed[i] = stop colour at i = live colour(i); the press sample carries pig = base so pigFrom/pigTo starts at the base; the probe's liveVsReplay asserts byte-exact digestsEqual — drift fails the gate, never tolerated |
| T-270101-04 | Tampering | probe capture / baseline evidence | low | mitigate | The baseline is copied verbatim from run.mjs output (never hand-edited); compare.mjs mode 1 re-derives and compares every field; harness pins the scenario registration, the thresholds echo and the row evidence; the baselines git-status gate allows only watercolor-gradient.json to appear |
| T-270101-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency and no package-install task: existing imports only (pigmentFromHex, spine helpers, vitest, the probe harness); the package-legitimacy gate is not triggered; packages/efx-watercolor source changes only |
</threat_model>

<verification>
- packages/efx-watercolor: `pnpm --dir packages/efx-watercolor run build`, `run check`, `exec vitest run` (all green, incl. spine, engineAdapter, colorStops codec and the medium-engine harness pins).
- app: `pnpm --dir app exec tsc --noEmit` and `exec vitest run` on PhysicsPaintStudio.test.ts, aquarelleColorPicker.test.ts, aquarelleRecordState.colorStopsRecord.test.ts, aquarelleAutoColor.test.ts (green).
- probe: `run.mjs --gate watercolor-gradient --scenario watercolor-gradient` then `compare.mjs watercolor-gradient` (exit 0); identity gates neutral-identity, watercolor-50 --size 1080 and color-stops run + compare (committed baselines byte-identical); `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` shows only watercolor-gradient.json.
- No new dependency; no dev server started; nothing pushed; .planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md untouched.
</verification>

<success_criteria>
- fsi-01: sampleStopColors (arc-length linear sRGB gradient twin) exported and tested; resolveStrokeColorFeed resolves the colorStops branch through it with the three guards intact.
- fsi-02: dense per-sample colorStops and per-sample pigments on the engine channel (press sample pig + per-sample move pig through onSamplePigment → Sample.pig → pigFrom/pigTo → pigmentAt); no mid-stroke setPigment; live = replay byte-exact in the probe.
- fsi-03: record format unchanged (colorStops field untouched, codecs untouched, Quick 10 codec tests green, every pre-existing baseline byte-identical).
- fsi-04: watercolor-gradient probe scene + baseline + compare + harness pins; skill docs (SKILL.md, references/auto-color.md, references/keywords.md) updated; SUMMARY records the gates, decisions and the SPEC acceptance rows 1-6 PENDING live UAT.
</success_criteria>

<output>
Create `.planning/quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/270101-fsi-SUMMARY.md` when done
</output>
