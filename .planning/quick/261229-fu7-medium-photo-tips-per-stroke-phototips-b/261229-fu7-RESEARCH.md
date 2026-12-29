# Quick Task 261229-fu7: Medium photo tips — per-stroke `photoTips` bag — Research

**Researched:** 2026-12-29
**Domain:** efx-watercolor Medium dab engine + payload/record codec + Studio (physic-paint) UI
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Spread distribution
- Disc around the dab centre: each tip lands anywhere in a disc of radius `spread × r` around the dab centre (isotropic). The direction frame (pen tilt azimuth when |tilt| > 12, else the stable stroke heading `tipStrokeAngle`) still anchors the RNG/frame; no fan bias.
- Deterministic from the seeded stroke RNG with the same draw order live and replay.

#### Photo read caching
- Measure first: call `readImagePixelHex` once per tip per dab (1×1 scratch canvas drawImage + getImageData); the probe reports the per-stamp cost at count 2..8 and the photo read count (one read per tip per dab). Add an ImageData cache only if the measurement demands it (spec Risk #6).

#### UI defaults
- Photo tips toggle starts OFF.
- When enabled: Tips `5`, Spread `50 %`, Size jitter `40 %` (as defaults for newly enabled photo-tips strokes; per-stroke snapshot at press like `tipOffset` / `solidPressureSize`).

### Claude's Discretion
- Exact RNG draw order for the per-tip offsets/radii, how the tip colour source is threaded into the engine (callback live / iterator over recorded `tipColors` on replay), the probe scenario naming, and every implementation detail already fixed by the spec.

### Deferred Ideas (OUT OF SCOPE)
Not listed in CONTEXT.md. Spec "Non-goals" governs: no automatic stroke planner, no watercolor change, no change to the Medium dab laws, no new blend law.
</user_constraints>

## Summary

The spec's "the law" (sections 1–7) is complete and the code seams it names all exist — but **every Engine.ts anchor in the spec has drifted** since `aa0df5faa` (the file grew by roughly +130–290 lines), while the payload/brush/probe files held their line numbers. The drift map below replaces the spec's anchor list for the plan.

Four seams carry the whole feature. (1) **Payload**: a conditional `photoTips?: { count; spread; sizeJitter }` bag (+ `tipColors?: readonly string[]`) on `AquarelleStrokePayload`/`AquarelleStroke`, validated fail-closed in both the payload codec (`packages/efx-watercolor/src/payload/codec.ts`) and the Roto schema's two mirrored engine-slot guards, and appended to the AQTL body as two new presence markers (format v16 → v17, reader still reads 3..16). (2) **Engine**: the surface-bristle `eachDab` callback in `stamp()` (Engine.ts:5511) is where the per-tip multiplication belongs — the dab-schedule gate (`tipOffsetDabAllowed`) and `bristleTravel` must stay **once per dab** (travel is cumulative — calling per tip would consume the schedule `count` times), `beginBristles` stays per stroke, and per-tip pigment is the shipped `stampScripted` swap (`this.pigment` around `carrierPass` + `bristleInk`). (3) **Colour**: the app-side photo sampler (`photoSourceSampler` from `buildAquarellePickSource`) is **y-down DOM uv**, the engine is **y-up doc uv** — the tip landing (engine dx, dy) must arrive at the sampler with v flipped (`1 − v`), or the photo samples upside-down. Live = a callback on the engine; replay = the adapter feeds the recorded `tipColors` (the adapter constructs its engine with `{}` callbacks — replay must never call the photo). (4) **Record**: a sink twin of `registerAquarelleLivePigmentSink`/`pushAquarelleLivePigment` drains the per-stroke tip colours at `onStrokeEnd` and writes them beside the bag; neutral identity = zero extra RNG draws and zero extra keys when the bag is absent.

**Primary recommendation:** implement strictly per spec "the law" 1–7, using the current-tree anchor map below (not the spec's line numbers); extend the per-stamp undo `coverRect` by the spread reach; bump AQTL v16→v17 by appending after the `photoFluid` marker; add the 24th probe scenario + baseline `photo-tips` and leave the 23 committed baselines untouched.

## Anchor Drift Map (spec `aa0df5faa` → current tree, HEAD `46ba4dc84`)

| Spec anchor | Spec line | Current line | Evidence |
|---|---|---|---|
| `Engine.eachDab` | 5591 | **5727** | `private eachDab(s: Stroke, x, y, r, fn)` |
| stamp `c/c0/c1` block | 5284-5286 | **5489-5491** | `const c = this.pigment.coeffs;` |
| stamp callback `eachDab` call | 5306-5361 | **5511-5670** | `this.eachDab(s, x, y, r, (dx, dy, dr, angle) => {` |
| `tipOffsetDabAllowed` gate site | — | **5531** | `if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;` |
| `carrierPass` (call / def) | 5327 / 6098 | **5532 / 6284** | `this.carrierPass(dx, dy, dr, angle, t.travel, t.travelPx, t.alongPx, contactPr);` |
| `uPigmentA/B` bind | 6169 | **6363-6364** | `gl.uniform4f(p.u.uPigmentA!, ...)` |
| `bristleInk` (call / def) | 5359 / 6699 | **5564 / 6985** | `private bristleInk(x, y, r, angle, bodyAlpha, pr, scatter, alongPx, endCap = false, replace = 0)` |
| `beginBristles` | 5963 | **6135** | `private beginBristles(radiusValue: number): void` |
| `stampScripted` | 4287 | **4454** | `private stampScripted(s, x, y, pr, vx, vy, moving, dt, widthFactor, colorFraction, amountScale = 1)` |
| `pigmentAt` | 4268 | **4435** | `private pigmentAt(s: Stroke, fraction: number): Pigment \| null` |
| `s.azimuth` (|tilt|>12) | 4396 / 4527 | **4567 / 4698** | `if (Math.hypot(q.tx, q.ty) > 12) s.azimuth = Math.atan2(-q.ty, q.tx);` |
| `tipStrokeAngle` (decl / set) | 822 | **842 / 5744** | `private tipStrokeAngle = 0;` |
| `brushes.ts` scatter/dabs/sizeJitter | 84-91 | **84-91 (unchanged)** | `scatter: number;` 87, `dabs: number;` 89, `sizeJitter: number;` 91 |
| `SURFACE_BRISTLE_RESPONSE_IDS` | 551 | **551-560 (unchanged)** | `new Set([ 'bristle-round', … 'bristle-solid-paint' ])` |
| `isSurfaceBristleResponse` / `isSurfaceBristleResponseId` | 398 / 247 | **398 / 247 (unchanged)** | |
| `buildBrushForStroke` | 257 | **257 (unchanged)** | |
| `AquarelleStrokePayload` / `AquarelleStroke` | 91+ / 207+ | **109 / 239** | |
| conditional engine-slot copies | ~325-366 | **357-420** | engine block literal starts 357 |
| codec `tipOffset` / `solidPressureSize` | 158 / 170 | **186 / 197** | |
| Roto schema engine guards | 617 / 761 | **616-622 / 766-783** | two mirrored guards (one returns a reason string, one boolean) |
| `buildAquarellePickSource` (`photoSourceSampler`) | 2871 | **2918** (return 2973) | |
| `createPhotoPickSampler` / `readImagePixelHex` | 206 / 96 | **280 / 107** | |
| `onStrokeSample` / `onStrokeEnd` literal | ~866 / ~879 | **876 / 899-1005** | |
| live-pigment sink register | 1000 | **1062** | `const unregisterLivePigmentSink = registerAquarelleLivePigmentSink(...)` |
| `snapshotAquarelleRecord` | 1724 | **1842** | |
| `registerAquarelleLivePigmentSink` / `pushAquarelleLivePigment` | 596 / 603 | **610 / 617** | |
| `tipOffset` / `solidPressureSize` snapshot spreads | 1785-1786 | **1903-1904** | |

Files that did NOT drift (spec line numbers still exact): `brushes.ts`, `brushBridge.ts`, `bristles.ts`, `codec.ts`'s `AQUARELLE_SCHEMA_VERSION = 1` (line 47).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| `photoTips` bag + `tipColors` record shape | Payload (`packages/efx-watercolor/src/payload/toStudioStroke.ts`, `codec.ts`) | Roto schema (app) | one shape, two validation boundaries (spec §1) |
| Projected dab + per-tip pigment | Engine dab path (`Engine.ts` `eachDab` / `stamp` surface-bristle arm) | `brushBridge.ts` (Brush carries the bag) | the dab is the engine's; replay and live share it |
| Per-tip colour sampling (live) | App seam (`PhysicsPaintStudio.tsx` frozen pick source + `AquarelleCanvasLayer.tsx` engine callback) | Engine callback seam (`EngineCallbacks`) | only the app holds the decoded photo |
| `tipColors` record + drain at stroke end | App recorder (`aquarelleRecordState.ts` sink twin, `AquarelleCanvasLayer.tsx` onStrokeEnd literal) | — | the sink idiom (`registerAquarelleLivePigmentSink`) |
| Replay feed (self-contained, never re-sample) | Adapter (`packages/efx-watercolor/src/adapter/engineAdapter.ts`) | Engine tip-colour source setter | adapter engine is constructed with `{}` callbacks (line 461) |
| Wire format | AQTL codec (`app/src/components/physic-paint/performance/scriptTimelineCodec.ts`) | — | appended markers, version bump |
| `Photo tips` group UI | App view (`aquarelleParamVisibility.ts`, `AquarelleGlobalsPanel.tsx`) | Studio (photo-availability gate) | exposure law, no schema change |
| Probe evidence | `packages/efx-watercolor/probe/medium-engine/**` | — | headless-Chrome harness + committed digests |

## Standard Stack / Integration Points (current tree, verified this session)

### A. Engine dab path — `packages/efx-watercolor/src/playground/Engine.ts`

**`eachDab` is the per-dab loop and the only fit for the projection.** [VERIFIED: Engine.ts:5727-5756]
```ts
  private eachDab(s: Stroke, x: number, y: number, r: number, fn: (x: number, y: number, r: number, angle: number) => void) {
    const b = this.brush;
    const aspect = this.dw / this.dh;
    ...
    for (let i = 0; i < b.dabs; i++) {
      let dx = x, dy = y, dr = r;
      if (b.scatter > 0) {
        const a = this.rng() * Math.PI * 2, m = Math.sqrt(this.rng()) * b.scatter * r;
        dx += (Math.cos(a) * m) / aspect; dy += Math.sin(a) * m;
      }
      if (b.sizeJitter > 0) dr *= clamp(1 + (this.rng() * 2 - 1) * b.sizeJitter, 0.15, 2);
      fn(dx, dy, dr, this.brushAngle(s));
    }
  }
```
- Note the **aspect-corrected disc** (`(Math.cos(a) * m) / aspect` for dx — x in doc heights) already implements the isotropic disc the CONTEXT.md decision asks for; reuse the exact draw pattern for the photo-tips disc in document px (`spread × r`), gated on the bag so a non-photo-tips stroke draws **zero** extra `this.rng()` calls (byte identity).
- `eachDab` has three callers: 5355 (Cmd-held relief dig, `smoothRelief` arm), 5511 (surface-bristle paint arm — the one the spec targets), 5689 (the Water tool). Multiply only the 5511 callback's dab list (wrap the callback passed there); leave `eachDab` itself untouched so the Water and relief-dig callers are byte-identical.
- `tipStrokeAngle` is set inside `eachDab` from the stable heading before the loop: [VERIFIED: Engine.ts:5738-5745] `this.tipStrokeAngle = heading.angle;` — the "else" arm of the direction frame.
- `s.azimuth` (the tilt arm) is set in `processInput` when `Math.hypot(q.tx, q.ty) > 12`: [VERIFIED: Engine.ts:4567] `if (Math.hypot(q.tx, q.ty) > 12) s.azimuth = Math.atan2(-q.ty, q.tx);` (also 4698).

**The stamp body the callback runs — per-dab order that must stay per dab.** [VERIFIED: Engine.ts:5503, 5511-5533, 5564-5571]
```ts
          const coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter), this.dw, this.dh, 2);
          this.touch(coverRect);
```
```ts
        this.eachDab(s, x, y, r, (dx, dy, dr, angle) => {
          ...
          let alongPx = 0;
          if (bristle) {
            const t = this.bristleTravel(dx, dy, dr);
            alongPx = t.alongPx;
            ...
            if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;
            this.carrierPass(dx, dy, dr, angle, t.travel, t.travelPx, t.alongPx, contactPr);
          }
          ...
          if (bristle) this.bristleInk(dx, dy, dr, angle, bristleBodyAlpha, contactPr, this.dabPhotoPrint ? 0 : c1[3]!, alongPx, this.bristleEndCap, replace);
          ...
          if (bristle) this.bristleTouch(dx, dy, dr, angle);
```
- The coefficient block is read **once per stamp** (5489-5491): [VERIFIED: Engine.ts:5489-5491]
```ts
        const c = this.pigment.coeffs;
        const c0 = [c[0] * amount, c[1] * amount, c[2] * amount, c[3] * amount];
        const c1 = [c[4] * amount, c[5] * amount, c[6] * amount, scatteringDeposit(P.body, amount)];
```
  Per spec §3 the `c/c0/c1` read must move per tip (recompute from the tip's pigment). `c1[3]` (scattering) is passed to `bristleInk` at 5564.
- The relief/ridge deposit is inside the same callback (5594-5650: `directLevel` unified path at 5594-5624, `bristleReliefPass` at 5637) — a per-tip iteration over the callback gives each tip its own (dx, dy, dr) relief + ridge for free, matching spec §2 "the same law a normal dab gets".
- The wet pass follows (5656-5658).
- **Undo protection hazard:** `coverRect` at 5503 is computed ONCE per stamp from `r * (1 + b.sizeJitter + b.scatter)` and `this.touch(coverRect)` / `protectHistory` are the only undo cover (comment 5493-5510). A photo-tips tip lands up to `spread × r` away from the centre — the cover rect must include the spread reach (e.g. `+ spread`) or tips outside it deposit with no undo protection. Same comment applies to `bristleTouch`'s own rect (`stampRect` on the tip's dx/dy covers the deposit itself, but the stamp-level `coverRect`/`protectHistory` snapshot does not).

**Per-tip pigment — the shipped swap precedent.** [VERIFIED: Engine.ts:4454-4480]
```ts
  private stampScripted(
    ...
  ): void {
    const pigment = this.pigmentAt(s, colorFraction);
    if (pigment === null) {
      this.stamp(s, x, y, pr, vx, vy, moving, dt, widthFactor, amountScale);
      return;
    }
    const previous = this.pigment;
    this.pigment = pigment;
    try {
      this.stamp(s, x, y, pr, vx, vy, moving, dt, widthFactor, amountScale);
    } finally {
      this.pigment = previous;
    }
  }
```
`setPigment(p: Pigment) { this.pigment = p; }` is at Engine.ts:2983. The carrier reads `this.pigment` at [VERIFIED: Engine.ts:6362-6364]:
```ts
    const c = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;
    gl.uniform4f(p.u.uPigmentA!, c[0]!, c[1]!, c[2]!, c[3]!);
    gl.uniform3f(p.u.uPigmentB!, c[4]!, c[5]!, c[6]!);
```
and the carrier's **pigment step** law is at 6371-6382 (a value change since the last carrier pass sets `uPigmentStep = 1` and re-snapshots `bristleCarrierCoeffs`): [VERIFIED: Engine.ts:6371-6380]
```ts
    let pigmentStep = 0;
    if (!this.dabBlend) {
      const last = this.bristleCarrierCoeffs;
      if (last === null) {
        this.bristleCarrierCoeffs = [c[0]!, c[1]!, c[2]!, c[3]!, c[4]!, c[5]!, c[6]!];
      } else if (last[0] !== c[0] || ... ) {
        pigmentStep = 1;
        this.bristleCarrierCoeffs = [c[0]!, c[1]!, c[2]!, c[3]!, c[4]!, c[5]!, c[6]!];
      }
    }
```
- `beginBristles` seeds that snapshot from `this.pigment.coeffs` at stroke start: [VERIFIED: Engine.ts:6163-6168] `const pig = this.pigment.coeffs;` … `this.bristleCarrierCoeffs = [pig[0]!, … pig[6]!];` — stays per stroke (spec Risk #1). Note `beginBristles` is called at 5377 (inside the surface-bristle arm) once per stroke.
- So per-tip pigment = swap `this.pigment` around the tip's `carrierPass` + `bristleInk` (and the relief pass, which reads `this.pigment`? — relief is pigment-free; only ink/carrier read it) and restore. Every tip whose colour differs from the previous will trip `uPigmentStep` — the shipped colour-step pickup (the ikj law), i.e. the blend spec §3 asks for.

**How the live engine currently receives a colour from outside.** [VERIFIED: Engine.ts:256-293, 4375]
- `EngineCallbacks` (256-293): `onStrokeSample?(sample)` 266, `onSamplePigment?(event: PointerEvent): Pigment | null` 273, `onStrokeEnd?(tool, smoothRelief?, photoFluid?)` 283.
- [VERIFIED: Engine.ts:4375] `const pig = this.callbacks.onSamplePigment?.(e) ?? undefined;` — the per-sample pigment rides the queued sample.
- There is no existing engine seam that returns a per-dab tip colour: the plan needs a new one (a callback on `EngineCallbacks` or a setter — e.g. `setTipColorSource`) that (a) the live path feeds from the app's frozen photo sampler and (b) the replay path feeds from an iterator over the recorded `tipColors` reset at `scriptBegin`. Claude's Discretion in CONTEXT.md explicitly leaves the threading choice open.

**uv orientation (critical).** [VERIFIED: Engine.ts:4238-4243]
```ts
  private toUv(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const cx = (e.clientX - r.left) * this.dpr;
    const cy = this.canvasSize[1] - (e.clientY - r.top) * this.dpr;
    return [(cx - this.view.x) / this.view.w, (cy - this.view.y) / this.view.h];
  }
```
Engine doc uv is **y-up** (`cy` flipped). The app-side photo sampler expects **y-down** uv — the picker computes `const v = (input.clientY - rect.top) / rect.height;` (aquarelleColorPicker.ts:245-246) and indexes `py = floor(v * height)` (178-188). The engine's tip landing (dx, dy) → photo sampler call must flip `v` (`1 − v`) — and the sampler's u/v are sheet-normalized to the DOM element, which is the same 0..1 axis, only flipped.

### B. Brush bridge — `packages/efx-watercolor/src/playground/brushBridge.ts` + `brushes.ts`

- `BrushStrokeOptions` carries `tipOffset?: number` (107) and `solidPressureSize?: number` (114); `resolveStrokeBrush` attaches them conditionally: [VERIFIED: brushBridge.ts:209-217]
```ts
    ...(tipOffset !== 1 ? { tipOffset } : {}),
    ...
    ...(solidPressureSize !== undefined && isSurfaceBristleResponse(base)
      ? { solidPressureSize }
      : {}),
```
- `buildBrushForStroke(brushId, options)` (257-279) is the ONE resolution used by live (AquarelleCanvasLayer.tsx:436) and replay (engineAdapter.ts:578) — the `photoTips` bag rides the same `BrushStrokeOptions` route with the same `isSurfaceBristleResponse` gate.
- Brush preset fields exist: `scatter` 87, `dabs` 89, `sizeJitter` 91; `BASE` defaults `spacing: 0.3, scatter: 0, dabs: 1, sizeJitter: 0` (430). `isSurfaceBristleResponse` 398-400; `SURFACE_BRISTLE_RESPONSE_IDS` (bristles.ts:551-560) is the 8 ids (`bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-impasto-hard`, `bristle-chalk`, `bristle-fiber-soft`, `bristle-solid`, `bristle-solid-paint`). `isSurfaceBristleResponseId(brushId)` 247-249 is the app-side record gate.

### C. Payload, codec, Roto schema

- `AquarelleStrokePayload` (109-200) has `tipOffset?: number` 141, `solidPressureSize?: number` 149, `colorStops?: readonly AquarelleColorStop[]` 156, `photoFluid?: true` 199. `AquarelleStroke` (239+) mirrors them (269, 276, `colorStops` ~280).
- `toStudioStroke` engine-slot conditional copies: [VERIFIED: toStudioStroke.ts:398-411]
```ts
      ...(s.tipOffset !== undefined && s.tool !== 'lift' ? { tipOffset: s.tipOffset } : {}),
      ...
      ...(s.solidPressureSize !== undefined && s.tool !== 'lift'
        ? { solidPressureSize: s.solidPressureSize }
        : {}),
      ...
      ...(s.colorStops !== undefined && s.colorStops.length > 0
        ? { colorStops: s.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) }
        : {}),
```
  `photoTips` + `tipColors` follow the identical conditional-spread law (lift-gated, absent = no key).
- `codec.ts`: `AQUARELLE_SCHEMA_VERSION = 1` (47); the ikj comment names the present-rule precedent [VERIFIED: codec.ts:100-104]:
```ts
// 261227-ikj: the multi-colour stroke record — fail closed, the tipOffset /
// solidPressureSize present-rule precedent. A present value must be a
// NON-EMPTY array of { i, color } stops ... Absent is valid. The saved-Roto-
// script schema runs the same rule at its own boundary.
```
  `isValidColorStops` 107-121; the `isStrokeShape` checks: `tipOffset` 186-192, `solidPressureSize` 197-206, `colorStops` 212-213. New validators for `photoTips` (count safe int 2..8, spread/sizeJitter finite 0..1) and `tipColors` (strict `#rrggbb`, length ≤ `PHOTO_TIPS_MAX_COLORS` 4096, present iff `photoTips` present) go here.
- Roto schema `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` has TWO mirrored engine-slot guards: the reason-string form at [VERIFIED: physicsPaintRotoScriptSchema.ts:616-622]:
```ts
  if (
    value.tipOffset !== undefined
    && (typeof value.tipOffset !== 'number'
      || !Number.isInteger(value.tipOffset)
      || value.tipOffset < 0
      || value.tipOffset > TIP_OFFSET_MAX)
  ) return 'engine.tipOffset';
```
  (`solidPressureSize` 626-632, `colorStops` 635) and the boolean form at [VERIFIED: physicsPaintRotoScriptSchema.ts:766-783]
```ts
  if (
    value.tipOffset !== undefined
    ...
  ) return false;
  ...
  if (
    value.solidPressureSize !== undefined
    && (typeof value.solidPressureSize !== 'number'
      || !Number.isInteger(value.solidPressureSize)
      || value.solidPressureSize < 0
      || value.solidPressureSize > SOLID_PRESSURE_SIZE_MAX)
  ) return false;
```
  (`colorStops` 788). Both must run the same photoTips/tipColors rules ("duplicated deliberately: a saved Roto script can reach this guard without ever calling the codec", 736-737).

### D. AQTL binary codec — `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`

- Current version is **16**; the ONE encoded version: [VERIFIED: scriptTimelineCodec.ts:211] `export const SCRIPT_TIMELINE_BINARY_VERSION = 16;` and the reader accepts 3..16: [VERIFIED: scriptTimelineCodec.ts:235] `const SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);`
- The version law: [VERIFIED: scriptTimelineCodec.ts:148-153] "VERSION LAW: v16 is the ONE encoded version … The decoder reads v3..v16". Each new per-stroke marker APPENDS a presence byte (the law 113-127: "an 11th marker bumps the format, not claims a value").
- Writer tail order in the engine block: `colorStops` marker 1049-1085, then `photoFluid` 1087-1097 (the last marker today) — **the photoTips + tipColors markers go right after `photoFluid`**, writing presence byte 0 when absent.
```ts
  const photoFluid = engine.photoFluid;
  if (photoFluid === undefined) {
    writer.u8(0);
  } else if (photoFluid !== true) {
    fail('invalid-value', 'engine.photoFluid must be true when present');
  } else {
    writer.u8(1);
  }
```
- Reader: the version-gated presence read `if (version >= 16) { photoFluid = reader.presence('engine.photoFluid'); }` at 1576-1580, then the engine object literal at 1582-1616 spreads conditionals (`...(colorStops !== undefined ? { colorStops } : {})`, `...(photoFluid ? { photoFluid: true as const } : {})`). New: `if (version >= 17)` blocks and spreads. Version guard at 1729-1731 (`unsupported-version`).

### E. Record state + canvas layer (app recorder)

- The sink idiom (last registration wins, unregister clears only if still registered): [VERIFIED: aquarelleRecordState.ts:606-619]
```ts
export type AquarelleLivePigmentSink = (hex: string) => void;

let livePigmentSink: AquarelleLivePigmentSink | null = null;

export function registerAquarelleLivePigmentSink(sink: AquarelleLivePigmentSink): () => void {
  livePigmentSink = sink;
  ...
}

export function pushAquarelleLivePigment(hex: string): void {
  livePigmentSink?.(hex);
}
```
  The colorStop twin (261227-ikj) is the closest precedent: 633-646 (`AquarelleColorStopSink`, `registerAquarelleColorStopSink`, `pushAquarelleColorStop`). The `tipColors` drain gets a sink twin here ("a sink twin of `registerAquarelleLivePigmentSink` / `pushAquarelleLivePigment`", spec §4).
- Per-stroke UI state signals: `aquarelleSolidTuning` (374), `aquarelleTipOffset` (399).
- `snapshotAquarelleRecord` 1842-1907 records `tipOffset` (gate 1882-1885: `isSurfaceBristleResponseId(selection.brushId) && aquarelleTipOffset.value !== 1`) and `solidPressureSize` (1893-1896: `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)`), returned via conditional spreads 1902-1905. `buildAquarelleStrokePayload` spreads them again 1934-1940. `photoTips` uses the same snapshot gate + spreads.
- Canvas layer: the engine is constructed with the callbacks literal at 875-1006 — `onStrokeSample` 876, `onSamplePigment` 889, `onStrokeEnd` 899-1005. The hand-painted record literal spreads: [VERIFIED: AquarelleCanvasLayer.tsx:966-979]
```ts
              ...(recordedTool !== 'lift' && snap.tipOffset !== undefined
                ? { tipOffset: snap.tipOffset }
                : {}),
              ...
              ...(recordedTool !== 'lift' && snap.solidPressureSize !== undefined
                ? { solidPressureSize: snap.solidPressureSize }
                : {}),
              ...(stops.length > 0 ? { colorStops: stops } : {}),
```
  The stroke-in-flight colour arrays live at 866-868 (`pendingPressColor`, `strokeBaseColor`, `strokeColorStops`), drained at onStrokeEnd 904-908. `tipColors` follows this shape (a `strokeTipColors: string[]` drained at end).
- Sinks registered after construction: live pigment 1062-1065 (`if (!painting) pendingPressColor = hex; engine.setPigment(pigmentFromHex(hex));`), colorStop 1075-1083 (computes stop index from `__samples.length − pendingSampleCount() + offset`).
- Live brush binding (the rAF config): 436-465 — `tipOffset: aquarelleTipOffset.value` (458), `solidPressureSize: aquarelleSolidTuning.value.pressureSize` (464) → `buildBrushForStroke`. The photo-tips state binds here the same way.

### F. Studio photo seam — `PhysicsPaintStudio.tsx` + `view/aquarellePhotoPick.ts`

- `buildAquarellePickSource` returns `{ paintCanvas, beneathCanvas, photoSampler, photoSourceSampler, placementSampler }` (2973). `photoSourceSampler` (2918) is the Auto-color Photo source: [VERIFIED: PhysicsPaintStudio.tsx:2950-2965]
```ts
        const referenceEvent = getColourReferencePhotoEvent(currentFrame);
        photoSourceSampler = referenceEvent === null
          ? createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight, { includeHiddenReference: true })
          : createPlacementPickSampler([referenceEvent], projectCanvasWidth, projectCanvasHeight);
```
  → the same source the photo tips must read (spec §3).
- `createPhotoPickSampler` (aquarellePhotoPick.ts:280-336) returns `(u, v) => string | null` — y-down uv; `photoPixelAt` 73-94 maps through the placement (translate → rotate → scale inverse); `readImagePixelHex` 107-138 is the 1×1 scratch canvas `drawImage` + `getImageData` (scratch canvas module-level at 96-97, `willReadFrequently: true`), alpha floor `PICK_MIN_ALPHA`, optional color grade, `null` on transparent/out-of-rect.
- Auto-color press freeze pattern (the model for the photo-tips press snapshot): `autoColorFrozenRef.current = resamplePx > 0 ? pick : null;` (3041-3042); the move handler 3085-3167 samples the frozen pick with `sampleAquarelleStackColorGrid({ stack, clientX, clientY, gridPx, source: effectiveSource, paintCanvas: frozen.paintCanvas, beneathCanvas: frozen.beneathCanvas, photoSampler: frozen.photoSourceSampler, placementSampler: frozen.placementSampler })` (3113-3123) and pushes `pushAquarelleLivePigment(hex)` + `pushAquarelleColorStop(hex, k)` (3132-3133 / 3163-3164).
- Photo-availability gate precedent: [VERIFIED: PhysicsPaintStudio.tsx:14114] `autoColorPhotoAvailable: listPhotoObjectRows(currentFrame).length > 0` → `photoSourceAvailable` prop (PhysicsPaintAutoColorButton.tsx:67, 71-74: "false when the current key carries no photo script … the Photo source greys out") and the runtime fallback `effectiveSource = requestedSource === 'photo' && listPhotoObjectRows(currentFrame).length === 0 ? 'canvas' : requestedSource` (3096-3098). The `Photo tips` toggle greys on the same predicate (spec §3 last bullet, §5).

### G. Adapter replay — `packages/efx-watercolor/src/adapter/engineAdapter.ts`

- **The adapter's engine has NO callbacks:** [VERIFIED: engineAdapter.ts:461] `engine = new WatercolorEngine(canvas, null, {}, width > 0 && height > 0 ? [width, height] : null)` — replay cannot use the live `EngineCallbacks` path; the tip-colour source must be an engine **setter** (the `setUnderlay` / `setPhotoBase` extension-seam pattern, 383-391).
- Replay colour today: `resolveStrokeColorFeed(stroke, pts)` (317-342) → per-sample `Pigment[]`, fed at `scriptBegin(..., samplePigment, ...)` (696-715) and `scriptMove(..., samplePigment)` (717). The per-sample feed is **per pointer sample**, not per tip; tip colours are a per-tip series (emission order) → a separate channel.
- `configure(stroke)` 573-627 maps payload → brush: `tipOffset: tool === 'lift' ? undefined : payload.tipOffset` (602), `solidPressureSize: tool === 'lift' ? undefined : payload.solidPressureSize` (608). `photoTips` rides the same call. Strokes enter through `applyStroke` 863-902, `renderAllStrokes` 903-928, `renderPartialStrokes` 934-996 (per-stroke `feedStates` map, `resetSheet` 776-786 clears `feedStates`). `scriptBegin` is called at 696 — the natural reset point for the tip-colour iterator.
- Replay must **never re-sample the photo** (spec §4): recorded `tipColors` is the only source on this path.

### H. UI rows — `view/aquarelleParamVisibility.ts` + `view/AquarelleGlobalsPanel.tsx`

- The visibility law is a pure function of `(activeTool, selectedMediumId)`; rows are `AquarelleParamRow` (92-128: `key`, `label`, `group`, `min/max`, `paint`, `hiddenForMedia`, `fixed`, `invert`, `water`, `blender`, `lift`), groups in `AQUARELLE_PARAM_GROUPS` (146-155: medium, paint, drying, noise, fibers, watercolor, relief, eraser), rows in `AQUARELLE_PARAM_ROWS` (202+). **There is no per-brush-response dimension in the visibility table today** — the spec's "visible only for the 8 Medium surface responses" gate must key off the selected response (`aquarelleBrushForActiveTool().brushId` → `isSurfaceBristleResponseId`, the same predicate the record gate uses at aquarelleRecordState.ts:1883/1894), not off `selectedMediumId` (`'medium' | 'watercolor' | 'water' | 'blender' | 'eraser'`). Flag this to the planner as an explicit UI-gate task.
- Panel fixed rows render directly in `AquarelleGlobalsPanel.tsx` (560-608: Blend strength, Dilution, Ignore paint mask, Opacity, Grain; groups map 610-626). The `Photo tips` group (toggle + Tips 2..8 + Spread 0..100 % + Size jitter 0..100 %) can follow the fixed-row pattern (like `blendStrength`/`dilution` at 561-576, `isAquarelleParamRowVisible(...)` gate) or a new group entry; the spec names a "group" — `AQUARELLE_PARAM_GROUPS` + `AQUARELLE_PARAM_ROWS` is the clean home if the visibility law gains a response predicate.
- `TipOffsetRow.tsx` (38) is the existing "Projection | Brush | Spray" row referenced by the spec's naming ruling; mounted at `PhysicsPaintRightPanel.tsx:625`.

### I. Probe + baselines — `packages/efx-watercolor/probe/medium-engine/`

- 23 committed baselines (unchanged gate): `blender`, `bristle-body0-1080`, `bristle-body100-1080`, `bristle-body100-2048`, `bristle-edge-1080`, `bristle-round-body0-1080`, `bristle-wet-1080`, `color-stops`, `cover-advect`, `cover-lift`, `cover-over-wet-prefix`, `cover-over-wet-subtract`, `cover-over-wet`, `cover-textured`, `edge-layer-neutral`, `neutral-identity`, `neutral-pigment`, `photo-blend`, `red-over-blue-50`, `tip-law-off-plain`, `tip-law-off-textured`, `watercolor-50`, `white-over-blue`.
- New scenario wiring: `run.mjs` scenario allow-list at 497-499 (one `!== '...'` chain plus the usage text at 423 and the invalid-message at 499); the per-scenario default sheet size at 620-622 (`if (scenarioRaw === 'color-stops' && sizeRaw === undefined) size = 512`); scenario bodies in `probe.ts`; `compare.mjs` committed-baseline equality (file top: "Baselines live in probe/medium-engine/baselines/<gate>.json on every recorded digest"). A `photo-tips` scenario (two-colour photo region, stroke across the boundary, replay digest, live-vs-replay, per-stamp cost at count 2..8 + photo-read count) gets its own new baseline; every one of the 23 existing digests must stay unchanged.
- Baseline JSON shape (e.g. `color-stops.json`): `gate`, `scenario`, `brush`, `emboss`, `body`, `light`, `wetMode`, `bakeMs`, `renderMs`, `width`, `height`, `digestPaper`, `digestTransparent`, `digestWhite`, `digestPigment`, `digestRelief`, `byteLength`, alpha-law fields, `thresholds`, `rows` — durations printed, never compared (compare.mjs:60).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| per-tip pigment swap | a new uniform / shader path | `this.pigment` swap around `carrierPass` + `bristleInk` (Engine.ts:4454-4480 precedent) | the carrier refill reads `this.pigment.coeffs` (6362) and the step law (6371-6382) already turns a change into pickup |
| photo pixel read | a new canvas sampler | `readImagePixelHex` via `photoSourceSampler` / `createPhotoPickSampler` (aquarellePhotoPick.ts:107, 280) | alpha floor, colour grade, placement transform, fail-closed null |
| per-stroke determinism | `Math.random` / time | the seeded `this.rng()` inside `eachDab` (like scatter/sizeJitter at 5750-5753) | live = replay; `traceSeed` / `paintSeedSalt` re-key |
| record sink plumbing | new store | sink twin of `registerAquarelleLivePigmentSink` (aquarelleRecordState.ts:606-619) | last-registration-wins, unregister-safe idiom |
| wire format | a JSON sidecar | AQTL markers appended after `photoFluid` + version bump | the version law (scriptTimelineCodec.ts:113-127, 148-185) |
| Paint-tab rows | a bespoke panel | `AQUARELLE_PARAM_ROWS` + `AquarelleGlobalsPanel` fixed rows | one exposure law shared by panel + top bar |
| photo-availability gate | a new probe | `listPhotoObjectRows(currentFrame).length > 0` (`autoColorPhotoAvailable`, PhysicsPaintStudio.tsx:14114) | the 261218-vgz Photo-source gate precedent |

## Common Pitfalls

1. **Spec anchor drift** — every Engine.ts line number in the spec is stale (+20 to +290 lines). Use the drift map above; grep again right before editing.
2. **Engine uv (y-up) vs app photo sampler uv (y-down)** — the tip landing (dx, dy) in engine doc uv must be passed to the photo sampler with `v` flipped (`1 − v`); check against `toUv` (Engine.ts:4238-4243) and the picker's `v = (clientY − rect.top) / rect.height` (aquarelleColorPicker.ts:245-246). Getting this wrong paints the photo upside-down with no error.
3. **Dab schedule stays per dab** — `bristleTravel` is cumulative and `tipOffsetDabAllowed` consumes the accumulated pixels (Engine.ts:5521-5532, 6243-6252). Run them ONCE per dab before the tip loop; looping per tip would consume `count ×` the travel and change when dabs happen (spec §2 last bullet).
4. **`beginBristles` per stroke** — the reservoir seed reads `this.pigment.coeffs` (Engine.ts:6163-6168); never re-seed per tip (spec Risk #1).
5. **Undo protection must cover the spread** — `coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter), …)` + `touch`/`protectHistory` run once per stamp (5503-5510). Tips may land up to `spread × r` from the centre; extend the rect or those tips deposit outside the undo/relief protection.
6. **RNG stream neutrality** — `eachDab` draws `2` rng values for scatter and `1` for sizeJitter (5750-5753) for every stroke. Photo-tips draws must be gated on the bag being present so a stroke without `photoTips` keeps the exact stream (identity baselines).
7. **Replay engine has no callbacks** — engineAdapter constructs `new WatercolorEngine(canvas, null, {}, …)` (461). The tip-colour source must be an engine setter (the `setUnderlay`/`setPhotoBase` extension-seam pattern) called by the adapter; the live path feeds the same setter from the frozen `photoSourceSampler`; the replay iterator resets at `scriptBegin` (696). Replay never touches the photo (self-contained .mce).
8. **Short/extra `tipColors`** — a short series holds its last colour (never black); extra entries ignored; the probe flags a count mismatch (spec §4). Fail closed in the codec: `tipColors` present iff `photoTips` present, ≤ 4096 (`PHOTO_TIPS_MAX_COLORS`), strict `#rrggbb`.
9. **Codec duplication** — validate `photoTips`/`tipColors` in THREE places: `codec.ts` `isStrokeShape` (186-213 area), Roto schema reason-string guard (~616-635), Roto schema boolean guard (~766-788). A saved Roto script never passes through the payload codec (comment 736-737).
10. **AQTL bump** — append after the `photoFluid` marker in the writer (1087-1097) and the `version >= 16` reader block (1576-1580); bump `SCRIPT_TIMELINE_BINARY_VERSION` to 17 (211), add 17 to `SCRIPT_TIMELINE_BINARY_READ_VERSIONS` (235), update the header comment block (12-23, 44-77, 148-185). Old v16 bodies must decode with the fields absent.
11. **Neutral record byte-identity** — every new field rides conditional spreads (canvas layer literal 966-979, `buildAquarelleStrokePayload` 1934-1940, `toStudioStroke` 398-419); no `undefined` residue; no `photoTips`/`tipColors` key when absent.
12. **Per-stroke snapshot at press** — read the UI state at press (like `snapshotAquarelleRecord` for `tipOffset`/`solidPressureSize`); moving the rows afterwards never re-bakes a recorded stroke; the engine reads the stroke's recorded bag first (the `solidPressureSize` precedent, Engine.ts:4520-4524 comment).
13. **Photo read cost** — `readImagePixelHex` is `drawImage` + `getImageData` per call on a shared 1×1 scratch canvas (`willReadFrequently: true`); count = tips × stamps (count 2..8). Measure per-stamp cost in the probe before considering an ImageData cache (CONTEXT.md "Photo read caching"; spec Risk #6).
14. **The `c/c0/c1` read is per stamp today** (5489-5491) — for photo tips, recompute per tip from the tip's pigment (the `amount`/`scatteringDeposit` factors stay the stamp's).
15. **Visibility gate is not per-response today** — the Paint-tab row law is `(activeTool, selectedMediumId)` only; the 8-response gate needs the selected brush id (see §H).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (run, never watch) |
| Config file | existing package/vitest setup (no new config — "no test config hacks") |
| Quick run command | `pnpm --dir packages/efx-watercolor exec vitest run` |
| Full suite command | `pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir app exec tsc --noEmit` |
| Probe (headless Chrome) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate <name> --scenario <name> …` + `compare.mjs` |

### Phase Requirements → Test Map (from spec §6 "Gates")
| Gate | Behavior | Test Type | Where |
|---|---|---|---|
| codec accept/refuse | `photoTips` count 2..8 int, spread/sizeJitter finite 0..1; `tipColors` `#rrggbb`, ≤ 4096, present iff `photoTips` | unit | `packages/efx-watercolor/src/payload/*.test.ts` (next to `codec.ts`) |
| `toStudioStroke` round-trip | conditional spread, lift-gated, absent = no key | unit | `toStudioStroke.test.ts` |
| Roto schema boundary | both guards run the same rule | unit | `physicsPaintRotoScriptSchema` tests |
| AQTL v17 round-trip | write+read v17; v16 body decodes with fields absent | unit | `scriptTimelineCodec` tests |
| tip schedule determinism | same seed → same tips (positions/sizes) | unit | engine test (seeded) |
| per-tip pigment reaches `carrierPass` + `bristleInk` | swap around the tip's carrier + ink | unit | engine test |
| short `tipColors` holds last colour | fail-closed (never black) | unit | engine/adapter test |
| probe: two-colour photo | tips on both sides carry their side's colour; replay digest; live-vs-replay digest; same stroke twice = same tips+colours; per-stamp cost at count 2..8 + photo read count | probe (headless Chrome) | `probe/medium-engine/probe.ts` + new `photo-tips` baseline |
| identity | all 23 existing baselines unchanged | probe | `compare.mjs` vs committed baselines |

### Wave 0 Gaps
- [ ] `photo-tips` probe scenario + baseline: `probe.ts` scenario body; `run.mjs` scenario list (497-499, usage 423); default size (620-622 area); `probe/medium-engine/baselines/photo-tips.json`.
- [ ] Engine tip-colour source seam tests (live callback + replay iterator; reset at `scriptBegin`).
- [ ] AQTL v17 write/read + v16-compat test.
- [ ] sink-twin test for `tipColors` drain at `onStrokeEnd`.
- [ ] No new framework install needed — existing vitest + probe harness cover everything.

## Security Domain

| ASVS Category | Applies | Standard Control |
|---|---|---|
| V2 Authentication | no | local desktop app |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | fail-closed validation of the new record fields at all three boundaries (payload codec, Roto schema ×2) and in the AQTL writer/reader; bounds: count 2..8, spread/sizeJitter 0..1, `tipColors` ≤ 4096 strict `#rrggbb`, present-iff rules |
| V6 Cryptography | no | — |

Known threat patterns: **malformed saved script / .mce payload** (tampered `photoTips`/`tipColors` — oversized arrays, non-hex strings, non-finite numbers) → STRIDE Tampering → fail-closed refusal in codec + Roto schema + AQTL reader (the existing `isValidColorStops` precedent, codec.ts:105-121); **unbounded allocation** (`tipColors` length) → DoS → `PHOTO_TIPS_MAX_COLORS` 4096 cap enforced in the codec; **replay drift** (re-sampling the photo on replay when the photo changed/deleted) → Integrity → replay reads only recorded `tipColors`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The photo sampler's u/v is y-down DOM-normalized and the engine doc uv is y-up, so the tip sample needs `1 − v` | §A uv, Pitfall 2 | tips sample the photo vertically mirrored; probe two-colour scene catches it if the colours are top/bottom |
| A2 | The `Photo tips` UI gate will need the selected brush response (not `selectedMediumId`) because the visibility table has no per-response dimension | §H, Pitfall 15 | group shows for Pen 1B / watercolor; or wrongly hidden |
| A3 | A per-tip pigment change re-triggers `uPigmentStep` on the carrier (the ikj colour-step law) and that is the intended pickup blend | §A carrier step | colour step could be too strong/weak — UAT/probe judgment |
| A4 | Live tip sampling needs a new engine seam (callback or setter) — no existing callback matches a per-dab tip colour | §A EngineCallbacks, §F | extra plumbing or a different seam (e.g. app pushes a per-dab colour through a WeakMap-like door) |
| A5 | `photoTips` state is per-stroke recorded exactly like `tipOffset`/`solidPressureSize` (snapshot at press, engine reads recorded value first) | §E, Pitfall 12 | re-bake after tuning could use the wrong value |

**If this table is empty:** n/a.

## Open Questions

None. The user-facing calls are locked in CONTEXT.md (disc spread, photo-read measurement first, UI defaults, toggle OFF). Implementation-shape choices (RNG draw order, tip-colour threading, probe scenario naming) are explicitly Claude's Discretion.

## Sources

### Primary (HIGH confidence — read from the current tree this session)
- `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md` — the law, gates, risks, non-goals
- `packages/efx-watercolor/src/playground/Engine.ts` — `eachDab` 5727, stamp callback 5511-5670, `c/c0/c1` 5489-5491, `carrierPass` 6284, `uPigmentA/B` 6362-6364, pigment step 6371-6382, `beginBristles` 6135, `stampScripted` 4454, `pigmentAt` 4435, `s.azimuth` 4567/4698, `tipStrokeAngle` 842/5744, `EngineCallbacks` 256-293, `onSamplePigment` 4375, `toUv` 4238-4243, `setPigment` 2983
- `packages/efx-watercolor/src/playground/brushes.ts` (84-91, 398, 430) and `bristles.ts` (551-560); `brushBridge.ts` (107-114, 209-217, 247-257)
- `packages/efx-watercolor/src/payload/toStudioStroke.ts` (109, 141, 149, 156, 239, 269, 276, 398-419); `payload/codec.ts` (47, 100-121, 186-213)
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` (616-635, 766-788)
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` (148-185, 211, 235, 1049-1097, 1543-1616, 1729-1731)
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` (374, 399, 606-646, 1842-1907, 1934-1940)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (436-465, 866-1006, 1062-1083)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (2918-2973, 2981-2994, 3041-3042, 3085-3167, 14114)
- `app/src/components/physic-paint/view/aquarellePhotoPick.ts` (73-138, 280-336); `view/aquarelleColorPicker.ts` (178-188, 245-246)
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` (317-342, 461, 573-627, 675-727, 776-786, 863-996)
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` (92-155, 202); `view/AquarelleGlobalsPanel.tsx` (560-626); `view/TipOffsetRow.tsx` (38); `view/PhysicsPaintRightPanel.tsx` (625); `view/PhysicsPaintAutoColorButton.tsx` (65-89)
- `packages/efx-watercolor/probe/medium-engine/` — 23 baselines; `run.mjs` (423, 497-499, 620-622); `compare.mjs`; `harness.test.ts`; `baselines/color-stops.json` shape

### Secondary (MEDIUM confidence)
- `.planning/quick/261229-fu7-…-CONTEXT.md` — user decisions (verbatim above)
- `SPECS/v2.2.1/` prior quick research precedent (e2b RESEARCH.md format)

## Metadata

**Confidence breakdown:**
- Standard stack / anchors: HIGH — every anchor re-verified in the current tree with line ranges and verbatim quotes
- Architecture: HIGH — the dab path, sink idiom, adapter feed, AQTL version law, and probe harness are all read directly
- Pitfalls: HIGH (drift, y-flip, schedule, coverRect, RNG neutrality verified); MEDIUM on the carrier step-strength feel (A3, UAT territory)

**Research date:** 2026-12-29
**Valid until:** 30 days (engine moves fast with quicks; re-grep anchors before planning if HEAD has moved)
