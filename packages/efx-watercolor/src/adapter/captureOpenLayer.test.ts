// ============================================================
//  captureOpenLayer — the bake's mid-stroke capture sees the OPEN Edge layer
//  (playscript-stroke-distribution).
//
//  A bristle-response stroke with edgeFade > 0 paints into the per-stroke
//  layer (261125-kvl). The default exportCanvas readback is stroke-only by
//  design and never binds the layer, so a PARTIALLY fed script stroke is
//  invisible until scriptEnd merges the layer one tick later — progressive
//  Play collapsed to whole strokes appearing one per frame.
//
//  The contract pinned here:
//    1. exportCanvas takes includeOpenLayer (default false) and plumbs it
//       through readback into drawDisplay.
//    2. drawDisplay binds the layer composite when target === null OR
//       includeOpenLayer (the live-screen readback).
//    3. The bake adapter's captureFrame opts in — exportCanvas('transparent',
//       true, true).
//
//  The real-engine proof (partial feed: default export 0 px, includeOpenLayer
//  > 0 px, adapter capture > 0 px, merged default > 0 px) runs in
//  probe/open-layer-capture (headless Chrome; vitest is blind on WebGL2).
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const HERE = dirname(fileURLToPath(import.meta.url))
const RAW_ENGINE = readFileSync(resolve(HERE, '../playground/Engine.ts'), 'utf8')
const RAW_ADAPTER = readFileSync(resolve(HERE, 'engineAdapter.ts'), 'utf8')

/** Remove block and line comments so prose can neither satisfy nor trip a pin. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
}

const ENGINE = stripComments(RAW_ENGINE)
const ADAPTER = stripComments(RAW_ADAPTER)

describe('captureOpenLayer — exportCanvas includeOpenLayer opt-in', () => {
  it('exportCanvas takes includeOpenLayer (default false) and forwards it to readback', () => {
    expect(ENGINE).toContain(
      "exportCanvas(background: ExportBackground = 'transparent', texture = true, includeOpenLayer = false): HTMLCanvasElement {",
    )
    expect(ENGINE).toContain('const px = this.readback(false, MODE[background], texture, includeOpenLayer);')
  })

  it('readback forwards includeOpenLayer into drawDisplay', () => {
    expect(ENGINE).toContain(
      'private readback(flat: boolean, mode: number = MODE.paper, texture = true, includeOpenLayer = false): Uint8Array {',
    )
    expect(ENGINE).toContain(
      'this.drawDisplay(out, { x: 0, y: 0, w: dw, h: dh }, null, flat, mode, texture, includeOpenLayer);',
    )
  })

  it('drawDisplay binds the open layer for the on-screen render OR an opted-in readback', () => {
    expect(ENGINE).toContain(
      'private drawDisplay(target: Target | null, view: { x: number; y: number; w: number; h: number }, scissor: Rect | null, flat = false, mode: number = MODE.screen, texture = true, includeOpenLayer = false) {',
    )
    expect(ENGINE).toContain(
      'const layerLive = (target === null || includeOpenLayer) && this.layerOpen && this.layerInk !== null',
    )
  })

  it('the default export stays stroke-only (includeOpenLayer defaults false)', () => {
    // Every other readback caller passes no flag: exportImage, readFlat and
    // the on-screen render keep their exact shipped behavior.
    expect(ENGINE).toContain('const px = this.readback(false, MODE[bg], o.texture ?? true);')
    expect(ENGINE).toContain("readFlat(): Uint8Array { return this.readback(true); }")
  })
})

describe('captureOpenLayer — the bake adapter captureFrame opts in', () => {
  it("captureFrame exports with includeOpenLayer: exportCanvas('transparent', true, true)", () => {
    expect(ADAPTER).toMatch(
      /captureFrame\(\): CanvasImageSource \{[\s\S]*?engine\?\.exportCanvas\('transparent', true, true\) \?\? canvas/,
    )
  })
})
