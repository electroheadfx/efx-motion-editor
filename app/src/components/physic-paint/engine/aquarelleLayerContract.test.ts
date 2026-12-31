// ============================================================
//  aquarelleLayerContract — the live aquarelle surface is a
//  transparent, coordinate-aligned, correctly-stacked pigment
//  layer (56-12). Never an opaque island.
//
//  1. TRANSPARENT  — compositor display mode, never the vendor's
//     own paper/desk composite (v1.0 compositor law).
//  2. ALIGNED      — exact-fit view (no fit margin), so pointer
//     UV is the plain rect fraction like engine-1.
//  3. STACKED      — above the program-monitor cache (z 0),
//     below the onion/overlay family (z 5).
//  4. CACHE        — the snapshot is resolved BEFORE engine.clear().
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const layer = readFileSync(resolve(__dirname, './AquarelleCanvasLayer.tsx'), 'utf8');
const mount = readFileSync(resolve(__dirname, './PhysicsPaintCanvasMount.tsx'), 'utf8');
const engine = readFileSync(
  resolve(__dirname, '../../../../../packages/efx-watercolor/src/playground/Engine.ts'),
  'utf8',
);
const shaders = readFileSync(
  resolve(__dirname, '../../../../../packages/efx-watercolor/src/playground/shaders.ts'),
  'utf8',
);
const css = readFileSync(resolve(__dirname, '../physicsPaintStudio.css'), 'utf8');
const studio = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');

function countOccurrences(source: string, literal: string): number {
  return source.split(literal).length - 1;
}

describe('aquarelle layer is a compositor pigment layer (56-12)', () => {
  it('TRANSPARENT: display composites pigment on transparent, never the vendor paper', () => {
    expect(layer).toContain('engine.setCompositorLayer(true)');
    // 2026-10-26 round 2: the live surface is PIGMENT alpha, not the opaque
    // transmittance export (that mode stays for capture/storage).
    expect(engine).toContain('this.compositorLayer ? MODE.pigment : MODE.screen');
    // WebGL canvas must keep alpha, or transparent output is composited opaque.
    expect(engine).toContain('alpha: true');
    // Outside the sheet is empty in every compositor mode — never the desk colour.
    expect(shaders).toContain('o = (uMode == 2 || uMode == 4) ? vec4(0.0)');
  });

  it('LIVE ALPHA: the compositor display emits premultiplied pigment alpha', () => {
    // alpha = 1 − min(r,g,b), colour = (t − min)/alpha, written PREMULTIPLIED
    // (F1 contract: the WebGL context is premultipliedAlpha). Light washes
    // stay translucent; dense pigment masks — the user-reported lost
    // semi-transparency.
    expect(engine).toContain('pigment: 4');
    // 2026-11-21 (the artist's live-vs-committed report): alpha is the
    // DARKNESS alpha only — the exact law the committed sheet converts to
    // (rasterAlpha.ts: 1 − min(t)), so the live surface and a move/re-bake
    // render the same pixels. The retired 64-13 coverage term made Body-100
    // paint opaque live and translucent once committed.
    expect(shaders).toContain('float tMin = min(min(tSrgb.r, tSrgb.g), tSrgb.b)');
    expect(shaders).toContain('float alpha = clamp(1.0 - tMin, 0.0, 1.0)');
    expect(shaders).not.toContain('max(darkAlpha, cov)');
    // 64-04: the emboss shade multiplies the already-premultiplied colour only;
    // alpha is untouched, so the premultiplied contract still holds.
    expect(shaders).toContain('o = vec4(pigment * alpha * shade, alpha)');
  });

  it('CACHED BASE: the committed sheet converts to pigment alpha at DISPLAY only', () => {
    // Storage keeps the opaque transmittance bytes (option B); the cached-base
    // element renders the same pigment law as the live surface.
    expect(mount).toContain('AquarelleCachedBaseLayer');
    const cachedBase = readFileSync(resolve(__dirname, './AquarelleCachedBaseLayer.tsx'), 'utf8');
    expect(cachedBase).toContain('transmittanceSourceToPigmentAlpha');
    expect(cachedBase).toContain('aquarelle-cached-base');
    // The storage seam stays the raw opaque export.
    expect(engine).toContain("exportCanvas(background: ExportBackground = 'transparent'");
  });

  it('ALIGNED: exact-fit view — pointer UV is the plain rect fraction, no fit margin', () => {
    expect(engine).toContain('this.fitPadding = on ? 0 : FIT_PADDING');
    expect(engine).toContain('const pad = 2 * this.fitPadding * this.dpr');
    // The live surface maps through the engine's getBoundingClientRect + dpr + view.
    expect(engine).toContain('private toUv(');
    expect(engine).toContain('this.canvas.getBoundingClientRect()');
  });

  it('REFIT: a live rect or DPR change re-fits the captured pointer geometry', () => {
    // 261027 UAT round 4 (Bug 3): `fitCanvas` captures dpr + canvasSize + view
    // at construction and `toUv` maps the LIVE rect through those captured
    // values. A CSS box change (Studio window/panel resize) or a DPR change
    // (window moved across displays) with no canvas remount left the mapping
    // stale — paint landed ~200 px away from the pen until Studio reopened.
    // The layer must observe both drifts and call the engine's public resize().
    expect(layer).toContain('new ResizeObserver(');
    expect(layer).toContain('resizeObserver.observe(canvas)');
    expect(layer).toContain('engine.resize()');
    expect(layer).toContain('window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)');
    expect(layer).toContain('resizeObserver.disconnect()');
    // resize() must route through fitCanvas, which re-captures ALL THREE
    // mapped inputs from the live canvas before updateView derives the view.
    const resizeBody = engine.slice(engine.indexOf('resize() {'), engine.indexOf('destroy() {'));
    expect(resizeBody).toContain('this.fitCanvas()');
    const fitCanvasBody = engine.slice(
      engine.indexOf('private fitCanvas() {'),
      engine.indexOf('/** The zoom that shows the whole sheet'),
    );
    expect(fitCanvasBody).toContain('window.devicePixelRatio');
    expect(fitCanvasBody).toContain('this.canvas.getBoundingClientRect()');
    expect(fitCanvasBody).toContain('this.updateView()');
  });

  it('STACKED: above the cached composite, below the overlay family', () => {
    expect(css).toContain('.demo-canvas-shell .aquarelle-live-canvas');
    const rule = css.slice(css.indexOf('.demo-canvas-shell .aquarelle-live-canvas'));
    expect(rule.slice(0, rule.indexOf('}'))).toContain('z-index: 4');
    // Program monitor (the cache) stays at 0 — aquarelle paints over it.
    // Anchor on the bare rule so the aquarelle-compositing override is skipped.
    const monitor = css.slice(css.indexOf('\n.physics-paint-program-monitor {'));
    expect(monitor.slice(0, monitor.indexOf('}'))).toContain('z-index: 0');
  });

  it('CACHE: the sheet is read before engine.clear() wipes it', () => {
    // Resolved eagerly in the Studio handler — a deferred factory would read
    // the cleared sheet and commit empty (the navigation cache-loss bug).
    expect(studio).toContain('const liveAlphaCanvas = snapshot()');
    expect(layer.indexOf('onCaptureFrameRef.current?.(lastPlayFrameRef.current, settledSnapshot, captureTrackId)'))
      .toBeLessThan(layer.indexOf('engine.clear()'));
  });

  it('CACHE: the settled (dry) look is captured, never the wet stroke-end (261123-pee)', () => {
    // HOLD-WET (261123-pee): the live sheet never auto-dries — the settle cap
    // (the automatic `engine.fix(true)` armed on the last wet timestamp, plus
    // its `wasAwake && !awake` export block) is GONE. The committed look comes
    // from the dry-first capture (every commit capture runs `settleSheetNow`
    // through `settledSnapshot`) and from the explicit Dry's own settled
    // capture; no capture ships the wet sheet.
    expect(engine).toContain('get isAwake(): boolean');
    expect(layer).not.toContain('engine.fix(true)');
    expect(layer).not.toContain('settleCapArmed');
    expect(layer).not.toContain('lastWetAt');
    expect(layer).toContain('const settledSnapshot = () => { settleSheetNow(); return snapshot(); };');
    expect(layer).toContain('const awake = engine.isAwake');
    // HOLD-WET (261123-vkb): the awake-to-asleep stamp is floored at the same
    // visible settle cap the commit path passes, so a dry re-render of a held
    // sheet never records a cuisson below the bake's `settleCap`.
    expect(layer).toContain('if (wasAwake && !awake) stampPendingSettle(aquarelleVisibleSettleTicks(aquarelleParams.value.dry));');
  });

  it('HOLD-WET (261123-pee): the live sheet holds wet; only a commit settle lifts it', () => {
    // The artist law: paint stays wet until Dry — no automatic drying, wet
    // one-frame Re-render/Apply. The layer arms the hold at construction, the
    // rAF tick re-arms it while the engine is not mid-fix, and ONLY the
    // commit-path settle wrapper (`settleSheetNow`) lifts it (dry-on-leave).
    expect(layer).toContain('engine.setHoldWet(true)');
    expect(countOccurrences(layer, 'engine.setHoldWet(true)')).toBe(2);
    expect(layer).toContain('if (!engine.isFixing) engine.setHoldWet(true)');
    expect(countOccurrences(layer, 'engine.setHoldWet(false)')).toBe(1);
    // The commit settle drives an in-flight explicit Dry to completion, then
    // the NO-STEP capture settle (no engine history step — `fix(` stays the
    // Dry sink's only call), then stamps the cap floor and lifts the hold.
    expect(layer).toContain('const FIX_SETTLE_TICKS = Math.round(FIX_SETTLE_MS / HOST_TICK_MS);');
    expect(layer).toContain('const settleSheetNow = () => {');
    expect(layer).toContain('engine.tick(HOST_TICK_MS / 1000);');
    expect(layer).toContain('aquarelleVisibleSettleTicks(aquarelleParams.value.dry)');
    expect(layer).toContain('if (!engine.settleForCapture()) return false;');
    expect(layer).toContain('stampPendingSettle(capTicks);');
    expect(layer).toContain('engine.setHoldWet(false);');
    expect(countOccurrences(layer, 'engine.fix(')).toBe(1);
    // The Dry sink reports the ENGINE's own outcome — `fix()` opened a step or
    // not — so the ledger aligns one entry with one engine 'dry' step.
    expect(layer).toContain('onDryApplied?: (opened: boolean) => void;');
    expect(layer).toContain('const onDryAppliedRef = useRef(props.onDryApplied);');
    expect(layer).toContain('onDryAppliedRef.current?.(started)');
    expect(layer).toContain('const started = engine.fix();');
  });

  it('HOLD-WET (261123-pee): the Dry settle capture is stale-proof', () => {
    // A pending Dry settle capture dies when the wet state it was scheduled
    // for is renewed: a subsequent Dry cancels the previous window, a stroke
    // start cancels it (replacing the retired auto-fix reopen), and the
    // callback re-checks the frame, the engine history revision and the
    // post-Dry settled state before it commits anything.
    expect(layer).toContain('const cancelPendingDrySettleCaptures = () => {');
    const liveSink = layer.slice(
      layer.indexOf('const offDry = onAquarelleDry('),
      layer.indexOf('const offDryCapture = onAquarelleDry('),
    );
    const cancelIdx = liveSink.indexOf('cancelPendingDrySettleCaptures();');
    const fixIdx = liveSink.indexOf('const started = engine.fix();');
    expect(cancelIdx).toBeGreaterThan(-1);
    expect(fixIdx).toBeGreaterThan(cancelIdx);
    // The pointerdown handler inherits the cancel after the lift-refusal gate.
    const gate = layer.slice(
      layer.indexOf('const reopenSettleOnPaint = '),
      layer.indexOf("window.addEventListener('pointerdown', reopenSettleOnPaint, true);"),
    );
    expect(gate.indexOf('cancelPendingDrySettleCaptures();'))
      .toBeGreaterThan(gate.indexOf('onLiftBlockedRef.current?.(refusal)'));
    expect(layer).not.toContain('engine.cancelAutoFix()');
    // Schedule-time truth: the sheet must have been wet, and the engine's
    // revision at schedule must survive to the callback.
    // WR-02: an in-flight fix is still a wet sheet for the capture decision.
    expect(layer).toContain('drySheetWasWet = engine.hasStandingWater || engine.isFixing;');
    expect(layer).toContain('if (!drySheetWasWet) {');
    expect(layer).toContain('const dryRevision = engine.historyRevision;');
    expect(layer).toContain('const revisionChanged = engine.historyRevision !== dryRevision;');
    expect(layer).toContain('const settled = !engine.isFixing && !engine.hasStandingWater;');
    // WR-01: `settled` is telemetry only — an unsettled sheet is driven to
    // completion by settledSnapshot, never dropped on a slow/background rAF.
    expect(layer).toContain('if (frameChanged || revisionChanged || !hasPaint) return;');
    expect(layer).not.toContain('revisionChanged || !settled');
    // The capture itself reads through the dry-first factory.
    expect(layer).toContain('onCaptureFrameRef.current?.(dryPlayFrame, settledSnapshot);');
  });

  it('HOLD-WET (261123-pee): the settle stamp floor is defaulted at the parameter', () => {
    // The app tsconfig is strict, so an optional parameter types as
    // `number | undefined` — a cast would ship Math.max(undefined, n) → NaN
    // and the bake would read settleCapped false. The default is the fix.
    expect(layer).toContain('const stampPendingSettle = (minTicks = 0) => {');
    expect(layer).toContain('Math.max(minTicks, Math.round((performance.now() - pending.endedAt) / HOST_TICK_MS))');
    // Exactly the two remaining no-argument call sites: endSheetSession and
    // the frame-change stamp. (The awake-to-asleep stamp passes the visible
    // settle cap — 261123-vkb — so it is no longer a no-argument call.)
    expect(countOccurrences(layer, 'stampPendingSettle();')).toBe(2);
  });

  it('CACHE: a blank sheet never overwrites existing cache', () => {
    expect(engine).toContain('get hasPaint(): boolean');
    expect(layer).toContain('engine.hasPaint');
    // After a frame-change clear the new frame starts clean.
    expect(layer).toContain('wasAwake = false');
  });

  it('CACHE: aquarelle capture composes cached base + live sheet under the pigment law', () => {
    // 2026-10-26 round 2: a Paint track is one PIGMENT sheet. The live
    // transmittance sheet converts to straight-alpha pigment and composites
    // over the cached base (white paper base beneath), so the stored sheet is
    // t' = a*C + (1-a)*t_base — the later one-fond multiply reconstructs the
    // editor's live result exactly. Neither opaque source-over (covers the
    // base wholesale) nor multiply (glazes it) is the law.
    // 261028-k03: exactly ONE `cachedBase: null` literal is allowed — the Lift
    // erase seam, where the base pixels travel in `baseCanvas` (the punched
    // D^K composite) instead of the cached bytes.
    // 261028-k03g: two null-base literals by design — the raster Lift merge and
    // the scripted Lift's DIRECT encode of the punched composite (which must
    // never merge the live sheet over a payload that already carries it).
    // LIVE-SEED (2026-11-21): the ordinary UNSEEDED capture still keeps the
    // pinned base; the SEEDED route pins a null merge base through the ref
    // (see the LIVE-SEED test below), never a third `cachedBase:` literal.
    const nullBaseSites = studio.match(/cachedBase: null/g) ?? [];
    expect(nullBaseSites).toHaveLength(2);
    const eraseCapture = studio.slice(studio.indexOf('cachedBase: null'));
    expect(eraseCapture).toContain('baseCanvas: punched.canvas');
    expect(studio).toContain('aquarelleMergeBaseRef');
    expect(studio).toContain("mergeBlend: 'pigment-alpha'");
    expect(studio).not.toContain("mergeBlend: 'source-over'");
    expect(studio).not.toContain("mergeBlend: 'multiply'");
    // Same seam engine-1 uses — no second cache system.
    expect(studio).toContain('captureLivePixels');
  });

  it('KEY = CACHE: a key opens on its cache; strokes are NEVER replayed (2026-11-22)', () => {
    // Artist law: every key opens on its committed CACHE image, and no key
    // change, lift or Studio open may ever replay recorded strokes. The old
    // live-seed replay (10 s on a real frame) is GONE from the Studio layer.
    const packageImport = layer.slice(0, layer.indexOf("} from '@efxlab/efx-watercolor';"));
    expect(packageImport).not.toContain('seedAquarelleEngine');
    expect(packageImport).not.toContain('AquarelleSeedHandle');
    expect(layer).not.toContain('seedAquarelleEngine');
    expect(layer).not.toContain('seedSheet');
    expect(layer).not.toContain('abandonSeed');
    expect(layer).not.toContain('FRAME_SEED_DEBOUNCE_MS');
    expect(layer).not.toContain('seeding');
    // Mount: the key's cached image (the underlay) is bound; nothing replays.
    const mountSeedIdx = layer.indexOf('syncUnderlay();');
    expect(mountSeedIdx).toBeGreaterThan(-1);
    expect(layer.indexOf('clearSheetPaint')).toBeGreaterThan(-1);
    // A reset (Apply, lift, track switch) wipes and keeps the cache base.
    const resetBody = layer.slice(layer.indexOf('const resetSheet = () => {'));
    expect(resetBody.slice(0, resetBody.indexOf('};'))).toContain('clearSheetPaint();');
    expect(resetBody.slice(0, resetBody.indexOf('};'))).toContain(
      'aquarelleSheetSeeded.value = false;',
    );
    // A frame change restores THIS SESSION's captured sheet or leaves the
    // sheet blank over the key's cache — never a replay.
    const frameChange = layer.slice(
      layer.indexOf('const frameEvents = getSeedEventsRef.current?.(playFrame) ?? null;'),
    );
    expect(frameChange).toContain('aquarelleSheetSeeded.value = restoreCachedSheet(playFrame, frameEvents);');
    // SHEET CACHE: the engine's exact layer set (an upload, not a replay),
    // captured on leave and validated by the frame's canonical whole-event
    // script digest (64-28 IN-05 — never counts alone).
    expect(layer).toContain('engine.captureSheet()');
    expect(layer).toContain('engine.restoreSheet(cached)');
    expect(layer).toContain('const SHEET_CACHE_MAX_FRAMES = 3;');
    expect(layer).toContain('if (entry.signature !== signature) {');
    expect(layer).toContain('aquarelleSheetSeeded.value = true;');
    // NEVER STACK: a RESTORED sheet carries the committed base in its own
    // channels, so the display underlay stays unbound for it; a blank sheet
    // keeps the cached image as the display base.
    expect(layer).toContain('export const aquarelleSheetSeeded = signal(false)');
    expect(layer).toContain('const seeded = aquarelleSheetSeeded.value;');
    expect(layer).toContain('const url = seeded ? null : underlayUrlRef.current;');
    expect(layer).toContain('(underlayApplied || aquarelleSheetSeeded.value)');
    // The mount forwards the frame getter through a ref like every other
    // aquarelle seam — no effect, no state, no memo.
    expect(mount).toContain('getAquarelleSeedEvents');
    expect(mount).toContain('getSeedEvents={(frame) => getAquarelleSeedEventsRef.current?.(frame) ?? null}');
    // Studio: a restored sheet's ordinary capture NEVER re-merges the cached
    // base — the exported sheet alone is the stored result. The null base
    // rides the ref so the two Roto-owned literals stay the only
    // `cachedBase: null` sites.
    const seededBranch = studio.slice(
      studio.indexOf('} else if (aquarelleSheetSeeded.value) {'),
      studio.indexOf('} else {', studio.indexOf('} else if (aquarelleSheetSeeded.value) {')),
    );
    expect(seededBranch).toContain('cachedBase = null;');
    expect(seededBranch).toContain('base: null');
    expect(seededBranch).not.toContain('cachedBase: null');
    // The Studio still reads the script per FRAME (the sheet cache signs the
    // frame being left) — never as a replay source.
    expect(studio).toContain('getAquarelleEventsForFrame(frame)');
    // REBAKE ADOPTION (2026-11-23): a re-render (Apply, a script edit — the
    // artist's manual base rebuild) hands its bake engine's EXACT sheet to
    // the live layer. Painting on it then blends and picks up like a fresh
    // bake: no stroke replay, no rebake per stroke. The sheet carries
    // last-touch AGES so the engine hop keeps the base's wetness.
    expect(layer).toContain('onAdoptSheetReadyRef.current?.(adoptSheet);');
    expect(layer).toContain('if (!engine.restoreSheet(sheet)) return false;');
    expect(layer).toContain('onAdoptSheetReadyRef.current?.(null);');
    expect(mount).toContain('onAdoptSheetReady={(adopt) => onAquarelleAdoptSheetReadyRef.current?.(adopt)}');
    // quick 261217-s2u (acceptance 8): a frame holding a photo placement
    // re-renders from the script; skip the live sheet adoption so the next
    // capture merge starts from the baked key (pickup parity).
    expect(studio).toContain('if (!events.some(isAquarellePhotoEvent)) aquarelleAdoptSheetRef.current?.(target.appFrame, sheet);');
    expect(studio).toContain('onAquarelleAdoptSheetReady: handleAquarelleAdoptSheetReady,');
  });

  it('CACHE EYE: hiding the committed sheet also hides a SEEDED live sheet (2026-11-30)', () => {
    // The eye must hide the committed sheet on EVERY toggle. On a SEEDED
    // sheet the committed paint lives in the live engine canvas itself:
    // `syncUnderlay` forces `visible = false, url = null` and
    // `aquarelleBaseCompositedLive` steps the cached base aside, so the old
    // CSS hide had nothing left to hide. The eye became a no-op after the
    // first re-bake — any move/duplicate/delete re-applies the frame script
    // through `applyAquarelleTimeline`, whose `onSheet` seeds the live sheet
    // (the artist's "works once, then the second time I switch off the cache
    // stays visible all time").
    //
    // The fix is DISPLAY-ONLY, exactly like the cached-base hide: the live
    // canvas element itself is hidden while the eye is off and the sheet is
    // seeded, so no capture, save or export ever reads the eye. The
    // selection/vector overlays are SIBLINGS of the canvas and stay on
    // screen — the curves remain inspectable while the sheet is hidden.
    const expectSource = (source: string, needle: string): void => {
      expect(source.includes(needle), `missing source text: ${needle}`).toBe(true);
    };
    expectSource(
      layer,
      'const eyeHidesSeededSheet = !frozenCacheVisible.value && aquarelleSheetSeeded.value;',
    );
    expectSource(layer, "visibility: eyeHidesSeededSheet ? 'hidden' : undefined,");
    // The eye never writes engine or seed state: toggling it is not a
    // capture, a save or an export input (261101-o2m D-02).
    expect(layer).not.toContain('frozenCacheVisible.value = ');
    // The overlays stay siblings AFTER the canvas node, so a hidden sheet
    // never hides the selection boxes or curves.
    const canvasIdx = layer.indexOf('class="aquarelle-live-canvas"');
    const overlayIdx = layer.indexOf('<AquarelleStrokeOverlay');
    expect(canvasIdx).toBeGreaterThan(-1);
    expect(overlayIdx).toBeGreaterThan(canvasIdx);
  });

  it('SHEET CACHE: the signature is the canonical whole-event digest (64-28 IN-05)', () => {
    // IN-05: the shipped signature hashed `events.length`, each event's
    // mutationId and each event's point count only, so a script edit that kept
    // those three counts restored a STALE cached sheet. The identity is now a
    // canonical digest of the whole event list, and the count-only walk is gone.
    // 64-30 widened this import with the presence predicate (IN-02).
    expect(layer).toContain(
      "import { aquarelleSheetSignature, hasCacheableScript } from './aquarelleSheetSignature';",
    );
    // Both capture paths and the restore path go through the ONE module.
    expect(layer).toContain('rememberSheet(leavingFrame, aquarelleSheetSignature(leavingEvents), engine.captureSheet())');
    expect(layer).toContain('rememberSheet(frame, aquarelleSheetSignature(events), sheet)');
    expect(layer).toContain('takeSheet(frame, aquarelleSheetSignature(events))');
    // The count-only walk is deleted, not merely unused.
    expect(layer).not.toContain('const seedSignature');
    expect(layer).not.toContain('mutationId + 0x9e3779b9');
    expect(layer).not.toContain('pts?.length');
  });

  it('SHEET CACHE: one predicate answers both sides of the cache (64-30 IN-02)', () => {
    // IN-02: rememberSheet parked a script restoreCachedSheet would never
    // take — only the restore side tested for an empty event list, so an
    // empty script could sit in the cache under a valid digest forever.
    // The emptiness answer now lives beside the digest and BOTH sides call it.
    // Pins use the one-line message form: a toContain on the whole layer
    // dumps the source into the failure diagnostic.
    const cacheBlock = layer.slice(
      layer.indexOf('const SHEET_CACHE_MAX_FRAMES = 3;'),
      layer.indexOf('// LIVE OVER COMMITTED'),
    );
    const expectSource = (source: string, needle: string): void => {
      expect(source.includes(needle), `missing source text: ${needle}`).toBe(true);
    };
    const expectMissing = (source: string, needle: string): void => {
      expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false);
    };
    expectSource(
      layer,
      "import { aquarelleSheetSignature, hasCacheableScript } from './aquarelleSheetSignature';",
    );
    // The restore side asks the predicate; no hand-rolled emptiness test
    // survives in the cache block.
    expectSource(cacheBlock, 'if (!hasCacheableScript(events)) return false;');
    expectMissing(cacheBlock, 'events.length === 0');
    expectMissing(cacheBlock, '!events ||');
    // Both remember sites ask the same predicate — an empty list parks
    // nothing, exactly because the restore side would refuse it.
    expectSource(
      layer,
      'if (hasCacheableScript(events)) rememberSheet(frame, aquarelleSheetSignature(events), sheet);',
    );
    // 2026-11-24: the frame-leave parking also asks whether the leaving
    // sheet is base-carrying — see the dedicated pin below.
    expectSource(
      layer,
      'if (aquarelleSheetSeeded.value && hasCacheableScript(leavingEvents)) {',
    );
  });

  it('SHEET CACHE: only a BASE-CARRYING sheet is parked for the return (2026-11-24)', () => {
    // The committed base is a display-only underlay and never enters
    // `captureSheet()`, so a sheet painted over a blank-underlay start holds
    // the new strokes alone. Parking it made the return restore a base-less
    // sheet: `seeded` hid the underlay AND the capture merged with
    // cachedBase=null, replacing the key's committed paint with the strokes
    // alone until an explicit re-render. A sheet is base-carrying exactly
    // when it was seeded from one (adopt / a base-carrying restore), which is
    // what `aquarelleSheetSeeded` means at frame-leave.
    const rememberBlock = layer.slice(
      layer.indexOf('const leavingFrame = lastPlayFrameRef.current;'),
      layer.indexOf('lastPlayFrameRef.current = playFrame;'),
    );
    expect(
      rememberBlock.includes(
        'if (aquarelleSheetSeeded.value && hasCacheableScript(leavingEvents)) {',
      ),
      'missing the base-carrying guard on the frame-leave sheet parking',
    ).toBe(true);
    expect(rememberBlock).toContain('engine.captureSheet()');
    // The adopt path still parks unconditionally: its bake sheet IS the base.
    expect(layer).toContain('if (hasCacheableScript(events)) rememberSheet(frame, aquarelleSheetSignature(events), sheet);');
  });

  it('NAV FLUSH: navigation forces an aquarelle frame-leave capture BEFORE flushing live pixels', () => {
    // The aquarelle rAF poll queues its frame-leave capture AFTER
    // scheduleRotoStartFramePropagation, which is AFTER navigateToSyncedPhysicalFrame
    // has already drained flushLivePixels. Without a forced pre-flush capture the
    // late capture sits in CAPTURE_PRODUCE_QUIET_MS (6s) and the return-to-key
    // display reads the pre-capture cache — the intermittent empty-frame-on-return.
    // The layer must expose a synchronous flush-capture registration …
    expect(layer).toContain('onFlushCaptureReady');
    expect(layer).toContain('flushCapture');
    // … and the Studio navigation must invoke it before flushLivePixels.
    const navBody = studio.slice(studio.indexOf('const navigateToSyncedPhysicalFrame'));
    const preCaptureIdx = navBody.indexOf('aquarelleFlushCapture');
    const flushIdx = navBody.indexOf('flushLivePixels(currentFrame)');
    expect(preCaptureIdx).toBeGreaterThan(-1);
    expect(flushIdx).toBeGreaterThan(-1);
    expect(preCaptureIdx).toBeLessThan(flushIdx);
    // The seam unregisters on unmount: the save/close flush must never call a
    // closure holding a destroyed engine.
    expect(layer).toContain('onFlushCaptureReadyRef.current?.(null)');
  });

  it('TRACK SWITCH: the outgoing sheet captures against the OUTGOING track, never the incoming one', () => {
    // 261027 UAT round 6: painting on track 2 then selecting track 1 overwrote
    // track 1's key with track 2's cache. The switch effect flushes the
    // outgoing sheet AFTER setActiveTrackId moved the document, and the
    // capture chain resolved its target from the LIVE active track — so the
    // outgoing sheet committed onto the incoming key. The flush now carries
    // the outgoing track id end-to-end, and the merge-base pin is per
    // (track, frame): two tracks share frame numbers.
    expect(layer).toContain('onCaptureFrameRef.current?.(lastPlayFrameRef.current, settledSnapshot, captureTrackId)');
    const studioSwitch = studio.slice(
      studio.indexOf('if (sessionNeedsCommit) {'),
      studio.indexOf('void studioScriptSnapshot.saveNow();'),
    );
    expect(studioSwitch).toContain('const outgoingTrackId = sessionTrackId ?? lastEditStateTrackIdRef.current');
    expect(studioSwitch).toContain('aquarelleFlushCaptureRef.current?.(outgoingTrackId ?? undefined)');
    // 261027 UAT round 10: the outgoing sheet was captured but the aquarelle
    // engine was never cleared on a track switch, so the incoming track's
    // strokes painted on top of the outgoing track's settled sheet (the
    // "under track blends with the foreground colour" report) and the mixed
    // sheet was captured into the incoming key. The switch commit must end
    // the sheet session AFTER the (eager) flush capture and BEFORE the save.
    const flushIdx = studioSwitch.indexOf('aquarelleFlushCaptureRef.current?.(outgoingTrackId ?? undefined)');
    const resetIdx = studioSwitch.indexOf('aquarelleResetSheetRef.current?.()');
    expect(resetIdx).toBeGreaterThan(flushIdx);
    // The saveNow call closes the sliced block, so compare its position in the
    // full source (searched from the same switch commit).
    const switchStart = studio.indexOf('if (sessionNeedsCommit) {');
    const saveIdx = studio.indexOf('void studioScriptSnapshot.saveNow();', switchStart);
    const resetInSwitch = studio.indexOf('aquarelleResetSheetRef.current?.()', switchStart);
    expect(saveIdx).toBeGreaterThan(-1);
    expect(resetInSwitch).toBeLessThan(saveIdx);
    // 261027 UAT round 8: the default capture target is the SESSION track (the
    // sheet the snapshot came from). The live document id can diverge from the
    // session, and that divergence cross-wrote the two tracks on disk.
    expect(studio).toContain('explicitTrackId ?? sessionTrackId ?? documentTrackId');
    expect(studio).toContain('trackId: targetTrackId');
    expect(studio).toContain('aquarelleMergeBaseRef.current?.trackId !== targetTrackId');
    const coordinator = readFileSync(
      resolve(__dirname, '../hooks/useRotoFramePersistenceCoordinator.ts'),
      'utf8',
    );
    expect(coordinator).toContain('capture.trackId');
    // The commit re-resolves the track too — a live lookup either refused the
    // outgoing commit (revision mismatch) or landed on the incoming key.
    expect(coordinator).toContain('expectedTrackId');
    expect(coordinator).toContain('const ownsLiveBuffers = trackId === inputRef.current.getActiveTrackId(layerId)');
  });

  it('SAVE: the settled sheet export is registered after engine setup and unregistered on cleanup', () => {
    // 261026-nvq: the Save Script thumbnail must read the SAME composited sheet
    // the cache capture resolves — not a second readback. 261123-pee: the seam
    // registers the SETTLED export (`exportSettledCanvas` — captures, settles,
    // exports, restores), so Save Script and the raster-lift eager sheet
    // commit the dry look while the artist's live sheet stays untouched. It
    // clears before engine.destroy() so a stale closure can never be invoked.
    expect(layer).toContain('onSnapshotReady');
    expect(layer).toContain('onSnapshotReadyRef.current?.(settledExport)');
    expect(layer).toContain('onSnapshotReadyRef.current?.(null)');
    expect(layer).toContain('engine.exportSettledCanvas()');
    // Registration must land AFTER the engine is configured (compositor layer,
    // live config, paper) — a pre-configuration snapshot would export the wrong
    // mode.
    expect(layer.indexOf('engine.setCompositorLayer(true)'))
      .toBeLessThan(layer.indexOf('onSnapshotReadyRef.current?.(settledExport)'));
    // The unregister rides the same cleanup as the flush-capture seam.
    expect(layer.indexOf('onSnapshotReadyRef.current?.(null)'))
      .toBeLessThan(layer.indexOf('engine.destroy()'));
    // The mount forwards the seam through a ref like every other aquarelle
    // callback — no effect, no state, no memo.
    expect(mount).toContain('onAquarelleSnapshotReady');
  });

  it('no double composite: the live aquarelle layer replaces the active track in the monitor', () => {
    // 261027 (studio-strokes-lost-redraw RC-A): Water color at rest no longer
    // excludes the active track from ONE z-0 monitor (the aquarelle DOM stack
    // is layered above every monitor). The composite is split around the
    // active track's DOM seat instead: the main monitor draws the 'below'
    // slice (tracks beneath + Background) and a second monitor draws the
    // 'above' slice over the live stack. The active track appears in NEITHER
    // slice, so it is still never double-composited.
    expect(studio).toContain("const useWatercolorSlices = activeModule.value === 'watercolor'");
    expect(studio).toContain("slice: useWatercolorSlices ? ('below' as const) : null");
    // The store's hide filter already drops a hidden active track, so the
    // monitor never needs to exclude it: the DOM seat is handled by the slices.
    expect(studio).toContain('excludeActive: false,');
    expect(studio).toContain("slice: 'above' as const");
    // The above-monitor sits over the live sheet (z4) INSIDE the tracks group.
    const aboveRule = css.slice(css.indexOf('.physics-paint-program-monitor.physics-paint-program-monitor-above'));
    expect(aboveRule.slice(0, aboveRule.indexOf('}'))).toContain('z-index: 5');
    const liveRule = css.slice(css.indexOf('.demo-canvas-shell .aquarelle-live-canvas'));
    expect(liveRule.slice(0, liveRule.indexOf('}'))).toContain('z-index: 4');
  });

  it('F1/F2: STORAGE keeps the opaque transmittance encoding (option B)', () => {
    // Capture/export still writes vec4(t, 1.0): the stored sheet stays opaque
    // and old projects/thumbnails/pose margins keep working. Display converts
    // to pigment alpha; storage never changes format.
    // 64-13 renamed the shaded transmittance `t` -> `lit`; storage still
    // writes it opaque.
    expect(shaders).toContain('o = vec4(lit, 1.0)');
    expect(engine).toContain('premultipliedAlpha: true');
  });

  it('F2a (OPAQUE SHEETS): the tracks group is the ONE paper multiply in every module', () => {
    // Product law 2026-10-26: each Paint track is its own sheet over the
    // document paper. Tracks composite source-over among THEMSELVES, then the
    // flattened stack multiplies ONCE over the fond. The old per-layer multiply
    // (live canvas + cached base + monitor) glazed the tracks beneath instead
    // of masking them — the Studio/editor divergence.
    const groupRule = css.slice(css.indexOf('.physics-paint-tracks-group {'));
    expect(groupRule.slice(0, groupRule.indexOf('}'))).toContain('mix-blend-mode: multiply');
    // No per-layer aquarelle multiply: the sheet is opaque, so source-over is
    // what masks the tracks below (and overpaints a same-track cache).
    const liveRule = css.slice(css.indexOf('.demo-canvas-shell .aquarelle-live-canvas'));
    expect(liveRule.slice(0, liveRule.indexOf('}'))).not.toContain('mix-blend-mode');
    const cachedRule = css.slice(css.indexOf('.demo-canvas-shell .aquarelle-cached-base'));
    expect(cachedRule.slice(0, cachedRule.indexOf('}'))).not.toContain('mix-blend-mode');
    // The monitor is plain content inside the group — it must not multiply on
    // its own or the watercolor above would glaze the lower tracks twice.
    const monitorRule = css.slice(css.indexOf('\n.physics-paint-program-monitor {'));
    expect(monitorRule.slice(0, monitorRule.indexOf('}'))).toContain('mix-blend-mode: normal');
    // The isolation lift existed only to let the per-layer multiply reach the
    // fond; with one group multiply it is dead code.
    expect(css).not.toContain('.physics-paint-tracks-group.aquarelle-compositing');
    expect(css).not.toContain(':has(.aquarelle-live-canvas)');
    expect(layer).toContain('engine.setCompositorLayer(true)');
  });

  it('EMPTY SHEET: the opaque live sheet never washes out the cache it sits over', () => {
    // MODE.transparent is OPAQUE white where no pigment. Under the opaque-sheet
    // law (source-over, not multiply) a blank live sheet would cover the cached
    // base and read as bare paper. It must render transparent until the engine
    // holds paint — opacity (not visibility) so the canvas keeps the pointer.
    expect(layer).toContain('aquarelleLivePaint');
    expect(layer).toMatch(/opacity: aquarelleLivePaint\.value \? 1 : 0/);
    expect(layer).toContain('engine.hasPaint');
  });

  it('F3: Studio paper drives the engine deposit grain (R2.3)', () => {
    expect(layer).toContain('engine.setPaper(');
    expect(layer).toContain('paperPresetForStudioId');
    expect(studio).toContain('getAquarellePaperId');
    // 261027 UAT round 9: the STRENGTH is the other half of the law. The bake
    // applies it; the live sheet did not, so a Move/Apply re-bake ran on a
    // different tooth and lost most of the wash density the artist saw.
    expect(layer).toContain('getPaperGrainStrength');
    expect(layer).toContain('engine.paperTexture = nextStrength');
    expect(mount).toContain('getAquarellePaperGrainStrength');
    expect(studio).toContain('getAquarellePaperGrainStrength');
  });

  it('CURSOR: the ring IS the engine footprint — same radius, aspect and angle', () => {
    // The HTML pointer is replaced by the dual-ring cursor (UI checklist row 1).
    expect(css).toContain('cursor: none');
    expect(layer).toContain('AquarelleBrushCursor');
    // 261028-k03c D6: no longer a size-slider circle — the ring asks the shared
    // footprint law for the exact radius/aspect/angle the engine will paint,
    // tip selection and per-tool overrides included, tilt azimuth live.
    // quick 261230-fum — the 30% gray pressure-size ring behind the white
    // brush-size ring, and the hoisted shared input.
    expect(layer).toContain('aquarellePressureRingFor,');
    expect(layer).toContain('const footprintInput: AquarelleFootprintInput = {');
    expect(layer).toContain('const footprint = aquarelleFootprintFor(footprintInput);');
    expect(layer).toContain('const pressureRing = aquarellePressureRingFor(footprintInput, footprint);');
    expect(layer).toContain('function AquarellePressureRing(');
    expect(layer).toContain("const CURSOR_PRESSURE_RING_STROKE = '#4d4d4d';");
    expect(layer).toContain('stroke={CURSOR_PRESSURE_RING_STROKE}');
    expect(layer).toContain('aquarelle-brush-cursor-pressure');
    expect(layer).toContain('{pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}');
    // quick 261116-inu / Task 8: the ring follows the ACTIVE tool's canonical —
    // the eraser ring must not be sized by the paint slider.
    expect(layer).toContain('size: aquarelleActiveCanonicalSize(),');
    expect(layer).toContain('tipId: aquarelleActiveTipId(),');
    expect(layer).toContain('textureId: selection.textureId,');
    expect(layer).toContain('toolOverrides: selection.toolOverrides,');
    expect(layer).toContain(
      'pressure: cursorPreviewPressure(lastPointerType, lastPointerButtons, lastPointerPressure),',
    );
    expect(layer).toContain('tiltX: lastPointerTiltX,');
    expect(layer).toContain('tiltY: lastPointerTiltY,');
    expect(layer).toContain('const { width, height } = footprintCssSize(footprint, cursorLayerHeight);');
    // Shape branch mirrors Engine.updateCursor: rounded rect under 0.6 aspect,
    // ellipse above, crosshair below 8 px; the rotation is document-space
    // angle, screen-mirrored (y down).
    expect(layer).toContain('if (!(longAxis >= 8)) {');
    expect(layer).toContain('<rect ');
    expect(layer).toContain('rx={height * 0.4}');
    expect(layer).toContain('<ellipse ');
    expect(layer).toContain('transform: `rotate(${-footprint.angle}rad)`');
    // Dual-ring family: dark under-stroke + white over-stroke.
    expect(layer).toContain('stroke="#111111"');
    expect(layer).toContain('stroke="#ffffff"');
  });

  it('TEXTURE (quick-261115-oh9): live, record and vector commit share the pair', () => {
    // The live brush binds the same (response, texture) pair the record stores.
    expect(layer).toContain('buildBrushForStroke(selection.brushId, {');
    expect(layer).toContain('textureId: selection.textureId,');
    // The stroke-end literal and the vector commit source carry the texture
    // conditionally — an untextured stroke keeps its exact key set, and a LIFT
    // never carries one (CR-01: the eraser has no texture).
    expect(layer).toContain('...(recordedTool !== \'lift\' && snap.textureId !== null');
  });

  it('WR-02: sweeps the GPU tip uploads when the mask registry changes', () => {
    // The engine caches uploaded tips by id, but the registry can replace the
    // bytes under an unchanged id; the chip and footprint caches already key on
    // maskGeneration(), so the engine must sweep on the same signal.
    expect(layer).toContain('let appliedMaskGeneration = -1;');
    expect(layer).toContain('engine.clearTipTextures();');
    expect(engine).toContain('clearTipTextures()');
  });

  it('WR-01: re-renders on a stationary tilt/pressure change', () => {
    // The footprint inputs are module variables; only a compare-then-write
    // version signal can notify the cursor when x/y did not move.
    expect(layer).toContain('const cursorStateVersion = signal(0);');
    expect(layer).toContain('void cursorStateVersion.value;');
    expect(layer).toContain('if (footprintInputsChanged) cursorStateVersion.value += 1;');
    expect(layer).toContain('footprintInputsChanged = true;');
  });

  it('PHOTO PICKUP GATE (261220-f3y): a photo frame binds the display underlay without the pickup conversion', () => {
    // quick 261220-f3y + 261227-e2b: a Reference Paint photo placement is
    // baked INTO the committed frame (coverage-composite), so the layer binds
    // the underlay with basePickup = false. The engine's law is now
    // stroke-scoped: on a photo frame the underlay base converts (a photo
    // base), and `basePickupActive()` selects it ONLY for the pigment-free
    // Blend dab (`dabBlend` — the Blend picks the photo's colours up and
    // deposits them locally); a pigment-bearing Medium dab on a photo frame
    // stays on 261220-f3y (the neutral programs stay selected — no photo
    // pickup, the photo's dark pixels never read as always-wet paint). The
    // Blend start guard widens through `photoBaseBound()` so a Blend can run
    // on an untouched photo base, and `uPhotoBase` counts the photo base in
    // the Ignore-paint-mask-OFF blank-paper gate union. The layer-side
    // contract here is unchanged: a frame whose script holds a photo
    // placement derives basePickup = false and re-derives it when the script
    // revision changes.
    const importBlock = layer.slice(0, layer.indexOf("} from '@efxlab/efx-watercolor';"));
    expect(importBlock).toContain('\n  isAquarellePhotoEvent,\n');
    expect(layer).toContain('\n  aquarelleStrokesRevision,\n');
    expect(layer).toContain('let appliedUnderlayFrame: number | null = null;');
    expect(layer).toContain('let appliedUnderlayRevision = -1;');
    expect(layer).toContain('let appliedUnderlayPickup = true;');
    const sync = layer.slice(
      layer.indexOf('const syncUnderlay = () => {'),
      layer.indexOf('// KEY = CACHE: the session starts on the key'),
    );
    const expectSync = (needle: string): void => {
      expect(sync.includes(needle), `missing source text: ${needle}`).toBe(true);
    };
    expectSync('const frame = getPlayFrameRef.current();');
    expectSync('const revision = aquarelleStrokesRevision.value;');
    expectSync('const bound = url === appliedUnderlayUrl && visible === appliedUnderlayVisible && frame === appliedUnderlayFrame;');
    // 261220-f3y follow-up (UAT 2026-12-20 "NO WORK"): the script revision
    // re-opens the gate — the underlay URL is content-addressed, so a photo
    // placement recorded/removed while the URL is unchanged must still
    // re-derive basePickup.
    expectSync('if (bound && revision === appliedUnderlayRevision) return;');
    expectSync('appliedUnderlayRevision = revision;');
    expectSync('if (bound && basePickup === appliedUnderlayPickup) return;');
    expectSync('appliedUnderlayPickup = basePickup;');
    expectSync('const events = getSeedEventsRef.current?.(frame) ?? null;');
    expectSync('const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);');
    expectSync('engine.setUnderlay(opaque ? image : null, basePickup);');
    expectSync('engine.setUnderlay(null);');
    // The frame-events scan (full payload-timeline filter) runs ONLY after the
    // per-tick early return and the !url || !visible branch — never per tick.
    const eventsAt = sync.indexOf('getSeedEventsRef.current?.(frame)');
    expect(eventsAt).toBeGreaterThan(
      sync.indexOf('if (bound && revision === appliedUnderlayRevision) return;'),
    );
    expect(eventsAt).toBeGreaterThan(sync.indexOf('if (!url || !visible) {'));
    expect(sync.indexOf('const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);')).toBeLessThan(
      sync.indexOf('const image = new Image();'),
    );
  });
});

// quick 261228-fmr — the live photo base: the canvas layer binds the
// photo-print photo base from the record (never the committed underlay),
// record-gated and cumulative in payload order.
describe('quick 261228-fmr live photo base (syncPhotoBase)', () => {
  const keyCacheMarker = '// KEY = CACHE: the session starts on the key';
  const syncUnderlayStart = 'const syncUnderlay = () => {';
  const syncPhotoBaseStart = 'const syncPhotoBase = () => {';

  it('defines syncPhotoBase after the KEY = CACHE marker, outside the syncUnderlay slice', () => {
    const markerAt = layer.indexOf(keyCacheMarker);
    expect(markerAt).toBeGreaterThan(-1);
    expect(layer.indexOf(syncPhotoBaseStart)).toBeGreaterThan(markerAt);

    // The pinned syncUnderlay slice is untouched: it spans up to the marker
    // and holds none of the photo-base binding.
    const underlaySlice = layer.slice(layer.indexOf(syncUnderlayStart), markerAt);
    expect(underlaySlice.length).toBeGreaterThan(0);
    expect(underlaySlice.includes('syncPhotoBase')).toBe(false);
    expect(underlaySlice.includes('setPhotoBase')).toBe(false);
    expect(underlaySlice.includes('appliedPhotoBaseKey')).toBe(false);
  });

  it('binds the cumulative payload-order placements through physicPaintStore into setPhotoBase', () => {
    const start = layer.indexOf('let appliedPhotoBaseKey');
    expect(start).toBeGreaterThan(layer.indexOf(keyCacheMarker));
    const end = layer.indexOf('syncPhotoBase();', start);
    expect(end).toBeGreaterThan(start);
    const sync = layer.slice(start, end);
    const expectSync = (needle: string): void => {
      expect(sync.includes(needle), `missing source text: ${needle}`).toBe(true);
    };
    expectSync('let appliedPhotoBaseKey: string | null = null;');
    expectSync('const frame = getPlayFrameRef.current();');
    expectSync('const reveal = aquarellePhotoRevealEnabled.value;');
    expectSync('const revision = aquarelleStrokesRevision.value;');
    expectSync('const version = physicPaintVersion.value;');
    // quick 261228-jgk: reference-first live photo base — the document photo
    // reference resolves first for both gates, the key carries efxPaintVersion.
    expectSync('const referenceVersion = efxPaintVersion.value;');
    expectSync('const layerId = layerIdRef.current;');
    expectSync('const projectWidth = projectWidthRef.current;');
    expectSync('const reference = layerId ? resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) : null;');
    expectSync('reference ? [reference]');
    expectSync('const width = widthRef.current;');
    expectSync('const height = heightRef.current;');
    expectSync('const printStrokes = getAquarellePhotoPrintStrokesForFrame(frame);');
    expectSync("const gate = reveal ? 'reveal' : spray ? 'spray' : printStrokes.length > 0 ? 'script' : 'off';");
    // 2026-12-29 orb-2: Photo spray arms the same photo base — Cmd on the
    // spray brush is a plain photo print that samples the pair.
    expectSync('const spray = !reveal && aquarellePhotoSprayEnabled.value;');
    expectSync("gate === 'reveal' || gate === 'spray' ? getRecordedAquarellePhotoEvents()");
    expectSync('if (key === appliedPhotoBaseKey) return;');
    expectSync('appliedPhotoBaseKey = key;');
    expectSync("if (gate === 'off') {");
    expectSync('engine.setPhotoBase(null);');
    expectSync('const placements =');
    expectSync('getRecordedAquarellePhotoEvents()');
    expectSync('getAquarellePhotoEventsBefore(printStrokes[printStrokes.length - 1]!)');
    expectSync('if (placements.length === 0) {');
    expectSync('createAquarellePhotoBaseRaster(');
    expectSync('const bytes = physicPaintStore.getReferenceSourceBytes(sourceRef);');
    expectSync('return bytes ? physicPaintStore.getDecodedImage(bytes) : null;');
    // quick 261228-qv5: the override is read in the tick and embedded in the
    // key after height (a row change rebinds on the next tick).
    expectSync('const photoOpacity = aquarellePhotoRevealOpacity.value;');
    expectSync("(photoOpacity ?? 'follow')");
    // 2026-12-29 (photo opacity = brush opacity): the print source is the
    // FULL-opacity photo (photoPrintBasePlacements — no white matte) and the
    // Photo opacity — the override, else the follow value the row shows — is
    // the print alpha (setPhotoBase's second argument).
    expectSync('const photoPercent = photoOpacity ?? photoRevealFollowOpacityPercent(reference, getRecordedAquarellePhotoEvents()) ?? 0;');
    expectSync('engine.setPhotoBase(builder(photoPrintBasePlacements(placements)), photoPercent / 100);');
    expect(sync.includes('applyPhotoRevealOpacity'), 'the opaque-matte mapping is retired').toBe(false);
    const heightAt = sync.indexOf('height');
    const overrideAt = sync.indexOf('(photoOpacity');
    expect(heightAt).toBeGreaterThan(-1);
    expect(overrideAt).toBeGreaterThan(heightAt);
    expect(overrideAt).toBeLessThan(sync.indexOf('if (key === appliedPhotoBaseKey) return;'));
    // The gate is never the session-only reveal toggle alone.
    expectSync("printStrokes.length > 0 ? 'script'");
    // Cumulative selectors only — never the frame-anchored peek/Apply selector.
    expect(
      sync.includes('getAquarellePhotoEventsForFrame('),
      'frame-anchored selector leaked into the live sync',
    ).toBe(false);
    // Never the committed underlay channel.
    expect(sync.includes('underlayUrlRef')).toBe(false);
    expect(sync.includes('setUnderlay')).toBe(false);
    // quick 261228-jgk: the reference resolves before the recorded selectors.
    const referenceAt = sync.indexOf('resolvePhotoReferencePlacementAt(');
    expect(referenceAt).toBeGreaterThan(-1);
    expect(referenceAt).toBeLessThan(sync.indexOf('getRecordedAquarellePhotoEvents()'));
  });

  it('quick 261228-moi: the record gate is tool-driven — the sync slice reads no response id', () => {
    const start = layer.indexOf('let appliedPhotoBaseKey');
    expect(start).toBeGreaterThan(layer.indexOf(keyCacheMarker));
    const end = layer.indexOf('syncPhotoBase();', start);
    expect(end).toBeGreaterThan(start);
    const sync = layer.slice(start, end);
    // The gate is the frame's recorded photoPrint tool list; the response id
    // never enters the decision (the watercolor reveal binds by tool too).
    expect(sync).toContain('const printStrokes = getAquarellePhotoPrintStrokesForFrame(frame);');
    expect(sync.includes('brushId')).toBe(false);
    expect(sync.includes('isSurfaceBristleResponse')).toBe(false);
    expect(sync.includes('isBristleResponse')).toBe(false);
    expect(sync.includes('brushGroupOf')).toBe(false);
  });

  it('declares the layerId/projectWidth props and syncs their refs beside widthRef/heightRef', () => {
    const propsStart = layer.indexOf('export function AquarelleCanvasLayer(props: {');
    const propsEnd = layer.indexOf('}) {', propsStart);
    expect(propsStart).toBeGreaterThan(-1);
    expect(propsEnd).toBeGreaterThan(propsStart);
    const propsSlice = layer.slice(propsStart, propsEnd);
    expect(propsSlice).toContain('layerId?: string | null;');
    expect(propsSlice).toContain('projectWidth?: number;');
    expect(layer).toContain('const layerIdRef = useRef(props.layerId ?? null);');
    expect(layer).toContain('const projectWidthRef = useRef(props.projectWidth ?? 0);');
    expect(layer).toContain('layerIdRef.current = props.layerId ?? null;');
    expect(layer).toContain('projectWidthRef.current = props.projectWidth ?? 0;');
  });

  it('is called at mount after the first syncUnderlay() and in the tick after the second', () => {
    const firstUnderlay = layer.indexOf('syncUnderlay();');
    expect(firstUnderlay).toBeGreaterThan(-1);
    const firstPhotoBase = layer.indexOf('syncPhotoBase();');
    expect(firstPhotoBase).toBeGreaterThan(firstUnderlay);
    const secondUnderlay = layer.indexOf('syncUnderlay();', firstUnderlay + 1);
    expect(secondUnderlay).toBeGreaterThan(firstUnderlay);
    const secondPhotoBase = layer.indexOf('syncPhotoBase();', firstPhotoBase + 1);
    expect(secondPhotoBase).toBeGreaterThan(secondUnderlay);
  });

  it('the vector commit records tool: snap.tool with the photo-print comment and no stale Blend wording', () => {
    const start = layer.indexOf('const handleVectorCommit = useCallback(');
    const end = layer.indexOf('onStrokeEndRef.current?.(stroke);', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const commitSlice = layer.slice(start, end);
    expect(commitSlice).toContain('tool: snap.tool,');
    expect(commitSlice).toContain('photoPrint');
    expect(commitSlice.includes('blender')).toBe(false);
  });
});

describe('quick 261116-rp — the record keeps the raw pointer path', () => {
  it('records every raw sample with its real 60 Hz tick offset', () => {
    // A 60 Hz linear resample flattened the between-tick path; the engine
    // deposits by arc length, so point strokes replayed about twice as light.
    expect(layer).not.toContain('resampleToTickGrid');
    expect(layer).toContain('function recordRawSamples');
    expect(layer).toContain('pointTicks.push(Math.max(0, Math.round((sample.t - start) / HOST_TICK_MS)));');
    // Every raw sample becomes a point — never one point per tick.
    expect(layer).toContain('for (const sample of samples) {');
    expect(layer).toContain('points.push({ x: sample.x, y: sample.y, p: sample.p, tx: sample.tx, ty: sample.ty, tw: 0 });');
  });

  it('carries the real ticks into the recorded stroke', () => {
    expect(layer).toContain('const recorded = recordRawSamples(raw);');
    // quick 261212-p1x: the zero-sample branch also drops a pending clone,
    // so it is a block now — the guard itself must survive.
    expect(layer).toContain('if (recorded.points.length === 0) {');
    expect(layer).toContain('points: recorded.points,');
    expect(layer).toContain('pointTicks: recorded.pointTicks,');
  });
});

// quick 261230-suy — the live photo gates: the spray gate reads the nine
// bristle responses (`isBristleResponseId`, Pen 1B included) and the dab
// colour-mode arm admits Photo reveal (the reveal+dab scatter).
describe('quick 261230-suy live photo gates', () => {
  const sprayAt = layer.indexOf('const sprayEnabledForSelection =');
  const gates = layer.slice(
    sprayAt,
    layer.indexOf('engine.setBrush(buildBrushForStroke(selection.brushId, {', sprayAt),
  );

  it('sprayEnabledForSelection reads isBristleResponseId — the nine bristle responses', () => {
    expect(sprayAt).toBeGreaterThan(-1);
    expect(gates).toContain('isBristleResponseId(selection.brushId);');
    expect(gates).toContain("colorMode === 'spray' &&");
    expect(gates).toContain('aquarellePhotoTipsAvailable.value &&');
  });

  it('dabEnabledForSelection admits the photo colour mode', () => {
    expect(gates).toContain("(colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&");
    expect(gates).toContain('isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value);');
  });

  it('imports isBristleResponseId from the package for the widened spray gate', () => {
    const importBlock = layer.slice(0, layer.indexOf("} from '@efxlab/efx-watercolor';"));
    expect(importBlock).toContain('\n  isBristleResponseId,\n');
  });
});
