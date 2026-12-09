---
phase: 261209-hck
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/motionLayer.test.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md
autonomous: true
requirements: [261209-hck]
estimate:
  tokens: 28000              # calibrated: raw 55000 x factor 0.5 (48 samples) — inside the 100000 smart-zone budget
  raw_tokens: 55000
  tasks: 2
  confidence: high           # derived from the 48-sample calibration history, never self-rated
must_haves:
  truths:
    - "Pen 1B paints through its own pre-share fast path: the six surface gates (motionLayerActive, mergeStrokeLayer pass 4 surfaceStroke, gatherProgram surface selection, bristleInk direct stamp, drawDisplay solidPick, drawDisplay uSolidLive) all evaluate false for `pen` through the closed surface set `isSurfaceBristleResponse` = BRISTLE_RESPONSE_IDS minus pen, and the pen bristle-tip capture is byte-identical (cmp) to the accepted pre-share capture fze-pre-pen-pigment.png (the shipped 4f9373ab8 look, digestPigment 10828f86)."
    - "Pen stays a FULL bristle response everywhere else: the carrier gates (processInput and trace, `isBristleResponse(this.brush)`), the relief deposit (`isBristleResponse(b)`), the edge-layer gate (layerStrokeActive) and solidFilm's `b.id === 'bristle-solid'` are untouched, and bindGather's uTipStudyRibbon stays isStudyTipTexture-keyed — engineTipIdentity.test.ts pins the unchanged bind and is not edited."
    - "The seven bristle-* responses keep the shared surface engine: all six predicates evaluate true for them, and their bristle-tip captures plus the three study crops are byte-identical (cmp) to the accepted fze-post captures (round, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, solid, study1, study2, study3)."
    - "The surface set is a closed subset derived from the closed family set (BRISTLE_RESPONSE_IDS minus `pen`, never a prefix predicate), and a membership pin proves isSurfaceBristleResponse(pen) false while isBristleResponse(pen) true, both true for each of the seven bristle-* ids, and both false for an unknown `bristle-` id."
    - "The routing is exactly six call sites: `isSurfaceBristleResponse(this.brush)` count 6 [HEAD=0 EXPECT==6] and the family predicate remains at exactly 3 `isBristleResponse(this.brush)` sites (layer gate + two carrier gates) [HEAD=9 EXPECT==3]; `this.brush.id === 'bristle-solid'` stays 0 and `b.id === 'bristle-solid'` stays 1."
    - "Cost returns: pen bake is back in the pre class (fze measured 159 ms pre vs 222 ms under the shared routing; gate ±30 ms of the pre value) and the seven stay within ±30 ms of their fze-post bakes; the numbers are recorded in the SUMMARY."
    - "No shader/bristles edit (byte-identical vs quick base 39f8dc74c), no UI change, no app file; the focused suite, full package suite (vitest run only), check and build are green; the Studio UAT rows are recorded PENDING (human_needed) with the post-UAT follow-up to record the shared-engine rule WITH the Pen 1B exception in the efx-studio-paint skill."
  artifacts:
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "the six surface routing sites call isSurfaceBristleResponse(this.brush); the seven bristle-* ids answer true, `pen` answers false — the only behavior delta vs HEAD"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the kept family sites — layerStrokeActive (1362), processInput/trace carrier gates (3630/3687), the relief predicate isBristleResponse(b) (3834) and solidFilm b.id === 'bristle-solid' (3839) — keep pen inside the bristle carrier, physics, relief and edge layer"
    - from: packages/efx-watercolor/src/playground/brushes.test.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "the membership pin reads isSurfaceBristleResponse through the file's existing namespace cast (brushesModule) and asserts surface = carrier minus pen"
    - from: packages/efx-watercolor/probe/medium-engine/run.mjs
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the bristle-tip captures are cmp-gated byte-identical to the fze oracles: pen against fze-pre-pen, the seven + three study crops against fze-post-*"
---

<objective>
Take Pen 1B (`pen`) back out of the shared Medium surface-engine routing introduced by quick 261209-fze — only that brush. The artist's decision (2026-12-09): pen is slower under the shared engine (bake 159 → 222 ms, +40 % measured) and its fine-edge identity does not need the surface features.

Mechanism: a closed surface set in `brushes.ts` — `BRISTLE_RESPONSE_IDS` minus `pen` (the seven bristle-* ids) — with an exported helper `isSurfaceBristleResponse(b)`. Exactly SIX Engine.ts routing predicates switch from `isBristleResponse` to `isSurfaceBristleResponse`:
1. `motionLayerActive()` (line 1236)
2. `mergeStrokeLayer` pass 4 (`const surfaceStroke = ...`, line 1635, used at 3 sites)
3. `gatherProgram` surface selection (line 4691)
4. `bristleInk` direct stamp (line 5005)
5. `drawDisplay` `solidPick` (line 5635)
6. `drawDisplay` `uSolidLive` (line 5747)

`pen` STAYS in `BRISTLE_RESPONSE_IDS`: its carrier entry (`bristleStroke` at 3630/3687), the relief predicate at 3834, `layerStrokeActive` (1362) and `solidFilm` (3839, pinned 1) are unchanged, its physics/look are untouched, and bindGather's `uTipStudyRibbon` stays `isStudyTipTexture`-keyed (line 4867 — already texture-only since fze).

Evidence is byte-level against the accepted fze captures in /tmp/medium-engine: pen must cmp-equal `fze-pre-pen-pigment.png` (its pre-share look), the seven surface presets + solid + study1/2/3 must cmp-equal their `fze-post-*` captures, and the cost table must show pen back at its pre bake class. Tests go RED first, source GREEN second, two atomic commits.

Purpose: keep the shared engine for the seven responses that benefit while restoring pen's cheaper dedicated path, with zero look drift on either side.
Output: the surface-set helper + six-predicate switch with RED-first pins, byte-identity and cost evidence, green suite/check/build, and a SUMMARY with the Studio UAT marked PENDING (human_needed).

Source audit:
- GOAL (quick 261209-hck): exclude only Pen 1B from the shared surface routing — COVERED by Task 1 (helper + six switches) and the membership pin.
- REQ (the task brief): closed surface set + helper in brushes.ts; only the six named predicates switch; pen keeps carrier/physics/study-ribbon law; pins updated in the files that pin the switched strings; count pins kept; new exclusion pin added; byte-identity + cost evidence; suite/check/build; RED-first commits; no push/UI/shaders/server; docs not committed — COVERED by Tasks 1-2.
- RESEARCH: none (no RESEARCH.md); ground truth verified at HEAD 39f8dc74c — Engine.ts (1236, 1362, 1635-1659, 3630, 3687, 3834-3843, 4691, 4867-4868, 5005-5015, 5635, 5747), brushes.ts (343-356), solidMarker.test.ts (758-771, 797-808, 823-829, 1049-1073, 1109-1121), motionLayer.test.ts (208-233), brushes.test.ts (20, 31-56, 348-382), engineTipIdentity.test.ts (107-117). No open items.
- CONTEXT: the orchestrator's constraints (single plan, 1-3 tasks; helper next to BRISTLE_RESPONSE_IDS with one short WHY comment; keep the count pins; add the exclusion pin; no artist checkpoint; never push; RED then GREEN commits; docs uncommitted) — every item maps to a task or a verify gate.

Scope resolution (spec vs code — documented, not silently dropped). The brief lists engineTipIdentity.test.ts among "the files that pin those six strings"; in fact none of its pins reference any of the six switched strings. Its only nearby pin is the uTipStudyRibbon bind (line 114), which this quick explicitly leaves unchanged (`isStudyTipTexture`-keyed, as fze shipped it), so that file stays byte-identical and is guarded by the focused suite instead. The new exclusion pin lives in brushes.test.ts beside the existing closed-set membership tests (helper-level law, same module). Spatter was already excluded from the bristle family by fze's scope note; `pen` is the only id leaving a routing set in this quick.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-PLAN.md
@.planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md
@packages/efx-watercolor/src/playground/brushes.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/motionLayer.test.ts
@packages/efx-watercolor/src/playground/brushes.test.ts
@packages/efx-watercolor/src/playground/engineTipIdentity.test.ts

Load Skill("efx-studio-paint") before touching the engine: the surface law (the per-texel marker, the Emboss amplitude, the ONE display permutation) and the one-law deposit composite are this quick's subject. Load Skill("spike-findings-efx-motion-editor") before running the harness (references/measurement-harness.md: the real engine in headless Chrome, never the dev server; the harness rebuilds its bundle from src on each run, so a capture always reflects the working tree).

Current state (HEAD 39f8dc74c, quick 261209-fze shipped): the six predicates above already read `isBristleResponse(this.brush)`; Bristle Solid + the three study crops were sha-proven byte-identical under that routing; the seven non-solid presets changed by design and were artist-ACCEPTED on the fze contact sheet; pen's only visible delta was the shared routing itself (pre digestPigment 10828f86 → post 5f150e06) and +63 ms bake (159 → 222). The fze captures in /tmp/medium-engine are the byte oracles for this quick: `fze-pre-*` (shipped 4f9373ab8, pre-share) and `fze-post-*` (shared routing).

What makes the byte-identity oracles sound:
- Pen after this quick executes the exact boolean path it ran pre-fze: the six predicates false (as the pre-fze `brush.id === 'bristle-solid'` gates were false for pen), the study ribbon false (pre-fze: `false || false && ...`; post-fze and after: `isStudyTipTexture(pen) = false`), every kept site unchanged. No shader or bristles byte moves, so the render path is identical by construction.
- The seven bristle-* ids evaluate true on the surface set exactly as they did on the family set, so their runtime path is unchanged from fze-post.

No UI change exists or is needed (fze already shipped the tip rows for every `brush` tool; pen keeps its panel). `shaders.ts` and `bristles.ts` must stay byte-identical to the quick base 39f8dc74c; `brushes.ts` changes by design (the new set + helper).
</context>

<shared_routing>
<!-- The EXACT edits, applied VERBATIM by the executor in Task 1 after the RED pins. Line anchors are at HEAD 39f8dc74c. shaders.ts / bristles.ts / app files stay byte-identical. -->

<edit_surface_set>
In `packages/efx-watercolor/src/playground/brushes.ts`, directly after `isBristleResponse` (lines 343-356), add:

```ts
/**
 * quick 261209-hck: the shared SURFACE routing set — BRISTLE_RESPONSE_IDS
 * minus `pen`. Artist decision 2026-12-09: Pen 1B's fine-edge identity does
 * not need the surface features, and the shared routing measured +40 % bake
 * on it (159 → 222 ms). Pen stays a bristle response below (carrier,
 * physics, relief, edge layer); only the six surface gates use this set.
 */
const SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set(
  [...BRISTLE_RESPONSE_IDS].filter((id) => id !== 'pen'),
);

export function isSurfaceBristleResponse(b: { id: string; textureId?: string | null }): boolean {
  return SURFACE_BRISTLE_RESPONSE_IDS.has(b.id);
}
```

Keep the set PRIVATE (mirrors BRISTLE_RESPONSE_IDS); export only the helper, same signature shape as `isBristleResponse`. One short WHY comment only — do not expand it.
</edit_surface_set>

<edit_import>
`Engine.ts` line 1: add `isSurfaceBristleResponse` to the existing import from './brushes' (alphabetical, after `isStudyTipTexture`). No other import changes.
</edit_import>

<edit_motion_gate>
In `motionLayerActive()` (line 1236), replace the return:

```ts
    return isSurfaceBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;
```

Doc comment (1231-1234): "the Motion blur row's live arm for every bristle response" becomes "for every SURFACE bristle response (BRISTLE_RESPONSE_IDS minus Pen 1B — artist decision 2026-12-09); 0 is off..." — keep the rest verbatim.
</edit_motion_gate>

<edit_merge_union>
In `mergeStrokeLayer` (line 1635), replace the gate variable initializer:

```ts
    const surfaceStroke = isSurfaceBristleResponse(this.brush);
```

All three uses (`if (surfaceStroke)` at 1636, the `markerContent = true` guard at 1653 and the marker blit at 1659) and the pass-4 body are byte-identical. Comment (1629-1634): "now for EVERY bristle layer merge" becomes "now for every SURFACE bristle layer merge (Pen 1B excepted)".
</edit_merge_union>

<edit_gather_selection>
In `gatherProgram` (line 4691), replace the selection predicate:

```ts
    if (isSurfaceBristleResponse(this.brush)) {
```

The gatherSurface lazy-init block and return are byte-identical. Comment (4683-4690): rewrite as — the selection stays BRUSH-strict (never the sheet marker), now SURFACE-strict: every surface bristle response runs the surface permutation; Pen 1B answers false (artist decision 2026-12-09: fine-edge identity, measured +40 % bake it does not need) and keeps its pre-share carrier path; the feather-law fallback is retained for non-surface callers and for the permutation source pins, but no surface bristle response reaches it.
</edit_gather_selection>

<edit_direct_stamp>
In `bristleInk` (line 5005), replace the stamp predicate:

```ts
    if (isSurfaceBristleResponse(this.brush)) {
```

The stamp body (gatherProgram('bristleMarker'), bindGather, ONE/ONE_MINUS_SRC_ALPHA, draw into marker.read, markerContent = true) is byte-identical. Comment (4999-5004): "Every bristle deposit stamps the surface law" becomes "Every SURFACE bristle deposit stamps the surface law"; pen deposits never touch the marker.
</edit_direct_stamp>

<edit_display_pick>
In `drawDisplay` (line 5635), replace the pick:

```ts
    const solidPick = this.markerContent || (layerLive && isSurfaceBristleResponse(this.brush));
```

(line 5747) replace the live-surface flag:

```ts
      if (layerLive) gl.uniform1f(p.u.uSolidLive, isSurfaceBristleResponse(this.brush) ? 1 : 0);
```

Everything else in the solidPick block (surfacePrograms lazy pair, uMarker unit 14, uSolidGain, the seven tuning binds, uLayerLaw unit 15) is byte-identical. Comment (5629-5634): "picked per DRAW by content for every bristle stroke" becomes "for every surface bristle stroke (Pen 1B keeps the neutral pick — a pen stroke never sets the marker)" — the per-texel marker weight still isolates any mixed sheet.
</edit_display_pick>

<kept_sites>
Unchanged, explicitly:
- `layerStrokeActive` line 1362: `&& s.tool === 'brush' && isBristleResponse(this.brush);` (pen keeps its Edge layer machinery; pinned verbatim in motionLayer.test.ts:212, coverageLifecycle.test.ts:579, edgeBlur.test.ts:454/457, relief.test.ts:776 — do NOT touch).
- `processInput` line 3630 and `trace` line 3687: `const bristleStroke = s.tool === 'brush' && isBristleResponse(this.brush);` (pen keeps the carrier; engineTraceSpacing.test.ts:361 asserts the string exists).
- Line 3834: `const bristle = isBristleResponse(b);` and line 3839 `const solidFilm = b.id === 'bristle-solid';` (relief + Solid Bristle identity law; scattering.test.ts:484-488 pins the count 1 in the brush case and relief.test.ts:727 pins `isBristleResponse(b)`).
- Line 4867: `gl.uniform1f(p.u.uTipStudyRibbon!, isStudyTipTexture(this.brush.textureId) ? 1 : 0);` (engineTipIdentity.test.ts:112-116 pins this line; it stays byte-identical).
</kept_sites>

<comment_sweep>
Comment-only rewrites so the prose matches the narrower routing (comments are stripped before the count pins, so no pin is affected): the gatherSurface field doc (695-702: "selected FAMILY-STRICT (`isBristleResponse(this.brush)`...)" becomes SURFACE-STRICT via `isSurfaceBristleResponse`, and "every non-bristle caller" becomes "every non-surface caller (Pen 1B included)"), the surfacePrograms field doc (707-712: "a session that never paints a bristle response" becomes "a session that never paints a surface bristle response"), the marker doc (762-770: "Written by every bristle deposit ... so a non-bristle brush never touches its bytes" becomes "every surface bristle deposit ... Pen 1B and every non-bristle brush never touch its bytes"), the markerContent doc (838-845: "Set by every bristle deposit (never by a non-bristle brush)"), plus the six site comments above. Do NOT introduce a new `this.brush.id === 'bristle-solid'` literal anywhere (count pin requires 0).
</comment_sweep>
</shared_routing>

<render_matrix>
<!-- Exact harness commands. cwd = repository root. The harness rebuilds its bundle from src on each run. bristle-tip exports ONLY <gate>-pigment.png (+ <gate>.json). Every preset tip used here is a committed bundled mask. -->

```
render() {
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "$1" --scenario bristle-tip \
    --brush "$2" --stroke-size 256 --size 1024 "${@:3}"
}
```

Capture set (same operands as the fze matrix — IDENTICAL parameters before/after, the only change is the working tree):

| gate | operands | oracle (must cmp-equal) |
|---|---|---|
| hck-round | `--brush bristle-round` | `fze-post-round-pigment.png` |
| hck-acrylic | `--brush bristle-acrylic` | `fze-post-acrylic-pigment.png` |
| hck-impasto-soft | `--brush bristle-impasto-soft --texture wc/default-wootha-charcoal-017` | `fze-post-impasto-soft-pigment.png` |
| hck-impasto-hard | `--brush bristle-impasto-hard --texture wc/default-wootha-charcoal-006` | `fze-post-impasto-hard-pigment.png` |
| hck-chalk | `--brush bristle-chalk --texture wc/default-wootha-charcoal-006` | `fze-post-chalk-pigment.png` |
| hck-fiber-soft | `--brush bristle-fiber-soft --texture wc/default-wootha-050` | `fze-post-fiber-soft-pigment.png` |
| hck-solid | `--brush bristle-solid --texture wc/default-bristle-solid` | `fze-post-solid-pigment.png` |
| hck-pen | `--brush pen` | **`fze-pre-pen-pigment.png`** (the ONLY pre oracle — pen must leave the shared routing) |
| hck-study1 | `--brush bristle-solid --texture wc/default-bristle-solid` | `fze-post-study1-pigment.png` |
| hck-study2 | `--brush bristle-solid --texture wc/default-bristle-solid-02` | `fze-post-study2-pigment.png` |
| hck-study3 | `--brush bristle-solid --texture wc/default-bristle-solid-03` | `fze-post-study3-pigment.png` |

```
hck_set() {
  render hck-round        bristle-round
  render hck-acrylic      bristle-acrylic
  render hck-impasto-soft bristle-impasto-soft --texture wc/default-wootha-charcoal-017
  render hck-impasto-hard bristle-impasto-hard --texture wc/default-wootha-charcoal-006
  render hck-chalk        bristle-chalk        --texture wc/default-wootha-charcoal-006
  render hck-fiber-soft   bristle-fiber-soft   --texture wc/default-wootha-050
  render hck-solid        bristle-solid        --texture wc/default-bristle-solid
  render hck-pen          pen
  render hck-study1       bristle-solid        --texture wc/default-bristle-solid
  render hck-study2       bristle-solid        --texture wc/default-bristle-solid-02
  render hck-study3       bristle-solid        --texture wc/default-bristle-solid-03
}
```

Byte-identity gates (all under /tmp/medium-engine):

```
for k in round acrylic impasto-soft impasto-hard chalk fiber-soft solid study1 study2 study3; do
  cmp -s /tmp/medium-engine/fze-post-$k-pigment.png /tmp/medium-engine/hck-$k-pigment.png || exit 1
done
cmp -s /tmp/medium-engine/fze-pre-pen-pigment.png /tmp/medium-engine/hck-pen-pigment.png
```

Cost table (8 rows from the hck report JSONs; bakeMs/renderMs are printed by run.mjs as `bake`/`render` lines):

```
node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
const lines = [];
for (const p of ps) {
  const j = JSON.parse(fs.readFileSync("/tmp/medium-engine/hck-" + p + ".json"));
  lines.push(p + "\tbrush=" + j.brush + "\tbake=" + j.bakeMs + "ms\trender=" + j.renderMs + "ms");
}
fs.writeFileSync("/tmp/medium-engine/hck-cost.txt", lines.join("\n") + "\n");
'
test "$(cat /tmp/medium-engine/hck-cost.txt | wc -l | tr -d ' ')" = "8"
```

Cost-return gate — the ONE rule: pen's bake is compared to its fze-PRE value (159 ms; the shared routing read 222 ms), the seven to their fze-POST values (their routing is unchanged), tolerance ±30 ms (noise):

```
node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
for (const p of ps) {
  const h = JSON.parse(fs.readFileSync("/tmp/medium-engine/hck-" + p + ".json"));
  const ref = JSON.parse(fs.readFileSync(p === "pen" ? "/tmp/medium-engine/fze-pre-pen.json" : "/tmp/medium-engine/fze-post-" + p + ".json"));
  if (Math.abs(h.bakeMs - ref.bakeMs) > 30) { console.error(p + " bake " + h.bakeMs + "ms vs expected " + ref.bakeMs + "ms (not within 30ms)"); process.exit(1); }
  console.log(p + "\t" + ref.bakeMs + "\t" + h.bakeMs);
}'
```

Record every number (fze pre, fze post, hck) in the SUMMARY. The identity verdict is the cmp gates; the cost line is the reasonableness proof that pen left the surface machinery (expected ~159, not ~222).
</render_matrix>

<pins>
<!-- Exact pin rewrites, written RED-first in Task 1 (tests committed first, source second). Baselines recorded as [HEAD=<n> EXPECT<op><n>] on the comment-stripped Engine.ts (solidMarker ENGINE = stripComments(RAW_ENGINE)). No other test file changes; solidMotif, coverageLifecycle, relief, edgeBlur, scattering, engineTraceSpacing and engineTipIdentity stay byte-identical. -->

<solid_marker>
solidMarker.test.ts:
- Header items 6/7 (lines 27-34, comment-only): "for EVERY bristle response (quick 261209-fze)" becomes the surface-set wording ("every surface bristle response — BRISTLE_RESPONSE_IDS minus Pen 1B, artist 2026-12-09"); "or a live bristle layer" becomes "or a live surface bristle layer".
- Test `the fourth merge pass is the shared strokeLayerMarkerFS union, opacity-free` (line 758): only the slice anchor changes — `sliceBetween(ENGINE, 'const surfaceStroke = isSurfaceBristleResponse(this.brush);', 'this.markerContent = true;')`. The blit pin at 771 (`if (surfaceStroke) g.blit(...)`) and every other line stay byte-identical.
- Test `picks by content per DRAW` (797-808): the pin becomes `'const solidPick = this.markerContent || (layerLive && isSurfaceBristleResponse(this.brush));'`; retitle "markerContent, or a live surface bristle layer". The `surfacePrograms ??=` count (1), the constructed-program negatives and the bindTex(14/15) counts stay byte-identical.
- Test `binds uSolidLive and uLayerLaw on the layer surface arm only` (823-829): the pin becomes `'if (layerLive) gl.uniform1f(p.u.uSolidLive, isSurfaceBristleResponse(this.brush) ? 1 : 0);'`; the uLayerLaw pin is byte-identical.
- Test `selects the surface consumers for every bristle response` (1057-1073): retitle "selects the surface consumers for every surface bristle response (Pen 1B excluded)"; the pin becomes `expectContains(gatherProgram, 'if (isSurfaceBristleResponse(this.brush)) {')`; the comment "Family-strict" becomes "Surface-strict"; KEEP `gatherProgram.includes('markerContent') === false`, the `this.gatherSurface ??=` pin and the five aliases; RE-POINT the ordering pin at the SAME surviving branch: `expect(gatherProgram.indexOf('if (isSurfaceBristleResponse(this.brush)) {')).toBeLessThan(gatherProgram.indexOf('if (!this.featherLawActive())'))`. The expectContains line directly above keeps the ordering non-vacuous (no −1 comparison can sneak through).
- Test `labels the direct deposit stamp and closes the solid-id gates` (1109-1121): the ink pin becomes `expectContains(ink, 'if (isSurfaceBristleResponse(this.brush)) {')`. EXTEND the same test with the two routing-count pins (inline `match` counts, the file's existing idiom — there is no countOccurrences helper here):
  - `expect((ENGINE.match(/isSurfaceBristleResponse\(this\.brush\)/g) ?? []).length, 'exactly the six surface gates [HEAD=0 EXPECT==6]').toBe(6)`
  - `expect((ENGINE.match(/isBristleResponse\(this\.brush\)/g) ?? []).length, 'the layer and carrier gates stay family-strict — Pen 1B keeps its own fast path [HEAD=9 EXPECT==3]').toBe(3)`
  (Regex note: `isBristleResponse\(this\.brush\)` cannot match inside `isSurfaceBristleResponse(this.brush)` — the "is" is not contiguous — so the two counts are independent.)
  KEEP the two existing count pins byte-identical: `this.brush.id === 'bristle-solid'` → 0 [HEAD=0 EXPECT==0]; `b.id === 'bristle-solid'` → 1 [HEAD=1 EXPECT==1].
</solid_marker>

<motion_layer>
motionLayer.test.ts (test `adds the motion arm to the layer gate and reads the row live`, lines 208-233):
- Replace the motionLayerActive pin (line 220) with
    `'return isSurfaceBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;'`
- Update the comment (216-217): the Motion row is live for every SURFACE bristle response (quick 261209-hck: Pen 1B is excluded by artist decision 2026-12-09), not Solid Bristle alone; 0 stays off.
- The layerStrokeActive pin (line 212, `isBristleResponse(this.brush)`) and EVERY other pin in the file stay byte-identical — that gate keeps the family predicate.
</motion_layer>

<brushes_test>
brushes.test.ts — add the exclusion pin inside the existing describe `the bristle response predicate (64-21, D-27 revised post-UAT)` (348-382), using the file's existing namespace-cast idiom (`import * as brushesModule from './brushes'` at line 20; extend `GroupHelpers` at 31-36 and add an accessor beside `groupOf` at 53-56):
- Extend the `GroupHelpers` interface with `isSurfaceBristleResponse?: (b: { id: string; textureId?: string | null }) => boolean`.
- Add the accessor:
```ts
function surfaceResponse(): (b: { id: string; textureId?: string | null }) => boolean {
  expect(typeof helpers.isSurfaceBristleResponse, 'isSurfaceBristleResponse must be exported').toBe('function')
  return helpers.isSurfaceBristleResponse!
}
```
- New `it('routes the surface engine for the seven bristle-* responses but not Pen 1B (261209-hck)', ...)`:
  - for each of `['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'bristle-solid']`: `expect(isBristleResponse({ id }), ...).toBe(true)` AND `expect(surfaceResponse()({ id }), ...).toBe(true)`;
  - `expect(isBristleResponse({ id: 'pen' }), 'Pen 1B stays a bristle response (carrier/physics/relief/edge layer)').toBe(true)`;
  - `expect(surfaceResponse()({ id: 'pen' }), 'Pen 1B is OUT of the shared surface routing (artist decision 2026-12-09: fine-edge identity + measured +40 % bake)').toBe(false)`;
  - `expect(surfaceResponse()({ id: 'bristle-unknown' })).toBe(false)` (still a closed membership set, never a prefix predicate).
</brushes_test>

<red_proof>
Against the shipped fze routing (HEAD 39f8dc74c) the focused suite fails exactly on the new pins: 5 `it` blocks in solidMarker.test.ts (merge anchor, solidPick, uSolidLive, gather selection, direct stamp + counts), 1 in motionLayer.test.ts (motion return), 1 in brushes.test.ts (exclusion pin — the cast makes the missing export a clean assertion failure, never a module-load error). Record the RED output. After the source edit all focused suites are GREEN.
</red_proof>
</pins>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Take Pen 1B out of the shared surface routing — pins RED-first, helper + six-predicate switch GREEN, byte-identity and cost evidence</name>
  <files>packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/motionLayer.test.ts, packages/efx-watercolor/src/playground/brushes.test.ts</files>
  <precondition>The fze byte oracles exist and are readable: /tmp/medium-engine/fze-pre-pen-pigment.png, fze-pre-pen.json, fze-post-{round,acrylic,impasto-soft,impasto-hard,chalk,fiber-soft,solid,study1,study2,study3}-pigment.png, and the matching fze-post-*.json files. The harness is runnable from the repository root (headless Chrome available; `node packages/efx-watercolor/probe/medium-engine/run.mjs` builds and runs), no app server is running, and the working tree is clean. HEAD is 39f8dc74c or a descendant whose Engine.ts still carries the fze routing (`grep -c "const surfaceStroke = isBristleResponse(this.brush);"` = 1) and whose shaders.ts/bristles.ts are unchanged since 39f8dc74c; if HEAD has moved, substitute the actual starting commit in every `git diff --quiet 39f8dc74c` gate and note the substitution in the SUMMARY.</precondition>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN). Per <pins>:
    - solidMarker.test.ts: merge-union anchor, solidPick, uSolidLive, gather-selection + ordering pins switch to `isSurfaceBristleResponse`; the direct-stamp pin switches; two NEW routing-count pins [HEAD=0 EXPECT==6] and [HEAD=9 EXPECT==3]; the kept count pins stay 0/1; header comments swept.
    - motionLayer.test.ts: the motionLayerActive return pin switches; the layerStrokeActive pin and everything else stay.
    - brushes.test.ts: the new surface-set exclusion pin via the existing namespace cast (`isSurfaceBristleResponse`: pen false, carrier true; seven bristle-* ids in both).
    RED proof: the focused command below fails exactly on these 7 tests against the shipped source; record the output.
    Then implement per <shared_routing>: the brushes.ts surface set + helper, the Engine import, the six predicate switches and the comment sweep — nothing else.
  </behavior>
  <action>
    Follow <shared_routing>, <render_matrix> and <pins> verbatim. Order:
    1. Record the starting HEAD and the RED baselines on the comment-stripped Engine.ts: `isBristleResponse(this.brush)` 9 [EXPECT==3], `isSurfaceBristleResponse(this.brush)` 0 [EXPECT==6], `this.brush.id === 'bristle-solid'` 0 (kept), `b.id === 'bristle-solid'` 1 (kept).
    2. Write the pin rewrites and the new pins; run the focused suites and RECORD the RED output (7 failing tests, exactly the pins above); commit the tests only: `test(261209-hck-01): take Pen 1B back out of the shared surface routing (RED)`.
    3. Implement the GREEN: brushes.ts stays private `SURFACE_BRISTLE_RESPONSE_IDS` (BRISTLE_RESPONSE_IDS minus 'pen') + exported `isSurfaceBristleResponse` with the one short WHY comment; Engine.ts import + the six switches (motionLayerActive, surfaceStroke, gatherProgram, bristleInk, solidPick, uSolidLive) + the comment sweep. Do NOT touch layerStrokeActive, the carrier gates (3630/3687), the relief predicate (3834), solidFilm (3839), the study-ribbon bind (4867), shaders.ts, bristles.ts or any app file. Run the focused suites GREEN; commit: `feat(261209-hck-01): route the surface engine for the seven bristle-* responses only`.
    4. Capture the evidence set (`hck_set`, 11 bristle-tip captures) and write /tmp/medium-engine/hck-cost.txt per <render_matrix>. Run the byte-identity gates: the ten surface/study captures cmp-equal fze-post-*; pen cmp-equal fze-pre-pen. Run the cost-return gate (pen vs fze-pre ±30 ms; the seven vs fze-post ±30 ms).
    5. Run the untouched-law gate: `git diff --quiet 39f8dc74c -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts` exits 0 and `git status --porcelain` on those two paths is empty.
    Never push; never start the app server; vitest run only, never watch. Do not commit the SUMMARY/PLAN/STATE (the orchestrator commits docs). Do not run the full suite here — Task 2 owns it.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/motionLayer.test.ts src/playground/brushes.test.ts src/playground/solidMotif.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/edgeBlur.test.ts src/playground/scattering.test.ts src/playground/engineTraceSpacing.test.ts && for k in round acrylic impasto-soft impasto-hard chalk fiber-soft solid study1 study2 study3; do cmp -s /tmp/medium-engine/fze-post-$k-pigment.png /tmp/medium-engine/hck-$k-pigment.png || exit 1; done && cmp -s /tmp/medium-engine/fze-pre-pen-pigment.png /tmp/medium-engine/hck-pen-pigment.png && node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
const lines = [];
for (const p of ps) {
  const j = JSON.parse(fs.readFileSync("/tmp/medium-engine/hck-" + p + ".json"));
  lines.push(p + "\tbrush=" + j.brush + "\tbake=" + j.bakeMs + "ms\trender=" + j.renderMs + "ms");
}
fs.writeFileSync("/tmp/medium-engine/hck-cost.txt", lines.join("\n") + "\n");
' && test "$(cat /tmp/medium-engine/hck-cost.txt | wc -l | tr -d ' ')" = "8" && node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
for (const p of ps) {
  const h = JSON.parse(fs.readFileSync("/tmp/medium-engine/hck-" + p + ".json"));
  const ref = JSON.parse(fs.readFileSync(p === "pen" ? "/tmp/medium-engine/fze-pre-pen.json" : "/tmp/medium-engine/fze-post-" + p + ".json"));
  if (Math.abs(h.bakeMs - ref.bakeMs) > 30) { console.error(p + " bake " + h.bakeMs + "ms vs expected " + ref.bakeMs + "ms (not within 30ms)"); process.exit(1); }
  console.log(p + "\t" + ref.bakeMs + "\t" + h.bakeMs);
}' && git diff --quiet 39f8dc74c -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts && PORC=$(git status --porcelain -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts) && test -z "$PORC" && HEADSUBJ=$(git log -1 --format=%s) && case "$HEADSUBJ" in feat\(261209-hck-01\)*) ;; *) exit 1 ;; esac</automated>
    [VALIDATED: bash -n over the body and node --check over both node -e payloads — exit 0 at plan time; `git diff --quiet 39f8dc74c -- <the two law files>` exits 0 on the untouched HEAD tree; HEAD == 39f8dc74c at plan time; the HEAD-subject gate was re-validated fail-closed on the current docs subject and pass on a simulated `feat(261209-hck-01): …` subject]
    HEAD baselines: `isBristleResponse(this.brush)` count 9 → 3; `isSurfaceBristleResponse(this.brush)` 0 → 6; `this.brush.id === 'bristle-solid'` stays 0; `b.id === 'bristle-solid'` stays 1. The focused suites are RED on the 7 planned tests before the source edit (recorded) and GREEN after. The eleven captures cmp-equal their oracles (pen against the PRE capture — the only pre oracle); the cost table has 8 rows and pen's bake is within 30 ms of 159 ms (the shared routing read 222 ms); shaders.ts/bristles.ts are byte-identical to the quick base and the last commit is the feat commit.
  </verify>
  <done>The surface set exists (BRISTLE_RESPONSE_IDS minus pen, closed, derived) with the exported isSurfaceBristleResponse helper; exactly six Engine predicates switched and the family predicate remains at exactly 3 sites (layer + carrier gates); pen's bristle-tip capture is byte-identical to the pre-share look while the seven surface presets and three study crops are byte-identical to the accepted fze-post captures; pen's bake is back in its pre class and the seven are unchanged within noise; shaders.ts and bristles.ts are untouched; the RED-then-GREEN commits exist.</done>
</task>

<task type="auto">
  <name>Task 2: Final gates — full suite, check, dist rebuild, SUMMARY with the measured cost and PENDING Studio UAT</name>
  <files>.planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md</files>
  <precondition>Task 1's feat commit is on HEAD and the evidence files exist: /tmp/medium-engine/hck-{round,acrylic,impasto-soft,impasto-hard,chalk,fiber-soft,solid,pen,study1,study2,study3}-pigment.png and hck-cost.txt (8 rows).</precondition>
  <reversibility rating="reversible">The quick adds one derived set + helper and swaps six predicate call sites; every change is a one-commit revert and no data format, shader or preset moves.</reversibility>
  <action>
    1. Re-run the byte-identity gates (ten surface/study captures vs fze-post-*; pen vs fze-pre-pen) and the cost-return gate — confirm the evidence still matches the Task 1 captures (determinism is subsumed: byte-equal to the accepted oracles is stronger than a post2 re-render; no re-render is needed).
    2. Run the full package suite (vitest run only, never watch), `pnpm --dir packages/efx-watercolor run check`, and `pnpm --dir packages/efx-watercolor run build` so the artist's Studio UAT (a fresh app build resolving the package dist) runs the surface set with the pen exclusion.
    3. Write .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md: the routing map (the helper + the six switched sites + the explicitly kept family sites), the count baselines (9→3, 0→6, 0 kept, 1 kept), the byte-identity results (which captures cmp-equal which oracle, with pen's digestPigment 10828f86), the cost table (fze pre | fze post | hck per preset, note pen 159 | 222 | measured), the scope resolution (engineTipIdentity.test.ts untouched — its uTipStudyRibbon pin pins the unchanged bind), the RED/GREEN evidence, the commit list, and the Studio UAT rows marked PENDING (human_needed) — never passed:
       - One Pen 1B stroke is fast and identical to yesterday's pen (pre-share look).
       - The other seven responses still respond to Tip blur / Sampling / Motion blur and the surface relief.
       - Each keeps its own character (chalk stays chalk, impasto stays impasto, fibers stay streaked, round springy, acrylic even, solid as approved).
       - Post-UAT follow-up: once the artist approves, record the shared-engine rule in the efx-studio-paint skill WITH the Pen 1B exception (artist: pen needs its own fast path).
    4. Final untouched gate: shaders.ts and bristles.ts byte-identical to the quick base 39f8dc74c (committed or uncommitted edits both fail); no app file and no UI change in the phase diff; `git diff --stat 39f8dc74c..HEAD` lists only Engine.ts, brushes.ts and the three test files.
    Never push; do not commit the SUMMARY/PLAN/STATE (the orchestrator commits planning docs afterwards); never start the app server; vitest run only, never watch.
  </action>
  <verify>
    <automated>for k in round acrylic impasto-soft impasto-hard chalk fiber-soft solid study1 study2 study3; do cmp -s /tmp/medium-engine/fze-post-$k-pigment.png /tmp/medium-engine/hck-$k-pigment.png || exit 1; done && cmp -s /tmp/medium-engine/fze-pre-pen-pigment.png /tmp/medium-engine/hck-pen-pigment.png && node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
for (const p of ps) {
  const h = JSON.parse(fs.readFileSync("/tmp/medium-engine/hck-" + p + ".json"));
  const ref = JSON.parse(fs.readFileSync(p === "pen" ? "/tmp/medium-engine/fze-pre-pen.json" : "/tmp/medium-engine/fze-post-" + p + ".json"));
  if (Math.abs(h.bakeMs - ref.bakeMs) > 30) { console.error(p + " bake " + h.bakeMs + "ms vs expected " + ref.bakeMs + "ms (not within 30ms)"); process.exit(1); }
}' && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && test -f .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md && grep -q 'human_needed' .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md && git diff --quiet 39f8dc74c -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts && PORC=$(git status --porcelain -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts) && test -z "$PORC" && CHANGED=$(git diff --name-only 39f8dc74c..HEAD) && test -n "$CHANGED" && EXTRA=$(git diff --name-only 39f8dc74c..HEAD -- . ':!packages/efx-watercolor/src/playground/Engine.ts' ':!packages/efx-watercolor/src/playground/brushes.ts' ':!packages/efx-watercolor/src/playground/solidMarker.test.ts' ':!packages/efx-watercolor/src/playground/motionLayer.test.ts' ':!packages/efx-watercolor/src/playground/brushes.test.ts') && test -z "$EXTRA"</automated>
    [VALIDATED: bash -n over the body and node --check over the node -e payload — exit 0 at plan time; the diff allowlist was simulated: the five allowed files pass, an extra file fails and an empty diff fails (both fail-closed)]
    The identity and cost gates re-pass; the full suite, check and build are green; the SUMMARY exists and records `human_needed`; the phase diff (39f8dc74c..HEAD) touches only the five allowed source/test files — no shader, bristles, app or UI file.
  </verify>
  <done>The byte-identity and cost evidence re-pass on the shipped tree; the full package suite (vitest run), check and build are green; dist is rebuilt for the Studio UAT; the SUMMARY records the routing map, count baselines, gate results, measured cost table, RED/GREEN evidence, commits, the engineTipIdentity scope resolution, the Studio UAT rows as PENDING (human_needed) and the post-UAT skill-record follow-up with the Pen 1B exception; the phase diff contains only the five allowed files and nothing was pushed or committed beyond the two Task 1 commits.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| preset -> engine routing | the brush preset id is the only routing input; isSurfaceBristleResponse is the closed surface predicate, isBristleResponse the closed family predicate; no per-brush engine branch may appear |
| carrier vs surface | pen must stay INSIDE the carrier/relief/edge layer (family predicate) while OUTSIDE the surface gather/marker/display/motion (surface predicate) — a mis-scoped swap either disables pen's paint or restores its cost |
| harness -> repository | captures and the cost table land in /tmp only; no capture may be committed |
| surface routing -> cost | the point of the quick is pen's cost return; a silently missed predicate leaves the +40 % bake in place |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261209-hck-01 | Tampering | Engine.ts six predicate switches (missed site or over-sweep into the carrier/relief/edge gates) | high | mitigate | Exact new strings pinned RED-first at each site; routing counts `isSurfaceBristleResponse(this.brush)` 6 [HEAD=0] and `isBristleResponse(this.brush)` 3 [HEAD=9]; the kept layerStrokeActive/carrier/relief/solidFilm strings pinned verbatim in solidMarker, motionLayer, coverageLifecycle, edgeBlur, relief, scattering and engineTraceSpacing; pen + surface byte-identity gates |
| T-261209-hck-02 | Denial of service | pen bake still carrying the surface machinery (+40 %) | medium | mitigate | Cost-return gate compares pen to its fze-pre bake (159 ms; the shared routing read 222 ms), the seven to their fze-post values, ±30 ms; the numbers are recorded in the SUMMARY |
| T-261209-hck-03 | Tampering | pin rewrites masking a regression | medium | mitigate | Only the enumerated pins change; solidMotif/coverageLifecycle/relief/edgeBlur/scattering/engineTraceSpacing/engineTipIdentity stay byte-identical; the byte-identity gates on the other side (solid + study crops + the seven) prove the routing is live exactly where intended |
| T-261209-hck-04 | Tampering | shader/bristles drift sneaking a look change | medium | mitigate | `git diff --quiet 39f8dc74c -- shaders.ts bristles.ts` plus an empty porcelain on those paths in both tasks; the phase-diff file-list gate in Task 2 |
| T-261209-hck-SC | Tampering | package installs | low | accept | No package is installed; the quick edits existing workspace-package source and renders through the committed harness |

Security posture: ASVS L1 review, block on high — no high threat is left unmitigated. ai-integration / schema-gate hooks: not applicable (no external API, no schema change, no new data format).
</threat_model>

<verification>
Run from the repository root.

1. Focused suites: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/motionLayer.test.ts src/playground/brushes.test.ts src/playground/solidMotif.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/edgeBlur.test.ts src/playground/scattering.test.ts src/playground/engineTraceSpacing.test.ts`
2. Full suite: `pnpm --dir packages/efx-watercolor exec vitest run` (vitest run only, never watch)
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build` (local dist for the Studio UAT; dist is not committed)

Byte-identity gates (all under /tmp/medium-engine): `hck-{round,acrylic,impasto-soft,impasto-hard,chalk,fiber-soft,solid,study1,study2,study3}-pigment.png` cmp-equal the matching `fze-post-*-pigment.png`; `hck-pen-pigment.png` cmp-equals `fze-pre-pen-pigment.png` (the ONLY pre oracle — pen's pre-share look, digestPigment 10828f86).

Cost gate: /tmp/medium-engine/hck-cost.txt has 8 rows; pen's bake within ±30 ms of its fze-pre value (159 ms; the shared routing read 222 ms); the seven within ±30 ms of their fze-post bakes. All numbers recorded in the SUMMARY.

Grep gates (comment-stripped Engine.ts): `isSurfaceBristleResponse(this.brush)` count 6 [HEAD=0 EXPECT==6]; `isBristleResponse(this.brush)` count 3 [HEAD=9 EXPECT==3]; `this.brush.id === 'bristle-solid'` count 0 [HEAD=0 EXPECT==0]; `b.id === 'bristle-solid'` count 1 [HEAD=1 EXPECT==1]; the six new routing strings present.

Untouched gates: `git diff --quiet 39f8dc74c -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts` — diffed against the PHASE BASE commit (a committed in-phase edit fails too) — plus an empty `git status --porcelain` on those paths; the Task 2 phase-diff file list contains only Engine.ts, brushes.ts, solidMarker.test.ts, motionLayer.test.ts, brushes.test.ts.

Studio UAT (human_needed — recorded PENDING in the SUMMARY, never claimed here):
- One Pen 1B stroke is fast and identical to yesterday's pen (the pre-share look).
- The other seven responses still respond to Tip blur / Sampling / Motion blur and the surface relief.
- Each keeps its own character (chalk stays chalk, impasto stays impasto, fibers stay streaked, round springy, acrylic even, solid as approved).
- Post-UAT follow-up: record the shared-engine rule in the efx-studio-paint skill WITH the Pen 1B exception (artist: pen needs its own fast path).
</verification>

<success_criteria>
- `brushes.ts` carries a closed surface set derived as BRISTLE_RESPONSE_IDS minus `pen` (the seven bristle-* ids, never a prefix predicate) and an exported `isSurfaceBristleResponse` helper with one short WHY comment; `pen` stays in BRISTLE_RESPONSE_IDS.
- Exactly the six named Engine predicates switch to the surface helper; layerStrokeActive, the two carrier gates, the relief predicate, solidFilm and the study-ribbon bind stay byte-identical on the family/texture predicates; the routing counts pin 6 surface sites and 3 family sites.
- Pen's bristle-tip capture is byte-identical to the pre-share oracle (fze-pre-pen); the seven surface presets and the three study crops are byte-identical to the accepted fze-post captures; no shader/bristles/app/UI change exists.
- Pen's bake returns to its pre class and the seven stay within noise; the measured cost table is recorded in the SUMMARY.
- The pins are RED first (7 tests) and GREEN after; the full package suite, check and build are green; the SUMMARY marks the Studio UAT PENDING (human_needed) with the pen-exception skill follow-up; nothing was pushed and no docs artifact was committed by the executor.
</success_criteria>

<output>
Create `.planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md` when done (do not commit it — the orchestrator commits planning docs)
</output>
