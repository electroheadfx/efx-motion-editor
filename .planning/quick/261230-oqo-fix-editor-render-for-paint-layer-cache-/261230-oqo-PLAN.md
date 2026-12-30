---
phase: 261230-oqo-fix-editor-render-for-paint-layer-cache-
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
  - app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts
  - app/src/components/physic-paint/hooks/useRotoReferenceController.ts
  - app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - .claude/skills/efx-paint-parity-cache/SKILL.md
  - .planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md
autonomous: true
requirements: [oqo-01, oqo-02, oqo-03]

estimate:
  tokens: 40000
  raw_tokens: 40000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "oqo-01: ONE placeholder threshold + ONE base resolver — `app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` exports `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` and `resolveAquarelleBaseFrame(displayFrame, keyPayloadFrame, placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES)`: a display frame with usable bytes (> threshold) wins (identity); else a key payload frame with usable bytes (> threshold) wins (identity); else the display frame is returned as-is (may be null, a ≤256-byte placeholder, or a reference-only record without `bytes` — never throws). `PhysicsPaintStudio.tsx` L414 imports `{ AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes }` from `./roto/aquarelleFrameBytes` and the local `const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` declaration (L8798, the only declaration in the repo) is gone; every Studio read (L8807, L8823, L9641, L9649, L11117, L11119, L11336) resolves the same 256; the capture pin block (L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) stay byte-identical (pins PhysicsPaintStudio.test.ts:7010, aquarelleLiftEraseContract.test.ts:488-493, aquarelleCoverSeamContract.test.ts:164 stay green)."
    - "oqo-02: the reference loader resolves the SAME committed base as the capture pin — `useRotoReferenceController.ts` exports `physicalSourceKeyPayloadFrame(source)` (null / loop-placeholder → null; real/generated → `projectPhysicalSource` frame — `real` carries `keyId`, `generated` has no `keyId` key; any other kind throws `Unhandled Roto physical render-source kind`); `RotoReferenceLoaderInput` gains optional `getKeyPayloadFrame?: (appFrame: number) => Frame | null`; `createRotoReferenceLoader`'s `load` computes `const baseFrame = resolveAquarelleBaseFrame(cachedFrame, input.getKeyPayloadFrame?.(appFrame) ?? null)` and threads `baseFrame` into `paintBytes` (`input.explicitBytes ?? baseFrame?.bytes ?? null`), the content token (`baseFrame?.contentRevision`), the live underlay URL (`setReferenceUrl`) and `setRepaintBaseFrame(baseFrame)`; the dirty refusal, the plain-refresh guard, the paint branch and `return Boolean(cachedFrame || paintBytes)` keep their structure; `loadCachedRotoReferenceFrame` passes `getKeyPayloadFrame: (frame) => physicalSourceKeyPayloadFrame<Frame>(currentInput.getPhysicalRenderSource(frame))` (the coordinator's `getPhysicalRenderSource` feeds it — no coordinator edit); `explicitBytes` still overrides only the painted bytes; without the option the loader behaves exactly as at HEAD."
    - "oqo-02: the reported bug is closed by the loader fallback — a ≤256-byte placeholder display frame (or a null display lookup) with a usable key payload (>256 bytes) paints the payload URL as the live underlay (the bytes the capture pin merges, t' = t_sheet x t_base^(1 - cover)), so the Studio shows the committed density instead of fond x t_sheet (pale); a dirty frame with a placeholder display but a usable key payload restores the payload (`Cache restored at frame N.`) instead of refusing; pinned in `useRotoReferenceController.test.ts`; the existing loader determinism tests (`rotoCompletionPaintGuard.test.ts` makeLoader without the option, ~59-byte frames) stay green."
    - "oqo-03: docs + gates + SUMMARY — `.claude/skills/efx-paint-parity-cache/SKILL.md` gains law 9 (ONE resolved base: usable display > threshold → usable key payload > threshold → display as-is; the loader's `getKeyPayloadFrame` + `physicalSourceKeyPayloadFrame`; the Studio imports the shared threshold), the L3 keywords, and a verification-gates bullet; `pnpm --dir app exec tsc --noEmit` clean; the task test selection and the full `pnpm --dir app exec vitest run` green except the tolerated pre-existing failures; `git status --porcelain packages/efx-watercolor` empty (ZERO package changes); `261230-oqo-SUMMARY.md` written with oqo-01..oqo-03 evidence and the live-UAT acceptance rows marked PENDING."
  artifacts:
    - app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
    - app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts
    - app/src/components/physic-paint/hooks/useRotoReferenceController.ts
    - app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - .claude/skills/efx-paint-parity-cache/SKILL.md
    - .planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "L414 imports `{ AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes }`; the capture pin (L11336) and the other constant reads (L8807, L8823, L9641, L9649, L11117, L11119) keep the same 256 threshold the resolver defaults to"
    - from: app/src/components/physic-paint/hooks/useRotoReferenceController.ts
      to: app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
      via: "import { resolveAquarelleBaseFrame } — `load` resolves ONE baseFrame before the dirty refusal / plain-refresh guard / paint branch"
    - from: app/src/components/physic-paint/hooks/useRotoReferenceController.ts
      to: app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts
      via: "loadCachedRotoReferenceFrame passes getKeyPayloadFrame through currentInput.getPhysicalRenderSource (coordinator useRotoReferenceController call L523-538) — production wiring, no coordinator edit"
    - from: app/src/components/physic-paint/hooks/useRotoReferenceController.ts
      to: app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts
      via: "physicalSourceKeyPayloadFrame switches on source.kind (real | generated | loop-placeholder; exhaustive throw) and projects via projectPhysicalSource — mirrors aquarelleKeyPayloadRef (PhysicsPaintStudio.tsx L8799-8814)"
---

<objective>
Quick 261230-oqo — fix the editor render for a paint layer being denser than the Studio original (artist, verbatim): "Fix editor render for paint layer, cache get denser color from the original in studio — exemple: in studio [Image #1] and return in editor [Image #2] (denser)".

Root cause (verified against HEAD e02df4c7e): a live/committed parity break in the BASE the Studio live underlay is bound to. The capture pin already resolves the committed base with the placeholder-aware precedence (`PhysicsPaintStudio.tsx` L11324-11353): usable display frame (> `AQUARELLE_PLACEHOLDER_MAX_BYTES` = 256 bytes) → the key's committed payload via `aquarelleKeyPayloadRef` (L8799-8814) → null. The reference loader that drives the live underlay URL does NOT: `const paintBytes = input.explicitBytes ?? cachedFrame?.bytes ?? null;` (`useRotoReferenceController.ts` L164-165). When the display lookup returns a ≤256-byte transparent placeholder (a settle-commit placeholder, a stale generated source, or a null lookup) while the key payload holds the real paint, the Studio binds that placeholder as the underlay URL — `AquarelleCanvasLayer`'s `syncUnderlay` rejects a non-opaque raster (`isFullyOpaqueRaster`) and calls `engine.setUnderlay(null)` — so the live canvas shows the sheet alone (`fond x t_sheet`, pale watercolour, paper showing through) while the commit merges over the key payload (`t' = t_sheet x t_base^(1 - cover)`, coverage-composite) and the editor renders `fond x t'` — the same strokes visibly DENSER. Live WITH underlay is `all = toSRGB(tNew x pow(tBase, vec3(1.0 - cov)))` over the DOM fond (`packages/efx-watercolor/src/playground/shaders.ts` L4320-4390); parity requires the underlay bytes to equal the capture merge base bytes.

Fix (locked): ONE resolved base for both homes.
- §1 Shared constant + resolver (oqo-01): `app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` gains `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` and `resolveAquarelleBaseFrame(displayFrame, keyPayloadFrame, placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES)` — usable display (> threshold) → usable key payload (> threshold) → the display frame as-is (never throws on a reference-only record). `PhysicsPaintStudio.tsx` imports the constant (L414) and drops the local L8798 declaration; the capture pin text is unchanged.
- §2 Loader resolution (oqo-02): `useRotoReferenceController.ts` gains the exported `physicalSourceKeyPayloadFrame` (loop-placeholder rejected, real/generated projected — real keeps `keyId`, no generated-staleness filter, exhaustive throw), the optional `RotoReferenceLoaderInput.getKeyPayloadFrame`, resolves ONE `baseFrame` in `load` (paint bytes, content token, repaint base identity, underlay URL) and wires `getKeyPayloadFrame` in `loadCachedRotoReferenceFrame` from `currentInput.getPhysicalRenderSource` (the coordinator already supplies the loop-placeholder-rejecting store lookup). `explicitBytes` still overrides only the painted bytes; the dirty refusal, the plain-refresh guard, the sheet cache, the codecs and `packages/efx-watercolor` are untouched.
- §3 Tests (oqo-01, oqo-02): `aquarelleFrameBytes.test.ts` (constant + resolver precedence) and `useRotoReferenceController.test.ts` (placeholder/null display + usable key payload paints the payload URL as the live underlay; display wins; dirty restore; `explicitBytes` override; `physicalSourceKeyPayloadFrame`).
- §4 Docs + gates + SUMMARY (oqo-03): parity-cache SKILL.md law 9 + keywords + verification-gates bullet; `pnpm --dir app exec tsc --noEmit`; full `pnpm --dir app exec vitest run` (tolerate the pre-existing failures); `git status --porcelain packages/efx-watercolor` empty; `261230-oqo-SUMMARY.md` with the live-UAT acceptance rows PENDING.

Requirement map: oqo-01 → Task 1; oqo-02 → Task 1; oqo-03 → Task 2.

Purpose: the Studio live view and the committed editor render agree on density — the live underlay is the same committed base the capture merges, so a pale Studio wash stays pale in the editor cache and the paper texture keeps showing through.

Output: shared placeholder constant + base resolver in `aquarelleFrameBytes.ts`; loader `getKeyPayloadFrame` + `physicalSourceKeyPayloadFrame` in `useRotoReferenceController.ts`; Studio import moved to the shared constant; new tests; updated parity-cache skill doc; `261230-oqo-SUMMARY.md`.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-parity-cache/SKILL.md
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/hooks/useRotoReferenceController.ts

Large sources — do NOT read whole; Read the anchored ranges with offset/limit: `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (14371 lines), `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` (10977 lines), `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts` (568 lines), `app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts` (1033 lines), `app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts` (652 lines), `app/src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts` (384 lines), `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (2034 lines), `app/src/components/physic-paint/hooks/rotoCompletionPaintGuard.test.ts` (416 lines), `packages/efx-watercolor/src/playground/shaders.ts` (read-only parity law).

Anchors verified 2026-12-30 against HEAD e02df4c7e (branch dev; re-verify with a grep before editing — line numbers drift):

- `app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` (23 lines, no imports): `hasUsableFrameBytes(payload, minBytesExclusive = 0)` L16-22 — `const bytes = payload?.bytes; return bytes instanceof Uint8Array && bytes.length > minBytesExclusive;`. Add the constant + the resolver here (a leaf module — safe to import from hooks and Studio).
- `app/src/components/physic-paint/hooks/useRotoReferenceController.ts`: imports L1-8; `RotoReferenceFrame = PhysicPaintRenderedFrame & { readonly keyId?: string; readonly contentRevision?: string; readonly cacheRevision?: string; }` L33-37; `projectPhysicalSource<Frame>(source: PhysicPaintRotoPhysicalRenderableSource)` L59-67 (`{ ...source.renderedFrame, appFrame: source.appFrame, ...(source.kind === 'real' ? { keyId: source.keyId } : {}), contentRevision: source.contentRevision, cacheRevision: source.cacheRevision } as Frame`) — insert `physicalSourceKeyPayloadFrame` after it; `findAcceptedRotoPhysicalFrame` L90-105 — the exhaustive-switch template and the exact error string `Unhandled Roto physical render-source kind: ${JSON.stringify(exhaustive)}`; `RotoReferenceLoaderInput` L128-154 (`explicitBytes?: Uint8Array | null;` L150-153 — add `getKeyPayloadFrame?` after it); `createRotoReferenceLoader` L156-265: `load` L157, `const cachedFrame = input.getReferenceFrame(appFrame);` L164, `const paintBytes = input.explicitBytes ?? cachedFrame?.bytes ?? null;` L165, dirty refusal `if (isDirtyRefusal && !paintBytes)` L170, plain-refresh guard L199-215, `const paintContentToken = input.generation !== undefined ? input.generation : input.resolveContentToken?.(cachedFrame?.contentRevision);` L222-224, `input.setReferenceUrl(paintBytes && paintBytes.length > 0 ? getFrameBlobUrl(paintBytes) : null);` L230, `input.setRepaintBaseFrame(cachedFrame);` L231, paint branch L238-255 (`Cache restored at frame ${appFrame}.` L249; `Cache loaded at frame ${appFrame}. Add paint to update this key.` L254), clear branch L256-260, `return Boolean(cachedFrame || paintBytes);` L261. `UseRotoReferenceControllerInput` L267-284 (`getPhysicalRenderSource` L273). `loadCachedRotoReferenceFrame` L317-341 — loader literal L322-340 (`getReferenceFrame` L327-331, `explicitBytes` L339).
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: import L414 `import { hasUsableFrameBytes } from './roto/aquarelleFrameBytes';`; the k03d/k03e comments L8788-8797; `const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` L8798 (the ONLY declaration in the repo); `aquarelleKeyPayloadRef` L8799-8814 (`const source = physicPaintStore.getRotoPhysicalRenderSource(launch.layerId, studioActiveTrackId(), frame); if (!source || source.kind === 'loop-placeholder') return null; … if (!bytes || bytes.length <= AQUARELLE_PLACEHOLDER_MAX_BYTES) return null;` L8803-8807); `aquarelleCompositeRef` L8818-8830 (L8823); capture pin L11324-11353 — `const displayBase = findCachedRotoDisplayFrameRef.current(playFrame);` L11332, `const displayUsable = hasUsableFrameBytes(displayBase, AQUARELLE_PLACEHOLDER_MAX_BYTES);` L11336, `const payloadCandidate = displayUsable ? null : aquarelleKeyPayloadRef.current(playFrame);` L11337, `const payloadBase = hasUsableFrameBytes(payloadCandidate) ? payloadCandidate : null;` L11338, merge-base literal L11339-11353; other constant reads L9641, L9649, L11117, L11119. A local `const` with the same name as an import is a TS conflict error — tsc fails until the L8798 declaration is removed.
- `app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts` L523-538: `useRotoReferenceController<RenderedFramePayload>({ … getPhysicalRenderSource: (appFrame) => rejectRotoLoopPlaceholderSource(inputRef.current.launchContext ? inputRef.current.store.getRotoPhysicalRenderSource(inputRef.current.launchContext.layerId, inputRef.current.getActiveTrackId(inputRef.current.launchContext.layerId), appFrame) : null), getPreviewFrames: …, getDirtyFrames: …, getLiveOverlayActionCounts: …, syncPending: …, setApplyMessage: …, resolveContentToken: (contentRevision) => inputRef.current.store.resolveContentToken(contentRevision) })` — the production source for `getKeyPayloadFrame`; no coordinator edit.
- `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts`: imports L1-11 (`createRotoReferenceLoader, findCachedRotoDisplayFrame, findCachedRotoReferenceFrame, getFrameBlobUrl, type RotoReferenceEngine, type RotoReferenceFrame` from './useRotoReferenceController'); `frame(appFrame, source, bytes = testWebpBytes(\`data:${appFrame}\`))` L13 (default bytes ≈ 38 — below 256, a placeholder by the threshold; `testWebpBytes(seed)` = `new Uint8Array(32 + seed.length)`); `createEngine()` L18-31; `createSettledCompletionEngine` L35-42; `describe('Roto reference controller')` L44-568 (dirty refusal tests, plain-refresh no-ops L323-434, Layer 2 content token L436-489, loop-placeholder exclusion L308-321, never-fallback throw L536-539, PNG blend L541-567). Use `new Uint8Array(128)` / `new Uint8Array(512)` for above/below-threshold fixtures.
- `app/src/components/physic-paint/hooks/rotoCompletionPaintGuard.test.ts`: `makeLoader(frame)` L340-355 builds `createRotoReferenceLoader` WITHOUT `getKeyPayloadFrame` (optional → compiles; frames ≈ 59 bytes < 256 → resolver returns the display as-is → behaviour unchanged).
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` `syncUnderlay` L1316-1369: `image.onload → opaque = isFullyOpaqueRaster(image); underlayApplied = opaque; engine.setUnderlay(opaque ? image : null, basePickup)` — a placeholder URL (transparent raster) or a null URL yields NO underlay → live sheet-only (pale). Read-only context.
- `packages/efx-watercolor/src/playground/shaders.ts` L4320-4390 (read-only): live WITH underlay `all = toSRGB(tNew x pow(tBase, vec3(1.0 - cov)))` → premultiplied over the DOM fond (`fond x all`); the committed merge (`physicsPaintRotoAlphaMerge.ts`, coverage-composite) is `t' = t_sheet x t_base^(1 - cover)` over the fond (`fond x t'`). Parity = same base bytes on both sides.
- Paper suspects from the report (9da460911, d7278a7b5, 355b495e4) ruled out during planning: `paperEmboss` reaches only the live engine (`AquarelleCanvasLayer.tsx` `engine.setPaperEmboss`); the paper raster (`getProjectPaperCanvas`) and the fond flatten take texture/size/grainScale/seed; the seed is `efxDocument.paperSeed ?? derivePaperSeed(layerId)` on both paths — the fonds are equal, the density break is the underlay base resolution. Do not change paper code.
- Test pins that MUST stay green (no edit, do not reformat the pinned text): `PhysicsPaintStudio.test.ts:7010` `expect(studio).toContain('if (!bytes || bytes.length <= AQUARELLE_PLACEHOLDER_MAX_BYTES) return null;')`; `aquarelleLiftEraseContract.test.ts` L482-494 (slice from `const displayBase = findCachedRotoDisplayFrameRef.current(playFrame);` to before `const currentLaunch = launchContextRef.current;`; expects `hasUsableFrameBytes(displayBase, AQUARELLE_PLACEHOLDER_MAX_BYTES)` L488, `aquarelleKeyPayloadRef.current(playFrame)` L489, `hasUsableFrameBytes(pinnedBase, AQUARELLE_PLACEHOLDER_MAX_BYTES)` L492, `aquarelleKeyPayloadRef.current(plan.frame)` L493); `aquarelleCoverSeamContract.test.ts:164` `expect(studioCode).toContain('hasUsableFrameBytes(')`; Studio text count pins (`punchTransmittanceBytes(` = 5, `baseCanvas:` = 2, `mergeBlend: 'pigment-alpha'` = 2, `mergeBlend: 'coverage-composite'` = 2, `exportCanvas('pigment')` = 0, `exportCanvas('transparent'` = 2) — the L414 import edit and the L8798 removal touch none of them. No test pins the import line text or the local const declaration.
- `.claude/skills/efx-paint-parity-cache/SKILL.md` (140 lines): frontmatter description L3 (keyword line); `## Live / committed parity (shipped 2026-11-21)` L17; laws 1-8 L19-118 (law 3 "The underlay is the base, never stacked" L32-53; law 4 "Capture: export the sheet, then merge only what it does not contain" L54-78; law 8 ends L118); `## Sheet cache, seams and caveats` L120-124; `## Verification gates` L126-139 (render-param bullet L133-137; probe/row bullet L138-139).

Key conventions:
- Preact hooks + pure loader factory: `useRotoReferenceController` mirrors inputs into refs; `createRotoReferenceLoader` reads no signals — keep `getKeyPayloadFrame` a plain callback read inside `load`.
- pnpm from the repo root only: `pnpm --dir app exec vitest run <files>`, `pnpm --dir app exec tsc --noEmit`. NEVER watch mode. Do NOT run the dev server — the artist runs the app. Never push.
- ZERO changes under `packages/efx-watercolor/` (src, tests, probe, baselines) — the shaders/Engine reads are context only. No new dependency, no package.json/lockfile edit.
- The capture pin text (`PhysicsPaintStudio.tsx` L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) stay byte-identical — only the L414 import line and the L8798 declaration line change in that file; do not reformat it.
- `explicitBytes` semantics: it overrides the PAINTED bytes only; the repaint base identity + content token come from the resolved `baseFrame`.
- Resolver law: usable display (> threshold) → usable key payload (> threshold) → display as-is. Never throw on a reference-only record (bytes undefined/null) — `hasUsableFrameBytes` is the ONE guard.
- tsconfig `noUnusedLocals` / `noUnusedParameters` — no dead imports; `isolatedModules`.
- Tolerated pre-existing app test failures (leave alone; fix any NEW failure in a file this plan touched; do not touch unrelated failures): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (x8, `scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts` 20 s timeout under full-suite load.
- A stray modified `.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md` is a Beads hook artifact — commit it with the work (per CLAUDE.md) but it is NOT a task file and stays out of `files_modified`.
- Use the Write/Edit tools — never heredocs.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: ONE resolved committed base for the live underlay and the capture pin — shared constant + resolver, loader key-payload fallback, Studio import (oqo-01, oqo-02)</name>
  <files>
    app/src/components/physic-paint/roto/aquarelleFrameBytes.ts
    app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts
    app/src/components/physic-paint/hooks/useRotoReferenceController.ts
    app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
  </files>
  <behavior>
    - RED first: add the resolver tests (D) and the loader/helper tests (E) and run `pnpm --dir app exec vitest run src/components/physic-paint/roto/aquarelleFrameBytes.test.ts src/components/physic-paint/hooks/useRotoReferenceController.test.ts` — the new tests must FAIL (the constant, the resolver, `physicalSourceKeyPayloadFrame` and the `getKeyPayloadFrame` option do not exist at HEAD; the loader paints the placeholder display bytes).
    - `AQUARELLE_PLACEHOLDER_MAX_BYTES` === 256.
    - `resolveAquarelleBaseFrame` precedence: usable display (> threshold) → the display frame itself (identity — even when a usable payload exists); else a usable key payload (> threshold) → the payload frame itself (identity); else the display frame as-is (null, a ≤256-byte placeholder, or a reference-only record without `bytes`) — never throws.
    - Threshold boundary: a 257-byte display beats a 4096-byte payload; a 256-byte display does NOT count as usable (a 257-byte payload wins); a 256-byte payload does NOT count as usable.
    - null/undefined display + usable payload → payload; null/undefined display + null payload → null; null/undefined display + 256-byte payload → null; reference-only display (`{}` / `{ bytes: undefined }` / `{ bytes: null }`) + no payload → the display as-is (no throw); reference-only display + usable payload → payload; 128-byte display + 256-byte payload → the display as-is.
    - Custom threshold argument: `resolveAquarelleBaseFrame(display32, payload200, 64)` → payload; `resolveAquarelleBaseFrame(display32, payload200, 300)` → display as-is.
    - Loader (placeholder display 128 bytes + key payload 512 bytes, payload `keyId: 'key-4'`, `contentRevision: 'rev-9'`): `load(4, engine)` returns true; `setReferenceUrl` last called with `getFrameBlobUrl(payload.bytes)`; `setRepaintBaseFrame` last called with the payload frame; `resolveContentToken` called with `'rev-9'`; `engine.setPreviewBaseImageUrl` called with `(getFrameBlobUrl(payload.bytes), resolveContentToken('rev-9'), 4)` (no explicit generation → CONTENT token).
    - Loader (usable display 512 bytes + a different usable payload): the display wins — URL, `setRepaintBaseFrame` and the content token all come from the display frame.
    - Loader unchanged without the option: a 38-byte `frame(4, 'real-key')` display with no `getKeyPayloadFrame` paints the display URL and sets the display as repaint base; a 38-byte display + 38-byte payload (neither usable) also paints the display.
    - Loader (null display lookup + usable payload): paints the payload (not the clear branch) — `engine.clearPreviewBaseImage` not called, `engine.clear` not called, message `'Cache loaded at frame 4. Add paint to update this key.'`.
    - Loader dirty frame (`dirtyFrames = new Set([4])`, placeholder display 128 bytes, usable payload 512 bytes): no longer refuses — `load(4, engine)` returns true, `setReferenceUrl` last called with the payload URL, `dirtyFrames.has(4)` stays true, message `'Cache restored at frame 4.'`, `setPreviewBaseImageUrl` called with the payload URL.
    - Loader `explicitBytes` (300 bytes) + placeholder display + usable payload: `setReferenceUrl` and `setPreviewBaseImageUrl` use the explicit bytes; `setRepaintBaseFrame` receives the resolved payload frame.
    - `physicalSourceKeyPayloadFrame`: real source → projected frame with `appFrame`, `keyId`, `contentRevision`, `cacheRevision` and the rendered bytes; generated source → projected frame WITHOUT a `keyId` key (`'keyId' in projected === false`); loop-placeholder → null; null → null; an unknown kind throws `/Unhandled Roto physical render-source kind/`.
    - UNCHANGED: the dirty refusal with NO usable base (dirty frame + null display + null payload → false, the applied-base preservation path), the plain-refresh guard (settled completion stays applied), the Layer 2 content-token ordering, the never-fallback throw, the loop-placeholder display exclusion, `findCachedRotoDisplayFrame` / `findAcceptedRotoReferenceFrame` / `projectPhysicalSource` semantics, the Studio capture pin text and `aquarelleKeyPayloadRef` body, the loader return `Boolean(cachedFrame || paintBytes)`.
  </behavior>
  <precondition>
    `git rev-parse --short HEAD` is e02df4c7e (branch dev) and `git status --porcelain packages/efx-watercolor` is EMPTY — the parity law and the package baseline are the starting point; this plan never edits `packages/efx-watercolor/`.
  </precondition>
  <action>
    RED first: extend the tests (D and E below) and run `pnpm --dir app exec vitest run src/components/physic-paint/roto/aquarelleFrameBytes.test.ts src/components/physic-paint/hooks/useRotoReferenceController.test.ts` — the new assertions must FAIL (the constant, the resolver, `physicalSourceKeyPayloadFrame` and the `getKeyPayloadFrame` option do not exist at HEAD).

    Then implement in this order:
    A. `app/src/components/physic-paint/roto/aquarelleFrameBytes.ts`:
       1. Export the shared threshold: `export const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` with a comment (quick 261230-oqo: the ONE placeholder threshold — a key with no committed pixels stores the engine's 128-byte transparent placeholder while a painted sheet is >100 kB; the capture pin and the reference loader both read this constant; moved from PhysicsPaintStudio.tsx L8798).
       2. Export the resolver after `hasUsableFrameBytes`: `export function resolveAquarelleBaseFrame<Frame extends { readonly bytes?: Uint8Array | null }>(displayFrame: Frame | null | undefined, keyPayloadFrame: Frame | null | undefined, placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES): Frame | null { if (hasUsableFrameBytes(displayFrame, placeholderMaxBytesExclusive)) return displayFrame ?? null; if (hasUsableFrameBytes(keyPayloadFrame, placeholderMaxBytesExclusive)) return keyPayloadFrame ?? null; return displayFrame ?? null; }` — doc comment: quick 261230-oqo, ONE resolved committed base for the live underlay and the capture pin; the capture-pin precedence (usable display → usable key payload → display as-is); a reference-only record is never usable and never throws (`hasUsableFrameBytes` is the one guard).
    B. `app/src/components/physic-paint/hooks/useRotoReferenceController.ts`:
       1. Add `import { resolveAquarelleBaseFrame } from '../roto/aquarelleFrameBytes';` beside the imports (L1-8).
       2. After `projectPhysicalSource` (L59-67), export `physicalSourceKeyPayloadFrame<Frame extends RotoReferenceFrame>(source: PhysicPaintRotoPhysicalRenderSource | null): Frame | null` — `if (!source || source.kind === 'loop-placeholder') return null;` then `switch (source.kind) { case 'real': case 'generated': return projectPhysicalSource<Frame>(source); default: { const exhaustive: never = source; throw new Error(\`Unhandled Roto physical render-source kind: ${JSON.stringify(exhaustive)}\`); } }` (mirrors `findAcceptedRotoPhysicalFrame` L90-105). Comment: quick 261230-oqo — the key's committed payload frame, the same source `aquarelleKeyPayloadRef` reads (PhysicsPaintStudio.tsx L8799-8814): loop-placeholder rejected, NO generated-staleness filter (the capture pin has none either — the payload IS the committed pixels).
       3. `RotoReferenceLoaderInput<Frame>` — add after `explicitBytes` (L153): `getKeyPayloadFrame?: (appFrame: number) => Frame | null;` with the doc comment: quick 261230-oqo — the key's committed payload frame for the resolved base; a ≤256-byte placeholder display must not blank the live underlay while the capture merges the key payload (Studio pale, editor cache denser).
       4. `load` (L157-262): replace L164-165 with `const cachedFrame = input.getReferenceFrame(appFrame);`, `const baseFrame = resolveAquarelleBaseFrame(cachedFrame, input.getKeyPayloadFrame?.(appFrame) ?? null);`, `const paintBytes = input.explicitBytes ?? baseFrame?.bytes ?? null;`. L224 → `input.resolveContentToken?.(baseFrame?.contentRevision)`. L231 → `input.setRepaintBaseFrame(baseFrame);`. Leave everything else byte-identical: the dirty refusal (L170 — now sees payload-backed `paintBytes`), the plain-refresh guard L199-215, `setReferenceUrl` L230, the paint branch L238-255, the clear branch L256-260, `return Boolean(cachedFrame || paintBytes);` L261.
       5. `loadCachedRotoReferenceFrame` loader literal (L322-340): add right after the `getReferenceFrame` entry: `getKeyPayloadFrame: (frame) => physicalSourceKeyPayloadFrame<Frame>(currentInput.getPhysicalRenderSource(frame)),` (production wiring — the coordinator's `getPhysicalRenderSource` at useRotoFramePersistenceCoordinator.ts L529-531 rejects the loop placeholder and reads the store's physical render source).
    C. `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (TWO line edits only):
       1. L414: `import { AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes } from './roto/aquarelleFrameBytes';`
       2. Delete the L8798 declaration `const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;` — keep the k03d/k03e comments above it; add one short comment line noting the threshold now lives in `roto/aquarelleFrameBytes.ts` (quick 261230-oqo). A local const with the same name as the import is a TS conflict error, so tsc fails until the line is removed.
       Do NOT touch any other line of this file — the capture pin L11324-11353, `aquarelleKeyPayloadRef` L8799-8814 and all other constant reads (L8807, L8823, L9641, L9649, L11117, L11119, L11336) stay byte-identical.
    D. `app/src/components/physic-paint/roto/aquarelleFrameBytes.test.ts`: extend the import (L2) to `import { AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes, resolveAquarelleBaseFrame } from './aquarelleFrameBytes';` and append, after `describe('hasUsableFrameBytes')` (L4-28):
       - `describe('AQUARELLE_PLACEHOLDER_MAX_BYTES', ...)`: `expect(AQUARELLE_PLACEHOLDER_MAX_BYTES).toBe(256)`.
       - `describe('resolveAquarelleBaseFrame (quick 261230-oqo)', ...)`: the behavior bullets with plain `{ bytes: new Uint8Array(n) }` fixtures and `toBe(...)` identity assertions (display-wins, payload-wins, display-as-is), reference-only fixtures typed `{ bytes?: Uint8Array | null }` (`{}`, `{ bytes: undefined }`, `{ bytes: null }`), null/undefined pairs, the 256/257 boundary, and the custom threshold cases.
    E. `app/src/components/physic-paint/hooks/useRotoReferenceController.test.ts`: add `physicalSourceKeyPayloadFrame` to the import list (L4-11); append inside `describe('Roto reference controller', ...)` (before its closing L568) the loader tests from the behavior bullets — build fixtures inline: `const display = { appFrame: 4, frameIndex: 4, source: 'real-key' as const, bytes: new Uint8Array(128), contentRevision: 'rev-display' };` and `const payload = { appFrame: 4, frameIndex: 0, source: 'real-key' as const, bytes: new Uint8Array(512), keyId: 'key-4', contentRevision: 'rev-9' };` (the file helper `frame()` L13 defaults to ≈38 bytes — a placeholder by the threshold); use `createEngine()` (L18-31) and `vi.fn()` for `setReferenceUrl` / `setRepaintBaseFrame` / `resolveContentToken`; plus `describe('physicalSourceKeyPayloadFrame (quick 261230-oqo)', ...)` with local real / generated / loop-placeholder source literals (mirror the shapes at L46-65: real `{ kind: 'real', layerId: 'layer-1', appFrame, keyId, contentRevision, cacheRevision, renderedFrame: { frameIndex: 0, appFrame, bytes } }`; generated `{ kind: 'generated', layerId: 'layer-1', appFrame, leftKeyId, rightKeyId, interpolationMode: 'duplicate', contentRevision, cacheRevision, renderedFrame: { frameIndex: 0, appFrame, bytes } }`; loop-placeholder `{ kind: 'loop-placeholder', layerId: 'layer-1', appFrame, loopId, placementStart, sourceKeyIds, missingSourceKeyIds }`).

    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/roto/aquarelleFrameBytes.test.ts src/components/physic-paint/hooks/useRotoReferenceController.test.ts src/components/physic-paint/hooks/rotoCompletionPaintGuard.test.ts src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    `aquarelleFrameBytes.ts` exports `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` and `resolveAquarelleBaseFrame` (usable display → usable key payload → display as-is; never throws); `useRotoReferenceController.ts` exports `physicalSourceKeyPayloadFrame`, takes the optional `getKeyPayloadFrame`, resolves ONE `baseFrame` (paint bytes, content token, repaint base) and wires it in `loadCachedRotoReferenceFrame` from `currentInput.getPhysicalRenderSource`; a ≤256-byte placeholder or a null display with a usable key payload paints the payload as the live underlay (the same base the capture pin merges) and a dirty frame with a usable payload restores it; `explicitBytes` still overrides only the painted bytes; `PhysicsPaintStudio.tsx` imports the shared constant at L414 and the local declaration is gone — the capture pin and `aquarelleKeyPayloadRef` stay byte-identical; the new resolver/loader/helper tests pass, the six test files green and tsc --noEmit clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Parity-cache skill doc (law 9 — ONE resolved base), full gates and the oqo SUMMARY with live-UAT rows (oqo-03)</name>
  <files>
    .claude/skills/efx-paint-parity-cache/SKILL.md
    .planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md
  </files>
  <action>
    A. `.claude/skills/efx-paint-parity-cache/SKILL.md`:
       1. L3 description — extend the keyword list with: one resolved base, placeholder display fallback, key payload base, resolveAquarelleBaseFrame, AQUARELLE_PLACEHOLDER_MAX_BYTES, physicalSourceKeyPayloadFrame, getKeyPayloadFrame.
       2. Insert law 9 at the end of the `## Live / committed parity` numbered list (after item 8, L118 — before `## Sheet cache, seams and caveats` L120):
          9. **ONE resolved base for the live underlay and the capture pin (quick 261230-oqo).** The Studio underlay URL and the capture merge pin MUST resolve the same committed base frame. A display lookup can return a ≤256-byte transparent placeholder (settle-commit placeholder, stale generated source, or a null lookup) while the key payload holds the real paint; the capture pin already prefers the key payload (`displayUsable` / `aquarelleKeyPayloadRef`, `PhysicsPaintStudio.tsx` L11324-11353), but the reference loader painted the bare display bytes — the live underlay failed `isFullyOpaqueRaster` and the Studio showed `fond x t_sheet` (pale) while the commit merged `t' = t_sheet x t_base^(1 - cover)` (denser editor cache). The resolver `resolveAquarelleBaseFrame(displayFrame, keyPayloadFrame, placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES)` (`roto/aquarelleFrameBytes.ts`, the ONE home of the threshold 256) orders: usable display (> threshold) → usable key payload (> threshold) → the display frame as-is (a reference-only record never throws — `hasUsableFrameBytes` is the one guard). The loader (`useRotoReferenceController.ts`) takes the optional `getKeyPayloadFrame` callback (wired by `loadCachedRotoReferenceFrame` through `physicalSourceKeyPayloadFrame(currentInput.getPhysicalRenderSource(frame))` — loop-placeholder rejected, no generated-staleness filter) and uses ONE `baseFrame` for the paint bytes, the content token (`baseFrame.contentRevision`) and the repaint base; `explicitBytes` still overrides only the painted bytes. Without the option the loader behaves as before. The Studio imports `AQUARELLE_PLACEHOLDER_MAX_BYTES` from `roto/aquarelleFrameBytes.ts`; the capture pin text is unchanged.
       3. Append to `## Verification gates` (after the render-param bullet L133-137, before the probe/row bullet L138-139):
          - one resolved base (quick 261230-oqo): `aquarelleFrameBytes.test.ts` pins the resolver precedence (usable display > usable payload > display as-is, threshold 256, reference-only no-throw); `useRotoReferenceController.test.ts` pins a placeholder display + usable key payload painting the payload URL as the live underlay (repaint base + content token from the payload), the display-wins case, the dirty restore, the `explicitBytes` override and `physicalSourceKeyPayloadFrame`; a live UAT row: paint a wash in the Studio, close/return to the editor — the committed cache keeps the Studio density (paper texture shows through), re-open the key — same density (KEY = CACHE)
    B. Full gates from the repo root, in order: `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` (expected green except the tolerated pre-existing failures: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (x8), `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts` 20 s timeout — fix any NEW failure in a file this plan touched; do not touch unrelated failures); `git status --porcelain packages/efx-watercolor` must be EMPTY (ZERO package changes).
    C. Write `.planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md` in English: status; requirements oqo-01 (shared constant + resolver + Studio import), oqo-02 (loader key-payload fallback + helper + wiring) and oqo-03 (doc + gates + SUMMARY) with evidence for each; the files modified; the root cause (live underlay vs capture pin base resolution; the parity algebra: live WITH underlay `all = toSRGB(tNew x pow(tBase, vec3(1 - cov)))` over the DOM fond vs committed `t' = t_sheet x t_base^(1 - cover)` over the fond — parity requires the same base bytes; a placeholder display blanked the underlay via `isFullyOpaqueRaster` → `engine.setUnderlay(null)` → Studio sheet-only pale); the fix law (one resolved base); the gate results verbatim (task test selections, tsc, full app vitest, the git status checks); the decisions (threshold moved to `aquarelleFrameBytes.ts` and imported by the Studio; resolver precedence; optional loader input; `explicitBytes` overrides only the painted bytes; capture pin byte-identical; no persisted state / codec / schema change; no new dependency; `packages/efx-watercolor` untouched; the paper suspects from the original report ruled out — `paperEmboss` reaches only the live engine, the paper raster + fond flatten take texture/size/grainScale/seed and both paths use the same `paperSeed`); and an "Artist live-UAT — PENDING" section with the acceptance rows, each marked PENDING (automated-ready until the artist's live check):
          - 1 | Paint a pale wash (watercolour red + yellow) in the Studio on a fresh key, note the density, close back to the editor | the editor paint layer matches the Studio density; the paper texture still shows through (NOT denser; the original repro: studio Image #1 vs editor Image #2)
          - 2 | Re-open the key in the Studio (KEY = CACHE) | same density as the editor, no darkening
          - 3 | Second stroke over the committed wash, settle | live = committed, no density jump on commit
          - 4 | Fresh key, first stroke, settle | live = committed
          - 5 | Navigate away / back mid-session (dirty frame settles) | no placeholder-blank flash, no density jump; the underlay stays the committed base
          - 6 | Photo-placement frame + Lift / erase | unchanged
          - 7 | Paper tab / Paper emboss change | the live paper and the cached paper stay equal
          - 8 | Re-run the original repro (Studio #1 vs editor #2) | same density, paper texture visible in the editor
       Then run `git status` and report the changed files (do not commit unless the orchestrator asks).
  </action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run && test -z "$(git status --porcelain packages/efx-watercolor)"</automated>
  </verify>
  <done>
    The parity-cache skill doc carries law 9 (one resolved base) with the new keywords and a verification-gates bullet; `pnpm --dir app exec tsc --noEmit` is clean and the full `pnpm --dir app exec vitest run` is green except the tolerated pre-existing failures; `git status --porcelain packages/efx-watercolor` is empty; `261230-oqo-SUMMARY.md` exists with oqo-01..oqo-03 evidence and the acceptance rows verbatim marked PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| display frame ↔ key payload frame | two candidate committed bases for the live underlay — the loader must pick the ONE the capture pin merges (usable display → usable key payload → display as-is) |
| render-source kind ↔ projected frame | the store's physical render source is discriminated (real \| generated \| loop-placeholder); unknown variants must fail closed (exhaustive throw), loop-placeholder excluded, reference-only records (bytes undefined) must never throw |
| Studio capture pin source text ↔ contract test pins | the pin block (L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) are pinned as source text (`PhysicsPaintStudio.test.ts:7010`, `aquarelleLiftEraseContract.test.ts:488-493`, `aquarelleCoverSeamContract.test.ts:164`) |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-oqo-01 | Tampering | committed base resolution — `resolveAquarelleBaseFrame` (`roto/aquarelleFrameBytes.ts`) + loader `baseFrame` (`hooks/useRotoReferenceController.ts`) | medium | mitigate | pure resolver with the capture-pin precedence (usable display > threshold → usable key payload > threshold → display as-is); ONE `baseFrame` feeds paint bytes, content token, `setReferenceUrl` and `setRepaintBaseFrame`; `explicitBytes` still overrides only the painted bytes; pinned by resolver + loader tests (placeholder + payload, display-wins, null display + payload, dirty restore, explicit override, no-option legacy path) |
| T-261230-oqo-02 | Denial of Service | reference-only / placeholder frame records (`bytes` undefined/null, ≤256 bytes) | medium | mitigate | every byte check goes through `hasUsableFrameBytes` (never a bare `.bytes.length` read); `resolveAquarelleBaseFrame` returns the display as-is on reference-only records without throwing; tests pin `{}` / `{ bytes: undefined }` / `{ bytes: null }` inputs; the Studio pins on `hasUsableFrameBytes(` stay green; `physicalSourceKeyPayloadFrame` throws on an unknown kind (never silent content) |
| T-261230-oqo-03 | Tampering | Studio capture pin + `aquarelleKeyPayloadRef` source text (`PhysicsPaintStudio.tsx` L8788-8814, L11324-11353) | medium | mitigate | only the L414 import line and the L8798 local declaration change in the Studio; the pin blocks stay byte-identical and the contract pins run in the Task 1 verify selection; the removed declaration surfaces as a tsc duplicate-identifier conflict if left in place |
| T-261230-oqo-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency and no install task — `package.json`, lockfiles and `Cargo.toml` are untouched; the package-legitimacy gate is not triggered; ZERO edits anywhere under `packages/efx-watercolor/` (src, tests, probe, baselines) |
</threat_model>

<verification>
- `pnpm --dir app exec vitest run src/components/physic-paint/roto/aquarelleFrameBytes.test.ts src/components/physic-paint/hooks/useRotoReferenceController.test.ts src/components/physic-paint/hooks/rotoCompletionPaintGuard.test.ts src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` — green.
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir app exec vitest run` — green except the tolerated pre-existing failures (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` x8, `src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts`, flaky `physicPaintBridge.test.ts`).
- `git status --porcelain packages/efx-watercolor` — empty (ZERO package changes).
- `grep -c "export function resolveAquarelleBaseFrame" app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` == 1 — [HEAD=0 EXPECT==1].
- `grep -c "export const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;" app/src/components/physic-paint/roto/aquarelleFrameBytes.ts` == 1 — [HEAD=0 EXPECT==1].
- `grep -c "import { AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes } from './roto/aquarelleFrameBytes';" app/src/components/physic-paint/PhysicsPaintStudio.tsx` == 1 — [HEAD=0 EXPECT==1].
- `grep -c "export function physicalSourceKeyPayloadFrame" app/src/components/physic-paint/hooks/useRotoReferenceController.ts` == 1 — [HEAD=0 EXPECT==1].
- `[ "$(grep -c 'getKeyPayloadFrame' app/src/components/physic-paint/hooks/useRotoReferenceController.ts)" -ge 3 ]` (interface member + `load` call + `loadCachedRotoReferenceFrame` wiring) — [HEAD=0 EXPECT>=3].
- `[ "$(grep -c 'resolveAquarelleBaseFrame' app/src/components/physic-paint/hooks/useRotoReferenceController.ts)" -ge 2 ]` (import + `load` call) — [HEAD=0 EXPECT>=2].
- `[ "$(grep -c 'ONE resolved base' .claude/skills/efx-paint-parity-cache/SKILL.md)" -ge 1 ]` — [HEAD=0 EXPECT>=1].
- Live UAT (artist, screenshots — no automated UI test): the acceptance rows 1–8 in the SUMMARY.
</verification>

<success_criteria>
- oqo-01: `aquarelleFrameBytes.ts` exports `AQUARELLE_PLACEHOLDER_MAX_BYTES = 256` (the one threshold) and `resolveAquarelleBaseFrame` with the capture-pin precedence (usable display > threshold → usable key payload > threshold → display as-is; reference-only records never throw); `PhysicsPaintStudio.tsx` L414 imports `{ AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes }` from `./roto/aquarelleFrameBytes` and the local declaration is deleted; the capture pin (L11324-11353) and `aquarelleKeyPayloadRef` (L8799-8814) stay byte-identical; the pinned Studio contract tests stay green.
- oqo-02: `useRotoReferenceController.ts` exports `physicalSourceKeyPayloadFrame` (real/generated projected — real keeps `keyId`; loop-placeholder/null → null; unknown kind throws) and accepts the optional `getKeyPayloadFrame`; `load` resolves ONE `baseFrame` used for `paintBytes`, the content token, `setReferenceUrl` and `setRepaintBaseFrame`; `loadCachedRotoReferenceFrame` wires it from `currentInput.getPhysicalRenderSource`; a placeholder or null display with a usable payload paints the payload as the live underlay (and a dirty frame restores it); `explicitBytes` still overrides only the painted bytes; no-option behaviour unchanged.
- oqo-03: parity-cache SKILL.md law 9 + keywords + verification-gates bullet; Task 1 selection + tsc + full app vitest green except tolerated failures; `git status --porcelain packages/efx-watercolor` empty; SUMMARY with oqo-01..oqo-03 evidence and acceptance rows 1–8 PENDING.
- No new dependency, no persisted state, no codec/schema change, no dev server, no watch mode, no edit under `packages/efx-watercolor/`.
</success_criteria>

<assumption_delta_decision>
no change — the fix adds a pure resolver + one shared constant + an optional loader input; no persisted state, no schema/codec change, no new dependency; `packages/efx-watercolor` untouched; the capture pin source text stays byte-identical.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/261230-oqo-SUMMARY.md` when done
</output>
