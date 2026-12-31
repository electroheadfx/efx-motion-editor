// ============================================================
//  brushBridge — the ONE live/bake mapping under the texture-axis law
//  (quick-261115-oh9 / supersedes the 63-01 TIP-05 mask-wins law).
//
//  Laws pinned here:
//    LAW 1  the RESPONSE owns the physics: `base = presetFor(brushId)`
//           and every Brush field except the footprint comes from that
//           preset, texture or no texture
//    LAW 2  the TEXTURE only replaces the footprint:
//           `tip = textureId ? resolveMask(textureId) ?? base.tip : base.tip`
//    LAW 3  an unknown or unavailable texture falls back to the
//           response's own procedural tip — never throws, never blanks
//    LAW 4  `strokeTipData` and `buildBrushForStroke` share ONE
//           resolution, so a chip can only ever show what stamps
//    D-21    the eight multipliers remain a response concern: they apply
//            to the preset base identically with or without a texture
//
//  Assertion style: scalar predicates (boolean/primitive toBe) so TAP
//  diagnostics stay one-line and the RED evidence classifier parses.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  buildBrushForStroke,
  isBristleResponseId,
  isDabBrushResponseId,
  isSurfaceBristleResponseId,
  isTexturedBristleResponse,
  isWatercolorResponseId,
  normalizePhotoTips,
  normalizeTipOffset,
  strokeTipData,
  TIP_OFFSET_MAX,
} from './brushBridge'
import { PHOTO_SPRAY_DEFAULT_TEXTURE_ID } from '../payload/toStudioStroke'
import {
  BRUSH_PRESETS,
  brushTipCacheKey,
  buildBrush,
  isStudyTipTexture,
  type BrushPreset,
} from './brushes'
import { deriveMask, TIP_MASK_BYTES, TIP_MASK_EDGE } from '../brushes/deriveMask'
import { CLONE_VARIANT_COUNT, cloneIdFor } from '../brushes/cloneIds'
import {
  registerMask,
  replaceMaskRegistry,
  resetMaskRegistry,
  resolveMask,
} from '../brushes/maskRegistry'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function solidMask(value: number): Uint8Array {
  return new Uint8Array(TIP_MASK_BYTES).fill(value)
}

/** A 192×192 RGBA buffer with one controlled pixel, everything else opaque white. */
function makeRgba(fill: [number, number, number, number]): Uint8Array {
  const rgba = new Uint8Array(TIP_MASK_BYTES * 4)
  for (let i = 0; i < TIP_MASK_BYTES; i++) {
    rgba[i * 4] = fill[0]
    rgba[i * 4 + 1] = fill[1]
    rgba[i * 4 + 2] = fill[2]
    rgba[i * 4 + 3] = fill[3]
  }
  return rgba
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

function presetOf(id: string): BrushPreset {
  const preset = BRUSH_PRESETS.find((b) => b.id === id)
  if (!preset) throw new Error(`preset ${id} missing from BRUSH_PRESETS`)
  return preset
}

beforeEach(() => {
  resetMaskRegistry()
})

// ---------------------------------------------------------------------------
// deriveMask — the declared TIP_MASK_EDGE contract (branch law in deriveMask.test.ts)
// ---------------------------------------------------------------------------

describe('deriveMask (declared extent)', () => {
  it('yields exactly TIP_MASK_BYTES for a TIP_MASK_EDGE-square RGBA image', () => {
    const mask = deriveMask(makeRgba([255, 255, 255, 255]))
    expect(mask === null).toBe(false)
    if (mask === null) return
    expect(mask.length).toBe(TIP_MASK_BYTES)
    expect(TIP_MASK_BYTES).toBe(TIP_MASK_EDGE * TIP_MASK_EDGE)
  })

  it('returns null for any buffer whose length is not exactly TIP_MASK_EDGE²×4', () => {
    const short = new Uint8Array(TIP_MASK_BYTES * 4 - 1)
    const long = new Uint8Array(TIP_MASK_BYTES * 4 + 1)
    const empty = new Uint8Array(0)
    expect(deriveMask(short) === null).toBe(true)
    expect(deriveMask(long) === null).toBe(true)
    expect(deriveMask(empty) === null).toBe(true)
  })

  it('alpha branch: any alpha below 250 carries the alpha channel verbatim', () => {
    const rgba = makeRgba([255, 255, 255, 255])
    rgba[17 * 4 + 3] = 100
    const mask = deriveMask(rgba)
    expect(mask === null).toBe(false)
    if (mask === null) return
    expect(mask[17]).toBe(100)
    expect(mask[0]).toBe(255)
  })
})

// ---------------------------------------------------------------------------
// LAW 1 / LAW 2 — the response owns the physics, the texture the footprint
// ---------------------------------------------------------------------------

describe('buildBrushForStroke (texture-axis law)', () => {
  it('LAW 1: a bristle response keeps its physics when a texture is applied', () => {
    const bristle = presetOf('bristle-round')
    const brush = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-chalk' })
    expect(brush.id).toBe('bristle-round')
    expect(brush.water).toBe(bristle.water)
    expect(brush.load).toBe(bristle.load)
    expect(brush.flow).toBe(bristle.flow)
    expect(brush.roughness).toBe(bristle.roughness)
    expect(brush.spacing).toBe(bristle.spacing)
    expect(brush.scatter).toBe(bristle.scatter)
    expect(brush.rotation).toBe(bristle.rotation)
  })

  it('LAW 2: round with a library texture stamps the registered bytes', () => {
    const mask = solidMask(19)
    expect(registerMask('wc/custom-bristle', mask)).toBe(true)
    expect(resolveMask('wc/custom-bristle') === mask).toBe(true)
    const brush = buildBrushForStroke('round', { textureId: 'wc/custom-bristle' })
    // A library mask is TIP_MASK_EDGE-square, so the derived tip edge follows it.
    expect(brush.tipSize).toBe(TIP_MASK_EDGE)
    expect(brush.tipData === mask).toBe(true)
  })

  it('LAW 2: the texture changes tipData only — response scalars stay the preset', () => {
    expect(registerMask('wc/custom-chalk', solidMask(19))).toBe(true)
    const plain = buildBrushForStroke('bristle-round')
    const textured = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-chalk' })
    expect(sameBytes(plain.tipData, textured.tipData)).toBe(false)
    expect(textured.aspect).toBe(plain.aspect)
    expect(textured.size[0]).toBe(plain.size[0])
    expect(textured.size[1]).toBe(plain.size[1])
    expect(textured.pressureSize).toBe(plain.pressureSize)
    expect(textured.dabs).toBe(plain.dabs)
    expect(textured.stampJitter).toBe(plain.stampJitter)
  })

  it('LAW 3: an unknown texture id falls back to the response tip — no throw', () => {
    const fallback = buildBrushForStroke('round')
    const unknown = buildBrushForStroke('round', { textureId: 'wc/custom-missing' })
    expect(unknown.id).toBe('round')
    expect(sameBytes(unknown.tipData, fallback.tipData)).toBe(true)
    expect(unknown.tipMean).toBe(fallback.tipMean)
  })

  it('GPU identity: the texture rides the brush so its tip cache cannot collide', () => {
    // Engine.tipTexture caches the uploaded tip by brushTipCacheKey. If that key
    // were the response id alone, picking a second texture on the same response
    // would reuse the first uploaded tip forever (the live bug: "I can't change
    // the texture, it always the same").
    expect(registerMask('wc/custom-chalk', solidMask(19))).toBe(true)
    expect(registerMask('wc/custom-sponge', solidMask(23))).toBe(true)
    const plain = buildBrushForStroke('bristle-round')
    const textured = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-chalk' })
    expect(plain.textureId).toBe(null)
    expect(textured.textureId).toBe('wc/custom-chalk')
    expect(brushTipCacheKey(plain) === brushTipCacheKey(textured)).toBe(false)
    // Two different textures on one response are two different GPU tips.
    const sponge = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-sponge' })
    expect(brushTipCacheKey(textured) === brushTipCacheKey(sponge)).toBe(false)
  })

  it('GPU identity: an unknown texture keeps the response tip key', () => {
    // An unavailable texture stamps the response's own tip, so it must resolve
    // to the SAME cache entry — no duplicate upload, no phantom texture id.
    const plain = buildBrushForStroke('round')
    const unknown = buildBrushForStroke('round', { textureId: 'wc/custom-missing' })
    expect(unknown.textureId).toBe(null)
    expect(brushTipCacheKey(unknown)).toBe(brushTipCacheKey(plain))
  })

  it('LAW 3: a texture id absent from the replaced registry falls back the same way', () => {
    // A library replacement REPLACES the registry; when the new set omits an
    // id, a stroke naming it must still paint the response tip.
    replaceMaskRegistry([{ id: 'wc/custom-other', mask: solidMask(90) }])
    expect(resolveMask('wc/custom-chalk') === null).toBe(true)
    const fallback = buildBrushForStroke('bristle-round')
    const missing = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-chalk' })
    expect(sameBytes(missing.tipData, fallback.tipData)).toBe(true)
  })

  it('no texture and an explicit null texture are byte-identical to buildBrush(preset)', () => {
    const direct = buildBrush(presetOf('round'))
    const absent = buildBrushForStroke('round')
    const explicitNull = buildBrushForStroke('round', { textureId: null })
    expect(sameBytes(absent.tipData, direct.tipData)).toBe(true)
    expect(absent.tipMean).toBe(direct.tipMean)
    expect(sameBytes(explicitNull.tipData, direct.tipData)).toBe(true)
    expect(explicitNull.tipMean).toBe(direct.tipMean)
  })

  it('an empty options bag keeps the response brush untouched', () => {
    const plain = buildBrushForStroke('flat')
    const empty = buildBrushForStroke('flat', {})
    expect(sameBytes(empty.tipData, plain.tipData)).toBe(true)
    expect(empty.spacing).toBe(plain.spacing)
    expect(empty.aspect).toBe(plain.aspect)
  })
})

// ---------------------------------------------------------------------------
// strokeTipData — the chip and the engine cannot drift
// ---------------------------------------------------------------------------

describe('strokeTipData (one resolution)', () => {
  it('is byte-equal to the builder tip for every preset × texture case', () => {
    // quick 261116-inu: no compile-time textures remain — the registered
    // fixture stands in for a machine-library row.
    registerMask('wc/custom-registered', solidMask(17))
    const textures: ReadonlyArray<string | null> = [
      null,
      'wc/custom-registered',
      'wc/custom-missing',
    ]
    for (const preset of BRUSH_PRESETS) {
      for (const textureId of textures) {
        const built = buildBrushForStroke(preset.id, { textureId })
        const tip = strokeTipData(preset.id, textureId)
        if (!sameBytes(tip, built.tipData)) {
          throw new Error(`strokeTipData drifted for ${preset.id} × ${textureId ?? 'default'}`)
        }
      }
    }
    expect(true).toBe(true)
  })

  it('resolves a registered custom texture through the same law', () => {
    const mask = solidMask(180)
    expect(registerMask('wc/custom-chip', mask)).toBe(true)
    const brush = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-chip' })
    const tip = strokeTipData('bristle-round', 'wc/custom-chip')
    expect(tip === mask).toBe(true)
    expect(brush.tipData === tip).toBe(true)
  })

  it('honours an explicit seed on both paths', () => {
    const built = buildBrushForStroke('sponge', { textureId: 'wc/custom-sponge', seed: 31 })
    const tip = strokeTipData('sponge', 'wc/custom-sponge', 31)
    expect(sameBytes(tip, built.tipData)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// D-21 — multipliers stay a response concern, ungated by the texture
// ---------------------------------------------------------------------------

describe('multipliers (D-21 / D-22)', () => {
  it('applies the eight multipliers on the preset base with a texture present', () => {
    const bristle = presetOf('bristle-round')
    const brush = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-chalk',
      overrides: { tip: 2, aspect: 3 },
    })
    expect(brush.spacing).toBe(bristle.spacing / 2)
    expect(brush.aspect).toBe(bristle.aspect * 3)
  })

  it('applies every multiplier to a textured brush exactly as to an untextured one', () => {
    const overrides = {
      tip: 1.5,
      aspect: 0.75,
      rotation: 2,
      sizeCurve: 1.25,
      scatter: 0.5,
      capacity: 1.75,
      grain: 2,
      wetRound: 0.5,
    }
    const plain = buildBrushForStroke('round', { overrides })
    const textured = buildBrushForStroke('round', { textureId: 'wc/custom-bristle', overrides })
    expect(textured.spacing).toBe(plain.spacing)
    expect(textured.aspect).toBe(plain.aspect)
    expect(textured.angle).toBe(plain.angle)
    expect(textured.pressureSize).toBe(plain.pressureSize)
    expect(textured.scatter).toBe(plain.scatter)
    expect(textured.capacity).toBe(plain.capacity)
    expect(textured.grain).toBe(plain.grain)
    expect(textured.wetRound).toBe(plain.wetRound)
  })

  it('a non-positive or non-finite multiplier keeps its base value', () => {
    const bristle = presetOf('bristle-round')
    const brush = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-chalk',
      overrides: { tip: 0, aspect: Number.NaN, grain: -1 },
    })
    expect(brush.spacing).toBe(bristle.spacing)
    expect(brush.aspect).toBe(bristle.aspect)
    expect(brush.grain).toBe(bristle.grain)
  })
})

// ---------------------------------------------------------------------------
// quick 261116-inu — textureRotation rides the brush in integer DEGREES
// ---------------------------------------------------------------------------

describe('textureRotation (degrees, texture-gated)', () => {
  it('carries the requested integer degrees when a registered mask resolves', () => {
    expect(registerMask('wc/custom-rotated', solidMask(19))).toBe(true)
    const brush = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-rotated',
      textureRotation: 37,
    })
    expect(brush.textureId).toBe('wc/custom-rotated')
    expect(brush.textureRotation).toBe(37)
  })

  it('defaults a textured, rotationless stroke to 0 degrees (absent is not undefined)', () => {
    expect(registerMask('wc/custom-flat', solidMask(19))).toBe(true)
    const brush = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-flat' })
    expect(brush.textureRotation).toBe(0)
  })

  it('keeps textureRotation null whenever no mask supplied the bytes', () => {
    const plain = buildBrushForStroke('round')
    expect(plain.textureRotation).toBe(null)
    const explicitNull = buildBrushForStroke('round', { textureId: null, textureRotation: 37 })
    expect(explicitNull.textureRotation).toBe(null)
    const unknown = buildBrushForStroke('round', {
      textureId: 'wc/custom-missing',
      textureRotation: 37,
    })
    expect(unknown.textureRotation).toBe(null)
  })

  it('does not fork the GPU tip cache: rotation is a uniform, not a second upload', () => {
    expect(registerMask('wc/custom-uniform', solidMask(19))).toBe(true)
    const flat = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-uniform' })
    const rotated = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-uniform',
      textureRotation: 90,
    })
    expect(brushTipCacheKey(rotated)).toBe(brushTipCacheKey(flat))
  })

  it('leaves strokeTipData byte-identical for any rotation', () => {
    expect(registerMask('wc/custom-tip-rot', solidMask(19))).toBe(true)
    const upright = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-tip-rot' })
    const turned = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-tip-rot',
      textureRotation: 120,
    })
    expect(sameBytes(turned.tipData, upright.tipData)).toBe(true)
    expect(sameBytes(strokeTipData('bristle-round', 'wc/custom-tip-rot'), upright.tipData)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// quick 261213-tpo — Tip offset: a shader-uniform field on the response brush
//
//   LAW: the offset is normalized to an integer 0..16 (everything else means
//   the shipped 1), written on the brush ONLY when it differs from 1 (the
//   shipped brush object keeps its exact pre-change key set), and it is not
//   part of the GPU tip identity — the tip bytes never change.
// ---------------------------------------------------------------------------

describe('tipOffset (quick 261213-tpo)', () => {
  it('normalizes to an integer 0..TIP_OFFSET_MAX with 1 as every fallback', () => {
    expect(normalizeTipOffset(0)).toBe(0)
    expect(normalizeTipOffset(2)).toBe(2)
    expect(normalizeTipOffset(16)).toBe(16)
    // The UAT follow-up widened the recorded domain to the u16 range so the
    // row can scale with the canvas (1920 = the 1080p width).
    expect(normalizeTipOffset(17)).toBe(17)
    expect(normalizeTipOffset(1920)).toBe(1920)
    expect(normalizeTipOffset(TIP_OFFSET_MAX)).toBe(TIP_OFFSET_MAX)
    expect(normalizeTipOffset(7.9)).toBe(7)
    expect(normalizeTipOffset(1)).toBe(1)
    // Every invalid form means the shipped law — never a throw, never 0.
    expect(normalizeTipOffset(-1)).toBe(1)
    expect(normalizeTipOffset(TIP_OFFSET_MAX + 1)).toBe(1)
    expect(normalizeTipOffset(Number.NaN)).toBe(1)
    expect(normalizeTipOffset(Number.POSITIVE_INFINITY)).toBe(1)
    expect(normalizeTipOffset(null)).toBe(1)
    expect(normalizeTipOffset(undefined)).toBe(1)
  })

  it('writes Brush.tipOffset only when the normalized value is not 1', () => {
    expect(buildBrushForStroke('bristle-round', { tipOffset: 0 }).tipOffset).toBe(0)
    expect(buildBrushForStroke('bristle-round', { tipOffset: 2 }).tipOffset).toBe(2)
    expect(buildBrushForStroke('bristle-round', { tipOffset: 16 }).tipOffset).toBe(16)
    expect(buildBrushForStroke('bristle-round', { tipOffset: 1920 }).tipOffset).toBe(1920)
    // ABSENT, never an `undefined`-as-1 residue: the shipped brush keeps its
    // exact pre-change key set and the engine never compiles offset bytes.
    const shippedForms: ReadonlyArray<Parameters<typeof buildBrushForStroke>[1]> = [
      undefined,
      null,
      {},
      { tipOffset: 1 },
      { tipOffset: -1 },
      { tipOffset: TIP_OFFSET_MAX + 1 },
      { tipOffset: Number.NaN },
    ]
    for (const options of shippedForms) {
      const brush = buildBrushForStroke('bristle-round', options)
      expect('tipOffset' in brush).toBe(false)
    }
  })

  it('carries the offset through the overrides path too', () => {
    const brush = buildBrushForStroke('bristle-round', {
      tipOffset: 4,
      overrides: { tip: 2 },
    })
    expect(brush.tipOffset).toBe(4)
    expect(brush.spacing).toBe(presetOf('bristle-round').spacing / 2)
  })

  it('does not fork the GPU tip cache or the tip bytes — a shader field only', () => {
    expect(registerMask('wc/custom-offset', solidMask(19))).toBe(true)
    const plain = buildBrushForStroke('bristle-round', { textureId: 'wc/custom-offset' })
    const stamped = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-offset',
      tipOffset: 0,
    })
    const tiled = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-offset',
      tipOffset: 2,
    })
    expect(brushTipCacheKey(stamped)).toBe(brushTipCacheKey(plain))
    expect(brushTipCacheKey(tiled)).toBe(brushTipCacheKey(plain))
    expect(sameBytes(stamped.tipData, plain.tipData)).toBe(true)
    expect(sameBytes(tiled.tipData, plain.tipData)).toBe(true)
  })

  it('isSurfaceBristleResponseId is the record gate — eight surface ids, not pen', () => {
    // The surface set is BRISTLE_RESPONSE_IDS minus the Pen 1B (the artist's
    // 2026-12-09 exclusion): the eight responses that read the offset sampler.
    const surfaceIds = [
      'bristle-round',
      'bristle-acrylic',
      'bristle-impasto-soft',
      'bristle-impasto-hard',
      'bristle-chalk',
      'bristle-fiber-soft',
      'bristle-solid',
      'bristle-solid-paint',
    ]
    for (const id of surfaceIds) expect(isSurfaceBristleResponseId(id)).toBe(true)
    // A bristle response OUTSIDE the surface routing never records the field.
    expect(isSurfaceBristleResponseId('pen')).toBe(false)
    // Non-bristle responses and unknown ids are false, never a throw.
    expect(isSurfaceBristleResponseId('round')).toBe(false)
    expect(isSurfaceBristleResponseId('flat')).toBe(false)
    expect(isSurfaceBristleResponseId('no-such-response')).toBe(false)
  })

  it('the Pressure size attach gates on the surface-bristle predicate; isSolidResponseId is retired', () => {
    const source = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'brushBridge.ts'),
      'utf8',
    )
    expect(source.includes('isSolidResponseId'), 'isSolidResponseId is retired').toBe(false)
    expect(
      (source.match(/isSurfaceBristleResponse\(base\)/g) ?? []).length,
      'the hoisted surface-bristle predicate is read once for the three attach gates (Pressure size, Photo spray default dab image, photo tips — 261229-m9x)',
    ).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// quick 261212-p1x — clone ids: `${baseId}#vN` registry entries (D-02 / D-06)
//
//   1. a REGISTERED clone stamps its own bytes and keeps its clone id
//      (its own GPU cache key)
//   2. an UNREGISTERED clone whose base registered stamps the BASE bytes
//      and carries the BASE id (byte-true cache key, never a different tip)
//   3. with neither registered, today's unknown-texture law is unchanged
//   4. the bristle-texture predicate reads the same one resolution
//   5. a study-tip clone keeps the study sampler law (id normalized to base)
// ---------------------------------------------------------------------------

describe('clone ids (quick 261212-p1x)', () => {
  const BASE_ID = 'wc/custom-clone-base'
  const BASE_MASK = solidMask(19)
  const CLONE_MASK = solidMask(180)

  it('a registered clone stamps the clone bytes and carries the clone id', () => {
    expect(registerMask(BASE_ID, BASE_MASK)).toBe(true)
    const cloneId = cloneIdFor(BASE_ID, 2)!
    expect(registerMask(cloneId, CLONE_MASK)).toBe(true)
    const clone = buildBrushForStroke('bristle-round', {
      textureId: cloneId,
      textureRotation: 37,
      tipStrokeAnchored: true,
    })
    expect(clone.textureId).toBe(cloneId)
    expect(clone.tipData === CLONE_MASK).toBe(true)
    expect(clone.textureRotation).toBe(37)
    expect(clone.tipStrokeAnchored).toBe(true)
    // Its own GPU identity: never the base's cache entry.
    expect(brushTipCacheKey(clone)).toBe(`bristle-round|${cloneId}`)
    expect(sameBytes(strokeTipData('bristle-round', cloneId), CLONE_MASK)).toBe(true)
  })

  it('an unregistered clone stamps the BASE bytes and carries the base id', () => {
    expect(registerMask(BASE_ID, BASE_MASK)).toBe(true)
    const missingCloneId = cloneIdFor(BASE_ID, 1)!
    const brush = buildBrushForStroke('bristle-round', {
      textureId: missingCloneId,
      textureRotation: 90,
      tipStrokeAnchored: true,
    })
    // D-02: same tip, no variation — the base's exact bytes…
    expect(brush.tipData === BASE_MASK).toBe(true)
    // …and the BASE id, so the GPU cache key stays byte-true (D-06).
    expect(brush.textureId).toBe(BASE_ID)
    expect(brush.textureRotation).toBe(90)
    expect(brush.tipStrokeAnchored).toBe(true)
    const base = buildBrushForStroke('bristle-round', { textureId: BASE_ID })
    expect(brushTipCacheKey(brush)).toBe(brushTipCacheKey(base))
    expect(sameBytes(strokeTipData('bristle-round', missingCloneId), BASE_MASK)).toBe(true)
  })

  it('a clone with no registered base falls back to the procedural tip', () => {
    const fallback = buildBrushForStroke('bristle-round')
    const missing = buildBrushForStroke('bristle-round', {
      textureId: cloneIdFor('wc/custom-gone', 3)!,
    })
    expect(missing.textureId).toBe(null)
    expect(missing.textureRotation).toBe(null)
    expect(missing.tipStrokeAnchored).toBe(undefined)
    expect(sameBytes(missing.tipData, fallback.tipData)).toBe(true)
  })

  it('isTexturedBristleResponse reads the same clone resolution', () => {
    const cloneId = cloneIdFor(BASE_ID, 0)!
    // Registered clone of a bristle response.
    expect(registerMask(cloneId, CLONE_MASK)).toBe(true)
    expect(isTexturedBristleResponse('bristle-round', cloneId)).toBe(true)
    // Unregistered clone whose base registered: the same mask supplies the tip.
    expect(registerMask(BASE_ID, BASE_MASK)).toBe(true)
    expect(isTexturedBristleResponse('bristle-round', cloneIdFor(BASE_ID, 2)!)).toBe(true)
    // A clone with no registered base never anchors.
    expect(isTexturedBristleResponse('bristle-round', cloneIdFor('wc/custom-gone', 0)!)).toBe(false)
    // Non-bristle responses never carry the marker.
    expect(isTexturedBristleResponse('round', cloneId)).toBe(false)
  })

  it('isStudyTipTexture normalizes a study clone to its base', () => {
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      expect(isStudyTipTexture(cloneIdFor('wc/default-bristle-solid', variant)!)).toBe(true)
    }
    expect(isStudyTipTexture(cloneIdFor('wc/default-bristle-solid-02', 1)!)).toBe(true)
    expect(isStudyTipTexture(cloneIdFor('wc/default-bristle-solid-03', 3)!)).toBe(true)
    // A non-study clone stays out of the study law.
    expect(isStudyTipTexture(cloneIdFor('wc/default-wootha-002', 0)!)).toBe(false)
    // Plain ids keep today's exact membership result.
    expect(isStudyTipTexture('wc/default-bristle-solid')).toBe(true)
    expect(isStudyTipTexture('wc/default-bristle-solidish')).toBe(false)
    expect(isStudyTipTexture(null)).toBe(false)
    expect(isStudyTipTexture(undefined)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 261229-m9x — Photo spray: optional rotation/opacity jitter fields and the
// oil-large default dab image for chip-less Photo spray strokes.
// ---------------------------------------------------------------------------

describe('normalizePhotoTips (261229-m9x)', () => {
  const BAG = { count: 5, spread: 0.5, sizeJitter: 0.4 }

  it('returns exactly three keys for a 3-field bag (absent optionals stay absent)', () => {
    const normalized = normalizePhotoTips(BAG)
    expect(normalized).toEqual(BAG)
    expect(Object.keys(normalized!).sort()).toEqual(['count', 'sizeJitter', 'spread'])
    expect('rotationJitter' in normalized!).toBe(false)
    expect('opacityJitter' in normalized!).toBe(false)
  })

  it('keeps present optional fields clamped 0..1', () => {
    expect(normalizePhotoTips({ ...BAG, rotationJitter: 0.25 })!.rotationJitter).toBe(0.25)
    expect(normalizePhotoTips({ ...BAG, rotationJitter: 0 })!.rotationJitter).toBe(0)
    expect(normalizePhotoTips({ ...BAG, rotationJitter: 1 })!.rotationJitter).toBe(1)
    expect(normalizePhotoTips({ ...BAG, rotationJitter: 1.5 })!.rotationJitter).toBe(1)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: -0.5 })!.opacityJitter).toBe(0)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: 0.75 })!.opacityJitter).toBe(0.75)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: 2 })!.opacityJitter).toBe(1)
  })

  it('a present non-finite optional member means the WHOLE bag is absent', () => {
    expect(normalizePhotoTips({ ...BAG, rotationJitter: Number.NaN })).toBe(undefined)
    expect(normalizePhotoTips({ ...BAG, rotationJitter: Number.POSITIVE_INFINITY })).toBe(undefined)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: Number.NaN })).toBe(undefined)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: Number.NEGATIVE_INFINITY })).toBe(undefined)
    expect(normalizePhotoTips({ ...BAG, rotationJitter: '0.5' as unknown as number })).toBe(undefined)
    expect(normalizePhotoTips({ ...BAG, opacityJitter: null as unknown as number })).toBe(undefined)
  })

  it('never invents the absent optional key beside a present one', () => {
    const rotationOnly = normalizePhotoTips({ ...BAG, rotationJitter: 0.5 })
    expect(Object.keys(rotationOnly!).sort()).toEqual([
      'count',
      'rotationJitter',
      'sizeJitter',
      'spread',
    ])
    expect('opacityJitter' in rotationOnly!).toBe(false)
    const opacityOnly = normalizePhotoTips({ ...BAG, opacityJitter: 0.5 })
    expect(Object.keys(opacityOnly!).sort()).toEqual([
      'count',
      'opacityJitter',
      'sizeJitter',
      'spread',
    ])
    expect('rotationJitter' in opacityOnly!).toBe(false)
  })
})

describe('Photo spray default dab image (261229-m9x)', () => {
  const BAG = { count: 5, spread: 0.5, sizeJitter: 0.4 }
  const DEFAULT_MASK = solidMask(23)

  it('stamps the registered oil-large mask when a bag-bearing surface stroke has no chip', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const brush = buildBrushForStroke('bristle-round', { photoTips: BAG })
    expect(brush.tipData === DEFAULT_MASK).toBe(true)
    expect(brush.textureId).toBe(PHOTO_SPRAY_DEFAULT_TEXTURE_ID)
    expect(brush.textureRotation).toBe(0)
    expect(brush.photoTips).toEqual(BAG)
    expect(Object.keys(brush.photoTips!).sort()).toEqual(['count', 'sizeJitter', 'spread'])
    // The catalog path passes no photoTips, so strokeTipData stays procedural.
    expect(strokeTipData('bristle-round') === DEFAULT_MASK).toBe(false)
  })

  it('treats an empty-string texture as no chip', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const brush = buildBrushForStroke('bristle-round', { textureId: '', photoTips: BAG })
    expect(brush.tipData === DEFAULT_MASK).toBe(true)
    expect(brush.textureId).toBe(PHOTO_SPRAY_DEFAULT_TEXTURE_ID)
  })

  it('an explicit chip wins over the default', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const chipMask = solidMask(180)
    expect(registerMask('wc/custom-chip', chipMask)).toBe(true)
    const brush = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-chip',
      photoTips: BAG,
    })
    expect(brush.tipData === chipMask).toBe(true)
    expect(brush.textureId).toBe('wc/custom-chip')
    expect(brush.photoTips).toEqual(BAG)
  })

  it('no bag -> no default (neutral path byte-identical)', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const plain = buildBrushForStroke('bristle-round')
    const explicitNull = buildBrushForStroke('bristle-round', { textureId: null })
    expect(plain.textureId).toBe(null)
    expect(plain.tipData === DEFAULT_MASK).toBe(false)
    expect(sameBytes(explicitNull.tipData, plain.tipData)).toBe(true)
  })

  it('bristle responses attach the bag but never the default mask (quick 261230-suy)', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const round = buildBrushForStroke('round', { photoTips: BAG })
    // The dab brush (quick 261230-jsj): the bag rides the eleven watercolor
    // responses too — but the oil-large default dab image stays surface-only.
    expect(round.photoTips).toEqual(BAG)
    expect(round.textureId).toBe(null)
    expect(round.tipData === DEFAULT_MASK).toBe(false)
    const sponge = buildBrushForStroke('sponge', { photoTips: BAG })
    expect(sponge.photoTips).toEqual(BAG)
    expect(sponge.textureId).toBe(null)
    expect(sponge.tipData === DEFAULT_MASK).toBe(false)
    // quick 261230-suy: Pen 1B joins the attach gate through the nine-bristle
    // predicate; the default dab image + solidPressureSize stay surface-only.
    const pen = buildBrushForStroke('pen', { photoTips: BAG })
    expect(pen.photoTips).toEqual(BAG)
    expect(pen.textureId).toBe(null)
    expect(pen.tipData === DEFAULT_MASK).toBe(false)
  })

  it('unregistered default mask falls back to the procedural tip (no crash)', () => {
    const procedural = buildBrushForStroke('bristle-round')
    const brush = buildBrushForStroke('bristle-round', { photoTips: BAG })
    expect(brush.textureId).toBe(null)
    expect(sameBytes(brush.tipData, procedural.tipData)).toBe(true)
    expect(brush.photoTips).toEqual(BAG)
  })

  it('a bag-bearing stroke with an unknown explicit chip gets no default either', () => {
    expect(registerMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID, DEFAULT_MASK)).toBe(true)
    const brush = buildBrushForStroke('bristle-round', {
      textureId: 'wc/custom-missing',
      photoTips: BAG,
    })
    expect(brush.textureId).toBe(null)
    expect(brush.tipData === DEFAULT_MASK).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 261230-jsj — the Dab brush response predicates (the 8 Medium surface
// responses on tool 'brush' + the 11 watercolor-group responses on tool
// 'watercolor'; Pen 1B, Blend, Water and Lift stay out).
// ---------------------------------------------------------------------------

describe('isWatercolorResponseId (quick 261230-jsj)', () => {
  const WATERCOLOR_IDS = [
    'round',
    'detail',
    'rigger',
    'flat',
    'hake',
    'filbert',
    'mop',
    'sponge',
    'spatter',
    'sumi',
    'dagger',
  ]
  const SURFACE_IDS = [
    'bristle-round',
    'bristle-acrylic',
    'bristle-impasto-soft',
    'bristle-impasto-hard',
    'bristle-chalk',
    'bristle-fiber-soft',
    'bristle-solid',
    'bristle-solid-paint',
  ]

  it('is true for the eleven watercolor-group responses', () => {
    for (const id of WATERCOLOR_IDS) expect(isWatercolorResponseId(id), id).toBe(true)
  })

  it('is false for the eight surface responses and pen', () => {
    for (const id of SURFACE_IDS) expect(isWatercolorResponseId(id), id).toBe(false)
    expect(isWatercolorResponseId('pen')).toBe(false)
  })

  it('falls back to round (presetFor) for an unknown id — the same response the brush builds', () => {
    // The documented accepted loss (brushBridge.ts presetFor): an unknown id
    // resolves to 'round', a watercolor preset, so its verdict equals round's.
    expect(isWatercolorResponseId('no-such-response')).toBe(isWatercolorResponseId('round'))
    expect(isWatercolorResponseId('no-such-response')).toBe(true)
  })
})

describe('isDabBrushResponseId (quick 261230-jsj)', () => {
  it('is true for Medium bristle responses on the Medium tool and watercolor responses on the Watercolor tool', () => {
    expect(isDabBrushResponseId('bristle-round', 'brush')).toBe(true)
    expect(isDabBrushResponseId('bristle-solid', 'brush')).toBe(true)
    // quick 261230-suy: Pen 1B joins the Medium dab set (the nine bristle responses).
    expect(isDabBrushResponseId('pen', 'brush')).toBe(true)
    expect(isDabBrushResponseId('round', 'watercolor')).toBe(true)
    expect(isDabBrushResponseId('sponge', 'watercolor')).toBe(true)
  })

  it('is false for cross-family pairs', () => {
    expect(isDabBrushResponseId('round', 'brush')).toBe(false)
    expect(isDabBrushResponseId('bristle-round', 'watercolor')).toBe(false)
    expect(isDabBrushResponseId('pen', 'watercolor')).toBe(false)
  })

  it('fails closed for every other tool', () => {
    for (const tool of ['blender', 'water', 'lift', 'photoPrint', '']) {
      expect(isDabBrushResponseId('round', tool), tool).toBe(false)
      expect(isDabBrushResponseId('bristle-round', tool), tool).toBe(false)
    }
  })
})

// ---------------------------------------------------------------------------
// quick 261230-suy — the nine-bristle predicate: the 8 Medium surface
// responses + Pen 1B. One predicate for the photoTips attach gate, the three
// spray gates and the dab-brush gate; the surface gates stay the 8.
// ---------------------------------------------------------------------------

describe('isBristleResponseId (quick 261230-suy)', () => {
  const WATERCOLOR_IDS = [
    'round',
    'detail',
    'rigger',
    'flat',
    'hake',
    'filbert',
    'mop',
    'sponge',
    'spatter',
    'sumi',
    'dagger',
  ]
  const SURFACE_IDS = [
    'bristle-round',
    'bristle-acrylic',
    'bristle-impasto-soft',
    'bristle-impasto-hard',
    'bristle-chalk',
    'bristle-fiber-soft',
    'bristle-solid',
    'bristle-solid-paint',
  ]

  it('is true for the eight surface responses and Pen 1B', () => {
    for (const id of SURFACE_IDS) expect(isBristleResponseId(id), id).toBe(true)
    expect(isBristleResponseId('pen')).toBe(true)
  })

  it('is false for the eleven watercolor responses and non-response ids', () => {
    for (const id of WATERCOLOR_IDS) expect(isBristleResponseId(id), id).toBe(false)
    for (const id of ['blender', 'lift', '', 'nope']) {
      expect(isBristleResponseId(id), `id=${id}`).toBe(false)
    }
    // The surface predicate stays the eight surface responses — Pen 1B is not surface.
    expect(isSurfaceBristleResponseId('pen')).toBe(false)
  })
})

describe('playground root exports (quick 261230-jsj)', () => {
  it('re-exports WATERCOLOR_RESPONSE_IDS, isWatercolorResponseId, isDabBrushResponseId and isBristleResponseId', () => {
    const indexSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'index.ts'),
      'utf8',
    )
    expect(indexSource.includes('WATERCOLOR_RESPONSE_IDS,')).toBe(true)
    expect(indexSource.includes('isWatercolorResponseId,')).toBe(true)
    expect(indexSource.includes('isDabBrushResponseId,')).toBe(true)
    expect(indexSource.includes('isBristleResponseId,')).toBe(true)
    // isWatercolorResponse stays module-internal (mirrors isSurfaceBristleResponse).
    expect(indexSource.includes('isWatercolorResponse,')).toBe(false)
  })
})
