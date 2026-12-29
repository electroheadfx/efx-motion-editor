import { effect, type ReadonlySignal } from '@preact/signals';
import {
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
  type AquarelleDryEvent,
  type AquarellePayloadEvent,
  type AquarellePhotoEvent,
  type AquarelleStroke,
} from '@efxlab/efx-watercolor/payload';

/**
 * Quick 261023-cxc: the script-aware Duplicate path.
 *
 * Quick 261023-bxm settled the SOURCE key's displayed pixels into the record
 * and let the physical duplicate clone the raster. The clone renders correctly
 * but carries no recorded aquarelle timeline, so Move / Select / stack-step
 * find nothing to edit.
 *
 * This module is the pure decision + bounded wait + orchestration half of the
 * fix:
 *   - only a real source key whose NEXT cell is EMPTY and inside capacity is
 *     eligible (so the promoted destination is always the blank key the
 *     existing promotion seam creates — never a raster clone, no double paint);
 *   - the destination wait is a bounded signal subscription (never a sleep or
 *     an ad-hoc timer loop), so user navigation aborts instead of painting a
 *     stale key;
 *   - pre-navigation failures return `fallback` so the caller can run the
 *     unchanged 261023-bxm settle-then-clone in the same click; post-navigation
 *     failures return `aborted` with an explicit message and never clone.
 *
 * 261027-klx: watercolor is the only engine, so the old live-stroke script
 * branch (capture the engine's strokes, replay them on the duplicate) is gone.
 * Every duplicate replays the recorded wash timeline.
 *
 * The module owns no store, DOM, or IPC state and publishes no UI state.
 */

/**
 * The physical kind of `source.appFrame + 1`. `out-of-capacity` is the
 * absent-cell answer: the projection has no cell there (or the caller has no
 * projection at all), so the script path can never target an unbounded frame.
 */
export type RotoDuplicateScriptDestinationKind = 'empty' | 'real' | 'generated' | 'out-of-capacity';

export type RotoDuplicateScriptFallbackReason =
  | 'source-changed'
  | 'destination-occupied'
  | 'destination-out-of-capacity'
  | 'no-script'
  | 'capture-failed'
  | 'navigation-failed';

export type RotoDuplicateScriptDecision =
  | { readonly kind: 'script'; readonly destinationFrame: number }
  | { readonly kind: 'fallback'; readonly reason: RotoDuplicateScriptFallbackReason };

export type RotoDuplicateScriptOutcome =
  | { readonly outcome: 'handled' }
  | { readonly outcome: 'fallback'; readonly reason: RotoDuplicateScriptFallbackReason }
  | { readonly outcome: 'aborted'; readonly message: string };

/**
 * Direct, user-facing abort sentences. Each names Duplicate and the failed
 * step; none carries stroke contents, ids, or file paths.
 */
export const ROTO_DUPLICATE_SCRIPT_NAVIGATION_ABORTED = 'Duplicate could not reach the next frame — the navigation was interrupted.';
export const ROTO_DUPLICATE_SCRIPT_SUPERSEDED = 'Duplicate was interrupted — the frame changed before the new key could be painted.';
export const ROTO_DUPLICATE_SCRIPT_TIMEOUT = 'Duplicate timed out waiting for the next frame to become the script source.';
export const ROTO_DUPLICATE_SCRIPT_APPLY_FAILED = 'Duplicate could not paint the script onto the new key.';
export const ROTO_DUPLICATE_SCRIPT_RECORD_FAILED = 'Duplicate could not record the watercolor script onto the new key.';

/** The destination wait budget (261023-bxm routing contract: 2000 ms). */
export const ROTO_DUPLICATE_SCRIPT_WAIT_TIMEOUT_MS = 2000;

export type RotoDuplicateSourceFrameWaitOutcome = 'ready' | 'timeout' | 'superseded';

export interface RotoDuplicateScriptDecisionInput {
  /** The live script-controller source, or null when no real key is mounted. */
  readonly source: { readonly keyId: string; readonly appFrame: number } | null;
  readonly expectedKeyId: string;
  readonly expectedAppFrame: number;
  readonly destinationKind: RotoDuplicateScriptDestinationKind;
  readonly capacity: number;
  readonly aquarelleStrokeEventCount: number;
}

/**
 * The one decision table. Order is the law:
 *   1. the source must still be the requested real key on the requested frame;
 *   2. `source + 1` must be inside capacity;
 *   3. only an EMPTY destination is eligible — a real or generated cell keeps
 *      the 261023-bxm duplicate (which owns the +1 ripple);
 *   4. the source must carry a script (recorded aquarelle stroke events for
 *      the source frame).
 * Only an `empty` cell reaches the script path, so the promoted destination is
 * the blank key `promoteRotoPaintTargetRef` builds for an empty cell.
 */
export function resolveRotoDuplicateScriptDecision(
  input: RotoDuplicateScriptDecisionInput,
): RotoDuplicateScriptDecision {
  const source = input.source;
  if (!source || source.keyId !== input.expectedKeyId || source.appFrame !== input.expectedAppFrame) {
    return { kind: 'fallback', reason: 'source-changed' };
  }
  const destinationFrame = source.appFrame + 1;
  if (input.destinationKind === 'out-of-capacity' || destinationFrame >= input.capacity) {
    return { kind: 'fallback', reason: 'destination-out-of-capacity' };
  }
  if (input.destinationKind === 'real' || input.destinationKind === 'generated') {
    return { kind: 'fallback', reason: 'destination-occupied' };
  }
  if (input.aquarelleStrokeEventCount <= 0) return { kind: 'fallback', reason: 'no-script' };
  return { kind: 'script', destinationFrame };
}

/**
 * Wait until the script controller's source reports the destination frame.
 *
 * `effect` is the subscription (no polling loop, no rAF chain, no sleep): the
 * first evaluation covers the already-arrived case, then one `setTimeout`
 * bounds the wait. A third frame means the user navigated elsewhere — the
 * sequence must abort, never paint. Every exit disposes the effect and clears
 * the timer.
 */
export function waitForRotoDuplicateSourceFrame(
  source: ReadonlySignal<{ appFrame: number }>,
  input: { originFrame: number; targetFrame: number; timeoutMs?: number },
): Promise<RotoDuplicateSourceFrameWaitOutcome> {
  const timeoutMs = input.timeoutMs ?? ROTO_DUPLICATE_SCRIPT_WAIT_TIMEOUT_MS;
  return new Promise<RotoDuplicateSourceFrameWaitOutcome>((resolve) => {
    let settled = false;
    let stop: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const finish = (outcome: RotoDuplicateSourceFrameWaitOutcome): void => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      const dispose = stop;
      stop = null;
      dispose?.();
      resolve(outcome);
    };

    const evaluate = (appFrame: number): void => {
      if (appFrame === input.targetFrame) finish('ready');
      else if (appFrame !== input.originFrame) finish('superseded');
    };

    evaluate(source.peek().appFrame);
    if (settled) return;

    timer = setTimeout(() => finish('timeout'), timeoutMs);
    const dispose = effect(() => {
      evaluate(source.value.appFrame);
    });
    if (settled) dispose();
    else stop = dispose;
  });
}

/**
 * Project a recorded script event back onto the engine-2 runtime stroke shape.
 *
 * `pts[].tick` is host bookkeeping (`toStudioStroke` regenerates it from the
 * index), so it is dropped. The source mutation id is NEVER carried — the
 * copy allocates a fresh one. `playFrame` becomes the destination frame, and
 * `diffusionFrames` takes the positive `cuisson` (the round-trip of
 * `toStudioStroke`'s mapping) before falling back to the engine snapshot.
 *
 * 61-24 (G-15): the vector path and its discriminator are part of the
 * timeline, not of the pixels — a replay that dropped them would leave the
 * duplicated key hand-painted and un-editable. Both terms follow
 * `toStudioStroke`'s conditional-spread convention: written ONLY when the
 * source event carries them, so a hand-painted event keeps its exact
 * pre-vector key set and an absent vector field stays absent. The list is
 * carried, never cloned or normalised — the event already holds the projected
 * form, the record seam re-projects, and nothing here writes the source.
 */
export function aquarelleStrokeFromScriptEvent(
  event: Exclude<AquarellePayloadEvent, AquarelleDryEvent | AquarellePhotoEvent>,
  destinationFrame: number,
): AquarelleStroke {
  const engine = event.engine;
  // 261229-fu7: the Photo tips pair is all-or-nothing — a copied stroke keeps
  // the bag + colours as fresh copies only when both are present, non-empty,
  // and the stroke is not a lift; absent stays absent.
  const photoTipsBag =
    engine.photoTips !== undefined &&
    engine.tipColors !== undefined &&
    engine.tipColors.length > 0 &&
    engine.tool !== 'lift'
      ? { count: engine.photoTips.count, spread: engine.photoTips.spread, sizeJitter: engine.photoTips.sizeJitter }
      : undefined;
  const tipColours =
    photoTipsBag !== undefined && engine.tipColors !== undefined ? [...engine.tipColors] : undefined;
  return {
    tool: engine.tool,
    color: engine.color,
    params: { ...engine.params },
    brushId: engine.brushId,
    points: event.pts.map((point) => ({
      x: point.x,
      y: point.y,
      p: point.p,
      tx: point.tx,
      ty: point.ty,
      tw: point.tw,
    })),
    // quick 261116-rp: the copy keeps the source's real raw-trace ticks, or
    // the duplicated frame replays a flattened path.
    pointTicks: event.pts.map((point) => point.tick),
    toolOverrides: engine.toolOverrides ? { ...engine.toolOverrides } : undefined,
    diffusionFrames: event.cuisson > 0 ? event.cuisson : engine.diffusionFrames,
    timestamp: engine.timestamp,
    playFrame: destinationFrame,
    ...(engine.anchors !== undefined ? { anchors: engine.anchors } : {}),
    // 61-30 (G-20): a copied/duplicated spline stroke must stay a spline
    // stroke; absent stays absent so a hand-painted event keeps its key set.
    ...(engine.curveMode !== undefined ? { curveMode: engine.curveMode } : {}),
    // 62-UAT: the drawn-by-the-vector-pen marker rides the same law — a copy
    // must not reclassify a drawn "Vector" row as "<Tool>-Vector" (and must
    // not drop codec bit 4 on persist).
    ...(engine.vectorDrawn === true ? { vectorDrawn: true as const } : {}),
    // quick 261128-pfd: a copied Cmd-held smoothing stroke must stay a
    // smoothing stroke — dropping the marker would replay it as pigment.
    ...(engine.smoothRelief === true ? { smoothRelief: true as const } : {}),
    // 2026-12-28 UAT round 4: a copied Cmd-held watercolor fluid-reveal
    // stroke must stay a fluid reveal — dropping the marker would replay it
    // as the flat reveal.
    ...(engine.photoFluid === true ? { photoFluid: true as const } : {}),
    // quick-261115-oh9: the texture axis rides the same conditional-spread
    // law — a copied stroke must stamp the texture it was painted with.
    ...(engine.textureId !== undefined ? { textureId: engine.textureId } : {}),
    // quick 261116-inu: the rotation rides beside its texture, verbatim.
    ...(engine.textureRotation !== undefined
      ? { textureRotation: engine.textureRotation }
      : {}),
    // quick 261203-h8x: the stroke-anchored tip marker rides the same law —
    // a copied stroke must replay the tip motif it was painted with.
    ...(engine.tipStrokeAnchored === true ? { tipStrokeAnchored: true as const } : {}),
    // quick 261213-tpo: the tip offset rides the same law — a copied stroke
    // must replay the spacing it was painted with; absent stays absent.
    ...(engine.tipOffset !== undefined ? { tipOffset: engine.tipOffset } : {}),
    // pressure-size-rerender: the recorded Pressure size rides the same law —
    // a copied Solid stroke must replay the footprint it was painted with;
    // absent stays absent.
    ...(engine.solidPressureSize !== undefined
      ? { solidPressureSize: engine.solidPressureSize }
      : {}),
    // quick 261227-ikj: a copied auto-color continuous stroke keeps its
    // recorded colour stops as a fresh copy; absent stays absent.
    ...(engine.colorStops !== undefined && engine.colorStops.length > 0 ? { colorStops: engine.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) } : {}),
    // 261229-fu7: the Photo tips pair follows the same conditional law —
    // fresh copies, only when both halves are present; absent stays absent.
    ...(photoTipsBag !== undefined ? { photoTips: photoTipsBag } : {}),
    ...(tipColours !== undefined ? { tipColors: tipColours } : {}),
  };
}

export interface CopyAquarelleScriptToFrameInput {
  readonly events: readonly AquarellePayloadEvent[];
  readonly destinationFrame: number;
  readonly allocateMutationId: (stroke: AquarelleStroke) => number;
  readonly record: (mutationId: number, stroke: AquarelleStroke) => void;
}

/**
 * Re-record a source frame's aquarelle timeline onto `destinationFrame`.
 *
 * Dry events are timeline markers, never paint — they are skipped here (the
 * apply list still carries them in order). Every stroke is projected to a NEW
 * object and recorded under a freshly allocated id, following
 * `translateAquarelleStrokeInScript`'s replace-never-mutate posture: the input
 * array and its events are never written. Returns the recorded stroke count.
 */
export function copyAquarelleScriptToFrame(input: CopyAquarelleScriptToFrameInput): number {
  let recordedCount = 0;
  for (const event of input.events) {
    if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
    const stroke = aquarelleStrokeFromScriptEvent(event, input.destinationFrame);
    const mutationId = input.allocateMutationId(stroke);
    input.record(mutationId, { ...stroke, mutationId });
    recordedCount += 1;
  }
  return recordedCount;
}

/**
 * Ports the Studio fills. The orchestrator never touches the store, the
 * engine, the clipboard, or IPC directly — every side effect crosses a port.
 */
export interface RotoDuplicateWithScriptPorts {
  getSource: () => { keyId: string; appFrame: number } | null;
  getDestination: (destinationFrame: number) => RotoDuplicateScriptDestinationKind;
  getCapacity: () => number;
  getAquarelleStrokeEventCount: (appFrame: number) => number;
  getAquarelleEvents: (appFrame: number) => readonly AquarellePayloadEvent[];
  navigateTo: (frame: number) => Promise<boolean>;
  waitForSourceFrame: (frame: number) => Promise<RotoDuplicateSourceFrameWaitOutcome>;
  applyAquarelleEvents: (events: readonly AquarellePayloadEvent[]) => Promise<boolean>;
  recordAquarelleScriptCopy: (sourceFrame: number, destinationFrame: number) => Promise<boolean>;
}

export interface RotoDuplicateWithScriptInput {
  readonly sourceKeyId: string;
  readonly sourceAppFrame: number;
}

/**
 * Orchestrate one Duplicate click through the script path.
 *
 * Order (locked): re-check the source → decide → navigate → wait → apply the
 * recorded timeline + record the copy. A thrown port rejects to the caller —
 * the caller owns the error surface.
 */
export async function runRotoDuplicateWithScript(
  input: RotoDuplicateWithScriptInput,
  ports: RotoDuplicateWithScriptPorts,
): Promise<RotoDuplicateScriptOutcome> {
  const decision = resolveRotoDuplicateScriptDecision({
    source: ports.getSource(),
    expectedKeyId: input.sourceKeyId,
    expectedAppFrame: input.sourceAppFrame,
    destinationKind: ports.getDestination(input.sourceAppFrame + 1),
    capacity: ports.getCapacity(),
    aquarelleStrokeEventCount: ports.getAquarelleStrokeEventCount(input.sourceAppFrame),
  });
  if (decision.kind === 'fallback') return { outcome: 'fallback', reason: decision.reason };

  const navigateAndWait = async (destinationFrame: number): Promise<RotoDuplicateScriptOutcome | null> => {
    const navigated = await ports.navigateTo(destinationFrame);
    if (!navigated) {
      // Pre-navigation failure: nothing was created, so the caller may safely
      // run the 261023-bxm settle-then-clone in the same click — unless the
      // playhead already left the source, in which case a clone would land on
      // the wrong frame and the sequence aborts loudly instead.
      const current = ports.getSource();
      if (current && current.keyId === input.sourceKeyId && current.appFrame === input.sourceAppFrame) {
        return { outcome: 'fallback', reason: 'navigation-failed' };
      }
      return { outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_NAVIGATION_ABORTED };
    }
    const waited = await ports.waitForSourceFrame(destinationFrame);
    if (waited === 'superseded') return { outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_SUPERSEDED };
    if (waited === 'timeout') return { outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_TIMEOUT };
    return null;
  };

  const events = ports.getAquarelleEvents(input.sourceAppFrame);
  if (events.length === 0) return { outcome: 'fallback', reason: 'no-script' };
  const interrupted = await navigateAndWait(decision.destinationFrame);
  if (interrupted) return interrupted;
  const applied = await ports.applyAquarelleEvents(events);
  if (!applied) return { outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_APPLY_FAILED };
  // The bake creates the pixels; the record copy is what keeps the duplicate
  // re-editable (Move / Delete / stack-step). Never record after a failed apply.
  const recorded = await ports.recordAquarelleScriptCopy(input.sourceAppFrame, decision.destinationFrame);
  if (!recorded) return { outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_RECORD_FAILED };
  return { outcome: 'handled' };
}
