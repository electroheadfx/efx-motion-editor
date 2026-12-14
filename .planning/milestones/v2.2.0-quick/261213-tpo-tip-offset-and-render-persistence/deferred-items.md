# Deferred items — quick 261213-tpo

Out-of-scope discoveries logged during execution (scope-boundary rule: not fixed here).

## 1. tipLaw probe identity bars fail against the committed 2026-12-03 baselines (environment drift)

- **Kind:** unrun-verify equivalent — the probe gate runs, but its BAR-IDENTITY legs fail for reasons predating this quick.
- **Evidence (2026-12-13):** `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep 261213-tpo` reports 3 failures:
  - `BAR-IDENTITY tip-law-off-textured` vs `baselines/tip-law-off-textured.json`: all four digests differ (`digestPaper` capture `81f45be0` vs baseline `f69b420b`; `digestPigment` capture `04435d93` vs baseline `de9827d4`).
  - `BAR-IDENTITY tip-law-off-plain` vs its baseline: same class of difference.
  - `BAR-BEAD-GONE s64`: the shipped and anchored arms render byte-identically on this machine (both digest `2145f170`), so the 0.6× share check compares a capture against itself.
- **Pre-existing proof:** the SAME probe was run at the plan base commit `3dd3fb9d6` in a throwaway linked worktree (probe bundles `packages/efx-watercolor/src` directly, so the app/package build state is irrelevant). Every shared cell produced byte-identical digests to HEAD (`off-textured 04435d93`, `off-plain a6d24b64`, ladder cells identical; paper digests identical per cell) and the exact same 3 failures. This quick's code therefore changed no shipped bytes; the divergence is baseline/environment drift since 2026-12-03 (paper rendering differs — `digestPaper` is stroke-independent).
- **Not fixed because:** re-capturing committed baselines is a deliberate, separate act (they are the pre-change reference the bars must compare against) and is outside this quick's scope.
- **Follow-up:** a dedicated quick should re-capture the tipLaw family baselines on the current machine and re-declare (never silently weaken) the s64 BAR-BEAD-GONE waiver if the two law arms legitimately converge in this environment.
- **New offset bars:** BAR-OFFSET-STAMP / BAR-OFFSET-IDENTITY / BAR-OFFSET-PERIOD all pass at HEAD (offset-1 digest equals the freshly rendered shipped digest; stamp mode emits 1 dab with 273.73 px recorded travel; N=2 period 347.16 px within tolerance).
