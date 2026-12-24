// ============================================================
//  open-layer-capture probe — the bake's mid-stroke capture must see the OPEN
//  per-stroke Edge layer (261125-kvl).
//
//  The bug (playscript-stroke-distribution): a bristle-response stroke with
//  edgeFade > 0 paints into the per-stroke layer; exports never bind the
//  layer, so exportCanvas('transparent') omits a partially fed stroke until
//  scriptEnd merges it. Progressive Play (the bake feeds samples per frame)
//  therefore showed no partial strokes — one whole stroke per frame.
//
//  Scene: a scripted bristle-round stroke (edgeFade 2) fed PARTIALLY through
//  the real adapter, then completed. Readouts:
//    partial.default     exportCanvas('transparent')            — expect 0 px
//    partial.includeLayer exportCanvas('transparent', true,true) — expect > 0
//    partial.adapter      adapter.captureFrame()                 — expect > 0
//    merged.default       after scriptEnd + ticks                — expect > 0
// ============================================================

import { WatercolorEngine } from '../../src/playground/Engine'
import { createAquarelleEngineAdapter } from '../../src/adapter/engineAdapter'

declare const document: {
  createElement(tag: string): any
  getElementById(id: string): any
}

const PARAMS: Record<string, number> = {
  bleed: 22, body: 100, dry: 30, edge: 65, edgeBlur: 0, edgeBlurFalloff: 50,
  edgeFade: 2, edgeFalloff: 50, emboss: 1, feather: 85, featherFalloff: 50,
  featherNoise: 0, fiberCell: 5, fiberLine: 35, fiberValue: 10, fiberWarp: 4,
  flow: 60, granulation: 30, lift: 22, load: 100, pickup: 15, refill: 0,
  reliefEdge: 20, reliefReplace: 100, size: 24, viscosity: 90, water: 26,
  wetSeconds: 12,
}

function makeStroke(): any {
  const pts: any[] = []
  for (let i = 0; i < 16; i += 1) {
    const t = i / 15
    pts.push({ x: 0.25 + t * 0.5, y: 0.3 + t * 0.4, p: 0.5, tx: 0, ty: 0, tw: 0, tick: i })
  }
  return {
    pts,
    ticks: 15,
    cuisson: 0,
    motion: null,
    brushId: 'bristle-round',
    toolOverrides: {},
    traceSeed: 3,
    recordedOrder: 1000,
    playFrame: null,
    color: '#22a0dd',
    engine: {
      tool: 'brush',
      color: '#22a0dd',
      params: PARAMS,
      brushId: 'bristle-round',
      toolOverrides: {},
      mutationId: 1,
      timestamp: 1000,
      playFrame: null,
    },
  }
}

/** Painted (non-white) pixel count of a transmittance export. */
function painted(canvas: any): number {
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const data = ctx.getImageData(0, 0, w, h).data
  let n = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) n += 1
  }
  return n
}

function main(): void {
  const result: Record<string, unknown> = { verdict: 'OPEN-LAYER PROBE FAIL (not run)' }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const engine = new WatercolorEngine(canvas, null, {}, [128, 128])
    engine.setManual(true)
    const adapter = createAquarelleEngineAdapter({ engine, width: 128, height: 128 })
    const stroke = makeStroke()

    // Partial feed: 8 of 16 samples — the stroke is still OPEN.
    adapter.renderPartialStrokes([{ stroke, pointCount: 8 }])

    const partialDefault = painted(engine.exportCanvas('transparent'))
    const partialInclude = painted(engine.exportCanvas('transparent', true, true))
    const partialAdapter = painted(adapter.captureFrame())

    // Complete the stroke (scriptEnd) and let the ending tick merge the layer.
    adapter.renderPartialStrokes([{ stroke, pointCount: 16 }])
    for (let i = 0; i < 4; i += 1) adapter.stepTick(0)
    const mergedDefault = painted(engine.exportCanvas('transparent'))

    Object.assign(result, {
      partialDefault,
      partialInclude,
      partialAdapter,
      mergedDefault,
      verdict: partialDefault === 0 && partialInclude > 0 && partialAdapter > 0 && mergedDefault > 0
        ? 'OPEN-LAYER CAPTURE PROVED'
        : 'OPEN-LAYER CAPTURE FAILED',
    })
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error)
  }
  const pre = document.getElementById('result')
  if (pre) pre.textContent = JSON.stringify(result)
  const status = document.getElementById('status')
  if (status) status.textContent = 'DONE'
}

main()
