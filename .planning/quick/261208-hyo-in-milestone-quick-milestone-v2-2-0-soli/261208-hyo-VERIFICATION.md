---
phase: 261208-hyo
verified: 2026-12-08T12:28:28Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/quick/261208-hyo-in-milestone-quick-milestone-v2-2-0-soli/261208-hyo-PLAN.md
  - .planning/quick/261208-hyo-in-milestone-quick-milestone-v2-2-0-soli/261208-hyo-SUMMARY.md
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
covered_digest: "v4:sha256:681dfe0c063d536ae69a10bc0b93e41c9e486444ae6bdc49036040f029148a5e"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Studio UAT — text tip + Wootha 002, vertical / horizontal / curved strokes at high Sampling"
    expected: "Sampling densifies into continuous paint with NO vertical squash; the tip keeps its visible character at mid values"
    why_human: "The paint LOOK is an artist judgment rendered live in Studio (WebGL2); vitest has no WebGL2 and automated byte checks cannot judge visual quality"
  - test: "Studio UAT — Sampling 0 with the text tip and Wootha"
    expected: "The painted motif is unchanged from the shipped build"
    why_human: "Requires a live side-by-side against the shipped build in the app; the harness pre/post byte identity is strong evidence but the artist's live confirmation is the gate"
  - test: "Studio UAT — Motion blur at several Sampling values"
    expected: "The arc smear is identical at every Sampling value (the physical dose no longer scales with Sampling)"
    why_human: "Real-time visual behavior in the live app; not judgable from source pins"
---

# Quick 261208-hyo: Solid Bristle Sampling — S1 union-7 Verification Report

**Phase Goal:** Replace the Solid Bristle Sampling law: densify the tip along the stroke WITHOUT the vertical squash, using the Motion blur row's along-arc multi-tap mechanism (shifted mask taps, stamp size constant) instead of scaling the texture-Y frequency; Sampling 0 stays byte-identical.
**Verified:** 2026-12-08T12:28:28Z
**Status:** passed — human UAT approved by the artist (2026-12-08)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | The non-study tipMask branch samples every read at the natural chip size and densifies with along-arc shifted MAX taps whose phase dose scales with uTipSample — no texture-Y frequency scaling | ✓ VERIFIED | `packages/efx-watercolor/src/playground/shaders.ts:1329` `float u = (alongPx / hw) * 0.5 + 0.5;`; S1 arm at lines 1353-1360 (`sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002`, six shifted `tipTap(v, fract(u + sDose * k), sj)` taps + base, `t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));`); zero `repeatGain` occurrences (raw and comment-filtered grep both 0; HEAD baseline was 3 code lines); commit `f3271a8c0` diff is confined to this branch plus its comments |
| 2 | Sampling 0 is byte-identical: the new arm is mix-gated by step(1e-4, uTipSample), dU equals the old expression exactly at gain 1, and pre/post harness captures of the artist's text tip at Sampling 0 (straight + --curve 100) hash equal | ✓ VERIFIED | Gate at `shaders.ts:1360`; `float dU = uTipMotionBlur * 0.0025;` at line 1337 (old `... * repeatGain` removed; ×1.0 is IEEE-exact); `/tmp/medium-engine/hyo-pre.sha` vs `hyo-post.sha` diff EMPTY — recomputed `shasum -a 256` over the actual 8 PNGs matches the stored lists; digestPigment pre == task-1 ref == post (`e02c69fe` straight, `605e9286` curved) |
| 3 | The study branch, tipTap (upright mapping, recorded uTipRotation, mip-LOD tip blur) and the three bundled study crops stay byte-identical at Sampling 0 and 5000, straight, before/after the edit | ✓ VERIFIED | Commit diff leaves the study branch (lines 1265-1297) and `tipTap` (1255-1261) untouched; pre/post study renders `hyo-{pre,post}-study{1,2,3}-{0,5000}-pigment.png` byte-identical (6/6 in the recomputed sha diff); study/tipTap pins intact and green (`solidMotif.test.ts:155-169`, `solidMarker.test.ts:933-941, 952-960`) |
| 4 | The Motion blur row keeps its physical dose blur*0.005 half-widths at every Sampling value (dU no longer multiplies any sampling gain) | ✓ VERIFIED | `shaders.ts:1337` `float dU = uTipMotionBlur * 0.0025;`; seven-tap motion chain (lines 1339-1349) unchanged in the diff; motion tokens pinned (`solidMotif.test.ts:210-213`, `solidMarker.test.ts:956-958`); live motion-at-Sampling look is UAT row 3 (human) |
| 5 | The artist judged the rendered contact sheets (shipped reference + S1/S2/S3) at a blocking-human checkpoint BEFORE the live law was written; the picked candidate (S1) is implemented verbatim | ✓ VERIFIED | Contact sheets `/tmp/medium-engine/hyo-{ref,s1,s2,s3}-contact.png` exist (13:17), candidate renders 13:15-13:16 — before RED `a32ef2074` (13:23:42) and GREEN `f3271a8c0` (13:24:12); SUMMARY records the S1 pick; the live arm is textually identical to the PLAN's Candidate S1 block; final-law renders `hyo-final-*` are byte-identical to the S1 candidate renders `hyo-s1-*` (4/4 cmp) |
| 6 | The Studio visual UAT stays PENDING (human_needed) in the SUMMARY — never claimed as passed | ✓ VERIFIED | SUMMARY section "Studio UAT — PENDING (human_needed, artist-side)" lists the three rows; coverage D2 records `human_judgment: true` with empty verification; no "passed" claim anywhere in the SUMMARY for the visual look |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/shaders.ts` | S1 sampling law in the non-study tipMask branch | ✓ VERIFIED | EXISTS + SUBSTANTIVE + WIRED — natural-size u, physical dU, S1 arm live; the surface gather is selected brush-strictly by the surface programs (pinned, green) and consumes the uniforms bound at Engine.ts:4640-4641 |
| `packages/efx-watercolor/src/playground/solidMotif.test.ts` | Non-study Sampling-law pins (formula, dose, arm, negative repeatGain) | ✓ VERIFIED | EXISTS + SUBSTANTIVE + WIRED — pins at lines 189-199; suite runs green (9/9) |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | Surface token-loop pins (same tokens + study/tipTap/motion pins) | ✓ VERIFIED | EXISTS + SUBSTANTIVE + WIRED — tokens at lines 942-949, negative pin line 971; suite runs green (48/48) |

**Artifacts:** 3/3 verified

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `shaders.ts` | `solidMotif.test.ts` | new-law tokens pinned as source strings and green; retired gain token absent from the surface gather | ✓ WIRED | `solidMotif.test.ts:189-199` asserts u, dU, sDose, the shifted tap, the mix gate and `expectNotContains(surface, 'repeatGain')`; 57/57 focused tests pass |
| `shaders.ts` | `solidMarker.test.ts` | the same tokens inside the surface token loop; study-branch and tipTap pins untouched and still green | ✓ WIRED | `solidMarker.test.ts:942-949, 971`; the study block (933-941), tipTap (952-954) and motion taps (956-958) pins are byte-intact and pass |
| `Engine.ts` | `shaders.ts` | bindGather uploads uTipSample / uTipMotionBlur from solidTuning | ✓ WIRED | `Engine.ts:4640-4641` uploads `solidTuning.tipSample` / `tipMotionBlur`; binding path unchanged — Engine.ts untouched by this quick (last modified in `1f86a96cb`) |
| `probe/medium-engine/run.mjs` | `app/src/assets/brush-tips/manifest.json` | TEMPORARY `wc/default-tmp-text-tip` entry resolves the artist's extracted 512² alpha; reverted before any commit | ✓ COMPLETE (temporary by design) | Temp entry and `tmp-text-tip.mask` are ABSENT; `git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts` is empty; the harness renders they produced exist and were re-hashed |

**Wiring:** 4/4 connections verified

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `shaders.ts` surface gather (S1 arm) | `uTipSample`, `uTipMotionBlur` | `Engine.ts` bindGather lines 4640-4641 upload the live `solidTuning` panel values | Yes — unchanged uniform path, user-set values drive `sDose` and `dU` | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Focused Sampling-law pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts` | 2 files, 57/57 tests pass | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 50 files, 1345 passed, 8 skipped (1353) | ✓ PASS |
| Typecheck | `pnpm --dir packages/efx-watercolor run check` | `tsc --noEmit`, exit 0 | ✓ PASS |
| Sampling-0 / study-crop byte identity | recomputed `shasum -a 256 hyo-{pre,post}-*.png` (prefix-normalized) vs the stored `hyo-pre.sha` / `hyo-post.sha`; `diff` | Stored lists match the actual PNGs; pre-vs-post diff EMPTY — 8/8 gates byte-identical | ✓ PASS |
| Candidate Sampling-0 identity (task 1 gate) | `cmp` ref vs s1/s2/s3 at `t0s` and `t0c`; sanity `! cmp` at `t5000s` | 6/6 Sampling-0 renders identical to the shipped reference; s1 t5000s differs as required | ✓ PASS |
| Live law reproduces the picked candidate | `cmp hyo-final-<gate>-pigment.png hyo-s1-<gate>-pigment.png` for t5000s/t5000c/w5000s/w5000c | 4/4 identical | ✓ PASS |
| Retired token absence | `grep -vE '^\s*(//|\*|/\*)' shaders.ts \| grep -c repeatGain`; raw grep | 0 (HEAD baseline 3 code lines); raw 0 | ✓ PASS |
| Build for the Studio UAT | `pnpm --dir packages/efx-watercolor run build` (log `/tmp/medium-engine/hyo-build.log`) | tsup + DTS success, dist rebuilt 13:25; `dist/index.mjs` carries `sDose` (7×) and `repeatGain` (0×); dist is gitignored | ✓ PASS |

### Probe Execution

No conventional `scripts/*/tests/probe-*.sh` probes are declared or applicable for this quick. The real-engine harness (`probe/medium-engine/run.mjs`, headless Chrome — never a CPU re-implementation, never the dev server) acted as the probe, and its on-disk evidence was re-executed where possible:

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| harness identity gates | recomputed sha256 over `/tmp/medium-engine/hyo-{pre,post}-*.png` (8 gates) and `cmp` candidate/final renders | diff empty; 8/8 identity; 4/4 final == picked candidate; 6/6 candidate 0-identity | ✓ PASS |
| harness run records | `hyo-{pre,post,ref,final}-*.json` `digestPigment` + `.log` files | digest pairs match SUMMARY exactly (`e02c69fe`/`605e9286`/`9b37f65b`/`1b56b5d4`/`c797a63b`; ref `0227d079` vs final `ecec9f5d`) | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261208-hyo (law, pins, identity, build) | `261208-hyo-PLAN.md` frontmatter | Replace the frequency-scaling Sampling law with along-arc shifted taps; Sampling 0 byte-identical; study crops untouched; pins rewritten | ✓ SATISFIED | S1 live in the non-study branch; 57/57 pins + 1345/1353 full suite + check + build green; 8/8 identity gates empty diff; temp artifacts reverted |
| 261208-hyo (Studio UAT rows) | `261208-hyo-SUMMARY.md` | Text tip + Wootha, vertical/horizontal/curved: high Sampling densifies with no vertical squash; 0 unchanged; motion parity | ✓ SATISFIED (code + artist UAT 2026-12-08) | Artist-side live Studio UAT approved 2026-12-08 — see Human Verification Required |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `solidMotif.test.ts` | 261208-hyo | 9 | 0 | No | Value (exact source tokens) | PASS |
| `solidMarker.test.ts` | 261208-hyo | 48 | 0 | No | Value (exact source tokens + negative pins) | PASS |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0 — the identity baseline is the pre-edit shipped engine's own renders (the correct oracle for a byte-identity requirement); the expected values were captured before the change, not generated by the new law
**Insufficient assertions:** 0 — the RED evidence (`/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/261208-hyo-01/task3-red-{motif,marker}.json`) proves both target tests failed on the first new-law token against the shipped shader before GREEN

**Decision Coverage:** Not applicable — no CONTEXT.md exists in the quick task directory.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `solidMotif.test.ts` | 175-177 | Background comment still phrases Sampling as "multiplies the chip's along-stroke repetition" (the new-law comment block above the pins, 184-199, states the S1 mechanism correctly) | ℹ️ Info | Documentation nuance only; no code or pin affected |
| `shaders.ts` | 1221 | Pre-existing uniform comment says "the panel's 0..100 slider is exponential" (stale since quick 261208-h8g made the rows linear); predates this quick and the plan's guardrail required the uniform block to stay byte-identical | ℹ️ Info | Out of scope for this quick; no behavioral effect |

**Anti-patterns:** 0 blockers, 0 warnings. No `TBD`/`FIXME`/`XXX` debt markers in any changed file; no TODO/HACK/PLACEHOLDER; no stub or empty-implementation patterns in the changed lines.

## Human Verification Required

**Approved by the artist (Studio UAT): 2026-12-08** — all three checks below passed.

### 1. Studio visual UAT — high Sampling look (text tip + Wootha)

**Test:** In Studio with a fresh app build (the local package dist was rebuilt 2026-12-08 13:25), paint with Solid Bristle using the artist's text tip and Wootha 002: vertical, horizontal and curved strokes at high Sampling (toward 5000), plus mid values.
**Expected:** High Sampling densifies into continuous paint with NO vertical squash — the stamp keeps its natural size and shape; the tip keeps its visible character at mid values.
**Why human:** The paint LOOK is the artist's visual judgment rendered live in Studio (WebGL2); vitest has no WebGL2 and no automated check can judge visual quality. Harness evidence exists as pre-UAT reference: `/tmp/medium-engine/hyo-final-{t5000s,t5000c,w5000s,w5000c}-pigment.png`, byte-identical to the S1 candidate renders the artist picked.

### 2. Studio UAT — Sampling 0 unchanged

**Test:** Compare Sampling 0 strokes (text tip and Wootha) against the shipped build.
**Expected:** The painted motif is unchanged from the shipped build.
**Why human:** Requires a live side-by-side in the app; the harness pre/post byte identity (`e02c69fe` / `605e9286`) is strong evidence, but the artist's live confirmation is the gate.

### 3. Studio UAT — Motion blur parity

**Test:** Paint with Motion blur at several Sampling values (0, mid, high), straight and curved.
**Expected:** The arc smear is identical at every Sampling value — the physical dose no longer scales with Sampling.
**Why human:** Real-time visual behavior in the live app; not judgable from source pins.

## Gaps Summary

**No gaps found.** All automated must-haves are verified: the S1 union-7 law is live verbatim in the non-study branch of the surface tipMask, the frequency gain is fully retired (0 raw occurrences), Sampling 0 and the three study crops are byte-identical pre/post via the real-engine harness, the pins are RED-proven and GREEN, the full package suite/typecheck/build are green, and the temporary harness artifacts were fully reverted. The artist-side Studio visual UAT (3 items above) was approved by the artist on 2026-12-08; status is therefore `passed`, not human_needed.

---

## Verification Metadata

**Verification approach:** Goal-backward (task goal + PLAN frontmatter must_haves)
**Must-haves source:** `261208-hyo-PLAN.md` frontmatter (6 truths, 3 artifacts, 4 key links; no ROADMAP phase entry for quick tasks)
**Automated checks:** 8 passed, 0 failed
**Human checks required:** 3
**Notes:** Two SUMMARY deviations were checked and accepted as process-only: (a) the temp manifest lifecycle was reordered to keep test suites off the temporary entry — hygiene gates confirm the entry and mask are absent and the tree is clean; (b) identity gates use the actual `-pigment.png` exports (the bristle-tip scenario emits no `-transparent.png`) — corroborated independently by the JSON `digestPigment` values. Neither deviation changes any must-have.

---

_Verified: 2026-12-08T12:28:28Z_
_Verifier: Claude (gsd-verifier)_
