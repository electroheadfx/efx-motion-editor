---
status: resolved
trigger: "Studio stroke-settings Tools filter does not offer the media actually painted — no Watercolor/Water entry and every row reads Medium, even though the frame contains a translucent dripping wash."
created: 2026-12-01
updated: 2026-12-01
resolved: 2026-12-01
---

# stroke-tools-filter-medium

## Symptoms

DATA_START

**Expected behavior (artist, 2026-12-01, Studio Paint → stroke settings → List tab):**
The Tools filter should list every medium the frame actually contains.

**Actual behavior (artist):**
The Tools dropdown offers no Watercolor/Water entry, and every row reads "Medium", even though the frame contains a translucent dripping wash.

**Errors:**
None — no error, toast or log. The list renders and filters normally.

**Timeline:**
Observed 2026-12-01 on `v2.1.0-phase-60-2` (last saved 2026-12-01 00:56).

**Reproduction:**
Open the project → Studio Paint → stroke settings → List tab. Rows on frame 0 read "Medium" only; the Tools select offers "Medium" only.

DATA_END

## Current Focus

hypothesis: NOT a filter-derivation bug. The wash is recorded as `tool: 'brush'`
  (a watercolor-group tip painted under the brush tool), and the Tools menu is
  faithfully reporting the payload. This is the brush = "Medium" vocabulary
  decision (quick 261130-k7o), with a real recording-path gap underneath
  (watercolor is collapsed to engine `brush` at the adapter seam).
test: none — evidence-only session. No code change was approved or made.
expecting: n/a.
next_action: closed — verdict recorded; Option A approved for a separate quick.
reasoning_checkpoint: The filter options derive from the listed rows, so a tool
  present in the payload must appear in the menu. Decoding the actual saved AQTL
  body proved no `watercolor` or `water` row exists — every row is `brush`. The
  menu is therefore correct, and the question moves from derivation to
  vocabulary/recording.

## Evidence

- timestamp: 2026-12-01
  checked: the saved script snapshot for the artist's project —
    `~/Desktop/efx-motion-editor-project-test/v2.1.0-phase-60-2.mce/scripts/119b5287-0662-44e5-93b2-21d19a02bcb5/7d380929-cb4e-4080-9bc8-fad8e6b7ed86-v1.snap`
    (SNP1 v5 container → AQTL v5 body; saved 2026-12-01 00:56). A throwaway
    decoder in `/tmp/decode-snap.mjs` (outside the repo) parsed it.
  found: container lengths validate exactly — 15824 bytes =
    127 + 15133 (SNP1 `watercolorByteLength`, 24-byte AQTL header + 15109 body)
    + 4 + 470 (anchor section) + 4 + 86 (durable-base section); 23 events
    (11 strokes + 12 dry) and the stroke point counts sum to the declared 465.
  implication: the decode is structurally exact, not a heuristic read.

- timestamp: 2026-12-01
  checked: every stroke in that snapshot (tool byte, brushId, colour, playFrame,
    point count, params).
  found: **all 11 strokes carry engine tool byte 0 = `brush`.**
    - **The wash** — mutationId `3453`, playFrame 0, 18 points, colour `#1a88ec`,
      **`tool: 'brush'`, `brushId: 'round'`**. Params: bleed 50 / body 0 /
      dry 50 / edge 50 / water 50 / flow 50 / feather 0 / featherNoise 20 —
      the watercolor medium record (`round` is `group: 'watercolor'` in
      `BRUSH_PRESETS`, packages/efx-watercolor/src/playground/brushes.ts:405).
    - The other 10 — `tool: 'brush'`, `brushId: 'bristle-round'`, params
      bleed 22 / body 100 / feather 100 / water 26 — the acrylic Medium record.
  implication: the frame contains no `watercolor` and no `water` row. The
    Tools menu offering only "Medium" is truthful.

- timestamp: 2026-12-01
  checked: the list/filter chain from payload to menu.
    `toStudioStroke` copies `engine: { tool: s.tool }`
    (packages/efx-watercolor/src/payload/toStudioStroke.ts:269);
    `listSelectableAquarelleStrokes` reads `const tool = stroke.tool`
    (app/src/components/physic-paint/view/aquarelleStrokeSelection.ts:562);
    `strokeRowFilterValue` returns the raw tool for a non-vector, non-relief
    stroke (strokeSettingsModel.ts:354-372); `listStrokeToolOptions` derives its
    options from exactly those rows (strokeSettingsModel.ts:446-452);
    `STROKE_TOOL_LABELS.brush = 'Medium'` (strokeSettingsModel.ts:317).
  found: the row's type label and the Tools options are a faithful projection of
    the recorded payload — `listStrokeToolOptions` / `strokeRowFilterValue` /
    `STROKE_FILTER_ORDER` are **not** at fault.
  implication: a present tool must appear; nothing was present but `brush`.

- timestamp: 2026-12-01
  checked: why a watercolor stroke records `brush`.
    `PAYLOAD_TOOL_TO_ENGINE` maps `watercolor → brush`
    (packages/efx-watercolor/src/adapter/engineAdapter.ts:175-195);
    `applyLiveConfig` calls
    `engine.setTool(engineToolForAquarelleTool(aquarelleActiveTool.value))`
    (app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:365);
    the engine's union is four tools (packages/efx-watercolor/src/playground/Engine.ts:66);
    the recorder deliberately records the ENGINE-resolved tool, never the
    selection (`recordedTool = (tool ?? toolForSelection())`, AquarelleCanvasLayer.tsx:748-756;
    commit `234655adb`, quick 261028-k03 — the stylus-eraser law).
  found: a hand-painted watercolor stroke can never record `watercolor`; it is
    recorded as engine `brush`. By contrast, a VECTOR commit records
    `tool: toolForSelection()` (AquarelleCanvasLayer.tsx:681), so a path drawn
    with the Watercolor tool DOES record `watercolor` and reads
    "Watercolor-Vector". The payload union has five members
    (toStudioStroke.ts:65) and the AQTL codec writes/reads code 4
    (scriptTimelineCodec.ts:198-205).
  implication: the Watercolor-Vector vs Medium inconsistency is real and lives
    in the recording seam, not in the list. quick 261121-mtu's own truth claimed
    "a recorded watercolor stroke appears in the stroke list under its own
    category" (261121-mtu-PLAN.md:306).

- timestamp: 2026-12-01
  checked: the vocabulary decision behind "Medium".
  found: quick 261130-k7o deliberately renamed the brush family to mirror the
    Studio rails — "brush reads Medium, a converted brush path reads
    Medium-Vector; every other label (Watercolor, Water, Pen, Eraser, Vector)
    untouched" (261130-k7o-SUMMARY.md:46).
  implication: "Medium" is the intended label for tool `brush`, including a
    watercolor-group tip painted under it.

## Resolution

root_cause: The wash is a hand-painted watercolor stroke — `tool: 'brush'`,
  `brushId: 'round'` (watercolor group), carrying the watercolor medium record.
  The live recorder stores the ENGINE-resolved tool, and the adapter maps the
  payload-only `watercolor` member onto engine `brush` (261028-k03 / 261121-mtu),
  so the payload cannot say `watercolor`. The List's Tools option set is derived
  from those rows and is therefore correct: only `brush` exists, and
  `STROKE_TOOL_LABELS.brush` is "Medium" (261130-k7o). No bug in
  `listStrokeToolOptions` / `strokeRowFilterValue` / `STROKE_FILTER_ORDER`.

verdict: NOT a filter bug. Vocabulary/product decision, confirmed against the
  saved payload. Artist chose **Option A — display-only** on 2026-12-01.
  NO CODE CHANGED in this session; implementation belongs to a separate quick.

classification_rule_approved: For a NON-vector stroke, derive the Tools category
  from the tip's preset group (`brushId` → `BRUSH_PRESETS` group). Precedence:
  **vector / vectorDrawn > emboss (smoothRelief + tool `brush`) > watercolor-tip
  > raw tool.** Fail closed to the raw tool when the tip has no preset or no
  group. Display-only: the recorded payload is not rewritten.
  - Current code only knows the first two rungs plus raw tool; Option A inserts
    the watercolor-tip rung between `emboss` and raw tool.
  - Literal consequence for the implementing quick to confirm (not decided
    here): a non-vector Water/Pen/Lift stroke that still carries a
    watercolor-preset tip would classify as "Watercolor" under this precedence.

follow_ups:
  - "**Recording-path inconsistency remains (option B).** The payload still says
    `tool: 'brush'`, so a hand-painted watercolor stroke reads Medium while a
    vector path drawn with the same tool reads Watercolor-Vector. Resolving it
    means changing the recording path — highest risk area: the 261028-k03
    stylus-eraser law (the engine-resolved tool is deliberately recorded, never
    the selection; commit 234655adb). Needs its own decision + quick."
  - "**Custom tips cannot be classified.** Catalog `wc/custom-*` tips and
    deleted custom tips have no `BRUSH_PRESETS` entry and therefore no group;
    they fail closed to the raw tool and keep their current label."

files_changed: none — decision record only.

verification: evidence-only; no tests run, because no source changed (the
  project guardrail for this session was Studio-only, no paint/composite/engine
  change, and the outcome is a product decision).

uat: not applicable — no behavior change shipped.

reopen_condition: reopen if the artist wants option B (record the watercolor
  family) or if the literal watercolor-tip precedence above is rejected.
