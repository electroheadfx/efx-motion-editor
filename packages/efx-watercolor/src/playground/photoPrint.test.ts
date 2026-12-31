// ============================================================
//  Photo print — the reveal stroke law (quick 261228-fmr + 261228-jgk +
//  261228-moi).
//
//  While the Studio's photo-reveal mode is ON the recorded tool is
//  'photoPrint' and the engine dab deposits the frame's photo-base pixel
//  (uPrintA / uPrintB, the setPhotoBase pair) through the shipped Medium
//  tip shape, pressure dynamics and relief, with a continuous alpha
//  (g.shape * printPress(uEdgePress) * presence gate — quick 261228-moi:
//  the full-reach AUTHORED pressure curve
//  printPress(p) = clamp01(p / PRINT_PRESS_FULL)^PRINT_PRESS_POW, never
//  the gather's contact uPressure which Medium pins at 1). No photo pixel,
//  no placement or a non-surface response deposits nothing — no Blend
//  fallback, no crash.
//
//  Family: source-scan on the existing setup (vitest has no WebGL2) — the
//  shader derivation pins, the Engine wiring pins, the payload / adapter /
//  CPU-oracle tool pins and the NEUTRAL-gather byte identity.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { StudioStroke } from '@efxlab/efx-paint-host/animation'
import {
  BRISTLE_GATHER,
  BRISTLE_GATHER_NEUTRAL,
  BRISTLE_GATHER_SURFACE,
  BRISTLE_GATHER_SURFACE_CORNER,
  BRISTLE_GATHER_SURFACE_OFFSET,
  BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
  BRISTLE_PRINT_GATHER,
  BRISTLE_PRINT_GATHER_CORNER,
  BRISTLE_PRINT_GATHER_NEUTRAL,
  BRISTLE_PRINT_GATHER_OFFSET,
  BRISTLE_PRINT_GATHER_OFFSET_CORNER,
  BRISTLE_PRINT_UNIFORMS,
  bristleCoverFS,
  bristleCoverLayerFS,
  bristleCoverLayerPrintCornerFS,
  bristleCoverLayerPrintFS,
  bristleCoverLayerPrintNeutralFS,
  bristleCoverLayerPrintOffsetCornerFS,
  bristleCoverLayerPrintOffsetFS,
  bristleCoverPrintCornerFS,
  bristleCoverPrintFS,
  bristleCoverPrintNeutralFS,
  bristleCoverPrintOffsetCornerFS,
  bristleCoverPrintOffsetFS,
  bristleDepositFS,
  bristleDepositPrintCornerFS,
  bristleDepositPrintFS,
  bristleDepositPrintNeutralFS,
  bristleDepositPrintOffsetCornerFS,
  bristleDepositPrintOffsetFS,
  bristleMarkerFS,
  bristleMarkerPrintCornerFS,
  bristleMarkerPrintFS,
  bristleMarkerPrintNeutralFS,
  bristleMarkerPrintOffsetCornerFS,
  bristleMarkerPrintOffsetFS,
  coverDepositFS,
  coverDepositPhotoFS,
  stampFS,
} from './shaders'
import { BRUSH_PRESETS, brushGroupOf, isBristleResponse, isSurfaceBristleResponse } from './brushes'
import {
  AQUARELLE_TOOLS,
  isAquarellePaintTool,
  toStudioStroke,
  type AquarelleStroke,
  type AquarelleStrokePayload,
  type AquarelleTool,
} from '../payload/toStudioStroke'
import { parse, serialize } from '../payload/codec'
import { engineToolForAquarelleTool } from '../adapter/engineAdapter'
import { ENGINE_TOOLS, stampTool } from '../engine/deposit'
import { createSheet, totalPigment, wetPixelCount, type FluidSheet } from '../engine/fluid'
import { PRINT_PRESS_FULL, PRINT_PRESS_POW, printPress } from './toothGate'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

/** Slice a source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/**
 * Replicates shaders.ts's module-private glslFloat (quick 261228-moi) — not
 * exported, so the test carries the one-line twin to format the shared
 * PRINT_PRESS_FULL constant exactly as the GLSL twin emits it.
 */
const glslFloat = (value: number): string => (Number.isInteger(value) ? `${value}.0` : String(value))

/** FNV-1a over UTF-16 code units — the byte-identity digest used here. */
function fnv1a(str: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/** Count of pixels carrying any pigment (mirrors fluid.test.ts). */
function countPigmented(sheet: FluidSheet): number {
  let n = 0
  for (let i = 0; i < sheet.mobile.length; i++) {
    if ((sheet.mobile[i] ?? 0) + (sheet.fixed[i] ?? 0) > 1e-6) n++
  }
  return n
}

// The print derivation literals (the shipped consumer -> print consumer).
// 2026-12-29 (photo opacity = brush opacity): PRINT_ALPHA carries uPrintOpacity.
const PRINT_ALPHA =
  'float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * uPrintOpacity * step(1.0 / 255.0, texture(uPrintB, vUv).a);'
const SHIPPED_ALPHA = 'float a = clamp(g.coverage, 0.0, 1.0);'
const SHIPPED_COLOR = 'vec4 cA = g.cA;\n  vec3 cB = g.cB;'
const PRINT_COLOR = 'vec4 cA = texture(uPrintA, vUv);\n  vec3 cB = texture(uPrintB, vUv).rgb;'
const SHIPPED_TARGET = 'float target = a * uCoverTarget * g.alpha;'
const PRINT_TARGET = 'float target = a;'

function deriveDepositPrint(base: string, gather: string): string {
  return base
    .replace(BRISTLE_GATHER, () => gather)
    .replace(SHIPPED_ALPHA, () => PRINT_ALPHA)
    .replace(SHIPPED_COLOR, () => PRINT_COLOR)
}

function deriveCoverPrint(base: string, gather: string): string {
  return base
    .replace(BRISTLE_GATHER, () => gather)
    .replace(SHIPPED_ALPHA, () => PRINT_ALPHA)
    .replace(SHIPPED_TARGET, () => PRINT_TARGET)
}

// ---------------------------------------------------------------------------
// 1. The print gathers + the NEUTRAL byte identity
// ---------------------------------------------------------------------------

describe('photo-print gathers (quick 261228-fmr)', () => {
  it('the extended gather carries the continuous shape field; the NEUTRAL gather stays byte-identical', () => {
    const struct = sliceBetween(BRISTLE_GATHER, 'struct Gathered {', '};')
    expect(struct).toContain('float shape;')
    expect(BRISTLE_GATHER).toContain('g.shape = 0.0;')
    const coverLine = '  float coverage = body * (0.3 + 0.7 * uPressure) * dryEdge * alongFade * trailSupport;\n'
    const coverAt = BRISTLE_GATHER.indexOf(coverLine)
    expect(coverAt, 'shipped coverage line').toBeGreaterThanOrEqual(0)
    expect(BRISTLE_GATHER.slice(coverAt + coverLine.length)).toMatch(
      /^  g\.shape = clamp\(body \* dryEdge \* alongFade \* trailSupport, 0\.0, 1\.0\);\n/,
    )
    expect(BRISTLE_GATHER).toContain('if (uTipMix > 0.0) g.shape *= tipMask(uv);')
    // The NEUTRAL gather is literally the pre-change source — no shape field.
    expect(BRISTLE_GATHER_NEUTRAL).not.toContain('float shape;')
    expect(BRISTLE_GATHER_NEUTRAL).not.toContain('g.shape')
    expect(BRISTLE_GATHER_NEUTRAL.length).toBe(37060)
    expect(fnv1a(BRISTLE_GATHER_NEUTRAL)).toBe('4d88411b')
  })

  it('declares uPrintA/uPrintB + uEdgePress + uPrintOpacity and the printPress twin, composing each print gather as its surface gather + the print uniforms', () => {
    expect(BRISTLE_PRINT_UNIFORMS).toBe(
      'uniform sampler2D uPrintA;\nuniform sampler2D uPrintB;\nuniform float uEdgePress;\nuniform float uPrintOpacity;\n' +
        'const float PRINT_PRESS_POW = 2.0;\n' +
        `const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};\n` +
        'float printPress(float p){\n  return pow(clamp(p / PRINT_PRESS_FULL, 0.0, 1.0), PRINT_PRESS_POW);\n}\n',
    )
    expect(BRISTLE_PRINT_UNIFORMS).toContain('uniform float uEdgePress;')
    expect(BRISTLE_PRINT_UNIFORMS).toContain('uniform float uPrintOpacity;')
    expect(BRISTLE_PRINT_UNIFORMS).toContain('float printPress(float p){')
    expect(BRISTLE_PRINT_UNIFORMS).toContain(`const float PRINT_PRESS_POW = ${PRINT_PRESS_POW}.0;`)
    expect(PRINT_PRESS_FULL).toBe(0.8)
    expect(glslFloat(PRINT_PRESS_FULL)).toBe('0.8')
    expect(BRISTLE_PRINT_UNIFORMS).toContain(`const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};`)
    expect(BRISTLE_PRINT_UNIFORMS).toContain('return pow(clamp(p / PRINT_PRESS_FULL, 0.0, 1.0), PRINT_PRESS_POW);')
    expect(BRISTLE_PRINT_GATHER).toBe(BRISTLE_GATHER_SURFACE + BRISTLE_PRINT_UNIFORMS)
    expect(BRISTLE_PRINT_GATHER_CORNER).toBe(BRISTLE_GATHER_SURFACE_CORNER + BRISTLE_PRINT_UNIFORMS)
    expect(BRISTLE_PRINT_GATHER_OFFSET).toBe(BRISTLE_GATHER_SURFACE_OFFSET + BRISTLE_PRINT_UNIFORMS)
    expect(BRISTLE_PRINT_GATHER_OFFSET_CORNER).toBe(
      BRISTLE_GATHER_SURFACE_OFFSET_CORNER + BRISTLE_PRINT_UNIFORMS,
    )
  })

  it('the shipped surface gathers keep the shipped coverage literal', () => {
    for (const gather of [
      BRISTLE_GATHER,
      BRISTLE_GATHER_SURFACE,
      BRISTLE_GATHER_SURFACE_CORNER,
      BRISTLE_GATHER_SURFACE_OFFSET,
      BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
    ]) {
      expect(gather).toContain(
        'float coverage = body * (0.3 + 0.7 * uPressure) * dryEdge * alongFade * trailSupport;',
      )
      expect(gather).toContain('g.coverage = inked * featherFade;')
      expect(gather).toContain('if (uTipMix > 0.0) g.coverage *= tipMask(uv);')
    }
  })
})

// ---------------------------------------------------------------------------
// 2. The 12 print consumer shaders
// ---------------------------------------------------------------------------

describe('photo-print consumer shaders', () => {
  const depositCases = [
    ['bristleDepositPrintFS', bristleDepositPrintFS, BRISTLE_PRINT_GATHER],
    ['bristleDepositPrintCornerFS', bristleDepositPrintCornerFS, BRISTLE_PRINT_GATHER_CORNER],
    ['bristleDepositPrintOffsetFS', bristleDepositPrintOffsetFS, BRISTLE_PRINT_GATHER_OFFSET],
    ['bristleDepositPrintOffsetCornerFS', bristleDepositPrintOffsetCornerFS, BRISTLE_PRINT_GATHER_OFFSET_CORNER],
  ] as const
  const coverCases = [
    ['bristleCoverPrintFS', bristleCoverPrintFS, BRISTLE_PRINT_GATHER],
    ['bristleCoverPrintCornerFS', bristleCoverPrintCornerFS, BRISTLE_PRINT_GATHER_CORNER],
    ['bristleCoverPrintOffsetFS', bristleCoverPrintOffsetFS, BRISTLE_PRINT_GATHER_OFFSET],
    ['bristleCoverPrintOffsetCornerFS', bristleCoverPrintOffsetCornerFS, BRISTLE_PRINT_GATHER_OFFSET_CORNER],
  ] as const
  const coverLayerCases = [
    ['bristleCoverLayerPrintFS', bristleCoverLayerPrintFS, BRISTLE_PRINT_GATHER],
    ['bristleCoverLayerPrintCornerFS', bristleCoverLayerPrintCornerFS, BRISTLE_PRINT_GATHER_CORNER],
    ['bristleCoverLayerPrintOffsetFS', bristleCoverLayerPrintOffsetFS, BRISTLE_PRINT_GATHER_OFFSET],
    ['bristleCoverLayerPrintOffsetCornerFS', bristleCoverLayerPrintOffsetCornerFS, BRISTLE_PRINT_GATHER_OFFSET_CORNER],
  ] as const

  it('the four deposit print consumers carry the print alpha, photo colour and print gather', () => {
    for (const [name, src, gather] of depositCases) {
      expect(src, name).toBe(deriveDepositPrint(bristleDepositFS, gather))
      expect(src, name).toContain(PRINT_ALPHA)
      expect(src, name).toContain(gather)
      expect(src, name).toContain('vec4 cA = texture(uPrintA, vUv);')
      expect(src, name).toContain('vec3 cB = texture(uPrintB, vUv).rgb;')
      expect(src, name).not.toContain('vec4 cA = g.cA;')
    }
  })

  it('the cover and coverLayer print consumers write target = a directly (no uCoverTarget gate)', () => {
    for (const [name, src, gather] of coverCases) {
      expect(src, name).toBe(deriveCoverPrint(bristleCoverFS, gather))
      expect(src, name).toContain(PRINT_ALPHA)
      expect(src, name).toContain(gather)
      expect(src, name).toContain(PRINT_TARGET)
      expect(src, name).not.toContain('a * uCoverTarget * g.alpha')
      expect(src, name).toContain('o0 = vec4(target, 0.0, 0.0, a);')
    }
    for (const [name, src, gather] of coverLayerCases) {
      expect(src, name).toBe(deriveCoverPrint(bristleCoverLayerFS, gather))
      expect(src, name).toContain(PRINT_ALPHA)
      expect(src, name).toContain(gather)
      expect(src, name).toContain(PRINT_TARGET)
      expect(src, name).not.toContain('a * uCoverTarget * g.alpha')
      expect(src, name).toContain('o0 = vec4(target, uReplaceW * target, 0.0, a);')
    }
  })

  it('every print consumer carries printPress(uEdgePress) and declares uEdgePress — never uPressure in the print alpha', () => {
    for (const [name, src] of [...depositCases, ...coverCases, ...coverLayerCases]) {
      expect(src, name).toContain('printPress(uEdgePress)')
      expect(src, name).toContain('uniform float uEdgePress;')
      expect(src, name).toContain('float printPress(float p){')
      expect(src, name).not.toContain('clamp(uPressure, 0.0, 1.0)')
    }
  })

  it('the shipped consumers keep their coverage-alpha and colour/target literals', () => {
    expect(bristleDepositFS).toContain(SHIPPED_ALPHA)
    expect(bristleDepositFS).toContain(SHIPPED_COLOR)
    expect(bristleCoverFS).toContain(SHIPPED_ALPHA)
    expect(bristleCoverFS).toContain(SHIPPED_TARGET)
    expect(bristleCoverLayerFS).toContain(SHIPPED_ALPHA)
    expect(bristleCoverLayerFS).toContain(SHIPPED_TARGET)
    // And every shipped consumer still embeds the shipped gather.
    for (const shipped of [bristleDepositFS, bristleCoverFS, bristleCoverLayerFS]) {
      expect(shipped).toContain(BRISTLE_GATHER)
    }
  })

  it('no shaders.ts text matches /blender/i', () => {
    expect(SHADERS_SOURCE).not.toMatch(/blender/i)
  })
})

// ---------------------------------------------------------------------------
// 2b. The four print marker variants (quick 261228-moi) — the honest layer
//     fallback arm
// ---------------------------------------------------------------------------

describe('photo-print marker variants (quick 261228-moi)', () => {
  const markerCases = [
    ['bristleMarkerPrintFS', bristleMarkerPrintFS, BRISTLE_PRINT_GATHER],
    ['bristleMarkerPrintCornerFS', bristleMarkerPrintCornerFS, BRISTLE_PRINT_GATHER_CORNER],
    ['bristleMarkerPrintOffsetFS', bristleMarkerPrintOffsetFS, BRISTLE_PRINT_GATHER_OFFSET],
    ['bristleMarkerPrintOffsetCornerFS', bristleMarkerPrintOffsetCornerFS, BRISTLE_PRINT_GATHER_OFFSET_CORNER],
  ] as const
  const MARKER_BODY =
    'Gathered g = gatherBristle(vUv);\n  float a = clamp(g.coverage, 0.0, 1.0);\n  if (a <= 1e-3) discard;\n  o0 = vec4(g.alpha, uMarkerGain * g.alpha, uMarkerBurial * g.alpha, g.alpha);'

  it('each variant is bristleMarkerFS with ONLY the gather swapped for the matching print gather', () => {
    for (const [name, src, gather] of markerCases) {
      expect(src, name).toBe(bristleMarkerFS.replace(BRISTLE_GATHER, () => gather))
      expect(src, name).toContain(gather)
      expect(src, name).toContain('uniform sampler2D uPrintA;')
      expect(src, name).toContain('uniform sampler2D uPrintB;')
      expect(src, name).toContain('uniform float uEdgePress;')
      expect(src, name).toContain('float printPress(float p){')
    }
  })

  it('keeps the marker body byte-identical — coverage discard + four-lane output, never a printPress factor', () => {
    const bodyOf = (src: string) => src.slice(src.indexOf('layout(location=0) out vec4 o0;'))
    const shippedBody = bodyOf(bristleMarkerFS)
    for (const [name, src] of markerCases) {
      expect(bodyOf(src), name).toBe(shippedBody)
      expect(src, name).toContain(MARKER_BODY)
      expect(src, name).toContain('Gathered g = gatherBristle(vUv);')
      expect(src, name).not.toContain('printPress(uEdgePress)')
      expect(src, name).not.toContain(PRINT_ALPHA)
      expect(src, name).not.toContain('texture(uPrintA, vUv)')
    }
  })
})

// ---------------------------------------------------------------------------
// 2c. The watercolor print variant (quick 261228-moi) — coverDepositPhotoFS,
//     the Watercolor reveal's photo deposit shader. The Body-0 additive stamp
//     (stampPhotoFS) was removed in quick 261228-obg.
// ---------------------------------------------------------------------------

describe('photo-print watercolor deposit variants (quick 261228-moi + 261228-obg)', () => {
  const COVER_PHOTO_UNIFORMS = 'uniform float uAmount, uDensity;\nvoid main(){'
  const COVER_PHOTO_UNIFORMS_PHOTO =
    'uniform float uAmount, uDensity;\nuniform sampler2D uPrintA;\nuniform sampler2D uPrintB;\nvoid main(){'
  const COVER_PHOTO_OUTPUT = '  o0 = uColor0 * a;\n  o1 = vec4(uColor1.rgb * a, uColor1.a * m);'
  const COVER_PHOTO_OUTPUT_PHOTO =
    '  float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);\n' +
    '  o0 = texture(uPrintA, vUv) * (a * photoPresence);\n' +
    '  o1 = vec4(texture(uPrintB, vUv).rgb * (a * photoPresence), 0.0);'

  it('the additive Body-0 stamp is removed — stampPhotoFS / STAMP_PHOTO_* are gone, stampFS stays the pigment path', () => {
    expect(SHADERS_SOURCE).not.toContain('stampPhotoFS')
    expect(SHADERS_SOURCE).not.toContain('STAMP_PHOTO_')
    // The shipped stampFS stays the pigment path.
    expect(stampFS).toContain('o0 = uColor0 * f;')
    expect(stampFS).toContain('o1 = uColor1 * f;')
    expect(stampFS).not.toContain('uPrintA')
  })

  it('coverDepositPhotoFS is coverDepositFS with ONLY the print sampler pair and photo output substituted', () => {
    const derived = coverDepositFS
      .replace(COVER_PHOTO_UNIFORMS, () => COVER_PHOTO_UNIFORMS_PHOTO)
      .replace(COVER_PHOTO_OUTPUT, () => COVER_PHOTO_OUTPUT_PHOTO)
    expect(coverDepositPhotoFS).toBe(derived)
    expect(coverDepositPhotoFS).toContain('uniform sampler2D uPrintA;')
    expect(coverDepositPhotoFS).toContain('uniform sampler2D uPrintB;')
    expect(coverDepositPhotoFS).toContain('float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);')
    expect(coverDepositPhotoFS).toContain('float a = uAmount * (1.0 - exp(-uDensity * m));')
    expect(coverDepositPhotoFS).toContain('o0 = texture(uPrintA, vUv) * (a * photoPresence);')
    expect(coverDepositPhotoFS).toContain('o1 = vec4(texture(uPrintB, vUv).rgb * (a * photoPresence), 0.0);')
    // The 4th lane of o1 is zero (the photo carries no scattering).
    expect(coverDepositPhotoFS).not.toMatch(/o1 = vec4\(texture\(uPrintB, vUv\)\.rgb \* \(a \* photoPresence\), [^0]/)
    expect(coverDepositPhotoFS).not.toContain('printPress')
    expect(coverDepositPhotoFS).not.toContain('uEdgePress')
    expect(coverDepositPhotoFS).not.toContain('uPressure')
    // The shipped coverDepositFS stays the pigment path.
    expect(coverDepositFS).toContain('o0 = uColor0 * a;')
    expect(coverDepositFS).toContain('o1 = vec4(uColor1.rgb * a, uColor1.a * m);')
    expect(coverDepositFS).not.toContain('uPrintA')
  })
})

// ---------------------------------------------------------------------------
// 3. Engine wiring — the photoPrint tool, guard, gates, channel, binds
// ---------------------------------------------------------------------------

const PRINT_GUARD =
  "if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;"
const BLEND_GUARD =
  'if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;'
const PRINT_BRANCH =
  "if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherProgram(which);"
const NEUTRAL_PRINT_BRANCH =
  "if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherNeutralProgram(which);"
const WET_LINE =
  'if (wet > 0) this.brushWet(tip.x, tip.y, tip.r * (1 + 0.12 * b.wetRound), tip.angle, wet, b.wetRound, dryness, grainThr);'
const SPLAT_LINE =
  'if (moving && b.water > 0 && !blend) this.splatVelocity(x, y, r * 1.2, vx, vy, (15 + P.flow * 95) * 0.25 * b.flow);'
const SNAPSHOT_LINE =
  'if (this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0) this.bristleSnapshot(rect);'

describe('photo-print Engine wiring', () => {
  it('adds the photoPrint Tool member and its STROKE_LABEL', () => {
    expect(ENGINE_SOURCE).toContain("export type Tool = 'brush' | 'water' | 'blender' | 'lift' | 'photoPrint';")
    expect(ENGINE_SOURCE).toContain(
      "const STROKE_LABEL: Record<Tool, string> = { brush: 'Brush stroke', water: 'Water', blender: 'Blend', lift: 'Lift', photoPrint: 'Photo print' };",
    )
  })

  it('declares dabPhotoPrint beside dabBlend and snapshots it after the dabBlend snapshot', () => {
    expect(ENGINE_SOURCE).toContain('private dabPhotoPrint = false;')
    const decl = sliceBetween(ENGINE_SOURCE, 'private dabTiltY = 0;', 'private g: GL;')
    expect(decl).toContain('private dabBlend = false;')
    expect(decl).toContain('private dabPhotoPrint = false;')
    const head = sliceBetween(ENGINE_SOURCE, 'private stamp(', "case 'blender':")
    const dabAt = head.indexOf("this.dabBlend = s.tool === 'blender';")
    const printAt = head.indexOf("this.dabPhotoPrint = s.tool === 'photoPrint';")
    expect(dabAt).toBeGreaterThanOrEqual(0)
    expect(printAt).toBeGreaterThan(dabAt)
  })

  it("lays case 'photoPrint' above case 'blender' and runs the print guard before the Blend guard", () => {
    expect(ENGINE_SOURCE).toContain("case 'photoPrint':\n      case 'blender':\n      case 'brush': {")
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    const blendAt = brushCase.indexOf("const blend = s.tool === 'blender';")
    const guardAt = brushCase.indexOf(PRINT_GUARD)
    const blendGuardAt = brushCase.indexOf(BLEND_GUARD)
    const smoothAt = brushCase.indexOf('if (s.smoothRelief) {')
    expect(blendAt, 'const blend line').toBeGreaterThanOrEqual(0)
    expect(guardAt, 'print guard').toBeGreaterThan(blendAt)
    expect(blendGuardAt, 'Blend guard').toBeGreaterThan(guardAt)
    expect(smoothAt, 'the smoothRelief branch stays after the Blend guard').toBeGreaterThan(blendGuardAt)
  })

  it('widens only the print-eligible gates to include photoPrint', () => {
    expect(ENGINE_SOURCE).toContain(
      "return !!b && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(b) && isSurfaceBristleResponse(b) && (b.tipOffset ?? 1) === 0;",
    )
    expect(
      (
        ENGINE_SOURCE.match(
          /const bristleStroke = \(s\.tool === 'brush' \|\| s\.tool === 'blender' \|\| s\.tool === 'photoPrint'\) && isBristleResponse\(this\.brush\);/g,
        ) ?? []
      ).length,
      'processInput and trace widen the tool clause',
    ).toBe(2)
    expect(ENGINE_SOURCE).toContain(
      "if (s.tool !== 'brush' && s.tool !== 'blender' && s.tool !== 'photoPrint') return;",
    )
    const radius = sliceBetween(ENGINE_SOURCE, 'private radius(', 'private brushRadius(')
    expect(radius).toContain("case 'photoPrint': return this.brushRadius(pr, speed, widthFactor);")
    expect(radius).toContain(
      "case 'blender': return this.brushRadius(pr, speed, widthFactor) * blendSpread(this.params.dilution);",
    )
    const spacing = sliceBetween(ENGINE_SOURCE, 'private spacingFrac(', 'private stamp(')
    expect(spacing).toContain(
      "const frac = tool === 'brush' || tool === 'water' || tool === 'blender' || tool === 'photoPrint' ? b.spacing * Math.sqrt(b.aspect) : 0.5;",
    )
    expect(spacing).toContain(
      "return tool === 'brush' || tool === 'blender' || tool === 'photoPrint' ? frac / this.samplingScale() : frac;",
    )
  })

  it('admits photoPrint into layerStrokeActive under the shipped gate; shaped and smoothRelief stay brush-only', () => {
    const layerGate = sliceBetween(ENGINE_SOURCE, 'private layerStrokeActive(', 'private ensureLayer(')
    expect(layerGate).toContain(
      "return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);",
    )
    expect(layerGate).toContain(
      "&& (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);",
    )
    expect(ENGINE_SOURCE).toContain("const smoothRelief = e.shiftKey && tool === 'brush';")
    expect(ENGINE_SOURCE).toContain("const shaped = tool === 'brush' || tool === 'water';")
    expect(ENGINE_SOURCE).not.toContain(
      "const shaped = tool === 'brush' || tool === 'water' || tool === 'photoPrint';",
    )
    expect(ENGINE_SOURCE).not.toContain("const smoothRelief = e.shiftKey && tool === 'brush' || tool === 'photoPrint';")
  })

  it('wraps the wet, dilute, splat and snapshot consumers out of a print dab; bristleInk gets scatter 0', () => {
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    const wetAt = brushCase.indexOf(WET_LINE)
    expect(wetAt).toBeGreaterThanOrEqual(0)
    expect(brushCase.slice(Math.max(0, wetAt - 80), wetAt)).toContain('if (!this.dabPhotoPrint || photoFluid) {')
    const splatAt = brushCase.indexOf(SPLAT_LINE)
    expect(splatAt).toBeGreaterThanOrEqual(0)
    expect(brushCase.slice(Math.max(0, splatAt - 80), splatAt)).toContain('if (!this.dabPhotoPrint || photoFluid) {')
    expect(brushCase).toContain(
      "if (wet > 0 && (!this.dabPhotoPrint || photoFluid) && brushGroupOf(b) === 'watercolor') {",
    )
    const ink = sliceBetween(ENGINE_SOURCE, 'private bristleInk(', 'private bristleSnapshot(')
    const snapAt = ink.indexOf(SNAPSHOT_LINE)
    expect(snapAt).toBeGreaterThanOrEqual(0)
    expect(ink.slice(Math.max(0, snapAt - 80), snapAt)).toContain('if (!this.dabPhotoPrint) {')
    expect(ENGINE_SOURCE).toContain(
      'if (bristle) this.bristleInk(tip.x, tip.y, tip.r, tip.angle, tip.bodyAlpha, contactPr, this.dabPhotoPrint ? 0 : c1[3]!, alongPx, this.bristleEndCap, replace);',
    )
  })

  it('mirrors the underlay pair as the photo-base channel (tex, target, convert, release, setPhotoBase)', () => {
    expect(ENGINE_SOURCE).toContain('private photoBaseTex: WebGLTexture | null = null;')
    expect(ENGINE_SOURCE).toContain('private photoBaseTarget: Target | null = null;')
    expect(ENGINE_SOURCE).toContain('private photoPrintBound(): boolean')
    expect(ENGINE_SOURCE).toContain('return this.photoBaseTarget !== null;')
    // 2026-12-29 (photo opacity = brush opacity): setPhotoBase takes the Photo
    // opacity the print alpha carries (0..1, default 1 = the shipped print).
    expect(ENGINE_SOURCE).toContain('private photoBaseOpacity = 1;')
    expect(ENGINE_SOURCE).toContain('setPhotoBase(source: HTMLCanvasElement | HTMLImageElement | null, opacity = 1): void {')
    expect(ENGINE_SOURCE).toContain('this.photoBaseOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1;')
    expect(ENGINE_SOURCE).toContain('private convertPhotoBase(): void {')
    expect(ENGINE_SOURCE).toContain('private releasePhotoBasePair(): void {')
    // Lifecycle: the document reset sites null the target, the doc-size sites
    // release the pair, and every underlay re-convert re-converts the photo base.
    expect((ENGINE_SOURCE.match(/this\.photoBaseTarget = null;/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect((ENGINE_SOURCE.match(/this\.releasePhotoBasePair\(\);/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect(
      (ENGINE_SOURCE.match(/if \(this\.photoBaseTex !== null\) this\.convertPhotoBase\(\);/g) ?? []).length,
    ).toBe(4)
    const destroy = sliceBetween(ENGINE_SOURCE, 'destroy() {', 'this.g.disposeTargets();')
    expect(destroy).toContain('if (this.photoBaseTex) this.gl.deleteTexture(this.photoBaseTex);')
    expect(destroy).toContain('this.photoBaseTex = null;')
    expect(destroy).toContain('this.releasePhotoBasePair();')
  })

  it('selects the print gathers in gatherProgram before basePickupActive, via printGatherProgram defined above it', () => {
    const printGatherAt = ENGINE_SOURCE.indexOf('private printGatherProgram(')
    const gatherProgramAt = ENGINE_SOURCE.indexOf('private gatherProgram(')
    expect(printGatherAt).toBeGreaterThanOrEqual(0)
    expect(gatherProgramAt).toBeGreaterThan(printGatherAt)
    expect(ENGINE_SOURCE).toContain(
      "private printGatherProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {",
    )
    expect(ENGINE_SOURCE).toContain('private gatherPrint:')
    expect(ENGINE_SOURCE).toContain('private gatherPrintCorner:')
    expect(ENGINE_SOURCE).toContain('private gatherPrintOffset:')
    expect(ENGINE_SOURCE).toContain('private gatherPrintOffsetCorner:')
    // quick 261228-moi: the four gatherPrint record field types carry the
    // print marker arm too.
    for (const field of [
      'gatherPrint',
      'gatherPrintCorner',
      'gatherPrintOffset',
      'gatherPrintOffsetCorner',
    ]) {
      expect(ENGINE_SOURCE).toContain(
        `private ${field}: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;`,
      )
    }
    // ...and each of the four lazy literals registers the matching print
    // marker variant beside the three print consumers.
    expect(ENGINE_SOURCE).toContain('bristleMarker: this.g.program(S.bristleMarkerPrintFS),')
    expect(ENGINE_SOURCE).toContain('bristleMarker: this.g.program(S.bristleMarkerPrintCornerFS),')
    expect(ENGINE_SOURCE).toContain('bristleMarker: this.g.program(S.bristleMarkerPrintOffsetFS),')
    expect(ENGINE_SOURCE).toContain('bristleMarker: this.g.program(S.bristleMarkerPrintOffsetCornerFS),')
    const gp = sliceBetween(ENGINE_SOURCE, 'private gatherProgram(', 'private featherLawActive(')
    const surfaceAt = gp.indexOf('if (isSurfaceBristleResponse(this.brush)) {')
    const printAt = gp.indexOf(PRINT_BRANCH)
    const baseAt = gp.indexOf('if (this.basePickupActive())', Math.max(0, surfaceAt))
    expect(surfaceAt, 'surface branch').toBeGreaterThanOrEqual(0)
    expect(printAt, 'print branch').toBeGreaterThan(surfaceAt)
    expect(baseAt, 'basePickupActive line').toBeGreaterThan(printAt)
    // quick 261230-suy: the non-surface print branch (Pen 1B photo reveal) —
    // printGatherNeutralProgram sits directly after printGatherProgram and
    // gathers through the lazy gatherPrintNeutral record (the four neutral
    // print programs, no offset / corner variants).
    const printGatherNeutralAt = ENGINE_SOURCE.indexOf('private printGatherNeutralProgram(')
    expect(printGatherNeutralAt, 'printGatherNeutralProgram').toBeGreaterThan(printGatherAt)
    expect(printGatherNeutralAt, 'printGatherNeutralProgram above gatherProgram').toBeLessThan(gatherProgramAt)
    expect(ENGINE_SOURCE).toContain(
      "private printGatherNeutralProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {",
    )
    expect(ENGINE_SOURCE).toContain('private gatherPrintNeutral:')
    expect(ENGINE_SOURCE).toContain(
      "private gatherPrintNeutral: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;",
    )
    expect(ENGINE_SOURCE).toContain('bristleDeposit: this.g.program(S.bristleDepositPrintNeutralFS),')
    expect(ENGINE_SOURCE).toContain('bristleCover: this.g.program(S.bristleCoverPrintNeutralFS),')
    expect(ENGINE_SOURCE).toContain('bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintNeutralFS),')
    expect(ENGINE_SOURCE).toContain('bristleMarker: this.g.program(S.bristleMarkerPrintNeutralFS),')
    const neutralAt = gp.indexOf(NEUTRAL_PRINT_BRANCH)
    const nonSurfaceBaseAt = gp.indexOf('if (this.basePickupActive()) return this.baseGatherProgram(which, false);')
    expect(nonSurfaceBaseAt, 'non-surface basePickupActive line').toBeGreaterThan(baseAt)
    expect(neutralAt, 'non-surface print branch').toBeGreaterThan(baseAt)
    expect(neutralAt, 'non-surface print branch above the non-surface basePickupActive line').toBeLessThan(
      nonSurfaceBaseAt,
    )
  })

  it('binds the print coefficient pair on units 14/15 after uPhotoBase and zeroes uSmear for a print dab', () => {
    const gather = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'private bristleInk(')
    expect(gather).toContain('if (this.dabPhotoPrint) gl.uniform1f(p.u.uSmear!, 0);')
    expect(gather).toContain('else if (this.dabBlend) {')
    expect(gather).toContain(
      'gl.uniform1f(p.u.uSmear!, this.pickupResponse(blendWeight(this.params.blendStrength)));',
    )
    expect(gather).toContain('gl.uniform1f(p.u.uSmear!, this.pickupResponse(this.params.pickup));')
    // The Blend pins stay verbatim.
    expect(gather).toContain('const pc = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;')
    expect(gather).toContain('gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);')
    const photoBaseBind = 'gl.uniform1f(p.u.uPhotoBase!, this.photoBaseBound() ? 1 : 0);'
    expect(gather).toContain(photoBaseBind)
    // uPhotoBase stays the next uniform bind after uBlendIgnoreMask.
    const maskLine = 'gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);'
    const afterMask = gather.slice(gather.indexOf(maskLine) + maskLine.length)
    const nextUniform = afterMask.indexOf('gl.uniform')
    expect(nextUniform, 'a uniform bind follows uBlendIgnoreMask').toBeGreaterThan(-1)
    expect(afterMask.slice(nextUniform, nextUniform + photoBaseBind.length)).toBe(photoBaseBind)
    // The print samplers bind after uPhotoBase on the free units 14/15.
    const afterPhotoBase = gather.slice(gather.indexOf(photoBaseBind) + photoBaseBind.length)
    expect(afterPhotoBase).toContain('if (this.dabPhotoPrint && this.photoBaseTarget) {')
    expect(afterPhotoBase).toContain('gl.uniform1i(p.u.uPrintA!, g.bindTex(14, this.photoBaseTarget.tex[0]!));')
    expect(afterPhotoBase).toContain('gl.uniform1i(p.u.uPrintB!, g.bindTex(15, this.photoBaseTarget.tex[1]!));')
  })

  it('stamps the authored per-sample pressure onto dabPhotoPrintPress and binds it to uEdgePress on the print branch', () => {
    expect(ENGINE_SOURCE).toContain('private dabPhotoPrintPress = 0;')
    const head = sliceBetween(ENGINE_SOURCE, 'private stamp(', "case 'blender':")
    const dabAt = head.indexOf("this.dabPhotoPrint = s.tool === 'photoPrint';")
    const pressAt = head.indexOf('this.dabPhotoPrintPress = Number.isFinite(pr) ? Math.min(1, Math.max(0, pr)) : 0;')
    expect(dabAt).toBeGreaterThanOrEqual(0)
    expect(pressAt).toBeGreaterThan(dabAt)
    const gather = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'private bristleInk(')
    expect(gather).toContain('if (this.dabPhotoPrint) {')
    expect(gather).toContain('gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);')
    // 2026-12-29 (photo opacity = brush opacity): the print branch also binds
    // the Photo opacity the print alpha carries.
    expect(gather).toContain('gl.uniform1f(p.u.uPrintOpacity!, this.photoBaseOpacity);')
    expect(gather.indexOf('gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);')).toBeLessThan(
      gather.indexOf('gl.uniform1f(p.u.uPrintOpacity!, this.photoBaseOpacity);'),
    )
    // The shared contact-pressure bind stays verbatim — uPressure is NOT the print weight.
    expect(gather).toContain('gl.uniform1f(p.u.uPressure!, clamp(pr, 0, 1));')
    // pr is still the authored per-sample pressure (pressureOf in advanceSample).
    expect(ENGINE_SOURCE).toContain('const pr = this.pressureOf(s, q.p);')
    expect(ENGINE_SOURCE).toContain('private pressureOf(s: Stroke, p: number) { return p >= 0 ? p : s.simPressure; }')
    // The relief pass keeps binding its own uEdgePress AFTER bindGather (its value still wins there).
    const relief = sliceBetween(ENGINE_SOURCE, 'private bristleReliefPass(', 'private bristleReliefErode(')
    const bindAt = relief.indexOf('this.bindGather(p,')
    expect(bindAt).toBeGreaterThanOrEqual(0)
    expect(relief.indexOf('gl.uniform1f(p.u.uEdgePress!, edgePress);')).toBeGreaterThan(bindAt)
  })
})

// ---------------------------------------------------------------------------
// 3c. Watercolor reveal wiring (quick 261228-moi) — the photo deposit twins
// ---------------------------------------------------------------------------

describe('photo-print watercolor reveal Engine wiring (quick 261228-moi)', () => {
  it('registers coverDepositPhoto after bodyCover, outside the pinned programs literal; stampPhoto is gone', () => {
    expect(ENGINE_SOURCE).toContain('this.programs.coverDepositPhoto = this.g.program(S.coverDepositPhotoFS);')
    // quick 261228-obg: the additive Body-0 stamp is removed — no program, no shader.
    expect(ENGINE_SOURCE).not.toContain('stampPhoto')
    expect(ENGINE_SOURCE).not.toContain('S.stampPhotoFS')
    expect(SHADERS_SOURCE).not.toContain('stampPhotoFS')
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(literal).toContain('stamp: this.g.program(S.stampFS),')
    expect(literal).toContain('coverDeposit: this.g.program(S.coverDepositFS),')
    expect(literal).not.toContain('stampPhoto')
    expect(literal).not.toContain('coverDepositPhoto')
    const bodyCoverAt = ENGINE_SOURCE.indexOf('this.programs.bodyCover = this.g.program(S.bodyCoverFS);')
    const coverDepositPhotoAt = ENGINE_SOURCE.indexOf(
      'this.programs.coverDepositPhoto = this.g.program(S.coverDepositPhotoFS);',
    )
    expect(bodyCoverAt).toBeGreaterThanOrEqual(0)
    expect(coverDepositPhotoAt).toBeGreaterThan(bodyCoverAt)
  })

  it('drawStamp is the shipped pigment stamp — no photo selection, no uPrint binds', () => {
    const drawStamp = sliceBetween(ENGINE_SOURCE, 'private drawStamp(', 'private drawRelief(')
    expect(drawStamp).toContain('const p = this.programs.stamp;')
    expect(drawStamp).not.toContain('stampPhoto')
    expect(drawStamp).not.toContain('uPrintA')
    expect(drawStamp).not.toContain('uPrintB')
    expect(drawStamp).not.toContain('dabPhotoPrint')
    expect(drawStamp).not.toContain('photoBaseTarget')
    // The pigment path stays: colours bound either way, the draw lands last.
    expect(drawStamp).toContain('gl.uniform4fv(p.u.uColor0, c0);')
    expect(drawStamp).toContain('gl.uniform4fv(p.u.uColor1, c1);')
    expect(drawStamp).toContain('g.draw(t, this.stampRect(')
  })

  it('coverageDeposit selects coverDepositPhoto under dabPhotoPrint + photoBaseTarget and binds the print pair on units 14/15', () => {
    const deposit = sliceBetween(ENGINE_SOURCE, 'private coverageDeposit(', 'private brushWet(')
    expect(deposit).toContain(
      'const d = this.dabPhotoPrint && this.photoBaseTarget !== null ? this.programs.coverDepositPhoto : this.programs.coverDeposit;',
    )
    expect(deposit).toContain('if (this.dabPhotoPrint && this.photoBaseTarget !== null) {')
    expect(deposit).toContain('gl.uniform1i(d.u.uPrintA!, g.bindTex(14, this.photoBaseTarget.tex[0]!));')
    expect(deposit).toContain('gl.uniform1i(d.u.uPrintB!, g.bindTex(15, this.photoBaseTarget.tex[1]!));')
    // The coefficient and amount/density binds stay on the selected program.
    expect(deposit).toContain('gl.uniform4f(d.u.uColor0, coeffs[0]!, coeffs[1]!, coeffs[2]!, coeffs[3]!);')
    expect(deposit).toContain('gl.uniform4f(d.u.uColor1, coeffs[4]!, coeffs[5]!, coeffs[6]!, scatter);')
    // 2026-12-29 (photo opacity = brush opacity): the dab's coverage alpha
    // carries the Photo opacity on the photo-print arm (dabAmount).
    expect(deposit).toContain(
      'const dabAmount = this.dabPhotoPrint && this.photoBaseTarget !== null ? amount * this.photoBaseOpacity : amount;',
    )
    expect(deposit).toContain('gl.uniform1f(c.u.uAmount, dabAmount);')
    expect(deposit).toContain('gl.uniform1f(d.u.uAmount, dabAmount);')
    expect(deposit).toContain('gl.uniform1f(m.u.uAmount, dabAmount);')
    expect(deposit).toContain('gl.uniform1f(d.u.uDensity, density);')
  })

  it('the print guard admits the nine bristle responses and the watercolor group', () => {
    expect(ENGINE_SOURCE).toContain(PRINT_GUARD)
    expect(PRINT_GUARD).toContain("brushGroupOf(this.brush) !== 'watercolor'")
    const watercolorIds = [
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
    ] as const
    const byId = new Map(BRUSH_PRESETS.map((p) => [p.id, p]))
    for (const id of watercolorIds) {
      const preset = byId.get(id)
      expect(preset, id).toBeDefined()
      expect(preset!.group, id).toBe('watercolor')
      expect(isSurfaceBristleResponse(preset!), id).toBe(false)
      expect(isBristleResponse(preset!), id).toBe(false)
      expect(!isSurfaceBristleResponse(preset!) && brushGroupOf(preset!) === 'watercolor', id).toBe(true)
    }
    expect(
      BRUSH_PRESETS.filter((p) => brushGroupOf(p) === 'watercolor')
        .map((p) => p.id)
        .sort(),
    ).toEqual([...watercolorIds].sort())
    // quick 261230-suy: Pen 1B is admitted by the bristle arm — one of the
    // nine Medium bristle responses (the 8 surface + Pen 1B), never a
    // surface or watercolor response.
    const pen = byId.get('pen')
    expect(pen, 'pen').toBeDefined()
    expect(isBristleResponse(pen!), 'pen').toBe(true)
    expect(isSurfaceBristleResponse(pen!), 'pen').toBe(false)
    expect(brushGroupOf(pen!), 'pen').not.toBe('watercolor')
    expect(!isBristleResponse(pen!) && brushGroupOf(pen!) === 'watercolor', 'pen').toBe(false)
    // The eight surface responses keep their surface arm.
    const surface = BRUSH_PRESETS.filter(isSurfaceBristleResponse)
    expect(surface.length).toBe(8)
    for (const p of surface) {
      expect(brushGroupOf(p), p.id).toBe('acrylic')
      expect(!isSurfaceBristleResponse(p) && brushGroupOf(p) === 'watercolor', p.id).toBe(false)
    }
  })

  it('derives the neutral print gather from the EXTENDED gather and the four neutral print consumers', () => {
    // quick 261230-suy: the print alpha reads g.shape, so the neutral print
    // gather must be built from the EXTENDED BRISTLE_GATHER (the non-extended
    // BRISTLE_GATHER_NEUTRAL computes no g.shape).
    expect(SHADERS_SOURCE).toContain(
      'export const BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`;',
    )
    expect(SHADERS_SOURCE).toContain(
      'export const bristleDepositPrintNeutralFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_NEUTRAL);',
    )
    expect(SHADERS_SOURCE).toContain(
      'export const bristleCoverPrintNeutralFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_NEUTRAL);',
    )
    expect(SHADERS_SOURCE).toContain(
      'export const bristleCoverLayerPrintNeutralFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER_NEUTRAL);',
    )
    expect(SHADERS_SOURCE).toContain(
      'export const bristleMarkerPrintNeutralFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER_NEUTRAL);',
    )
    // The existing surface print gather line stays.
    expect(SHADERS_SOURCE).toContain(
      'export const BRISTLE_PRINT_GATHER = `${BRISTLE_GATHER_SURFACE}${BRISTLE_PRINT_UNIFORMS}`;',
    )
    // The neutral print gathers carry the print alpha and the print samplers.
    expect(BRISTLE_PRINT_GATHER_NEUTRAL).toBe(`${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`)
    for (const [name, src] of [
      ['bristleDepositPrintNeutralFS', bristleDepositPrintNeutralFS],
      ['bristleCoverPrintNeutralFS', bristleCoverPrintNeutralFS],
      ['bristleCoverLayerPrintNeutralFS', bristleCoverLayerPrintNeutralFS],
    ] as const) {
      expect(src, name).toContain('uniform float uEdgePress;')
      expect(src, name).toContain(PRINT_ALPHA)
    }
    expect(bristleMarkerPrintNeutralFS).not.toContain(PRINT_ALPHA)
    expect(bristleMarkerPrintNeutralFS).toContain('uniform sampler2D uPrintA;')
  })
})

// ---------------------------------------------------------------------------
// 3d. Watercolor source-over photo deposit (quick 261228-obg) — photoInk's
//     two draws and the eachDab dispatch
// ---------------------------------------------------------------------------

describe('photo-print watercolor source-over photo deposit (quick 261228-obg)', () => {
  it('dispatches dabPhotoPrint strokes to photoInk after the coverAmount arm and ahead of brushInk', () => {
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brushCase).toContain('else if (this.dabPhotoPrint) this.photoInk(tip.x, tip.y, tip.r, tip.angle, amount, dryness, grainThr);')
    expect(brushCase).toContain(
      'else if (coverAmount > 0) this.coverageDeposit(tip.x, tip.y, tip.r, tip.angle, coverAmount, tipCoverDensity, c, c1[3]!, dryness, grainThr);',
    )
    const coverAt = brushCase.indexOf('if (coverAmount > 0) this.coverageDeposit(')
    const photoAt = brushCase.indexOf('this.photoInk(tip.x, tip.y, tip.r, tip.angle, amount, dryness, grainThr);')
    const inkAt = brushCase.indexOf('else this.brushInk(tip.x, tip.y, tip.r, tip.angle, c0, c1, dryness, grainThr);')
    expect(coverAt).toBeGreaterThanOrEqual(0)
    expect(photoAt).toBeGreaterThan(coverAt)
    expect(inkAt).toBeGreaterThan(photoAt)
  })

  it('photoInk draws bodyCoverFS then coverDepositPhotoFS on this.ink.read with the wash own alpha', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private photoInk(', 'private coverPass(')
    expect(body).toContain('this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));')
    expect(body).toContain('const c = this.programs.bodyCover;')
    // 2026-12-29 (photo opacity = brush opacity): uAmount is the Photo
    // opacity — the base pair is the full-opacity photo.
    expect(body).toContain('gl.uniform1f(c.u.uAmount, this.photoBaseOpacity);')
    expect(body).toContain('gl.uniform1f(c.u.uDensity, amount);')
    expect(body).toContain('gl.uniform1f(c.u.uShape, 1);')
    expect(body).toContain('gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);')
    expect(body).toContain('this.bindFootprint(c, x, y, r, angle, 0, grain, grainThr);')
    expect(body).toContain('const d = this.programs.coverDepositPhoto;')
    expect(body).toContain('gl.uniform1i(d.u.uPrintA!, g.bindTex(14, this.photoBaseTarget!.tex[0]!));')
    expect(body).toContain('gl.uniform1i(d.u.uPrintB!, g.bindTex(15, this.photoBaseTarget!.tex[1]!));')
    expect(body).toContain('gl.uniform1f(d.u.uAmount, this.photoBaseOpacity);')
    expect(body).toContain('gl.uniform1f(d.u.uDensity, amount);')
    expect(body).toContain('gl.blendFunc(gl.ONE, gl.ONE);')
    expect(body).toContain('this.bindFootprint(d, x, y, r, angle, 0, grain, grainThr);')
    // Both draws land on the ink target, the attenuation first.
    expect((body.match(/g\.draw\(this\.ink\.read, rect\);/g) ?? []).length).toBe(2)
    expect(body.indexOf('g.draw(this.ink.read, rect);')).toBeLessThan(
      body.indexOf('const d = this.programs.coverDepositPhoto;'),
    )
    // No print / pressure factor on the watercolor path.
    expect(body).not.toContain('printPress')
    expect(body).not.toContain('uEdgePress')
    expect(body).not.toContain('uPressure')
    // The alpha law is the coverDepositPhotoFS derivation: a = uAmount * (1 - exp(-uDensity * m)).
    expect(coverDepositPhotoFS).toContain('float a = uAmount * (1.0 - exp(-uDensity * m));')
  })
})

// ---------------------------------------------------------------------------
// 3b. The pressure curve — printPress (quick 261228-jgk + 261228-moi)
// ---------------------------------------------------------------------------

describe('pen-pressure print opacity curve (quick 261228-jgk + 261228-moi)', () => {
  it('PRINT_PRESS_FULL is 0.8 and printPress is clamp01(p / FULL) ** PRINT_PRESS_POW (2): 0 -> 0, FULL -> 1, FULL/2 -> 0.25', () => {
    expect(PRINT_PRESS_FULL).toBe(0.8)
    expect(PRINT_PRESS_POW).toBe(2)
    expect(printPress(0)).toBe(0)
    expect(printPress(PRINT_PRESS_FULL)).toBe(1)
    expect(printPress(PRINT_PRESS_FULL / 2)).toBe(0.25)
    expect(printPress(0.2)).toBe(0.0625)
    expect(printPress(1)).toBe(1)
  })

  it('a firm pen press reaches full print, a light press stays faint, above FULL clamps to 1', () => {
    expect(printPress(0.4)).toBe(0.25)
    expect(printPress(0.9)).toBe(1)
    expect(printPress(2)).toBe(1)
    expect(printPress(-1)).toBe(0)
  })

  it('fails closed to 0 for non-finite input', () => {
    expect(printPress(Number.NaN)).toBe(0)
    expect(printPress(Number.POSITIVE_INFINITY)).toBe(0)
    expect(printPress(Number.NEGATIVE_INFINITY)).toBe(0)
  })

  it('is continuous and monotone non-decreasing across 0..1', () => {
    let prev = printPress(0)
    for (let i = 1; i <= 100; i++) {
      const v = printPress(i / 100)
      expect(v).toBeGreaterThanOrEqual(prev)
      expect(v).toBeLessThanOrEqual(1)
      prev = v
    }
    expect(prev).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// 4. Payload, adapter and CPU oracle tool swap
// ---------------------------------------------------------------------------

function makeStrokeEvent(overrides: Partial<AquarelleStroke> = {}): StudioStroke<AquarelleStrokePayload> {
  return toStudioStroke({
    tool: 'brush',
    color: '#2244aa',
    params: { size: 12, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 20, y: 32, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 28, y: 32, p: 0.6, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId: 42,
    timestamp: 1000,
    ...overrides,
  })
}

describe('photoPrint payload, adapter and CPU oracle', () => {
  it('AQUARELLE_TOOLS appends photoPrint; photoPrint is not a paint tool', () => {
    expect([...AQUARELLE_TOOLS]).toEqual(['brush', 'watercolor', 'water', 'blender', 'lift', 'photoPrint'])
    expect(isAquarellePaintTool('photoPrint')).toBe(false)
    expect(isAquarellePaintTool('brush')).toBe(true)
    expect(isAquarellePaintTool('watercolor')).toBe(true)
    expect(isAquarellePaintTool('water')).toBe(false)
    expect(isAquarellePaintTool('blender')).toBe(false)
    expect(isAquarellePaintTool('lift')).toBe(false)
  })

  it('maps photoPrint to the engine photoPrint tool (unknown still falls back to brush)', () => {
    expect(engineToolForAquarelleTool('photoPrint')).toBe('photoPrint')
    expect(engineToolForAquarelleTool('nope')).toBe('brush')
  })

  it('the payload codec round-trips a photoPrint stroke and refuses an unknown tool', () => {
    const stroke = makeStrokeEvent({ tool: 'photoPrint' })
    const round = parse(serialize(stroke)) as StudioStroke<AquarelleStrokePayload> | null
    expect(round).not.toBeNull()
    expect(round?.engine.tool).toBe('photoPrint')
    const wire = serialize(makeStrokeEvent()) as {
      schemaVersion: number
      event: StudioStroke<AquarelleStrokePayload>
    }
    const tampered = {
      schemaVersion: wire.schemaVersion,
      event: { ...wire.event, engine: { ...wire.event.engine, tool: 'nope' } },
    }
    expect(parse(tampered)).toBeNull()
  })

  it('ENGINE_TOOLS carries five tools and the assert message names photoPrint', () => {
    expect([...ENGINE_TOOLS]).toEqual(['brush', 'water', 'blender', 'lift', 'photoPrint'])
    const sheet = createSheet(8, 8)
    expect(() => stampTool(sheet, 'pen' as unknown as AquarelleTool, 4, 4, { radius: 2 })).toThrow(
      'Unknown aquarelle tool: pen (expected brush | water | blender | lift | photoPrint)',
    )
  })

  it('a photoPrint stamp on the CPU oracle is a no-op — nothing wetted, no pigment stamped', () => {
    const sheet = createSheet(32, 32)
    stampTool(sheet, 'photoPrint', 16, 16, { radius: 4, water: 1 })
    expect(wetPixelCount(sheet)).toBe(0)
    expect(totalPigment(sheet)).toBe(0)
    expect(countPigmented(sheet)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// 4. 2026-12-28 UAT round 4 + 2026-12-29 orb follow-up — the watercolor fluid
//    reveal (normal press; Cmd = plain print)
//
//  A normal (no Cmd) press on a WATERCOLOR photo-print stroke latches
//  `photoFluid`: its dab pushes wet, velocity and the watercolor relief
//  dilution like the brush does, so the fluid sim advects and mixes the
//  photoInk coefficients (the ink field the sim already carries). Cmd held at
//  the press is the PLAIN print (photo pixels without aquarelle effects).
//  Medium's Shift stays the smoothRelief dig and every Medium print stays
//  fluid-free.
// ---------------------------------------------------------------------------

describe('photo-print fluid reveal (2026-12-28 UAT round 4; 2026-12-29 orb Cmd inversion)', () => {
  it('latches photoFluid at pointerdown on a watercolor photo-print press without Cmd (Cmd = plain print)', () => {
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain(
      "const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';",
    )
    // Stamped into the stroke literal, like smoothRelief.
    expect(pointerdown).toContain('photoFluid,')
    // Medium's Shift stays the smoothRelief dig — the latch never touches it.
    expect(pointerdown).toContain("const smoothRelief = e.shiftKey && tool === 'brush';")
  })

  it('threads photoFluid through the Stroke field, scriptBegin 12th argument and onStrokeEnd third argument', () => {
    expect(ENGINE_SOURCE).toContain('photoFluid: boolean;')
    expect(ENGINE_SOURCE).toContain(
      "scriptBegin(tool: Tool, x: number, y: number, pressure: number, step: string | false = 'Stroke', maxRadius?: number, tiltX = 0, tiltY = 0, widthScale = 1, pigment?: Pigment, smoothRelief = false, photoFluid = false): boolean {",
    )
    const script = sliceBetween(ENGINE_SOURCE, 'scriptBegin(tool: Tool,', 'this.openLayer(this.stroke);')
    expect(script).toContain('photoFluid,')
    expect(ENGINE_SOURCE).toContain('onStrokeEnd?(tool: Tool, smoothRelief?: boolean, photoFluid?: boolean): void;')
    expect(ENGINE_SOURCE).toContain('this.callbacks.onStrokeEnd?.(s.tool, s.smoothRelief, s.photoFluid);')
  })

  it('widens the wet / dilution / splat gates to the fluid photo-print dab only', () => {
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brushCase).toContain(
      "const photoFluid = s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor';",
    )
    const wetAt = brushCase.indexOf(WET_LINE)
    expect(wetAt).toBeGreaterThanOrEqual(0)
    expect(brushCase.slice(Math.max(0, wetAt - 80), wetAt)).toContain('if (!this.dabPhotoPrint || photoFluid) {')
    const splatAt = brushCase.indexOf(SPLAT_LINE)
    expect(splatAt).toBeGreaterThanOrEqual(0)
    expect(brushCase.slice(Math.max(0, splatAt - 80), splatAt)).toContain('if (!this.dabPhotoPrint || photoFluid) {')
    expect(brushCase).toContain(
      "if (wet > 0 && (!this.dabPhotoPrint || photoFluid) && brushGroupOf(b) === 'watercolor') {",
    )
  })
})

// ---------------------------------------------------------------------------
// 5. 2026-12-29 orb-2 — the Medium print composites OVER the paint (the
//    watercolor photoInk parity) and the Photo spray Cmd print
//
//  photoInk (the watercolor print) attenuates only the mobile ink and never
//  touches the settled pool or the coverage channel — the print's ink
//  multiplies the paint beneath at Photo opacity. The Medium bristle print
//  mirrors that law: the settled pool is never attenuated and the coverage
//  channel is left alone, so the reveal composites over the paint instead of
//  replacing it with the white-matted photo. Cmd held at the press on the
//  Photo spray brush (the photo-tips bag) is a PLAIN photo print: one neutral
//  tip, no tip colour sampling, no fluid — the unified Cmd reveal across
//  Medium and Watercolor.
// ---------------------------------------------------------------------------

describe('photo-print compositing over paint + Photo spray Cmd print (2026-12-29 orb-2)', () => {
  it('a Medium print dab never attenuates the settled pool and never writes the coverage channel', () => {
    const ink = sliceBetween(ENGINE_SOURCE, 'private bristleInk(', 'private bristleSnapshot(')
    expect(ink).toContain('if (!this.dabPhotoPrint) g.draw(this.fixed, rect);')
    const coverAt = ink.indexOf('if (!this.dabPhotoPrint) {')
    expect(coverAt).toBeGreaterThanOrEqual(0)
    const coverDrawAt = ink.indexOf('g.draw(this.cover.read, rect);')
    expect(coverDrawAt).toBeGreaterThan(coverAt - 1)
    // The attenuation + carried halves still run on the ink pool.
    expect(ink).toContain('g.draw(this.ink.read, rect);')
  })

  it('latches photoPrint at pointerdown when Cmd is held and the spray marker is armed (quick 261230-jsj)', () => {
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain(
      "if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';",
    )
    // The conversion sits before the relief-dig latch, so Cmd never reads as the dig.
    expect(pointerdown.indexOf("tool = 'photoPrint';")).toBeLessThan(
      pointerdown.indexOf("const smoothRelief = e.shiftKey && tool === 'brush';"),
    )
  })

  it('threads the pointerdown-only sprayCmdPrint flag through the Stroke field and scriptBegin, never recorded', () => {
    // quick 261230-suy: the spray Cmd print is the ONE neutral tip (no
    // scatter, no seeded draws) — the pointerdown-only flag is computed
    // BEFORE the retool mutates the local tool, defaults false in the
    // scriptBegin literal (replay strokes carry it), and is never recorded.
    expect(ENGINE_SOURCE).toContain('sprayCmdPrint: boolean;')
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain("const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;")
    expect(pointerdown.indexOf('const sprayCmdPrint =')).toBeLessThan(pointerdown.indexOf("tool = 'photoPrint';"))
    expect(pointerdown).toContain('sprayCmdPrint,')
    const script = sliceBetween(ENGINE_SOURCE, 'scriptBegin(tool: Tool,', 'this.openLayer(this.stroke);')
    expect(script).toContain('sprayCmdPrint: false,')
    // Never recorded: no payload / codec reference to the flag.
    const toStudioStroke = readFileSync(resolve(HERE, '../payload/toStudioStroke.ts'), 'utf8')
    const codec = readFileSync(resolve(HERE, '../payload/codec.ts'), 'utf8')
    expect(toStudioStroke).not.toContain('sprayCmdPrint')
    expect(codec).not.toContain('sprayCmdPrint')
  })

  it('the Cmd-print marker is the spray-only flag armed by the layer (quick 261230-jsj)', () => {
    expect(ENGINE_SOURCE).toContain('private photoSprayArmed = false;')
    expect(ENGINE_SOURCE).toContain('setPhotoSprayArmed(armed: boolean): void {')
    expect(ENGINE_SOURCE).toContain('this.photoSprayArmed = armed;')
  })

  it('a print dab scatters with a bag; the spray Cmd print keeps the ONE neutral tip and never samples the source (quick 261230-suy)', () => {
    expect(ENGINE_SOURCE).toContain(
      'if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {',
    )
    expect(ENGINE_SOURCE).toContain(
      'b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null',
    )
  })
})

// ---------------------------------------------------------------------------
// 6. 2026-12-29 — photo opacity = brush opacity (the print alpha)
//
//  The print source pair is the FULL-opacity photo (no white matte); the Photo
//  opacity (the override, else the follow value) is the print alpha — the
//  Medium print gather's uPrintOpacity (setPhotoBase's second argument) and
//  the watercolor photoInk / coverageDeposit photo alpha weight — so the print
//  composites over the paint like a brush at that opacity:
//  canvas <- canvas * (1 - o*a) + photo * (o*a).
// ---------------------------------------------------------------------------

describe('photo opacity = brush opacity (2026-12-29)', () => {
  it('multiplies uPrintOpacity into the print alpha and declares it on the print gathers', () => {
    expect(PRINT_ALPHA).toContain('printPress(uEdgePress) * uPrintOpacity *')
    for (const [name, src] of [
      ['bristleDepositPrintFS', bristleDepositPrintFS],
      ['bristleCoverPrintFS', bristleCoverPrintFS],
      ['bristleCoverLayerPrintFS', bristleCoverLayerPrintFS],
    ] as const) {
      expect(src, name).toContain('uniform float uPrintOpacity;')
      expect(src, name).toContain(PRINT_ALPHA)
    }
    // The marker body stays byte-identical — no print alpha, no uPrintOpacity.
    for (const [name, src] of [
      ['bristleMarkerPrintFS', bristleMarkerPrintFS],
      ['bristleMarkerPrintCornerFS', bristleMarkerPrintCornerFS],
      ['bristleMarkerPrintOffsetFS', bristleMarkerPrintOffsetFS],
      ['bristleMarkerPrintOffsetCornerFS', bristleMarkerPrintOffsetCornerFS],
    ] as const) {
      expect(src, name).not.toContain(PRINT_ALPHA)
    }
  })

  it('setPhotoBase stores the clamped Photo opacity and resets it when the source drops', () => {
    expect(ENGINE_SOURCE).toContain('private photoBaseOpacity = 1;')
    const body = sliceBetween(ENGINE_SOURCE, 'setPhotoBase(source:', '  /** Move the sheet by (dx, dy) CSS pixels. */')
    expect(body).toContain('this.photoBaseOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1;')
    expect(body).toContain('this.photoBaseOpacity = 1;')
  })

  it('binds uPrintOpacity on the print branch and weights photoInk / coverageDeposit by it', () => {
    const gather = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'private bristleInk(')
    expect(gather).toContain('gl.uniform1f(p.u.uPrintOpacity!, this.photoBaseOpacity);')
    const photoInk = sliceBetween(ENGINE_SOURCE, 'private photoInk(', 'private coverPass(')
    expect(photoInk).toContain('gl.uniform1f(c.u.uAmount, this.photoBaseOpacity);')
    expect(photoInk).toContain('gl.uniform1f(d.u.uAmount, this.photoBaseOpacity);')
    const deposit = sliceBetween(ENGINE_SOURCE, 'private coverageDeposit(', 'private brushWet(')
    expect(deposit).toContain(
      'const dabAmount = this.dabPhotoPrint && this.photoBaseTarget !== null ? amount * this.photoBaseOpacity : amount;',
    )
  })
})
