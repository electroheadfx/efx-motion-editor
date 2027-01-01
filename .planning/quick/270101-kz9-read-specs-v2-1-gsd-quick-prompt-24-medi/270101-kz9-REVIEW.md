---
phase: 270101-kz9 (Medium relief crest light)
reviewed: 2027-01-01T16:06:05Z
depth: quick
files_reviewed: 11
files_reviewed_list:
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/lightResponse.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: issues_found
---

# Quick 270101-kz9: Code Review Report

**Reviewed:** 2027-01-01T16:06:05Z
**Depth:** quick
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Reviewed the Medium relief crest light delta (commits `d5f648faa` → `d4c4b0358`): the `crestLift` law in the `displaySource` surface arm, `RELIEF_CREST_GAIN = 4.0` in `bristles.ts`, the `relief-crest` probe scene in `probe.ts` + `run.mjs`, the committed baseline, the alpha-law clause in `compare.mjs`, the pin updates in `lightResponse.test.ts` / `solidMarker.test.ts` / `harness.test.ts`, and the two skill docs.

The shader law itself is sound: `crestLift` is declared, computed and applied only inside the `surface ? … : ''` arms (neutral display bytes untouched, `crestLift` absent from neutral variants — pinned), the apply sits after the hue tint and crest glint and before the mode 5 / mode 4 arms, it is bounded at paper white, and the mode-4 surface neutral guard was correctly widened with `crestLift == 0.0` (via `neutralGate`) so a crest-only lift never takes the legacy reconstruction branch.

Two defects were found. One is an inconsistency of the same class the mode-4 guard fixes: the paper-path neutral shortcut (`litLinear`, shaders.ts:4404) still compares only `shade == 1.0 && crestGlint == 0.0`, so at an exact `shade == 1.0` texel with `crestLift > 0` it returns `rgb` and drops the crest lift — while both skill docs state "`litLinear` is unchanged — the crest lift always flows through `lit`". The other is a gate gap: `compare.mjs` has no `relief-crest` entry in `SCENARIO_INVARIANTS`, so the six probe rows' `pass` flags and the recalibrated thresholds are never enforced at compare time (only the 12 FIELDS + alpha law are), and the harness pin that is supposed to prove the compare.mjs registration passes only because of the unrelated `alphaLawFailures` bristle clause.

No secrets, dangerous functions, empty catches, debug artifacts or skipped tests were found in the delta.

## Warnings

### WR-01: Paper-path neutral shortcut (`litLinear`) ignores `crestLift` on the surface arm

**File:** `packages/efx-watercolor/src/playground/shaders.ts:4404` (docs: `.claude/skills/efx-paint-emboss-light/SKILL.md:314-315`, `.claude/skills/efx-paint-solid-bristle/references/surface-law.md:123-125`; pin: `packages/efx-watercolor/src/playground/lightResponse.test.ts:146`)

**Issue:** The paper/export branch picks the legacy unshaded transmittance whenever `shade == 1.0 && crestGlint == 0.0`:

```glsl
vec3 litLinear = shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit);
```

This branch never reads `lit`, so it discards the crest lift that was added into `lit` at `shaders.ts:4141` (`if (crestLift > 0.0) lit = min(lit + ...)`). The state `shade == 1.0 && crestLift > 0` is reachable: `shade = neutralShade + solidW * (studyShadeC - neutralShade)` and `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * 4.0`; a fractional marker weight (`solidW` is an RGBA16F lane, e.g. exactly 0.5 at a marker edge) crossing `shade` through 1.0 hits the exact equality, and the `fromSRGB(rgb)` vs `fromSRGB(lit)` difference at such a texel is the full crest lift (up to ~0.3-0.6 linear at gain 4.0) — a single-texel dark/bright speck on the on-paper render and export. The same change already fixed the identical class of gap in the mode-4 arm via `neutralGate` (`shaders.ts:4153`: `' && uPaperFond < 0.5 && crestLift == 0.0'`), and the docs assert "`litLinear` is unchanged — the crest lift always flows through `lit`" — which is not true on this branch. The probe's `flatNeutral` row only exercises the transparent export (mode 2), so it cannot catch this.

**Fix:** Gate the surface arm's `litLinear` on `crestLift == 0.0` the same way `neutralGate` does (neutral arm literal must stay byte-identical):

```ts
// beside neutralGate (shaders.ts:4153)
const litLinearCrestGate = surface ? ' && crestLift == 0.0' : '';
// at shaders.ts:4404
vec3 litLinear = shade == 1.0 && crestGlint == 0.0${litLinearCrestGate} ? rgb : fromSRGB(lit);
```

Then update the surface pin in `lightResponse.test.ts:146` (`... && crestGlint == 0.0 && crestLift == 0.0 ? rgb : fromSRGB(lit);`) — keep the neutral pin at `:138` untouched — and correct the two doc sentences to record the surface `litLinear` gate.

### WR-02: `compare.mjs relief-crest` enforces none of the six probe rows, and the harness pin masking that is justified by an unrelated clause

**File:** `packages/efx-watercolor/probe/medium-engine/compare.mjs:2642-2655` (related: `compare.mjs:301-311`, `harness.test.ts:5348`, `probe.ts:18366-18384`, `.claude/skills/efx-paint-emboss-light/SKILL.md:501-509`)

**Issue:** `SCENARIO_INVARIANTS` has no `'relief-crest'` entry, so `scenarioInvariantFailures(actual, refData)` (compare.mjs:2661-2664, called in baseline mode at 3597) returns `[]`. In baseline mode `compare.mjs relief-crest` compares only the 12 `FIELDS` (digests, dimensions, alpha law fields) and runs `alphaLawFailures`; it never reads `data.pass`, `data.rows` or `data.thresholds`. The six relief-crest outcome rows (`darkCrestContrast` meanPositiveLift >= 0.03 / maxLift >= 0.3, `lightControl` clippedPainted === 0, `flatNeutral` exact bytes, `embossZero` amp 0 + center-band identity, `replayDigest`, `liveVsCommitted`) are computed only in the probe and written to the capture JSON — they are enforced by nothing at compare time. The gate is weaker than documented: SKILL.md:503-509 reads "`compare.mjs relief-crest` PASS — six rows (darkCrestContrast, …)" and surface-law.md:296-300 repeats the pairing of the run + compare with those six rows; if a capture with `pass: false` were re-baselined, `compare.mjs relief-crest` would still print PASS (the harness `RELIEF_CREST.pass === true` baseline test only validates the committed JSON file, not a fresh capture).

The harness pin intended to prove the compare registration is also misleading: `harness.test.ts:5348` asserts `expectContains(COMPARE, "data.scenario === 'relief-crest'")`, which is satisfied solely by the `alphaLawFailures` bristle clause at `compare.mjs:310` — so a test named "registers the relief-crest scene in both closed lists and the usage" passes even though compare has no relief-crest outcome check. (The PLAN deliberately specified no compare.mjs registration and cites `watercolor-gradient` as precedent, so this is a known trade-off rather than an accident — but the documented gate and the test pin overstate what is actually enforced.)

**Fix:** Add a scenario invariant and register it, as the other outcome-gated scenarios do (`bristle-edge`, `bristle-wet`, `bristle-blend`, …):

```js
function reliefCrestFailures(data){
  const failures = []
  if (data.pass !== true) failures.push('relief-crest capture reports pass !== true')
  const t = data.thresholds
  if (!t || t.crestLiftMin !== 0.03 || t.crestMaxLiftMin !== 0.3 || t.nearPaperLumaMin !== 0.7){
    failures.push(`relief-crest thresholds ${JSON.stringify(t)} do not echo the recalibrated bars`)
  }
  const rows = data.rows
  if (!rows || typeof rows !== 'object') return failures.concat('relief-crest capture carries no rows block')
  for (const name of ['darkCrestContrast','lightControl','flatNeutral','embossZero','replayDigest','liveVsCommitted']){
    if (!rows[name] || rows[name].pass !== true) failures.push(`relief-crest row ${name} did not pass`)
  }
  const dark = rows.darkCrestContrast
  if (dark && !(dark.meanPositiveLift >= t.crestLiftMin && dark.maxLift >= t.crestMaxLiftMin)){
    failures.push(`darkCrestContrast lift ${dark.meanPositiveLift}/${dark.maxLift} misses the bars`)
  }
  if (rows.lightControl && rows.lightControl.clippedPainted !== 0){
    failures.push(`lightControl clippedPainted ${rows.lightControl.clippedPainted} is not 0`)
  }
  return failures
}
```

Register `'relief-crest': reliefCrestFailures` in `SCENARIO_INVARIANTS` (compare.mjs:2642-2655), and replace the `harness.test.ts:5348` pin with a pin on the registration (e.g. `expectContains(COMPARE, "'relief-crest': reliefCrestFailures")`). Then the SKILL.md gate wording becomes true.

## Info

### IN-01: `liftReport` bars measure total light response, and the near-paper fringe exclusion is applied only after the lift accumulators

**File:** `packages/efx-watercolor/probe/medium-engine/probe.ts:18161-18221` (notable lines: 18188-18206)

**Issue:** Two measurement-design notes for the `relief-crest` scene. (1) `liftReport` diff the intensity-1 and intensity-0 transparent exports, so the reported `meanPositiveLift` / `maxLift` include the multiplicative study shade and the specular crest glint in addition to the crest lift (the calibration ladder tracked the gain so the numbers are attributable, but the row is labelled "crest contrast" while measuring the whole light response). (2) The near-paper fringe texels are skipped only after `positiveTexels`, `positiveSum` and `maxLiftPx` have already accumulated them (the `continue` is at 18199-18202, after the accumulators at 18190-18195) — so `darkCrestContrast`'s bar metrics include near-paper fringe texels (the dark stroke has `fringeClipped: 4`) that the `lightControl` row treats as non-real paint for the clip count. The effect is small (4 texels out of 6461 positive) but the asymmetry is not documented as intended.

**Fix:** Document that the rows measure the total light response at intensity 1 vs 0, and if the fringe texels are meant to be non-real paint, skip them before accumulating `positiveSum` / `maxLiftPx` (move the `gateLumaPx >= thresholds.nearPaperLumaMin * 255` check above the positive accumulators), or record the fringe contribution explicitly.

---

_Reviewed: 2027-01-01T16:06:05Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
