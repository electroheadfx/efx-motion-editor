# Milestones

## v2.2.0 Brush Tips & Medium Engine (Shipped: 2026-12-14)

**Phases completed:** 2 phases (63-64), 48 executed plans (+7 retired), 119 tasks — plus 86 in-milestone quick tasks

**Closeout type:** override_closeout
**Known verification overrides:** 17 newly acknowledged (1 debug session — `roto-script-drops-texture` [diagnosed]; 8 quick tasks — `261116-inu`, `261116-qhm`, `261119-pod`, `261123-kpy`, `261123-pee`, `261127-khp`, `261127-lpj`, `261128-ghi`; 4 Phase 64 deferred items — 64-07, 64-17, 64-14, 64-30/IN-06); 4 quick tasks (`261117-tq7`, `261130-lxs`, `261130-qcb`, `261130-qyg`) resolved in place by repairing their unparseable SUMMARY frontmatter (unquoted backtick scalars / `: ` in plain scalars); 130 carried forward from prior closes (see STATE.md Deferred Items). Both phases' verification digests are stale after post-verification quicks; the 2026-12-14 milestone audit re-verified them with targeted suites plus UAT.
**Git range:** `v2.1.0` → `ceed88099` (1,342 commits, 342 feat), 2026-11-14 → 2026-12-14 (30 days)
**Requirements:** 55/55 checked (17 TIP + 38 MED) — 54 satisfied as written, MED-17 documented partial under the declared 64-07 deferral; TIP-02/06..17 superseded by quick 261116-inu (recorded in the archived REQUIREMENTS.md)
**Diff:** 3,350 files, +617,445 / −13,637 (includes `.planning/` and generated artifacts; code-only 593 files, +163,719 / −5,891)
**Verification:** 2/2 phases `passed` — 27 + 206 = 233/233 must-haves (Phase 64 re-verified after the 2026-11-22 contract amendments); both VALIDATION.md Nyquist COMPLIANT; live UAT Phase 63 10 rows (9 pass + 1 issue G-63-5 resolved by plan 63-15, re-tested pass) and Phase 64 14/14 passed; audit 2026-12-14 verdict `tech_debt`: requirements 55/55, phases 2/2, integration 54/55, flows 6/7, 0 blocking gaps
**Archives:** `milestones/v2.2.0-ROADMAP.md`, `milestones/v2.2.0-REQUIREMENTS.md`, `milestones/v2.2.0-MILESTONE-AUDIT.md`
**Phases:** `milestones/v2.2.0-phases/` (Phases 63, 64) · `milestones/v2.2.0-quick/` (86 quick tasks)
**Tests at close:** app 492/492 files (10,431 tests) + host 78/78 tests pass; package and probe suites green; `pnpm typecheck` and `cargo check` green (release gates 2026-12-14)

**Delivered:** A MINOR milestone on the paint side in two axes. The brush tip became a real imported stamp — an imported PNG/JPG becomes a 512×512 mask in the machine-level user texture library (`~/.config/efx-motion/brushes/`, content-addressed `<sha256>.webp` + `catalog.json`), imported-only after quick 261116-inu removed the `.mce` carrier, per-project mask assets and the three built-ins, with `buildBrushForStroke` as the one live/bake mapping and per-stroke `textureId` + rotation carried in AQTL v4. Paint gained weight — a Viscosity global additive at exactly two engine sites, Medium records applied in one store write with an advisory id and per-stroke params snapshot, a document-resolution R16F paint-thickness channel lit as an emboss against a document Light (a render parameter persisted in both `.mce` languages and in the cache fingerprint), the `Body` order term over the Spike 001 coverage composite, broadband Kubelka-Munk scattering in `inkB.a`/`fixedB.a`, medium-grouped brush sections, and the Spike 002 per-bristle acrylic deposit (reservoirs, 5-nearest gather, last-touch wet gate, `Feather`/`pickup`/`refill`, pinned paper seed). Bit-identity held at every neutral. Published as a signed/notarized GitHub **Latest** release on 2026-12-14 (tag `v2.2.0` → `ceed88099`), downloaded-artifact verification PASS.

**Key accomplishments:**

1. The brush tip became a real imported stamp — a 512×512 mask in the machine-level user texture library (imported-only, content-addressed, scanned at app start before first render), `buildBrushForStroke` as the one live/bake mapping, per-stroke `textureId` through AQTL v4, and the withheld-save latch hardening refused snapshot restores (Phase 63, 17 plans)
2. Mediums gave paint named sets — Viscosity additive at two engine sites, Medium records over the canonical keys applied in one store write, medium-grouped brush sections, and a per-stroke params snapshot that keeps a project identical on any machine (Phase 64)
3. Paint gained real thickness — one document-resolution R16F channel deposited through each dab's own tip, lit as an emboss against a document Light held in the cache fingerprint (persisted in both languages under the field-diff pin), with undo of both pools and export parity under the named darkness-only alpha law
4. `Body` gave order and Kubelka-Munk gave opacity — the shared `bodyCurve` drives a cover pass over the Spike 001 coverage composite and broadband scattering in `inkB.a`/`fixedB.a`, with `S = 0`, `Body` 0, `emboss` 0 and viscosity default all pixel-buffer bit-identical; white-gouache retired
5. The acrylic bristle deposit (Spike 002) made each bristle carry paint — deterministic per-bristle reservoirs, 5-nearest gather in the engine's spectral space, a last-touch `R32F` wet gate (`exp(−age/wetSeconds)·coverage`), `Feather`/`pickup`/`refill` globals and a pinned paper seed, every non-bristle response byte-identical
6. The milestone audit closed at `tech_debt` with zero blocking gaps — 55/55 requirements, both phases re-verified `passed` (233/233 must-haves), integration 54/55 with the single partial being the declared 64-07 deferral, and the release shipped signed/notarized as GitHub Latest (tag `v2.2.0` → `ceed88099`, 2026-12-14)

**Technical debt carried forward:** MED-17 partial — the Play-Script dialog consume bake (`bakeAquarelleScript`) renders with `DEFAULT_LIGHT` (declared 64-07) · WR-03 — 17 committed probe baselines expected-red by design (re-capture authority 64-36 retired) · IN-06 — dead seed path (`seedAquarelleEngine`, adapter injected engine/clock seam) not removed · 64-14 — white-over-blue criterion-1 drift (0.88 vs 0 bar, recorded model-consistency question) · waves 3–8 (64-32..64-38) retired by the artist's 2026-11-22 ruling · Phase 63 info-level debt (stale supersession prose, dead IPC wrappers, stale 192×192 comments, short textured strokes tick-sampling residual) · resolved post-phase: 64-17 flake fixed by quick 261202-gwp.

---

## v2.1.0 Rail Motion, Timeline Zoom, Vector Painting & Curve Editing (Shipped: 2026-11-14)

**Phases completed:** 4 phases (59-62), 67 plans, 177 tasks

**Closeout type:** override_closeout
**Known verification overrides:** 5 newly acknowledged (4 quick tasks — 261107-sg3, 261107-tfp, 261108-gh0, 261113-fkm — completed with UAT approvals but carrying no UAT status file for the scanner; 1 UAT gap — Phase 61's `61-UAT-QUICKS.md`, a follow-up instruction document with 0 open scenarios); 130 carried forward from prior closes (see STATE.md Deferred Items). Two quick SUMMARY frontmatters were repaired (unquoted backtick scalars) before their acknowledgement could be written.
**Git range:** `v2.0.1` → `5de7c785e` (804 commits), 2026-11-05 → 2026-11-14 (9 days)
**Requirements:** 38/38 checked (MOTN-01..12, MUI-01..06, ZOOM-01..05, VEC-01..07, CRV-01..04, REL-01..04) — 37 satisfied as written, MOTN-12's undo half accepted as a user deviation (Motion-only operations are absent from the Studio undo ledger; non-destructive, channel removable explicitly)
**Diff:** 1,227 files, +346,347 / −17,977 (includes `.planning/` and generated artifacts; code-only 271 files, +75,740 / −3,016)
**Verification:** 4/4 phases `passed` — 21 + 20 + 19 + 49 = 109/109 must-haves; all four VALIDATION.md Nyquist COMPLIANT; live UAT 51 rows approved or resolved
**Archives:** `milestones/v2.1.0-ROADMAP.md`, `milestones/v2.1.0-REQUIREMENTS.md`, `milestones/v2.1.0-MILESTONE-AUDIT.md`
**Phases:** `milestones/v2.1.0-phases/` (Phases 59, 60, 61, 62)
**Tests at close:** app 438 files / 9,221 tests (1 skipped, 96 todo) + watercolor 15 files / 306 tests; `pnpm typecheck` and `cargo check` green

**Delivered:** A MINOR milestone that turns every rail into an animatable object and extends the paint document with two new geometry systems while keeping the one-engine / one-compositor architecture intact. Rail Motion is a second, independent key system on any rail — Standard, Motion, Static, Reveal or bare Key Rail — with no cycle value and no conversion: Position (grouped or split X/Y), Scale, Rotation (unbounded) and Opacity evaluate in rail-local time (Hold, Ease, seeded deterministic Wiggle) and are applied once at the compositor, so content cycles while motion continues and nothing re-bakes. The v7 channel-lane surface is live (18px lanes, header cluster, 6×6 keys, rounded selected-rail outline) with a gizmo plus numeric inspector. Timeline zoom scales frame density 0.25×–4× from one pitch authority, keeping the frame under the cursor and the playhead fixed, with vertical geometry untouched and per-layer memory across Studio reopens. The vector painting tool adds a second stroke kind on the same engine, codec and compositor: pen-drawn anchors with per-vertex size and sparse per-vertex colour, per-stroke style, spline curve mode, wireframe preview, AQTL v2 persistence and export parity. Painted-stroke curve editing converts a stroke one-way to a curve on its first anchor/handle edit and re-bakes from the recovered pre-script base across every Loop Clip occurrence from one source-scoped cache identity. No new runtime dependencies; every new `.mce` field is declared in both TS and Rust with byte-parity golden fixtures. Release state: version 2.1.0 bumped; final `v2.1.0` tag and signed publish remain a user action (audit-before-publish rule).

**Key accomplishments:**

1. Any rail animates: independent Motion keys drive a compositor-level transform with durable derived rail identity (reconciled at split/merge/delete/copy/paste/reopen), one pure evaluator (endpoint hold, Hold/Ease, unbounded rotation, stateless FNV-seeded wiggle at the exact frame the compositor samples), motion joining the canonical revision without ever entering the raster/cache key, and a conditional `rail-motions` canonical term reproduced byte-for-byte in Rust
2. The v7 motion-lane interface ships on the real Studio timeline: one open rail block at a time, 18px lanes with the header cluster (icon, label, key count, previous/diamond/next), 16×18 cells, 6×6 keys with the lighter rim, the rounded outline wrapping the rail plus its channels, and the add-channel `+` row that never disappears
3. Motion authoring is commandable and honest: Animate seeds an idempotent rail-local key, add/remove/step work per scope, easing and wiggle attach only to Motion keys, three selection scopes stay independent, a merged-away rail announces its dropped motion, and projected fields render disabled with the command layer's own refusal sentence
4. Timeline zoom reads one session pitch authority everywhere (ruler, playhead, hit-testing, drag, scrub, selection, paste, sound stains, scroll-to-frame, rail geometry, motion lanes), with a literal-pitch audit that fails on reintroduction, a five-level acceptance matrix, and zoom remembered per paint layer and never persisted
5. The vector painting tool is a second stroke kind without a second engine: pen/spline draw and edit through one undo entry per gesture, per-vertex size and sparse per-vertex colour ride the deposit path, wireframe serves as the drag-time mode, and AQTL v2 carries anchors, sparse width and render mode end to end — v1 refused outright, reopen editable, export parity pinned
6. Painted-stroke curve editing converts one-way on the first anchor/handle edit, re-bakes from the recovered pre-script base (sample count, wet lifetime and pressure profile preserved), reaches every loop occurrence through one source-scoped cache identity, and cancels an in-flight bake on undo with no ledger entry

**Technical debt carried forward:** MOTN-12 undo half (Motion-only operations not in the ledger — accepted deviation with a routed-through-coordinator follow-up candidate) · Phase 59 WR-01/WR-02/WR-07 and IN-06/IN-07 · Phase 60 pitch-gutter origin bias, ruler/playhead half-cell divergence and docs lag · Phase 61 fire-and-forget paint-control seam, orphan-focus window route, addKey latch ordering and curve-mode restore copy · Phase 62 tilt-drop (accepted for v1), post-await busy gates, silent cancelled-bake refusals and `resetForStudioOpen` curve-session omission · two Phase 62 integration warnings (canvas painted-entrance selection write; Studio redo lacks the in-flight-bake guard).

---

## v2.0.1 Rail Editing & v7 Timeline Rails (Shipped: 2026-11-05)

**Phases completed:** 1 phase (58), 10 plans, 21 tasks — plus 5 in-milestone quicks (261104-l0i, 261104-bop, 261105-p9i, 261105-raf, 261105-sk3)

**Closeout type:** override_closeout
**Known verification overrides:** 1 newly acknowledged (quick 261105-p9i — code landed in `8bf0ab4ed`/`715c9c155` and audit-verified; its live native UAT rows are unconfirmed); 129 carried forward from prior closes (see STATE.md Deferred Items). Phase 58's `VERIFICATION.md` reported `passed` 57/57 at 2026-11-05T12:14:30Z; the projection marks it stale only because the post-verification quicks changed covered source afterwards, and the 20:03Z milestone audit re-verified each of them with targeted suites plus UAT.
**Git range:** `v2.0.0` → `49b5f7e57` (248 commits, 36 feat), 2026-11-03 → 2026-11-05 (3 days)
**Requirements:** 15/15 checked (RAIL-01..07, VIS-01..08) — 14 satisfied as written, 1 accepted supersession (VIS-02 rows ship at 31px after the UAT spacing round, not the spec's 30px)
**Diff:** 276 files, +28,147 / −2,112
**Archives:** `milestones/v2.0.1-ROADMAP.md`, `milestones/v2.0.1-REQUIREMENTS.md`, `milestones/v2.0.1-MILESTONE-AUDIT.md`
**Phases:** `milestones/v2.0.1-phases/` (Phase 58)

**Delivered:** A rail-editing patch on the shipped 2.0.0 watercolor workstation, with no `.mce` schema, document, store, or persistence change. A normal Key Rail now converts into a Standard cycle through the existing Edit Rail flow; a single key on a Motion/Static/Reveal rail drags alone under Law A when exactly one loop references it; + Key or paint on an empty frame after any rail dissolves that rail into one contiguous segment, gated behind a one-shot Convert/New-rail prompt for scripted rails. The real Studio timeline adopted the approved v7 rail interface — four rail types with dim/bright palettes, 16×22 cells on the 18px pitch, rounded rail pill, cycle-parity grays with a rail-colour dot, dark surfaces, blue playhead, header accent and an inert motion slot, and no orange anywhere. Published as a signed/notarized GitHub **Latest** release on 2026-11-05.

**Key accomplishments:**

1. Key Rail → Standard cycle through Edit Rail: selection, double-click within 220 ms, or Enter opens a reduced dialog (Cycle stepper + Infinity only) that converts the segment into one provenance-free Standard loop clip in exactly one undo step; cancel performs zero writes and a busy-phase cancel preserves the frozen target so Create Cycle retries
2. Law A single-key drag: a key owned by exactly one loop clip drags alone, while two or more keep the verbatim rigid-group rejection; every touched clip's final source frames must stay strictly increasing, so destructive order-breaking moves are rejected with the locked D-16 copy
3. Rail extent ownership: a finite lifecycle rail renders, classifies and deletes only inside its surviving source cycle — one accepted write persists the canonical extent, orphaned paint sheets are pruned, and no delete path can remove a key backing a Group frame
4. + Key/paint dissolve: a key or paint landing on an empty frame after a rail joins the rail's last source key instead of detaching — Standard immediately, scripted Motion/Static/Reveal behind the one-shot "Edit this rail?" surface (Convert to Standard / New rail), one undo restores the rail with its script intact
5. v7 timeline rails shipped on the real Studio timeline: four rail types (Standard green, Motion orange, Static violet, Reveal azure; selected bright, all others dim), the four-state cell matrix, `frames × 18 − 2` rail geometry, dark surfaces, blue `#2868FC` playhead, header accent plus an inert motion slot — with every existing gesture unchanged
6. Release and audit: signed/notarized GitHub Latest, 15/15 requirements, 14/14 integration links, 7/7 E2E flows, six agent gates green (vitest 7347 passed / 0 failed, typecheck clean, largest chunk 1,620.87 kB, cargo 21/21), 17/17 stop conditions not active, downloaded-artifact verification PASS

**Technical debt carried forward:** VIS-02 geometry token drift (`rowHeight` 30 vs the shipped 31px) · VIS-04 dead `--cycle-border` token and duplicated cycle-parity grays · mixed rail-set header accent plus `handleOpenRotoKeyRailCycleEdit` not clearing `railSetSelection` · the one-shot prompt's pending window while a picker is open · quick 261105-p9i live native UAT unconfirmed · Phase 58 review advisories.

---

## v2.0.0 Multi-Module Paint Workstation (MAJOR) (Shipped: 2026-11-02)

**Phases completed:** 3 phases, 26 plans, 50 tasks

**Closeout type:** override_closeout
**Known verification overrides:** 3 newly acknowledged (2 debug sessions, 1 todo); 5 quick tasks reconciled by repairing unparseable SUMMARY frontmatter; 129 carried forward from prior closes (see STATE.md Deferred Items). Phases 54 and 55 verification is stale only because the release version bump changed `package.json` version strings after the verifiers ran — no source drift; both reported `passed` on 2026-11-02.
**Git range:** `v1.0.1` → `b373433` (1,054 commits, 236 feat), 2026-10-13 → 2026-11-02 (20 days)
**Requirements:** 39/39 checked (38 REQ + QUICK-01) — 31 satisfied as written, 1 partial supersession (PAPER-03 paper-id undo), 7 fully superseded by approved pivots
**Lines of code:** ~175k TS/TSX source + ~180k test lines + 13.3k Rust
**Archives:** `milestones/v2.0.0-ROADMAP.md`, `milestones/v2.0.0-REQUIREMENTS.md`, `milestones/v2.0.0-MILESTONE-AUDIT.md`
**Phases:** `milestones/v2.0.0-phases/` (Phases 54, 55, 56)

**Delivered:** A single-engine Water color workstation. Preact 11 with exactly one `preact` copy and the `paintVersion` discipline intact; the Studio script law moved into a Preact-free engine-agnostic `efx-paint-host` (generic `StudioStroke<P>` / `EngineAdapter<P>`, 60 Hz integer tick grid, bounded-queue bake host, four named fail-closed Apply refusals); a clean-room `efx-watercolor` engine with deterministic spectral pigment, wet-in-wet blooms, wet-on-dry edges and tide lines, four tools, a preset brush library, and a 13-paper pack baked into the sheet; the dual-language `.mce` field contract extended to every new field. Published as a signed/notarized GitHub **Latest** release on 2026-11-02.

**Key accomplishments:**

1. Preact 11 migration proven live: compatibility probe before any pin moved, one `preact` copy workspace-wide, JSX-namespace seams migrated, A1–A5 reactivity UAT closed
2. Engine-agnostic host split: animation schedules, traceSeed, script envelope and the 60 Hz integer tick grid moved out of engine-1 with an import-graph pin holding the API generic over the per-engine payload
3. Fail-closed script law: `StudioScriptEnvelope<P>` with an opaque payload, four named visible Apply refusals, and a standing no-partial-write pin
4. Clean-room watercolor engine: wet-in-wet blooms, hard wet-on-dry edges and dark tide lines survive into baked frames, with FNV-1a seeded deterministic replay
5. Aquarelle Studio surface: four tools, 8 globals + per-brush multipliers, preset tips, recorded Dry events, and a WebP bake that survives leaving the frame
6. Paper pack: 13 named papers (10 procedural + 3 recovered real scans) with document-level display state, undoable grain pair, and a picker in the shared panel
7. `.mce` honesty: every new field declared in both TS and Rust, brush-pack snapshot inline by design, cross-engine Apply refuses and writes nothing

**Accepted supersessions:** AQUA-03 custom tip import · MOD-01/02/06 module switcher and Krita · MOD-04 brush-pack entries · PAPER-02 paper compositing · PAPER-03 paper-id undo · SPEC-04 shared spectral package. See `milestones/v2.0.0-MILESTONE-AUDIT.md`.

**Technical debt carried forward:** `paperPass` CR-01 partial-alpha wash waived (WINDOWS #79) · dual paper-fingerprint drift risk · dead `efx-spectral` path · Phase 54/55 review advisories · preact 11.0.x virtual-store residue · Phase 56 SUMMARY frontmatter omissions.

---

## v1.0.1 Debt Patch Release (Shipped: 2026-10-14)

**Phases completed:** 1 phases, 6 plans, 12 tasks

**Key accomplishments:**
- Target-law export frame-LIST contract with project fps as the only timebase (I-4 GREEN); tail-policy and past-source describes locked red for 53.1-02/03
- resolveOverlaySample owns clip coverage; absent outFrame follows N; authoritative out means past-out is nothing — the I-1/I-2 black-hole class is dead
- Every clip carries an explicit extrapolation choice — HOLD everywhere by default, LOOP only when the user opts in from the inspector, persisted across save/reopen (I-5 GREEN; unfiltered frameList run fully green)
- Tick N is a reachable NLE end-of-sequence position: the playhead can sit on it, preview shows the last frame's END STATE, the ruler caps it without a frame number, and export still writes 0..N-1
- A visible clip that stops before N is never silent black: the timeline hatches the tail, the export names the gap and still writes 0..N-1, and the inspector states the coverage law — all three from getOverlaySkipRange
- Phase 53.1 COMPLETE.

---

## v1.0.0 EFX Paint Multi-Track Frames and Reveal (Shipped: 2026-10-12)

**Phases completed:** 14 phases, 80 plans, 202 tasks

**Closeout type:** override_closeout
**Known verification overrides:** 27 newly acknowledged, 114 carried forward from a prior close (see STATE.md Deferred Items)
**Git range:** `e0e1d91a` → `c848c3ce` (1,578 commits, 301 feat), 2026-08-23 → 2026-10-11 (49 days)
**Requirements:** 66/68 checked

**Known Gaps:**
- **PKG-06** (Phase 52.2): display-class edits (bg transform/lock, photo-display prefs) never rotate the layer change token, so after a settled save a display-only edit yields `changedTokens.size === 0` → `layers/<layerId>.json` never rewritten → reopen reverts the edit.
- **BKG-09** (Phase 49): the background transform/transformLocked display leg is dropped by the same layer change-token gap; clips, source order, IDs, repeats, gaps, and fallback all survive save/reopen.
- **SND-07** (Phase 52.5, partial): save/reopen restore and missing-file surfacing are verified, but a moved/failed clip can be silently dropped from the exported mix (`audioExportMixer.ts` skips undecoded buffers with no per-track diagnostic).

**Key accomplishments:**
- Pure v1.0 EFX Paint document model: deep-frozen factory, fail-closed parsers at every record level, and deterministic document/track/composite revision builders over a shared canonical encoder
- Rust + TS serde co-change for the v1.0 document key and re-point of the native cache machinery at cache/efx-paint — the persistence substrate plans 45-04 and 45-05 build on
- Single pure parse-time rejection gate predicate with a committed 5-fixture truth table: all three D-06 legacy triggers reject with typed reasons, both must-pass cases (clean pre-v1 project, fresh v1.0 project) pass, and precedence is fixed — Pitfall F2 closed by contract test
- Reactive v1.0 document store plus the staging/commit TS persistence service with content-fingerprint dedup, fail-closed load, and the runtime ↔ default-track projection — DOC-01/DOC-05 TS side complete
- Open/save funnel cutover: clean-break rejection gate with blocking no-recourse dialog in openProject, single v1.0 document save path with version 16, v1.0 hydration + store lifecycle, and document registration at physic-paint layer creation
- Session-file contract, bridge launch context, and standalone package engine all re-wired to the v1.0 document format (D-03 — one document format everywhere) with explicit distinct rejection of legacy version:2 session files (Pitfall F5), and the full SerializedProject/isSerializedProject consumer sweep
- The legacy one-track Physic Paint persistence/format surface is hard-deleted and DOC-04 is mechanically proven: a grep contract test asserts the 11 legacy tokens exist nowhere outside the explicit allowlist, the opaque `physic_paint_outputs` carrier is confined to its declared locations, the removed launch-payload fields cannot creep back into `PhysicPaintLaunchContext`, and the main-editor boundary files are byte-untouched (DOC-06, D-01)
- Native 4-part D-10 UAT passed for the v1.0 EFX Paint document cutover — frame range, fps, background, save/reopen D-11 evidence, legacy rejection, main-editor parity all confirmed by the user
- The runtime store is fully track-addressed: per-track maps, per-track revision signals with a global clock, track-scoped operation leases, and the mountTrackRuntime/removeTrackRuntime lifecycle primitives
- The Phase 45 single-track guards are gone: the v1.0 document boundary round-trips multi-track runtime state by stable trackId, with trackId cache paths and per-track save/load frame carriers
- Copy/cut/paste/duplicate/clear and the store-level cross-track move become track-aware with fresh identities and fail-closed Hold re-pointing; undo/redo becomes one document-wide track-tagged ledger that auto-activates the mutating track, caps at 10, and stores refs + revision hash only
- The async PlayScript commit authority revalidates parent, document, and track dimensions — every request carries the target trackId, every result carries deterministic track/document revisions, and the commit gate re-checks the captured three dimensions instead of ever reading the live active track
- Deleting an internal track is acknowledge-and-delete: a closed preview reports the full destruction surface before any mutation, the commit refuses without acknowledgement (and refuses the last track), tears down exactly that track through the 46-01 runtime sweep, severs every Hold reference that could outlive it, re-activates the nearest survivor, and removes its sidecars inside the same cache transaction as the next save
- Track-local Hold ownership is provable end-to-end: a clip on track A resolves exclusively against A's own records through the shared resolver, linked cells are live single-source answers with atomic per-track invalidation (the 46-01 composite memo, proven by spy), creation rejects empty/foreign refs before persist, and source-missing cells fail closed as unresolved — never persisted, always healable
- Multi-row Paint timeline slice: document-order rows with per-row reads and active selection, full track CRUD + hide/solo/opacity/blend store ops with the hide/solo truth table, plus the approved mockup header strip (140px pinned column, Tracks badge, per-row tool buttons, Bg row last)
- Pinned header column with the full track CRUD surface (rename with duplicate-flow rejections, acknowledge-and-delete dialog, header-drag reorder with a live insertion indicator), the vertical scroll machinery (pill scrollbar + pinned column contract), and ensure-active-row-visible auto-scroll — all committed TDD-atomic on the milestone branch
- The right panel exposes the active track's opacity and blend mode through fail-closed setters, and guarded Cmd/Ctrl+Shift+N / Cmd/Ctrl+Shift+D shortcuts add and duplicate the active track — all unit-proven TDD-atomic on the milestone branch
- The Loop Clip filmstrip capsule ships: shortened/partial-cycle presentation facts, a dumb paint-only capsule component, per-row capsule paint on every track row plus a Background-row projection of `FrameClip` records — all unit-proven on the milestone branch
- Every Paint-track draggable now crosses rows with a plain drag: read-only destination highlight + live insertion preview, a single moveTrackItems commit with fresh identities on release, English rejections through the status capsule's red triangle, and the header reorder drag strictly separated — the last plan of the phase
- The shared pure internal compositor for the flattened parent result: locked hide/solo truth table, opacity-before-blend composite pipeline with straight-alpha output and missing-source reports, and a derived-key flattened cache (config + per-track content + background + clip + frame) with per-track recompute isolation — the keystone module every later Phase 48 plan builds on
- The pure Background-resolution adapter (D-03): document `FrameLoopClip` records map into the proven Loop Clip resolver through an identity-memoized derivation adapter, and a per-frame query returns content / gap / missing exactly per the spec's loop rules — the Required example (5×3 → [0,15); 10×2 from 15 → [15,35); fallback after 35) proven in tests, with zero modulo math copied into efx-paint/ (Pitfall 10)
- The live CMP-01 keystone seam: `physicPaintStore.getFlattenedFrame` becomes the only content path main preview and export use for physic-paint layers, the export preflight scans every participating track, and no placeholder pixels can reach the flattened output.
- The compositor's Background step is now complete end-to-end (fallback → decoded Background content beneath all Paint tracks → gaps revealing the fallback → missing sources transparent + reported) consuming the 48-02 source-ref union through a new decode port, and the CMP-04 invalidation matrix is fully green — per-track raster memo isolation plus full flattened-key dependency coverage including the participating-only content-term semantics that stop hidden-track edits from churning the cache
- The Studio canvas switched to a program-monitor leaf that presents the flattened composite (active track excluded while editing, full during playback) with onion ghosts pinned above and missing sources surfaced through the status capsule
- The spec pixel acceptance matrix is locked as a recording-context contract suite over the shared compositor, and the blocking native UAT confirmed pixel parity, straight-alpha, the parent 25% contract, the missing-source surface, playback smoothness, blend/opacity, and the paper fond — closing Phase 48
- Extended the persisted `BackgroundFallback` union with the paper mode (texture canvas1-3, paperGrain, grainStrength), a fail-closed exact-member parser branch, a deterministic canonical encoder term, and a 10-test round-trip + rejection contract suite — with White resolved to the solid `#ffffff` arm (no distinct literal).
- Delivered the pure/testable core of the Background authoring surface: the D-02 natural original-filename sort util, five Background clip document ops on efxPaintStore (create/move/repeat/delete/fallback) with the locked start-collision law and closed rejection-reason union, undo-by-reference descriptors for all five op kinds, and the source-byte hydration that makes saved Background clips resolvable after reopen — all proven by a 3-task TDD contract suite (BKG-02/03/04/05/07/08/09).
- Collapsed the fond to a single document-fallback authority (D-11): the store's flattened instruction and the Studio monitor fond both resolve `document.background.fallback` (the per-track roto metadata walk is deleted), the Background swatch selector round-trips through `setBackgroundFallback` with revision-stable same-mode no-ops, the flattened cache key gains a canonical fallback term so a fallback change always invalidates (BKG-09), and the monitor draws a paint-only transparency checkerboard only in the no-fond gap case (D-12).
- PhotoReferenceTrack model with fail-closed parser and display-preference-free canonical revision term, replacing the `photoReference: null` placeholder
- Undoable source/mode mutations and non-undoable display-preference setters, a parallel fail-closed source registry with a deterministic revision term, frame-aligned resolution, and the structural D-06 exclusion — plus serialize/hydrate persistence
- Fixed Photo row (camera glyph, eye toggle, Import/Replace) mounted above the Bg row, plus a reference picker reusing the Phase 49 asset-picker region swap with natural-filename-sort replace semantics
- Canvas-based reference ghost drawn over the composite (onion-ghost family) with frame-aligned fail-closed resolution, plus a fail-closed missing-source status capsule
- Right-panel Photo Reference section (mode/opacity/lock/source facts) plus a canvas reference transform (drag/scale/rotate with lock + Escape re-lock), all monitor-paint only
- Photo reference track persistence round-trip and end-to-end Studio integration contracts proving save/reopen preserves all seven track fields and the D-06 exclusion holds through the persistence path
- The reveal rail as the 4th rail kind — a `PhysicPaintRotoLoopClip`-shaped record with `railKind: 'reveal'`, a bake render function that masks the reference-as-placed with the script coverage alpha via `destination-in`, a create-reveal-rail store mutation where creation IS the first bake, and undo-by-reference for create/replay/delete/span
- The `PhotoReferenceMode` flag removed entirely (D-15 clean break) — a mode-free `PhotoReferenceTrack` schema/parser/store/controller with fail-closed rejection of legacy mode-bearing records, a mode-free canonical revision term, and the reveal rail record round-trip through the physical-level parser
- The reveal rail's locked visual identity on the existing Loop Clip rail surface: green-family line color (emerald motion / teal static) via the overrideColor mechanism, the 20x4px lifecycle status dot, a tooltip freshness line, and a Replay control reusing the Regenerate pattern with a fail-closed disabled reason
- Both locked reveal-rail creation paths (D-19): the photo-reference modal's "Reveal with script…" entry — a primary CTA gated on a placed reference that opens the UNFILTERED SCRIPTS picker, derives the variant at creation time, and creates + bakes the reveal rail in one action with the onProgress bar — and the track's rail-creation flow offering reveal as the 4th rail kind, both wired to the SAME create-reveal-rail mutation from Plan 01
- The RVL-05 leak contract as a token allow-list scan over the four raster surfaces (compositor, flattenedCache, previewRenderer, exportRenderer) asserting no reference-input token appears in any of them, extended to the reveal bake path so the bake's reference read cannot leak a reference-input token into any raster surface
- Bumped Tauri to 2.11.5 (IPC ACL security fix) and Preact to 10.29.8 (CVE-2026-22028) with a green pnpm/vitest/tsc/cargo gate baseline.
- Codec-agnostic Rust `FrameCodec` trait with a `WebPLosslessCodec` (libwebp `config_exact` alpha) exposed as `encode_webp_frame`/`decode_webp_frame` Tauri commands, plus JS `invoke` helpers that move raw `Uint8Array` across the boundary with no base64.
- Retarget the runtime frame identity from base64 string to compact WebP bytes (D-05/D-18): `PhysicPaintRenderedFrame.bytes: Uint8Array`, capture off the synchronous string export, three registries re-keyed to stable IDs (D-06), and the child→main apply path transporting raw bytes with no base64 in JS (D-07).
- Byte-budgeted 512 MB LRU as the single decoded-frame cache authority with ImageBitmap handles, refs-only lazy load, and neighbor prewarm riding the playback lookahead (D-08..D-14).
- Retarget the main-editor preview/export readers and the shared compositor draw path from the string identity to the LRU ImageBitmap handle (D-05/D-13), with the export preload gated on decode completion so a cold LRU miss never renders a missing layer.
- Raise the working-resolution cap 1000→1920 (D-15) as a single-constant change and rescale the pixel-relative physics/brush defaults ~1.9x in the same plan (D-17), while keeping 2K/4K activation a single-constant change (D-16).
- Extended clean-break grep contract proving the base64/PNG frame runtime is retired, full gate suite green, and native roto UAT signed off on feeling.
- Rust-atomic `frames/<layerId>/<keyId>.webp` writes (canonical or staged under the Rust-derived package staging root) with in-Rust SHA-256 digests, a symlink-hardened read-back that distinguishes missing from refused, and the save transaction's separate bound-path guard — exposed through two raw-body Tauri commands and typed TS wrappers.
- One shared `− [field] +` NumericStepper — per-field step/min/max, hold-to-repeat after a 400 ms delay, a single clamp+round commit path — adopted by every main-editor and Studio numeric field, kept from regressing by a length-asserted source-scan contract
- Any solo now starts playback at the beginning of the isolated content — the session pill at its window's first frame, a persisted row-S track solo at the first painted key of the soloed tracks (else project frame 0) — and every loop wrap returns there, through one pure resolver pair while the no-solo Phase 51 play-from-cursor path stays byte-for-byte unchanged
- Roto records now cross the runtime↔document boundary as `frames/<layerId>/<keyId>.webp` references in BOTH persisted collections — the serialize seam takes its digests from the caller (plan 07's funnel) and the hydrate seam installs reference-only records without ever allocating a byte buffer
- `savePackage` stages the manifest, one `layers/<layerId>.json` per changed layer and one `frames/<layerId>/<keyId>.webp` per changed key of both roto collections, then commits the whole set through one package transaction — and a no-op save writes nothing at all
- Pre-52.2 projects are refused by a pure `formatVersion` gate positioned so nothing mutates first, the legacy carrier is deleted from the Rust model, the TS mirror and the contract allowlist, and a dev-only converter outside `app/src` turns the one old project into a payload-free package
- A saved `.mce` package reopens with both roto collections reference-only and frames decoded lazily from `frames/<layerId>/<keyId>.webp` — digest-verified, LRU-cached by digest, Phase 49 slate for missing files and refusal for corrupt ones — with the on-disk round-trip contract proving zero payloads and D-06 Law-1 asset identity.
- Pilot unblocked on re-verified exact pins (`xstate@6.0.0-alpha.53`, `effect@4.0.0-rc.115`) installed but unimported, a budget raise to 1340 kB backed by a proven 0.00 kB install delta, the effect-ts skill in place, and a new gate proving every API name the conventions doc cites exists in the installed `.d.ts`
- The stroke-finalization lifecycle is now a declared XState v6 machine (single readable snapshot, gesture never swallowed by a running drain) and capture produce/commit runs on an Effect v4 bounded-turn queue with real backpressure and settle-through interruption — while the frozen main chunk stays at 1,326.43 kB and every library import stays under the pilot boundary
- One joinable, gesture-waiting flush pipeline behind the Studio lazy boundary — both Studio flush paths and the per-identity delivery retry now drain through the D-16 pilot, with the main chunk byte-stable at 1,326.43 kB and the fail-closed facade untouched
- The phase is judged where it must be — on one bundled native session: all five human rows PASS on the rebuilt project package, the converted fixture opens, the D-25 re-measurement shows the input side collapsed (p95 104 ms, zero stalls) and the full-document serialize abolished (persist total 1 404 ms, manifest + layers 21 ms), the render-churn target is met, and the pilot verdict admits the async conventions on the T4/T5 + inspectability axis with the D-01 miss and T3-unmet recorded honestly — so the `efx-async-orchestration` skill is written and the phase closes.
- A paint-only project now exports its painted frames end-to-end: FrameEntry is a fail-closed discriminated union (content/paint/gap), frameMap enumerates one dense entry per frame of [0, N) via the shared overlay-coverage predicate, every no-content frame starts from clean pixels (D-06), and the once-parked Cases C/D are green alongside the re-pinned D-08/D-10 matrix — full suite 3999 tests green, tsc clean.
- A selected-sequence export of an fx sequence at any inFrame now renders its paint (Pitfall 1 closed: the overlay leg gates on the entry's own globalFrame, never the positional index — the same line repairs the pre-existing content-selected overlay-drop quirk), the FormatSelector info line tells the truth for fx actives (D-09), and playback activation on paint frames is pinned as deliberate D-08-consistent behavior (Pitfall 3) — TDD RED→GREEN honored, 41 tests green across the three files, tsc clean.
- Phase 52.3 proven on the real surface: all four automated gates green at HEAD 6f38f92e (suite 4002 passed, tsc clean, cargo clean, chunk 1,336.25 kB under the 1340 kB budget) and all seven native UAT rows pass — the §7-pair full range, fresh paint-only exports in both orientations, the mixed tail-hold, selected-sequence-only with the D-09 truthful info line, the transparent-fond ghost check, and the playback activation callout — with the user additionally exercising multiple export formats, resolutions, and 0.5x/1x/2x scales, all fine. Paint export ships end-to-end; Phase 53 is unblocked.
- Seeded drawBristleFootprint deposit replaces drawBristleTraces + the 37x fillFlat layering: one tier-threaded routine, live dry-blit display, and exactly one finalize wet deposit (D-07) — package suite and tsc green.
- Poisson-law lane placement with baked body/rim density, clamped low-frequency width gauge and one constant streak alpha now drive drawBristleFootprint — all 8 look-geometry pins plus the 52.4-01 battery green, full package suite (31 files / 228 passed) and tsc green, PIN 0/0b laws untouched.
- computeTierParityMetrics + tierParityPasses pin D-08's three invariants headless, and runTierParityCapture captures the live plane at stroke-first-raster-publication versus the final plane at the finalize transfer — 21/21 metric pins green, full app suite 4343 passed, tsc clean, packages/efx-physic-paint at zero diff.
- Six comment-stripped source-shape gates with proven negative-control teeth make the salt-and-pepper mechanism unable to return (D-11 constant alpha, D-14 no paper read, seeded RNG, no per-pixel pass, D-12 width gauge, deposit-law constants), three legacy pins are rewritten to the width-only/constant-alpha contract with ABA determinism, and the full acceptance battery re-greens at existing bounds with zero production diff.
- Document sound core shipped: singleton `sound` member with .mce reference persistence, closed documentAudio bridge transport with gallery `kind` discriminator, and Studio two-leg playback (Q3 gated main leg + constant ungated clip leg) with the MUST-FIX clip-only prepare gate.
- Atomic 1.0.0 five-surface bump pinned by the releaseContract 11-test oracle, README release refresh, stale v0.9.0 bundle archival, and all six REL-01 spec gates captured fresh and green in 53-GATES.md (ACC-01 evidence complete).
- 42-row interactive UAT worksheet (53-UAT.html) built end-to-end: full spec armature + all carried insertions + 9 sweep-found owed rows, with the owed-UAT sweep outcome recorded in the footer
- Fresh signed/notarized 1.0.0 bundle with inner-binary-mtime freshness proof, then the comprehensive 42-row single signed-artifact pass archived as 53-UAT.md + 53-UAT.json: 36 pass / 6 na / 0 fail, 42/42 verdicts, honest reduced scope and the D-03 material substitution recorded — ACC-02 evidence closed.
- COMPLETE · 2026-10-11
- COMPLETE · 2026-10-11

---

## v0.9.0 PlayScript Workflow, EFX Paint Audio Preview, and macOS Identity (Shipped: 2026-08-21)

**Phases completed:** 12/12 phases (11 phase directories + Phase 39 verified via quick 260804-f2q), 100 plans, 218 tasks

**Key accomplishments:**

- Real EFX Motion Editor release identity shipped: 5 tracked icons regenerated from the approved 794x794 artwork via `pnpm tauri icon`, packaged-icon metadata proven on a fresh unsigned bundle by a D-05 check script reusing release-script logic, and user visual UAT approved across Finder/Dock/Cmd-Tab/DMG.
- Desktop chunk budget pinned at exactly 1100 with resolved-config proof (red at 500 → green at 1100), plus customLogger warning capture and the PhysicsPaintStudio chunk-separation pin in the production build seam.
- D-08 approve-all executed: 4 provably ineffective mixed imports (6 edit sites) converted to static form with preserved call order, 8 deliberate warnings preserved with reasons, and the corrections pinned non-returning by a D-13 subject-path absence assertion in the build seam.
- Locked frame-to-audio truth table with 8 worked offset/trim/slip examples, a RED vitest suite encoding every rule (schema, revision guard, mapping, path-leak), and four user-locked decisions gating the D-04 one-way asset-transport boundary
- One complete monitoring path proven end-to-end in code and tests: the main editor builds a revisioned audioPreview section into the launch payload, Rust passes it through, the child validates/stores it, fetches and decodes track bytes through the efxasset protocol, and plays them at the Paint cursor on Play — with the 41-01 RED suite fully green and the AUDIO-01/D-04 boundaries held by source assertions
- Complete AUDIO-03 sync behavior (silent scrub, loop-wrap re-seek, 40ms-threshold drift corrector, matched-fps note) and the AUDIO-04 push-on-change channel — a main-window signal effect republishes the revisioned audio section on every tracks change, and the child applies newer-only through a single funnel that restarts mid-playback at the current Paint cursor
- First-player-wins doubled-audio arbitration between the main editor and the EFX Paint window — playback-state broadcasts, claim/release events, a suppressed-status note with auto-resume at the live cursor — plus a session-local speaker toggle that silences/resumes monitoring immediately mid-playback and persists nothing
- Release-safe audio monitor lifecycle on EFX Paint close (idempotent stopAll + AudioContext close on both close paths), a D-04-proven single-token connect-src efxasset grant pinned by contract test, and a user-approved 8-step native packaged-app UAT — AUDIO-06 closed and Phase 41 complete
- Static/hold stroke schedule (buildStaticStrokeSchedule/getStaticFrameStrokes) shipped test-first as an additive sibling module in '@efxlab/efx-physic-paint/animation' — every stroke, full point count, every frame — with the progressive module provably byte-untouched.
- Two-mode Play Script generation wired end-to-end test-first: the renderer selects the static/hold schedule by mode and applies the color override post-Motion to paint strokes only, while the controller gains the full session-only option surface — dialog Motion, safe-product Repeat bound, Infinity preserve/restore, loop readout, generation-error lifecycle, and the atomically-composed applied summary that 42-03/42-04 render.
- Two-line read-only Play Script options summary in the Scripts panel (verbatim controller signals, success-only updates) plus a two-mode tooltip, closed by a user-approved native visual UAT of the full phase surface (compact dark modal, live custom color, loop intent, panel summary) on dev and packaged builds.
- Approved playscript-proposal UI adopted: D-16 card grid dialog with a two-state live brush-color control resolving through a confirm-time getBrushColor port snapshot, inline picker fully removed, cycle-only generation and the 42-02 renderer contract byte-preserved
- Loop Clip records persist byte-identically through the four-allowlist gauntlet and join the single canonical revision fingerprint and Undo/Redo snapshot — v0.8.1 documents load unchanged, loop-only edits are revision-visible and undoable
- The physical resolver now derives ONE compact interval record per Loop Clip and answers a lazy per-frame query through the single typed contract real/linked/linked-unresolved/empty — no virtual occurrence is ever materialized, and every consumer guards the union with compile-time exhaustiveness
- The canonical store seams now resolve loops: linked occurrences return the source key's raster under one shared cache identity through getRotoPhysicalRenderSource, unresolved loops surface the typed contract instead of blanking, the end-frame read is loop-aware from the interval derivation, and the bridge commit path is spec-proven to apply records + loopClips atomically under the loopClips-aware revision authority
- Wave 0 hardening specs pinning HOLD-01..04 against shipped Phase 42 machinery — complete-stroke-set materialization, byte-identical held-pose determinism, atomic single-command commits, and one-resolved-raster-per-frame compositing — all green on first run with zero production edits.
- Every existing Roto operation is now loop-safe: source-key deletion, single-key drag, and Force Spacing reject fail-closed with locked copy; rigid whole-cycle drags move original loops while duplicated loops keep their placement; Clear/paint at linked frames materialize local real keys with one-Undo/one-Redo shrink coherence; paste never carries loop identity; and the Play Script confirm path warns `This operation will shorten {N} linked loop(s), starting at frame {F}.` from the shared derivation before committing
- The Play Script dialog now opens in loop-edit mode (Repeat + Infinity + resolver-derived Requested/Effective readout, `Update loop` / `Edit source cycle…`) and source-edit mode (prefilled full form, shared-count notice, `Regenerate source cycle`), every loop operation — Update, Unlink, Duplicate, Repair, Relink, and apply-time Link/Create — rides the ONE staged atomic commit with proven Undo→Redo coherence in both directions, and the capsule badge click reaches loop-edit mode through a typed parent→child bridge message whether the Studio is open or closed
- The main-editor timeline now renders the complete Loop Clip filmstrip capsule — source-cycle thumbnails, zoom-adaptive ghost cells/hatched band, compact math badge, truncation diagonal, and zero-effective anchor flag — as a pure canvas view of the 43-02 resolver derivation, with the main-editor parent-end seam (D-25) closed for both capsule extents and the loop-aware display end frame
- Loop Clip capsules now behave as first-class timeline objects with six hit regions, keyboard focus, exact pinned tooltips, additive Studio link badges, and retry-safe mutations executed exactly once by the canonical Physics Paint Studio controller
- The D-28 split policy is live on the shared typed contract: PNG export fails fast with the locked actionable error before any frame renders when a Loop Clip cannot resolve; preview/playback paint a marked, visible 'loop-placeholder' frame that never blocks and never persists; and a valid loop exports exactly what preview resolves — proven per frame across six parity scenarios through the single canonical store seam
- The sole corrected Phase 43 native checkpoint passed in the user-run development app and unsigned packaged app, and the user explicitly approved the complete phase.
- Loop Clip ownership moved back into Physics Paint Studio through the integrated rail and contextual Scripts inspector, while the Motion Editor retained only passive interval paint.
- The final Loop Clip authoring surface is the integrated rail, styled tooltip, contextual Scripts inspector, and existing Studio-local Edit dialog; the proposed dedicated actions popover is explicitly superseded.
- The Motion Editor now retains only passive Loop Clip interval paint and contains no Loop Clip-specific input, tooltip, focus, selection, navigation, Edit, or mutation route.
- Rejected rich timeline and separate-lane code was deleted, and Physics Paint Studio no longer mounts specialized Loop Clip child listeners.
- Specialized public Loop Clip transport is gone, generic Physics Paint transport remains intact, and the final correction state passes every automated gate.
- A frozen stable-key incoming-break collection now survives strict persistence, canonical revision, parent bridge acceptance, and atomic store installation without allowing malformed or stale proposals to mutate state.
- A stable-key incoming-break projection now powers one fail-closed atomic empty-segment insert, exact lifecycle behavior across physical key edits, and immutable store cache invalidation.
- Stable-key incoming break ownership now persists, passes independent parent validation, settles or rolls back with the complete Roto document, and replays with its key through one Undo/Redo command.
- One existing Insert action now derives its context with Preact Signals, creates a truly blank stable-key segment at empty cursors, and publishes every visible result only after exact parent acceptance.
- Accepted stable break ownership now appears as an exact predecessor-aware description and a compact non-interactive segment cut inside the existing Physics Paint cell geometry.
- Complete regression evidence plus a deterministic close/reopen consumer-boundary fix culminated in stable-session native approval of intentional gaps, local interpolation segments, persistence, scripts, and atomic history.
- Complete Physics Paint sidecar generations now publish through one macOS directory exchange, preserving the prior canonical cache on every pre-publication failure and treating old-generation cleanup as non-authoritative.
- Closed ordinary Roto edit authorization with canonical JSON serialization and deterministic reuse of the sole physical mapping resolver
- Exact stable-key authorization now travels unchanged from every ordinary Roto action through the acknowledged coordinator into the strict parent apply payload
- Every ordinary Roto physical edit is now independently recomputed from parent-authoritative state and must match the complete canonical document before any mutation or replay authorization
- Physics Paint Undo/Redo now requires exact same-authority accepted-command evidence and complete live before/after snapshots while preserving bounded Preact Signals-backed history
- Integrated Plan 07-11 authority and cache-publication checks plus current repository-wide Vitest, typecheck, production build, and whitespace evidence, with native approval preserved unchanged
- Passing Group lifecycle, explicit-range, and six-field participation contracts establish the test-only authority map for the later canonical production cutover.
- Passing source-sharing, exact-frame copy-on-write, atomic rejection, and canonical lease fixtures define the complete Wave 0 safety boundary for later Group production cutover.
- Bidirectional retained-Action recovery contracts, committed-only frontend settlement ledgers, and a machine-validated 41-row frozen-session native acceptance checklist
- Frozen exact-frame Group Paint copy-on-write proposals now cross a parent-authoritative leased publication path with token-checked replacement, exact-once version/history settlement, and atomic rejection
- Lifecycle-complete finite Groups now remain strict and revisioned across canonical parsing, closed transport, sidecar persistence, save/reopen hydration, and exact-once store replacement
- Pure Group lifecycle proposals now preserve immutable cycle phase and complete-document ownership, while the parent bridge independently validates exact leased replacements and the single physical history ledger restores every lifecycle field.
- Exact-frame Group Paint now isolates repeated occurrences through leased copy-on-write, reunites deleted range gaps only after parent acceptance, and publishes one reversible cache/canvas/history outcome.
- Keyboard and visible Delete now share one Group-aware classifier and accessible choice dialog, while one-frame and whole-Group removal settle atomically through the canonical lease with exact reversible history.
- Modified attached Groups now disclose and atomically restore exact saved-Action output through under-lease stale revalidation, true ordered-cycle sharing, synchronized cleanup, and the approved floating G3a confirmation.
- Crash-recoverable Rust Action transactions with closed prepare authority, synced tombstone commits, recovery-gated scans, and cleanup-only idempotent acknowledgement
- Closed TypeScript validators and six correlation-safe Tauri wrappers now expose Rust-owned forward, Undo, Redo, recovery, acknowledge, retained-history, and protected-release states without adding a frontend publication path.
- Lease-protected referenced Action deletion now waits for durable Rust commit, settles one exact local event, and recovers incomplete transactions before Studio/library availability.
- The Actions panel now discloses exact referenced-Group consequences before deletion and remains accepted-only, mutation-gated, diagnostic-safe, and focus-stable throughout durable settlement and recovery.
- The Physics Paint workflow now projects exact Group/Action lifecycle copy onto explicit fragment rails with shared logical selection, passive synchronization dots, linked mode halos, and unchanged strip geometry.
- The Physics Paint Studio now connects stable Groups to their source Actions, paints passive linked Group halos, and provides deterministic non-wrapping linked navigation while preserving explicit operation scope and cursor authority.
- frameMap, Studio preview/playback, and export now resolve one canonical accepted Group lifecycle, including exact overrides, fragmented gaps, immutable phase, detached output, regeneration, and fail-fast unavailable-source handling.
- Phase 43.2 is approved on frozen candidate `2cd4c033`. Full automated gates exit 0 and every mandatory native UAT row carries PASS/APPROVED evidence; the ordinary-key delete guard is user-approved and not reopened.
- Store-authoritative physical-operation leases now exclude competing publication, survive accepted settlement, transfer to recovery ownership, and reactively gate the complete Physics Paint mutation surface.
- Exact retained Action bytes now survive acknowledge, drive durable Undo/Redo authority changes, and release only through owner-bound restart-safe history lifecycle receipts.
- Referenced Action deletion now occupies one immutable history entry whose Undo, Redo, and retained-artifact cleanup are durably correlated through Rust before any local pointer or visible state publication.
- Canonical Group selection now clears ordinary key authority before activation, while a same-layer regression proves stale Delete rejection remains atomic and the corrected Delete Group succeeds without restart or coordinator guard relaxation.
- Authorized Group-scoped Key Spacing now rebuilds complete Repeat 3 lifecycle authority from mapped source timing, preserving stable Group identity and placement through aligned range, rail, coordinator, and history paths.
- Supported finite pre-43.2 Groups now authenticate against their exact historical fingerprint before lifecycle hydration, while changed content retaining the old revision fails closed.
- Passive Action linkage now colors only the existing 3px Motion or Static Group Rail segment, eliminating the 12px target halo while preserving selected orange operation scope and the accepted selection lifecycle.
- Mandatory cursor-aware physical-document transport, lifecycle-complete finite Repeat updates, and direct selection-scoped Group deletion now pass the complete automated gate on frozen implementation `2418ed6c`
- move-group physical-edit intent with strict parser/serializer round-trip, source-attached rigid resolver branch, break-aware prepare/commit publication pair, and a rail drag session hook with paint-only mode-colored ghost
- Pure clamp authority against every D-08 collision boundary with clamp-and-commit, a duplicated shared-source placement-only branch, and 43.1-semantic stable-key-owned break derivation for every vacated or newly opened interval
- Clamped ghost with the red blocked-edge bar, 43.2-identical roto-fill-empty gap preview, locked rejection/acceptance status copy through a single mapper, busy gating, and D-17 post-commit stability
- Regression boundary proven (green gates + three non-modification proofs against 38cf2448), native UAT approved from a frozen-code session, rightward-ghost defect fixed in-phase (constant-width ghost), and the Infinity repeat-resolution failure documented as pre-existing transferred baseline debt with a separate debug.
- Pure Key Rail derivation plus a strict, fail-closed Scissor path from guarded Preact toolbar activation through canonical stable-key break ownership
- A node-testable Preact Key Rail drag state machine with 4px activation, pointer capture, Escape cancellation, click suppression, and injected presentation-only ghost/publication ports.
- Strict Key Rail move/delete transport plus one shared collision clamp, rigid stable-ID translation, and persistent-gap break normalization.
- Exact derived-rail Delete routing with stale-selection defense and one live Preact Signal scope label shared by the visible control's accessible name and tooltip.
- Break-aware immutable Key Rail drag publications now commit exactly once through the coordinator and emit locked moved, gap, or no-space copy.
- Derived ordinary-key segments now render as interactive gray Key Rails with immutable drag previews and mutually exclusive, fail-closed Studio selection.
- Motion Rail and Static Rail now form one coherent shared-Rail vocabulary across labels, accessibility, drag, and deletion feedback, with legacy-copy residue classified and locked Phase 43–43.3 authorities proven byte-clean.
- push-rails intent resolved end-to-end through the pure Roto physical resolver: shared directional set/straddle authority, exported pure push clamp, and 43.1-conformant complete break collection — fail-closed on straddle, boundary, and malformed input
- Non-modal ToolCase toolbox popover with the Interpolation and Key Spacing groups relocated byte-identically into a liquid-glass panel, a live Blend-state badge on the Tools button, and aria-modal-scoped keyboard routing that keeps Delete/Cmd+Z/Escape working while the popover is open
- prepareRotoPush + commitRotoPush + mapRotoPushProductReason delivered: a frozen break-aware publication pair with stale-authority fail-closed commit, the locked push copy family, and one-Undo/one-Redo push history (PUSH-06) proven through the resolver
- usePhysicsPaintPushDrag delivered: a node-testable armed push gesture session with injected ports, 4px horizontal threshold, clamp-and-prepare preview-is-the-commit pipeline, and a fully proven fail-safe matrix — sub-threshold click passthrough (D-09), all cancel vectors, rejection routing, commit-failure focus restore, and once-only click suppression — with direct-drag hooks byte-untouched (PUSH-08)
- Fully interactive Push Right / Push Left armed tools in the freed toolbar space: session-only armed lifecycle with all disarm rules (Select All, lock transition, Escape layering), hover pre-highlight + pivot tick and straddle preflight from the shared resolver derivation, clamped ghost/gap/blocked-edge drag preview paint with live readout, and a real atomic push commit through the wired resolver/coordinator/history ports — with direct Group/Key Rail drag byte-untouched (PUSH-08) and the strip geometry unchanged at 161px
- Session-only multi-rail selection SET as a new explicit selection scope: a pure fail-closed reducer with plain/toggle/range/union gestures over one canonical cross-type ordering, Studio session signals, orange set paint with the anchor tick, the single deterministic set-copy mapper, and the D-06 post-acceptance aftermath carrier
- The batch Move commit authority: exported pure set-derivation + clamp for the explicit rail set, the 'move-rails' intent branch with rigid one-unit translation, set-level clamp/reject, the generalized straddle guard (D-10), 43.3/43.4 break travel (D-11), and fail-closed validation — joined end-to-end through the transport types and the coordinator authorization switch
- The batch Move Rails gesture end-to-end: a port-injected pointer-session hook (template: usePhysicsPaintKeyRailDrag) driving per-member ghost/gap/blocked-edge preview paint, committing the retained clamped publication through the Plan 02 `move-rails` resolver intent as one atomic history command, with the locked live readout, rejection, zero-delta, and Escape-cancel discipline, and the D-06 set aftermath (stay-selected after commit; exact set restore on Undo/Redo via the Plan 01 side-channel)
- Delete Rails end-to-end: one atomic, direct (no-modal), mixed-set deletion with per-type semantics — ONE shared pure proposer composing 43.2 Group delete + Key Rail record removal + 43.4 break normalization, parent-side recompute-and-exact-match validation with distinct error strings, one activation-time classifier shared by keyboard and the visible control, and complete Undo/Redo restoration of the document AND the exact pre-delete selection set
- Key Spacing on a rail set end-to-end: a new 'spacing-on-set' resolver intent with per-rail fixed first-key anchors and hard-wall collisions (all-or-nothing, D-25), the scope-aware ToolCase popover section with one D-27 scope line (D-26), and the locked M5 copy — while the no-set path stays byte-identical to 43.5
- Solo playback end-to-end: a session-only presentation arm that filters the cached-playback frame enumeration to the selected rails' content within their effective frame range — with the strip toggle button, persistent capsule line, and layered exit discipline — while the stopped canvas, preview, export, document, and history stay byte-untouched
- Delete Rails, Move Rails, and Key Spacing on a rail set now record one undoable/redoable physical history command each — the three batch kinds join the ordinary allowlist, closing the silent-drop root cause behind G-43.6-3/4/6/8 (undo/redo part)
- Pure seedRailSetSelection bridge carrying a plain-selected rail into the rail-set anchor on the first modifier gesture, plus synchronous Loop Clip modifier-click commit closing the 250ms Delete-swallow window
- Solo strip button now renders the 43.5 armed orange tint (base-class fix), and the solo playback window is gated on the armed signal so a plain rail selection no longer restricts playback.
- Cross-type rail-set seeding and gesture-aware double-click gating close the last two 43.6 verification gaps: plain-selected rails are carried into sets across rail types, and in-window modifier clicks commit membership synchronously instead of opening the editor.
- Plain Loop Rail click now disarms an armed Solo before the single-rail selection moves, closing the last rail-selection change path that skipped the D-14 exit discipline (REVIEW-WR-01, 43.6-VERIFICATION.md score 8/9 → closed)
- Closed the G-43.6-2 PRIMARY defect: the bridge's delete-rails before snapshot now records the true pre-operation selection from the current document instead of the POST-delete proposal selection, so one Undo restores every rail/key/break AND the exact pre-delete selection set through the real applyPhysicPaintPayload.
- Wired the orphaned releasePhysicalEditRecoveryLease as a best-effort self-heal at the top of executePhysicalEdit, so a stale recovery lease from a failed deferred publication never blocks every later edit until app relaunch.
- Five-surface 0.9.0 version bump (atomic), stale v0.8.1 bundle archival, and all six REL-01 gates green in locked D-03 order with recorded per-gate exit-status evidence
- User-run credentialed v0.9.0 release (RELEASE PASS, notarization Accepted, stapler PASS) and comprehensive signed packaged-app UAT — all 17 spec steps pass in the packaged app, including the Phase 43 signed-artifact boundary, with the two spec divergences recorded, not fixed
- v0.9.0 published as GitHub Latest: draft release created with the DMG, downloaded-artifact verification PASS on a separate download (REL-03), normal install/launch confirmed without Gatekeeper bypass, all 15 stop conditions recorded NOT ACTIVE (D-07), then `gh release edit` published as Latest with the DMG attached and v0.8.1 superseded

**Closeout type:** override_closeout — Known verification overrides: 171 newly acknowledged, 0 carried forward from a prior close (see STATE.md Deferred Items); Phase 39 verified via quick task 260804-f2q (no phase directory) per the passed milestone audit (12/12 phases)
**Timeline:** 2026-08-04 → 2026-08-21 (17 days) | **Commits:** 962 (git range 1efe7b34 → HEAD) | **Files changed:** 929 (+207,015 / −13,064)
**Requirements:** 38/38 satisfied | **Audit:** passed (12/12 phases, integration PASS, E2E flows PASS, Nyquist fully compliant)

---

## v0.8.0 Standalone Physics Paint (Shipped: 2026-08-01)

**Phases completed:** 21 phases (34, 35, 36, 36.1-36.15, 37, 38, 38.1), 170 plans
**Closeout type:** override_closeout — Known verification overrides: 103 open artifacts acknowledged (see STATE.md Deferred Items); 8 phases verified via Phase 36 parent rollup / supersession instead of individual VERIFICATION.md
**Timeline:** 2026-06-08 → 2026-08-01 (54 days) | **Commits:** 1,347 (git range 05944dac → 02fcac7b) | **Files changed:** 2,094 (+363,768 / -152,899)
**Requirements:** 56/56 satisfied | **Audit:** tech_debt (9/9 integration, 6/6 E2E flows, zero blockers)

**Delivered:** `packages/efx-physic-paint` is proven as a standalone interactive physics paint app/window with a deterministic physical-frame Roto timeline, multi-select group operations, Roto Script Play fusion, a durable script library, and render-path performance — with Tauri-native frame sync to the editor timeline.

**Key accomplishments:**

1. Standalone `efx-physic-paint` package proven as an interactive physics paint app/window — independent of editor integration, with a standalone demo shell and full interactive controls
2. Complete Physics Paint Roto system: durable cache core, cell semantics, explicit close behavior, automatic live pixel caching, cached real-key repaint, and cached playback
3. Deterministic physical-frame Roto timeline: canonical model with stable keyIds, integer-gap interpolation, dynamic spacing, and final Pencil-spec UI integration (guarded action row, styled tooltips)
4. Roto Script Play fusion — Play Paint algorithm moved into Roto SCRIPTS, retiring the separate Play workflow; durable script library with JSON presets and WebP thumbnails
5. Multi-select and group operations: group drag, group delete, scoped Force Spacing, group Copy/Paste/Cut — resolved through a single finalizeProposal authority
6. Studio render-path performance: structural/frame-split signal graph making navigation-frame writes O(find) with zero projection rebuilds, plus automatic live pixel caching
7. Tauri-native frame sync (G-01 closure): `physic-paint:seek-frame` listen branch with regression coverage and approved native Tauri UAT

**Plus 20 completed quick tasks**, including automatic live pixel caching (260714-ail), per-brush 10-level Undo/Redo (260715-j3q), Copy/Apply Script (260715-kgf), durable script library (260716-dby), Play fusion (260717-m9k), single-key drag (260718-m2f), Cut tool (260731-9l0), Apple signing preparation (260730-mn0), and the G-01 Tauri frame-sync closure (260801-azb).

**Known gaps / tech debt (audit-accepted):**

- Phase 36.2 intentionally FAILED/SUPERSEDED; Phase 36.6 superseded by quick 260714-ail (automatic live pixel caching)
- Deterministic physical-resolver regression coverage authorized as follow-up test plan (36.14)
- Advisory code-review findings CR-01/CR-02, WR-01..04 routed to follow-up quick (36.14)
- Legacy source/display model still feeds useRotoTimelineActions.getModel (inert dual-model seam); legacy optional fallbacks in rotoOnionPreview/applyCanvas/deleteRotoFrame
- Integration advisories: I-01 dead playScriptMarkers field, I-02 misleading physicPaintPlayScriptBridge.test.ts filename, I-03 dev-only `*` targetOrigin fallback
- Roto cache footprint measurement/compression deferred (PNG alpha encoding exists)
- macOS Developer ID credentialed signed release intentionally deferred post-close (prep complete; docs/macos-signed-release.md)
- 10 phases carry draft Nyquist VALIDATION.md status (coverage TODO, not compliance failure); 11 compliant

Full summary: `.planning/reports/MILESTONE_SUMMARY-v0.8.0.md` | Audit: `.planning/milestones/v0.8.0-MILESTONE-AUDIT.md`

---
## v0.7.0 Monorepo & Paint Enhancements (Shipped: 2026-04-05)

**Phases:** 2 completed (26, 33) + 6 failed/abandoned (27-32) | **Plans:** 23 | **Tasks:** 40
**Lines of code:** 40,014 TypeScript (+40,609 / -1,950 net, 459 files changed)
**Timeline:** 3 days (2026-04-03 → 2026-04-05) | **Commits:** 138
**Git range:** `docs: start milestone v0.7.0` → `feat: v0.7.0 Monorepo & Paint Enhancements` | **Tag:** v0.7.0

**Delivered:** Converted to pnpm monorepo with app/ + packages/efx-physic-paint/, and overhauled the paint engine with a 3-mode system (flat/FX/physical-placeholder), inline 4-mode color picker with swatches, FX stroke wireframe overlay, stroke draw-reveal animation, circle cursor overlay, and brush persistence. Phases 27-32 (engine adapter approach) were abandoned — efx-physic-paint deferred to v0.8.0 as a standalone window.

**Key accomplishments:**

1. pnpm monorepo scaffold: Application/ → app/ with git history preserved, workspace root lockfile, efx-physic-paint as `packages/efx-physic-paint/` workspace package
2. Paint undo/redo overhaul: _notifyVisualChange + FX cache invalidation fixes all rendering bugs; immediate FX brush drawing without pointer movement required
3. 3-mode paint system (flat/FX/physical-placeholder) with per-frame mode exclusivity, conversion dialogs, and transparent flat background
4. Inline 4-mode color picker (Box/TSL/RVB/CMYK) with HEX input, recent colors, and favorite swatches persisted via LazyStore; canvas-adjacent 260px panel
5. FX stroke wireframe overlay: dashed path + bounding box for selected strokes with bbox-only hit testing
6. Stroke draw-reveal animation: speed-based point distribution across frame range with inverse distance weighting and atomic single-Cmd+Z undo

**Known Gaps (requirements not completed):**

- MONO-05: `pnpm tauri build` not verified post-monorepo (dev server confirmed working)
- ENGN-01 through ENGN-06: Engine headless API — deferred to v0.8.0
- ECUR-01, 05, 06, 08, 11, 12: Minor UX improvements — deferred to v0.8.0
- PAINT-01 through PAINT-12: Physics paint tools — deferred to v0.8.0
- NCAP-01 through NCAP-03: New paint capabilities — deferred to v0.8.0
- PERS-01 through PERS-03: Persistence/compatibility for new engine — deferred to v0.8.0

**Technical debt carried forward:**

- S key shortcut lacks isPaintEditMode() guard (low severity, flagged since v0.6.0)
- Coalescing API still partially wired (carried from v0.1.0)
- canUndo/canRedo signals unused for button state (carried from v0.1.0)
- 2 medium-severity export edge cases (carried from v0.2.0)

**Archives:** `milestones/v0.7.0-ROADMAP.md`, `milestones/v0.7.0-REQUIREMENTS.md`

---

## v0.6.0 Various Enhancements (Shipped: 2026-04-03)

**Phases:** 4 (Phases 22-25) | **Plans:** 14 | **Tasks:** 28
**Lines of code:** 40,688 TypeScript (+15,167 / -827 net)
**Timeline:** 8 days (2026-03-26 → 2026-04-03) | **Commits:** 107
**Git range:** `feat(22-01)` → `feat(25-03)` | **Tag:** v0.6.0

**Delivered:** Stroke management with drag-reorder, visibility toggles, and multi-select; bezier path editing with fit-curve conversion and interactive anchor/handle manipulation; Alt+drag duplicate and non-uniform scale transforms; paint panel reorganization and UX polish across paint and motion workflows.

**Key accomplishments:**

1. Paint store stabilization: fixed moveElements* bugs, added _notifyVisualChange helper, snapshot-based undo/redo for all transform gestures (move, rotate, scale)
2. Alt+drag duplicate for all paint element types and non-uniform edge-handle scale with 4 circular midpoint handles — both with single-entry undo/redo
3. StrokeList panel with SortableJS drag reorder, visibility toggles, delete, multi-select (Cmd+click/Shift+click), and bidirectional canvas-list selection sync
4. Bezier path editing: fit-curve freehand-to-bezier conversion, interactive anchor/handle dragging, add/delete control points, pen tool overlay with progressive simplification
5. Paint properties panel reorganized with 2-col grid layouts, auto-flatten on exit paint mode, and isolation-scoped layer creation
6. Motion path sub-frame dot density fix (4x denser dots for short sequences)

**Technical debt carried forward:**

- S key shortcut lacks isPaintEditMode() guard (low severity)
- Coalescing API still partially wired (carried from v0.1.0)
- canUndo/canRedo signals unused for button state (carried from v0.1.0)
- 2 medium-severity export edge cases (carried from v0.2.0)

**Archives:** `milestones/v0.6.0-ROADMAP.md`, `milestones/v0.6.0-REQUIREMENTS.md`, `milestones/v0.6.0-MILESTONE-AUDIT.md`

---

## v0.5.0 Motion Blur & Paint Styles (Shipped: 2026-03-26)

**Phases completed:** 2 phases, 8 plans, 15 tasks

**Key accomplishments:**

- Extended PaintStroke with fxState field, added per-frame FX cache to paintStore, and renderFrameFx() to brushP5Adapter for Kubelka-Munk spectral batch rendering
- renderPaintFrameWithBg() with solid background fill, frame-level FX cache compositing via drawImage, and PAINT BACKGROUND color picker in PaintProperties
- Select tool with hit testing, per-frame FX application via renderFrameFx for spectral mixing, sequence overlay toggle, and previewRenderer wired to renderPaintFrameWithBg
- flattenFrame/unflattenFrame methods with per-frame cache rendering via renderFrameFx, persistence fxState round-trip with cache regeneration on load, and Flatten Frame button in select mode
- MotionBlurSettings type, reactive store with peek() accessors, WebGL2 GLSL directional blur shader, and velocity computation engine with 17 unit tests
- Per-layer GLSL motion blur wired into PreviewRenderer with VelocityCache seek invalidation, plus toolbar toggle button with shutter angle slider and quality tier popover
- Combined GLSL velocity blur + sub-frame accumulation export pipeline with Motion Blur dialog section and .mce v15 persistence
- Keyboard shortcut 'M' toggles motion blur with paint-mode guard; 27 unit tests pass covering store signals, shutter angle clamping, VelocityCache seek invalidation, and isStationary boundary cases

---

## v0.4.0 Canvas & Paint (Shipped: 2026-03-25)

**Phases:** 2 (Phases 18-19) | **Plans:** 9 | **Tasks:** 19
**Lines of code:** 34,067 (31,814 TypeScript + 2,253 Rust)
**Timeline:** 2 days (2026-03-24 → 2026-03-25) | **Commits:** 75
**Quick tasks:** 1 inline fix (tablet pen support)

**Delivered:** After Effects-style canvas motion path with interactive keyframe markers, and a complete frame-by-frame paint/rotopaint layer with perfect-freehand brush engine, 7 drawing tools, onion skinning, flood fill, and sidecar JSON persistence.

**Key accomplishments:**

1. After Effects-style canvas motion path with dotted trail, keyframe circle markers, drag-to-reposition interaction, auto-seek, and undo-coalesced position editing
2. Unified keyframe upsert routing for sidebar and canvas drag edits, closing the real-time preview gap for keyframed layers
3. Frame-by-frame paint/rotopaint layer with perfect-freehand brush engine, eraser, line, rect, ellipse, eyedropper, and flood fill tools
4. Paint layer rendering integrated into PreviewRenderer compositing loop with blend modes, opacity, and export pipeline passthrough
5. Onion skinning overlay for rotoscoping workflow with configurable frame range and opacity falloff via offscreen canvas compositing
6. Sidecar JSON persistence for paint frames with project format v14, Tauri FS read/write, and Rust paint/ directory creation
7. Tablet pen support with pressure sensitivity, tilt modulation, coalesced pointer events, and backward-compatible stroke defaults

**Technical debt carried forward:**

- Coalescing API partially resolved (motion path drag uses it) but still unwired in most UI (carried from v0.1.0)
- canUndo/canRedo signals unused for button state (carried from v0.1.0)
- 2 medium-severity export edge cases (content-overlay preload, FX generator frame offset) (carried from v0.2.0)
- 3 pre-existing audioWaveform test failures (unrelated to v0.4.0 work)

**Archives:** `milestones/v0.4.0-ROADMAP.md`

---

## v0.3.0 Audio & Polish (Shipped: 2026-03-24)

**Phases:** 8 (Phases 15-17, 15.1-15.4, 17.1) | **Plans:** 29 | **Tasks:** 63
**Lines of code:** 31,522 (29,037 TypeScript + 2,157 Rust + 328 CSS)
**Timeline:** 5 days (2026-03-20 → 2026-03-24) | **Commits:** ~327
**Quick tasks:** 7 inline fixes

**Delivered:** Audio import with waveform visualization and synced playback, media in-use tracking with cascade removal, solid/transparent key entries with gradient fills, GLSL shader effects (17 Shadertoy + 18 GL transitions), audio export with BPM beat sync, and a streamlined 2-panel adaptive sidebar.

**Key accomplishments:**

1. Audio import with waveform visualization, synced playback, volume/fade controls, timeline interactions (click, drag, trim, slip, reorder, resize), and .mce v8-v9 persistence
2. Media in-use tracking with color-coded badges, portal-based usage popovers, and cascade asset removal with composite undo across sequenceStore/audioStore/imageStore
3. Solid/transparent key entries with split add button, inline color picker, timeline/canvas/export rendering, cross-dissolve blending, and .mce v10 persistence
4. GLSL shader system: WebGL2 runtime with 17 Shadertoy-ported effects, ShaderBrowser with animated previews, parameter controls, and keyframe animation support
5. GL transitions: 18 curated gl-transitions.com shaders, dual-texture WebGL2 pipeline, TransitionProperties sidebar, teal timeline overlays, and .mce v11 persistence
6. Audio export with OfflineAudioContext pre-render, FFmpeg muxing, BPM detection via onset autocorrelation, beat markers, snap-to-beat, auto-arrange strategies, and .mce v12 persistence
7. Sidebar enhancements: collapsible key photos, global solo mode (S key), gradient fills (linear/radial/conic) with draggable stops, and .mce v13 persistence
8. Adaptive 2-panel sidebar with sequence/layer view switching, Layers icon with green count badge, back navigation, and 3-to-2 panel flex migration

**Technical debt carried forward:**

- Coalescing API still unwired in UI (carried from v0.1.0)
- canUndo/canRedo signals unused for button state (carried from v0.1.0)
- 2 medium-severity export edge cases (content-overlay preload, FX generator frame offset) (carried from v0.2.0)
- GLSL/GLT requirements not formally tracked in REQUIREMENTS.md (phases inserted urgently)

**Archives:** `milestones/v0.3.0-ROADMAP.md`, `milestones/v0.3.0-REQUIREMENTS.md`

---

## v0.2.0 Pipeline Complete (Shipped: 2026-03-21)

**Phases:** 23 (Phases 8-14, 12.1-12.15) | **Plans:** 66 | **Tasks:** 128
**Lines of code:** 20,428 (18,110 TypeScript + 2,020 Rust + 298 CSS)
**Timeline:** 18 days (2026-03-03 → 2026-03-21) | **Commits:** 847
**Quick tasks:** 44 inline fixes

**Delivered:** Complete stop-motion-to-cinema pipeline with keyframe animation, GPU blur, content overlay layers, fade/cross-dissolve transitions, PNG sequence + video export (ProRes/H.264/AV1), and a full sidebar redesign with 14 UX refinement sub-phases.

**Key accomplishments:**

1. Per-layer keyframe animation with polynomial cubic easing, timeline diamond markers, interpolation-aware icons, and 14 decimal sub-phases of UX refinement (sidebar redesign, auto-seek, quick keys, shortcuts overlay, vertical scroll, auto-selection, GPU blur, fullscreen, content overlays, linear timeline, buttons, sequence isolation)
2. PNG sequence + video export (ProRes/H.264/AV1) with FFmpeg auto-provisioning, resolution multipliers, progress tracking, metadata sidecars, and native notifications
3. GPU-accelerated WebGL2 two-pass separable Gaussian blur replacing dual CPU algorithms with constant-cost rendering
4. Content overlay layers (static image, image sequence, video) as timeline-level sequences with full property controls and keyframe support
5. Fade/cross-dissolve transitions with opacity/solid-color modes, DaVinci Resolve-style timeline overlays, and configurable interpolation
6. Complete sidebar redesign: 3 resizable sub-windows, inline key photos, keyframe navigation bar, inline interpolation controls, and 21 CSS variables across 3 theme variants
7. 3-level UI theme system (dark/medium/light) with CSS variable architecture and persistent preference
8. Full-speed playback mode (Shift+Space) and fullscreen canvas (Cmd+Shift+F) with letterboxed preview

**Technical debt carried forward:**

- 4 phases missing VERIFICATION.md (10, 12.1, 12.1.1, 12.4) — all features functional
- 2 medium-severity export edge cases (content-overlay preload, FX generator frame offset)
- 5 phases missing Nyquist VALIDATION.md (8, 12, 12.8, 12.14, 13)
- Coalescing API still unwired in UI (carried from v0.1.0)

**Archives:** `milestones/v0.2.0-ROADMAP.md`, `milestones/v0.2.0-MILESTONE-AUDIT.md`
**Phases:** `milestones/v0.2.0-phases/` (Phases 8-14, 12.1-12.15)

---

## v0.1.0 (Shipped: 2026-03-11)

**Phases:** 8 (Phases 1-4, 3.1, 5-7) | **Plans:** 36 | **Requirements:** 76
**Lines of code:** 10,159 (8,753 TypeScript + 1,352 Rust + 54 CSS)
**Timeline:** 10 days (2026-03-02 → 2026-03-11) | **Commits:** 284
**Git range:** `feat(01-01)` → `feat(quick-11)` | **Tag:** v0.1.0

**Delivered:** Complete stop-motion editor with multi-layer compositing, cinematic FX effects, undo/redo, keyboard shortcuts, and project management — from Tauri scaffold through production-ready editing.

**Key accomplishments:**

1. Tauri 2.0 + Preact + Motion Canvas + Tailwind CSS v4 foundation with 6 reactive signal stores and dark theme editor UI
2. Rust image pipeline with drag-and-drop import, thumbnail generation, and LRU memory management
3. Project management (.mce format v4) with auto-save, recent projects, unsaved-changes guard
4. Canvas-based timeline with virtualized rendering, playhead scrubbing, zoom, and real-time preview playback
5. Undo/redo command pattern engine (100+ levels) with keyboard shortcuts (JKL shuttle, Space, Cmd+Z/S/N/O)
6. Multi-layer compositing: static image, image sequence, and video layers with blend modes, opacity, transforms, drag-reorder
7. Cinematic FX effects: film grain, vignette, color grade, dirt/scratches, light leaks as FX sequences with timeline range bars
8. 11 quick-task bug fixes and UI polish iterations

**Technical debt carried forward:**

- Coalescing API (startCoalescing/stopCoalescing) unwired in UI
- canUndo/canRedo signals unused for button state
- 07-11 (Add FX button to timeline) listed but never needed

**Archives:** `milestones/v0.1.0-ROADMAP.md`, `milestones/v0.1.0-REQUIREMENTS.md`, `milestones/v0.1.0-MILESTONE-AUDIT.md`
**Phases:** `milestones/v0.1.0-phases/` (Phases 1-4, 3.1, 5-7)

---
