---
phase: "67"
slug: "decal-relief-paper-grain"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-19"
---

# Phase 67 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| shader law literals -> every lit pixel | the emboss law is a fixed shader source; a silent edit that breaks the neutral identities changes every render (T-67-01, T-67-02, T-67-03) | GLSL source literals |
| persisted AQTL / project JSON -> decoder | a v10 version bump or misplaced reliefDepth field would misread an existing snapshot; version gating and layout pins gate it (T-67-04) | AQTL photo body v3..v10 |
| persisted document JSON -> parsePhotoReferenceTrack | a present reliefDepth crosses the parser boundary; non-number/non-finite/out-of-range throws fail-closed; missing defaults to 1 (T-67-06) | document JSON |
| Relief depth slider -> setPhotoReferenceReliefDepth -> track.reliefDepth | caller-supplied depth from the modal crosses the store boundary and must validate fail-closed (T-67-05, T-67-24) | slider percent |
| placement input -> photo event record | record-state forwards a caller-supplied depth into createPhotoEvent; rejected by the 67-03 RangeError gate (T-67-22) | reliefDepth 0..1 |
| raster bytes + depth/opacity -> Engine.depositDecalRelief upload | script-derived raster and per-placement depth/opacity size the upload; non-finite or out-of-range fail closed (T-67-10..T-67-14) | RGBA8 raster, depth/opacity |
| manifest decal set path -> efxasset URL -> decoded bitmap | the Height path comes from the persisted manifest; fetch/decode failures fail soft (T-67-16, T-67-17) | asset URL, bitmap |
| photo event order -> depositPhotoRelief placement list | per-frame list must match what the relief field holds or the frame double/under-counts (T-67-15) | placement lists |
| gate text in shaders.ts + uniform binds -> reliefFS / decalReliefFS | ONE shared snippet; a uCover unit collision with bindFootprint would alter existing byte identities (T-67-18, T-67-19, T-67-20) | GLSL snippet, uniforms |
| CPU coverage field -> depositDecalReliefIntoField | wrong-length cover array must throw before indexing (T-67-21) | Float32 field |
| track.reliefDepth -> canonical display fingerprint -> save/sync/layer change tokens | a display edit must rotate the three carriers without touching the document revision legs (T-67-23) | canonical display string |
| package installs -> build | no new dependency may enter the tree without legitimacy verification (T-67-SC) | package manifests |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-67-01 | Tampering | displaySource emboss block (shaders.ts) | medium | mitigate | `lightResponse.test.ts` pins exact law literals (EMBOSS_STRIDE, EMBOSS_SHADE_FLOOR, clamp line, crestGlint, litLinear neutral condition, mode-4 guard) + numeric mirror | closed |
| T-67-02 | Tampering | mode-5 relief shade export (Engine.exportCanvas + displaySource) | low | mitigate | reliefShade is a closed union member mapped by the MODE table to 5, mirrored in app AquarelleExportBackground; out-of-sheet encoded neutral 128/255 red, alpha 1 | closed |
| T-67-03 | Denial of Service | wider stride relief taps (display shader) | low | accept | stride change adds zero fetches — 5 relief taps, 10 samplers, 2 normalizes unchanged | closed (accepted) |
| T-67-04 | Tampering | AQTL v10 photo arm (scriptTimelineCodec.ts) | medium | mitigate | v10 added to read set, v3..v9 readable; v9 (trim 8) and v8 (trim 9) photo buffers decode with reliefDepth 1; layout/version pins | closed |
| T-67-05 | Tampering | setPhotoReferenceReliefDepth (efxPaintStore.ts) | medium | mitigate | rejects non-number/non-finite/out-of-range with invalid-relief-depth before any write; same-value no-op | closed |
| T-67-06 | Tampering | parsePhotoReferenceTrack (efxPaintDocumentParsers.ts) | medium | mitigate | PHOTO_REFERENCE_KEYS allowlist gains reliefDepth (unknown members still throw); missing defaults 1; invalid throws exact message | closed |
| T-67-07 | Tampering | Engine.ts stamp() smoothRelief branch | medium | mitigate | source-scan pins: branch is first statement of case 'brush', digAmount = Math.abs(reliefAmount) | closed |
| T-67-08 | Tampering | Engine.ts reliefDig subtract draw + MAX clamp | medium | mitigate | negative uAmount through reliefFS under FUNC_ADD / ONE / ONE then gl.MAX drawRelief(0) clamp | closed |
| T-67-09 | Denial of Service | stale smoothing references in Engine.ts / shaders.ts | low | mitigate | absence pins: zero occurrences of reliefSmoothFS, RELIEF_SMOOTH_, reliefScratch, ensureReliefScratch, reliefSmoothDab | closed |
| T-67-10 | Tampering | decalRelief.ts deposit law + field mirror | medium | mitigate | non-finite fails closed to 0; depth <= 0 exact neutral; mask clamps opacity; additive non-negative accumulator | closed |
| T-67-11 | Tampering | rasterizeDecalReliefPlacement (physicsPaintDecalRelief.ts) | low | mitigate | positive-integer dims + positive-finite projectWidth/image-dimension guards return null | closed |
| T-67-12 | Denial of Service | createDecalHeightImageLoader | low | mitigate | one decode per URL per instance (promise memoized); null URL short-circuits; never rejects | closed |
| T-67-13 | Tampering | decalReliefFS + Engine.depositDecalRelief | medium | mitigate | finite > 0 depth/opacity guards return before GL work; mismatched raster dims return; additive ONE/ONE into this.relief only | closed |
| T-67-14 | Denial of Service | depositDecalRelief adapter seam (engineAdapter.ts) | low | mitigate | returns early when disposed or engine null; never throws without WebGL2 | closed |
| T-67-15 | Tampering | depositPhotoRelief call sites (aquarelleBake.ts) | medium | mitigate | three placement lists derive from the same photo event maps the compositor reads; deposit awaited before capture | closed |
| T-67-16 | Tampering | resolveDecalHeightUrl + loadDecalHeightBitmap (physicsPaintDecalReliefBake.ts) | medium | mitigate | URL built only from the validated manifest decal set; fetch/decode failures fail soft | closed |
| T-67-17 | Denial of Service | createDecalReliefDepositor + adapter seam + controller wiring | low | mitigate | depth-0 and missing-image placements skipped; loader memoized per seam; seam injected | closed |
| T-67-18 | Tampering | TOOTH_GATE_GLSL shared gate (shaders.ts) | medium | mitigate | ONE const TOOTH_GATE_GLSL interpolated by both reliefFS and decalReliefFS; source-scan pins | closed |
| T-67-19 | Tampering | decalReliefFS union + c clamp (shaders.ts) | medium | mitigate | mask = t.a * uOpacity (uOpacity clamped 0..1), cover = clamp(tex...) | closed |
| T-67-20 | Tampering | uCover/uTooth uniform binds (Engine.ts) | medium | mitigate | uCover binds on unit 2 after bindFootprint units 0/1; uTooth default; erode path unaffected | closed |
| T-67-21 | Tampering | depositDecalReliefIntoField cover field (decalRelief.ts) | low | mitigate | RangeError when cover.length !== width*height fires before indexing; non-finite fails closed | closed |
| T-67-22 | Tampering | recordAquarellePhotoPlacement input (aquarelleRecordState.ts) | medium | mitigate | reliefDepth is a required input forwarded verbatim to createPhotoEvent; 67-03 RangeError gate rejects invalid values | closed |
| T-67-23 | Tampering | encodeCanonicalPhotoReferenceDisplay (efxPaintDocumentRevision.ts) | medium | mitigate | reliefDepth joins the single display encoder so sync/store/layer-change carriers rotate; revision legs byte-identical | closed |
| T-67-24 | Tampering | referencePaintImplRef record call + referencePaintReliefDepthAvailable (PhysicsPaintStudio.tsx) | medium | mitigate | availability gate enables the Relief depth row only for a converted decal with a Height map; controller drops non-finite percent | closed |
| T-67-SC | Tampering | npm/pip/cargo installs | high | mitigate | no dependency added in phase 67 (package.json / pnpm-lock.yaml unchanged since 5fb7415ad); blocking-human checkpoint required for any assumed package | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-67-01 | T-67-03 | The wider emboss stride changes the sampling footprint of the display draw but adds zero fetches (the emboss block keeps 5 relief taps, 10 samplers, 2 normalizes); per-fragment cost is unchanged. | plan 67-01 threat register | 2026-12-19 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-19 | 25 | 25 | 0 | execute-phase orchestrator (L1 grep-depth, ASVS 1, register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-19 (automated L1 verification from PLAN threat registers + SUMMARY artifacts; 25/25 threats closed — 24 unique T-67-xx + shared T-67-SC; 1 accepted risk; ASVS level 1; no threat flags surfaced in any SUMMARY; no dependency added).
