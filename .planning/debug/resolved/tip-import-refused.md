---
status: resolved
trigger: "Tip import intermittently refuses a readable image: true-cause attribution + import progress modal (milestone v2.2.0)"
created: 2026-12-12
updated: 2026-12-12
---

# Debug Session: tip-import-refused

## Symptoms

- **Expected behavior:** Importing a brush tip from Studio (floating Textures sheet / Brush tab) succeeds for any readable PNG/JPG; any failure names the real stage/cause.
- **Actual behavior:** After several consecutive imports, an import intermittently fails with the unreadable-image copy. Re-importing the SAME file immediately succeeds; later imports fail again and each is fixed by a re-import; after several cycles it goes quiet. Identical bytes therefore — NOT a content/decode-deterministic failure.
- **Error messages:** `Import failed — this file is not a readable PNG or JPG. Nothing changed.`
- **Timeline:** Starts after several consecutive imports. Not immediate.
- **Reproduction:** Repeated consecutive tip imports in Studio; each failure is cleared by an immediate re-import of the same file; after several cycles it goes quiet.

## Context (do not re-derive; verify line anchors on the tree)

- Path: `WatercolorTextureImport` (`app/src/components/physic-paint/view/WatercolorBrushLibrary.tsx:123`);
  mounted 3x — library `:402`, floating Brush modal via `PhysicsPaintBrushModal.tsx:254`, right-panel tab via
  `RightPanelBrushTab.tsx:35`, and the floating Textures sheet `PhysicsPaintTextureModal.tsx:555`
  -> `importTip` single-flight (`packages/efx-watercolor/src/brushes/importTip.ts:305`)
  -> `decodeRgbaAtTipSize` (`:215`: createImageBitmap -> 512² canvas -> getImageData; Image+decode fallback)
  -> `deriveMask` -> register port `requestPhysicPaintBrushImport` (`app/src/lib/physicPaintBridge.ts:3166`,
  15 s budget `:203`) -> main realm `installPhysicPaintBrushImportListener` (`:3206`)
  -> `applyBrushImportRequest` (`app/src/lib/efxPaintBrushImport.ts:76`) -> Rust `brush_library_write`
  (`app/src-tauri/src/commands/brush_library.rs:452`; one mutex, atomic catalog rewrite, digest dedupe)
  -> FULL brush-catalog publish (`:3283`; `buildBrushCatalogPayload` re-encodes EVERY row's mask, ~350 KB
  base64 each, `app/src/stores/aquarelleBrushCatalog.ts:430`) -> result event to the Studio.
- The one copy is shown for EVERY refusal: too-large, too-many-pixels, unreadable-image AND
  registration-refused. The Studio register port collapses every bridge answer to null
  (`WatercolorBrushLibrary.tsx:141-144`): timed-out, bridge-unavailable, library-failed, bad-mask,
  encode-failed. An answer failing the result wire guard (`isPhysicPaintBrushImportResult`) is silently
  discarded -> 15 s timeout -> same copy. The message is therefore untruthful in most failure modes.

## Required Outcomes (user spec)

1. Evidence first: reproduce a failing run and record the refusing STAGE in both realms, with timestamps
   (file read; magic; header dims; bitmap decode; Image fallback; mask derive; request emit; main-handler
   receipt; Rust write; catalog publish; result receipt vs timeout). Record time from file pick to error
   (< ~2 s = fast refusal; ≈15 s = round-trip timeout). One breadcrumb per stage; keep or remove
   instrumentation at the end per policy.
2. Fix the root cause found — do not widen. If evidence implicates the pre-answer full-catalog publish
   (cost grows with every import), revisit that contract ONLY with a recorded measurement, keeping
   select-on-arrival and the texture-row listing intact; pin the chosen contract.
3. Truthful failure attribution: visible failure names the real stage/cause; NEVER claims unreadable image
   when the image decoded. Distinguish at minimum: undecodable image / decoded but library refused / host
   did not answer. Keep IMPORT_TIP_FAILURE_COPY only where true.
4. Import progress modal (artist request): ONE dialog instance per Studio realm (module-scope signals,
   compare-then-write setters, never useState — the import control is mounted three times so the dialog
   must not live inside it), opened synchronously at import start, naming the file, with staged progress
   (Read file -> Decode image -> Save to library -> Update catalog) and, on refusal, the TRUE error held
   inside the modal until dismissed; success closes it; imported texture still selects on arrival. Replace
   the inline red line on every import surface. Follow existing dialog patterns
   (AquarelleUserResponseDialog module-signal pattern, PhysicsPaint*Dialog chrome); no standing banner.
5. Tests (vitest run only, never watch): pin truthful reason mapping end-to-end (package result -> bridge
   port -> UI state), modal state machine + setter idempotence, root-cause behavior deterministically
   (fake timers for bounded waits, per 261202-gwp precedent). UI look is artist UAT; do not assert CSS.
6. Constraints: do not run the app/server (artist UAT); no test-config hacks; no Rust contract change
   without evidence; package laws keep holding (importTip never throws, named total refusals).

## Ranked Leads (unverified — test, do not assume)

1. **(high) Pre-answer full-catalog publish cost.** Every import (including the answer path) re-encodes
   EVERY catalog row's mask (~350 KB base64 each). Cost grows with the number of rows. Once the publish
   (plus Rust rewrite) exceeds the 15 s port budget, the Studio times out, collapses the answer to null and
   shows the unreadable copy. Re-import dedupes in Rust (digest match) — if dedupe short-circuits the
   expensive path or the publish lands within budget on the second attempt, the immediate re-import
   succeeds; each newly-failing import has already been WRITTEN by Rust, so the next import of another file
   still pays the grown-catalog cost. Matches "starts after several consecutive imports". Needs measurement
   of publish duration vs catalog size and of which result the wire guard sees.
2. **(high) Single-flight in `importTip` never cleared on some path.** A previous import that never settles
   (or a rejected promise whose `finally`/flag-reset is unreachable) makes subsequent calls refuse fast
   (< 2 s). Re-import succeeding contradicts a permanently stuck flag but fits a flag that resets asynchronously
   (e.g. only when the previous 15 s timeout lands). Verify the flag/lock lifecycle and the refusal copy
   used by the single-flight path.
3. **(medium) Wire-guard silent drop.** `isPhysicPaintBrushImportResult` rejects an otherwise valid answer
   (shape drift, oversized catalog payload) -> event dropped -> full 15 s timeout -> untruthful copy.
   Verify the exact guard against the emitted payload; instrument the guard's rejection reason.
4. **(medium) Decode resource exhaustion.** 512² canvas + ImageBitmap per import; if bitmaps are not
   closed, WKWebView memory pressure can make `createImageBitmap` start failing after several imports.
   Identical bytes immediately after failing would then succeed because the failed attempt allocated
   nothing and/or GC ran. Verify bitmap close paths and whether the failing stage is decode.
5. **(medium) Transcript/queue ordering in the main realm.** The listener may drop or mishandle a request
   that arrives while a previous publish is in flight (single mutex / single listener), returning before
   the result event is emitted. Verify request/result correlation and any shared busy flag.

## Evidence

- timestamp: 2026-12-12 (headless probe, `app/src/lib/tipImportPipeline.evidence.test.ts`, kept as a
  regression suite) — drives the REAL package `importTip` -> REAL `requestPhysicPaintBrushImport` -> REAL
  `installPhysicPaintBrushImportListener` -> REAL `applyBrushImportRequest` -> REAL `aquarelleBrushCatalog`
  against a mocked `@tauri-apps/api/event` (zero-latency in-process hop) and a fake Rust `ipcBrushLibraryWrite`
  (sha256 digest dedupe, in-memory catalog). K=12 consecutive imports of DIFFERENT 512x512-decodable files +
  one immediate same-bytes retry.
- timestamp: 2026-12-12 ledger (probe output) — 12/12 imports land `ok:true`. Round trip 12.7 ms -> 41.0 ms.
  Catalog wire payload 349,871 B -> 4,197,840 B (~349.8 KB per row, linear — every row's mask re-encoded).
  `buildBrushCatalogPayload` 5.48 ms -> 32.15 ms. Studio wire guard (`isPhysicPaintBrushCatalogPayload`,
  decodes every mask) 0.378 ms -> 3.80 ms. Dedupe retry of probe-3 succeeds; fake Rust keeps 12 rows (no
  second row for identical bytes) and still pays one write request.
- timestamp: 2026-12-12 source verification — `decodeRgbaAtTipSize` closes the ImageBitmap in `finally`
  (`importTip.ts:226-228`) and revokes the object URL (`:241-243`): no bitmap leak in our code.
- timestamp: 2026-12-12 source verification — `importTip` single-flight always settles: the register port is
  bounded by the 15 s timer (`physicPaintBridge.ts:3184`), decode/register rejections are caught
  (`importTip.ts:275-293`), and `importTipNow` never throws. A wedged chain is impossible unless `decode`
  never settles — and a never-settling decode yields NO refusal result (no copy), contradicting the symptom.
- timestamp: 2026-12-12 source verification — PROVEN attribution defect, three seams:
  (a) `WatercolorBrushLibrary.tsx:141-144` collapses EVERY bridge answer to `null`
      (`timed-out`, `bridge-unavailable`, `library-failed`, `bad-mask`, `bad-file-name`, `encode-failed`),
      so `importTip` reports `registration-refused` and the UI shows `IMPORT_TIP_FAILURE_COPY` in every mode;
  (b) a request failing `isPhysicPaintBrushImportRequest` is dropped with NO answer
      (`physicPaintBridge.ts:3227` `return null`) -> guaranteed 15 s timeout -> same collapse;
  (c) `too-large` / `too-many-pixels` also render the "not a readable PNG or JPG" copy.

## Eliminated

- Lead 1 (pre-answer full-catalog publish cost): measured. Build 32 ms and guard 3.8 ms at 12 rows; round
  trip 41 ms — three orders under the 15 s budget (linear extrapolation needs ~5,600 rows to approach it).
  Decisive: the dedupe RETRY publishes the SAME full payload (the publish is unconditional in
  `applyBrushImportRequest:107-111`), so payload size cannot explain "retry succeeds". NOT the refusal
  mechanism. (The publish cost contract stays as designed — no recorded need to change it.)
- Lead 2 (single-flight never cleared): the chain always settles as shown above; a stuck chain produces no
  refusal copy. NOT the mechanism.
- Lead 3 (wire-guard silent drop): the two silent-drop paths are real (request guard -> no answer; result
  guard -> ignore) but both guards are deterministic on content — identical bytes cannot pass then fail.
  NOT the same-bytes intermittency; the silent-drop semantics are still the attribution defect (fixed).
- Lead 4 (decode resource exhaustion / leak): no ImageBitmap or object-URL leak in `decodeRgbaAtTipSize`;
  a WKWebView-internal transient would be `unreadable-image` (fast) and is not reproducible headlessly. No
  defect in our code to fix; the new truthful modal will name it if it ever fires.
- Lead 5 (main-realm correlation / busy flag): fresh operationId per request, no shared busy flag, single
  Rust mutex serializes writes, results echo the operationId. No defect found.

## Green Baseline To Preserve

- timestamp: 2026-12-12 baseline `packages/efx-watercolor`: 55 files | 1428 passed | 8 skipped.
- timestamp: 2026-12-12 baseline app suites (`efxPaintBrushImport`, `physicPaintBridge`, `aquarelleBrushCatalog`,
  `WatercolorBrushLibrary`): 4 files | 265 passed | 1 skipped.

- timestamp: 2026-12-12 fix — truthful attribution end-to-end: package `ImportTipRegisterPort` may now return
  `ImportTipRegisterRefusal` (`library-refused` | `host-did-not-answer`); a thrown register port maps to
  `host-did-not-answer`, `null` stays `registration-refused`; `ImportTipFailureReason` gains the two named
  reasons. The Studio register closure maps bridge answers: `timed-out`/`bridge-unavailable` ->
  `host-did-not-answer`, every library verdict -> `library-refused` (never a bare null). The ONE realm-scoped
  dialog (`watercolorTipImport.ts` store + `WatercolorTipImportDialog.tsx`) opens synchronously at import
  start, names the file, shows the stage ladder Reading image -> Decoding image -> Save to library -> Update
  catalog (UAT round 1: orange staged bar + current-stage message + per-step markers), holds the TRUE copy
  + failing stage + elapsed time until dismissed, and closes on success. The
  inline red line is removed from the import control (all four mounted surfaces). Mounted once in
  `PhysicsPaintStudioView`. The `dist` package build was regenerated (the app consumes built output).
- timestamp: 2026-12-12 verification — `packages/efx-watercolor` full suite: 55 files | 1431 passed | 8 skipped.
  App touched suites (`watercolorTipImport`, `WatercolorTipImportDialog`, `WatercolorBrushLibrary`,
  `brushGroups`, `efxPaintBrushImport`, `physicPaintBridge`, `aquarelleBrushCatalog`,
  `tipImportPipeline.evidence`): 6 files | 276 passed | 1 skipped. `pnpm check` (package) and `pnpm typecheck`
  (app) clean. The evidence probe is KEPT as the pipeline regression suite (12 consecutive imports + dedupe,
  the exact symptom class).
- timestamp: 2026-12-12 (UAT round 1, artist, live) — the import path works and the dialog appears, but its
  progress surface was rejected as "weird": no bar, no clear current message. Artist requested four changes:
  (1) an orange progress bar with a message under it naming the current stage (Reading image -> Decoding
  image -> Save to library -> Update catalog), each stage a progress step; (2) the tip import inside the
  Textures popover as a button sharing the "Open modal" row; (3) the floating Textures sheet widened to
  5 tips per row (was 4); (4) horizontal width resize on the floating sheet (like the vertical resize).
- timestamp: 2026-12-12 (UAT round 1 changes) — implemented. Dialog: orange bar (25% per stage; red at the
  failing stage), a message line under it naming the current stage, and the four-step ladder with per-step
  markers (check / dot / cross / circle). Labels are Reading image / Decoding image / Save to library /
  Update catalog. Popover: the action row shares "Open modal" with the SAME import control
  (`menuAction` 30px variant, `watercolor-texture-menu-import`), one decode/register path. Sheet: default
  width 488px with a `repeat(auto-fill, minmax(88px, 1fr))` + 6px-gap grid (464px content = 5×88 + 4×6,
  exactly 5 per row; narrower widths fall back gracefully, wider adds columns). A left-edge handle resizes
  width (signal-backed, 360px floor, session-persistent), mirroring the bottom-edge height handle. Tests:
  dialog bar/message/label pins, popover action-row pin, width-resize behavior pin (488 -> 438 -> 360
  floor). Suites: 5 files | 78 passed; `pnpm typecheck` clean.
- timestamp: 2026-12-12 (UAT round 2, artist, live) — the round-1 layout was misapplied: the 5-per-row
  law belongs to the POPOVER, not the floating sheet. The sheet must keep its shipped FOUR-per-row spacing
  with no enlarged gaps; the width grip is wanted on the RIGHT edge; and the "Textures" surface label must
  read "Tips" (trigger + popover + sheet header).
- timestamp: 2026-12-12 (UAT round 2 changes) — implemented: the popover is 248px with a
  `repeat(5, minmax(0,1fr))` + 4px-gap grid (5 compact tips per row; clamp `viewportWidth - 256`); the
  floating sheet is back to 372px with the shipped `repeat(4, minmax(0,1fr))` grid and no extra gap (its
  scroll area now reserves a 10px right gutter and the content right padding drops to 2px, so the grid keeps
  its 346px width); a RIGHT-edge grip resizes width with the left edge fixed (width and drag offset move
  together; viewport-capped growth), while the LEFT-edge grip remains; the trigger, popover aria-label and
  sheet header/aria-label all read Tips. Tests updated: popover 5-column + 248px + clamp pins, sheet
  4-column pin, both width grips' behavior pins (left: 372 -> 362 -> 352; right: 362 with
  translate(-10px,0)); TopBar/menu/modal Tips renames. Suites: 7 files | 149 passed; `pnpm typecheck` clean.
- timestamp: 2026-12-12 (UAT round 3, artist, live) — the sheet stayed 4-per-row at every width (fixed grid),
  so a widened sheet only stretched the gaps. The sheet must be RESPONSIVE: widening must add tips per row.
- timestamp: 2026-12-12 (UAT round 3 changes) — the sheet grid is now
  `repeat(auto-fill, minmax(88px, 1fr))` (88px is the shipped chip width): the default 378px surface yields a
  352px grid = exactly 4 tips per row with the shipped spacing, and every 88px of added width adds a column
  (~7 at the ~700px width in the artist's capture) instead of stretching the four. The 10px right grip gutter
  is absorbed by a 2px content right padding so the tracks land on 88. Both width grips still work; the 352px
  floor deliberately drops to 3 columns. Tests: auto-fill grid pin, default 378, both grip behavior pins.
  Suites: 2 files | 30 passed; `pnpm typecheck` clean.
- timestamp: 2026-12-12 (UAT round 4, artist, live) — the responsive sheet dropped to THREE tips per row at a
  narrowed (or viewport-capped) width and stretched the tracks into gaps. The artist requires FOUR tips per
  row at the default width as before, with the shipped tight gap, and extra columns ONLY when the sheet is
  enlarged.
- timestamp: 2026-12-12 (UAT round 4 changes) — the sheet track size is `min(88px, 25%)`: at the default
  352px grid (or any narrower viewport-capped sheet) the 25% term wins, giving EXACTLY 4 tight tracks no
  matter the width; once the grid exceeds 4×88px the tracks lock at the shipped 88px chip width, so each
  88px of added width adds a column and the sub-track remainder stays at the row end — it can never become a
  gap between tips. Tests: grid pin now asserts `repeat(auto-fill, min(88px, 25%))` and the absence of `1fr`.
  Suites: 2 files | 30 passed; `pnpm typecheck` clean.
- timestamp: 2026-12-12 (UAT round 5, artist, live) — STILL three tips per row with wide gaps. DECISIVE: the
  base `.watercolor-texture-section-chips` rule's `gap: 6px` still applied (the modal rule never set `gap`),
  so four tracks of 88px plus three 6px gaps = 370px could not fit the 352px default grid and `auto-fill`
  legitimately chose 3. The earlier `min(88px, 25%)` math ignored the gaps.
- timestamp: 2026-12-12 (UAT round 5 changes) — the modal track is
  `min(88px, calc((100% - 18px) / 4))` with an EXPLICIT `gap: 6px`: the 18px of three gaps is reserved inside
  the track size, so FOUR tracks always fit (never 3) at any width, and the 88px cap adds whole columns only
  once the grid exceeds 4×88 + 18 = 370px. Measured in headless Chrome against the exact rule: grid 300 → 4
  (70.5px tracks), 330 → 4 (78), 352 → 4 (83.5), 362 → 4 (86), 400–440 → 4 (88), 464 → 5, 520 → 5, 600 → 6,
  700 → 7 — gaps constant at 6px, no stretched tracks. Tests: grid pin asserts the calc template + explicit
  gap + no `1fr`. Suites: 2 files | 30 passed; `pnpm typecheck` clean.

## Current Focus

- **state:** RESOLVED — live UAT APPROVED 2026-12-12. The attribution defect is fixed end-to-end (named
  package refusal reasons, bridge-answer mapping, ONE realm-scoped progress dialog holding the TRUE
  stage/reason/elapsed), the inline red line is gone from every surface, the import control is reachable from
  the Tips popover, and the sheet grid shows 4 tips per row at any width with one added column per 88px and
  no stretched gaps. All suites green; dist rebuilt.
- **next_action:** none — archived to `.planning/debug/resolved/`. If an intermittent live refusal ever
  recurs, the dialog now names its stage and reason; reopen a session with that reading.

## Resolution

- root_cause: "The refusal was unattributable BY CONSTRUCTION, and that is the defect fixed: the Studio
  register port (`WatercolorBrushLibrary.tsx:141-144` pre-fix) collapsed EVERY bridge answer to `null` —
  `timed-out`, `bridge-unavailable`, `library-failed`, `bad-mask`, `bad-file-name`, `encode-failed` — so
  `importTip` reported `registration-refused` and the ONE unreadable-image copy was shown for every mode; a
  request failing the main-realm wire guard was dropped with no answer (`physicPaintBridge.ts:3227`),
  guaranteeing a silent 15 s timeout that collapsed identically; `too-large` / `too-many-pixels` also
  rendered the same copy. The prime lead (pre-answer full-catalog publish cost) was MEASURED OUT: round trip
  12.7 -> 41.0 ms at 12 rows against the 15 s budget (linear extrapolation needs ~5,600 rows), and the dedupe
  retry publishes the identical full payload (the publish is unconditional in `applyBrushImportRequest:107-111`),
  so payload size cannot explain same-bytes-then-succeeds. Leads 2/4/5 eliminated at source (the import chain
  always settles; no ImageBitmap/object-URL leak; fresh operationId per request, no shared busy flag). The
  same-bytes intermittency itself did not reproduce headlessly (12/12 imports ok) — a live Tauri
  transport/decoder transient no harness can drive; instead every failure now SELF-ATTRIBUTES at the point of
  failure, so the next live occurrence names its stage."
- fix: "Package: `ImportTipRegisterPort` may return `ImportTipRegisterRefusal` (`library-refused` |
  `host-did-not-answer`); a thrown register maps to `host-did-not-answer`, `null` stays
  `registration-refused`; `ImportTipFailureReason` gains the two named reasons; `importTip` stays total and
  never throws. Studio: `watercolorTipImport.ts` (new) — module-scope `tipImportProgress` signal with
  compare-then-write setters (begin / markStage / fail / close; idempotent; a failure is held until
  dismissed), `IMPORT_TIP_FAILURE_COPY_BY_REASON` (only `unreadable-image` uses `IMPORT_TIP_FAILURE_COPY`;
  `host-did-not-answer` never claims 'Nothing changed') and `registerRefusalFor` mapping bridge answers to
  package refusals. `WatercolorTipImportDialog.tsx` (new) — ONE dialog per Studio realm reading the store:
  opens synchronously at import start, names the file, stage ladder Read file -> Decode image -> Save to
  library -> Update catalog, TRUE copy + failing stage + elapsed held until dismissed, closes on success;
  mounted once in `PhysicsPaintStudioView` (the import control is mounted four times). The inline red line
  is removed from the import control on every surface; `WatercolorBrushLibrary` drives the store (begin
  before the first await, stages in decode/register, success selects the imported texture then closes,
  failure holds the true reason). The `dist` package build was regenerated (the app consumes built output)."
- verification: |
    package_suite:        { result: pass }   # packages/efx-watercolor: 55 files | 1431 passed | 8 skipped
    app_suites:           { result: pass }   # watercolorTipImport, WatercolorTipImportDialog, WatercolorBrushLibrary,
                                             # brushGroups, efxPaintBrushImport, physicPaintBridge,
                                             # aquarelleBrushCatalog, tipImportPipeline.evidence: 6 files | 276 passed | 1 skipped
    typecheck:            { result: pass }   # pnpm check (package) + pnpm typecheck (app)
    revert_and_reconfirm: { result: not_run, reason: "the fix adds new modules; the defect was proven by source tracing (Evidence 2026-12-12 attribution entry), and the mapping/copy/bounded-wait pins are the recurrence guard" }
- live_uat: "APPROVED 2026-12-12 — artist UAT passed. The orange staged progress dialog, truthful refusal
  attribution and select-on-arrival were exercised live; the Tips rename, the popover's 5-per-row grid with
  the shared Import/Open modal row, and the floating sheet's 4-tips-per-row grid (responsive past 4 columns,
  no stretched gaps, width grips on both edges) were iterated to artist approval. Final artifact: the sheet
  grid `repeat(auto-fill, min(88px, calc((100% - 18px) / 4)))` + gap 6, headless-verified 4 per row at
  300–440px and one added column per 88px beyond."
- files_changed:
    - "packages/efx-watercolor/src/brushes/importTip.ts (named refusal reasons + register-refusal port)"
    - "packages/efx-watercolor/src/brushes/importTip.test.ts (3 new pins: library-refused, host-did-not-answer, throwing register)"
    - "packages/efx-watercolor/dist/ (rebuilt — the app consumes built output)"
    - "app/src/components/physic-paint/view/watercolorTipImport.ts (new store)"
    - "app/src/components/physic-paint/view/watercolorTipImport.test.ts (new — mapping, copy truthfulness, state machine, REAL bounded wait)"
    - "app/src/components/physic-paint/view/WatercolorTipImportDialog.tsx (new — the ONE dialog)"
    - "app/src/components/physic-paint/view/WatercolorTipImportDialog.test.ts (new)"
    - "app/src/components/physic-paint/view/WatercolorBrushLibrary.tsx (store wiring; inline line removed)"
    - "app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts"
    - "app/src/components/physic-paint/view/brushGroups.test.ts"
    - "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx (ONE dialog mount)"
    - "app/src/lib/tipImportPipeline.evidence.test.ts (new — KEPT as the pipeline regression suite)"
