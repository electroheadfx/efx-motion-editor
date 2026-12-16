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
| package installs -> build | no new dependency may enter the tree without legitimacy verification (T-66-SC) | package/lockfile diffs |

---

## Threat Register

Executed register: 4 plans (66-01…66-04), 9 numbered `T-66-xx` rows plus `T-66-SC` — all `mitigate`, all CLOSED. Verified at ASVS level 1 against the implementation.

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
