---
phase: 261209-hck
plan: 01
subsystem: paint-engine
tags: [medium-engine, surface-routing, pen-1b, bristle-response, surface-gather, motion-blur, tdd, artist-decision]

# Dependency graph
requires:
  - phase: 261209-fze
    provides: the shared surface routing for every bristle response (the six predicates this quick narrows)
  - phase: 261206-gjh
    provides: the per-texel surface marker, the surface display programs and the merge union pass (Q2b)
  - phase: 261208-ize
    provides: the Motion blur directional gate (motionLayerActive) this quick re-scopes
provides:
  - "isSurfaceBristleResponse (SURFACE_BRISTLE_RESPONSE_IDS = BRISTLE_RESPONSE_IDS minus `pen`, closed and derived) as the SURFACE routing predicate for exactly the six surface gates"
  - "Pen 1B back on its pre-share fast path: bake 164 ms (fze-pre class 159 ms vs 222 ms under the shared routing) and a bristle-tip capture byte-identical to fze-pre-pen (digestPigment 10828f86)"
  - "the seven bristle-* responses unchanged: every capture byte-identical to its accepted fze-post oracle"
  - "measured cost table fze-pre | fze-post | hck per preset"
affects: [Studio UAT of the eight Medium bristle responses, efx-studio-paint skill (record the shared-engine rule WITH the Pen 1B exception post-UAT)]

# Actuals (#2632) — pairs with the plan's estimate; chars/4 over the realized diff.
actuals:
  tokens: 5754
  tasks: 2
  commits: 2
  plan_head_before: 39f8dc74c
  plan_head_after: 372e2c596

tech-stack:
  added: []
  patterns:
    - "Two closed routing sets, one family one surface: isBristleResponse (carrier/physics/relief/edge layer) and isSurfaceBristleResponse (gather/marker/display/motion), the latter DERIVED from the former by subtraction — never a per-brush engine branch, never a prefix predicate"
    - "A narrowed shared capability is one derived set plus six call-site swaps: the kept family sites stay byte-identical and are pinned verbatim by the untouched suites"

key-files:
  created:
    - .planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts

key-decisions:
  - "Pen 1B leaves ONLY the surface routing (the six gates) — artist decision 2026-12-09: fine-edge identity does not need the surface features and the shared routing measured +40 % bake (159 → 222 ms). Pen stays a bristle response everywhere else (carrier, physics, relief, edge layer)."
  - "The surface set is DERIVED (BRISTLE_RESPONSE_IDS minus 'pen') and closed — no second literal list, no prefix predicate; the new exclusion pin proves surface = carrier minus pen and refuses an unknown bristle- id."
  - "The layerStrokeActive gate, the processInput/trace carrier gates, the relief predicate isBristleResponse(b), solidFilm's b.id === 'bristle-solid' and the isStudyTipTexture-keyed uTipStudyRibbon bind stay untouched — pinned by the untouched suites (coverageLifecycle, engineTraceSpacing, relief, scattering, solidMotif, engineTipIdentity)."
  - "engineTipIdentity.test.ts untouched: its only nearby pin is the uTipStudyRibbon bind, which is not one of the six switched strings; the focused suite guards it byte-identically."

patterns-established:
  - "Routing counts are law: isSurfaceBristleResponse(this.brush) exactly 6 [HEAD=0] and isBristleResponse(this.brush) exactly 3 [HEAD=9] on the comment-stripped Engine.ts; the two regexes are independent because `is` is not contiguous inside isSurface."

requirements-completed: [261209-hck]

coverage:
  - id: D1
    description: "Pen 1B excluded from the shared surface routing via the derived closed surface set + six predicate switches; pen + seven surface presets + three study crops byte-identical to their oracles; pen bake back in its pre class"
    requirement: "261209-hck"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#the gather binds the surface programs brush-strictly (261206-gjh) — surface selection, direct-stamp pins and the two routing counts 0->6 / 9->3"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/motionLayer.test.ts#adds the motion arm to the layer gate and reads the row live — isSurfaceBristleResponse return; layerStrokeActive family pin unchanged"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/brushes.test.ts#routes the surface engine for the seven bristle-* responses but not Pen 1B (261209-hck)"
        status: pass
      - kind: integration
        ref: "probe/medium-engine bristle-tip: ten fze-post captures cmp-equal (round, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, solid, study1, study2, study3); pen cmp-equal to fze-pre-pen (the ONLY pre oracle, digestPigment 10828f86)"
        status: pass
      - kind: integration
        ref: "cost-return gate: pen bake 164 ms vs fze-pre 159 ms; the seven within ±16 ms of their fze-post bakes; hck-cost.txt 8 rows"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run — 51 files, 1357 passed, 8 skipped (1365)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run check — tsc --noEmit exit 0"
        status: pass
      - kind: other
        ref: "pnpm --dir packages/efx-watercolor run build — dist rebuilt for the Studio UAT (gitignored, not committed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Studio live UAT: one Pen 1B stroke fast and identical to the pre-share look; the seven other responses still respond to Tip blur / Sampling / Motion blur and the surface relief, each keeping its own character"
    requirement: "261209-hck"
    verification: []
    human_judgment: true
    rationale: "PENDING (human_needed): whether the live pen stroke reads as yesterday's pen and whether each routed response keeps its own character under its OWN landing bag (preset .defaults are applied by the Studio, never by Engine.ts) is the artist's visual judgment; the built dist is in place for a fresh app build."

duration: ~4min (RED/GREEN + harness captures + gates; ~15min including context load)
completed: 2026-12-09
status: complete
---

# Quick 261209-hck Plan 01: Pen 1B Excluded from the Shared Surface Routing Summary

**Pen 1B (`pen`) is back on its own pre-share fast path — the six surface gates (motionLayerActive, the merge-union surfaceStroke, the gather surface selection, the direct marker stamp, solidPick and uSolidLive) now read the derived closed set `isSurfaceBristleResponse` = BRISTLE_RESPONSE_IDS minus `pen`, its bristle-tip capture is byte-identical to the pre-share look (digestPigment 10828f86) and its bake returns to the pre class (164 ms vs 159 ms pre, 222 ms under the shared routing), while the seven bristle-* responses and the three study crops stay byte-identical to their accepted fze-post captures and pen keeps its carrier, physics, relief and edge layer.**

## Routing map — the helper and the six switched sites

`packages/efx-watercolor/src/playground/brushes.ts` (directly after `isBristleResponse`, private set + one exported helper, the plan's exact text with the one WHY comment):

```ts
const SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set(
  [...BRISTLE_RESPONSE_IDS].filter((id) => id !== 'pen'),
);

export function isSurfaceBristleResponse(b: { id: string; textureId?: string | null }): boolean {
  return SURFACE_BRISTLE_RESPONSE_IDS.has(b.id);
}
```

`packages/efx-watercolor/src/playground/Engine.ts` — import extended, then exactly six predicates switched:

| # | Call site (≈line) | Was (fze) | Now |
|---|---|---|---|
| 1 | `motionLayerActive()` ~1236 | `isBristleResponse(this.brush) && clamp(tipMotionBlur,0,1000) > 0` | `isSurfaceBristleResponse(this.brush) && clamp(tipMotionBlur,0,1000) > 0` |
| 2 | `mergeStrokeLayer` pass 4 ~1635 | `const surfaceStroke = isBristleResponse(this.brush);` | `const surfaceStroke = isSurfaceBristleResponse(this.brush);` (all three uses and the pass-4 body byte-identical) |
| 3 | `gatherProgram` surface selection ~4691 | `if (isBristleResponse(this.brush)) {` | `if (isSurfaceBristleResponse(this.brush)) {` |
| 4 | `bristleInk` direct stamp ~5005 | `if (isBristleResponse(this.brush)) {` | `if (isSurfaceBristleResponse(this.brush)) {` |
| 5 | `drawDisplay` solidPick ~5635 | `const solidPick = this.markerContent \|\| (layerLive && isBristleResponse(this.brush));` | `const solidPick = this.markerContent \|\| (layerLive && isSurfaceBristleResponse(this.brush));` |
| 6 | `drawDisplay` uSolidLive ~5747 | `isBristleResponse(this.brush) ? 1 : 0` | `isSurfaceBristleResponse(this.brush) ? 1 : 0` |

**Kept family sites — byte-identical and pinned by untouched suites:**

- `layerStrokeActive` ~1362: `&& s.tool === 'brush' && isBristleResponse(this.brush);` (motionLayer.test.ts:212, coverageLifecycle, edgeBlur, relief pins).
- `processInput` ~3630 and `trace` ~3687 carrier gates: `const bristleStroke = s.tool === 'brush' && isBristleResponse(this.brush);` (engineTraceSpacing pin).
- Relief + Solid identity ~3834/3839: `const bristle = isBristleResponse(b);` and `const solidFilm = b.id === 'bristle-solid';` (relief + scattering pins).
- `bindGather` ~4867: `uTipStudyRibbon` stays `isStudyTipTexture(this.brush.textureId)`-keyed (engineTipIdentity pin, untouched).

Comment sweep applied to prose only (gatherSurface / surfacePrograms / marker / markerContent field docs + the six site comments). `shaders.ts` and `bristles.ts` are byte-identical to the quick base `39f8dc74c`; no app file and no UI change.

## Count baselines (comment-stripped Engine.ts — the pins' instrument)

| Pattern | HEAD | Now |
|---|---|---|
| `isBristleResponse(this.brush)` | 9 | **3** [HEAD=9 EXPECT==3] |
| `isSurfaceBristleResponse(this.brush)` | 0 | **6** [HEAD=0 EXPECT==6] |
| `this.brush.id === 'bristle-solid'` | 0 | **0** (kept) |
| `b.id === 'bristle-solid'` | 1 | **1** (kept) |

## Byte-identity results (cmp -s, all under /tmp/medium-engine)

Harness: `node packages/efx-watercolor/probe/medium-engine/run.mjs --scenario bristle-tip --brush <id> --stroke-size 256 --size 1024 [--texture <mask>] --gate hck-<name>` — the real engine in headless Chrome, same operands as the fze matrix (the only change is the working tree).

| Gate | Operands | Oracle (cmp) | digestPigment |
|---|---|---|---|
| hck-round | `--brush bristle-round` | fze-post-round | 5f150e06 (match) |
| hck-acrylic | `--brush bristle-acrylic` | fze-post-acrylic | 5f150e06 (match) |
| hck-impasto-soft | `--brush bristle-impasto-soft --texture wc/default-wootha-charcoal-017` | fze-post-impasto-soft | 7686883b (match) |
| hck-impasto-hard | `--brush bristle-impasto-hard --texture wc/default-wootha-charcoal-006` | fze-post-impasto-hard | 53e4dca6 (match) |
| hck-chalk | `--brush bristle-chalk --texture wc/default-wootha-charcoal-006` | fze-post-chalk | 53e4dca6 (match) |
| hck-fiber-soft | `--brush bristle-fiber-soft --texture wc/default-wootha-050` | fze-post-fiber-soft | e6c3a986 (match) |
| hck-solid | `--brush bristle-solid --texture wc/default-bristle-solid` | fze-post-solid | 9b37f65b (match) |
| hck-pen | `--brush pen` | **fze-pre-pen (the ONLY pre oracle)** | **10828f86 (match — pre-share look restored)** |
| hck-study1 | `--brush bristle-solid --texture wc/default-bristle-solid` | fze-post-study1 | 9b37f65b (match) |
| hck-study2 | `--brush bristle-solid --texture wc/default-bristle-solid-02` | fze-post-study2 | 1b56b5d4 (match) |
| hck-study3 | `--brush bristle-solid --texture wc/default-bristle-solid-03` | fze-post-study3 | 9b1c99ca (match) |

All eleven `cmp -s` gates pass; every digest equals its oracle's digest. (The study1 gate shares the solid gate's operands, so their files coincide by construction.)

## Measured cost (real-engine harness, 1024² sheet, 256 px stroke — /tmp/medium-engine/hck-cost.txt, 8 rows)

`bakeMs` = script + settle (the paint cost; exports excluded). `renderMs` = the export/readback phase (flat within noise on all eight: 95–111 ms).

| Preset | bake fze-pre | bake fze-post (shared) | bake hck | vs oracle | render hck |
|---|---|---|---|---|---|
| round | 164 | 214 | 220 | +6 (fze-post) | 111 |
| acrylic | 163 | 217 | 213 | −4 (fze-post) | 108 |
| impasto-soft | 151 | 208 | 203 | −5 (fze-post) | 107 |
| impasto-hard | 150 | 207 | 198 | −9 (fze-post) | 107 |
| chalk | 148 | 205 | 201 | −4 (fze-post) | 107 |
| fiber-soft | 151 | 211 | 195 | −16 (fze-post) | 109 |
| solid | 206 | 213 | 197 | −16 (fze-post) | 95 |
| pen | **159** | **222** | **164** | **+5 (fze-pre)** | 111 |

Cost-return gate passes within ±30 ms: pen is back in its fze-pre class (164 vs 159; the shared routing had read 222), the seven stay within noise of their fze-post bakes. Render is flat — the routing never touched the export phase.

## RED/GREEN evidence (TDD)

- **RED (test commit `77c3e251f`):** the pin rewrites and the new pins were written first and run against the shipped fze source: **7 failed / 255 passed (262)** across the 9 focused files — exactly the planned pins:
  1. `solidMarker.test.ts` — the fourth merge pass is the shared strokeLayerMarkerFS union (slice anchor `surfaceStroke = isSurfaceBristleResponse(...)`)
  2. `solidMarker.test.ts` — picks by content per DRAW (solidPick pin)
  3. `solidMarker.test.ts` — binds uSolidLive and uLayerLaw (uSolidLive pin)
  4. `solidMarker.test.ts` — selects the surface consumers for every surface bristle response (gather selection)
  5. `solidMarker.test.ts` — labels the direct deposit stamp and closes the solid-id gates (stamp pin + the two NEW routing counts)
  6. `motionLayer.test.ts` — adds the motion arm to the layer gate (motionLayerActive return)
  7. `brushes.test.ts` — routes the surface engine for the seven bristle-* responses but not Pen 1B (the cast makes the missing export a clean assertion failure)
- **GREEN (feat commit `372e2c596`):** the surface set + helper, the Engine import, the six switches and the comment sweep. The 9 focused files (262 tests) pass; the full suite passes (51 files, 1357 passed, 8 skipped).

## Verification

| Gate | Result |
|---|---|
| Focused suites (solidMarker, motionLayer, brushes, solidMotif, coverageLifecycle, relief, edgeBlur, scattering, engineTraceSpacing) | 9 files, **262 passed** — exit 0 |
| `pnpm --dir packages/efx-watercolor exec vitest run` (never watch) | **51 files, 1357 passed, 8 skipped (1365)** — exit 0 |
| `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) |
| `pnpm --dir packages/efx-watercolor run build` | exit 0 — dist rebuilt for the Studio UAT (gitignored, not committed) |
| Byte-identity gates | 11/11 `cmp -s` pass: 10 surface/study captures vs fze-post-*; pen vs fze-pre-pen |
| Cost-return gate | pen 164 vs 159 (fze-pre); seven within ±16 vs fze-post; hck-cost.txt 8 rows |
| Grep gates (comment-stripped Engine.ts) | surface 6 [HEAD=0]; family 3 [HEAD=9]; `this.brush.id === 'bristle-solid'` 0 [HEAD=0]; `b.id === 'bristle-solid'` 1 [HEAD=1] |
| Untouched-law gate | `git diff --quiet 39f8dc74c -- shaders.ts bristles.ts` exit 0; `git status --porcelain` on those paths empty (diffed against the PHASE BASE, so a committed in-phase edit would also fail) |
| Phase-diff allowlist | `git diff --name-only 39f8dc74c..HEAD` = Engine.ts, brushes.ts, solidMarker.test.ts, motionLayer.test.ts, brushes.test.ts — nothing else |

## Scope resolution — engineTipIdentity.test.ts untouched

The brief listed `engineTipIdentity.test.ts` among "the files that pin those six strings"; in fact none of its pins reference any of the six switched strings. Its only nearby pin is the `uTipStudyRibbon` bind (line 114), which this quick explicitly leaves unchanged (`isStudyTipTexture`-keyed, as fze shipped it), so the file is byte-identical and guarded by the focused suite instead. The new exclusion pin lives in `brushes.test.ts` beside the existing closed-set membership tests (helper-level law, same module).

## Studio UAT — PENDING (human_needed)

NOT executed, NOT passed in this quick. The artist's live Studio session must run these rows before the quick is visually complete; the built dist is in place for a fresh app build.

| # | UAT row | Status |
|---|---|---|
| 1 | One Pen 1B stroke is fast and identical to yesterday's pen (the pre-share look) | PENDING (human_needed) |
| 2 | The other seven responses still respond to Tip blur / Sampling / Motion blur and the surface relief | PENDING (human_needed) |
| 3 | Each keeps its own character — chalk stays chalk, impasto stays impasto, fibers stay streaked, round springy, acrylic even, solid as approved | PENDING (human_needed) |

## Post-UAT follow-up

- Once the artist approves the Studio UAT, **record the shared-engine rule in the `efx-studio-paint` skill WITH the Pen 1B exception**: every Medium bristle response carries the bristle carrier, but only the seven surface bristle responses (BRISTLE_RESPONSE_IDS minus Pen 1B) paint through the shared surface gather / marker / display / motion gates; Pen 1B keeps its own fast path (artist: fine-edge identity + measured +40 % bake it does not need). Routing is `isSurfaceBristleResponse`, derived from `isBristleResponse` by subtraction. This skill update is explicitly deferred until approval.

## Task commits

1. `77c3e251f` — test(261209-hck-01): take Pen 1B back out of the shared surface routing (RED)
2. `372e2c596` — feat(261209-hck-01): route the surface engine for the seven bristle-* responses only

Measured from the plan base: `plan_head_before 39f8dc74c` → `plan_head_after 372e2c596`, **2 commits**; realized source diff = 23,015 chars over the five files (≈5,754 tokens at chars/4). No docs artifacts were committed by the executor; the SUMMARY/STATE are left to the orchestrator. Nothing was pushed; no app server was started; captures stayed in /tmp/medium-engine.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/brushes.ts` — `SURFACE_BRISTLE_RESPONSE_IDS` (private, derived) + exported `isSurfaceBristleResponse` (+15)
- `packages/efx-watercolor/src/playground/Engine.ts` — import + the six surface switches + the comment sweep (+49/−43); the kept family sites untouched
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — merge anchor, solidPick, uSolidLive, surface-selection and direct-stamp pins switched; two NEW routing-count pins; header sweep (+19/−12)
- `packages/efx-watercolor/src/playground/motionLayer.test.ts` — motionLayerActive return pin switched (+4/−3); the layerStrokeActive pin byte-identical
- `packages/efx-watercolor/src/playground/brushes.test.ts` — the namespace-cast exclusion pin: pen false / carrier true, the seven in both, an unknown id false (+20)
- `.planning/quick/261209-hck-exclude-pen-1b-from-the-shared-medium-su/261209-hck-SUMMARY.md` — this file (not committed by the executor)

## Decisions Made

- Pen leaves ONLY the surface routing; the carrier, physics, relief and edge layer keep the family predicate — the two-set split is the routing seam (family vs surface).
- The surface set is derived by subtraction (`BRISTLE_RESPONSE_IDS` minus `pen`) and private; only the helper is exported, mirroring `isBristleResponse`'s signature shape.
- The two routing counts are pinned independently (6 surface / 3 family); the regexes cannot cross-count because `is` is not contiguous inside `isSurface`.

## Deviations from Plan

None - plan executed exactly as written. (The plan's `estimate` carried 28,000 tokens; the realized diff measures ≈5,754 tokens at the same chars/4 scale — an under-estimate, recorded for calibration.)

## Issues Encountered

None blocking. One process note: during evidence gathering a shell-quoting slip in a read-only digest loop produced spurious ReferenceErrors; it was re-run cleanly (no file touched) and all 11 digest comparisons MATCH.

## Self-Check: PASSED

- `77c3e251f` and `372e2c596` are ancestors of HEAD (`git merge-base --is-ancestor` exit 0).
- `/tmp/medium-engine/hck-{round,acrylic,impasto-soft,impasto-hard,chalk,fiber-soft,solid,pen,study1,study2,study3}-pigment.png`, the matching hck JSONs and `hck-cost.txt` (8 rows) exist; the 11 cmp gates and the cost-return gate re-pass on the shipped tree.
- `shaders.ts` and `bristles.ts` are byte-identical to `39f8dc74c`; `git status --short` shows only this untracked quick directory.
