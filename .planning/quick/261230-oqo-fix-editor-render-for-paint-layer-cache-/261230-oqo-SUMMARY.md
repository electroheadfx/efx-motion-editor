---
phase: 261230-oqo-fix-editor-render-for-paint-layer-cache-
plan: 01
subsystem: paint-live-parity
tags: [physic-paint, aquarelle, roto-reference-loader, parity, underlay, capture-pin, placeholder-display, key-payload, tdd]

# Dependency graph
requires: []
provides:
  - "shared AQUARELLE_PLACEHOLDER_MAX_BYTES = 256 and resolveAquarelleBaseFrame (usable display > usable key payload > display as-is) in roto/aquarelleFrameBytes.ts"
  - "physicalSourceKeyPayloadFrame + optional getKeyPayloadFrame loader input; ONE baseFrame for paint bytes, content token, setReferenceUrl and setRepaintBaseFrame"
  - "Studio imports the shared threshold (local const deleted); capture pin and aquarelleKeyPayloadRef byte-identical"
  - "efx-paint-parity-cache law 9 (ONE resolved base) + verification-gates bullet"
affects: [roto-reference-loader, studio-capture-pin, efx-paint-parity-cache]

# Actuals (#2632) — same estimateTokens scale (chars/4) as the plan's estimate: Read output (~149k chars) + diff (32,676 chars) + verification output.
actuals:
  tokens: 49000
  basis: touched
  tasks: 2
  commits: 5

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ONE resolved committed base (resolveAquarelleBaseFrame): usable display > usable key payload > display as-is — shared by the live underlay loader and the capture pin"
    - "optional loader input callback (getKeyPayloadFrame) keeps the legacy no-option loader path unchanged"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
    - app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts
    - app/src/components/physic-paint/hooks/useRotoReferenceController.ts
    - app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - .claude/skills/efx-paint-parity-cache/SKILL.md

key-decisions:
  - "Threshold moved to roto/aquarelleFrameBytes.ts (AQUARELLE_PLACEHOLDER_MAX_BYTES = 256) and imported by the Studio; the local L8798 declaration is gone (a local const with the imported name is a tsc duplicate-identifier conflict)"
  - "resolveAquarelleBaseFrame precedence: usable display (> threshold) > usable key payload (> threshold) > display as-is; a reference-only record never throws (hasUsableFrameBytes is the one guard)"
  - "Optional getKeyPayloadFrame loader input; without it the loader behaves exactly as before"
  - "explicitBytes still overrides only the painted bytes; the repaint base is the resolved baseFrame"
  - "Capture pin (L11324-11353) and aquarelleKeyPayloadRef (L8799-8814) stay byte-identical; no persisted state, codec or schema change; no new dependency; packages/efx-watercolor untouched"
  - "Paper suspects ruled out: paperEmboss reaches only the live engine; the paper raster + fond flatten take texture/size/grainScale/seed and both paths use the same paperSeed"

patterns-established:
  - "ONE resolved base: the Studio underlay URL and the capture merge pin resolve the same committed base frame (law 9 of efx-paint-parity-cache)"

requirements-completed: [oqo-01, oqo-02, oqo-03]

# Measured from the plan ledger (.git/gsd-plan-head-before-261230-oqo-01) (#3968).
commits: 5
plan_head_before: e02df4c7e5e558574143f86f22ad37ae4b1f9d79
plan_head_after: 72abe04bd67b5f657cd7b00cbe87eda53e42e4e1

coverage:
  - id: D1
    description: "ONE resolved committed base — shared AQUARELLE_PLACEHOLDER_MAX_BYTES = 256 + resolveAquarelleBaseFrame (usable display > usable key payload > display as-is) in roto/aquarelleFrameBytes.ts, imported by the Studio (local const deleted); capture pin byte-identical"
    requirement: "oqo-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Loader resolves ONE baseFrame — physicalSourceKeyPayloadFrame export, optional getKeyPayloadFrame input, wiring via currentInput.getPhysicalRenderSource; a placeholder/null display + usable key payload paints the payload as the live underlay (dirty restore, explicitBytes override, no-option legacy path)"
    requirement: "oqo-02"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/hooks/rotoCompletionPaintGuard.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Parity-cache skill doc carries law 9 (ONE resolved base) with the new keywords and a verification-gates bullet; full gates green (tsc clean, full app vitest green except tolerated pre-existing failures, packages/efx-watercolor untouched); SUMMARY with oqo-01..oqo-03 evidence and acceptance rows PENDING"
    requirement: "oqo-03"
    verification:
      - kind: other
        ref: "pnpm --dir app exec tsc --noEmit"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec vitest run (3 tolerated pre-existing failed files: PhysicsPaintReferenceGhost x8, projectIoFailureDialog x1, PhysicsPaintLoopClipRail x1)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Artist live UAT — acceptance rows 1-8 (Studio wash density vs editor cache; KEY = CACHE; second stroke; fresh key; navigate mid-session; photo + Lift/erase; Paper tab / Paper emboss; original repro)"
    requirement: "oqo-02"
    verification: []
    human_judgment: true
    rationale: "Visual wash density and paper-texture judgment on live paint in the Studio and the committed editor cache — the automated tests pin the base resolution, not the artist's perceived density; live UAT is the authority — APPROVED (artist) live UAT 2026-12-30 (8/8 rows)"

# Metrics
duration: 55min
completed: 2026-12-30
status: complete
---

# Quick 261230-oqo: Fix editor render for paint (layer cache) Summary

**The Studio live underlay and the capture pin now resolve ONE committed base (`resolveAquarelleBaseFrame`: usable display > usable key payload > display as-is), so a placeholder display no longer blanks the underlay and the editor cache keeps the Studio wash density**

## Performance

- **Duration:** 55 min
- **Started:** 2026-12-30T16:47:59Z
- **Completed:** 2026-12-30T17:43:27Z
- **Tasks:** 2
- **Files modified:** 6 (5 app source/test + 1 skill doc)

## Root cause

A live/committed parity break in the BASE the Studio live underlay is bound to. The capture pin already resolves the committed base with the placeholder-aware precedence (`PhysicsPaintStudio.tsx` L11324-11353): usable display frame (> `AQUARELLE_PLACEHOLDER_MAX_BYTES` = 256 bytes) → the key's committed payload via `aquarelleKeyPayloadRef` (L8799-8814) → null. The reference loader that drives the live underlay URL did NOT: `const paintBytes = input.explicitBytes ?? cachedFrame?.bytes ?? null;`. When the display lookup returned a ≤256-byte transparent placeholder (a settle-commit placeholder, a stale generated source, or a null lookup) while the key payload held the real paint, the Studio bound that placeholder as the underlay URL — `AquarelleCanvasLayer`'s `syncUnderlay` rejects a non-opaque raster (`isFullyOpaqueRaster`) and calls `engine.setUnderlay(null)` — so the live canvas showed the sheet alone (`fond x t_sheet`, pale watercolour, paper showing through) while the commit merged over the key payload (`t' = t_sheet x t_base^(1 - cover)`, coverage-composite) and the editor rendered `fond x t'` — the same strokes visibly DENSER.

The parity algebra: live WITH underlay is `all = toSRGB(tNew x pow(tBase, vec3(1.0 - cov)))` over the DOM fond (`packages/efx-watercolor/src/playground/shaders.ts` L4320-4390); the committed merge (`physicsPaintRotoAlphaMerge.ts`) is `t' = t_sheet x t_base^(1 - cover)` over the fond (`fond x t'`). Parity requires the same base bytes on both sides.

## Fix law — ONE resolved base

- `roto/aquarelleFrameBytes.ts` exports `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` (the ONE placeholder threshold, moved from `PhysicsPaintStudio.tsx` L8798) and `resolveAquarelleBaseFrame(displayFrame, keyPayloadFrame, placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES)`: usable display (> threshold) → the display frame; else usable key payload (> threshold) → the payload frame; else the display frame as-is. A reference-only record (`bytes` undefined/null) is never usable and never throws — `hasUsableFrameBytes` is the one guard.
- `hooks/useRotoReferenceController.ts` exports `physicalSourceKeyPayloadFrame` (real/generated → `projectPhysicalSource` frame — real keeps `keyId`, generated has no `keyId` key; loop-placeholder → null; unknown kind → exhaustive throw), takes the optional `getKeyPayloadFrame?: (appFrame: number) => Frame | null`, and `load` resolves ONE `baseFrame` used for the paint bytes (`input.explicitBytes ?? baseFrame?.bytes ?? null`), the content token (`baseFrame?.contentRevision`), the live underlay URL (`setReferenceUrl`) and `setRepaintBaseFrame(baseFrame)`. `loadCachedRotoReferenceFrame` wires it from `currentInput.getPhysicalRenderSource(frame)`. Without the option the loader behaves as at HEAD.
- `PhysicsPaintStudio.tsx`: two-line change — L414 imports `{ AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes }` from `./roto/aquarelleFrameBytes`; the L8798 local declaration is deleted. The capture pin (L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) stay byte-identical.

## Requirements evidence

- **oqo-01** (shared constant + resolver + Studio import): `aquarelleFrameBytes.ts` exports `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` and `resolveAquarelleBaseFrame`; `aquarelleFrameBytes.test.ts` pins precedence (display identity wins, payload wins over placeholder/null/undefined display, 257/256 boundary, 256 payload not usable, display as-is, reference-only `{}` / `{ bytes: undefined }` / `{ bytes: null }` no-throw, custom threshold 64/300); `PhysicsPaintStudio.tsx` L414 import present, local const gone; Studio contract pins (`PhysicsPaintStudio.test.ts`, `aquarelleLiftEraseContract.test.ts`, `aquarelleCoverSeamContract.test.ts`) green.
- **oqo-02** (loader key-payload fallback + helper + wiring): `useRotoReferenceController.ts` exports `physicalSourceKeyPayloadFrame`, adds `getKeyPayloadFrame`, resolves ONE `baseFrame`; `useRotoReferenceController.test.ts` pins placeholder display (128 B) + usable key payload (512 B) painting the payload URL as the live underlay (repaint base + content token `'rev-9'` from the payload), display-wins, no-option legacy path, null display + payload, dirty restore (`Cache restored at frame 4.`), `explicitBytes` override (painted bytes explicit, repaint base payload), `physicalSourceKeyPayloadFrame` (real/generated/loop-placeholder/null/unknown-kind throw); `rotoCompletionPaintGuard.test.ts` green.
- **oqo-03** (doc + gates + SUMMARY): `efx-paint-parity-cache/SKILL.md` description keywords + law 9 + verification-gates bullet; full gates (below); this SUMMARY with acceptance rows 1-8 PENDING.

## Files Created/Modified

- `app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` - `AQUARELLE_PLACEHOLDER_MAX_BYTES` (256) + `resolveAquarelleBaseFrame` (ONE resolved base)
- `app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts` - resolver + constant tests
- `app/src/components/physic-paint/hooks/useRotoReferenceController.ts` - `physicalSourceKeyPayloadFrame`, optional `getKeyPayloadFrame`, ONE `baseFrame` in `load`, wiring in `loadCachedRotoReferenceFrame`
- `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts` - loader fallback + helper tests (with a `lastCall` helper for the pre-ES2022 TS lib target)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - L414 import of the shared threshold; L8798 local const deleted (capture pin unchanged)
- `.claude/skills/efx-paint-parity-cache/SKILL.md` - keywords, law 9, verification-gates bullet

## Task Commits

1. **Task 1 RED: failing tests for the ONE resolved committed base** - `5b5455bc8` (test)
2. **Task 1 test repair: `.at(-1)` → `lastCall` helper (pre-ES2022 lib target)** - `3835e5d56` (test)
3. **Task 1 GREEN: ONE resolved committed base — shared constant + resolver, loader key-payload fallback, Studio import** - `4fcc3b870` (fix)
4. **Task 2: parity-cache skill law 9 + keywords + verification-gates bullet** - `7e6822938` (docs)
5. **Beads artifact refresh (CLAUDE.md standing rule, not a task file)** - `72abe04bd` (chore)

**Plan metadata:** committed by the orchestrator (SUMMARY/STATE/PLAN left uncommitted by the executor).

## TDD Gate Compliance

- **RED:** `5b5455bc8` `test(261230-oqo): add failing tests for the ONE resolved committed base (resolver + loader key-payload fallback)`. Evidence record `.gsd/tdd-evidence/quick-261230-oqo/task1-red.json` (raw TAP `.gsd/tdd-evidence/quick-261230-oqo/task1-red-tap.txt`): command `pnpm --silent --dir app exec vitest run src/components/physic-paint/roto/aquarelleFrameBytes.test.ts src/components/physic-paint/hooks/useRotoReferenceController.test.ts --reporter=tap-flat`, exitCode 1, reportFormat `tap-flat`, 39 tests (23 pass / 16 fail), classifier `RED_EVIDENCE_OK`. Target test `src/components/physic-paint/hooks/useRotoReferenceController.test.ts > Roto reference controller > resolves ONE committed base: a placeholder display falls through to the usable key payload (quick 261230-oqo)` failed on its planned assertion. Semantic assessment: vitest collected and executed all 39 rows with no import, syntax or fixture fault; all 16 failures are the new quick 261230-oqo rows failing on their planned assertions (the missing constant/resolver/export report as AssertionError undefined / not a function; the loader rows fail because the loader still paints the placeholder display bytes instead of the key payload).
- **GREEN:** `4fcc3b870` `fix(261230-oqo): resolve ONE committed base frame for the live underlay and capture pin` (descends from the RED commit through the test-repair commit `3835e5d56`).
- **REFACTOR:** none (not required).

## Gate results (verbatim)

Task 1 `<verify>` (`pnpm --dir app exec vitest run <6 files> && pnpm --dir app exec tsc --noEmit`), re-run post-commit for the tracer feedback gate:

```
 Test Files  6 passed (6)
      Tests  644 passed (644)
   Start at  18:41:34
   Duration  1.60s
TSC_EXIT=0
```

Files: `aquarelleFrameBytes.test.ts`, `useRotoReferenceController.test.ts`, `rotoCompletionPaintGuard.test.ts`, `aquarelleLiftEraseContract.test.ts`, `aquarelleCoverSeamContract.test.ts`, `PhysicsPaintStudio.test.ts`.

Task 2 full gates:

- `pnpm --dir app exec tsc --noEmit` → exit 0.
- `pnpm --dir app exec vitest run` → exit 1 with exactly the tolerated pre-existing failures:
  `Test Files  3 failed | 533 passed | 2 skipped (538)`, `Tests  10 failed | 11661 passed | 1 skipped | 96 todo (11768)`, `Duration  28.80s`;
  failed files: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8), `src/lib/projectIoFailureDialog.test.ts` (1), `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` (1). No new failure in any file this plan touched.
- `git status --porcelain packages/efx-watercolor` → empty (ZERO package changes).

Plan `<verification>` greps:

- `export function resolveAquarelleBaseFrame` in `aquarelleFrameBytes.ts` → 1
- `export const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` in `aquarelleFrameBytes.ts` → 1
- Studio import line → 1; Studio local `const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` → 0
- `export function physicalSourceKeyPayloadFrame` in `useRotoReferenceController.ts` → 1
- `getKeyPayloadFrame` in `useRotoReferenceController.ts` → 3 (interface member + `load` call + `loadCachedRotoReferenceFrame` wiring)
- `resolveAquarelleBaseFrame` in `useRotoReferenceController.ts` → 2 (import + `load` call)
- `ONE resolved base` in `.claude/skills/efx-paint-parity-cache/SKILL.md` → 1

## Decisions Made

- Threshold moved to `roto/aquarelleFrameBytes.ts` (`AQUARELLE_PLACEHOLDER_MAX_BYTES = 256`) and imported by the Studio; the local L8798 declaration is deleted (a local const with the imported name is a tsc duplicate-identifier conflict).
- Resolver precedence matches the capture pin: usable display (> threshold) → usable key payload (> threshold) → display as-is; reference-only records never throw (`hasUsableFrameBytes` is the one guard).
- Optional loader input (`getKeyPayloadFrame`); without it the loader behaves exactly as at HEAD (determinism tests unchanged).
- `explicitBytes` overrides only the painted bytes; the repaint base is the resolved `baseFrame`.
- Capture pin (L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) stay byte-identical; no persisted state, codec or schema change; no new dependency; `packages/efx-watercolor` untouched.
- Paper suspects from the original report ruled out: `paperEmboss` reaches only the live engine; the paper raster + fond flatten take texture/size/grainScale/seed and both paths use the same `paperSeed`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TAP report rejection of multi-line Vitest diagnostics (RED evidence)**
- **Found during:** Task 1 (RED evidence capture)
- **Issue:** the first RED evidence record was classified `INVALID_RED` (`invalid_record`, report_errors `Non-TAP data in report`, `Malformed TAP`): vitest's TAP reporter `yamlString(str)` does not escape newlines, so multi-line pretty-printed `actual`/`expected` from `toHaveBeenLastCalledWith` / `toMatchObject` produced unindented `]"` lines.
- **Fix:** rewrote all new loader assertions in scalar/boolean form (`lastCall(spy.mock.calls)?.[0]` + `toBe`, `===` identity booleans, `.some(...)` + `toBe(true)`); re-ran RED → no bad lines → classifier `RED_EVIDENCE_OK`.
- **Files modified:** `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts`
- **Verification:** `gsd_run check tdd-red-evidence .gsd/tdd-evidence/quick-261230-oqo/task1-red.json --raw` → verdict `RED_EVIDENCE_OK` (39 tests, 23 pass / 16 fail, target test matched).
- **Committed in:** `5b5455bc8` (RED commit)

**2. [Rule 3 - Blocking] `Array.prototype.at` is outside the TS lib target (TS2550)**
- **Found during:** Task 1 (post-GREEN `tsc --noEmit`: `error TS2550: Property 'at' does not exist on type 'any[][]'`)
- **Issue:** the new loader assertions used `.at(-1)`; the app TS lib target is pre-ES2022.
- **Fix:** added a `lastCall(calls)` helper (`calls[calls.length - 1]`) and replaced every `.at(-1)` in the new assertions.
- **Files modified:** `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts`
- **Verification:** `tsc --noEmit` exit 0; the 6-file selection `644 passed (644)`.
- **Committed in:** `3835e5d56` (`test(261230-oqo)` — a test-only repair uses `test(...)`, per the TDD gate rule that a `fix(...)` commit counts as GREEN)

### Test-detail clarification (behaviour unchanged)

- The plan's null-display + usable-payload behaviour bullet said "`engine.clear` not called"; the loader's paint branch does call `engine.clear(false)` — only the CLEAR branch calls `engine.clear()` (no args). The test asserts `engine.clear` called with `false`, and `clearPreviewBaseImage` / `resetBackground` not called.

**Total deviations:** 2 auto-fixed (2 blocking) + 1 test-detail clarification. No architectural change; no scope creep.

## Issues Encountered

- RED evidence first rejected by the TAP parser (fixed, see deviation 1); `tsc` TS2550 on `.at(-1)` (fixed, see deviation 2).
- The Beads hook artifact `.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md` was modified at session start; committed as `72abe04bd` (`chore(beads): refresh 67 BEADS-RECALL timestamp`) per the CLAUDE.md standing rule — not a task file, not in `files_modified`.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist: "georgous! approbated UAT").

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Paint a pale wash (watercolour red + yellow) in the Studio on a fresh key, note the density, close back to the editor | the editor paint layer matches the Studio density; the paper texture still shows through (NOT denser; the original repro: studio Image #1 vs editor Image #2) | APPROVED |
| 2 | Re-open the key in the Studio (KEY = CACHE) | same density as the editor, no darkening | APPROVED |
| 3 | Second stroke over the committed wash, settle | live = committed, no density jump on commit | APPROVED |
| 4 | Fresh key, first stroke, settle | live = committed | APPROVED |
| 5 | Navigate away / back mid-session (dirty frame settles) | no placeholder-blank flash, no density jump; the underlay stays the committed base | APPROVED |
| 6 | Photo-placement frame + Lift / erase | unchanged | APPROVED |
| 7 | Paper tab / Paper emboss change | the live paper and the cached paper stay equal | APPROVED |
| 8 | Re-run the original repro (Studio #1 vs editor #2) | same density, paper texture visible in the editor | APPROVED |

## Next Phase Readiness

- The ONE-resolved-base law is in code (resolver + loader + Studio import) and documented as law 9 of `efx-paint-parity-cache`; artist live UAT APPROVED 2026-12-30 (8/8 rows, 2026-12-30).
- No new dependency; `packages/efx-watercolor` untouched; no persisted state / codec / schema change.

## Self-Check: PASSED

- SUMMARY.md exists: FOUND `.planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md`
- Commits are ancestors of HEAD: FOUND `5b5455bc8`, `3835e5d56`, `4fcc3b870`, `7e6822938`, `72abe04bd`
- Coverage block: `gsd_run query uat.classify-coverage` exit 0, `errors: []`, `missing_block: false` (D1-D3 auto-covered, D4 artist live UAT pending)

