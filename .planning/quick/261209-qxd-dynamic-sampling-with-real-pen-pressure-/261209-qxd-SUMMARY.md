---
phase: 261209-qxd
plan: "01"
subsystem: paint-engine
tags: [solid-bristle, tip-sampler, sampling, pen-pressure, dynamic-size, engine, tdd, quick]
status: complete

# Dependency graph
requires:
  - phase: 261209-ndg
    provides: the dynamic-size pressure law (Pressure size 0..500) and the Stroke.sizePr real per-dab pen-pressure gate the sampling law reads as its amplitude and its source
  - phase: 261209-fze
    provides: the shared surface engine (seven bristle responses) whose non-study tip sampler reads uTipSample through the S1 union law this quick feeds per dab
  - phase: 261208-* (sampler rows)
    provides: the Sampling row (SolidTuning.tipSample, 0..10000 band) this law takes as its base
provides:
  - bristles.ts — ONE exported pure law solidTipSampleEffective(brushId, base, pressureSize, pressure) = clamp(base + pressureSize · clamp01(t)², 0, SOLID_TIP_SAMPLE_MAX), gated to 'bristle-solid'; exact-base identities at pressure 0 / Pressure size 0 / every other response id
  - Engine.bindGather — the uTipSample bind now feeds the law from the tuning bag + this.stroke?.sizePr ?? 0 (the dynamic-size law's own real-pressure source); the old direct-bag bind is replaced
  - solidTuning.test.ts — the pen-pressure Sampling suite (export, exact-base identities, formula including the t² rise, full-pressure additions 1500/1200/200, gate over eight other ids, ceilings, finite guards, determinism, the ONE-consumer bind pins)
  - solidMarker.test.ts — the sampler-row bind pins now assert the law call and the real per-dab sizePr
  - The Solid Bristle skill documenting the per-dab pen-pressure sampling law and listing solidTipSampleEffective in its seams row
affects: [64-medium-engine, v2.2.0]

# Actuals (#2632) — pairs with the plan's estimate (30000 tokens / 2 tasks, chars/4 scale).
actuals:
  tokens: 4599
  tasks: 2
  commits: 3
  plan_head_before: 0a05127189ed18533de34b597642111e002747bf
  plan_head_after: a49bf9c270b677f7033274c3c23eacf9e0d5505a

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One law, one consumer: the per-dab sampling value is a package-exported pure function whose only runtime consumer is the uTipSample bind — the shader (its own clamp and the S1 union law) stays untouched"
    - "Real-pressure riding: the law reads the SAME Stroke.sizePr the dynamic-size law reads (set only from the raw sample p >= 0 at the two processInput sites), so the same stroke script binds the same per-dab number live and on the bake replay — no new state, no record field"
    - "Byte-identity by early return: pressure 0 (mouse), Pressure size 0 and every non-bristle-solid id return the finite-guarded base unchanged, with no arithmetic — the shipped sampling everywhere"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md

key-decisions:
  - "D-1: the law lives in bristles.ts beside solidPressureRadius (ONE family home), not index.ts — no app consumer exists; the engine and the unit tests import it directly"
  - "D-2: the t² rise and the direct-in-sampling-units amplitude follow the plan exactly — at full pressure the addition equals the Pressure size value (base 1000 + 500 → 1500; base 0 + 200 → 200); no rounding and no retyped literals"
  - "D-3: the finite guards + band clamps inside the law implement threat T-261209-qxd-01 — a bad row or sample can never poison the uniform, and the unchanged shader re-clamps to 0..5000"

metrics:
  duration: ~4m
  completed: 2026-12-09
---

# Quick 261209-qxd — Dynamic Sampling with Real Pen Pressure Summary

> **REVERTED 2026-12-10** — the artist judged the per-dab pen-pressure sampling feature unconvincing and not useful. The code, test and skill commits of this quick were reverted (commit b6f8bc7a7); Sampling is the flat `SolidTuning.tipSample` again. This planning artifact remains as history; the UAT rows below were never run.

The Render tab's Sampling row grew per dab with real pen pressure — `samplingEff = clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX)` — through ONE exported law wired into the `uTipSample` bind, with the shader, the S1 union law and the dynamic-size law untouched.

## Must-haves

| # | Truth | Status |
| --- | --- | --- |
| 1 | samplingEff = clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX), base = SolidTuning.tipSample, pressureSize = SolidTuning.pressureSize (0..500 in sampling units), t = the SAME real per-dab pen pressure the dynamic-size law reads (stroke.sizePr; mouse t = 0) | VERIFIED in code — `solidTipSampleEffective` in bristles.ts; Engine bind passes `this.solidTuning.tipSample`, `this.solidTuning.pressureSize`, `this.stroke?.sizePr ?? 0` |
| 2 | Pressure 0 returns exactly base (byte-identical uniform); Pressure size 0 byte-identical at every pressure | VERIFIED in code — `toBe(1000)` exact-identity pins at pressure 0 and for pressureSize 0 at pressures 0 / 0.4 / 1 (early return, no arithmetic) |
| 3 | At full pressure the added sampling equals the Pressure size value | VERIFIED in code — base 1000 + 500 → 1500; base 0 + default 200 → 200; base 1000 + default 200 → 1200; t² rise pinned (0.5 → +25 %, 0.25 → +6.25 %) |
| 4 | Gated to 'bristle-solid' exactly like solidPressureRadius; the six other surface responses and every other id keep EXACTLY base sampling under pen pressure | VERIFIED in code — eight-id gate pin at pressure 1 / pressureSize 500 returns exactly 1000 |
| 5 | ONE pure law in bristles.ts; Engine.bindGather's uTipSample bind is its only runtime consumer; shader clamp, S1 union law, dynamic-size law, footprint, tip-heading law, edge/opacity, fibers, emboss, Tip blur, Motion blur rows and the cursor ring untouched | VERIFIED in code — count gates below (uTipSample bind 1, old bind 0, solidPressureRadius 2, sizePr gate 2, sDose clamp line 1); full engine suite green |
| 6 | Deterministic and parity-safe: the value derives only from the recorded stroke.sizePr (itself only from the recorded raw sample p at the two existing processInput sites); live and bake replay bind the same per-dab number | VERIFIED by construction — no new state, no record field; the bind reads the same field the approved dynamic-size law reads; the bake adapter replays through the same processInput/bindGather path |
| 7 | Studio live UAT (human, PENDING) | PENDING (human_needed) — rows below, never claimed as passed |

Overall verification: `human_needed` (all automated must-haves verified in code; six Studio UAT rows await the artist).

## What was built

**Task 1 (tracer, TDD; commits `5d87448a1` RED → `44155c934` GREEN)** — `solidTipSampleEffective` in `bristles.ts`: finite-guarded base clamped to 0..SOLID_TIP_SAMPLE_MAX; non-`bristle-solid` ids return exactly the base; finite-guarded growth clamped to 0..SOLID_PRESSURE_SIZE_MAX; `clamp01` of the finite-guarded pressure; early return on growth 0 or pressure 0 (byte-identity, no arithmetic); otherwise `min(b + growth · p · p, SOLID_TIP_SAMPLE_MAX)`. The Engine imports it and replaces the direct-bag `uTipSample` bind with the composed call from the tuning bag + `this.stroke?.sizePr ?? 0`; the adjacent sampler-rows comment names the per-dab law. RED was captured on the planned targets (namespace-cast symbol undefined on all nine law tests; the static bind pins miss; the marker pin misses) — 10 failed | 83 passed before the implementation. GREEN: 102 passed (the three existing focused suites; `surfaceLaw.test.ts` named in the plan's command was retired in favour of `solidMarker.test.ts`, per that file's own header).

**Install-time state note:** the plan's behavior text said `solidPressureRadius(` appears twice in Engine (import + call); the import line carries no paren. The test pins the plain-name count (2 = import + call), matching the plan's own grep gate, so the guard's intent holds.

**Task 2 (commit `a49bf9c27`)** — the Solid Bristle skill: the tip-sampler paragraph names the per-dab pen-pressure sampling law (formula, base = Sampling row, pressureSize = Pressure size row used directly in sampling units, t = stroke.sizePr, bristle-solid only, exact base at pressure 0 / Pressure size 0 / mouse, t² rise, shader clamp + S1 union untouched, live = bake); the Pressure size paragraph states the row is the artist's pressure amplitude for size AND density; the seams row lists `solidTipSampleEffective` beside `solidPressureRadius`. Full gate sweep run (below); this SUMMARY written with the evidence and pending UAT rows.

## Gates

| Gate | Result |
| --- | --- |
| Focused (task 1): `vitest run solidTuning solidMarker solidMotif surfaceLaw` | GREEN — 3 files, 102 passed (surfaceLaw.test.ts no longer exists; solidMarker.test.ts replaced it) |
| `pnpm --dir packages/efx-watercolor exec vitest run` (full) | GREEN — 53 files, 1398 passed, 8 skipped (pre-existing skips) |
| `pnpm --dir packages/efx-watercolor run check` | GREEN — tsc clean |
| `pnpm --dir packages/efx-watercolor run build` | GREEN — dist local, never committed |
| `pnpm --dir app run typecheck` | GREEN — tsc clean (no app source changed; the app suite not required for this quick — the package is resolved from dist, rebuilt above) |
| Tracer feedback gate (post-GREEN re-run; end-of-phase mode, automated-only verify) | PASSED — focused suites + check + build re-run green on the committed tree; no checkpoint needed |

Task-1 grep count gates (comment-filtered; HEAD baseline measured 2026-12-09):

| Gate | HEAD | After | Expected |
| --- | --- | --- | --- |
| bristles.ts `export function solidTipSampleEffective` | 0 | 1 | == 1 |
| Engine.ts `solidTipSampleEffective` | 0 | 2 | >= 2 (import + bind) |
| Engine.ts old direct-bag uTipSample bind | 1 | 0 | == 0 |
| Engine.ts `p.u.uTipSample!` | 1 | 1 | == 1 (exactly one bind) |
| Engine.ts `this.stroke?.sizePr ?? 0` | 1 | 2 | == 2 (dynamic size + sampling bind) |
| Engine.ts `solidPressureRadius` | 2 | 2 | == 2 (mutation guard) |
| Engine.ts `s.sizePr = q.p >= 0` | 2 | 2 | == 2 (mutation guard) |
| shaders.ts sDose clamp line | 1 | 1 | == 1 (shader untouched) |
| solidMarker.test.ts old direct-bag uTipSample bind | 1 | 0 | == 0 |

Skill doc gates: `grep -c "pen-pressure sampling"` SKILL.md 0→1; `grep -c "solidTipSampleEffective"` SKILL.md 0→2.

## Determinism note

The per-dab uniform value derives ONLY from the recorded stroke: `sizePr` is set at exactly the two existing `processInput` sites from the raw sample pressure (`q.p >= 0 ? clamp(q.p, 0, 1) : 0`), the same source the approved dynamic-size law reads. The bake adapter replays the recorded script samples through the same `processInput`/`bindGather` path, so the re-render binds the same per-dab `uTipSample`. No new state, no new record field, no new random draw — the law is a pure function of the three tuning/row inputs and the sample pressure. The uniform is a float; the unchanged shader re-clamps it (0..5000 in sDose), so the band ceiling cannot leak out of range.

## Deviations from plan

- **Stale file reference in the task-1 verify command (documented, no action):** the plan's focused command names `src/playground/surfaceLaw.test.ts`, which does not exist in the package — `solidMarker.test.ts` replaced it (its own header: "Replaces surfaceLaw.test.ts"). Vitest ran the three existing focused suites green; the intent (the four Solid Bristle law suites) holds. The skill's seams row was left listing `surfaceLaw.test.ts` unchanged (the plan said change nothing else).
- **Pin-shape note (documented, no action):** the plan's behavior text said `solidPressureRadius(` appears twice in Engine; the import line has no paren, so the test pins the plain-name count (2 = import + call) per the plan's own grep gate.
- No auto-fixes, no auth gates, no blockers, no deferred items.

## Studio UAT (PENDING — human_needed, artist user-side; never claimed as passed)

| # | Row |
| --- | --- |
| 1 | Solid Bristle, Sampling 1000 / Pressure size 200: light pen pressure paints near the base chip density, strong pressure visibly denser along the chip. |
| 2 | Pressure size 0: identical to today at any pen pressure and any Sampling value. |
| 3 | Mouse / trackpad: identical to today (base sampling) at any rows. |
| 4 | A live stroke equals its re-render/bake (force a re-render and compare). |
| 5 | The six other surface responses keep today's sampling under pen pressure. |
| 6 | The hover cursor ring is unchanged. |

## Commits

- `5d87448a1` test(261209-qxd-01): add failing pins for the per-dab pen-pressure Sampling law
- `44155c934` feat(261209-qxd-01): compose uTipSample per dab from the real pen pressure
- `a49bf9c27` docs(261209-qxd-01): document the per-dab pen-pressure sampling law

Code-only per-task commits; the `.planning` artifacts (this SUMMARY, STATE) are the orchestrator's docs commit.

## Self-Check: PASSED

- All three task commits (`5d87448a1`, `44155c934`, `a49bf9c27`) verified as ancestors of HEAD.
- All five modified files present on disk; this SUMMARY present at the required path; measured commits = 3 from the plan ledger (base `0a0512718`).
