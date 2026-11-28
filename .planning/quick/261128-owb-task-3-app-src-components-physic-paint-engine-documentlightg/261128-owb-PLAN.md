---
phase: quick/261128-owb
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/engine/documentLightGesture.test.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "The 'is pure: it mints a fresh id per call and never mutates its inputs' test passes: the drag lands on an azimuth derived from DEFAULT_LIGHT that can never equal DEFAULT_LIGHT.azimuth, so the release light cannot canonicalize to the pre-gesture absent light and coalesceLightGesture takes the non-null branch."
    - "Every purity/id assertion is present verbatim and green: one/two non-null, one.operationId !== two.operationId, one.before === before, two.before === before, getDocument(layerId) === release, release.documentRevision === revision, release.light === releaseLight."
    - "The other four tests in the file stay untouched and green: the thirty-write span, the drag-back-to-baseline null, the absent↔explicit DEFAULT_LIGHT null, and the null-input null."
    - "The change is test-only: documentLightGesture.ts, efxPaintStore.ts and physicsPaintStudioSettings.ts are byte-identical, and the diff is confined to documentLightGesture.test.ts."
  artifacts:
    - path: app/src/components/physic-paint/engine/documentLightGesture.test.ts
      provides: "the purity test's drag landing on a DEFAULT_LIGHT-derived azimuth, a fixture-invariant guard assertion, and a release-landing pin — no production code touched"
  key_links:
    - from: app/src/components/physic-paint/engine/documentLightGesture.test.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "DEFAULT_LIGHT (azimuth 130, elevation 38, intensity 1) supplies the azimuth the drag must avoid; (DEFAULT_LIGHT.azimuth + 25) % 360 = 155 never coincides with it"
    - from: app/src/components/physic-paint/engine/documentLightGesture.test.ts
      to: app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts
      via: "lightSignature maps an absent light AND the explicit 130/38/1 triple to 'default'; landing on the default makes coalesceLightGesture return null, landing on 155 yields '155|38|1' and the non-null branch"
    - from: app/src/components/physic-paint/engine/documentLightGesture.test.ts
      to: app/src/stores/efxPaintStore.ts
      via: "setDocumentLight resolves the azimuth patch over document.light ?? DEFAULT_LIGHT and wraps into [0,360), so the derived end azimuth round-trips exactly into release.light.azimuth"
---

<objective>
Fix the one failing test in the 64-18 document-light-gesture suite: the purity test's drag fixture lands on `DEFAULT_LIGHT.azimuth` (130), so the release light canonicalizes to the same signature as the pre-gesture absent light and `coalesceLightGesture` correctly returns null. The fixture is wrong, not the production code; derive the drag's landing azimuth from `DEFAULT_LIGHT` so the gesture is always a real change, and keep every purity/id assertion exactly as written.

Purpose: the app suite currently reports this file as a pre-existing failure (STATE.md, 2026-11-28: app 9904 passed with the `documentLightGesture` failure alongside `brushGroupMedium` and the package's `dryMedia`). The coalescer is correct — a gesture that lands on the canonical default records nothing — so `documentLightGesture.ts` stays untouched and the test stops encoding a coinciding drag in the one case that requires a real change.

Output: one edited fixture in `app/src/components/physic-paint/engine/documentLightGesture.test.ts` (derived landing azimuth + fixture-invariant guard + release-landing pin + a comment), the targeted suite green, and one atomic test-only commit.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@app/src/components/physic-paint/engine/documentLightGesture.test.ts
@app/src/components/physic-paint/engine/documentLightGesture.ts

**Current anchors at HEAD bdbd98444 (re-read every one before editing; line numbers drift)**
- `app/src/components/physic-paint/engine/documentLightGesture.test.ts`:
  - Header law :1-16 ("a drag out and back, or an absent light that comes back as the explicit `DEFAULT_LIGHT`, records NOTHING") — still true, do not edit.
  - `import { DEFAULT_LIGHT } from '@efxlab/efx-watercolor'` at :19 — already present; no import change needed.
  - `dragAzimuth` helper :34-45 — drives the real store `setDocumentLight` and returns the FIRST descriptor of the gesture. Do not change it.
  - Purity test `'is pure: it mints a fresh id per call and never mutates its inputs'` :120-141: the offending drag `dragAzimuth(layerId, [90, 130])` at :124; the failure `expect(one).not.toBeNull()` at :132; the id/purity assertions at :135-140. This is the ONLY test that fails.
- `app/src/components/physic-paint/engine/documentLightGesture.ts` (READ ONLY): `coalesceLightGesture` :22-34; the null branch at :27 compares `lightSignature(first.before.light)` with `lightSignature(after.light)`.
- `packages/efx-watercolor/src/playground/Engine.ts:196-206` (READ ONLY): `interface LightSettings` with numeric `azimuth | elevation | intensity`; `DEFAULT_LIGHT = { azimuth: 130, elevation: 38, intensity: 1 }`.
- `app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts:144-158` (READ ONLY): `lightSignature` returns `'default'` for an absent light and for the explicit 130/38/1 triple, else `'<azimuth>|<elevation>|<intensity>'`.
- `app/src/stores/efxPaintStore.ts:1098-1133` (READ ONLY): `setDocumentLight` resolves the patch over `document.light ?? DEFAULT_LIGHT`, wraps azimuth into [0, 360) with exact integer arithmetic, and returns a null descriptor when the resolved light equals the current one.

**Measured baseline at HEAD bdbd98444**
- `pnpm --dir app exec vitest run src/components/physic-paint/engine/documentLightGesture.test.ts` → Test Files 1 failed (1); Tests 1 failed | 4 passed (5); the failure is `AssertionError: expected null not to be null` at documentLightGesture.test.ts:132. Confirmed RED.
- `pnpm --dir app exec tsc --noEmit` → exit 0.
- `git diff --name-only -- app/src | wc -l` → 0.
- The app suite's other red files at HEAD belong to sibling batch items and MUST NOT be touched here: `src/components/physic-paint/view/brushGroupMedium.test.ts` (261128-owa) and `src/lib/physicPaintBridge.test.ts` (261128-owc). Both were measured red in isolation today.

**Project constraints that bind this plan**
- TEST-ONLY: no production/source file may change. `documentLightGesture.ts` must stay byte-identical.
- Do not weaken or delete assertions; the purity/id assertions stay verbatim.
- pnpm only; `vitest run` only — never watch mode. Never start the dev server (the user runs it). Never push.
- One atomic commit, the test file staged by name; never `git add -A`; never stage `.beads/`; never commit `.planning` artifacts (the orchestrator commits PLAN/SUMMARY/STATE).
- `workflow.use_worktrees` is false for this project: batch items execute sequentially in the primary checkout, so the full app suite may still show sibling-owned reds when this item runs. The batch re-runs the gate after the merge.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Derive the purity drag's landing azimuth from DEFAULT_LIGHT — keep every purity/id assertion</name>
  <files>app/src/components/physic-paint/engine/documentLightGesture.test.ts</files>
  <read_first>app/src/components/physic-paint/engine/documentLightGesture.test.ts lines 1-45 (the header law and the `dragAzimuth` helper) and 111-142 (the null-input test and the purity test being fixed); app/src/components/physic-paint/engine/documentLightGesture.ts (the null branch at :27); packages/efx-watercolor/src/playground/Engine.ts lines 196-206 (LightSettings + DEFAULT_LIGHT); app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts lines 144-158 (lightSignature); app/src/stores/efxPaintStore.ts lines 1098-1133 (setDocumentLight resolution, wrap and no-op law).</read_first>
  <action>
    In `app/src/components/physic-paint/engine/documentLightGesture.test.ts`, inside the `is pure: it mints a fresh id per call and never mutates its inputs` test ONLY (currently :120-141), change the fixture's drag values and add two pins. The file is already RED at HEAD (the purity test fails with `expected null not to be null` at :132) because the drag's landing value 130 equals `DEFAULT_LIGHT.azimuth`; after this change the same test must be GREEN.

    1. Immediately after `const before = getDocument(layerId)!;` and before the drag, declare `const dragEndAzimuth = (DEFAULT_LIGHT.azimuth + 25) % 360;`. Add a short comment stating WHY it is derived: the fresh document has no light, `lightSignature` maps both an absent light and an explicit DEFAULT_LIGHT to the same `'default'` signature, so a drag landing on `DEFAULT_LIGHT.azimuth` is the coinciding-drag null case (covered by the two null tests above) — this purity test needs a REAL change. 25 is a nonzero offset mod 360, so the derived value can never equal `DEFAULT_LIGHT.azimuth`.
    2. Guard the derivation: `expect(dragEndAzimuth).not.toBe(DEFAULT_LIGHT.azimuth);` before the drag. If someone ever changes the offset to 0, the test fails loudly here instead of mysteriously returning null.
    3. Replace the two-element drag `[90, 130]` with `[90, dragEndAzimuth]`. Keep the leading 90: `coalesceLightGesture` compares the RELEASE light against the PRE-GESTURE (absent) light, so only the landing value has to avoid the canonical default.
    4. After `const release = getDocument(layerId)!;` add one pin that the drag really landed on the derived azimuth: `expect(release.light!.azimuth).toBe(dragEndAzimuth);` (the store wraps azimuth into [0,360) with exact integer arithmetic, so the derived value round-trips).

    Do NOT change the helper, the other four tests, or any existing assertion. Keep verbatim: `expect(one).not.toBeNull()`, `expect(two).not.toBeNull()`, the `if (!one || !two) throw` guard, `expect(one.operationId).not.toBe(two.operationId)`, `expect(one.before).toBe(before)`, `expect(two.before).toBe(before)`, `expect(getDocument(layerId)).toBe(release)`, `expect(release.documentRevision).toBe(revision)`, `expect(release.light).toBe(releaseLight)`. Do NOT replace the fixture value with another literal — it must be derived from `DEFAULT_LIGHT`.

    Then run, in order, from the checkout root: the targeted file (must report 5 passed / 0 failed); the app typecheck (must exit 0); the diff-scope gate (exactly this one path under `app/src`); the full app suite.
    The full app suite is the batch-close gate. At this item's position in the sequential batch, a residual failure may still exist ONLY in files outside this plan's `files_modified` — `src/components/physic-paint/view/brushGroupMedium.test.ts` (sibling 261128-owa) and/or `src/lib/physicPaintBridge.test.ts` (sibling 261128-owc). Record those failures verbatim in the SUMMARY and do NOT edit those files. A failure inside `documentLightGesture.test.ts` is this plan's and must be fixed here, in this file only; never weaken an assertion to do it.

    Commit ONE atomic commit with only the test file staged by name (`git add app/src/components/physic-paint/engine/documentLightGesture.test.ts`). Never `git add -A`; never stage `.beads/`; never stage any `.planning` artifact (except a Beads-hook `.planning/**/BEADS-RECALL.md` if one was written, per the standing CLAUDE.md rule — nothing else). Commit message: `test(physic-paint): derive the light-gesture purity drag end from DEFAULT_LIGHT`. Never push.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/engine/documentLightGesture.test.ts</automated>
    <automated>pnpm --dir app exec tsc --noEmit</automated>
    <automated>test "$(git diff --name-only -- app/src)" = "app/src/components/physic-paint/engine/documentLightGesture.test.ts" # [HEAD=absent EXPECT==present @bdbd98444]</automated>
    <automated>pnpm --dir app exec vitest run</automated>
  </verify>
  <done>
    The targeted file reports 5 passed / 0 failed; the purity test drags to `(DEFAULT_LIGHT.azimuth + 25) % 360`, the guard assertion proves that value is not `DEFAULT_LIGHT.azimuth`, and the release-landing pin proves the store accepted it. Every pre-existing purity/id assertion is present verbatim and green, and the other four tests are unchanged. `git diff --name-only -- app/src` lists exactly `app/src/components/physic-paint/engine/documentLightGesture.test.ts`; `documentLightGesture.ts` and every other source file are byte-identical; app tsc exits 0. The full app suite shows zero failures in `documentLightGesture.test.ts` (any residual failures are sibling-owned, recorded verbatim, unedited). One atomic commit exists with only the test file staged.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none new | This is a test-only fixture edit driving the existing in-process store primitives; no network, no file IO, no user input, no new package. |

## STRIDE Threat Register

ASVS level 1 applies; there is no new attack surface. The only asset at risk is test integrity.

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-OWB-01 | Tampering (test integrity) | the purity test's assertions in `documentLightGesture.test.ts` | low | mitigate | The plan forbids deleting or loosening any purity/id assertion and keeps the guard/landing pins; the derived value is asserted non-default before the drag. A weakened assertion would silently mask the coalescer's real-change branch. |
| T-261128-OWB-02 | Repudiation (scope) | production sources | low | mitigate | Scope audit gate: exactly one path under `app/src` changes; `documentLightGesture.ts`, `efxPaintStore.ts` and `physicsPaintStudioSettings.ts` must stay byte-identical. |
| T-261128-OWB-SC | Tampering | package installs | low | accept | No dependency is added, upgraded or installed by this plan; no legitimacy checkpoint is required. |
</threat_model>

<verification>
- Targeted suite (the plan's hard gate): `pnpm --dir app exec vitest run src/components/physic-paint/engine/documentLightGesture.test.ts` — 5 passed / 0 failed (baseline at HEAD bdbd98444 was 1 failed | 4 passed).
- Typecheck: `pnpm --dir app exec tsc --noEmit` — exit 0 (baseline exit 0; the new local is typed and used, so `noUnusedLocals` stays satisfied).
- Diff-scope gate: `test "$(git diff --name-only -- app/src)" = "app/src/components/physic-paint/engine/documentLightGesture.test.ts"` — the one changed path under `app/src` is exactly the test file [HEAD=absent EXPECT==present @bdbd98444]; nothing under `packages/` changes.
- Full app suite: `pnpm --dir app exec vitest run` — zero failures in `documentLightGesture.test.ts`. Any residual failure must be only in sibling-owned files (`src/components/physic-paint/view/brushGroupMedium.test.ts` for 261128-owa and/or `src/lib/physicPaintBridge.test.ts` for 261128-owc), recorded verbatim and not edited; the batch re-runs this gate after the merge.
- Commit audit: one commit, message `test(physic-paint): derive the light-gesture purity drag end from DEFAULT_LIGHT`, only the test file in the commit.
- No live UAT row: this is a test-only fixture correction with no visible surface; the production behavior (a coinciding drag records nothing) is unchanged and already covered by the two null tests.
</verification>

<success_criteria>
- The purity test passes with a drag whose landing azimuth is `(DEFAULT_LIGHT.azimuth + 25) % 360`, guarded as never equal to `DEFAULT_LIGHT.azimuth`, and pinned as the release light's azimuth.
- Every pre-existing purity/id assertion is unchanged and green; the other four tests in the file are untouched and green.
- The diff is confined to `app/src/components/physic-paint/engine/documentLightGesture.test.ts`; `documentLightGesture.ts` and all other source files are byte-identical.
- Targeted suite 5/5, app typecheck clean, full app suite free of failures in this file, one atomic commit.
</success_criteria>

<output>
Create `.planning/quick/261128-owb-task-3-app-src-components-physic-paint-engine-documentlightg/261128-owb-SUMMARY.md` when done (English, per project convention) with `status: complete` in frontmatter: the fixture change, the measured before/after counts, the full-suite residual list (sibling-owned, if any), and the commit id. Do not commit `.planning` artifacts — the orchestrator commits them.
</output>
