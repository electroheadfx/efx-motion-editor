// ============================================================
//  dup-hidden-marker-divergence — hiding a stroke must not
//  re-time the replay.
//
//  quick 261130-rvr modelled visibility as ABSENCE in the
//  applied-script builders (a .filter(isAquarelleEventRenderVisible)
//  before the bake). The aquarelle replay is a STATEFUL wet/cuisson
//  simulation whose whole window table — timelineEnd, sampleTicks,
//  every windowEnd and tickBudget — derives from the event list
//  alone, so dropping one event re-times every stroke after it and
//  starved the last-applied stroke's cook (the artist's live
//  discriminator: hiding #10 stripped #11's pigment).
//
//  The law these pins defend: the ENGINE SCRIPT keeps every event
//  and its positional slot; a hidden stroke advances its ticks (one
//  engine tick per due sample, exactly the count a visible run
//  makes) and deposits NOTHING (no dab, hence no water and no
//  pigment). The suppression is the adapter's feed seam, so the
//  bake's window table, cursor, Dry placement and progress never
//  move.
//
//  Coverage note: vitest has no WebGL2 (project law
//  feedback_live_evidence_over_unit_probes), so the "pixels" are
//  asserted at the engine boundary — the exact scriptBegin/scriptMove
//  call sequence is the deposit input. The live/canvas surface is
//  the artist's UAT row.
// ============================================================

import { describe, expect, it } from 'vitest'
import type { StudioStroke } from '@efxlab/efx-paint-host/animation'
import {
  createAquarelleBake,
  type AquarelleBakeDiagnostics,
  type AquarelleBakeResult,
} from './aquarelleBake'
import { createAquarelleEngineAdapter } from '../adapter/engineAdapter'
import type { WatercolorEngine } from '../playground/Engine'
import { toStudioStroke, type AquarelleStroke, type AquarelleStrokePayload } from '../payload/toStudioStroke'
import type { AquarellePayloadEvent } from '../payload/dryEvent'

interface DabCall {
  readonly method: 'scriptBegin' | 'scriptMove'
  readonly x: number
}

interface EngineLog {
  readonly dabs: DabCall[]
  tickCount: number
}

/**
 * The thinnest possible engine: it records the deposit calls and counts
 * ticks. `exportCanvas` feeds the bake's capture seam; `isAwake` false lets
 * the bake take the ordinary clock-only gap walk. Everything else is inert —
 * the adapter owns the wiring under test.
 */
function makeStubEngine(log: EngineLog): WatercolorEngine {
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
    scriptBegin: (...args: unknown[]): boolean => {
      log.dabs.push({ method: 'scriptBegin', x: args[1] as number })
      return true
    },
    scriptMove: (...args: unknown[]): void => {
      log.dabs.push({ method: 'scriptMove', x: args[0] as number })
    },
    scriptEnd: (): void => {},
    tick: (): void => {
      log.tickCount += 1
    },
    fix: (): void => {},
    exportCanvas: (): HTMLCanvasElement =>
      ({ width: 8, height: 8 }) as unknown as HTMLCanvasElement,
  }
  return engine as unknown as WatercolorEngine
}

/**
 * Three strokes on disjoint x bands so every deposit call is attributable:
 * A 0.10-0.16, H 0.40-0.46 (the one toggled), B 0.70-0.76.
 */
function strokeFrom(
  mutationId: number,
  fromX: number,
  timestamp: number,
  hidden = false,
): StudioStroke<AquarelleStrokePayload> {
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
    timestamp,
    ...(hidden ? { hidden: true as const } : {}),
  }
  return toStudioStroke(payload)
}

const A_FROM = 0.1
const H_FROM = 0.4
const B_FROM = 0.7
const BAND = 0.1

function inBand(dab: DabCall, fromX: number): boolean {
  return dab.x >= fromX && dab.x < fromX + BAND
}

async function bakeScript(
  events: readonly AquarellePayloadEvent[],
): Promise<{ result: AquarelleBakeResult; diagnostics: AquarelleBakeDiagnostics; log: EngineLog }> {
  const log: EngineLog = { dabs: [], tickCount: 0 }
  const adapter = createAquarelleEngineAdapter({ engine: makeStubEngine(log) })
  let diagnostics: AquarelleBakeDiagnostics | null = null
  const bake = createAquarelleBake(adapter, {
    frameCount: 1,
    encodeWebp: () => new Uint8Array([1]),
    onDiagnostics: (record) => {
      diagnostics = record
    },
  })
  const result = await bake.bake(events)
  await bake.flush()
  bake.dispose()
  adapter.dispose()
  expect(result.ok).toBe(true)
  expect(diagnostics).not.toBeNull()
  return { result, diagnostics: diagnostics!, log }
}

describe('a hidden stroke keeps the replay composition (dup-hidden-marker-divergence)', () => {
  const control: AquarellePayloadEvent[] = [
    strokeFrom(101, A_FROM, 1000),
    strokeFrom(102, H_FROM, 1100),
    strokeFrom(103, B_FROM, 1200),
  ]
  // The SAME document with the middle stroke's eye off: only the marker differs.
  const hidden: AquarellePayloadEvent[] = [
    strokeFrom(101, A_FROM, 1000),
    strokeFrom(102, H_FROM, 1100, true),
    strokeFrom(103, B_FROM, 1200),
  ]

  it('bakes both variants on the timed path with identical timelineTicks', async () => {
    const visibleRun = await bakeScript(control)
    const hiddenRun = await bakeScript(hidden)

    expect(visibleRun.diagnostics.path).toBe('timed')
    expect(hiddenRun.diagnostics.path).toBe('timed')
    // The window table is derived from the event list alone — the marker must
    // not move one tick of it.
    expect(hiddenRun.diagnostics.timelineTicks).toBe(visibleRun.diagnostics.timelineTicks)
    expect(hiddenRun.diagnostics.timelineTicks).toBeGreaterThan(0)
  })

  it('still advances the hidden stroke’s ticks — the clock a later stroke starts on is unchanged', async () => {
    const visibleRun = await bakeScript(control)
    const hiddenRun = await bakeScript(hidden)

    // One engine tick per due sample in both runs: suppressing the dabs must
    // never suppress the time slot (that starvation IS the reported bug).
    expect(hiddenRun.log.tickCount).toBe(visibleRun.log.tickCount)
    expect(hiddenRun.log.tickCount).toBeGreaterThan(0)
  })

  it('deposits nothing for the hidden stroke and leaves every other stroke’s deposit byte-identical', async () => {
    const visibleRun = await bakeScript(control)
    const hiddenRun = await bakeScript(hidden)

    // The hidden stroke fed the engine no dab at all — no pigment, no water.
    expect(hiddenRun.log.dabs.filter((dab) => inBand(dab, H_FROM))).toEqual([])
    expect(visibleRun.log.dabs.filter((dab) => inBand(dab, H_FROM)).length).toBeGreaterThan(0)

    // A and B are untouched: the exact deposit sequence (positions, count,
    // order) the engine receives is identical in both runs.
    const otherDabs = (log: EngineLog): DabCall[] =>
      log.dabs.filter((dab) => !inBand(dab, H_FROM))
    expect(otherDabs(hiddenRun.log)).toEqual(otherDabs(visibleRun.log))
    expect(otherDabs(hiddenRun.log).length).toBeGreaterThan(0)
  })

  it('suppresses a hidden stroke across chunked feeds without changing its tick count', () => {
    const hiddenLog: EngineLog = { dabs: [], tickCount: 0 }
    const hiddenAdapter = createAquarelleEngineAdapter({ engine: makeStubEngine(hiddenLog) })
    const hiddenStroke = strokeFrom(202, H_FROM, 1100, true)
    hiddenAdapter.renderPartialStrokes([{ stroke: hiddenStroke, pointCount: 2 }])
    expect(hiddenLog.tickCount).toBe(2)
    hiddenAdapter.renderPartialStrokes([{ stroke: hiddenStroke, pointCount: 4 }])
    expect(hiddenLog.tickCount).toBe(4)
    expect(hiddenLog.dabs).toEqual([])
    hiddenAdapter.dispose()

    const visibleLog: EngineLog = { dabs: [], tickCount: 0 }
    const visibleAdapter = createAquarelleEngineAdapter({ engine: makeStubEngine(visibleLog) })
    const visibleStroke = strokeFrom(203, H_FROM, 1100)
    visibleAdapter.renderPartialStrokes([{ stroke: visibleStroke, pointCount: 2 }])
    visibleAdapter.renderPartialStrokes([{ stroke: visibleStroke, pointCount: 4 }])
    // Same time cost as the visible stroke; only the deposit is absent.
    expect(visibleLog.tickCount).toBe(hiddenLog.tickCount)
    expect(visibleLog.dabs).toHaveLength(4)
    visibleAdapter.dispose()
  })

  // ------------------------------------------------------------
  //  dup-hidden-marker-divergence work item (b): the REAL bake
  //  result with the hidden stroke FIRST, MIDDLE and LAST. The
  //  orchestrator's falsification test: whatever the hidden
  //  stroke's slot, the bake is ok:true, spends the control's
  //  timelineTicks and tick count, deposits nothing for the
  //  hidden band, and feeds every other stroke the byte-identical
  //  deposit stream of the all-visible control.
  //
  //  Coverage label: the stub engine has NO tick-time state (no
  //  wet/cuisson evolution, no drying) — it records script calls
  //  and counts ticks. These pins therefore fix the ENGINE
  //  BOUNDARY: the exact input stream the real engine receives.
  //  What the real engine renders from it (including from the
  //  ABSENCE of the hidden stroke's water) is only observable on
  //  the live canvas — the artist's UAT row (vitest has no WebGL2;
  //  project law feedback_live_evidence_over_unit_probes).
  // ------------------------------------------------------------
  const positions = [
    { label: 'FIRST', hiddenIndex: 0, hiddenFrom: A_FROM },
    { label: 'MIDDLE', hiddenIndex: 1, hiddenFrom: H_FROM },
    { label: 'LAST', hiddenIndex: 2, hiddenFrom: B_FROM },
  ] as const
  const scriptWithHiddenAt = (hiddenIndex: 0 | 1 | 2): AquarellePayloadEvent[] => [
    strokeFrom(101, A_FROM, 1000, hiddenIndex === 0),
    strokeFrom(102, H_FROM, 1100, hiddenIndex === 1),
    strokeFrom(103, B_FROM, 1200, hiddenIndex === 2),
  ]

  it('bakes {ok:true} with the hidden stroke FIRST, MIDDLE and LAST — control ticks, control deposits elsewhere', async () => {
    const controlRun = await bakeScript(control)
    expect(controlRun.diagnostics.path).toBe('timed')
    expect(controlRun.diagnostics.timelineTicks).toBeGreaterThan(0)

    for (const { label, hiddenIndex, hiddenFrom } of positions) {
      const run = await bakeScript(scriptWithHiddenAt(hiddenIndex))

      // The bake RESULT is a success — the reported live failure was ok=false
      // at this seam, so the result itself is pinned, not only diagnostics.
      expect(run.result.ok, `${label}: bake result`).toBe(true)
      expect(run.result, `${label}: result shape`).toEqual({
        ok: true,
        frames: expect.any(Array),
      })
      // Same composition: the window table never sees the marker.
      expect(run.diagnostics.path, `${label}: path`).toBe('timed')
      expect(run.diagnostics.timelineTicks, `${label}: timelineTicks`)
        .toBe(controlRun.diagnostics.timelineTicks)
      expect(run.log.tickCount, `${label}: tick count`).toBe(controlRun.log.tickCount)
      // The hidden stroke deposits NOTHING; every other stroke's deposit
      // stream (positions, count, order) is identical to the all-visible run.
      expect(run.log.dabs.filter((dab) => inBand(dab, hiddenFrom)), `${label}: hidden dabs`)
        .toEqual([])
      const others = (log: EngineLog): DabCall[] =>
        log.dabs.filter((dab) => !inBand(dab, hiddenFrom))
      expect(others(run.log), `${label}: other deposits`).toEqual(others(controlRun.log))
      expect(others(run.log).length, `${label}: other deposits non-empty`).toBeGreaterThan(0)
    }
  })
})
