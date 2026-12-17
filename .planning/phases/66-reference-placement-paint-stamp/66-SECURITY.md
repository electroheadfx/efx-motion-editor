---
phase: "66"
slug: "reference-placement-paint-stamp"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-16"
---

# Phase 66 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| reference source bytes, dimensions and transform -> key raster composite | untrusted source dimensions, alpha and opacity feed the compositor and offscreen canvas allocation (T-66-01, T-66-02) | RGBA byte buffers, source dims, opacity |
| dialog Paint intent -> Studio key write | a click or shortcut against stale state can target the wrong key or overwrite a concurrently changed key unless the handler re-reads the live cell and CAS-checks contentRevision (T-66-03) | keyId, canonical content revision, WebP raster bytes |
| live Studio state -> dialog Paint availability | stale or wrongly computed availability could offer Paint against an empty, hidden, zero-opacity or playing state (T-66-04) | cell kind, visibility, opacity, playback, lock state |
| dialog submit path -> Studio paint handler | UI state is not a security boundary; the handler must re-validate at call time (T-66-05) | Paint intent |
| scripted key Paint -> script purge and durable-base deletion | a partial or mis-ordered purge corrupts script/base parity for subsequent strokes (T-66-06) | aquarelle script ledger, durable base, key payload |
| dialog confirmation -> Studio paint handler | a stale or bypassed confirmation could target the wrong key or clear a script without consent (T-66-07) | confirmation target keyId |
| paint path -> brush/tip/engine pipeline | the stamp must stay a pure raster composite and never touch tip or engine code (T-66-08) | (module import boundary) |
| reference source dimensions/transform -> ghost canvas draw | an independent mapping or sampler in the ghost would drift from the stamp and break preview = render (T-66-09) | placement geometry, prefiltered sampler |
| launch context / track state -> async Paint handler | awaits let the launch, track or key change between validation and commit; identity-based staleness checks fail open or abort wrongly (T-66-10, T-66-12) | launch layerId/operationId/startFrame, active track id, real cell keyId |
| flush commit -> key snapshot | composing from a pre-flush snapshot overwrites flushed pixels or drops pending live pixels (T-66-10) | post-flush render source, key bytes, canonical revision |
| script purge -> post-purge failure copy and durable-base state | a purge that really ran must never be reported as "nothing changed", and durable bases must not be destroyed before the write commits (T-66-11) | paintPhase, durable-base markers, key payload |
| error surface -> capsule state | a thrown refusal message swallowed by a catch-all hides the real reason and leaves stale error state (T-66-11, T-66-13) | error message, capsule state |
| decoded source cache -> Paint availability | availability claiming ready before the shared decode resolves invites a doomed first click (T-66-14) | decoded image cache state |
| availability flips -> open scripted-key confirmation | a confirmation opened under enabled availability must not stay actionable when Paint becomes disabled (T-66-15) | Paint availability, confirmation latch |
| availability UI state -> handler call-time guards | the button state is a reflection only; the handler still validates at call time | Paint intent |
| shared decode cache -> Paint availability | a failed or pending decode must be reported honestly and must never re-arm a decode from a reactive read (T-66-16, T-66-17) | decoded image cache state, availability status |
| render body -> store decode path | a render-body getDecodedImage calls the async decode and bumps physicPaintVersion, so a failed decode loops (T-66-16) | (module call boundary) |
| key-scoped purge -> shared frame serial counter | deleting the counter while same-frame other-key strokes survive breaks the never-reused serial contract (T-66-18) | frame serial counters |
| frame-level script ownership -> key-scoped scripted branch and purge | frame-only ownership lets another key's same-frame strokes claim this key is scripted, disagreeing with the key-scoped purge (T-66-19) | aquarelle script ledger, keyId |
| async Paint awaits -> script ownership | a stroke recorded during decode/encode IPC awaits can turn a scriptless key scripted after the pre-flush snapshot (T-66-20) | script ownership snapshot, keyId |
| package installs -> build | no new dependency may enter the tree without legitimacy verification (T-66-SC) | package/lockfile diffs |

---

## Threat Register

Executed register: 8 plans (66-01…66-08), 20 numbered `T-66-xx` rows plus `T-66-SC` — all `mitigate`, all CLOSED. Verified at ASVS level 1 against the implementation (gap-closure plans 66-05/66-06 rows T-66-10…T-66-15 re-audited 2026-12-16; gap-closure plans 66-07/66-08 rows T-66-16…T-66-20 audited 2026-12-17).

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-66-01 | Tampering | composeStampPixels and drawReferencePlacement in app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts | medium | mitigate | Buffer lengths validated before indexing (`physicsPaintReferenceStamp.ts:104` throws on mismatch); opacity clamped to [0,1] with non-finite -> 0 (`:107-109`); draw clamped to key canvas bounds (`:175`); pure tests cover mismatched lengths, invalid dims, opacity 0 and transparent texels | closed |
| T-66-02 | Denial of Service | prefilter offscreen canvas allocation from hostile source dimensions | medium | mitigate | `selectReferencePrefilterSize` (`physicsPaintReferenceStamp.ts:54-72`) never upsizes, caps at source dimensions, non-finite/non-positive -> 1x1 (`:66`), floors positive ints; stamp layer canvas is the key's resolution; decoded source rides the existing store decode cache | closed |
| T-66-03 | Tampering | Studio reference Paint handler key write target | high | mitigate | Handler re-reads the live current real cell and keyId at call time, snapshots the canonical content revision via `getRotoPhysicalContentRevision` (`PhysicsPaintStudio.tsx:11064`), validates keyId + `expectedContentRevision` after the async decode/encode (`:11131-11137`), writes through `upsertCachedFrame(..., keyId, expectedContentRevision, trackId)` (`:11141`), in-flight guard set `:11069` and reset in `finally` (`:11152`) | closed |
| T-66-04 | Tampering | resolveReferencePaintPresentation and Studio availability wiring | high | mitigate | Pure ordered resolver `referencePaintPresentation.ts:48` returns the first locked disabled reason; Studio feeds it live state (`PhysicsPaintStudio.tsx:12940`); dialog binds the native disabled attribute + title; resolver tests cover every reason, precedence and the enabled state | closed |
| T-66-05 | Spoofing | dialog Paint submit path (click and Cmd/Ctrl+Enter) | medium | mitigate | Click and shortcut share the same `paintDisabled` gate (`PhysicsPaintPhotoReferenceDialog.tsx:180,196,217`); the Studio handler keeps its own call-time fail-closed re-validation (`PhysicsPaintStudio.tsx:11017-11040`) | closed |
| T-66-06 | Tampering | scripted-key purge ordering in PhysicsPaintStudio.tsx reference-paint handler | high | mitigate | Rasterize-then-stamp ordering: flush (`flushAquarellePixels`), retained-raster check, preview reload, `purgeAquarelleFrameScript` (0 = stale writes nothing), durable-base delete for the owned keyId (`:11121`), fresh post-purge canonical revision (`:11123-11128`) before the CAS write (`:11141`); ordering and failure-message pins in PhysicsPaintStudio.test.ts | closed |
| T-66-07 | Spoofing | scripted-key Paint confirmation and target identity | medium | mitigate | Confirmation opens only from a gated Paint click or Cmd/Ctrl+Enter when `paintScripted` is true (`PhysicsPaintPhotoReferenceDialog.tsx:91,123`); Cancel first and focused (`:82,114`); Cmd/Ctrl+Enter ignored while open (`:217`); confirmation resets when `paintScripted` flips or the target keyId changes (`:123-126`); Studio handler re-reads the live cell/keyId at call time | closed |
| T-66-08 | Tampering | paint path crossing into brush, tip or engine modules | medium | mitigate | `physicsPaintReferenceStampContract.test.ts` enforces the import allowlist (`:24`) and scans the Studio reference-paint handler region for forbidden tip/brush/dab/deposit/watercolor identifiers (`:46-66`) while requiring the named compositor and encoder calls | closed |
| T-66-09 | Tampering | drawReferenceGhost in PhysicsPaintReferenceGhost.ts | medium | mitigate | Hand-rolled transform removed; placement via `resolveReferenceDrawPlacement` (`PhysicsPaintReferenceGhost.ts:83`), draw via the shared prefiltered sampler `drawReferencePlacement` (`:91`); parity tests prove preview = render | closed |
| T-66-10 | Tampering | referencePaintImplRef handler async validation and snapshot in app/src/components/physic-paint/PhysicsPaintStudio.tsx | high | mitigate | Semantic `stillValid()` (`:11099`) compares live launch layerId/operationId/startFrame, the real cell keyId and `getRotoPhysicalContentRevision`; `stillOnTrack()` (`:11040`) guards `studioActiveTrackId()` and `aquarelleSessionTrackIdRef`; `flushAquarellePixels` runs before the post-flush key snapshot; `stillValid` re-checked after flush, after decode, after encode and before the CAS write (`:11109,:11114,:11132,:11160,:11181`); source pins in PhysicsPaintStudio.test.ts 66-05 describe | closed |
| T-66-11 | Tampering | post-purge failure state and copy in the reference-paint handler | high | mitigate | `paintPhase` (`:11024` — 'pre-flush' | 'flushed' | 'purged') drives phase-specific failure copy; after the purge every failing arm reports 'The script was cleared but the key could not be painted.' (`:11173,:11189,:11198,:11217`); durable-base markers are deleted only after a committed upsertCachedFrame (`:11204-11205`); the catch reports a thrown non-empty error message verbatim (`:11212-11213`) | closed |
| T-66-12 | Tampering | script purge cross-key scope in app/src/components/physic-paint/view/aquarelleRecordState.ts | high | mitigate | `purgeAquarelleFrameScript(frame, keyId?)` (`:2933`) reads the anchor map `aquarelleStrokeKeyIds` (`:2941`) and skips events anchored to a DIFFERENT keyId; the handler passes the current keyId; `stillOnTrack()` guards track switches; unit tests in aquarelleRecordState.purge.test.ts prove anchored-to-another-key events survive while same-key and unanchored events are removed | closed |
| T-66-13 | Spoofing | success capsule state and impossible launch guard | low | mitigate | Success path resets `setLastError(null)`, `setApplyMessage('')`, `setApplyStatus('idle')` before `publishOperationResult('Painted to key')` (`:11208-11211`); the launch-null early return is replaced by `const launch = launchContextRef.current!;` with an invariant comment (`:11033`); source pins in PhysicsPaintStudio.test.ts assert both | closed |
| T-66-14 | Spoofing | resolveReferencePaintPresentation in app/src/components/physic-paint/view/referencePaintPresentation.ts and the Studio availability block | medium | mitigate | `referenceDecoded` is a required input (`:22`); the decode check runs right after sourceMissing and before the cell checks with the exported `REFERENCE_DECODE_REASON` (`:34,:55`); Studio derives `referencePaintSourceMissing` and `referencePaintReferenceDecoded` from one `referencePaintSourceVerdict` read (`PhysicsPaintStudio.tsx:12994-13000`) and adds `referencePaintReferenceDecoded` to the memo deps (`:13045`); precedence-pair tests pin the order | closed |
| T-66-15 | Tampering | scripted-key Paint confirmation in app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx | medium | mitigate | `confirmationOpen` requires `!paintDisabled` (`:92-95`); the reset effect closes the latch when `paintDisabled` becomes true (`:125-129`); `confirmPaint` early-returns when disabled (`:188`); the confirm button carries `disabled={paintDisabled}` (`:267`); runtime and source pins cover the close, non-resurrection and re-open behavior | closed |
| T-66-16 | Denial of Service | `_compositorDecode` / `getDecodedImageStatus` in app/src/stores/physicPaintStore.ts and the availability decode probe in app/src/components/physic-paint/PhysicsPaintStudio.tsx | high | mitigate | Failed decode tokens latch in `_compositorDecodeFailed` (`physicPaintStore.ts:644`); `_compositorDecode` returns null before any decode kick (`:1775`) and adds the token in its catch (`:1791`); `getDecodedImageStatus` is a pure ready/pending/failed read (`:4227-4230`); `registerReferenceSourceImage` clears the previous token's latch (`:767`); `reset()` clears it and guards on its size (`:4792`); the Studio calls `getDecodedImage` only inside the gated leaf useEffect (`PhysicsPaintStudio.tsx:13050-13067`, gate `referenceDialogOpen.value && referencePaintVisibleInStudio`) with an idempotent probe write; behavioral tests pin the single decode after failure and the source pins assert exactly one `getDecodedImage(` call inside the effect | closed |
| T-66-17 | Spoofing | `resolveReferencePaintPresentation` and the availability reason strings in app/src/components/physic-paint/view/referencePaintPresentation.ts | medium | mitigate | Tri-state `referenceDecodeStatus` input (`referencePaintPresentation.ts:22,32`); `failed` returns the exported `REFERENCE_DECODE_FAILED_REASON` (`:37,58`); pending returns `REFERENCE_DECODE_REASON` (`:59`); both ordered after sourceMissing and before the cell checks; precedence-pair tests pin both reasons against neighbouring checks | closed |
| T-66-18 | Tampering | `purgeAquarelleFrameScript` in app/src/components/physic-paint/view/aquarelleRecordState.ts | medium | mitigate | `aquarelleFrameSerialCounters.delete(frame)` runs only when no same-frame non-Dry survivor remains (`aquarelleRecordState.ts:2965`, guarded by `hasSameFrameSurvivors`); the survivor-serial test records key-b then key-a, purges key-a and asserts the survivor serial is untouched and the next stroke continues above it | closed |
| T-66-19 | Spoofing | `resolveFrameScriptOwner` in app/src/components/physic-paint/view/frameScriptOwnership.ts and `hasAquarelleScriptForKey` in app/src/components/physic-paint/view/aquarelleRecordState.ts | medium | mitigate | `hasAquarelleScriptForKey(playFrame, keyId)` (`aquarelleRecordState.ts:3572`) is true only for a non-deleted same-frame stroke unanchored or anchored to keyId; `resolveFrameScriptOwner` delegates to it (`frameScriptOwnership.ts:47`); tests prove anchored-other-key returns null while unanchored legacy strokes still own any real key | closed |
| T-66-20 | Tampering | Paint handler post-encode ownership re-check in app/src/components/physic-paint/PhysicsPaintStudio.tsx | medium | mitigate | `postEncodeScripted` is computed after the post-encode `stillValid` guard and compared against the pre-flush scripted snapshot before the scripted branch and payload (`PhysicsPaintStudio.tsx:11152-11153`); a mismatch reports "The key's script changed — nothing changed." and returns before any purge, CAS write or durable-base delete; source pins assert the declaration, guard, ordering and the subsumed pre-purge check's absence | closed |
| T-66-SC | Tampering | npm/pip/cargo installs | high | mitigate | No `package.json`, lockfile, `Cargo.toml` or `Cargo.lock` changed across `2cdb10e97..HEAD` — this phase added no dependency | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

*Accepted risks do not resurface in future audit runs.*

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-16 | 10 | 10 | 0 | gsd-secure-phase (ASVS L1, grep-depth; register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-16

## Security Audit 2026-12-16

| Metric | Count |
|---|---|
| Threats found | 16 |
| Closed | 16 |
| Open | 0 |

## Security Audit 2026-12-17

| Metric | Count |
|---|---|
| Threats found | 21 |
| Closed | 21 |
| Open | 0 |
