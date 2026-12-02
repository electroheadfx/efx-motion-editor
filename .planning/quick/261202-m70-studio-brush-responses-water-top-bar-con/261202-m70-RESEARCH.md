# Quick Task 261202-m70: Studio brush responses — Research

**Researched:** 2026-12-02
**Domain:** Studio paint UI (Preact signals) + Rust-owned home catalog + `.mce` carry
**Confidence:** HIGH (all claims below verified by reading the cited files this session)

<user_constraints>
## User Constraints (condensed from 261202-m70-CONTEXT.md — read the verbatim source in the same directory)

### Locked Decisions (digest; exact default values live in CONTEXT.md `### Default responses`)
- Water top bar: Brush size, Flow, Bleed, Edges. Water Brush size default 150 px (per-tool default, session tool memory).
- Paint-tab exposure audit: render only what the active tool actually reads in the engine. Watercolor hides every unread row; the Medium-group Viscosity row is suspect — verify, do not assume. `aquarelleParamVisibility.ts` stays the ONE law shared by Paint tab and top bar; hiding never changes stored values or Reset sets.
- Session memory until quit or Paint-tab Reset: per brush response (full live settings, not just the 8 multipliers) + per tool (last response + full settings). Switching restores; first visit lands shipped defaults. Reset clears the active response's memory and re-applies its defaults (record + fiber defaults, one batch).
- Saved user responses: Paint tab "Save user setting" with a prefilled naming dialog (no auto-save). Brush tab gets a separate per-tool "User responses" section (divider + compact rows, inline rename, delete). Bundled Wootha tips only — a custom `wc/custom-*` tip is refused with a hint.
- Persistence: Rust-owned home catalog under `~/.config/efx-motion` (brush/script-library pattern: content-addressed files, atomic catalog rewrite, renderer sends opaque ids/payloads, never paths). Optional `.mce` field; on open, merge project responses into home (home wins on same-name conflict; incoming copy gets a suffix). Delete removes from project and home. No legacy migration shims.
- Default responses: replace `bristle-round` values in place (keep id/name "Gouache Round"); add Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft to the acrylic group; keep Pen 1B. Spreadsheet of exact values is in CONTEXT.md. Opacity is displayed opaque and stored inverted in `edgeFade`.
- Tip binding: `default` = procedural tip, no texture; Impasto soft → `wc/default-wootha-charcoal-017`, Impasto hard → `wc/default-wootha-charcoal-006`, Chalk → `wc/default-wootha-charcoal-006`, Fiber soft → `wc/default-wootha-050`.
- A response landing must not alter Water/Flow/Bleed/Edges/Viscosity/Refill from their current state.

### Claude's Discretion
Save-button placement/dialog chrome; user-response id scheme and catalog filename layout; test seams and fixtures; row audit methodology (evidence in the plan).

### Deferred / Out of scope
Paint engine, shaders, deposit/compositing math, recorded stroke schema — must not change. No `.mce` migration shims.
</user_constraints>

## Summary

This is a five-seam UI + persistence task on top of an already-mapped engine. The research answers one surprise and one risk. Surprise: the artist's suspicion about the watercolor Viscosity row is **refuted** — Viscosity is read by the fluid sim on every wet path (`Engine.ts:4886-4895`, `:4943`), so no watercolor row gets hidden by the audit; the real Water-tool gap is the opposite direction — the Water tool reads `P.water` (`Engine.ts:3633-3634`) but its row lacks `water: true`, so the Paint tab never shows it. Risk: saved responses must cross realms — the Brush/Paint tabs live in the Studio child realm, while `.mce` is built in the main realm; the proven transport is `app/src/stores/aquarelleBrushCatalog.ts` (main owns + publishes, Studio applies).

**Primary recommendation:** Extend, never duplicate: (1) add `water: true` to the Water row in `aquarelleParamVisibility.ts` and add `'water'` to the top-bar `toolOwnsSettings`; (2) widen `aquarelleBrushResponseMemory` from 8 multipliers to a full-settings snapshot and add a per-tool memory record; (3) clone `brush_library.rs` into a `brush_responses` Rust command family plus a main-realm store mirroring `aquarelleBrushCatalog`'s publish/apply; (4) add one optional opaque `.mce` field and update the `mceFieldContract` exact list; (5) extend `BrushDefaults`/`BRUSH_PRESETS` and `isBristleResponse`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Row exposure law | Renderer shared selector (`aquarelleParamVisibility.ts`) | — | One law for Paint tab + top bar |
| Session memory | Renderer (Preact signals, in-memory) | — | Dies on quit by design |
| Saved responses catalog | Rust (Tauri commands, `~/.config/efx-motion`) | Renderer store (opaque ids) | Renderer never touches package/cache paths |
| `.mce` carry + merge | Main realm (`projectStore`) + Rust `MceProject` | — | Package IO is main-realm + Rust |
| Landing bags / presets | Engine package data (`brushes.ts`) | Renderer landing seam | Compile-time table data only |

## Standard Stack

No new packages. Existing stack: Preact + `@preact/signals` 2.11.3, vitest 2.1.9 (app + engine), Tauri 2 Rust commands with serde.

**Package Legitimacy Audit:** not applicable — this phase installs nothing. No `[ASSUMED]` package names anywhere in this research.

## Engine-Binding Audit (Question 1)

### Water tool — the real fluid set

| Key | Engine evidence | Verdict |
|-----|----------------|---------|
| `water` | `Engine.ts:3633-3634` — `const reservoir = 0.25 + 0.75 * Math.exp(-s.travelled / ((3 + 4 * P.water) * b.capacity));` and `const amp = (0.35 + 0.65 * P.water) * ...` [VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:3631-3645] | **Live; missing from the row table** (the `water` row has no `water: true`, so the Water context never renders it) |
| `flow` | `Engine.ts:3641` — `if (moving) this.splatVelocity(x, y, r * 1.15, vx, vy, (15 + P.flow * 95) * b.flow);` and `:3643` `(6 + 26 * P.flow)`; also the sim `:4907` `4 + flow * 22` [VERIFIED: Engine.ts:3641-3644, :4886-4907] | Live |
| `viscosity` | `Engine.ts:4895` — `Math.exp(-dt * (3.0 - flow * 2.4 + viscosity * 12.0))`; `:4943` — `uSpread: 0.12 * (1 - viscosity * 0.9)` [VERIFIED: Engine.ts:4886-4895, :4943] | Live |
| `dry` | `Engine.ts:4942` — `Math.exp(-dt / this.dryTau())` [VERIFIED: Engine.ts:4942] | Live |
| `bleed` / `edge` | `Engine.ts:4970-4971` (`uBleed`, `uEdge: edge * 1.4` on advectInk) and `:4999-5000` (advectCover) [VERIFIED: Engine.ts:4970-4971, :4999-5001] | Live |
| `granulation` | `Engine.ts:5002` (advectCover) + `:5091` (display) [VERIFIED: Engine.ts:5002, :5091] | Live; already exposed as the FIXED Grain top row, hidden from groups |

Current test pin: `const W_KEYS = 'viscosity|dry|flow|bleed|edge';` [VERIFIED: app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts:63]. After the audit the Water row set becomes `viscosity|water|dry|flow|bleed|edge` (Grain stays a fixed row). The top bar shows only the artist's four: size, flow, bleed, edges.

### Watercolor — the Viscosity suspicion is refuted

The watercolor set is `const P_W = 'viscosity|load|water|dry|flow|bleed|edge';` [VERIFIED: aquarelleParamVisibility.test.ts:62]. Every one of the seven has an engine binding: `load` (pigment deposit), `water` (wet deposit amp at `Engine.ts:3634`), `dry` (`:4942`), `flow`/`viscosity`/`bleed`/`edge` via the sim that the watercolor stroke's own wetness wakes (`brushWet` at `Engine.ts:3623` deposits wet for every non-bristle paint tool). **Outcome: keep Viscosity; record the binding evidence in the plan.** The plan must document the audit trace per tool; the engine read is the arbiter.

## Session Memory (Question 2)

**Existing seam to extend, not parallel:** `aquarelleBrushResponseMemory` — `signal<Readonly<Record<string, AquarelleToolOverrides>>>` [VERIFIED: app/src/components/physic-paint/view/aquarelleRecordState.ts:673-675]. `selectAquarelleTip` already remembers the outgoing brush and restores the incoming one before the same-id early return [VERIFIED: aquarelleRecordState.ts:854-897]. What it stores today is only `AquarelleToolOverrides` (8 multipliers) — widen the entry to the full live-settings snapshot (every `AQUARELLE_GLOBAL_KEYS` value, the selected texture id, and the visible-params set). `AQUARELLE_GLOBAL_KEYS` is the authoritative key list [VERIFIED: aquarelleRecordState.ts:166-193].

**Per-tool memory:** today only `aquarelleLastTipByGroup` / `aquarelleLastBrushFamilyTipId` (session, never persisted) [VERIFIED: aquarelleRecordState.ts:389-390]; the requested "last response + full settings" per tool is a new record keyed by `AquarelleTool`, extended onto the same store. The Water 150 px default lands through the ONE px law: `aquarellePaintCanonicalFromPx(diameterPx)` [VERIFIED: aquarelleRecordState.ts:1010] — first visit to Water (no memory) lands size = canonical(150).

**Reset:** `onReset` restores the active medium record and appends the four fiber defaults in one batch [VERIFIED: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx:212-223]. The new step is: clear the active response's memory entry FIRST (so switching away and back does not re-restore the drifted values), then the existing batch. Never writes size — the new per-tool memory must respect that (Water's size memory is the per-tool slot, not the response bag).

## Saved User Responses + Persistence (Question 3)

**Rust template (clone the shape, new module):** `brush_library.rs` derives its root locally — `library_root() -> ... .join(".config/efx-motion/brushes")` [VERIFIED: app/src-tauri/src/commands/brush_library.rs:132-135], content files are `{digest}.webp` with `valid_digest` = exactly 64 lower-case hex [VERIFIED: brush_library.rs:147-152], a single-flight `Mutex` serialises mutations [VERIFIED: :154-165], and the strict-mutation vs lenient-scan split is documented: "Read `catalog.json` for a MUTATION — never for the scan" [VERIFIED: :167-180]. Commands register in `lib.rs` at lines 977-981 [VERIFIED: app/src-tauri/src/lib.rs:977-981]. The renderer never passes a path: "Derived HERE only — no command ever takes a path from the renderer (T-07)" [VERIFIED: brush_library.rs:129-131].

**Renderer transport (the cross-realm risk):** `aquarelleBrushCatalog.ts` lives in `app/src/stores/` because "BOTH realms import it — the main window owns the library and publishes the snapshot, the Studio child applies it" [VERIFIED: app/src/stores/aquarelleBrushCatalog.ts:18-21], via `publishBrushCatalog()` / `applyBrushCatalogPayload` and the `PHYSIC_PAINT_BRUSH_CATALOG_EVENT` bridge [VERIFIED: aquarelleBrushCatalog.ts:332-333, bridge/usePhysicsPaintParentBridge.ts:218-230]. Saved responses follow the same shape: a main-owned store + one payload, so opening/closing a project never clears the home catalog and the Studio never owns a truth the main realm can't emit into `.mce`.

**`.mce` field:** add one optional opaque field to both mirrors — TS `MceProject` (next to `efxPaint` at `app/src/types/project.ts:62`) and Rust `MceProject` (`#[serde(default, rename = "efxPaint", skip_serializing_if = "HashMap::is_empty")] pub efx_paint: HashMap<String, Value>` is the precedent [VERIFIED: app/src-tauri/src/models/project.rs:53-57]). The contract test pins the exact member list — it must be updated in the same change: `expectMemberKeys('MceProject', [... 'motion_blur', 'efx_paint_documents', 'formatVersion', 'projectId', 'efxPaint'])` [VERIFIED: app/src/lib/mceFieldContract.test.ts:423-427]; the same test still forbids `brushPack` in both languages [VERIFIED: :428-429] — the new field name must be distinct (e.g. `brushResponses` / `brush_responses`).

**Emit/read sites:** `buildMceProject()` fills the manifest at `app/src/stores/projectStore.ts:269` (flows through `buildPackageManifest` untouched — opaque); `openProject` reads `result.data` from line 1096 onward and guards every leg with the `openRequestSeq` token (1097-1192) [VERIFIED: projectStore.ts:1096-1192]. The merge-into-home step belongs after the format gate (line ~1110) and must await its Rust command behind the same token checks. Merge semantics are Rust-side: home wins on same-name conflict, incoming copy suffixed; delete removes the home row and the project copy is omitted on next save.

## Landing Bags, Presets, Texture Binding (Question 4)

`BrushDefaults` today [VERIFIED: packages/efx-watercolor/src/playground/brushes.ts:21-37]: `sizePx, grain, load, pickup, opacity, dry, feather, featherNoise, featherFalloff, emboss, color`. It must gain `textureId?: string | null`, `edgeBlur?`, `edgeBlurFalloff?`, `fiberWarp?`, `fiberLine?`, `fiberCell?`, `fiberValue?`.

`applyAquarelleBrushDefaults` [VERIFIED: aquarelleRecordState.ts:337-361] maps the bag onto `aquarelleParams` with ONE compare-then-write spread; opacity lands inverted — `if (bag.opacity !== undefined) partial.edgeFade = 100 - bag.opacity;` [VERIFIED: :347-349]. `grain→granulation`, `load→load`, `pickup→pickup`, `dry→dry`, `feather*→feather*`, `emboss→emboss`; the new keys map 1:1. Texture binds OUTSIDE the spread via `setAquarelleSelectedTextureId(textureId)` (compare-then-write) [VERIFIED: aquarelleRecordState.ts:706-709] and only when the bag names it, so a bag without `textureId` never rewrites the artist's texture.

Current `bristle-round` bag to replace in place, id/name kept: `defaults: { sizePx: 40, load: 100, pickup: 100, dry: 0, feather: 100 }` [VERIFIED: brushes.ts:517-519]. New presets append to `BRUSH_PRESETS` [VERIFIED: :402] spreading `ACRYLIC_RESPONSE_PHYSICS` [VERIFIED: :388-400]; `bristle-round` must remain the FIRST acrylic preset (the Brush family's landing brush, comment at :526-527).

**Key approval point:** `export function isBristleResponse(b: { id: string; textureId?: string | null }): boolean { return b.id === 'bristle-round' || b.id === 'pen'; }` [VERIFIED: brushes.ts:317-319]. The six new acrylic responses MUST satisfy this predicate or they run the non-bristle fluid path and their Edge/Fiber laws never bind. Extend the id list (or switch to the group predicate `brushGroupOf(preset) === 'acrylic'`), pin every new id in `brushes.test.ts`, and surface this as a data-layer engine-package change in the plan (it changes which engine path an id takes, never the shader/deposit math). Caution: the tip-source pin matches the FIRST `*bristle*` function declaration [VERIFIED: brushes.ts:313-315].

Bundled tip ids verified in the manifest: `wc/default-wootha-charcoal-017` [VERIFIED: app/src/assets/brush-tips/manifest.json:99-101], `wc/default-wootha-charcoal-006` [VERIFIED: :79-81], `wc/default-wootha-050` [VERIFIED: :59-61]. The Save gate mirrors `isValidBundledId`: `id.startsWith('wc/default-') && !id.startsWith('wc/custom-')` [VERIFIED: app/src/stores/builtinBrushTips.ts:108-111].

## UI Integration Points (Question 5)

- **Water top bar:** `const toolOwnsSettings = activeTool === 'brush' || activeTool === 'watercolor' || activeTool === 'lift';` [VERIFIED: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx:499-500] — Water renders NO cluster today (comment :493-498). Add `'water'`; render the px-true size slider (pattern at :611) plus Flow/Bleed/Edges gated by `isAquarelleParamRowVisible(activeTool, mediumId, key)` — the same selector the panel uses [VERIFIED: PhysicsPaintTopBar.tsx:507-515]. Do NOT add Water/Viscosity/Dry to the bar (CONTEXT lists four).
- **Paint-tab Save:** AquarelleGlobalsPanel near the leading Reset (rendered :274-288); naming dialog via the existing floating-sheet seam `setAquarelleSettingsModalOpen` [VERIFIED: aquarelleRecordState.ts:647-651].
- **Brush-tab user section:** WatercolorBrushLibrary maps `brushSectionsForTool(activeTool)` into card sections [VERIFIED: WatercolorBrushLibrary.tsx:361-367; brushToolFamily.ts:47]; the pick seam is `pickAquarelleBrush(presetId)` [VERIFIED: aquarellePaintControls.ts:88]. Add a separate section with divider + compact rows, not the `BrushCard` grid (`BrushCard` pick at WatercolorBrushLibrary.tsx:260-279).
- **Cross-realm:** both tabs are Studio-realm; use the `aquarelleBrushCatalog` publish/apply pattern (above).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Row visibility | A second list in the top bar | `isAquarelleParamRowVisible` | One law; drift is the documented failure mode |
| Sliders | New control components | `TopBarSlider` | Existing px-true size + row pattern |
| Naming dialog | New modal stack | `setAquarelleSettingsModalOpen` floating sheet | Existing popover/dialog patterns |
| Home catalog | FS access from the renderer | `brush_library.rs` pattern (atomic rewrite, strict read, lock) | Renderer plugin-fs cannot touch package/cache paths |
| Cross-realm state | Event bus of ad-hoc messages | `aquarelleBrushCatalog` publish/apply + typed bridge payload | One typed precedent |

## Common Pitfalls

1. **New acrylic ids failing `isBristleResponse`** — they paint with the fluid path; looks like "wrong brush" only at UAT. Pin each id.
2. **Reset not clearing response memory** — Reset then switch-away-and-back re-restores the drifted values. Clear the active entry first.
3. **`.mce` contract test** — `mceFieldContract.test.ts:423-427` pins the exact member list and :428-429 forbids `brushPack`; update both mirrors + the test in one change.
4. **Symlinked/oversized catalog** — the strict mutation read refuses symlinks and oversized documents [VERIFIED: brush_library.rs:167-182]; a naive clone that degrades to empty would serialize an empty catalog and orphan files.
5. **Response landing overwriting fluid keys** — the bag spread only writes named keys; keep the shipped default bags free of `water/flow/bleed/edge/viscosity/refill` (the `pickup: 100` in the Gouache bag is bristle-only by law).
6. **Render-body signal writes** — memory restore must run in event handlers/seams, compare-then-write, per `efx-preact-reactivity`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The "landing must not alter fluid keys" rule is scoped to the shipped default bags; saved responses snapshot the user's visible params as-is | Session / Defaults | Saved watercolor responses would exclude their own fluid rows — rework of snapshot scope |
| A2 | The new `.mce` field name is free (`brushResponses`/`brush_responses`); CONTEXT names no field | Persistence | Contract test churn only |
| A3 | Top bar shows only size/flow/bleed/edges for Water; Viscosity/Water/Dry stay Paint-tab-only | Top bar | One-line add if the artist wants more |
| A4 | Pen stays outside the top-bar cluster (not in scope) | Top bar | Out-of-scope change |
| A5 | App typecheck is `pnpm --dir app exec tsc --noEmit` (`build` script runs the same) | Validation | Wrong gate command — harmless |

## Open Questions (RESOLVED)

1. **Does the user-response snapshot exclude fluid keys for watercolor responses?** RESOLVED (CONTEXT "Research resolutions"): saved user responses snapshot ALL params visible for the active tool exactly as shown (including fluid rows for Water/Watercolor). The "landing must not alter Water/Flow/Bleed/Edges/Viscosity/Refill" rule applies to the six shipped default bags only, never to user saves.
2. **`isBristleResponse` extension vs group predicate:** RESOLVED (CONTEXT "Research resolutions"): an EXPLICIT id list for the five new acrylic responses plus the existing `bristle-round` and `pen` (no group predicate), and every new id is pinned in `brushes.test.ts`.
3. **Cross-realm transport granularity:** RESOLVED (CONTEXT "Research resolutions"): ONE payload for the whole per-tool saved-response catalog, mirroring `aquarelleBrushCatalog`'s publish/apply; the merge/delete semantics live Rust-side either way.

## Environment Availability

| Dependency | Required By | Available | Fallback |
|------------|------------|-----------|----------|
| Node + pnpm | app/engine tests, typecheck | ✓ (used throughout repo) | — |
| Rust toolchain (`cargo test`) | new Tauri command tests | ✓ (app/src-tauri builds today) | — |
| Dev server | — | — | Never run it (CLAUDE.md: the user runs the server) |

## Validation Architecture

`workflow.nyquist_validation: true` in `.planning/config.json` [VERIFIED: .planning/config.json:13].

| Property | Value |
|----------|-------|
| Framework | vitest 2.1.9 (app + `packages/efx-watercolor`) |
| Quick run | `pnpm --dir app exec vitest run <file>` and `pnpm --dir packages/efx-watercolor exec vitest run <file>` (the app `test` script is bare `vitest` = WATCH — never use it) |
| Full suite | `pnpm --dir app exec vitest run` + `pnpm --dir packages/efx-watercolor exec vitest run` + `cargo test` (in `app/src-tauri`); the app suite is long → background it |
| Typecheck | `pnpm --dir app exec tsc --noEmit` |

Requirement → test map (existing pins to extend first, new files in Wave 0):

| Behavior | Test type | Where |
|----------|-----------|-------|
| Water row set incl. `water`; Viscosity kept | unit | `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` (W_KEYS :63) |
| Water top bar = size/flow/bleed/edges | unit | new top-bar test (existing top-bar tests dir) |
| Full-settings memory restore + per-tool memory | unit | `aquarelleRecordState.restore.test.ts` (exists) + new |
| Reset clears active response memory | unit | `AquarelleGlobalsPanel.test.ts` (exists) |
| Saved responses CRUD + merge + suffix | Rust unit + IPC store | new `brush_responses.rs` tests + new store test |
| Save gate refuses `wc/custom-*` | unit | new |
| `.mce` field round-trip + contract list | unit + Rust | `app/src/lib/mceFieldContract.test.ts:423-427` + project model test |
| Six defaults exact values / tips / `isBristleResponse` | unit | `packages/efx-watercolor/src/playground/brushes.test.ts` |

Wave 0 gaps: new Rust module test file; new top-bar test; new saved-responses store test; `BrushDefaults`/preset pins.

## Security Domain

`security_enforcement` absent from config → enabled. Local desktop app: no auth/session/access-control tiers. Applicable ASVS category: **V5 Input Validation** — response id charset, name normalization + length cap, count cap, opaque payload validation (the Rust catalog is a trust boundary; the `.mce` field is untrusted project input and must be validated on merge: bundled-tip prefix only, bounded entries, normalized names). Path law: ids never become paths unscoped (digest-style validation, `valid_digest`-style charset), symlinked files refused [VERIFIED: brush_library.rs:145-152, :180-182]. Threat patterns: path traversal via response id/name (STRIDE Tampering — mitigate with charset + fixed root join), symlink catalog swap (mitigate with `reject_symlink`), hostile `.mce` payloads (mitigate with serde defaults + bounded parse + refusal).

## Sources

### Primary (HIGH — read this session)
- `packages/efx-watercolor/src/playground/Engine.ts` (sim bindings :3623-3645, :4886-5091); `brushes.ts` (:21-37, :300-319, :388-400, :517-531)
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` + `.test.ts`; `aquarelleRecordState.ts`; `AquarelleGlobalsPanel.tsx`; `PhysicsPaintTopBar.tsx`; `WatercolorBrushLibrary.tsx`
- `app/src/stores/aquarelleBrushCatalog.ts`; `builtinBrushTips.ts`; `app/src/assets/brush-tips/manifest.json`
- `app/src-tauri/src/commands/brush_library.rs`; `src/lib.rs`; `src/models/project.rs`
- `app/src/lib/mceFieldContract.test.ts`; `app/src/stores/projectStore.ts`; `app/src/types/project.ts`; `.planning/config.json`

### Secondary
- CONTEXT.md (same directory) — the locked decisions and exact default values

## Metadata

**Confidence breakdown:** Stack HIGH (in-repo, no installs); architecture HIGH (every seam read); pitfalls HIGH (derived from read code + project memory).
**Research date:** 2026-12-02. **Valid until:** ~2027-01-02 for repo seams (fast-moving Studio area — re-verify line numbers if files changed).
