---
phase: 261129-h22
verified: 2026-11-29T11:53:42Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/quick/261129-h22-harden-the-edge-blur-regression-guards-c/261129-h22-PLAN.md
  - .planning/quick/261129-h22-harden-the-edge-blur-regression-guards-c/261129-h22-SUMMARY.md
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
covered_digest: "v4:sha256:5f2ebf9d633ae87e42a64f40e784e9517daf2dbdefb50990396cba4d98ad0740"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261129-h22: Harden the Edge blur regression guards — Verification Report

**Phase Goal:** Harden the Edge blur regression guards — fail-if-returned pins for the three rejected forms (the mean pair ½(mC+mT), the single-scaled reach falloff·EDGE_BLUR_REACH_MAX, the per-factor product blur(a0)·blur(channel0)); test-only, no UAT surface.
**Verified:** 2026-11-29T11:53:42Z
**Status:** passed
**Re-verification:** No — initial verification (no prior VERIFICATION.md existed in the quick directory)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The shipped law is untouched: pair = min(mC, mT), reach = the 4..16 ramp, contribution = one blurred product of raw cover × raw channel — the only diff is inside edgeBlur.test.ts. | ✓ VERIFIED | `git diff --name-only ce9528666..HEAD` names exactly 4 files: the quick's PLAN.md, SUMMARY.md, `.planning/STATE.md`, and `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — zero law/probe/constant files. Last commit touching `shaders.ts`/`Engine.ts`/`edgeBlur.mjs` is `89d171460`, which predates the plan base `ce9528666`. Source read directly: `shaders.ts:2110-2112` `float slbPair(float mC, float mT){ return min(mC, mT); }`; `shaders.ts:2134`, `2143` the raw product `texture(coverTex, uv).x * texture(channelTex, uv)` and the weighted tap term with the raw cover×channel product multiplied before the pair weight; `Engine.ts:1264-1267` binds `uBlurReach` to `EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(this.params.edgeBlurFalloff, 0, 1)`; `Engine.ts:538-539` the 4/16 constants. |
| 2 | Each of the three rejected forms is fail-if-returned: the same predicate that passes on the shipped source fails on an in-memory copy rewritten to the rejected spelling — mean pair ½(mC + mT), single-scaled reach falloff·EDGE_BLUR_REACH_MAX with no 4-texel floor, and the per-factor product blur(a0)·blur(channel0). | ✓ VERIFIED | Three `it`s in the new describe (`edgeBlur.test.ts:281-434`): `isConfinedPair` (squashed body equals `return min(mC, mT);` AND no `+`), `isFloorAnchoredReach` (squashed extracted uBlurReach argument, one trailing comma stripped, equals the ramp), `isProductGather` (squashed centre product + the exact weighted tap term + no `slbCover(` + exactly 2 `texture(coverTex,` and 2 `texture(channelTex,` reads). Every probe asserts the substitution landed before asserting rejection: pair — 3 mean spellings (`0.5 * (mC + mT)`, `(mC + mT) * 0.5`, `0.5 * mC + 0.5 * mT`); reach — 3 single-scaled spellings (comma/no-comma), each re-yielding a uBlurReach argument; product — (a) tap cover → `slbCover(coverTex, tap)`, (b) centre → `slbCover(coverTex, uv) * texture(channelTex, uv)`, (c) injected `slbCover(coverTex, uv) * slbCover(coverTex, uv)` (shipped helper-product matches: 0, injected: non-zero). Executed green: filtered suite 18/18. Independently re-evaluated outside vitest with the same extraction/predicate logic: shipped pair `"\n  return min(mC, mT);\n"` → true, all three mean mutants → false; a hostile hybrid `0.75*min(mC,mT) + 0.25*(mC+mT)` → false; shipped reach argument → true, all three single-scaled mutants → false (a different ramp spelling `REACH_MIN + REACH_MAX * clamp(...)` also → false); shipped product → true, mutants (a)/(b) → false, helper-product scan 0 shipped / 1 injected. |
| 3 | No existing assertion is weakened or removed: edgeBlur.test.ts grows from 15 to 18 `it` blocks and every pre-existing pin passes unmodified. | ✓ VERIFIED | `it` block count: 15 at `ce9528666` (git show) → 18 at HEAD. `git diff ce9528666..HEAD --numstat` for the file: **193 insertions, 0 deletions** — the file is purely additive relative to the plan base, so no pre-existing line was removed or edited. The pre-existing pins remain in place (e.g. `countOccurrences(SHADERS, 'return min(mC, mT);')` = 1 and the mean ×0 pin at `edgeBlur.test.ts:208-210`). Full package suite re-run on the final tree: `Test Files 45 passed (45)` / `Tests 1222 passed \| 8 skipped (1230)`, 0 failed. |
| 4 | The nine-bar edgeBlur.mjs sweep reproduces the 261129-fxe readings exactly — the engine is untouched, so the instrument must be byte-identical. | ✓ VERIFIED | Operative condition proven first-hand: `shaders.ts`, `Engine.ts`, `edgeBlur.mjs` and the constants are outside `git diff ce9528666..HEAD`, and the last commit touching them is `89d171460` (pre-base) — the instrument is byte-identical. Corroborated by the execution log `/tmp/medium-engine/261129-h22-sweep.log`: `bars: (a) PASS \| (b) PASS \| (c) PASS \| (d) PASS \| (e) PASS \| (f) PASS \| (g) PASS \| (h) PASS \| (i) PASS` and the readings match the 261129-fxe baseline verbatim — (d) 32.35 < 39.57 < 51.58 < 53.97 < 59.90; (e) worst |Δ mass| 0.81 %; (g) R 20843 (eroded 2234), film @ 93acca3f, display @ 18e48914; (h) R 7981, eroded 774, film @ 75eda4d6; (i) foot −4.39 vs −7.10, gain 2.71. The sweep itself was not re-run (unchanged instrument; a re-run could only prove determinism, not the preservation law this truth asserts). |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/edgeBlur.test.ts` | A new fail-if-returned describe with the three rejected-form pin families, their mutation probes and their numeric witnesses | ✓ VERIFIED | Exists (530 lines). Substantive: `describe('the rejected forms are fail-if-returned (r9p + fxe regressions)')` at line 281 carries three `it` blocks — pair, reach, product — each with a predicate, a reflow tolerance witness, 3 mutation probes (all asserted to land), and a numeric witness (pair 0 vs 0.5; reach ramp floor vs zero floor, constants read from Engine.ts; product 0 vs 15/256). No stub, skip or placeholder. Wired: vitest collects and runs it — filtered run `18 passed (18)`, and the package suite (45 files) includes it green. Data-flow trace: N/A — source-scan test, no rendered dynamic data. |

**Artifacts:** 1/1 verified

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `edgeBlur.test.ts` | `shaders.ts` | Brace-matched `functionBody(SHADERS, /float\s+slbPair\s*\(/)` and `functionBody(SHADERS, /vec4\s+slbProduct\s*\(/)` — min pair and one raw-product gather | ✓ WIRED | `SHADERS = stripComments(readFileSync(shaders.ts))` (lines 83, 99); the brace-matcher walks to depth 0 (lines 134-149), so the product body includes the tap term inside the for-loop (an indexOf slice would truncate and the count pins would fail — they pass). Predicates true on the real source (test green; independently replicated). |
| `edgeBlur.test.ts` | `Engine.ts` | The extracted `uBlurReach` bind argument must equal the floor-anchored 4..16 ramp | ✓ WIRED | `ENGINE = stripComments(readFileSync(Engine.ts))` (lines 82, 98); `sliceBetween(ENGINE, 'private edgeBlurUniforms(p: Program) {', 'private layerBlend(')` + `/p\.u\.uBlurReach!,\s*([\s\S]*?)\);/` (lines 319-322) extracts the real bind argument; `isFloorAnchoredReach` true on it (test green; independently replicated). Numeric witness reads `EDGE_BLUR_REACH_MIN/MAX` from the Engine source, never hardcoded (lines 357-370). |

**Wiring:** 2/2 connections verified

### Data-Flow Trace (Level 4)

N/A — test-only quick task. The changed file is a source-scan test; it renders no data and has no runtime data source to trace.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| The three pin families pass on the shipped law and reject their mutants | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/edgeBlur.test.ts` | `Test Files 1 passed (1)` / `Tests 18 passed (18)` | ✓ PASS |
| No pre-existing pin broke; package suite healthy | `pnpm --dir packages/efx-watercolor exec vitest run` | `Test Files 45 passed (45)` / `Tests 1222 passed \| 8 skipped (1230)` — 0 failed | ✓ PASS |
| Typecheck clean | `pnpm --dir packages/efx-watercolor run check` | `tsc --noEmit`, exit 0 | ✓ PASS |
| Predicates genuine, not vacuous (independent of vitest) | `node -e` replication of the exact strip/brace-match/squash predicates on the real sources plus regressed spellings | shipped pair/reach/product → true; all 9 mutant spellings + a hybrid mean + a different ramp spelling → false; helper-product scan 0 shipped / 1 injected | ✓ PASS |
| Test file has no disabled or vacuous rows | `grep -E "it\.skip\|describe\.skip\|test\.skip\|xit(\|xdescribe(\|\.only(\|it\.todo\|test\.todo"` on the file | no matches | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| `packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-h22` | recorded in `/tmp/medium-engine/261129-h22-sweep.log` (2026-11-29 12:23, before the test-only hardening commit) | Nine bars PASS: `(a) PASS \| (b) PASS \| (c) PASS \| (d) PASS \| (e) PASS \| (f) PASS \| (g) PASS \| (h) PASS \| (i) PASS`; readings match the 261129-fxe baseline verbatim | ✓ PASS (log; not re-run — the probe, the engine and the constants are byte-untouched by this quick, so the instrument is identical) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261129-h22 | `261129-h22-PLAN.md` (`requirements: [261129-h22]`) | The quick task itself — three fail-if-returned pin families; test-only, no UAT surface | ✓ SATISFIED | No `REQUIREMENTS.md` entry exists (quick tasks live outside the milestone requirements); the requirement is fully evidenced by truths 1-4 above. |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `packages/efx-watercolor/src/playground/edgeBlur.test.ts` | 261129-h22 | 18 | 0 | No — source-scan pins with literal law expectations plus in-memory mutation probes; no expected values generated by the system under test | Value / behavioral (exact-equality predicates, proven-rejecting mutants, numeric witnesses) | PASS |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0. **Insufficient assertions:** 0.

### Decision Coverage

Skipped — the quick task directory carries no CONTEXT.md `<decisions>` block.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None — no TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER, no disabled test, no empty implementation, no console.log in the changed file | — | — |

**Anti-patterns:** 0 found (0 blockers, 0 warnings).

### Human Verification Required

N/A — test-only quick task with no UAT surface. All four truths are verified programmatically (source-scan pins executed by vitest, package suite, typecheck, git-diff preservation proof, and the nine-bar probe log). No behavior-dependent truth is left unexercised.

### Notes on the final tree (post-run hardening)

The final tree carries two commits beyond the SUMMARY's recorded `plan_head_after` (`05ebd5854`):

- `60a241354` — the quick docs (PLAN/SUMMARY/STATE).
- `b8fa53370` — a post-run hardening commit that made the guard pins layout-independent: `normalize` (collapse whitespace to one space) replaced by `squash` (remove all whitespace), `functionBody` located by declaration regex + brace matching (so an opening brace on its own line is layout), whitespace-tolerant regexes for the mutant injections, and a reflow tolerance witness per guard. Verified as a strengthening, not a weakening: all mutation probes still assert the substitution landed before rejecting, the brace matcher still walks to depth 0, and the three predicates reject every rejected spelling (test green on the final tree; independently replicated).
- Consequence: the SUMMARY's `actuals.commits: 2`, `plan_head_after: 05ebd5854...` and "+162 lines" are stale relative to the final tree (4 commits for this quick; the test file is +193/−0 from the plan base). This is informational — every gate it reports was re-verified on the final tree in this pass and holds. No must-have is affected.

### Gaps Summary

**No gaps found.** All four must-have truths verify on the final tree, the single artifact is substantive and wired, both key links are live, no anti-patterns or debt markers exist in the changed files, and the package suite (45 files, 1222 passed / 8 skipped, 0 failed) and typecheck (exit 0) are green. The three rejected Edge-blur forms — the mean pair, the single-scaled reach and the per-factor product — can no longer return by respelling without tripping a guard that is itself proven to fail on an in-memory mutant of the shipped source.

---

_Verified: 2026-11-29T11:53:42Z_
_Verifier: Claude (gsd-verifier)_
