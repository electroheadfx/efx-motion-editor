---
phase: 261209-fze
verified: 2026-12-09T11:12:09Z
status: passed
score: 7/7 must-haves verified
covered_files: [".planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-PLAN.md", ".planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts", "packages/efx-watercolor/src/playground/motionLayer.test.ts", "packages/efx-watercolor/src/playground/solidMarker.test.ts"]
covered_digest: "v4:sha256:27e96e581eb2b502e1cf0327e9e500db335aa306301bffad049258e491efe8b2"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Studio: one stroke with EACH of the eight Medium bristle responses — Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B"
    expected: "Each brush paints; each carries its own character (chalk stays chalk, impasto stays impasto, fibers stay streaked, pen fine, round springy, acrylic even)"
    why_human: "Live Studio rendering with each preset's own landing bag (Engine.ts never reads preset .defaults) and visual character judgment are the artist's; the harness captures prove routing liveness, not live per-preset look"
    result: "APPROVED by the artist in Studio on 2026-12-09 (combined fze+hck final state; the Pen 1B leg was superseded by quick 261209-hck — pen keeps its own fast path by artist decision and painted identical to its shipped look)"
  - test: "Studio: raise Tip blur and Sampling on each preset that binds a tip mask (Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle); observe the textured tip"
    expected: "Tip blur / Sampling visibly change the textured tip on every masked preset; inert by identity on the untextured presets (Gouache Round, Acrylic brush, Pen 1B — no mask bound)"
    why_human: "The live per-row response in the Studio is a visual behavior; the plan explicitly defers the live tip rows to UAT (the contact-sheet bag runs fixed rows)"
    result: "APPROVED by the artist in Studio on 2026-12-09 — the rows respond on every surface response through the shared sampler; Pen 1B rows inert by its exclusion (261209-hck)"
  - test: "Studio: raise Motion blur above 0 on each of the eight responses"
    expected: "The directional motion layer engages and blurs the live stroke for every bristle response; 0 keeps the shipped bytes"
    why_human: "Live directional-layer behavior at stroke time is visual; code wiring is pinned but the visible response needs the artist"
    result: "APPROVED by the artist in Studio on 2026-12-09 — the directional layer engages on the seven surface responses; Pen 1B keeps its pre-share path (261209-hck)"
  - test: "Studio: raise the Emboss row on presets that sit at 0 (Fiber soft, Pen 1B) and compare relief against Solid Bristle at its fixed reference"
    expected: "Surface relief responds per preset on its own Emboss amplitude (each preset's Emboss row is its own surface amplitude); Fiber soft / Pen relief light stays off at 0 until raised"
    why_human: "Relief lighting is a visual judgment under the artist's paint-light defaults"
    result: "APPROVED by the artist in Studio on 2026-12-09 — relief follows each surface response's own Emboss amplitude; Fiber soft sits at 0 until raised"
  - test: "Studio: paint Solid Bristle and the three study crops and compare with the approved look"
    expected: "Solid Bristle and its three study crops paint exactly as approved (byte-identity was proven pre/post at the engine level)"
    why_human: "Visual approval of the shipped Solid Bristle look is the artist's; the engine-level sha-match already proves the crops' law is untouched"
    result: "APPROVED by the artist in Studio on 2026-12-09 — Solid Bristle and the three study crops paint exactly as approved"
---

# Quick 261209-fze: Every Medium Bristle Response Through the Shared Engine — Verification Report

**Phase Goal:** Route every bristle-brush response of the Medium tool (BRISTLE_RESPONSE_IDS: bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, pen) through the ONE Solid Bristle engine — the surface gather, the three live tip rows (Tip blur / Sampling / Motion blur) and the study crops — while each brush keeps its OWN laws/params from its preset, Bristle Solid stays byte-identical, the gather law is never forked, and the artist's live Studio UAT remains PENDING.
**Verified:** 2026-12-09T11:12:09Z
**Status:** passed — Studio UAT APPROVED by the artist on 2026-12-09 (combined fze+hck final state)
**Re-verification:** No — initial automated verification. The report body is the fze-state snapshot; the artist-approved follow-up quick 261209-hck then took Pen 1B back out of the surface routing (six predicates switched to the derived `isSurfaceBristleResponse`; pen byte-identical to its shipped pre-share look, bake 164 ms). Every truth below still holds for the seven surface responses; read "every bristle response" in the body as "every surface bristle response (BRISTLE_RESPONSE_IDS minus Pen 1B)" per that approved follow-up.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Every Medium bristle response paints through the ONE surface gather: `gatherProgram` selects the surface permutations by `isBristleResponse(this.brush)` | ✓ VERIFIED | `Engine.ts:4691` `if (isBristleResponse(this.brush)) {`; closed set at `brushes.ts:343-352` is exactly the eight ids (spatter absent); pin `solidMarker.test.ts:1059`; focused suite green |
| 2 | Each brush keeps its OWN identity from its preset; `solidFilm` and the fixed SOLID_EMBOSS_REFERENCE relief arm stay bristle-solid-only; no gather law is forked | ✓ VERIFIED | `Engine.ts:3839` `const solidFilm = b.id === 'bristle-solid';` untouched (no diff hunk in that region); `this.brush.id === 'bristle-solid'` count = 0; `b.id === 'bristle-solid'` count = 1; `brushes.ts` byte-identical vs base (presets are the only identity source); `shaders.ts` byte-identical (no fork) |
| 3 | The marker is stamped by every bristle deposit (`bristleInk`), unioned by every bristle layer merge (pass 4); `drawDisplay` picks the surface display per draw by `markerContent` or a live bristle layer and binds `uSolidLive`; `motionLayerActive` opens the motion layer for every bristle response | ✓ VERIFIED | `Engine.ts:5005` (`bristleInk`), `1635` + `1650` + `1655` (`surfaceStroke` at all three uses, pass-4 body unchanged), `5635` (`solidPick`), `5747` (`uSolidLive`), `1236` (`motionLayerActive`); pins `solidMarker.test.ts:760,771,799,825`, `motionLayer.test.ts:220`; focused suite green |
| 4 | The three tip rows reach every bristle response: `uTipStudyRibbon` is keyed by `isStudyTipTexture` alone (0 arm = shared non-study arc sampler), the tip uniforms ride the shared tuning bag on every gather bind, and Motion blur opens the directional layer for every bristle response; Tip blur/Sampling are inert by identity on untextured presets (documented, not a defect) | ✓ VERIFIED | `Engine.ts:4867` `gl.uniform1f(p.u.uTipStudyRibbon!, isStudyTipTexture(this.brush.textureId) ? 1 : 0);`; pin `engineTipIdentity.test.ts:115` (binding count 1); `uTipBlur`/`uTipSample`/`uTipMotionBlur` binds pinned in `solidMarker.test.ts` (~1085-1090); shaders.ts untouched so the shared sampler branches are the shipped ones; live per-preset row response is Studio UAT (item 2) |
| 5 | Bristle Solid is byte-identical: solid + three study crops sha-match pre/post; `shaders.ts` untouched so no shader byte moves | ✓ VERIFIED | Re-ran independently: `cmp` pre/post pigment PNGs identical for solid, study1, study2, study3; `git diff --quiet 4f9373ab8 -- shaders.ts bristles.ts brushes.ts` exit 0; worktree clean on those paths |
| 6 | The seven other presets change BY DESIGN and demonstrably live; no non-bristle brush changes | ✓ VERIFIED | Re-ran independently: 7/7 non-solid pre/post captures `cmp` exit 1 (round/acrylic/pen 10828f86→5f150e06; impasto-soft 3c9475a1→7686883b; impasto-hard/chalk 45294290→53e4dca6; fiber-soft 6b71a242→e6c3a986); neutral Watercolor control four digests equal pre/post/post2 (9252bf2e/12a8fa32/e9958441/a13f697a) |
| 7 | The surface/marker cost is measured and reported; the blocking artist checkpoint reviewed the sheet and cost BEFORE Studio UAT (ACCEPT recorded); Studio UAT stays PENDING (human_needed) with the post-UAT skill-record follow-up | ✓ VERIFIED | `/tmp/medium-engine/fze-cost.txt` 16 rows (8 presets x pre/post) matches the SUMMARY table exactly (+50..+63 ms bake on the seven newly routed, +7 ms on solid); contact sheet exists (2064x8256) and its ImageMagick pixel signature `16162e0358e2121d1422175ccda3f28e55295ce91437edafc814da1d12feed64` matches the SUMMARY; rebuild copy byte-identical; ACCEPT record dated 2026-12-09 in SUMMARY; UAT table marked PENDING; follow-up documented |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/Engine.ts` | Six shared predicates on `isBristleResponse`, solidFilm kept | ✓ VERIFIED | Exists; diff vs base = 75+/64- confined to the six call sites + comment sweep; imported by the full engine; full suite green |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | Rewritten pins + new closed-gate counts | ✓ VERIFIED | Exists (49 tests); reads `Engine.ts` from disk (`readFileSync(resolve(HERE, 'Engine.ts'))`); shared `surfaceStroke` anchor (760), blit pin (771), `solidPick` (799), `uSolidLive` (825), family-strict gather selection with ordering re-pointed at the surviving branch (1059,1070), direct stamp + count pins 0/1 (1113,1119,1120) |
| `packages/efx-watercolor/src/playground/motionLayer.test.ts` | `motionLayerActive` family pin | ✓ VERIFIED | Exists (8 tests); reads Engine.ts; return pin at 220 |
| `packages/efx-watercolor/src/playground/engineTipIdentity.test.ts` | `uTipStudyRibbon` texture-only pin | ✓ VERIFIED | Exists (8 tests); reads Engine.ts; binding count 1 + texture-keyed pin at 115 |
| `.planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md` | Routing map, cost table, gates, ACCEPT record, UAT PENDING, follow-up | ✓ VERIFIED | All sections present; cost table matches `/tmp/medium-engine/fze-cost.txt`; "human_needed" present |

**Artifacts:** 5/5 verified

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `Engine.ts` | `brushes.ts` | `isBristleResponse(this.brush)` at six call sites, closed eight-id set | ✓ WIRED | Import at `Engine.ts:1`; usages at 1236, 1635, 4691, 4867 (texture key), 5005, 5635, 5747; `BRISTLE_RESPONSE_IDS` = the eight ids, `spatter` not in the set |
| `Engine.ts` | `shaders.ts` | `BRISTLE_GATHER_SURFACE` aliases (`S.bristle*SurfaceFS`) selected for every bristle response; display programs shade marker-bearing sheets | ✓ WIRED | `gatherProgram` lazy block (`Engine.ts:4692+`) references the five `S.bristle*SurfaceFS`; shader permutation pins pass; `shaders.ts` byte-identical vs base |
| `Engine.ts` (self) | `Engine.ts` (self) | `bristleInk` stamps the marker and pass 4 unions it; `drawDisplay`'s `solidPick` reads `markerContent`/`layerLive`, so deposit and display agree per texel | ✓ WIRED | `Engine.ts:5005` stamp body (`markerContent = true` inside), 1635-1655 union + copy-back, 5635 pick; marker sheet allocated unconditionally (1130) |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` | `Engine.ts` | The per-preset pre/post bristle-tip captures and bakeMs/renderMs are the acceptance evidence | ✓ WIRED | Harness exists; 16-row cost file produced by it; 11 post + 11 post2 captures on disk; `harness.test.ts` (235 tests) green in the full suite |
| `solidMarker.test.ts` | `Engine.ts` | Red-first pins assert the predicate at gather selection, direct stamp, merge union, display pick, uSolidLive | ✓ WIRED | Tests read the raw Engine source and assert the exact new strings; suite green |

**Wiring:** 5/5 connections verified

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `drawDisplay` surface pick | `solidPick` ← `markerContent` / `layerLive` | Real engine state written by the deposit stamp (`bristleInk`) and merge pass 4; re-derived from uploaded bytes on restore | Yes — driven by actual brush/deposit state, no literals | ✓ FLOWING |
| `drawDisplay` live flag | `uSolidLive` ← `isBristleResponse(this.brush)` | Live brush identity (the stroke's own preset) | Yes | ✓ FLOWING |
| `bindGather` tip rows | `uTipBlur`/`uTipSample`/`uTipMotionBlur` ← `this.solidTuning` | The live tuning bag (the Studio's Medium panel) | Yes | ✓ FLOWING |
| `motionLayerActive` | gate ← `isBristleResponse(this.brush)` && `solidTuning.tipMotionBlur` | Live brush + live tuning row | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Focused pin suites | `pnpm --dir packages/efx-watercolor exec vitest run <7 files>` | 7 files, 164 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 51 files, 1356 passed, 8 skipped | ✓ PASS |
| Type check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) | ✓ PASS |
| Package build (for Studio UAT dist) | `pnpm --dir packages/efx-watercolor run build` | exit 0 (ESM + DTS) | ✓ PASS |
| Identity control | `cmp` pre/post for solid, study1, study2, study3 pigment PNGs | 4/4 identical | ✓ PASS |
| Difference gates | `cmp` pre/post for round, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, pen | 7/7 exit 1 (differ; not read errors) | ✓ PASS |
| Determinism | `cmp` post vs post2 for all 11 pigment captures; wc digests | 11/11 identical; 4/4 digests equal | ✓ PASS |
| Gated literals | grep counts in `Engine.ts` | `this.brush.id === 'bristle-solid'` = 0 [base 7]; `b.id === 'bristle-solid'` = 1 [base 1] | ✓ PASS |
| Untouched law files | `git diff --quiet 4f9373ab8 -- shaders.ts bristles.ts brushes.ts` | exit 0; worktree clean on those paths | ✓ PASS |
| Untouched law tests | `git diff --quiet 4f9373ab8 -- solidMotif/edgeBlur/coverageLifecycle/relief tests` | exit 0 | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| Medium-engine harness (the plan's declared probe) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate fze-<phase>-<preset> --scenario bristle-tip ...` (PRE/POST/POST2 sets) | Captures + JSON on disk under `/tmp/medium-engine/`; gate comparisons re-run by this verifier (identity/difference/determinism all hold); POST2 re-render is itself the determinism proof | ✓ PASS (artifacts + re-checked gates; no `scripts/*/tests/probe-*.sh` exists in this repo) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261209-fze | 261209-fze-PLAN.md | Route every bristle response through the shared Medium engine; solidFilm kept; identity/difference/determinism gates; measured cost; blocking artist ACCEPT before UAT; UAT PENDING | ✓ SATISFIED (automated scope); Studio UAT split to human verification | All seven truths verified; the SUMMARY's D3 row correctly marks the Studio UAT PENDING (human_needed) |

No orphaned requirements (the quick declares its own id; no REQUIREMENTS.md phase mapping applies).

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| solidMarker.test.ts | 261209-fze | 49 | 0 | No (source-pinning of exact routing strings, not value self-generation) | Value (exact strings, counts) | PASS |
| motionLayer.test.ts | 261209-fze | 8 | 0 | No | Value | PASS |
| engineTipIdentity.test.ts | 261209-fze | 8 | 0 | No | Value | PASS |
| probe/medium-engine/harness.test.ts | 261209-fze | 235 | 0 (8 skips are suite-wide, unrelated) | No — real-engine renders, pre/post self-comparison is the correct instrument for "routing is live" | Behavioral | PASS |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0. **Insufficient assertions:** 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None | — | 0 debt markers (TBD/FIXME/XXX), 0 TODO/HACK/PLACEHOLDER, 0 empty implementations introduced; the diff replaces predicates only; no stub values flow to rendering |

**Anti-patterns:** 0 found (0 blockers, 0 warnings)

## Human Verification Required

### 1. One stroke with each of the eight Medium bristle responses

**Test:** In the Studio, paint one stroke with Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle and Pen 1B.
**Expected:** Each brush paints and keeps its own character (chalk stays chalk, impasto stays impasto, fibers stay streaked, pen fine, round springy, acrylic even); Solid Bristle is unchanged.
**Why human:** Live Studio rendering applies each preset's own landing bag (Engine.ts never reads preset `.defaults`); visual character is the artist's judgment.

### 2. Tip blur / Sampling on every masked preset

**Test:** Raise Tip blur and Sampling on Impasto soft, Impasto hard, Chalk, Fiber soft and Solid Bristle; observe the textured tip.
**Expected:** Both rows visibly move the textured tip on every masked preset; inert by identity on the untextured presets (Gouache Round, Acrylic brush, Pen 1B bind no mask).
**Why human:** The plan explicitly defers the live tip rows to Studio UAT; the harness runs fixed rows.

### 3. Motion blur on every response

**Test:** Raise Motion blur above 0 on each of the eight responses.
**Expected:** The directional motion layer engages and blurs the live stroke for every bristle response.
**Why human:** Live directional-layer behavior at stroke time is a visual result.

### 4. Surface relief at each preset's own Emboss amplitude

**Test:** Raise the Emboss row on Fiber soft and Pen 1B (both sit at 0), compare relief against Solid Bristle's fixed reference.
**Expected:** Relief responds per preset on its own Emboss amplitude; Fiber soft / Pen relief light stays off until the row is raised.
**Why human:** Relief lighting is judged visually under the artist's paint-light defaults.

### 5. Solid Bristle and the three study crops paint as approved

**Test:** Paint Solid Bristle and the three study crops; compare against the approved look.
**Expected:** Exactly as approved (engine-level sha-match already proves byte-identity pre/post).
**Why human:** Visual approval of the shipped look is the artist's call.

## Gaps Summary

**No automated gaps found.** All seven must-have truths, all five artifacts and all five key links verify against the actual codebase: the six predicates are keyed on the family predicate exactly as planned at this snapshot, `solidFilm` alone keeps the Solid Bristle identity law (counts 0 and 1 proven against the base commit's 7 and 1), the law files are byte-identical to base `4f9373ab8`, the identity/difference/determinism gates reproduce on the on-disk harness captures, the measured cost table and the artist's ACCEPT record are in the SUMMARY, and no new UI or app file changed. **The Studio UAT was APPROVED by the artist on 2026-12-09** — status is `passed` for the combined fze+hck final state (the Pen 1B leg was superseded by quick 261209-hck, itself byte-identity proven). The post-UAT follow-up (record the shared-engine rule in the `efx-studio-paint` skill) was completed on approval and now lives in the skill WITH the Pen 1B exception.

---

_Verified: 2026-12-09T11:12:09Z_
_Verifier: Claude (gsd-verifier)_
