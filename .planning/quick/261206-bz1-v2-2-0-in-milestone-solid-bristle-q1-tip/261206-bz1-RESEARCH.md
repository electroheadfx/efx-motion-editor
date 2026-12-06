# Quick 261206-bz1: v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer) — Research

**Researched:** 2026-12-06
**Domain:** efx-watercolor brush-preset table + medium-engine probe harness
**Confidence:** HIGH (code paths, pins, probe mechanics) / MEDIUM (landing-bag value mapping — discretionary by CONTEXT)

## Summary

Q1 is a **compile-time table addition, not a law change**: one `bristle-solid` row in `BRUSH_PRESETS` (before `pen`), one id in `BRISTLE_RESPONSE_IDS`, a landing bag applied by the existing m70 machinery, and additive probe work in `tipLaw.mjs` (+ bundled-mask plumbing) to carry the frozen 261203-h8x bars onto the new brush. No shader, Engine, codec or record edit is needed — every marker site is already id-agnostic and keyed off `isBristleResponse` / `isTexturedBristleResponse`.

The three real work items: (1) land the bag and add the id without tripping the compile-time pins (an exhaustive list is below, with exact lines); (2) extend `tipLaw.mjs` additively — its `CELL`/`GATE` names are hardcoded and **gate-name collision is the main trap** because BAR-IDENTITY/BAR-SHIPPED-DEFECT read committed `baselines/tip-law-off-textured.json`, which is brush-specific; (3) register a real bundled `wc/default-*` mask in the probe page — the probe registry only knows `probe/tip-ab` (probe.ts:9211, 9275-9281), so a `--texture wc/default-*` capture would silently photograph the procedural fallback.

**Primary recommendation:** 16-key bag (six-bag shape: no `feather`, no `color`, no fluid keys) seeded from MAGENTA_BRISTLES; procedural `bristleTip`, `textureId: null`; run the default-cell tipLaw sweep unchanged (identity byte-identical) plus a non-default sweep on `bristle-solid` with the live-off arm as its shipped reference; probe the bundled mask via base64-in-pageQuery registration; finish with Studio UAT.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Task Boundary
v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer), per
`SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q1. One selectable
Solid Bristle response painting through the shipped per-bristle gather and the
shipped tip pipeline. No new pass, no new target, no clump law. The 261203-h8x
tip law is frozen — reuse `tipStrokeAnchored`, never re-derive; existing brushes
stay byte-identical; no reference tip asset; no new pass/target; no dev server;
no push. Gates: identity digests, per-stroke determinism, BEAD-GONE /
CONTINUITY / ACROSS non-collapse, Studio UAT.

### Locked Decisions

**Landing bag values (LOCKED)**
- Seed `bristle-solid`'s `defaults` bag from the study's stored
  reference-session panel values — the set labelled `MAGENTA_BRISTLES` in
  `brush-demo/src/app.jsx` (README §98): size 120, opacity 1, load 0.43,
  dryness 0.26, flowJit 0.86 (plus the study-only fields that have no Studio
  control), mapped onto the existing controls (size, load, pickup, dry, emboss,
  grain, feather, fiber, edgeBlur).
- **No colour is ported.** The study's `'#e020d0'` is test ink only; the
  landing bag has no colour field and the response paints with the artist's
  selected pigment.
- `DRY_BRISTLES` is a demo chip only — not the landing source.

**Tip-law probe target (LOCKED)**
- Do BOTH: extend `tipLaw.mjs` with `--brush` / `--texture` arguments whose
  defaults reproduce the existing behavior cell byte-identically (BAR-IDENTITY
  still passes).
- Run BEAD-GONE / CONTINUITY / ACROSS on `bristle-solid` + `probe/tip-ab`
  (same deterministic instrument as 261203-h8x), AND probe the production
  textured binding with a bundled `wc/default-*` mask.

**Library row placement (LOCKED)**
- Append `bristle-solid` **before Pen 1B** — Pen stays last (the m70 pattern).
- No existing id renamed or reordered; `bristle-round` stays the acrylic
  group's first preset (the family's landing brush never moves).

### Claude's Discretion
- Exact mapping of the study's non-matching fields (bristles, drag, viscosity,
  length) onto the Studio controls, guided by the study's meaning of each field.
- Procedural `bristleTip` stays the default tip (`textureId: null`); textured
  tips opt into the anchored law automatically through `BRISTLE_RESPONSE_IDS`
  + `isTexturedBristleResponse`.
- Which bundled `wc/default-*` mask to use for the production-binding probe.

### Deferred Ideas (OUT OF SCOPE)
None recorded in CONTEXT.md. Out-of-scope per Task Boundary: any new render
pass, render target, clump law, reference tip asset, dev server, or push; UI
sliders, new record fields, pressure/packaged-cost work (SPEC §Q1 non-goals,
`SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md:97-99`).
</user_constraints>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Response identity & physics | engine package, compile-time table (`BRUSH_PRESETS`, `BRISTLE_RESPONSE_IDS`) | — | table is the read-time authority; no serializer, no `.mce` field (brushes.ts:14-19, 129-134) |
| Landing bag application | app store (`applyAquarelleBrushDefaults` on a pick) | engine `BrushDefaults` interface | bag is compile-time UI landing data (brushes.ts:21-50; aquarelleRecordState.ts:346-385) |
| Tip sampling / marker law | engine shader + brushBridge (FROZEN) | — | 261203-h8x; reuse `tipStrokeAnchored`, never re-derive (brushes.ts:161-168; brushBridge.ts:124, 135-142) |
| Gate verification | dev harness (headless Chrome WebGL2 probe) | — | medium-engine probe; no app server (run.mjs:1000-1014) |

## Findings — Focus 1: Landing-bag application path (m70 precedent)

**Pick path (the order is the law): tip → record → BAG → commit.**
`pickAquarelleBrush` calls `selectAquarelleTip(presetId)` (aquarellePaintControls.ts:89), conditionally `applyAquarelleMedium(incomingGroup)` when the group differs (91-93), then `applyAquarelleBrushDefaults(presetId)` (94), then commits `{brushId, toolOverrides}` (95-101). The order comment is at aquarellePaintControls.ts:80-84. A same-group pick (any acrylic row after `bristle-round`) writes no medium record and reloads the bag unconditionally.

**Bag application — `applyAquarelleBrushDefaults` (aquarelleRecordState.ts:346-385):**
- **MEMORY-FIRST**: a session-edited response restores its edited entry and never re-lands the bag — first visit only (348-355, `const remembered = aquarelleBrushResponseMemory.value[presetId]`). A fresh `bristle-solid` first pick takes the bag path.
- Bag lookup: `const bag = preset?.defaults; if (!bag) return;` (356-358) — a bagless/unknown pick is a total no-op (test: aquarelleBrushDefaults.test.ts:429-446 uses `'round'` and an unknown id).
- Field mappings, verbatim (aquarelleRecordState.ts:359-377):
  - `sizePx` → `partial.size = aquarellePaintCanonicalFromPx(bag.sizePx)` (360; conversion law at 1326-1332 — canonical diameter from px via `aquarellePaintFullPressureSize()` / `aquarelleWorkingHeight`).
  - `grain` → `partial.granulation` (361); `load` → `load` (362); `pickup` → `pickup` (363).
  - **Opacity inversion**: `if (bag.opacity !== undefined) partial.edgeFade = 100 - bag.opacity;` (364-366) — the bag stores DISPLAYED 0..100 (100 = opaque); the store key is transparency.
  - `dry` 367, `feather` 368, `featherNoise` 369, `featherFalloff` 370, `edgeBlur` 371, `edgeBlurFalloff` 372, `fiberWarp` 373, `fiberLine` 374, `fiberCell` 375, `fiberValue` 376, `emboss` 377.
  - Compare-then-write single spread (378-382); **textureId PRESENCE law**: `if (bag.textureId !== undefined) setAquarelleSelectedTextureId(bag.textureId)` (383) — absent leaves the current texture untouched, `null` clears to procedural. Interface doc: brushes.ts:42-47.
  - Colour sink: `if (bag.color !== undefined) brushDefaultsColorSink?.(bag.color)` (384) — Pen only; the new bag must not name `color` (CONTEXT locked).

**`BrushDefaults` interface fields** (brushes.ts:21-50, verbatim excerpt):
```
  /** Visible Brush size diameter in px (1..512), converted at application time. */
  sizePx?: number;
  /** Medium-scale 0..100 landing values (the params bag's own scale). */
  grain?: number;
  load?: number;
  pickup?: number;
  /** The Opacity row's displayed 0..100 (100 = opaque); the app store inverts it. */
  opacity?: number;
  dry?: number;
  feather?: number;
  featherNoise?: number;
  featherFalloff?: number;
  emboss?: number;
  edgeBlur?: number;
  edgeBlurFalloff?: number;
  fiberWarp?: number;
  fiberLine?: number;
  fiberCell?: number;
  fiberValue?: number;
  textureId?: string | null;
  color?: string;
```
Note the bag's `grain` lands `granulation` (the paper-tooth/graining control) — it is NOT the preset's `grain` physics field.

## Findings — Focus 2: Compile-time pins (every list that must change)

**Engine package — `packages/efx-watercolor/src/playground/brushes.test.ts`:**

| Pin | Lines | Change required |
|-----|-------|-----------------|
| `CLASSIFICATION` (18 ids restated) | 72-91 | add `'bristle-solid': 'acrylic'` before `pen` (guards `toHaveLength(CLASSIFICATION.length)` at 237) |
| `NEW_IDS` (7 acrylic ids, table order) | 111-119 | insert `'bristle-solid'` between `'bristle-fiber-soft'` and `'pen'`; update the "seven acrylic responses" comment (109-110) |
| `expect(seen.size).toBe(18)` | 252 | → 19 |
| order pins | 257-264 | table order = LEGACY_IDS then NEW_IDS (262) — automatic once NEW_IDS is right |
| sections pin | 268-275 | `[legacy ids], NEW_IDS` (271-274) — automatic |
| `SIX_BAGS` + six-bag pin | 486-595 / 597-610 | add the `bristle-solid` bag entry; each entry must be **exactly 16 keys** (15 values + `textureId`), names **no `color`**, **no `feather`**, no fluid keys (602-608). Rename `SIX_BAGS` → seven (cosmetic) |
| texture-binding pin | 612-625 | add `expect(...('bristle-solid')!.textureId).toBeNull()` |
| Pen bag pin | 627-668 | unchanged (17 keys incl. `feather`+`color`) |
| "no bag on any other preset" | 670-675 | skips `NEW_IDS` — passes once the id joins NEW_IDS |
| pressureLink / speedLink pins | 383-390 (384-385) / 416-430 | `linked.map(id)).toEqual(NEW_IDS)` — automatic; `ACRYLIC_RESPONSE_PHYSICS` supplies `pressureLink: 0` / `speedLink: 0` |
| tip-source pin | 327-335 | `source.match(/function\s+(\w*[Bb]ristle\w*)\s*\(/)` matches the **FIRST** `*bristle*` function — safe because a preset row adds no function and `BRISTLE_RESPONSE_IDS` is declared after `bristleTip` on purpose (brushes.ts:338-339). Never insert a bristle-named function before brushes.ts:302 |

**App package:**

| Pin | Lines | Change required |
|-----|-------|-----------------|
| `PRESET_IDS` (18 ids, catalog order) | aquarellePresetSelection.test.ts:67-86 (`'pen'` at 85) | insert `'bristle-solid'` between 84 (`'bristle-fiber-soft'`) and 85 (`'pen'`); length check at 90 is automatic |
| `brushMenuPresets('brush','brush')` acrylic array (7 ids) | PhysicsPaintBrushMenu.test.ts:48-56 (comment 46-47) | insert `'bristle-solid'` before `'pen'` |
| `EXPECTED_COUNTS = [11, 7]` | brushGroups.test.ts:175 (counts pin 267) | → `[11, 8]`; rendered-length pin 277-279 is dynamic |
| `SIX_BAGS` app-side | aquarelleBrushDefaults.test.ts:102-... (loop 324-355) | add the new bag entry for parity. `ExpectedBag.pigment` holds the bag's **`load`** value and `grain` holds **granulation** (loop asserts 333-334); the loop also asserts no bag names `feather`/`lift` (347-352) — the new bag complies |

**No change needed (verified):** `brushResponseThumbAssets.ts:22-30` (7-id thumb map; unknown id → `null` → generic canvas thumb path); `aquarelleBrushResponses.ts:400` `captureBasePresetId()` fallback `'bristle-round'`; `DEFAULT_TIP_ID`/`ACRYLIC_DEFAULT_TIP_ID = 'bristle-round'` (aquarelleRecordState.ts:246, 255); aquarelleToolFamily.test.ts behavior pins center on `bristle-round` (190-215, 297-310); `PhysicsPaintBrushPicker.test.ts:155` uses `BRUSH_PRESETS.length` dynamically; `strokeSettingsModel.test.ts` has no preset list.

**Probe harness pins that must survive edits** (`probe/medium-engine/harness.test.ts`, `expectContains` source scans): run.mjs `"const brushFlag = args.indexOf('--brush')"` (591); the three `--texture` strings (1815-1817); probe.ts `"const TIP_PROBE_ID = 'probe/tip-ab'"`（1823) and `"function registerProbeTip(): void {"` (1832); `'brush: resolvedBrush ?? null,'` (613). All additive-safe if existing lines are kept.

## Findings — Focus 3: Probe harness mechanics

**run.mjs already accepts both operands** — no run.mjs flag work is needed for the sweep itself:
- `--brush` (run.mjs:575-583): rejects only empty/missing token; "the page resolves the id against BRUSH_PRESETS and throws with the known list" (575-577).
- `--stroke-size` (595-619): 1..2048, allowed on `bristle-tip` (613).
- `--texture` (694-711): "a selector, never a file path" (694-697); non-empty id; `bristle-tip` only.
- `--tip-law` (713-730), `--tip-mult` (732-750): bristle-tip only.

**probe.ts resolves the new row with zero probe edits**: it imports `BRUSH_PRESETS` (probe.ts:244); `resolvedBrush` defaults `bristle-tip` to `'bristle-round'` and `--brush` wins (9644-9662); `readBrush` throws on an unknown id naming the known list (10722-10730). The report echoes `brush: resolvedBrush ?? null` (10484, 10638).

**tipLaw.mjs is where the additive work lives** (all anchors read this session):
- `CELL` (125-132, verbatim):
```
const CELL = Object.freeze({
  scenario: 'bristle-tip',
  brush: 'bristle-round',
  strokeSize: 80,
  sheet: 1024,
  texture: 'probe/tip-ab',
  tipMult: 0.15,
})
```
- `renderCell` hardcodes `'--brush', CELL.brush` (230) and `'--texture', CELL.texture` (236), and echo-checks `report.brush !== CELL.brush` (257-259) and `report.tipTextureId !== CELL.texture` (270-271). These are the only places the flags must flow through.
- `readFlag` is defined at 172-181, `--sweep <label>` is required at 183-187 — flag reads for `--brush`/`--texture` can be inserted right after 187, defaulting to `CELL.brush` / `CELL.texture` (CELL is defined above at 125).
- `GATE` names are fixed strings (205-211):
```
const GATE = Object.freeze({
  offTextured: 'tip-law-off-textured',
  onTextured: 'tip-law-on-textured',
  offPlain: 'tip-law-off-plain',
  onPlain: 'tip-law-on-plain',
  onRepeat: 'tip-law-on-repeat',
})
```
- **Collision trap**: BAR-SHIPPED-DEFECT reads the committed pre-change capture `baselines/tip-law-off-textured.json` (288-300) and BAR-IDENTITY compares the fixed gates against committed baselines (586-596). Those baselines are **bristle-round @ stroke-size 80 / probe/tip-ab** captures (digests f69b420b / a0d30295 / 031b4ac5 / de9827d4). A non-default brush/texture run MUST NOT write `/tmp/medium-engine/tip-law-off-textured.json` — derive the gate names from the required `--sweep <label>` when the operands differ from CELL (never collide with the ladder names `tip-law-off|on-s<size>`, ladderGate 214-215), and use the **live off capture as the shipped arm** for the non-default cell (the ladder's own pattern, 416-435) instead of the committed baseline.
- With **no** flags the spawn args and gate names must stay exactly as today (defaults path byte-identical → BAR-IDENTITY passes unchanged).
- Bars: BAR-SHIPPED-DEFECT 288-300/377-406; textured-cell list 416-435; BEAD-GONE / CONTINUITY / ACROSS 437-528; TIP-PERIOD 530-576; BAR-REPLAY 578-584; BAR-IDENTITY 586-596.

**compare.mjs** (header 7-24): mode 1 = committed-baseline equality (`baselines/<gate>.json`, all recorded digests; compare.mjs:59-71); `--other` = same-session pair comparison only; `--differs-from` = digest-anchored difference. FIELDS at 199 include `digestPigment`; `REFERENCE_OPTIONAL = { 'neutral-identity': ['digestPigment'] }` (235).

**Committed baselines** (`probe/medium-engine/baselines/`): `neutral-identity.json` (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d), `watercolor-50.json` (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f), `tip-law-off-textured.json` (f69b420b / a0d30295 / 031b4ac5 / de9827d4), `tip-law-off-plain.json` (6169ec16 / 08e6801b / fc0bfee3 / c9cbcb7e), plus the bristle-*/cover-* scene baselines.

**The SPEC digest quartets** (`SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md:36-37`: acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`; watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48`) are spike 009's workbench values — README.md:92-97 records them as the `neutral` gate output of `node probe/run.mjs --gate neutral` (How-to-run at README.md:62-67), i.e. `.planning/spikes/009-bristle-strand-engine/probe/run.mjs`, NOT the medium-engine probe. They are historical anchors for frozen seam 2, not a gate this quick runs. The maintained executable identity gates for the current tree are the h8x command set: `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity`, `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + compare, and the `tip-law-off-*` gates vs their committed baselines (261203-h8x-PLAN.md:246-262; 261203-h8x-SUMMARY.md:144-160).

**Bundled `wc/default-*` masks are app assets, not probe assets.** They live at `app/src/assets/brush-tips/*.mask` (262,144 bytes each = 512×512), id→file map in `app/src/assets/brush-tips/manifest.json` (e.g. `"id": "wc/default-wootha-002", "file": "wootha-002.mask"`), loaded app-side per realm via `builtinBrushTips.ts:84-106,152`. The probe page (`probe/medium-engine/index.html`, a classic script loading `./probe.bundle.js`) registers ONLY the procedural `probe/tip-ab` mask (probe.ts:9211, 9249-9281, called at 9740); `readTipTexture` passes any id through unchanged and an unknown id silently falls back to the procedural tip (probe.ts:9320-9327) — the capture's `tipTextureId` echo (renderCell 269-275) is the only guard. To probe a bundled mask the page must receive and register its bytes. Constraints: page is `file://` with `--allow-file-access-from-files` (run.mjs:1009-1011); `main()` is synchronous (probe.ts:10791, 10876); esbuild bundle has no loaders (run.mjs:979-991).
**Recommended plumbing (option A):** run.mjs reads the `.mask` file resolved through the manifest when `--texture` names a `wc/default-*` id and appends it base64 to the page query (262,144 B → ~350 KB, under macOS ARG_MAX); probe.ts decodes (`atob`) and calls `registerMask(textureId, bytes)` before `main()` paints — synchronous, filesystem stays in run.mjs, no esbuild change. Alternatives: esbuild `--loader:.mask=base64` + a cross-package import (layering smell); `file://` fetch (forces an async main — discouraged). **Mask choice (discretion):** `wc/default-wootha-050` — already an acrylic binding (`bristle-fiber-soft`, brushes.ts:691) with a dry, streaked character; `wc/default-wootha-charcoal-006` is the alternative (impasto/chalk binding, brushes.ts:645, 668).

## Findings — Focus 4: Determinism gate pattern

BAR-REPLAY is the per-stroke determinism gate: render the anchored textured cell twice (`tip-law-on-textured` and `tip-law-on-repeat`, same operands) and compare via `compare.mjs tip-law-on-textured --other tip-law-on-repeat` (tipLaw.mjs:578-584). Precedent: both h8x captures digested `2a746442` and compare exited 0 (261203-h8x-SUMMARY.md:140). Determinism itself comes from the probe scene: fixed seed, no time/`Math.random` (the tip mask's seeded RNG is documented at probe.ts:9235-9245), and the anchored phase is record-derived. For `bristle-solid`: run the same pair on the new brush cell (both arms anchored + textured) and require byte equality; the default-cell pair must also still pass (defaults byte-identical).

## Findings — Focus 5: Engine registration path and other brush-id-keyed lists

- **The ONE bristle predicate**: `isBristleResponse` reads the explicit set `BRISTLE_RESPONSE_IDS` (brushes.ts:341-353). Verbatim (341-349):
```
const BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set([
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'pen',
]);
```
  The comment forbids a prefix/group predicate (321-323). Adding `'bristle-solid'` (after `bristle-fiber-soft`, before `pen`) is the whole engine registration.
- **Engine consumers** (no edits needed): `isBristleResponse(this.brush)` at Engine.ts:1144 (`layerStrokeActive`), 3292, 3349, 3496 (the per-dab branch — non-bristle responses take the shipping path, "the identity proof"); `uTipStrokeAnchored` binds from `this.brush.tipStrokeAnchored` (Engine.ts:4429).
- **Marker law** (`isTexturedBristleResponse`, brushBridge.ts:135-142 = mask registered AND response is bristle): `resolveStrokeBrush` keeps the marker only with a mask (`tipStrokeAnchored: mask !== null && tipStrokeAnchored === true ? true : undefined`, brushBridge.ts:124); `buildBrushForStroke` 150-171. The record marker is set in aquarelleRecordState.ts:1455-1459 via the same predicate; AQTL v6 presence byte and every record projection are generic (engineAdapter.ts:425-442; codec.ts:141-142; toStudioStroke.ts:112,212,318; scriptTimelineCodec.ts:855-859,1186-1187; physicsPaintRotoScriptSchema.ts:633; PlayScriptController.ts:4534; vectorPathHandles.ts:1027-1028; AquarelleCanvasLayer.tsx:387-390,793). A textured pick on `bristle-solid` therefore records and replays the anchored law automatically.
- **Other id-keyed lists in production**: only the display thumb map (brushResponseThumbAssets.ts:22-30, unknown → `null` → generic thumb) and the defaults-tip ids (aquarelleRecordState.ts:246, 255 — family landing brush, must not move). Neither rejects the new id.

## Findings — Focus 6: Study MAGENTA semantics → Studio mapping

**MAGENTA_BRISTLES verbatim** (`.planning/spikes/012-dry-bristle-hybrid/brush-demo/src/app.jsx:18-30`):
```
const MAGENTA_BRISTLES = {
  color: '#e020d0',
  size: 120,
  opacity: 1,
  bristles: 0.34,
  load: 0.43,
  drag: 1,
  viscosity: 0.94,
  length: 0.54,
  dryness: 0.26,
  flowJit: 0.86,
  tipStamp: true,
};
```

**What each study field DOES** (`.planning/spikes/012-dry-bristle-hybrid/study-src/engine.js`, verbatim):
- `bristles` → strand count: `const count = 16 + 76 * p.bristles;` (616). No Studio control — the gather's bristle count is engine law (CONTEXT specifics: do not invent a control).
- `load` + `length` + `dryness` → paint life: `const life = (1.6 + 5.0 * p.load) * (0.65 + 1.0 * p.length) * (1 - 0.35 * p.dryness);` (620).
- `viscosity` → body: `const body = 3 * smoothstep(0.45, 1, p.load) * p.viscosity;` (623) — note at the stored panel's load 0.43 `smoothstep(0.45,1,0.43) = 0`, so viscosity's body term is inert at these values; its remaining effect is the deposit rate below.
- `drag` → strand drift carry: `const carried = Math.max(0.4, 1 + p.drag * 2 * drift);` (641).
- `flowJit` → per-dab deposit jitter: `const flow = lift > 0 ? 0.9 : 1 - 0.3 * p.flowJit * rand;` (685); carried mass `const carry = 0.85 * initialLoad(clamp(p.load, 0, 1)) * flow;` (686).
- `viscosity` → deposit rate: `const rate = 0.6 * (0.7 + 0.3 * clamp(p.viscosity, 0, 1));` (688).
- `dryness` → tooth threshold plane: `thr` includes `((p.dryness ?? 0) - 0.3) * (0.65 - 0.25 * pressure),` (695-699).
- Study caveats: fixed pressure 0.65, visual film, no wet pickup/mixing (spike README) — pickup has no study counterpart.

**Recommended bag (16 keys — six-bag shape; LOCKED values first):**

| Study value | Bag key | Bag value | Derivation |
|---|---|---|---|
| size 120 | `sizePx` | 120 | LOCKED (CONTEXT) |
| opacity 1 | `opacity` | 100 | LOCKED; store inverts to `edgeFade = 0` |
| load 0.43 | `load` | 43 | LOCKED |
| dryness 0.26 | `dry` | 26 | LOCKED |
| flowJit 0.86 | `featherNoise` | 86 | nearest per-dab random deposit break-up control; `[ASSUMED]` mapping |
| paper grain 0.35 (PAPER, app.jsx:74) | `grain` | 35 | paper-tooth amount ≈ granulation; `[ASSUMED]` mapping |
| drag 1 | `fiberWarp` | 50 | strand drift carry → the fiber-lane warp lever; `[ASSUMED]` mapping |
| viscosity 0.94 | `emboss` | 2 | body/relief intent (viscosity's body term is inert at load 43; emboss is the Studio body lever); `[ASSUMED]` mapping |
| bristles 0.34 | — | — | no control; do not invent (CONTEXT specifics) |
| length 0.54 | — | — | no separate control (folded into the gather's own life law); `[ASSUMED]` |
| — | `pickup` | 50 | family mid; study has no pickup; `[ASSUMED]` |
| — | `edgeBlur` / `edgeBlurFalloff` | 0 / 50 | m70 shape (brushes.ts:561-562) |
| — | `featherFalloff` | 100 | family shape (no `feather` — six-bag law forbids it) |
| — | `fiberLine` / `fiberCell` / `fiberValue` | 0 / 0 / 0 | m70 shape |
| — | `textureId` | `null` | procedural `bristleTip` default (CONTEXT discretion) |

All values above the `[ASSUMED]` rows are CONTEXT-locked; every `[ASSUMED]` row is discretionary and UAT-decided. If the artist maps `length`→`feather` instead, the bag gains a 17th key and must follow the Pen-pin pattern (brushes.test.ts:627-668) rather than `SIX_BAGS`.

## Standard Stack

No new packages. The work edits only in-repo files: `packages/efx-watercolor/src/playground/brushes.ts`, its tests, `packages/efx-watercolor/probe/medium-engine/{tipLaw.mjs,run.mjs,probe.ts}` and app view tests. **Package Legitimacy Audit: not applicable — zero installs.**

## Don't Hand-Roll

| Problem | Don't build | Use instead | Why |
|---------|-------------|-------------|-----|
| Textured-tip stroke sampling | any new sampling law | `tipStrokeAnchored` + `marker` path (brushes.ts:161-168; brushBridge.ts:124) | FROZEN 261203-h8x; re-derivation forbidden |
| Persisting the bag | serializer / `.mce` field | nothing — compile-time only (brushes.ts:14-19) | a stroke persists the response id alone |
| Mask loading in the probe | bespoke binary fetch in probe.ts | run.mjs file→base64 pageQuery + `registerMask` | run.mjs owns fs; page is file://, sync main |
| Bristle count control | a new UI/physics field | leave unmapped | gather count is engine law (CONTEXT) |
| A new probe scenario | `bristle-solid` scenario | `bristle-tip` + `--brush` (already accepted, run.mjs:578) | closed scenario lists are pinned (harness.test.ts:1807-1811) |

## Common Pitfalls

1. **Gate-name clobbering** — reusing `GATE.*` names for a non-default brush overwrites `/tmp/medium-engine/tip-law-off-textured.json` and breaks BAR-IDENTITY/BAR-SHIPPED-DEFECT, whose committed baselines are bristle-round-specific (tipLaw.mjs:205-211, 288-300, 586-596). Derive distinct names from `--sweep` for non-default operands; keep the defaults path byte-identical.
2. **`wc/default-*` silently resolves to procedural in the probe** — the registry starts empty and only `probe/tip-ab` is registered (probe.ts:9275-9281); without byte plumbing the capture photographs the fallback. Assert the `tipTextureId` echo.
3. **Six-bag shape law** — a new bag entering `SIX_BAGS` must have exactly 16 keys and name no `color`, no `feather`, no fluid keys (brushes.test.ts:597-610; app loop aquarelleBrushDefaults.test.ts:329-352).
4. **Tag-order law** — three ordering pins restate the table order (CLASSIFICATION, NEW_IDS, PRESET_IDS in aquarellePresetSelection.test.ts:67-86); insert before `pen` in all of them or all three go red.
5. **The tip-source regex** matches the FIRST `*bristle*` function (brushes.test.ts:327-335); never insert a bristle-named function above brushes.ts:302.
6. **Memory-first hides the bag in tests** — a test that picks twice sees no second landing; land the bag explicitly in setup like aquarelleToolFamily.test.ts:198-201 does.
7. **Hop fields default to the family** — `ACRYLIC_RESPONSE_PHYSICS` already supplies `roughness: 0.4` (the dry-media re-threshold, brushes.ts:422-434); do not re-declare it on the row.
8. **The SPEC's four digests are not medium-engine gates** — 1379f37c/acd8c77f come from spike 009's workbench; do not hunt for a medium-engine gate that produces them.

## Code Examples

### Preset row skeleton (insert between brushes.ts:694 and 695)
```ts
  define({
    id: 'bristle-solid', name: 'Solid Bristle', hint: 'Dry solid bristle: broken hair lanes, dry edge',
    ...ACRYLIC_RESPONSE_PHYSICS,
    defaults: {
      sizePx: 120,
      opacity: 100,
      grain: 35,
      load: 43,
      pickup: 50,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 26,
      featherNoise: 86,
      featherFalloff: 100,
      fiberWarp: 50,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 2,
      textureId: null,
    },
    tip: bristleTip,
  }),
```
`ACRYLIC_RESPONSE_PHYSICS` verbatim (brushes.ts:422-434):
```
const ACRYLIC_RESPONSE_PHYSICS = {
  group: 'acrylic',
  pressureLink: 0,
  speedLink: 0,
  aspect: 0.7,
  rotation: 'follow',
  water: 0.06,
  load: 1.4,
  capacity: 1.6,
  grain: 0.15,
  roughness: 0.4,
  spacing: 0.14,
} as const satisfies Partial<BrushPreset>;
```

### tipLaw.mjs additive sketch (after the --sweep check at 183-187)
```js
const brush = readFlag('--brush', CELL.brush)
const texture = readFlag('--texture', CELL.texture)
const nonDefaultCell = () => brush !== CELL.brush || texture !== CELL.texture
// renderCell(gate, ...) uses `brush` / `texture` in place of CELL.brush / CELL.texture,
// and echoes against them. For non-default operands derive gate names from the
// required sweep label, e.g. `${label}-off-textured` / `${label}-on-textured` /
// `${label}-on-repeat`, and take the SHIPPED arm from the live off capture
// (the ladder pattern at 416-435) instead of the committed baseline.
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | flowJit→`featherNoise` 86, drag→`fiberWarp` 50, viscosity→`emboss` 2, grain 35, pickup 50 | Focus 6 bag table | Look mismatch at UAT; values are discretion, revisable in one line |
| A2 | `length`/`bristles` stay unmapped | Focus 6 | None structural — CONTEXT explicitly forbids inventing a bristle-count control |
| A3 | Bundled-mask choice `wc/default-wootha-050` | Focus 3 | Any `wc/default-*` id works; swap is one string |
| A4 | Option-A plumbing (base64 pageQuery) is acceptable to the harness | Focus 3 | A ~350 KB URL is large; fallback is the esbuild loader variant |

**Nothing else in this research is assumed:** every code path, id list, pin, gate name and baseline value above was read from the cited file this session.

## Open Questions

1. **Does the artist want `length`→`feather`?** It would add a 17th bag key and move the pin to the Pen pattern. Recommendation: ship the 16-key bag; let UAT answer.
2. **Re-check or retire the SPEC quartet?** Recommendation: treat it as the frozen-seam historical anchor (spike 009 workbench); prove identity with the medium-engine committed baselines this quick actually runs.
3. **Does BAR-SHIPPED-DEFECT need a `bristle-solid` committed baseline?** Recommendation: no — use the live off arm with the ladder's declared weak-defect rule (tipLaw.mjs:145-147, 416-435); commit a baseline only if the artist asks for a regression gate later.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Google Chrome (headless WebGL2) | probe gates | ✓ `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` | — | Chromium candidate (run.mjs:966-970) |
| Node | all gates | ✓ | v24.15.0 | — |
| pnpm | vitest runs | ✓ | 10.27.0 | — |
| esbuild | probe bundle | ✓ | 0.27.7 (`node_modules/.pnpm/esbuild@0.27.7/...`) | `.bin/esbuild` candidate (run.mjs:956-963) |

No dev server is required or permitted (CLAUDE.md; SPEC frozen seam 4).

## Validation Architecture

**Test framework:** Vitest (`packages/efx-watercolor` script `test: vitest run`; app script `test: vitest`).

| Gate (SPEC §Q1) | Command |
|---|---|
| Engine unit pins | `pnpm --filter @efxlab/efx-watercolor exec vitest run` |
| App unit pins | `pnpm --filter efx-motion-editor exec vitest run` |
| Typecheck | `pnpm --filter efx-motion-editor typecheck` |
| Identity (untouched paths) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `node .../compare.mjs neutral-identity`; `node .../run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` |
| Tip-law default cell (byte-identical) | `node .../tipLaw.mjs --sweep <label>` (no brush/texture flags) — BAR-IDENTITY must pass vs committed `tip-law-off-*` |
| New-brush bars | `node .../tipLaw.mjs --sweep <label> --brush bristle-solid --texture probe/tip-ab` — BEAD-GONE / CONTINUITY / ACROSS on the live-off shipped arm; repeat for `--texture wc/default-wootha-050` |
| Determinism | the anchored textured cell twice + `compare.mjs <gate> --other <repeat>` (BAR-REPLAY) |
| Studio UAT | artist: row selectable, paintable, textured pick anchors, existing brushes untouched |

**Wave 0 gaps:** (1) the `bristle-solid` row + id + test-pin updates (TDD mode is on — pins first); (2) the tipLaw `--brush`/`--texture` extension with byte-identical defaults; (3) bundled-mask byte plumbing in run.mjs/probe.ts. No new committed baselines expected. **Sampling rate:** per task — the two vitest runs; per wave merge — the full probe command set above; phase gate — full suite + all probe gates green before UAT.

## Security Domain

No ASVS category applies to the shipped change: no auth, sessions, access control, cryptography, or new input surface — a compile-time preset row plus display-only probe tooling. V5 (input validation) is exercised only by the dev-only probe flags, which are closed-list validated (run.mjs:578-583, 698-711).

## Sources

### Primary (HIGH confidence — read in this session)
- `packages/efx-watercolor/src/playground/brushes.ts` (interface 21-50; set 341-353; physics 422-434; presets 436-724)
- `packages/efx-watercolor/src/playground/brushes.test.ts` (72-119, 237-275, 327-335, 377-430, 486-675)
- `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` (100-299)
- `packages/efx-watercolor/probe/medium-engine/run.mjs` (570-760, 950-1014)
- `packages/efx-watercolor/probe/medium-engine/probe.ts` (244, 9211-9327, 9640-9662, 9735-9741, 10480-10486, 10635-10640, 10722-10765, 10791, 10876)
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` (7-24, 199, 235)
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` (591, 605-613, 1807-1832)
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` (246, 255, 346-385, 1455-1459)
- `app/src/components/physic-paint/view/aquarellePaintControls.ts` (60-102)
- `app/src/components/physic-paint/view/aquarellePresetSelection.test.ts` (61-105)
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` (102-355, 429-446)
- `app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts` (36-66)
- `app/src/components/physic-paint/view/brushGroups.test.ts` (175, 267-279)
- `app/src/stores/builtinBrushTips.ts`; `app/src/assets/brush-tips/manifest.json`; `app/vite.config.ts` (151-167)
- `.planning/spikes/012-dry-bristle-hybrid/brush-demo/src/app.jsx` (18-30); `.planning/spikes/012-dry-bristle-hybrid/study-src/engine.js` (615-702)
- `.planning/quick/261203-h8x-.../261203-h8x-SUMMARY.md` (121-160); `261203-h8x-PLAN.md` (246-262)
- `.planning/spikes/009-bristle-strand-engine/README.md` (62-97); `VERDICT.md` (118-120)
- `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` (26-44, 71-113)

### Secondary (MEDIUM confidence)
- Landing-bag mapping table (Focus 6) — derivations from the study formulas, discretionary per CONTEXT.

## Metadata

**Confidence breakdown:** Standard stack HIGH (no installs); landing/registration path HIGH (every line read); pins HIGH (exhaustive, read); probe mechanics HIGH; mapping MEDIUM (discretionary).
**Research date:** 2026-12-06. **Valid until:** ~2027-01-05 (stable in-repo code; re-verify only if brushes.ts or the probe harness changes first).

## Planner Handoff

Concrete edit points, in dependency order:

1. **`packages/efx-watercolor/src/playground/brushes.ts`**
   - Insert the `bristle-solid` `define({...})` row between `bristle-fiber-soft` (ends 694) and `pen` (starts 695): spread `...ACRYLIC_RESPONSE_PHYSICS`, the 16-key bag above, `tip: bristleTip`. Pen stays last; `bristle-round` stays first.
   - Add `'bristle-solid'` to `BRISTLE_RESPONSE_IDS` (341-349) between `'bristle-fiber-soft'` and `'pen'`.
2. **Engine pins — `brushes.test.ts`**: CLASSIFICATION (72-91), NEW_IDS (111-119) + comment (109-110), `seen.size` 18→19 (252), SIX_BAGS entry + texture-binding assertion (486-625); pressureLink/speedLink pins are NEW_IDS-driven (no edit). Rename SIX_BAGS if desired.
3. **App pins**: `aquarellePresetSelection.test.ts` 84/85 insert; `PhysicsPaintBrushMenu.test.ts` 48-56 insert; `brushGroups.test.ts` 175 → `[11, 8]`; `aquarelleBrushDefaults.test.ts` SIX_BAGS entry (ExpectedBag.pigment = the load value, see 329-352).
4. **`tipLaw.mjs`**: read `--brush`/`--texture` after 183-187 defaulting to `CELL.brush`/`CELL.texture`; thread them through `renderCell` (230, 236, 257-259, 270-271); for non-default operands derive label-scoped gate names and take the shipped arm from the live off capture (ladder pattern 416-435). Defaults path must stay byte-identical (BAR-IDENTITY).
5. **Bundled-mask plumbing**: run.mjs resolves a `wc/default-*` `--texture` id through `app/src/assets/brush-tips/manifest.json`, reads the `.mask` bytes, appends base64 to the page query; probe.ts decodes and `registerMask(textureId, bytes)` before `main()` paints — keep the pinned strings `const TIP_PROBE_ID = 'probe/tip-ab'` and `function registerProbeTip(): void {` intact (harness.test.ts:1823, 1832).
6. **Gate commands** (exact strings):
   - `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep <label>`
   - `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep <label> --brush bristle-solid --texture probe/tip-ab`
   - `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep <label> --brush bristle-solid --texture wc/default-wootha-050`
   - `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`
   - `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50`
   - `pnpm --filter @efxlab/efx-watercolor exec vitest run` and `pnpm --filter efx-motion-editor exec vitest run` (never watch)
7. **Studio UAT rows**: the row is selectable and paintable with the artist's pigment; a textured pick anchors (Bead-Gone/Continuity/Across live); existing brushes and watercolor byte-identical; same-seed re-bake identical.
8. **No push, no dev server, no reference tip asset** (frozen seams; CLAUDE.md).
