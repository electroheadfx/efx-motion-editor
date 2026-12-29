// ============================================================
//  dup-hidden-marker-divergence — work item (a), package half:
//  the bake's failure REASON must survive the host.
//
//  createBakeHost settles a throwing produce/commit turn as
//  plain `failed` / `rejected` DATA and drops the error, so a
//  failed bake used to reach the app as a bare `{ok:false}` and
//  the Apply capsule could only say "could not paint the
//  aquarelle wash." The bake now records the FIRST turn failure
//  inside the turn (the throw is re-thrown unchanged — the
//  host's control flow is untouched) and renders it as the
//  failed result's `cause`: an Error naming the stage and output
//  frame, with the original error attached as `.cause`.
//
//  These pins are the contract the app layers key on:
//  `{ok:false, reason:'failed', cause}` with a self-describing
//  cause message, and NO cause on success.
// ============================================================

import { describe, expect, it } from 'vitest'
import type { StudioStroke } from '@efxlab/efx-paint-host/animation'
import { createAquarelleBake, type AquarelleBakeResult } from './aquarelleBake'
import { createAquarelleEngineAdapter } from '../adapter/engineAdapter'
import type { WatercolorEngine } from '../playground/Engine'
import { toStudioStroke, type AquarelleStroke, type AquarelleStrokePayload } from '../payload/toStudioStroke'
import type { AquarellePayloadEvent } from '../payload/dryEvent'

function makeStubEngine(): WatercolorEngine {
  const engine = {
    isAwake: false,
    paperTexture: 1,
    setManual: (): void => {},
    setClock: (): void => {},
    setRandom: (): void => {},
    setParams: (): void => {},
    setBrush: (): void => {},
    setPigment: (): void => {},
    setTool: (): void => {},
    setTipColorSource: (): void => {},
    setPaper: (): void => {},
    setLight: (): void => {},
    setPaperSeed: (): void => {},
    setHoldWet: (): void => {},
    scriptBegin: (): boolean => true,
    scriptMove: (): void => {},
    scriptEnd: (): void => {},
    tick: (): void => {},
    fix: (): void => {},
    exportCanvas: (): HTMLCanvasElement =>
      ({ width: 8, height: 8 }) as unknown as HTMLCanvasElement,
  }
  return engine as unknown as WatercolorEngine
}

function stroke(mutationId: number, fromX: number): StudioStroke<AquarelleStrokePayload> {
  const payload: AquarelleStroke = {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 12, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [0, 1, 2, 3].map((index) => ({
      x: fromX + index * 0.02,
      y: 0.5,
      p: 0.5,
      tx: 0,
      ty: 0,
      tw: 0,
    })),
    mutationId,
    timestamp: 1000,
  }
  return toStudioStroke(payload)
}

const events: AquarellePayloadEvent[] = [stroke(101, 0.1)]

async function bakeWith(options: Parameters<typeof createAquarelleBake>[1]): Promise<AquarelleBakeResult> {
  const adapter = createAquarelleEngineAdapter({ engine: makeStubEngine() })
  const bake = createAquarelleBake(adapter, options)
  const result = await bake.bake(events)
  await bake.flush()
  bake.dispose()
  adapter.dispose()
  return result
}

function causeOf(result: AquarelleBakeResult): Error {
  expect(result.ok).toBe(false)
  if (result.ok) throw new Error('unreachable')
  expect(result.cause).toBeInstanceOf(Error)
  return result.cause as Error
}

describe('aquarelle bake failure cause (dup-hidden-marker-divergence, work item a)', () => {
  it('names the produce stage and output frame when encoding throws (progressive path)', async () => {
    const encodeError = new Error('encode exploded')
    const result = await bakeWith({
      frameCount: 1,
      encodeWebp: () => {
        throw encodeError
      },
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('failed')
    const cause = causeOf(result)
    expect(cause.message).toBe('aquarelle bake produce failed (output frame 0): encode exploded')
    // The original error rides along for full-fidelity diagnostics.
    expect((cause as { cause?: unknown }).cause).toBe(encodeError)
  })

  it('names the produce stage and event index when encoding throws (legacy one-frame-per-stroke path)', async () => {
    const result = await bakeWith({
      encodeWebp: () => {
        throw new Error('legacy encode exploded')
      },
    })
    const cause = causeOf(result)
    expect(cause.message).toBe('aquarelle bake produce failed (output frame 0): legacy encode exploded')
  })

  it('names the commit stage when the consumer throws — the host settles it rejected', async () => {
    const consumerError = new Error('consumer exploded')
    const result = await bakeWith({
      frameCount: 1,
      encodeWebp: () => new Uint8Array([1]),
      onCommit: () => {
        throw consumerError
      },
    })
    const cause = causeOf(result)
    expect(cause.message).toBe('aquarelle bake commit failed (output frame 0): consumer exploded')
    expect((cause as { cause?: unknown }).cause).toBe(consumerError)
  })

  it('names the precondition stage when paintSeedVariation has no output span', async () => {
    const result = await bakeWith({
      paintSeedVariation: true,
      encodeWebp: () => new Uint8Array([1]),
    })
    const cause = causeOf(result)
    expect(cause.message).toBe(
      'aquarelle bake precondition failed (bake setup): paintSeedVariation needs an explicit frameCount',
    )
  })

  it('carries no cause on success', async () => {
    const result = await bakeWith({
      frameCount: 1,
      encodeWebp: () => new Uint8Array([1]),
    })
    expect(result.ok).toBe(true)
    expect('cause' in result && result.cause !== undefined).toBe(false)
  })
})
