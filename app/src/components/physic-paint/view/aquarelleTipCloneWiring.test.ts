// ============================================================
//  aquarelleTipCloneWiring — the capture→allocation→bind→record seams
//  (quick 261212-p1x, plan Task 3 behavior test 6).
//
//  These are SOURCE pins: the three seams live inside engine/Studio
//  components whose mount needs WebGL, so the suite asserts the exact
//  call placement that makes the clone deterministic:
//    the capture pointerdown re-applies the live config INSIDE the
//      willStart block, after the seed — so the pending clone binds
//      before the engine's own pointerdown (the per-rAF bind would
//      win only after the first dab)
//    the Studio allocates in handleAquarelleStrokeWillStart and clears
//      beside the pending-mutation-ref clear in handleAquarelleStrokeEnd
//    the Lift branch of the selection law still reports textureId null
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const LAYER_SOURCE = readFileSync(
  resolve(__dirname, '..', 'engine', 'AquarelleCanvasLayer.tsx'),
  'utf8',
);
const STUDIO_SOURCE = readFileSync(
  resolve(__dirname, '..', 'PhysicsPaintStudio.tsx'),
  'utf8',
);
const STATE_SOURCE = readFileSync(resolve(__dirname, 'aquarelleRecordState.ts'), 'utf8');

/** A region of `source` from the first `start` marker to the first `end` after it. */
function region(source: string, start: string, end: string, label: string): string {
  const from = source.indexOf(start);
  expect(from, `${label}: start marker '${start}' must exist`).toBeGreaterThan(-1);
  const to = source.indexOf(end, from + start.length);
  expect(to, `${label}: end marker '${end}' must follow`).toBeGreaterThan(from);
  return source.slice(from, to);
}

describe('aquarelleTipCloneWiring — per-stroke clone seams (quick 261212-p1x)', () => {
  it('the capture pointerdown binds the live config inside the willStart block, after the seed', () => {
    const block = region(
      LAYER_SOURCE,
      'if (!painting && !disabledRef.current) {',
      'window.addEventListener',
      'capture willStart block',
    );
    const seed = block.indexOf('engine.setRandom(strokeRandomForMutationId(mutationId))');
    const bind = block.indexOf(
      'applyLiveConfig(engine, getLightRef.current, getPaperSeedRef.current, getPaperFondAlignedRef.current, getPaperEmbossRef.current)',
    );
    expect(seed, 'the per-stroke seed stays first').toBeGreaterThan(-1);
    expect(bind, 'applyLiveConfig runs inside the capture block').toBeGreaterThan(-1);
    expect(bind, 'the clone binds AFTER the seed is drawn').toBeGreaterThan(seed);
    // The lift gesture never carries a clone: the capture clears the
    // allocation before the bind re-derives the lift brush.
    const clear = block.indexOf('clearAquarelleStrokeClone()');
    expect(clear, 'a lift gesture clears the pending clone').toBeGreaterThan(-1);
    expect(clear, 'the clear precedes the live bind').toBeLessThan(bind);
  })

  it('the Studio allocates in handleAquarelleStrokeWillStart', () => {
    const handler = region(
      STUDIO_SOURCE,
      'const handleAquarelleStrokeWillStart = useCallback',
      'const handleAquarelleStrokeEnd = useCallback',
      'handleAquarelleStrokeWillStart',
    );
    expect(handler).toContain('allocateAquarelleStrokeClone()');
    // The allocation follows the mutation-id reservation — same one-shot
    // pointerdown moment, never retroactive.
    expect(handler.indexOf('allocateAquarelleStrokeClone()')).toBeGreaterThan(
      handler.indexOf('paintMutationLedger.allocateMutationId()'),
    );
  })

  it('the Studio clears the clone beside the pending-mutation-ref clear at stroke end', () => {
    const end = STUDIO_SOURCE.indexOf('const handleAquarelleStrokeEnd = useCallback');
    expect(end).toBeGreaterThan(-1);
    const around = STUDIO_SOURCE.slice(
      Math.max(0, end),
      STUDIO_SOURCE.indexOf('const liftGestureDabs', end),
    );
    const refClear = around.indexOf('aquarellePendingStrokeMutationIdRef.current = null;');
    const clear = around.indexOf('clearAquarelleStrokeClone();');
    expect(refClear, 'the pending-mutation-ref clear stays').toBeGreaterThan(-1);
    expect(clear, 'handleAquarelleStrokeEnd clears the clone').toBeGreaterThan(-1);
    expect(
      Math.abs(clear - refClear),
      'the two clears sit together (one stroke-end reservation)',
    ).toBeLessThan(400);
  })

  it('an interrupted or vector gesture cannot ride a stale pending clone (WR-01)', () => {
    // The zero-sample stroke-end return never reaches the Studio clear.
    const zeroSample = region(
      LAYER_SOURCE,
      'if (recorded.points.length === 0) {',
      'const snap = snapshotAquarelleRecord();',
      'zero-sample stroke-end branch',
    );
    expect(zeroSample).toContain('clearAquarelleStrokeClone();');

    // A vector commit never allocates: it clears before snapshotting.
    const vectorCommit = region(
      LAYER_SOURCE,
      'const handleVectorCommit = useCallback((commit: VectorPathCommit) => {',
      'onStrokeEndRef.current?.(stroke);',
      'handleVectorCommit',
    );
    const vectorClear = vectorCommit.indexOf('clearAquarelleStrokeClone();');
    expect(vectorClear, 'the vector commit clears the pending clone').toBeGreaterThan(-1);
    expect(vectorClear, 'the clear precedes the snapshot').toBeLessThan(
      vectorCommit.indexOf('snapshotAquarelleRecord()'),
    );

    // A canvas remount mid-stroke destroys the engine without a stroke end.
    const cleanup = region(
      LAYER_SOURCE,
      'cleanupRef.current = () => {',
      'engine.destroy();',
      'engine cleanup closure',
    );
    expect(cleanup).toContain('clearAquarelleStrokeClone();');
  })

  it('the Lift branch of the selection law still reports textureId null', () => {
    const lift = region(
      STATE_SOURCE,
      'export function aquarelleBrushForActiveTool(): {',
      'const paint = aquarellePaintResponse();',
      'aquarelleBrushForActiveTool lift branch',
    );
    expect(lift).toContain("if (aquarelleActiveTool.value === 'lift') {");
    expect(lift).toContain('textureId: null,');
  })
});
