---
phase: 261208-hyo
plan: 01
subsystem: paint-engine
tags: [solid-bristle, sampling, shader, tip-sampler, tdd, artist-uat]

# Dependency graph
requires:
  - phase: 261208-h8g
    provides: linear Tip blur / Sampling / Motion blur rows over their bands
  - phase: 261207-hnq
    provides: SolidTuning bag and the live sampler uniforms (uTipSample, uTipMotionBlur)
  - phase: 261206-q3u
    provides: deterministic stroke-anchored surface sampler (no per-stroke phase)
provides:
  - "S1 union-7 Sampling law live in the non-study branch of the surface tipMask"
  - "natural-size chip sampling (no texture-Y frequency gain) densified by six arc-shifted MAX taps"
  - "Sampling 0 byte-identical to the shipped build; study crops and every other brush untouched"
  - "rebuilt local package dist for the artist's Studio UAT"
affects: [Studio Solid Bristle sampling UAT, future sampling-law candidates]

# Actuals (#2632) — pairs with the plan's estimate; chars/4 over the realized diff.
actuals:
  tokens: 2329
  tasks: 3
  commits: 2
  plan_head_before: 16e431a86b78ec3d02e0642d53957136956316bc
  plan_head_after: f3271a8c03bca3c7a17eeb379a0bce50f641891e

tech-stack:
  added: []
  patterns:
    - "Sampling as a union of shifted full-size chip reads (the motion row's MAX mechanism at a phase dose), never a frequency multiply"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts

key-decisions:
  - "Artist's pick from the rendered contact sheets: S1 union-7 (recorded 2026-12-08) — implemented verbatim from the plan's <sampling_candidates>"
  - "Sampling 0 is preserved by the motion-row precedent: mix(x, y, step(1e-4, uTipSample)) returns the shipped t2 exactly"
  - "The motion dose is physical at every Sampling value: dU = uTipMotionBlur * 0.0025 no longer multiplies a sampling gain"

patterns-established:
  - "Sampling densifies along the arc by unioning shifted full-size taps; the chip keeps its natural size and never stretches"
  - "New sampler laws are proven byte-identical at 0 through the real-engine harness (pre/post sha256 diff) and reproduce the artist-picked candidate render exactly"

requirements-completed: [261208-hyo]

coverage:
  - id: D1
    description: "S1 union-7 Sampling law in the surface tipMask non-study branch, with the frequency gain retired and the Sampling pins rewritten RED-first"
    requirement: "261208-hyo"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMotif.test.ts#gives every other tip the ARC-anchored stroke-frame law with the two live sampler rows"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#replaces the tooth operand AND the tip arm in the surface gather"
        status: pass
      - kind: integration
        ref: "probe/medium-engine run.mjs bristle-tip: hyo-pre/post sha256 diff empty (8 gates)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Studio visual UAT of the S1 law with the artist's text tip and Wootha (vertical/horizontal/curved)"
    verification: []
    human_judgment: true
    rationale: "What the paint LOOKS like at high Sampling (densifies into continuous paint, no vertical squash, tip character preserved mid-range) and that Sampling 0 matches the shipped build is the artist's live Studio call; vitest has no WebGL2 and screenshots cannot carry that judgment."

duration: 4min
completed: 2026-12-08
status: complete
---

# Quick 261208-hyo Plan 01: Solid Bristle Sampling — S1 union-7 Summary

**The artist-picked S1 "union-7" Sampling law replaces the texture-Y frequency gain: the surface chip samples at its natural size and densifies with six arc-shifted MAX taps, byte-identical at Sampling 0 and reproducing the picked contact-sheet candidate at 5000.**

## Performance

- **Duration:** 4 min (task 3 continuation; task 1 + the artist checkpoint ran in the earlier session)
- **Started:** 2026-12-08T12:22:17Z
- **Completed:** 2026-12-08T12:25:30Z
- **Tasks:** 3/3 (task 1 render matrix and the blocking-human checkpoint completed before this continuation)
- **Files modified:** 3

## Artist's pick

**S1 — "union-7"** (recorded 2026-12-08 at the blocking-human checkpoint). Contact sheets judged:
- `/tmp/medium-engine/hyo-ref-contact.png` — shipped reference (the vertical squash)
- `/tmp/medium-engine/hyo-s1-contact.png` — **S1 union-7 (picked)**
- `/tmp/medium-engine/hyo-s2-contact.png` — S2 mirror-7
- `/tmp/medium-engine/hyo-s3-contact.png` — S3 union-13

## Accomplishments

- Shared base replacement applied verbatim in the non-study branch of the surface `tipMask`: `float u = (alongPx / hw) * 0.5 + 0.5;` (the natural chip size) and `float dU = uTipMotionBlur * 0.0025;` (the motion row's physical dose at every Sampling value).
- S1 arm inserted verbatim after the seven-tap motion chain: `sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002`, six shifted MAX taps at 1/6-cycle phases plus the base, gated by `t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));`.
- The retired gain token (`repeatGain`) is gone: comment-filtered count 0 (HEAD baseline: 3 code lines / 4 raw lines).
- Study branch, `tipTap`, the upright mapping, the jitter block, the seven-tap motion chain, the tail smoothstep, the uniform declarations and every other brush are untouched.

## TDD evidence

- **RED:** pins written first and committed as `a32ef2074` (`test(261208-hyo-01)`). Both target tests failed on the first planned new-law token (`missing source text: float u = (alongPx / hw) * 0.5 + 0.5;`), 55/57 passing; machine records `.gsd/tdd-evidence/261208-hyo-01/task3-red-{motif,marker}.json` both returned `RED_EVIDENCE_OK` (`target_test_failed`).
- **GREEN:** implementation committed as `f3271a8c0` (`feat(261208-hyo-01)`); focused suites 57/57 pass.
- No REFACTOR commit needed.

## Byte-identity evidence

Harness: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate <gate> --scenario bristle-tip --brush bristle-solid --stroke-size 256 --size 1024 --texture <mask> --tip-sample <0|5000> --curve <0|100>` (real engine, headless Chrome). The bristle-tip scenario emits the `<gate>-pigment.png` export.

- `shasum -a 256 /tmp/medium-engine/hyo-pre-*.png` vs `hyo-post-*.png` (prefix renamed, sorted): **diff empty — 8/8 byte-identical**.
- `digestPigment` pre == post for every gate:
  - text tip Sampling 0 straight `e02c69fe`, curved `605e9286`
  - study crop 1 (`wc/default-bristle-solid`) 0 and 5000 `9b37f65b`
  - study crop 2 (`-02`) 0 and 5000 `1b56b5d4`
  - study crop 3 (`-03`) 0 and 5000 `c797a63b`
- Final-law evidence (not identity-gated): `hyo-final-{t5000s,t5000c,w5000s,w5000c}` differ from the shipped reference by design (`ecec9f5d`, `e1ac4ac1`, `54caafe7`, `d18b0d06` vs ref `0227d079`, `630cefa5`, `84fcc55b`, `3ee50018`) and are **identical to the task-1 S1 candidate renders** — the live law reproduces the exact look the artist picked.

## Verification

| Gate | Result |
|------|--------|
| `vitest run solidMotif.test.ts solidMarker.test.ts` | 57/57 pass |
| `vitest run` (full package, never watch) | 50 files, 1345 passed, 8 skipped (1353) |
| `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| `pnpm --dir packages/efx-watercolor run build` | exit 0 — dist rebuilt 2026-12-08 (ESM `index.mjs` carries `sDose`, zero `repeatGain`); dist is gitignored, not committed |
| pre/post sha256 diff | empty (8 gates) |
| comment-filtered `repeatGain` grep | 0 (baseline 3; expectation 0) |
| Temp hygiene | `tmp-text-tip.mask` absent; `git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts` empty; manifest reverted |

## Task Commits

1. **RED — Sampling pins** — `a32ef2074` (test)
2. **GREEN — S1 law** — `f3271a8c0` (feat)

Measured from the plan ledger: `plan_head_before` 16e431a86b78ec3d02e0642d53957136956316bc → `plan_head_after` f3271a8c03bca3c7a17eeb379a0bce50f641891e, 2 commits. Docs artifacts (SUMMARY/STATE) are left to the orchestrator.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/shaders.ts` — natural-size arc coordinate, physical dU, S1 union-7 arm; branch comments rewritten off the retired frequency scaling
- `packages/efx-watercolor/src/playground/solidMotif.test.ts` — new-law pins (u, dU, sDose, shifted tap, mix gate) and `expectNotContains(surface, 'repeatGain')`
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — the same tokens inside the surface token loop plus the negative pin; study/tipTap/motion pins untouched

## Decisions Made

- Implemented S1 verbatim from `<sampling_candidates>` (no reinterpretation) — the final-law digests equal the candidate's contact-sheet renders, proving the pick is what shipped.
- Kept the uniform block byte-identical (its stale "panel's 0..100 slider is exponential" comment stays; only the branch bullet that described the retired Sampling behavior was rewritten, including its now-linear 0..5000 row band).

## Deviations from Plan

### Process ordering (hygiene constraint)

**1. [Process] Temporary manifest lifecycle reordered to keep suites off the temp entry**
- **Found during:** Task 3
- **Issue:** The plan's literal order (pre captures → pins → shader → post captures → revert) would run the focused vitest suite while the temporary `wc/default-tmp-text-tip` manifest entry and mask existed — contradicting task 1's hard rule that no test suite runs while the temporary entry exists.
- **Fix:** Captured `hyo-pre-*` with the temp entry, reverted it, ran RED and GREEN suites on the clean tree, recreated the temp entry for `hyo-post-*` + `hyo-final-*`, reverted it again before the full suite / check / build. Same captures, same gates, hygiene preserved.
- **Files modified:** none beyond the planned three (temp manifest/mask never staged)
- **Verification:** `git status --porcelain` on `app/src/assets/brush-tips` empty; mask absent before every suite/build.

**2. [Process] Identity gates computed over the actual harness export suffix**
- **Found during:** Task 3
- **Issue:** `<render_matrix>` names `-transparent.png` artifacts; the bristle-tip scenario emits only `<gate>-pigment.png`.
- **Fix:** The sha256 pre/post diff and all comparisons use the actual `-pigment.png` exports, corroborated independently by the JSON `digestPigment` values.
- **Verification:** diff empty; digest pairs match.

---

**Total deviations:** 2 process-only (0 law/code deviations)
**Impact on plan:** No behavioral difference; both deviations protect the temp-hygiene guardrail and measure the true artifacts.

## Issues Encountered

None.

## Studio UAT — PENDING (human_needed, artist-side)

Not yet judged; never claimed as passed here.

- [ ] Text tip + Wootha, vertical / horizontal / curved strokes: high Sampling densifies into continuous paint with **no vertical squash**; the tip keeps its visible character at mid values.
- [ ] Sampling 0: the painted motif is unchanged from the shipped build.
- [ ] Motion blur still smears along the arc identically at every Sampling value.

The local package dist was rebuilt so a fresh app build picks up the S1 law.

## Known Stubs

None — the law is live in the shipped gather; no placeholder or unwired path.

## Threat Flags

None — no new uniform, sampler, texture unit or endpoint; the temporary manifest entry and mask were never staged and are reverted.

## Next Phase Readiness

- S1 is live in the package source and the rebuilt local dist; the Studio UAT rows above are the only remaining gate.
- If the artist rejects the look live, the law is one commit to revert (`git revert f3271a8c0`) and re-candidate.

---
*Quick: 261208-hyo (in-milestone, v2.2.0 Solid Bristle)*
*Completed: 2026-12-08*
*Status: complete — Studio UAT pending (artist-side)*

## Self-Check: PASSED

- SUMMARY file exists at the plan's output path.
- Commit a32ef2074 (RED) and f3271a8c0 (GREEN) are ancestors of HEAD.
- All three modified source/test files exist; tree carries only the untracked SUMMARY (docs commit left to the orchestrator).
- Final hygiene re-run: temp mask absent, brush-tips tree clean, comment-filtered repeatGain count 0.
