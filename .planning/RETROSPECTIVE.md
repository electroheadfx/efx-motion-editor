# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v2.2.0 — Brush Tips & Medium Engine (MINOR)

**Shipped:** 2026-12-14
**Phases:** 2 (Phases 63-64) | **Plans:** 48 executed (+7 retired) | **Commits:** 1,342 over 30 days

### What Was Built

- Brush Tip Pipeline (Phase 63): an imported PNG/JPG becomes a 512×512 mask in the machine-level user texture library (`~/.config/efx-motion/brushes/`, content-addressed `<sha256>.webp` + `catalog.json`), scanned at app start; `buildBrushForStroke` is the one live/bake mapping; per-stroke `textureId` + rotation in AQTL v4; the withheld-save latch for refused snapshot restores. Imported-only after quick 261116-inu removed the `.mce` `brushPack` carrier, per-project mask assets and the three built-ins
- Medium Engine (Phase 64): a Viscosity global additive at two engine sites; Medium records over the canonical keys applied in one store write; a document-resolution R16F paint-thickness channel lit as an emboss against a document Light (a render parameter persisted optionally in both languages and in the cache fingerprint); the `Body` order term over the Spike 001 coverage composite; broadband Kubelka-Munk scattering in `inkB.a`/`fixedB.a` (`S = 0` exact legacy branch); medium-grouped brush sections; the Spike 002 per-bristle acrylic deposit (reservoirs, 5-nearest gather, last-touch `R32F` wet gate, `Feather`/`pickup`/`refill`, pinned paper seed)
- 55/55 requirements satisfied (MED-17 partial under the declared 64-07 deferral); audit verdict `tech_debt` with zero blocking gaps; 2/2 phases `passed` (233/233 must-haves); 86 in-milestone quick tasks; release shipped signed/notarized as GitHub Latest (tag `v2.2.0` → `ceed88099`)
- Bit-identity held at every neutral: `S = 0`, `emboss = 0`, `Body = 0`, viscosity default, `Feather = 0`, every non-bristle response — proven with pixel-buffer comparisons

### What Worked

- **Bit-identity as a numeric contract.** Pixel-buffer comparisons at every neutral meant the new terms could not silently shift existing projects — neutrality was proven before any delta was believed.
- **Spike-gated contracts.** Spike 001 (coverage composite) and Spike 002 (acrylic bristle deposit) answered feasibility with numbers before plans committed; 13 contract amendments recorded each UAT-round change with its authority.
- **The probe harness as a first-class acceptance instrument.** Headless-Chrome captures with law blocks and scenario invariants turned the alpha law and parity matrix into executable gates; expected-red committed baselines were declared explicitly (WR-03), never hand-edited.
- **UAT-first quick arc absorbed the artist's tuning.** 86 in-milestone quicks (Solid Bristle / surface responses / brush library / tip clones / tip offset / dependency bumps / README rewrite) landed changes without reopening plan scope; supersessions recorded with dated pivots.
- **Audit-before-publish held for the fourth milestone running** — the milestone audit (tech_debt, zero blockers) came before the release tag/publish.

### What Was Inefficient

- **A large contract-amendment tail.** 13 amendments + four gap-closure rounds (64-13..64-17, 64-18..64-20, 64-25..64-28, 64-29..64-31) + retired waves 3–8 meant a large share of the phase work re-specified or retired earlier plans.
- **Stale verification digests at close.** Post-verification quicks changed covered source after the verifiers ran; both phases projected stale and needed the audit re-verification plus override closeout.
- **Scanner friction again at close.** 17 open artifact items (1 debug session, 12 quick tasks, 4 deferred items) needed acknowledgement; four quick SUMMARY frontmatters were unparseable YAML (unquoted backtick scalars, `: ` in plain scalars) and one more lacked a mapping key — repaired in place before close.
- **Supersession churn in Phase 63.** Quick 261116-inu replaced the `.mce` brush carrier, per-project assets and three built-ins mid-milestone; ROADMAP SC2 and some UAT wording kept superseded prose (recorded as info-level debt).
- **86 quick directories over a 30-day milestone** made the close surface wide (archival + STATE table reset).

### Patterns Established

- Neutral-by-construction render parameters: every new term (viscosity, emboss, `Body`, `S`, `Feather`) has a numeric identity gate; `S = 0` runs the exact legacy exponential (`SCATTER_EPSILON = 1e-3`).
- A document render parameter (Light) is never stored in paint: it joins the canonical revision and cache fingerprint, so a change is a deterministic cache miss.
- One shared perceptual curve (`bodyCurve`, sixth power) drives both the cover pass and scattering — one control moves both order and opacity.
- Coverage lives in a persistent one-channel target pair as a probe-only instrument; the display alpha is the named darkness-only law (`visible alpha = 1 − min(RGB)`).
- Per-bristle carriers + 5-nearest gather + a last-touch `R32F` wet gate: the acrylic deposit's physical model at bounded cost (+~103 ms bake, 0 B frame cache).
- A machine-scoped, content-addressed brush texture library is the source of truth for tips; scripts carry metadata only (texture id + rotation).
- Amendments and supersessions are recorded with the pivot, date and approver — never silently dropped.

### Key Lessons

1. Prove neutrality with pixel-buffer comparisons before believing any delta — `S = 0`, `emboss = 0`, `Body = 0`, viscosity default and `Feather = 0` all had to stay byte-identical.
2. Record contract amendments with their authority and date as they happen — they keep the archived requirements honest when UAT changes the law.
3. Expected-red committed baselines are fine when declared (WR-03) — never hand-edit a baseline or lower a bar to make a gate green.
4. Quick SUMMARY frontmatter must stay YAML-safe (quote backtick-leading scalars and `: ` inside plain scalars) — four files refused the acknowledgement writer at close.
5. A 30-day MINOR with 86 quicks works, but the close surface (archival, acknowledgement, supersession prose) grows with it — budget it.

### Cost Observations

- Model mix: project profile `adaptive`
- Sessions: 30 days (2026-11-14 → 2026-12-14), 1,342 commits for 48 executed plans across 2 phases (+ 86 quick tasks)
- Tests at close: app 492/492 files (10,431 tests) + host 78/78; package and probe suites green; typecheck and cargo green; 233/233 must-haves verified
- Notable: Phase 64 carried 31 executed plans + 7 retired and most of the amendment/gap-closure churn; the quick arc handled the visible tuning

---

## Milestone: v2.1.0 — Rail Motion, Timeline Zoom, Vector Painting & Curve Editing (MINOR)

**Shipped:** 2026-11-14
**Phases:** 4 (Phases 59-62) | **Plans:** 67 | **Commits:** 796 over 9 days

### What Was Built

- Rail Motion: a second, independent key system on any rail (Standard, Motion, Static, Reveal, bare Key Rail) — Position grouped/split, Scale, unbounded Rotation, Opacity — evaluated in rail-local time (Hold, Ease, stateless seeded Wiggle) and applied once at the compositor, with durable derived rail identity reconciled at split/merge/delete/copy/paste/reopen
- The v7 motion-lane interface on the real Studio timeline: one open block at a time, 18px lanes with the header cluster, 16×18 cells, 6×6 keys with the lighter rim, the rounded outline wrapping rail + channels, and a persistent add-channel `+` row
- Timeline zoom 0.25×–4× from one session pitch authority, cursor/playhead anchored, vertical geometry fixed, zoom remembered per paint layer and never persisted
- Vector painting as a second stroke kind on the same engine/codec/compositor: pen-drawn anchors, per-vertex size and sparse per-vertex colour, per-stroke style, spline curve mode, wireframe drag-time mode, AQTL v2 persistence and export parity
- Painted-stroke curve editing: one-way conversion on the first anchor/handle edit, re-bake from the recovered pre-script base (sample count, wet lifetime, pressure profile preserved), source-scoped loop-occurrence invalidation, in-flight bake cancellation on undo
- 38/38 requirements met or accepted; every new `.mce` field declared in both TS and Rust with byte-parity golden fixtures; no new runtime dependencies

### What Worked

- **The compositor boundary held under a new animation system.** Motion contributed exactly one transform at both draw sites and joined the canonical revision without ever entering the raster/cache key — a motion drag stayed cheap, and REL-03 was provable rather than argued.
- **One pitch authority made the zoom conversion finite.** The literal-`18` audit reached zero and a node-environment matrix pinned every promised number at five zoom levels, so a partial conversion could not hide.
- **Spike-gating the vector tool paid.** A committed headless-WebGL2 probe answered feasibility with numbers before the phase committed to a seam strategy.
- **Conversion-not-fit was the right curve model.** Recovering the pre-script base and re-sampling the spine meant undo could restore the original wash with one ledger entry, and loop occurrences needed no materialization.
- **Audit-before-publish held for the third milestone running.** The audit found the one real defect (MOTN-12's undo absence) before any tag or publish.

### What Was Inefficient

- **67 plans across one milestone made the audit surface very wide.** Phase 59 alone carried 25 plans; review closure and gap-closure rounds dominated the back half, and the audit had to re-read every SUMMARY.
- **59-UAT row 11 misobserved a silent no-op.** The undo step was recorded as passed; a live re-test showed Cmd+Z left the Motion in place. The recorded row, not the code, was wrong — and it became the milestone's single deviation.
- **Scanner artifacts cost a close cycle.** Four completed quicks carry no scanner-readable UAT status file, and Phase 61's `61-UAT-QUICKS.md` is an instruction document rather than a UAT — five acknowledgements for work that was already approved.
- **Two quick SUMMARY frontmatters were unparseable YAML** (unquoted backtick scalars), which first refused the acknowledgement writer and needed a repair before the close could proceed.
- **Three lead-measurement disagreements shipped as debt**: 60's 6px gutter origin bias, 59's MUI-02 rim wording lag, and 60's ROADMAP "Fit"/"session-only" wording vs the shipped 100%-reset/per-layer memory.

### Patterns Established

- Motion (or any animation sampling) joins the canonical document revision; sampled values never enter a flattened cache key or raster identity.
- Durable identity for a derived object is minted and reconciled at real edit operations — never inferred from a first child id.
- One coordinate authority per frame→pixel mapping, with an executable audit that fails on a reintroduced literal.
- A second stroke kind reuses the engine, codec and compositor; the media differences live in the payload, not in a new pipeline.
- Conversion is one-way and source-scoped: an edit replaces the hand-recorded representation, and the undo ledger is the recovery path.
- A wireframe/construction mode doubles as the drag-time performance mode and touches neither the cache key nor the persisted bytes.

### Key Lessons

1. Sample animation at the compositor, never in the cache key — the split canonical/raster revision is what keeps drags cheap and save/reopen honest.
2. One authority per coordinate mapping beats parallel conversions; a single surviving literal is a latent gesture/render disagreement.
3. UAT rows can misobserve a no-op. Re-test negative claims live before treating a recorded pass as assurance.
4. Every quick SUMMARY should carry a parseable `status:` frontmatter and YAML-safe scalars — five close items and one repair were pure scanner/parser friction.
5. A 67-plan MINOR milestone is feasible but its review/audit surface grows faster than its feature surface; budget review closure explicitly or cap plans per phase.

### Cost Observations

- Model mix: project profile `adaptive` (opus for plan/audit/release, sonnet for execution waves)
- Sessions: 9 days (2026-11-05 → 2026-11-14), 796 commits for 67 plans across 4 phases
- Tests at close: app 438 files / 9,221 tests + watercolor 15 files / 306; typecheck and cargo green; 109/109 must-haves verified; 51 live UAT rows
- Notable: phases 59 and 61 (25 and 31 plans) carried most of the surface and nearly all of the review churn

---

## Milestone: v2.0.1 — Rail Editing & v7 Timeline Rails (PATCH)

**Shipped:** 2026-11-05
**Phases:** 1 (Phase 58) + 5 in-milestone quicks (l0i, bop, p9i, raf, sk3) | **Plans:** 10 | **Commits:** 248 over 3 days

### What Was Built

- Key Rail → Standard cycle through the existing Edit Rail flow: reduced dialog (Cycle stepper + Infinity only), provenance-free clip, one undo, cancel is a byte-for-byte no-op
- Law A single-key drag on Motion/Static/Reveal rails, with source-order guards on both the resolver and the UI preparation path and the locked D-16 copy on refusal
- Rail extent ownership: a finite lifecycle rail renders, classifies and deletes only inside its surviving source cycle; canonical extent persisted once, orphaned paint sheets pruned
- + Key/paint dissolve after any complete canonical rail — Standard directly, scripted Motion/Static/Reveal behind the one-shot "Edit this rail?" surface (Convert to Standard / New rail)
- v7 rail interface on the real Studio timeline: four rail types, dim/bright palettes, four-state cell matrix, `frames × 18 − 2` geometry, dark surfaces, blue playhead, header accent + inert motion slot
- Signed/notarized 2.0.1 published as GitHub Latest with zero `.mce` schema, document or store change

### What Worked

- **The PATCH scope law was written at milestone definition and held.** "No `.mce`/document/store/schema change, no new module, no unrelated v2.0.0 debt" survived 10 plans and 5 quicks without one exception — the audit confirmed it mechanically.
- **Gap closure as planned phases.** CR-01/CR-02/CR-03/WR-01/WR-02 each got a numbered plan (58-06..58-10) with a pin and an UAT row, instead of an ad-hoc fix commit.
- **Audit-before-publish held.** The 12:00Z audit was superseded by the 20:03Z refresh that folded in nine post-audit fix commits, and publication came after — hard rules 10–11 did their job for the second milestone running.
- **Quicks as the vehicle for live-found UX problems.** The user's feedback during the release window (the rail prompt, the live stepper commit) landed as atomic quicks with their own pins rather than reopening the phase.
- **Judgment split held.** Resolver behaviour and the conversion law were pinned in vitest; rail geometry and the single-undo feel stayed native UAT — neither tried to prove the other's claim.

### What Was Inefficient

- **The phase verifier was stale before the milestone closed.** Phase 58 reported `passed` 57/57 at 12:14Z, then four quicks changed covered source. `covered_files` includes source paths, so any later fix invalidates the digest — the close gate could never pass on its own and the milestone audit had to carry the assurance role.
- **One subsystem's UX round became four separate quicks.** l0i, p9i, raf and sk3 all touch the same rail-dissolve/prompt/stepper surface within three days, which meant four artifact sets and four audit passes.
- **p9i's SUMMARY had no `status:` field**, so the audit reported the quick as `unknown` and the close needed a manual acknowledge. Its live native UAT rows were never formally run before publication.
- **The spec/UAT divergence landed as debt.** VIS-02 specifies 30px rows; the UAT round shipped 31px and the `rowHeight` token still says 30.

### Patterns Established

- Rail dissolve qualification is kind-agnostic at the helper layer; kind-specific edit laws (Standard append, script rebuild) stay in their own paths.
- An edit that discards a script or Reveal effect is gated behind an explicit one-shot user choice — never a silent consequence of adding a key.
- Prefer the existing record shape over a new schema field: the Key Rail conversion reuses the provenance-free Standard clip rather than adding a persisted field.
- "Exactly one referencing loop" is the independent-cycle test for Law A; two or more keep D-11 verbatim.
- Design tokens with no production consumer drift silently — either wire them or treat them as documentation.

### Key Lessons

1. `covered_files` includes source paths: landing quicks after the phase verifier runs guarantees a stale report. Either verify after the last quick, or plan for the milestone audit to be the assurance of record.
2. Quick SUMMARY frontmatter must carry `status:`; its absence degrades the artifact to `unknown` and adds a manual close step.
3. A PATCH scope law written at milestone definition is enforceable; v2.0.1 touched zero schema, document or store surface across 10 plans and 5 quicks.
4. When the UAT-approved render disagrees with the spec token, the render wins — but the token must move in the same change or it becomes recorded debt.
5. Grouping one surface's feedback round into one quick is cheaper than four: each extra quick costs its own plan, summary, pins and audit acknowledgement.

### Cost Observations

- Model mix: project profile `adaptive` (opus for plan/audit/release, sonnet for execution waves)
- Sessions: 3 days (2026-11-03 → 2026-11-05), 248 commits (36 feat) for 10 plans + 5 quicks
- Notable: the single phase carried the milestone; the quicks were roughly half the delivered surface and all of the churn

---

## Milestone: v2.0.0 — Multi-Module Paint Workstation (MAJOR)

**Shipped:** 2026-11-02
**Phases:** 3 (54-56; Phase 57 retired) | **Plans:** 26 | **Commits:** 1,054 over 20 days

### What Was Built

- Preact 11 with `@preact/signals`, proven by a throwaway compatibility probe before any pin moved, exactly one `preact` copy workspace-wide, `paintVersion` bump+subscribe preserved
- `efx-paint-host`: Preact-free engine-agnostic host for animation schedules, traceSeed, script envelope and a 60 Hz integer tick grid, generic over `StudioStroke<P>` / `EngineAdapter<P>`
- Fail-closed script law: opaque per-engine payload, four named visible Apply refusals, standing no-partial-write pin
- `efx-watercolor`: clean-room Float32 fluid sheet, wet-in-wet blooms / wet-on-dry edges / tide lines, four tools, preset brush library, FNV-1a deterministic replay, WebP bake that survives leaving the frame
- 13-paper pack (10 procedural + 3 recovered real scans) baked into the sheet, with document-level display state and an undoable grain pair
- `.mce` dual-language field contract extended to every new field; brush-pack snapshot inline by design
- Signed/notarized 2.0.0 published as GitHub Latest

### What Worked

- **Probe-first runtime bump.** The throwaway `@preact/signals` ↔ Preact 11 probe (RUN-01) turned a milestone-wide risk into a five-plan mechanical migration.
- **A pre-move golden for the host split.** Capturing the engine-1 golden *before* the move meant the parity proof existed when engine-1 was later retired — the evidence outlived the subject.
- **Native UAT for the look, unit tests for determinism.** Visual watercolor judgment stayed with the user; byte-parity and replay determinism stayed in vitest. Neither tried to do the other's job.
- **Supersession accounting in the audit.** Instead of rewriting requirement text to match reality, the audit recorded seven named, user-accepted pivots. The close is honest without being blocked.
- **Quicks for product pivots.** The single-engine pivot (261027-klx) and the pre-publish switcher removal (261102-iv5) landed as quicks inside the milestone, not as inserted phases.

### What Was Inefficient

- **The shipped shape was decided days before publication.** The single-engine pivot (2026-10-27) and the switcher removal (2026-11-02) left ROADMAP, REQUIREMENTS and PROJECT describing a three-module product that no longer existed; the audit had to re-derive what actually shipped.
- **The release version bump invalidated two verifications.** `app/package.json` and the package manifests sit in phases 54/55 `covered_files`, so bumping to 2.0.0 made both reports `stale` at the close gate with zero source drift.
- **Artifact hygiene surfaced only at close.** Five quick SUMMARY frontmatters were invalid YAML (backtick-led bullets, `- quick <id>` without a colon); the scanner reported them "unknown" and the acknowledge writer refused them. Two debug sessions were fixed in code but left `awaiting_human_verify`.
- **The auto-generated MILESTONES entry dumped 25 one-liners**, including retired features. Curating it took judgment the CLI cannot apply.

### Patterns Established

- ONE engine and ONE module is a valid, shippable end state — a "multi-module workstation" can collapse to a single engine without invalidating the MAJOR rationale.
- Paper is baked into the watercolor sheet; a paper change is a cache miss, not a composite pass.
- Display-only settings (paper id) stay out of the undo ledger; only the numeric grain pair is undoable.
- Preset-only brush library: no custom-asset import surface to maintain.
- Close-out accounting: superseded requirements are recorded with the pivot, the date, and the approver.

### Key Lessons

1. Decide the shipped product shape before the release phase, not during it.
2. Version-string churn invalidates covered-file digests — re-run verifiers after the release bump, or keep manifests out of the digest set.
3. Artifact frontmatter is part of the contract: unparseable YAML blocks the close tooling, not just the reader.
4. An audit that records supersessions is more useful than one that forces requirement text to match reality.
5. Delete a retired feature's placeholders and surfaces in the same change that retires it; otherwise the close has to explain ghosts.

### Cost Observations

- Model mix: project profile `adaptive` (opus for plan/audit/release, sonnet for execution waves)
- Sessions: 20 days (2026-10-13 → 2026-11-02), 1,054 commits (236 feat) for 26 plans (~40 commits/plan, inflated by the injected engine-1 packages)
- Notable: the two product pivots removed more code than they added and were the largest scope changes after planning

---

## Milestone: v1.0.0 — EFX Paint Multi-Track Frames and Reveal

**Shipped:** 2026-10-12
**Phases:** 14 (45-53, incl. inserted 52.1-52.5) | **Plans:** 80 | **Quick tasks:** 86 archived into the milestone

### What Was Built

- Versioned v1.0 EFX Paint document + clean cutover (45): deep-frozen factory, fail-closed parsers at every record level, 5-fixture legacy-rejection truth table, hard-deletion of the one-track persistence surface (DOC-04 grep contract)
- Track-local state (46): per-track maps/revisions/leases, acknowledge-and-delete, track-aware clipboard + document-wide track-tagged undo
- Internal multi-track timeline (47): pinned header CRUD, hide/solo/opacity/blend, cross-track drag, pill scrollbar + ensure-active-row-visible
- Deterministic internal compositor (48): one flattened parent raster per frame, `getFlattenedFrame` as the sole preview/export path, pixel acceptance matrix + native parity UAT
- Background track (49) + Photo/Reference track (50) + shared mask compositor with Reveal as 4th rail kind (52)
- Read-only audio preview (51, via quicks) and the document sound track (52.5) — Studio waveform/trim/reposition, main-editor mix, `.mce` reference persistence
- Modern frame runtime (52.1): Rust WebP-lossless codec, bytes/ImageBitmap identity, 512 MB LRU, 1920 cap
- References-only `.mce` package (52.2): manifest + layers/ + frames/, per-file change tokens behind one transaction, formatVersion refusal gate, plus the XState v6 + Effect v4 stroke-finalization pilot
- Paint-content export (52.3): FrameEntry content/paint/gap union, dense enumeration, both orientations
- Real-paint bristle footprint (52.4): salt-and-pepper deposit deleted, Poisson lane geometry, tier-parity capture pins
- Integrated acceptance + release (53): five-surface 1.0.0 bump, 42-row signed-bundle UAT (36 pass / 6 na / 0 fail), signed/notarized publish as GitHub Latest

### What Worked

- **Clean-break discipline (45/52.2):** no migration code anywhere; a pure parse-time refusal gate + fixture truth table replaced an entire compat surface, and every legacy carrier was deleted with a grep contract to keep it dead
- **Keystone-module sequencing (48):** landing the shared pure compositor + `getFlattenedFrame` seam FIRST meant preview, export, and the program monitor all consumed one authority from day one — no parity chase later
- **Inserted phases stayed cheap (52.1-52.5):** five inserts mid-milestone without roadmap confusion — decimal numbering + user-gated inserts (`gsd-phase --insert`) continues to pay off
- **Measured tech adoption (52.2 async pilot):** XState v6/Effect v4 proven on one bounded pilot (stroke finalization + flush) with telemetry (serialize 4.6s → 1.4s, queue p95 104ms) before writing the conventions skill — adoption on evidence, not reputation
- **Release-as-a-phase repeat (53):** the v0.9.0 pattern held — gates/UAT/signed bundle as planned plans ran without improvisation
- **The milestone audit earned its keep:** the 2026-10-12 audit found a real blocker (display setters skipping the layer change-token rotation) with exact file:line evidence before close, converting a silent reopen-revert bug into a recorded Known Gap

### What Was Inefficient

- **Artifact debt for the third milestone running:** 141 open items at close (103 → 161 → 141) — the same lesson v0.7.0/v0.8.0/v0.9.0 recorded, still unaddressed between milestones
- **WINDOWS.md ledger drift froze cross-phase deviation logging for ALL of 52.2** — 16 plans could not append their deviation rows because the frontmatter counts disagreed with entries; every deviation was scattered into SUMMARYs instead of the register
- **Four quick SUMMARY frontmatters were unparseable YAML** (bare `: ` and backtick scalars) — blocked the audit acknowledge writer and required a fix pass at the close gate
- **Legacy `failed_superseded` verification status** outside the accepted enum broke the whole audit scan until normalized — archived artifacts from v0.8.0 still carry pre-contract statuses
- **Stale `init.manager` projection** (52.2-52.5/53 read `stale`/`complete=false` despite passed VERIFICATION.md) — readiness had to be cross-checked against the live phase tree again
- **Two display-save legs slipped through "passed" verification:** PKG-06/BKG-09 were checked off transactionally while the display-class setter leg never rotated the change token — verification scoped to the transaction machinery missed the field-coverage axis

### Patterns Established

- Fail-closed parse at every record level + canonical deterministic encoder as the persistence contract (document, background, photo, sound, package)
- Change-token diffing per package file behind one transaction (add-only today; GC/removal is the known next step)
- One resolution function, two consumers (fond gate/draw parity by construction)
- Source-shape contract tests (comment-stripped grep pins) to keep deleted mechanisms from returning
- Override closeout with per-item CLI acknowledgement as the honest alternative to fake-green closes

### Key Lessons

1. **A save system's verification must cover every mutator class** — transaction-machinery tests passed while five display setters skipped the token rotation; enumerate setter classes, not just the pipeline
2. **Ledger/infra drift blocks process at scale** — one broken counts frontmatter silently degraded 16 plans' deviation tracking; repair such writers immediately when first refused
3. **Frontmatter is load-bearing** — YAML that "looks fine" in a SUMMARY will fail a machine parser at the worst moment; scalars with `: ` or leading backticks must be quoted
4. **Cross-check readiness oracles against the live tree** — init.manager said stale, the phase dirs said passed; the artifact tree is ground truth
5. **Bounded async pilots with telemetry are the way to adopt frameworks** — the XState/Effect pilot's measured wins (and its honestly recorded misses) made the conventions skill trustworthy

### Cost Observations

- Model mix: opus for planning/audit/release, sonnet for execution waves (same profile as v0.9.0)
- Sessions: 49 days (2026-08-23 → 2026-10-11), the longest milestone to date — 1,578 commits (301 feat) for 80 plans (~20 commits/plan)
- Notable: 52.2 (16 plans) was the heaviest phase; five inserted phases (52.1-52.5) added ~25 plans mid-milestone without rework

---

## Milestone: v1.0.1 — Debt Patch Release

**Shipped:** 2026-10-13
**Units:** 8 (7 quicks + phase 53.1) | **Plans:** 6 | **Commits:** 100

### What Was Built
- Display-class save token (SAVE-01..03): display-only edits survive save → close → reopen
- Video disk-reference law (VID-01..03): never-copy import, `video_assets` declared in both languages
- Document-sound decode readiness (SND-01..02): no silent audio drop
- Export video readiness (VID-04): no loading placeholder in exported frames
- Export mux duration law (EXP-01): container streams share the shorter duration
- Frame-model fix (Phase 53.1): physical-frame timing cutover, Law-1..4 / I-1..5
- Field-drop-hole closure (N1-N4) + TS↔Rust field-diff contract test
- Signed/notarized v1.0.1 published as GitHub Latest

### What Worked
- Quicks-first delivery: 6 debt quicks shipped in 3 days with full UAT on each
- Round-trip pin pattern (Rust save→open + TS build→hydrate) made schema fixes deterministic
- The field-diff contract test turned a recurring bug class into a build failure
- Two milestone audits caught real blockers that execution-time verification missed

### What Was Inefficient
- First publish went out before the audit (hard rule 10 violation) — had to be deleted and redone
- Three quick SUMMARY files had unparseable YAML frontmatter (backtick-starting scalars) that blocked the close-out tooling
- The 8-hour stall during milestone summary generation (tooling/lunch break)

### Patterns Established
- Dual-language declaration law: a `.mce` key exists in the TS interface AND the Rust struct
- Round-trip pin pattern for every persistence fix
- Release hard rules 10+11: audit-before-publish; delete-and-rerun a known-broken release
- Schema bugs close on deterministic pins, not live UAT theater

### Key Lessons
- The dual-language class recurred twice (first audit LOOP blocker, second audit N1-N4) before the contract test existed — structural enforcement ends the class
- Publish-before-audit is the most expensive mistake in the release process; rule 10 now makes it a hard gate
- YAML frontmatter in SUMMARY files needs quoting for values starting with backticks or containing `: `

### Cost Observations
- Model mix: opus for audit/summary/close, sonnet for execution
- Sessions: 3 days (2026-10-11 → 2026-10-13) — fastest milestone to date
- Notable: 100 commits for 8 units (~12.5 commits/unit); the contract test is 193 lines that prevent an entire bug class

---

## Milestone: v0.9.0 — PlayScript Workflow, EFX Paint Audio Preview, and macOS Identity

**Shipped:** 2026-08-21
**Phases:** 12 (39-44, incl. inserted 43.1-43.6) | **Plans:** 100 | **Quick tasks:** several (incl. 260804-f2q Phase 39 hydration)

### What Was Built
- Scripts auto-hydration (Phase 39, quick 260804-f2q): saved-project scripts and Save Script appear without manual Refresh
- macOS identity + build hygiene (40): 5 release icons regenerated from the approved artwork; `chunkSizeWarningLimit` 1100 documented and test-pinned
- EFX Paint audio preview + monitoring toggle (41): read-only main-editor audio in the child, frame-synchronized (anchor model, silent scrub, loop-wrap re-seek, 40ms drift corrector), revisioned launch payload + push, doubled-audio guard, D-04 single-token CSP grant
- PlayScript application modes + color override (42): progressive vs static/hold schedule (progressive byte-untouched), application-time color-only override, Hold Loop intent (Repeat/Infinity) surfaced read-only
- Hold Loop Clips + Integrated Loop Rail (43): persistent loop clips on one compact derived interval record (no virtual materialization), linked preview/export parity, unresolved-loop export fail-fast, filmstrip capsule
- Intentional Gap Insert + local interpolation breaks (43.1): stable-key incoming-break ownership, atomic empty-segment insert
- Motion/Static Group stabilization + Action lifecycle (43.2): leased parent-authoritative transactions, durable Rust Action recovery, exact-frame COW
- Group drag (43.3), Derived Key Rails + Scissor (43.4), Timeline Toolbox + directional Push (43.5), session-only multi-rail selection + batch ops (43.6)
- Signed/notarized/stapled release (44): five-surface version single-source (REL-01), 17-step packaged-app UAT (REL-02), downloaded-artifact verification (REL-03) — published as GitHub Latest ahead of the 2026-08-31 target

### What Worked

- **Release as a first-class phase (44):** REL-01/02/03 got their own dedicated phase with explicit gates instead of being improvised at the end — the release ran without improvisation
- **Loop Clip unified architecture (43):** one compact derived interval record + a single typed `real/linked/linked-unresolved/empty` contract let resolution, preview, playback, and export share one authority with compile-time exhaustiveness
- **43.2 recovery discipline:** the largest phase (25 plans) was carried through frozen-session native UAT with the D-30-style bounded recovery track — acceptance stayed the only oracle and every mandatory row carried evidence
- **Stable-key identity generalized (43.1-43.6):** incoming-break ownership, Scissor breaks, Loop Clip ownership all reuse the canonical stable-key/loopId identity — no new authority per feature
- **Five-surface version single-source (REL-01):** one atomic bump across 5 surfaces removed the version-drift failure class
- **Snapshot-deferred items:** the deferred artifacts (161 open) were acknowledged at close via the audit seam, keeping the release unpolluted

### What Was Inefficient

- **Stale artifact accumulation again:** 161 open debug/quick/UAT/verification items at close — mostly legacy carried from v0.8.0 and earlier. Intermediate cleanup between milestones would keep the audit signal clean (same lesson as v0.8.0, unaddressed)
- **Quick-task verification invisible to init.manager:** Phase 39 closed via quick (no phase directory), so the canonical readiness projection read `not started`; the close required an override + audit interpretation
- **Heading-delimited deferred items not CLI-acknowledgeable:** the 36.14/15.2 `deferred-items.md` files use the heading-delimited shape, which the CLI writer refuses; table-form rows are permanently un-suppressible — required direct file edits (and the historical tables had to be converted to status-bearing bullets)
- **A few inserted-phase states needed close-time reconciliation** (requirement caveats, `[SAVE-REOPEN]` staging permission, remaining 43.2 native rows) — earlier frozen-session evidence per phase would have closed them in-phase

### Patterns Established

- Verification-by-quick as a legitimate phase-close path (Phase 39) — needs explicit audit/init-flag reconciliation at close
- Leased, parent-authoritative transactions for durability (Groups, Actions, rail-sets) — child publishes one complete canonical document only after exact correlated acceptance
- One shared pure proposer per operation (group delete, push, rails move) recomputed by BOTH coordinator and parent bridge, then exact-match complete-state — fail-closed on any drift
- Stable-key/loopId identity as the single ownership authority for breaks, gaps, Groups, and loop clips
- Signed release published as an atomic, auditable, one-way act with a 15-item stop-condition checklist

### Key Lessons

1. **Ship the release phase like any other feature phase** — REL gates planned, executed, and verified beat improvisation at the deadline (v0.9.0 published 10 days early)
2. **A derived-interval single contract beats materialization** — Loop Clips became a non-issue across preview/export because the domain model (not the UI) was the authority
3. **Stable-key identity pays forward** — owning breaks, gaps, Groups, and loops by the same stable identity meant each new feature (Scissor, Push, multi-rail) reused existing authority instead of adding a fork
4. **Prevent artifact debt between milestones** — 161 open items at close is the same failure v0.8.0 recorded (103); sweep stale debug sessions/quicks as you go, not at the archive gate
5. **Init canonical projections need quick-verification awareness** — a phase satisfied by quick must be recognized as verified by the readiness oracle, or every close needs an override

### Cost Observations

- Model mix: predominantly opus for planning/cutover/release work, sonnet for execution waves, haiku for extraction/summaries (mirrors v0.8.0)
- Sessions: ~10+ over 17 days (2026-08-04 → 2026-08-21)
- Notable: 962 commits for 100 plans (~10 commits/plan), reflecting the UAT-gated iterate-in-place style; the 43.2 acceptance loop and signed-release verification were the largest single-effort blocks

---

## Milestone: v0.8.0 — Standalone Physics Paint

**Shipped:** 2026-08-01
**Phases:** 21 (34, 35, 36, 36.1–36.15, 37, 38, 38.1) | **Plans:** 170 | **Quick tasks:** 20 completed

### What Was Built
- Standalone `efx-physic-paint` package proven as an interactive physics paint app/window with demo shell, interactive controls, UI rebuild, session persistence, and output proof
- Complete Physics Paint Roto system: durable cache core, cell semantics, explicit close behavior, automatic live pixel caching, cached real-key repaint, and cached playback
- Deterministic physical-frame Roto timeline: canonical stable-keyId/direct-appFrame model, atomic acknowledged transactions (Insert/Delete/Drag/Force Spacing/Undo/Redo), integer-gap interpolation, dynamic spacing
- Final Pencil-spec timeline UI: fixed 155px strip, icon-only guarded action row, styled multiline tooltips with notch, elastic status capsule, real-key diamond markers on the EFX Motion layer
- Roto Script Play fusion with durable script library (JSON presets, WebP thumbnails); separate Play workflow retired
- Multi-select and group operations: group drag, group delete, scoped Force Spacing, group Copy/Paste/Cut through the finalizeProposal single authority
- Studio render-path performance: structural/frame-split signal graph (O(find) navigation writes), canvas-first same-tick paint, rAF-batched UI, playback UI freeze, memoized static chrome
- Tauri-native frame sync (`physic-paint:seek-frame` listen branch, G-01 closure) with regression-locked coverage

### What Worked
- **Standalone window + transport over headless adapter:** The v0.7.0 post-mortem conclusion held — proving the engine standalone first, then wiring a typed transport, avoided the adapter trap entirely
- **MVP/TDD recovery phases after 36.2 failure:** Splitting the failed cache-first mega-phase into small recovery phases (36.3–36.13) rebuilt trust incrementally; each phase had its own native UAT gate
- **D-30 bounded recovery track (bounded-static fixes → read-only review → user-owned native UAT):** Carried the 36.14 cutover through a rejected UAT to green without regressing into test-first churn
- **finalizeProposal single authority:** Phase 37 group operations were admitted through the existing coordinator with zero bridge edits — the 36.14 architecture investment paid off exactly as designed
- **Production → native UAT → post-UAT regression (Phases 37/38):** Approving visible behavior before rewriting tests around it eliminated test-thrash on UI contracts
- **UAT-evidence summarization:** Grouped visual rerender checks plus thresholds were accepted as sufficient evidence — no raw delta JSON needed

### What Was Inefficient
- **Phase 36.2 cache-first mega-phase:** 13 plans attempting cell semantics + navigation + save-on-leave + playback + interpolation + key utilities in one phase failed and was superseded — too much scope, too few UAT gates
- **36.14 rejected UAT cycle:** The physical-frame cutover needed a full D-30 recovery track (Plans 21–30) after the original plan sequence was rejected — earlier native checkpoints per wave would have caught the divergence sooner
- **8 phases without individual VERIFICATION.md:** Coverage accepted via the Phase 36 parent rollup — administratively fine, but the init.manager projection could not prove readiness without audit interpretation
- **Stale quick-task/debug-session accumulation:** 103 open artifacts at close (mostly legacy from phases 24/35/36.x) required an override acknowledgment — intermediate cleanup between milestones would keep the audit signal clean
- **36.6 save-on-leave built then superseded:** Automatic live pixel caching (quick 260714-ail) replaced the lifecycle within weeks — the simpler architecture was discoverable earlier

### Patterns Established
- Canonical physical identity: one stable keyId + one direct appFrame per real key; no source/display dual models, no compatibility aliases
- Atomic acknowledged transactions: optimistic stage → parent publication → exact acknowledgement → fail-closed rollback → one accepted-only history action
- Signals-backed session boundary: compact Roto session/key controllers own coherence; Studio is an adapter (replaced the god-component; planned XState phase removed as obsolete)
- Canvas-first navigation: engine canvas paints in the same synchronous tick as the navigation intent, before any Preact propagation; UI flushes via rAF scheduler
- Structural/frame-split signal graph: navigation frame writes cost O(find) with zero projection rebuilds
- Immutable reusable clipboard: frozen single|group discriminated union; copy once, paste repeatedly

### Key Lessons
1. **Small MVP recovery phases beat mega-phase retries** — after 36.2 failed, eight small phases with individual UAT gates delivered what one 13-plan phase could not
2. **A single mutation authority compounds** — finalizeProposal made multi-select, group drag/delete, and group copy/paste incremental additions instead of new subsystems
3. **Native UAT is the only oracle for interactive behavior** — static checks and unit tests repeatedly missed what one user-owned native run caught (36.14, 38.1 run-1)
4. **Supersede loudly** — 36.6 save-on-leave, 36.2, and historical 36.14 plans are marked FAILED/SUPERSEDED in place; silent abandonment is what made earlier milestones hard to audit
5. **Performance work needs a baseline RED first** — 38.1's profiler instrumentation (bounded counters, actual native deltas) preceded every optimization; unmeasured render fixes would have been guesswork
6. **Transport seams should be typed and contract-only until proven** — the editor integration contract stayed a seam all milestone; G-01 proved the last gap with a two-line Tauri listen branch

### Cost Observations
- Model mix: predominantly opus for planning/cutover work, sonnet for execution waves, haiku for extraction/summaries
- Sessions: ~25+ over 54 days (2026-06-08 → 2026-08-01)
- Notable: 1,347 commits for 170 plans (~8 commits/plan) reflects the UAT-gated iterate-in-place style; the 36.14 recovery track alone accounts for a large share

---

## Milestone: v0.7.0 — Monorepo & Paint Enhancements

**Shipped:** 2026-04-05
**Phases:** 2 completed (26, 33) | **Plans:** 23 | **Tasks:** 40

### What Was Built
- pnpm monorepo: Application/ → app/ with full git history, workspace root lockfile, efx-physic-paint as workspace package
- Paint undo/redo overhaul: _notifyVisualChange + FX cache invalidation fixes all rendering bugs; immediate FX brush drawing
- 3-mode paint system (flat/FX/physical-placeholder) with per-frame mode exclusivity and conversion dialogs
- Inline 4-mode color picker (Box/TSL/RVB/CMYK) with HEX input, recent + favorite swatches, canvas-adjacent 260px panel
- FX stroke wireframe overlay: dashed path + bounding box for selected strokes with bbox-only hit testing
- Stroke draw-reveal animation: speed-based point distribution with inverse distance weighting, single-Cmd+Z undo
- Circle cursor overlay scaling with zoom; brush color/size persisted via LazyStore with session restore

### What Worked
- **Abandoning the adapter approach early:** Phases 27-32 failed but the decision to cut losses and do Phase 33 (enhance current engine) was correct — shipped valuable paint improvements instead of zero
- **Phase 33 with 20 micro-plans:** Very fine granularity worked well for iterative paint fixes — each plan small enough to complete in a single session, failures isolated
- **paintVersion reactivity pattern:** Explicit bump in .then() after FX cache refresh ensured re-render without pointer movement — clean solution, reusable across the codebase
- **LazyStore for preferences:** brush color/size/mode persistence with zero boilerplate — unified approach for all paint state that needs cross-session survival
- **useRef guard for InlineColorPicker:** Simple pattern to prevent infinite re-render loops in signal-driven components; applicable across the codebase

### What Was Inefficient
- **Phases 27-32 failure:** 6 phases planned and attempted but abandoned — the adapter approach was architecturally wrong (batch rendering kills physics quality, O(n²) complexity). Research phase underestimated how incompatible headless rendering is with physics engine requirements
- **REQUIREMENTS.md had 30+ deferred requirements:** Over-scoped milestone requirements that never had a real chance of shipping — future milestones should scope requirements to phases that are actually planned
- **InlineColorPicker position thrash:** Multiple plans dedicated to positioning/layout — should have resolved UI placement in the first plan rather than iterating across 5+ fix commits
- **No Nyquist validation:** Phase 26 and 33 missing VALIDATION.md — continues to be deprioritized despite being flagged each milestone

### Patterns Established
- Micro-plan approach for iterative bug fixing: 20 plans in Phase 33 each < 5 min — effective for UI polish work
- Per-frame bgColor inference: check fxStrokes presence → determine appropriate background → persist in sidecar JSON
- bbox-only hit testing: removed fine proximity check in favor of bounding-box selection — simpler and more predictable
- activePaintMode with persistence: store the active mode in LazyStore, not just in-memory signal

### Key Lessons
1. **Over-ambitious requirements inflate milestones** — 43 requirements for v0.7.0, only 12 shipped. Scope requirements to phases actually planned, not theoretical future phases
2. **Adapter approach for physics engines is architecturally wrong** — batch rendering destroys quality; the right approach (v0.8.0) is standalone window + transport protocol, not a headless adapter
3. **When architecture fails, cut losses fast** — 6 phases abandoned was costly but right. Early signals (Phase 27 hitting fundamental API incompatibilities) should have triggered earlier pivot
4. **Fine-grained plans enable parallel execution** — Phase 33's 20 micro-plans allowed rapid iteration and isolation of failures; much better than monolithic plans
5. **Position complex UI components early** — InlineColorPicker required 10+ fix commits for layout/positioning; a single dedicated layout plan upfront would have been faster

### Cost Observations
- Model mix: ~80% sonnet, ~20% opus (Phase 33 micro-plans ran mostly on sonnet)
- Sessions: ~4 sessions over 3 active days (discounting Phase 27-32 failure period)
- Notable: Phase 33's 20 plans completed in 2 days — micro-plan approach highly efficient for iterative work

---

## Milestone: v0.6.0 — Various Enhancements

**Shipped:** 2026-04-03
**Phases:** 4 | **Plans:** 14 | **Tasks:** 28

### What Was Built
- Paint store stabilization: fixed moveElements* bugs, added _notifyVisualChange helper, snapshot-based undo/redo for all transform gestures
- Alt+drag duplicate for all paint element types and non-uniform edge-handle scale with 4 circular midpoint handles
- StrokeList panel with SortableJS drag reorder, visibility toggles, delete, multi-select (Cmd+click/Shift+click), bidirectional canvas-list sync
- Bezier path editing: fit-curve freehand-to-bezier conversion, bezierPath.ts math module (10 pure functions), interactive pen tool overlay
- Anchor/handle dragging, add/delete control points, segment click-to-add, progressive simplify button
- Paint properties panel reorganized with 2-col grids, auto-flatten on exit, isolation-scoped layer creation
- Motion path sub-frame dot density fix (4x denser dots for short sequences)

### What Worked
- **Snapshot-before/commit-on-release undo pattern:** Single pushAction on pointerup for move/rotate/scale/duplicate — clean, reusable across all transform gestures
- **_notifyVisualChange helper:** DRY pattern for dirty+paintVersion+markProjectDirty triple used across all phases — prevented the bug class that plagued pre-v0.6.0 paint operations
- **fit-curve + bezier-js libraries:** Mature math libraries eliminated need for custom curve fitting — freehand-to-bezier conversion worked well
- **Gap closure plans working as designed:** 3 gap closure plans (22-04, 22-05, 23-03, 24-03) caught and fixed issues that UAT verification surfaced — total of ~10 bug fixes
- **Milestone audit run before completion:** First time running audit proactively — caught 2 documentation issues and confirmed 12/12 requirements satisfied
- **Progressive simplify over auto-simplify:** User feedback led to reverting automatic simplification in favor of explicit button — validated through real usage

### What Was Inefficient
- **Phase 25 had a long gap (2025-03-27 → 2026-04-03):** Context window reset required full re-research; the 25-CONTEXT.md helped but still cost time re-building mental model
- **ROADMAP documentation inconsistencies:** 25-03-PLAN checkbox left unchecked despite completion; traceability table mapped PINT-03/04 to "Phase 26" instead of 25 — caught by audit
- **Nyquist validation not run for any phase:** 4/4 phases missing VALIDATION.md — Nyquist compliance continues to be deprioritized
- **Scope reduction from original v0.6.0 plan:** COMP-01-05 (luma matte, paper textures) canceled — original 6-phase milestone became 4 phases

### Patterns Established
- Snapshot-before/commit-on-release: deep clone on pointerdown, single pushAction on pointerup — universal transform undo pattern
- Edge anchor captured once on pointerdown: prevents floating-point drift from per-frame recomputation during non-uniform scale
- Visibility as optional boolean: undefined = visible, false = hidden — backward compatible without migration
- BezierAnchor type model: in/out handles + smooth flag matching industry standard (Illustrator/Figma anchor model)
- Progressive simplify: user-controlled detail reduction via repeated clicks rather than automatic threshold

### Key Lessons
1. **Run milestone audit before completion** — first proactive audit caught documentation issues and confirmed full coverage; establishes this as standard practice
2. **Long gaps between phases require context restoration** — 25-CONTEXT.md was valuable but context windows should include session continuity data
3. **Scope reduction is healthy** — canceling COMP-01-05 kept the milestone focused on what was achievable and valuable
4. **S key shortcut conflict is a recurring pattern** — global shortcuts need isPaintEditMode() guards; this has been flagged multiple times as tech debt
5. **fit-curve/bezier-js adoption validates "use libraries" lesson** — third consecutive library adoption success (SortableJS, p5.brush, fit-curve)

### Cost Observations
- Model mix: ~75% opus, ~20% sonnet, ~5% haiku
- Sessions: ~8 sessions over 8 days (including long gap for Phase 25)
- Notable: Gap closure plans continue to average <5 min each; Phase 22 had 2 gap plans, Phase 23 had 1, Phase 24 had 1

---

## Milestone: v0.5.0 — Motion Blur & Paint Styles

**Shipped:** 2026-03-26
**Phases:** 2 | **Plans:** 8 | **Tasks:** 15

### What Was Built
- Expressive brush FX rendering via p5.brush with 5 styles (watercolor, ink, charcoal, pencil, marker) and Kubelka-Munk spectral pigment mixing
- Non-destructive paint FX workflow: draw flat strokes, select, apply style, flatten for performance
- Per-frame FX cache for correct spectral mixing across overlapping strokes on shared p5.brush canvas
- Select tool with hit testing for stroke selection and FX application
- Solid paint background with color picker and renderPaintFrameWithBg compositing
- Per-layer GLSL velocity motion blur with WebGL2 directional blur shader and triangle filter kernel
- VelocityCache with seek invalidation for clean playback vs scrub behavior
- Sub-frame accumulation export pipeline (8-128 samples) with Float32 averaging for cinematic quality
- Toolbar motion blur toggle with dropdown popover (shutter angle slider, quality tier selector)
- Keyboard shortcut M for motion blur toggle with paint-mode guard
- Project persistence .mce v15 with full round-trip for brush FX state and motion blur settings
- 27 unit tests for motionBlurStore and motionBlurEngine (including VelocityCache)

### What Worked
- **p5.brush standalone adoption:** Replaced ~2000 lines of broken custom WebGL2 brush renderer with ~200 lines of adapter code — p5.brush's spectral mixing, grain, and flow fields worked out of the box
- **Per-frame caching architecture:** Rendering all FX strokes together on shared p5.brush canvas enabled correct spectral mixing (blue + yellow = green) without per-stroke complexity
- **Wave-based parallel execution:** Phase 21's 4 plans executed with Plans 02/03 in parallel worktrees, cutting wall-clock time significantly
- **Separate WebGL2 context for motion blur:** Isolated glMotionBlur.ts from glBlur.ts and glslRuntime — avoided shared GL state bugs entirely
- **Export parity through delegation:** exportRenderer delegating to PreviewRenderer's renderPaintFrameWithBg ensured paint FX render identically in preview and export
- **VelocityCache seek invalidation pattern:** Simple `Math.abs(currentFrame - lastFrame) > 1` check correctly distinguishes playback from scrubbing

### What Was Inefficient
- **Phase 20 required reimplementation:** Initial custom WebGL2 brush renderer (~2000 LOC) was scrapped and replaced with p5.brush — significant wasted effort in first approach
- **No milestone audit before completion:** Third consecutive milestone without running `/gsd:audit-milestone` — should establish as standard practice
- **ROADMAP plan checkboxes inconsistent:** 20-04 and 21-02/03/04 showed unchecked in ROADMAP despite having SUMMARY.md files — tracking gap in plan completion markup

### Patterns Established
- p5.brush adapter pattern: thin wrapper around standalone p5.brush library for project-specific brush rendering
- Per-frame FX cache: all styled strokes rendered together for correct spectral mixing, cache invalidated on any stroke change
- Non-destructive FX workflow: fxState field (flat/fx-applied/flattened) tracks stroke lifecycle without modifying original stroke data
- VelocityCache with seek detection: frame delta > 1 indicates seek, invalidates cached velocity to prevent artifacts
- Combined GLSL + sub-frame blur: GLSL velocity blur for speed, sub-frame accumulation for quality — user chooses via export settings

### Key Lessons
1. **Adopt mature libraries over custom implementations** — p5.brush delivered spectral mixing, grain, and flow fields that the custom renderer couldn't achieve
2. **Per-frame caching is the right granularity for spectral mixing** — per-stroke caching can't capture cross-stroke color interactions
3. **Separate WebGL2 contexts prevent state pollution** — worth the memory cost for reliability when multiple GPU features coexist
4. **Motion blur requires temporal context (velocity)** — VelocityCache pattern cleanly separates frame-to-frame deltas from rendering
5. **Export parity is easiest when export delegates to preview code** — renderPaintFrameWithBg used by both paths guarantees identical output

### Cost Observations
- Model mix: ~80% opus, ~15% sonnet, ~5% haiku
- Sessions: ~4 sessions over 2 days
- Notable: Phase 20 reimplementation (p5.brush adoption) was the biggest pivot but resulted in dramatically better code quality and fewer lines

---

## Milestone: v0.4.0 — Canvas & Paint

**Shipped:** 2026-03-25
**Phases:** 2 | **Plans:** 9 | **Tasks:** 19

### What Was Built
- After Effects-style canvas motion path with dotted SVG trail, keyframe circle markers, drag-to-reposition interaction, auto-seek, and undo coalescing
- Unified keyframe upsert routing (upsertKeyframeValues/upsertKeyframeTransform) closing the real-time preview gap for sidebar and canvas drag edits on keyframed layers
- Frame-by-frame paint/rotopaint layer with perfect-freehand brush engine, eraser, line, rect, ellipse, eyedropper, and flood fill (7 tools total)
- Onion skinning overlay for rotoscoping workflow with configurable frame range and opacity falloff via offscreen canvas compositing
- Full paint UI: PaintProperties sidebar panel (7 sections), PaintToolbar floating canvas overlay, P key toggle, paint mode conditional overlay swap
- Paint layer rendering integrated into PreviewRenderer and export pipeline with blend modes and opacity
- Sidecar JSON persistence for paint frames (paint/{uuid}/frame-NNN.json) with project format v14
- Tablet pen support with pressure sensitivity, tilt modulation, coalesced pointer events, and backward-compatible stroke defaults
- 1 quick task: tablet pen pressure/tilt support for perfect-freehand

### What Worked
- **Wave-based parallelization:** Phase 19's 6 plans executed in 3 waves (Plans 01 solo → 02/03/04/05 parallel → 06 with human verification) — completed entire paint system in <1 hour of AI execution time
- **Plan 06 as visual verification checkpoint:** Mandatory human verification plan discovered 8 bugs that code analysis alone would have missed (non-reactive Map, missing Tauri FS permission, paint mode gating, etc.)
- **Existing architecture absorbed new layer type cleanly:** Adding 'paint' to LayerType, paintStore as 12th store, and paint rendering case in PreviewRenderer required minimal changes to existing code
- **Sidecar persistence pattern (from audio):** paintPersistence.ts closely followed the audio persistence pattern — proven approach required no architectural decisions
- **Motion path phase was compact and clean:** 3 plans, 5 tasks, 11 min total execution — pattern of counter-scaled SVG overlays was already established by TransformOverlay

### What Was Inefficient
- **No milestone audit before completion:** Proceeding without `/gsd:audit-milestone` for the second consecutive milestone
- **No REQUIREMENTS.md for v0.4.0:** Requirements existed only in PROJECT.md Active section and phase-level PAINT-01 through PAINT-13 — no formal traceability table
- **Merge conflicts between parallel worktrees:** Phase 19 Plan 06 had to resolve conflicts on paintStore.ts and paint.ts between wave 3 worktrees — expected but added human overhead
- **3 pre-existing audioWaveform test failures carried:** Not caused by v0.4.0 but not fixed either — accumulating unrelated test debt

### Patterns Established
- paintVersion counter signal: bump a plain counter signal to make non-reactive data structures (Map) trigger Preact re-renders
- Offscreen canvas compositing: render to temp canvas first, then drawImage to main canvas for correct alpha/composite behavior
- Paint sidecar persistence: paint/{uuid}/frame-NNN.json files written BEFORE .mce file for consistency
- Conditional overlay swap: PaintOverlay replaces TransformOverlay entirely rather than overlapping (cleaner DOM, fewer event conflicts)
- Shared module-level signal for cross-component communication (motionPathCircles between MotionPath.tsx and TransformOverlay.tsx)

### Key Lessons
1. **Visual verification plans are essential for paint/drawing features** — 8/8 bugs found in Plan 06 were invisible to static analysis and TypeScript compilation
2. **Perfect-freehand is an excellent library choice** — zero-config quality for brush strokes; only needed tablet pen extensions as a quick task
3. **Counter signal pattern is the cleanest way to bridge imperative data (Map/Set) with reactive rendering** — avoid making all storage reactive
4. **Pre-save data write order matters** — writing sidecar files before the main .mce prevents sync issues if save is interrupted

### Cost Observations
- Model mix: ~80% opus, ~15% sonnet, ~5% haiku
- Sessions: ~3 sessions over 2 days
- Notable: Phase 19 (6 plans, 14 tasks) completed in <1 hour AI time via wave parallelization — fastest feature-per-time ratio yet

---

## Milestone: v0.3.0 — Audio & Polish

**Shipped:** 2026-03-24
**Phases:** 8 | **Plans:** 29 | **Tasks:** 63

### What Was Built
- Audio import with waveform visualization, synced playback, volume/fade controls, and timeline interactions (click, drag, trim, slip, reorder, resize)
- Media in-use tracking with color-coded badges, portal-based usage popovers, and cascade asset removal with composite undo
- Solid/transparent key entries with split add button, inline color picker, and gradient fills (linear/radial/conic)
- GLSL shader system: WebGL2 runtime, 17 Shadertoy-ported effects, ShaderBrowser with animated previews, parameter controls
- GL transitions: 18 curated gl-transitions.com shaders, dual-texture WebGL2 pipeline, timeline/sidebar integration
- Audio export with OfflineAudioContext pre-render, FFmpeg muxing, BPM detection, beat markers, snap-to-beat, auto-arrange
- Sidebar enhancements: collapsible key photos, global solo mode, Tailwind v4 migration across 33 files
- Adaptive 2-panel sidebar replacing 3-panel layout with sequence/layer view switching
- 7 quick-task inline fixes (context menu removal, transport bar, zoom controls relocation, shader button move)
- Project format progressed from v8 through v13 with full backward compatibility chain

### What Worked
- **Inserted phase pattern (15.x):** 5 phases inserted as decimal sub-phases kept features modular without disrupting the main roadmap numbering
- **Signal store architecture continued to scale:** Added audioStore and soloStore (now 11 stores) with zero architectural friction
- **Progressive .mce format migration (v8→v13):** Each phase bumped version independently with serde(default) backward compat — never broke existing projects
- **TDD test scaffolds (Wave 0 pattern):** Phases 15.2 and 15.4 started with failing test scaffolds that guided implementation — caught integration issues early
- **Gap closure plans:** Phases 16 and 17 each had 2-3 gap closure plans that fixed UAT issues (export hang, BPM persistence, snap-to-beat, portal rendering, timeline gradients)
- **WebGL2 reuse:** GLSL runtime built for shader effects (Phase 15.3) was directly reusable for GL transitions (Phase 15.4) — architecture paid off
- **Dual-callback pattern for live preview:** onLiveChange/onCommit prevented undo stack flooding from continuous color picker drags

### What Was Inefficient
- **GLSL/GLT requirements not tracked in REQUIREMENTS.md:** Phases 15.3 and 15.4 were inserted urgently and their requirements never made it into the formal tracking table
- **ASIDE requirements left "Pending" after completion:** Phase 17.1 completed but REQUIREMENTS.md traceability wasn't updated — a tracking gap
- **Phase 15.3 plan count discrepancy:** ROADMAP shows "3/4 plans executed" but only 1 summary exists — single mega-plan covered all work
- **No milestone audit before completion:** Proceeding without `/gsd:audit-milestone` — past milestones caught real issues during audit
- **Phase 16 needed 3 gap closure plans:** BPM persistence (Rust struct mismatch), export hang (async FFmpeg), and snap-to-beat (missing UI) — suggests initial planning underestimated Rust/TS boundary complexity

### Patterns Established
- Web Audio engine pattern: OfflineAudioContext pre-render at 48kHz for export, AudioContext for real-time playback
- Fade scheduling: exponentialRampToValueAtTime targeting 0.001 (not 0) to avoid Web Audio limitation
- Composite undo: capturing multiple store snapshots (sequenceStore + audioStore + imageStore) as single history entry
- Portal rendering for modals to prevent SortableJS drag propagation issues
- Split add button pattern: Camera/Square for photo vs solid entry creation
- Teal/purple color coding: teal for GL transitions, purple for cross-dissolve — visual language on timeline

### Key Lessons
1. **Rust/TypeScript boundary needs explicit type auditing** — Phase 16's BPM persistence bug was serde silently dropping fields missing from the Rust struct
2. **Wave 0 test scaffolds accelerate implementation** — Phases 15.2 and 15.4 both benefited from upfront behavioral contracts
3. **Gap closure plans are a natural part of the process** — 5 gap closure plans across 2 phases is healthy, not a sign of poor planning
4. **WebGL2 architecture investment pays compound returns** — glslRuntime served both shader effects and transitions with minimal additional code
5. **Inserted phases work well for urgent features** — 5 inserted phases (15.1-15.4, 17.1) kept the roadmap flexible without losing structure

### Cost Observations
- Model mix: ~70% opus, ~25% sonnet, ~5% haiku
- Sessions: ~15+ sessions over 5 days
- Notable: 29 plans in 5 days is the fastest milestone yet; gap closure plans averaged <4 min each

---

## Milestone: v0.2.0 — Pipeline Complete

**Shipped:** 2026-03-21
**Phases:** 23 | **Plans:** 66 | **Tasks:** 128

### What Was Built
- Per-layer keyframe animation with polynomial cubic easing, interpolation-aware timeline icons, and 14 decimal sub-phases of UX refinement
- GPU-accelerated WebGL2 blur replacing dual CPU algorithms with constant-cost rendering
- Content overlay layers (static image, image sequence, video) as timeline-level sequences with full compositing
- Fade/cross-dissolve transitions with DaVinci Resolve-style timeline overlays
- PNG sequence + video export (ProRes/H.264/AV1) with FFmpeg auto-provisioning and progress tracking
- Complete sidebar redesign: 3 resizable sub-windows, inline key photos, keyframe navigation, intent-driven add-layer flows
- Full-speed playback mode, fullscreen canvas, sequence isolation, linear timeline layout
- 44 quick-task inline fixes covering drag UX, scroll behavior, keyboard shortcuts, and visual polish

### What Worked
- **Decimal sub-phase pattern:** 14 phases inserted as 12.x after Phase 12 kept UX iteration rapid without disrupting the roadmap structure
- **Quick task system:** 44 inline fixes were handled without formal planning overhead — immediate response to user testing feedback
- **Signal store architecture continued to scale:** Added 3 new stores (keyframe, isolation, export) with zero architectural friction
- **Canvas 2D for timeline rendering:** Withstood 23 phases of feature additions (keyframe diamonds, transitions, linear mode, thumbnails) without performance issues
- **WebGL2 GPU blur decision:** Single quality level eliminated HQ/fast toggle complexity across 6 code paths
- **Intent-driven UI pattern:** AddLayerIntent signal replaced 3 separate popover dialogs with a unified ImportedView flow

### What Was Inefficient
- **Missing VERIFICATION.md on 4 phases:** Phases 10, 12.1, 12.1.1, and 12.4 shipped without formal verification — features work but verification was skipped during rapid iteration
- **REQUIREMENTS.md not created for v0.2.0:** No traceability table existed between v0.1.0 and v0.2.0 archival — requirements were tracked per-phase instead
- **Nyquist validation gaps:** Only 2/23 phases fully Nyquist-compliant — validation was deprioritized during rapid feature delivery
- **2 export edge cases survived to audit:** Content-overlay image preloading and FX generator frame offset issues — would have been caught with export-specific integration tests

### Patterns Established
- `.peek()` in rAF loops and event handlers for zero-overhead signal reads (used in playback, fullscreen, isolation)
- Intent signal pattern for multi-step UI flows (addLayerIntent, pendingNewSequenceId)
- Progressive .mce format migration (v4→v5→v6→v7) with nullish coalescing backward compat
- Pure-function extraction for testability (sequence navigation helpers, panel resize logic, keyframe engine)
- Theme cache at module level with CSS variable resolution for Canvas 2D drawing

### Key Lessons
1. **Decimal sub-phases work well for UX iteration** — kept Phase 12's keyframe feature stable while allowing 14 refinement passes
2. **Quick tasks are the right vehicle for user-testing feedback** — formal planning would slow down responsiveness to real usage
3. **GPU blur should be the default from day one** — dual CPU algorithms created unnecessary complexity that was immediately replaced
4. **Export integration needs dedicated testing** — preview rendering tests don't catch export-specific issues (preloading, frame offsets)
5. **REQUIREMENTS.md should be created at milestone start** — without it, the audit had to infer requirement coverage from phase-level artifacts

### Cost Observations
- Model mix: ~70% opus, ~25% sonnet, ~5% haiku
- Sessions: ~30+ sessions over 18 days
- Notable: Quick tasks averaged <5 min each; formal phases averaged ~3 plans with 2-3 tasks each

---

## Milestone: v1.0 — MVP

**Shipped:** 2026-03-03
**Phases:** 5 | **Plans:** 13 | **Sessions:** ~5

### What Was Built
- Tauri 2.0 + Preact + Motion Canvas foundation with 6 reactive signal stores
- Full editor UI shell with dark theme (28+ CSS variables), all panels from React prototype
- Rust image import pipeline with drag-and-drop, file dialog, thumbnail generation, LRU memory pool
- Project persistence (.mce JSON format) with auto-save, recent projects, app configuration
- Sequence management with full CRUD, key photos, SortableJS drag-reorder, per-sequence settings
- Canvas-based timeline with virtualized frame rendering, playhead scrubbing, zoom, sequence reorder
- Real-time preview playback at project fps with zoom/pan and audio-sync-ready clock

### What Worked
- **Risk-first phase ordering:** Validating Motion Canvas + Preact + Tauri integration in Phase 1 eliminated the biggest unknowns early
- **Signal store architecture:** 6 stores with computed cross-store values (frameMap) scaled cleanly across 4 phases
- **markDirty callback pattern:** Solved circular import issues between stores; reused twice (sequenceStore, imageStore)
- **Milestone audit process:** Caught real integration gaps (thumbnail dir mismatch, auto-save wiring) that Phase 3.1 fixed before shipping
- **Accelerating velocity:** Plans went from 20min avg (Phase 1) to 2.3min avg (Phase 4) as patterns stabilized

### What Was Inefficient
- **Phase 1 took 60min** (46% of total) — significant time spent debugging pnpm workspace:* override, Rust edition2024, and Motion Canvas custom element mount
- **02-03 took 45min** (vs 4-6min for other Phase 2 plans) — macOS asset protocol issues (symlinks, canonical paths, scope wildcards) required multiple debugging iterations
- **Orphaned code accumulated** across all phases — test components, unused IPC wrappers, and placeholder values weren't cleaned up during execution
- **Audit discovered integration bugs** that should have been caught by cross-store testing during Phase 3

### Patterns Established
- Asset loading: `resolveResource(relative)` → `assetUrl(absolutePath)` → `https://asset.localhost/` URL
- IPC types: snake_case TypeScript matches Rust serde default — zero manual mapping
- Drag-and-drop: SortableJS for lists, canvas hit-testing for timeline track headers
- State reactivity: `.peek()` in rAF loops to avoid signal subscription tracking outside effects
- Auto-save: effect subscription + isDirty flag — effect triggers scheduleSave, isDirty passes the guard
- Zoom: cursor-anchored zoom pattern works for both timeline and preview canvas

### Key Lessons
1. **Canonical paths are mandatory on macOS** — Tauri asset protocol scope checks fail against symlinked paths (e.g., `/private/var` vs `/var`)
2. **Temp directories should use appDataDir**, not `/tmp` — avoids macOS sandbox and symlink issues
3. **Cross-store reset is easy to miss** — when one store's lifecycle method (createProject, closeProject) should reset other stores, the coupling is invisible until audit
4. **Motion Canvas custom elements need programmatic mount** — JSX ref timing conflicts with Preact's lifecycle; `document.createElement` + `appendChild` is the stable pattern
5. **Milestone audits pay for themselves** — the 3 integration bugs found by audit would have caused user-facing data corruption

### Cost Observations
- Model mix: ~80% opus, ~15% sonnet, ~5% haiku
- Sessions: ~5 sessions over 2 days
- Notable: Phase 4 plans averaged 2.3min each — pattern stability from earlier phases dramatically reduced execution time

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Plans | Key Change |
|-----------|----------|--------|-------|------------|
| v1.0 | ~5 | 5 | 13 | First milestone; established GSD workflow |
| v0.2.0 | ~30 | 23 | 66 | Decimal sub-phases for UX iteration; quick task system for inline fixes |
| v0.3.0 | ~15 | 8 | 29 | Wave 0 test scaffolds; gap closure plans; 5 inserted phases for urgent features |
| v0.4.0 | ~3 | 2 | 9 | Wave parallelization for paint; visual verification checkpoint plan |
| v0.5.0 | ~4 | 2 | 8 | p5.brush adoption pivot; separate WebGL2 contexts per GPU feature |
| v0.6.0 | ~8 | 4 | 14 | First proactive milestone audit; scope reduction (COMP-01-05 canceled); long gap context restoration |
| v0.7.0 | ~4 | 2 | 23 | Adapter approach abandoned (Phases 27-32 failed); micro-plan iterative fixing (Phase 33) |
| v0.8.0 | ~25+ | 21 | 170 | Standalone window + transport; MVP/TDD recovery phases; D-30 bounded recovery; UAT-first then regression |
| v0.9.0 | ~10+ | 12 | 100 | Release as a first-class phase; decimal insert series (43.1-43.6); signed publish with stop-condition checklist |
| v1.0.0 | ~15+ | 14 | 80 | Clean-break package format (no migration); 5 mid-milestone inserts (52.1-52.5); bounded async pilot (XState/Effect); override closeout with CLI acknowledgement |
| v1.0.1 | ~3 days | 1 (+7 quicks) | 6 | Quicks-first PATCH; release as a first-class phase; override closeout (4 quick-frontmatter YAML repairs + 1 UAT row) |
| v2.0.0 | ~20 days | 3 | 26 | Probe-first runtime bump; engine-agnostic host split with a pre-move golden; clean-room engine; late single-engine pivot; audit supersession accounting |
| v2.0.1 | 3 days | 1 (+5 quicks) | 10 | PATCH scope law held end-to-end; live-found UX landed as post-publish quicks; the milestone audit superseded a stale phase verifier |
| v2.1.0 | 9 days | 4 | 67 | Rail motion applied at the compositor; one pitch authority (zoom); vector strokes + curve editing; override closeout with acknowledged artifacts |
| v2.2.0 | 30 days | 2 (+86 quicks) | 48 executed (+7 retired) | Spike-gated contracts (coverage composite, acrylic bristle); bit-identity numeric gates; machine-level texture library supersession; 86-quick UAT arc; override closeout |

### Cumulative Quality

| Milestone | LOC | Files | Tech Debt Items | Integration Issues |
|-----------|-----|-------|-----------------|-------------------|
| v1.0 | 5,055 | 118 | 11 | 3 (2 medium, 1 high) |
| v0.2.0 | 20,428 | 252+ | 28 | 2 (both medium) |
| v0.3.0 | 31,522 | 350+ | 4 (carried) | 0 new |
| v0.4.0 | 34,067 | 430+ | 4 (carried) | 0 new |
| v0.5.0 | 40,066 | 560+ | 4 (carried) | 0 new |
| v0.6.0 | 40,688 | 660+ | 5 (1 new + 4 carried) | 0 new |
| v0.7.0 | ~45,000 | 700+ | 5 (carried) | 0 new |
| v0.8.0 | ~93,287 | 2,094 changed | 11 (6 new + 5 carried) | 3 advisory (I-01 dead field, I-02 filename, I-03 dev-only origin) |
| v0.9.0 | ~110,000 | 2,100+ | 9 (2 new + 7 carried) | 0 new (43→44 signed-artifact boundary verified) |
| v1.0.0 | ~137,784 | 1,740 changed this milestone | 12 (9 new incl. 3 Known Gaps + carried) | 1 blocker + 3 warnings (display setters vs change token; export decode, hide/solo duplication, silent play no-op) |
| v1.0.1 | ~139,400 | 112 changed | 6 (5 acknowledged at close) | 0 new (7 quicks, every one with a round-trip pin) |
| v2.0.0 | ~175,000 source (+ ~180k test) | 1,220 changed | 14 (6 new + carried) | 0 blockers; 7 requirements superseded by approved pivots, 1 partial (paper-id undo) |
| v2.0.1 | ~180,600 source | 276 changed | 19 (5 new + carried) | 0 new (audit: 14/14 links, 7/7 flows, 15/15 requirements) |
| v2.1.0 | ~434k TS/TSX incl. tests (~14.3k Rust) | 1,227 changed (271 code, +75,740/−3,016) | 22 (new + carried; incl. accepted MOTN-12 deviation) | 0 blockers; 37/38 seams, 4/5 flows (MOTN-12) |
| v2.2.0 | ~672k TS/TSX incl. tests (~22.2k Rust) | 3,350 changed (593 code, +163,719/−5,891) | 4 deferred (MED-17, WR-03, IN-06, 64-14) + retired waves 3–8 + Phase 63 info items | 0 blockers; 54/55 integration, 6/7 flows (MED-17/64-07) |

### Top Lessons (Verified Across Milestones)

1. Risk-first phase ordering catches integration issues early and accelerates later phases
2. Milestone audits find real bugs that execution-time verification misses
3. Signal store architecture scales well — 6→9→11→12 stores with zero friction
4. `.peek()` pattern is essential for performance-critical paths (rAF, event handlers)
5. Quick tasks are the right vehicle for user-testing feedback — keeps formal phases focused
6. ~~Progressive .mce format migration (v1→v14) with serde(default) is the proven persistence pattern~~ — SUPERSEDED at v1.0.0 by a clean break: `formatVersion` refusal gate, no migration code (user law: no backward compat for old projects)
7. Wave 0 test scaffolds accelerate implementation and catch integration issues early
8. WebGL2 architecture investments pay compound returns across features (blur, shaders, transitions)
9. Visual verification plans are essential for drawing/paint features — static analysis misses runtime rendering bugs
10. Counter signal pattern bridges imperative data structures (Map/Set) with reactive rendering cleanly
11. Adopt mature libraries over custom implementations when the problem domain is well-understood (p5.brush vs custom WebGL2 renderer)
12. Separate WebGL2 contexts per GPU feature prevents state pollution and simplifies lifecycle management
13. Run milestone audit proactively before completion — catches documentation inconsistencies and confirms requirement coverage
14. Scope reduction is healthy — canceling features keeps milestones focused on achievable, validated work
15. Small MVP recovery phases with individual UAT gates deliver what failed mega-phases cannot
16. A single mutation authority (e.g., finalizeProposal) compounds — later operations become incremental admissions, not new subsystems
17. Production first, native UAT gate, then regression tests — approving visible behavior before locking tests eliminates test-thrash
18. Measure before optimizing — profiler baselines (RED deltas) make render-path performance work provable instead of speculative
19. Clean break beats migration for formats with no installed base — a pure refusal gate + fixture truth table deleted an entire compat surface and its tests at v1.0.0
20. Sample animation at the compositor, never in a raster/cache key — split canonical vs raster revisions keep drags cheap and persistence honest (v2.1.0)
21. One coordinate authority per frame→pixel mapping, enforced by an executable literal audit — a partial conversion silently separates gestures from rendering (v2.1.0)
22. UAT rows can misobserve a silent no-op; re-test negative claims live before treating a recorded pass as assurance (v2.1.0 MOTN-12)
23. Scanner-readable quick frontmatter (`status:`, YAML-safe scalars) is cheap insurance against close-cycle friction (v2.1.0)
24. A neutral-by-construction contract — a numeric identity gate for every new paint term — makes new laws safe to add (v2.2.0: `S = 0`, `emboss = 0`, `Body = 0`, viscosity default, `Feather = 0` all byte-identical)
25. Record contract amendments and supersessions with authority and date as they happen — the amended law is the shipped law (v2.2.0: 13 amendments, 261116-inu supersession)
26. Expected-red baselines are acceptable when declared; never hand-edit a baseline or lower a bar to make a gate green (v2.2.0 WR-03)
