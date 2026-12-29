// ============================================================
//  Paint thickness field + relief deposit pins (Phase 64,
//  MED-14 / MED-16 / MED-18).
//
//  Family: source-scan on the existing setup — no new config. vitest
//  has no WebGL2, so no uniform can be read back and no target can be
//  created here; what a source scan CAN prove is pinned below, and the
//  byte-level proof (neutral default inert, emboss deposit invisible
//  to the pigment) lives in probe/medium-engine against
//  baselines/neutral-identity.json.
//
//  Laws pinned here:
//   1. One document-resolution HALF_FLOAT_R target holds paint
//      thickness beside the other document targets, and the sheet
//      wipe clears it with them.
//   2. Pool 0's format list, snapshotLayers()'s return and the pool-0
//      entry of the undo layer map stay positionally paired — the
//      thickness view is the same last entry in all three.
//   3. WholeDoc carries the layer (single-channel capture, gl.RED
//      upload), and a resize copies the overlapping thickness.
//   4. Thickness is engine-internal state: no persistence module and
//      no Rust file names it.
//   5. reliefFS declares exactly the stamp footprint uniforms plus
//      uAmount (a pure thickness deposit since 261220-gs6 — no tooth
//      term, no coverage sample), with the same paper-tooth gate and
//      the tip-rotation law.
//   6. The deposit is one per dab, inside the brush callback, after the
//      ink and before the wet branch, additive and guarded at emboss 0;
//      its depth follows the pen pressure through the reliefTaper law
//      (0 below 0.25, 0.28 at 0.60, 1 at full press); Lift erodes with
//      the same rect and amount.
//   7. No step, fill, pen or vector path reads or writes the target.
//   8. Post-UAT 2026-11-21: a bristle response deposits thickness through
//      the gather's REAL coverage (bristleReliefFS), never the solid base
//      footprint — the footprint boundary lit as a seam inside the mark.
//   9. 67-02 (PROJ-16, D-12..D-15): Shift + drag DRAWS THE RELIEF DOWN (a
//      relief-only dig). The s.smoothRelief branch is the first statement
//      of case 'brush': it computes the reversed-dab chain (solidDig,
//      digAmount = Math.abs(reliefAmount), never capped) and calls
//      reliefDig — the NEGATIVE uAmount deposit through reliefFS
//      (drawRelief(-digAmount) under FUNC_ADD / ONE / ONE, so the field
//      becomes c' = c − digAmount·f), then a gl.MAX clamp at c = 0
//      (drawRelief(0) over the identical footprint: dst' = max(c', 0)),
//      restoring FUNC_ADD before disabling BLEND. The deposit's own
//      footprint applies as-is; relief-only, no pigment /
//      coverage / water / sim wake, undo through a wake-free touch. The
//      recorded smoothRelief flag (AQTL bit 7) keeps its name and the flag
//      chain is byte-identical; the 261128-pfd smoothing law
//      (reliefSmoothFS, RELIEF_SMOOTH_*, reliefScratch, the reliefSmooth
//      program, ensureReliefScratch and reliefSmoothDab) is gone.
// ============================================================

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  displayFS,
  displayLayerFS,
  displaySurfaceFS,
  displaySurfaceLayerFS,
  strokeLayerReliefFS,
  bristleReliefUnifiedFS,
  bristleReliefUnifiedSurfaceFS,
  bristleReliefUnifiedSurfaceCornerFS,
  bristleReliefUnifiedSurfaceOffsetFS,
  bristleReliefUnifiedSurfaceOffsetCornerFS,
} from './shaders'
// 261222-sdc: the shipped thickness pressure taper twin (the ONE authority).
import { reliefTaper } from './toothGate'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const REPO_ROOT = resolve(HERE, '..', '..', '..', '..')

/** Slice the engine source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/** The inside of the bracket that opens at `openIndex` (balanced). */
function extractBracket(text: string, openIndex: number): string {
  expect(text[openIndex], `expected '[' at index ${openIndex}`).toBe('[')
  let depth = 0
  for (let i = openIndex; i < text.length; i += 1) {
    if (text[i] === '[') depth += 1
    else if (text[i] === ']') {
      depth -= 1
      if (depth === 0) return text.slice(openIndex + 1, i)
    }
  }
  throw new Error('extractBracket: unbalanced brackets')
}

/** Split an array body on its TOP-LEVEL commas, so nested lists stay whole. */
function splitTopLevel(inner: string): string[] {
  const out: string[] = []
  let depth = 0
  let current = ''
  for (const c of inner) {
    if (c === '[' || c === '(' || c === '{') depth += 1
    if (c === ']' || c === ')' || c === '}') depth -= 1
    if (c === ',' && depth === 0) {
      out.push(current.trim())
      current = ''
      continue
    }
    current += c
  }
  if (current.trim().length > 0) out.push(current.trim())
  return out
}

/** The template-literal body of one exported shader in shaders.ts. */
function shaderSource(name: string): string {
  const decl = SHADERS_SOURCE.indexOf(`export const ${name} = `)
  expect(decl, `shader ${name} not declared`).toBeGreaterThanOrEqual(0)
  const open = SHADERS_SOURCE.indexOf('`', decl)
  const close = SHADERS_SOURCE.indexOf('`;', open + 1)
  expect(open, `shader ${name} template literal not opened`).toBeGreaterThan(decl)
  expect(close, `shader ${name} template literal not closed`).toBeGreaterThan(open)
  return SHADERS_SOURCE.slice(open + 1, close)
}

/** Every uniform name a shader source declares, sorted (grouped declarations split). */
function uniformNames(source: string): string[] {
  const names: string[] = []
  const re = /uniform\s+(?:sampler2D|float|vec2|vec3|vec4|int)\s+([^;]+);/g
  let match: RegExpExecArray | null
  while ((match = re.exec(source)) !== null) {
    for (const name of match[1]!.split(',')) names.push(name.trim())
  }
  return names.sort()
}

/** Walk every file under `dir` whose name ends with one of `exts`. */
function collectFiles(dir: string, exts: readonly string[]): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...collectFiles(full, exts))
    else if (exts.some((ext) => entry.endsWith(ext))) out.push(full)
  }
  return out
}

// ---------------------------------------------------------------------------
// 1. The thickness target and its place among the document targets
// ---------------------------------------------------------------------------

describe('thickness target allocation (MED-14)', () => {
  it('allocates exactly one document-resolution HALF_FLOAT_R target in allocateTargets', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private allocateTargets() {', 'private allocateHistory()')
    const allocations = body.match(/this\.relief\s*=\s*g\.target\([^\n]*/g) ?? []
    expect(allocations).toHaveLength(1)
    expect(allocations[0]).toBe('this.relief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);')
    // One target and no second thickness-like allocation anywhere in the file.
    const all = ENGINE_SOURCE.match(/this\.relief\s*=/g) ?? []
    expect(all).toHaveLength(1)
  })

  it('declares the private field beside the other document targets', () => {
    const declarations = ENGINE_SOURCE.match(/private relief!: Target;/g) ?? []
    expect(declarations).toHaveLength(1)
  })

  it('lists the coverage pair LAST in docTargets, behind the marker and last-touch pairs', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private docTargets(): Target[] {', 'private createDocument(')
    const openIndex = body.indexOf('return [')
    expect(openIndex).toBeGreaterThanOrEqual(0)
    const entries = splitTopLevel(extractBracket(body, openIndex + 'return '.length))
    // SPIKE 001: the coverage pair closes the list, so the sheet wipe clears it
    // too. 64-24: the last-touch pair sits immediately before it; 261206-gjh:
    // the surface-marker pair inserts between them (marker sixth, coverage
    // still last), and the thickness keeps its single view before both.
    const last = entries.length - 1
    expect(entries[last]).toBe('this.cover.write')
    expect(entries[last - 1]).toBe('this.cover.read')
    expect(entries[last - 2]).toBe('this.marker.write')
    expect(entries[last - 3]).toBe('this.marker.read')
    expect(entries[last - 4]).toBe('this.lastTouch.write')
    expect(entries[last - 5]).toBe('this.lastTouch.read')
    // 261222-fhh Law 2: the equalized live relief scratch sits right after
    // the sheet thickness, then the direct path's four transient targets
    // (reliefStart, reliefRead, strokeFilm, strokeFilmRead). The lowercase
    // 'relief' filter counts this.relief, this.reliefStart and
    // this.reliefRead — liveReliefEq carries a capital R.
    expect(entries[last - 6]).toBe('this.strokeFilmRead')
    expect(entries[last - 7]).toBe('this.strokeFilm')
    expect(entries[last - 8]).toBe('this.reliefRead')
    expect(entries[last - 9]).toBe('this.reliefStart')
    expect(entries[last - 10]).toBe('this.liveReliefEq')
    expect(entries[last - 11]).toBe('this.relief')
    expect(entries[last - 12]).toBe('this.smearCanvas')
    expect(entries.filter((entry) => entry.includes('relief'))).toHaveLength(3)
    expect(entries.filter((entry) => entry.includes('lastTouch'))).toHaveLength(2)
    expect(entries.filter((entry) => entry.includes('marker'))).toHaveLength(2)
    // clear() and resetSheet() both wipe every non-paper document target.
    const wipes = ENGINE_SOURCE.match(
      /for \(const t of this\.docTargets\(\)\) if \(t !== this\.paper\) this\.g\.clearTarget\(t\);/g,
    ) ?? []
    expect(wipes).toHaveLength(2)
  })
})

// ---------------------------------------------------------------------------
// 2. The positional undo pairing (MED-18)
// ---------------------------------------------------------------------------

describe('undo pool pairing (MED-18)', () => {
  it("keeps pool 0's formats, snapshotLayers() and the undo layer map the same length with last-touch fifth, marker sixth and coverage last", () => {
    // Pool 0's formats, from allocateHistory().
    const historyBody = sliceBetween(ENGINE_SOURCE, 'private allocateHistory() {', 'private docTargets()')
    const formatsAt = historyBody.indexOf('formats: [')
    expect(formatsAt, 'pool 0 formats array not found').toBeGreaterThanOrEqual(0)
    const formats = splitTopLevel(extractBracket(historyBody, formatsAt + 'formats: '.length))
    expect(formats).toEqual([
      'HALF_FLOAT_RGBA',
      'HALF_FLOAT_RGBA',
      'HALF_FLOAT_R',
      'HALF_FLOAT_R',
      'FLOAT_R',
      'HALF_FLOAT_RGBA',
      'HALF_FLOAT_R',
    ])

    // snapshotLayers()'s return, in protect() order.
    const snapshotBody = sliceBetween(ENGINE_SOURCE, 'private snapshotLayers() {', 'private drawSplat(')
    const returnAt = snapshotBody.indexOf('return [')
    expect(returnAt, 'snapshotLayers return array not found').toBeGreaterThanOrEqual(0)
    const snapshot = splitTopLevel(extractBracket(snapshotBody, returnAt + 'return '.length))
    expect(snapshot).toEqual([
      'this.ink.read.views[0]',
      'this.ink.read.views[1]',
      'this.wet.read.views[0]',
      'this.relief.views[0]',
      'this.lastTouch.read.views[0]',
      'this.marker.read.views[0]',
      'this.cover.read.views[0]',
    ])

    // travel()'s pool-0 layer map entry.
    const travelBody = sliceBetween(ENGINE_SOURCE, 'private travel(', 'private notifyHistory()')
    const layersAt = travelBody.indexOf('const layers = [')
    expect(layersAt, 'travel layer map not found').toBeGreaterThanOrEqual(0)
    const pools = splitTopLevel(extractBracket(travelBody, layersAt + 'const layers = '.length))
    expect(pools).toHaveLength(2)
    const pool0 = splitTopLevel(extractBracket(pools[0]!, 0))
    expect(pool0).toEqual([
      '[ink.read.views[0], ink.write.views[0]]',
      '[ink.read.views[1], ink.write.views[1]]',
      '[wet.read.views[0], wet.write.views[0]]',
      '[this.relief.views[0]]',
      '[this.lastTouch.read.views[0], this.lastTouch.write.views[0]]',
      '[this.marker.read.views[0], this.marker.write.views[0]]',
      '[this.cover.read.views[0], this.cover.write.views[0]]',
    ])

    // The three lists are positionally paired: equal length, same last index.
    expect(snapshot).toHaveLength(formats.length)
    expect(pool0).toHaveLength(formats.length)
    expect(snapshot[snapshot.length - 1]).toBe('this.cover.read.views[0]')
    expect(pool0[pool0.length - 1]).toBe('[this.cover.read.views[0], this.cover.write.views[0]]')
    // 64-24: the last-touch read half is the FIFTH entry in every list;
    // 261206-gjh: the marker read half is the SIXTH.
    expect(formats[formats.length - 3]).toBe('FLOAT_R')
    expect(snapshot[snapshot.length - 3]).toBe('this.lastTouch.read.views[0]')
    expect(pool0[pool0.length - 3]).toBe('[this.lastTouch.read.views[0], this.lastTouch.write.views[0]]')
    expect(formats[formats.length - 2]).toBe('HALF_FLOAT_RGBA')
    expect(snapshot[snapshot.length - 2]).toBe('this.marker.read.views[0]')
    expect(pool0[pool0.length - 2]).toBe('[this.marker.read.views[0], this.marker.write.views[0]]')
    // The thickness stays a single framebuffer, not a ping-pong pair:
    // History.swap reads fbs[0] and writes every framebuffer in the entry.
    expect(pool0[pool0.length - 4]).toBe('[this.relief.views[0]]')
    expect(pool0[pool0.length - 4]!.match(/views\[0\]/g)).toHaveLength(1)
    // Coverage, the marker and the last-touch memory are pool 0's three
    // double-buffered document layers: each entry carries both halves, so an
    // advection, a stamp or a touch write cannot outrun undo.
    expect(pool0[pool0.length - 1]!.match(/views\[0\]/g)).toHaveLength(2)
    expect(pool0[pool0.length - 2]!.match(/views\[0\]/g)).toHaveLength(2)
    expect(pool0[pool0.length - 3]!.match(/views\[0\]/g)).toHaveLength(2)
  })
})

// ---------------------------------------------------------------------------
// 3. WholeDoc carry, and the resize copy
// ---------------------------------------------------------------------------

describe('WholeDoc carry (MED-18.adjacency)', () => {
  it("adds 'relief' to the LayerId union and the WholeDoc layer record", () => {
    // 64-14 appends 'cover' after 'relief', 64-24 appends 'lastTouch' and
    // 261206-gjh appends 'marker'; the relief entry must stay present.
    expect(ENGINE_SOURCE).toContain(
      "export type LayerId = 'inkA' | 'inkB' | 'fixedA' | 'fixedB' | 'wet' | 'relief' | 'cover' | 'lastTouch' | 'marker';",
    )
    // WholeDoc.layers is Record<LayerId, Uint16Array | Float32Array> (64-24
    // widens it for the exact-float last-touch layer), so the union is the record.
    expect(ENGINE_SOURCE).toContain('layers: Record<LayerId, Uint16Array | Float32Array>')
  })

  it('captures the layer as a single channel and uploads it back as gl.RED', () => {
    expect(ENGINE_SOURCE).toContain('relief: read(this.relief.views[0], 1)')
    expect(ENGINE_SOURCE).toContain('up(this.relief.tex[0], gl.RED, whole.layers.relief);')
  })

  it('copies the overlapping thickness forward on a resize', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'resizeDocument(w: number, h: number) {', 'const shift = ')
    expect(body).toContain('relief: this.relief')
    expect(body).toContain('copy(old.relief, [this.relief]);')
    // 64-24: the last-touch pair rides the same resize copy into both halves
    // (the read half is the source, exactly like coverage).
    expect(body).toContain('lastTouch: this.lastTouch.read')
    expect(body).toContain('copy(old.lastTouch, [this.lastTouch.read, this.lastTouch.write]);')
  })
})

// ---------------------------------------------------------------------------
// 4. Thickness is engine-internal: nothing persisted names it
// ---------------------------------------------------------------------------

describe('engine-only state (MED-14 prohibitions)', () => {
  it('no module and no Rust file outside the engine names the thickness layer', () => {
    const roots = [
      join(REPO_ROOT, 'packages', 'efx-watercolor', 'src'),
      join(REPO_ROOT, 'app', 'src'),
      join(REPO_ROOT, 'app', 'src-tauri', 'src'),
    ]
    const offEngine = roots
      .flatMap((root) => (statSync(root).isDirectory() ? collectFiles(root, ['.ts', '.tsx', '.rs']) : []))
      .filter((file) => file !== resolve(HERE, 'Engine.ts') && !file.endsWith('.test.ts') && !file.endsWith('.test.tsx'))

    const offenders = offEngine.filter((file) => {
      const text = readFileSync(file, 'utf8')
      return (
        /layers\.relief/.test(text) ||
        /layers\[['"]relief['"]\]/.test(text) ||
        // 261229-fu7: word-anchored, exempting only the photo-placement marker's
        // `reliefDepth` JSON field (a document key validated in Rust, not the
        // engine's thickness layer).
        (file.endsWith('.rs') && /\brelief(?!Depth)/i.test(text)) ||
        // 64-24 (D-24): the last-touch channel is engine state too — no
        // parser, Rust file or app module may name it (frame cache 0 B).
        /layers\.lastTouch/.test(text) ||
        /layers\[['"]lastTouch['"]\]/.test(text) ||
        (file.endsWith('.rs') && /lasttouch/i.test(text))
      )
    })
    expect(offenders).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 5. The relief shader mirrors stampFS's footprint
// ---------------------------------------------------------------------------

// The footprint half of stampFS — one source both programs must declare, so a
// tip change can never diverge between the pigment stamp and the deposit.
const FOOTPRINT_UNIFORMS = [
  'uAspect', 'uAxis', 'uGrain', 'uGrainThr', 'uJitter', 'uPaper', 'uPoint',
  'uRadius', 'uRough', 'uRound', 'uTip', 'uTipAspect', 'uTipRotation',
].sort()
const PAPER_GATE = 'f *= mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);'
const ROTATION_FORMULA = 'vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));'

describe('reliefFS (MED-14)', () => {
  it('declares exactly the stamp footprint uniforms plus uAmount, and one output', () => {
    const stamp = uniformNames(shaderSource('stampFS'))
    const relief = uniformNames(shaderSource('reliefFS'))
    // stampFS = the footprint + the two colour outputs.
    expect(stamp).toEqual([...FOOTPRINT_UNIFORMS, 'uColor0', 'uColor1'].sort())
    // reliefFS = the same footprint + the deposit amount only (pure thickness).
    expect(relief).toEqual([...FOOTPRINT_UNIFORMS, 'uAmount'].sort())
    expect(shaderSource('reliefFS')).not.toContain('layout(location=1)')
    expect(shaderSource('reliefFS')).toContain('o0 = vec4(uAmount * f);')
  })

  it('is a pure thickness deposit: no tooth uniform, gate or coverage sample (261220-gs6)', () => {
    const relief = shaderSource('reliefFS')
    expect(relief).toContain('uniform sampler2D uTip, uPaper;')
    expect(relief).toContain('uniform float uAmount;')
    for (const token of ['uTooth', 'uCover', 'toothGate', 'toothVisibility', 'TOOTH_GATE_GLSL']) {
      expect(relief, `unexpected token in reliefFS: ${token}`).not.toContain(token)
    }
  })

  it('applies the same paper-tooth gate, rotation and dry re-threshold as stampFS', () => {
    const stamp = shaderSource('stampFS')
    const relief = shaderSource('reliefFS')
    expect(stamp).toContain(PAPER_GATE)
    expect(relief).toContain(PAPER_GATE)
    expect(relief).toContain(ROTATION_FORMULA)
    expect(relief).toContain('float th = uRough * 0.45;')
    expect(relief).toContain('float dry = smoothstep(th, th + 0.02, t);')
    expect(relief).toContain('float sharp = mix(t, dry, step(0.0001, uRough));')
  })
})

// ---------------------------------------------------------------------------
// 5b. The ONE shared thickness-gated paper-tooth gate (67-07, PROJ-15 / D-06)
// ---------------------------------------------------------------------------

describe('shared thickness-gated paper-tooth gate (PROJ-15)', () => {
  it('defines exactly one TOOTH_GATE_GLSL const interpolated twice (toothHelpers + bristleReliefUnifiedSource)', () => {
    expect(SHADERS_SOURCE.match(/const TOOTH_GATE_GLSL = /g) ?? []).toHaveLength(1)
    // 261220-gs6: the snippet entered toothHelpers only (displaySource); the
    // deposits no longer carry it. 261222-fhh Law 2: bristleReliefUnifiedSource
    // interpolates it too (evalBase/paintedWeight in the direct path).
    expect(SHADERS_SOURCE.match(/\$\{TOOTH_GATE_GLSL\}/g) ?? []).toHaveLength(2)
    expect(SHADERS_SOURCE).toContain('const toothHelpers = `${TOOTH_GATE_GLSL}')
    const relief = shaderSource('reliefFS')
    const decal = shaderSource('decalReliefFS')
    for (const source of [relief, decal]) {
      for (const token of ['TOOTH_GATE_GLSL', 'toothGate', 'toothVisibility']) {
        expect(source, `unexpected token in the deposit: ${token}`).not.toContain(token)
      }
    }
  })

  it('holds the shared gate body: tooth constants, burial thickness and toothVisibility via glslFloat', () => {
    const decl = SHADERS_SOURCE.indexOf('const TOOTH_GATE_GLSL = ')
    expect(decl).toBeGreaterThanOrEqual(0)
    const open = SHADERS_SOURCE.indexOf('`', decl)
    const close = SHADERS_SOURCE.indexOf('`;', open + 1)
    expect(open).toBeGreaterThan(decl)
    expect(close).toBeGreaterThan(open)
    const snippet = SHADERS_SOURCE.slice(open + 1, close)
    expect(snippet).toContain('const float DECAL_RELIEF_TOOTH_WEIGHT = ${glslFloat(DECAL_RELIEF_TOOTH_WEIGHT)};')
    expect(snippet).toContain('const float DECAL_RELIEF_PAPER_HEIGHT_MID = ${glslFloat(DECAL_RELIEF_PAPER_HEIGHT_MID)};')
    expect(snippet).toContain('const float TOOTH_BURIAL_THICKNESS = ${glslFloat(TOOTH_BURIAL_THICKNESS)};')
    expect(snippet).toContain('float toothGate(float above){')
    expect(snippet).toContain('  return 1.0 - smoothstep(0.0, 1.0, above);')
    expect(snippet).toContain('float toothVisibility(float thickness){')
    expect(snippet).toContain('  return toothGate(clamp(thickness / TOOTH_BURIAL_THICKNESS, 0.0, 1.0));')
  })

  it('drives every display variant: toothVisibility + reliefTooth wrapping the four emboss taps (261220-gs6)', () => {
    for (const variant of [displayFS, displayLayerFS, displaySurfaceFS, displaySurfaceLayerFS]) {
      expect(variant).toContain('float toothVisibility(float thickness){')
      expect(variant).toContain('float reliefTooth(vec2 uv, float thickness){')
      expect(variant).toContain(
        '  return thickness * (1.0 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thickness) * (texture(uPaper, uv).g - DECAL_RELIEF_PAPER_HEIGHT_MID));',
      )
      // 1 definition + 4 emboss central-difference taps.
      expect(variant.match(/reliefTooth\(/g) ?? []).toHaveLength(5)
    }
    for (const surface of [displaySurfaceFS, displaySurfaceLayerFS]) {
      // 261222-fhh Law 1: the paper term is CENTER-FROZEN (solidSurfC) — the
      // tooth visibility visC is computed once before the taps.
      expect(surface).toContain(
        'float solidSurfC(float T, float tooth, float amp, float visC){\n  return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;\n}',
      )
    }
  })
})

// ---------------------------------------------------------------------------
// 6. The per-dab deposit and the Lift erosion
// ---------------------------------------------------------------------------

describe('relief deposit (MED-14)', () => {
  it('binds the footprint from one private helper shared by the stamp and the relief draw', () => {
    expect(ENGINE_SOURCE.match(/private bindFootprint\(/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE).toContain('relief: this.g.program(S.reliefFS),')
    const drawStamp = sliceBetween(ENGINE_SOURCE, 'private drawStamp(', 'private drawRelief(')
    expect(drawStamp).toContain('this.bindFootprint(')
    // The stamp no longer binds the footprint uniforms itself.
    expect(drawStamp).not.toContain('gl.uniform1f(p.u.uTipAspect')
    const drawRelief = sliceBetween(ENGINE_SOURCE, 'private drawRelief(', 'private brushRelief(')
    expect(drawRelief).toContain('this.bindFootprint(')
    expect(drawRelief).toContain('gl.uniform1f(p.u.uAmount, amount);')
    expect(drawRelief).toContain('g.draw(this.relief, rect)')
    // 261220-gs6: the deposit is pure thickness — no tooth or coverage bind.
    expect(drawRelief).not.toContain('uCover')
    expect(drawRelief).not.toContain('uTooth')
    expect(drawRelief).not.toContain('tooth')
  })

  it('deposits once per dab inside the brush callback, after the ink and before the wet branch', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    // 261222-sdc: a light pen (p <= 0.25) lays no thickness; 0.28 exactly at
    // 0.60 (the T_bury anchor); full pressure reaches the delivered depth
    // (reliefTaper(1) === 1, the old full-press factor). The taper lives
    // ONCE in toothGate.ts and is imported — never a private copy here.
    // 261225-gdd: the pressure→thickness gain wraps the effective base press
    // in both deposit sites; ridgeBasePress / reliefTaper remain the ONE base
    // press authority (dig keeps the plain taper, brush the ridge base).
    expect(ENGINE_SOURCE).toContain('const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));')
    expect(ENGINE_SOURCE).not.toContain('EMBOSS_PRESS_FLOOR')
    expect(ENGINE_SOURCE).not.toContain('embossPress')
    expect(ENGINE_SOURCE.match(/const reliefPress = thicknessGain\(P\.reliefPressure, solidDig \? 1 : reliefTaper\(pr\)\);/g) ?? []).toHaveLength(1)
    expect(brush).toContain('const basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);')
    expect(brush).toContain('const reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress);')
    // Solid Bristle corrective (261206-gjh) / quick 261206-q3u: the solid
    // response deposits its film at a FIXED reference (the UI row 2); since
    // q3u the dab amount is itself pressure-free (the conc gate), so the
    // reference is applied directly — no pressure division remains. The live
    // Emboss row scales only the display, so the row is applied exactly once.
    // Every other brush keeps the generic law.
    expect(brush).toContain('const reliefAmount = solidFilm')
    expect(brush).toContain('? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN')
    expect(brush).not.toContain('(amount / (0.4 + 0.6 * pr))')
    expect(brush).toContain(': P.emboss * amount * RELIEF_GAIN * reliefPress;')
    expect(ENGINE_SOURCE.match(/: P\.emboss \* amount \* RELIEF_GAIN \* reliefPress;/g) ?? []).toHaveLength(2)
    const seam = brush.indexOf("// spec 06: the cover pass draws here, before this dab's deposit")
    const inkAt = brush.indexOf('this.brushInk(')
    const reliefAt = brush.indexOf('this.brushRelief(')
    const wetAt = brush.indexOf('if (wet > 0) this.brushWet(')
    expect(seam, 'the spec-06 seam comment is missing').toBeGreaterThanOrEqual(0)
    expect(inkAt).toBeGreaterThan(seam)
    expect(reliefAt).toBeGreaterThan(inkAt)
    expect(wetAt).toBeGreaterThan(reliefAt)
    // Post-UAT 2026-11-21: a bristle response deposits through the gather's
    // real coverage; every other response keeps reliefFS's footprint.
    expect(brush).toContain(
      'if (bristle) this.bristleReliefPass(tip.x, tip.y, tip.r, tip.angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1), ridgeAmount);',
    )
    expect(brush).toContain(
      'else this.brushRelief(tip.x, tip.y, tip.r, tip.angle, reliefAmount, dryness, grainThr);',
    )
  })

  it('blends the deposit additively and draws only into the thickness target', () => {
    const brushRelief = sliceBetween(ENGINE_SOURCE, 'private brushRelief(', 'private reliefErode(')
    expect(brushRelief).toContain('gl.enable(gl.BLEND);')
    expect(brushRelief).toContain('gl.blendEquation(gl.FUNC_ADD);')
    expect(brushRelief).toContain('gl.blendFunc(gl.ONE, gl.ONE);')
    expect(brushRelief).toContain('this.drawRelief(')
    expect(brushRelief).toContain(
      'this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush);',
    )
    expect(brushRelief).not.toContain('this.ink')
    // brushInk already protected the identical rect in this same callback.
    expect(brushRelief).not.toContain('touch(')
  })

  it('Lift erodes thickness with the same rect and amount under ZERO / ONE_MINUS_SRC_COLOR', () => {
    const lift = sliceBetween(ENGINE_SOURCE, 'private lift(', 'private dryTau()')
    expect(lift).toContain('gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);')
    const fixedAt = lift.indexOf('g.draw(this.fixed, rect)')
    const reliefAt = lift.indexOf('this.drawRelief(')
    const offAt = lift.indexOf('gl.disable(gl.BLEND);')
    expect(fixedAt).toBeGreaterThanOrEqual(0)
    expect(reliefAt).toBeGreaterThan(fixedAt)
    expect(offAt).toBeGreaterThan(reliefAt)
    expect(lift).toContain('this.drawRelief(amount, x, y, r, angle, 0, 0, b, rect, 0, 0);')
  })

  it('dilutes thickness per dab for the water tools (261223-nih): watercolor-group brush + Water tool', () => {
    // The brush case: a watercolor-group brush erodes the thickness through
    // reliefErode AFTER brushWet, on the wet stamp's own footprint (same
    // radius expression, angle, grain, grainThr and round b.wetRound). The
    // order is undo-safe: brushWet's touch snapshotted the identical rect.
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush).toContain("brushGroupOf(b) === 'watercolor'")
    const wetAt = brush.indexOf('if (wet > 0) this.brushWet(')
    const brushDiluteAt = brush.indexOf(
      'this.reliefErode(tip.x, tip.y, tip.r * (1 + 0.12 * b.wetRound), tip.angle, dilute, dryness, grainThr, b.wetRound);',
    )
    expect(wetAt, 'the wet pass line is missing').toBeGreaterThanOrEqual(0)
    expect(brushDiluteAt, 'the watercolor dilute erode is missing').toBeGreaterThan(wetAt)
    // The Water tool: the case itself is the gate; same footprint as its
    // brushWet line (round Math.max(b.wetRound, 0.3)).
    // 261226-qeu: case 'blender' falls through into case 'brush' — the water
    // slice now runs straight to lift.
    const water = sliceBetween(ENGINE_SOURCE, "case 'water': {", "case 'lift': {")
    expect(water).toContain('const dilute = reliefDilute(amp);')
    expect(water).toContain(
      'this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3));',
    )
    const waterWetAt = water.indexOf('this.brushWet(dx, dy, dr, angle, amp, Math.max(b.wetRound, 0.3), dryness, grainThr);')
    const waterDiluteAt = water.indexOf('this.reliefErode(dx, dy, dr, angle, dilute,')
    expect(waterWetAt, 'the Water tool wet line is missing').toBeGreaterThanOrEqual(0)
    expect(waterDiluteAt, 'the Water tool dilute erode is missing').toBeGreaterThan(waterWetAt)
    // The trailing round argument: drawRelief forwards it to bindFootprint's
    // round slot, reliefErode forwards it to drawRelief (default 0 keeps
    // every other caller byte-identical).
    const drawRelief = sliceBetween(ENGINE_SOURCE, 'private drawRelief(', 'private brushRelief(')
    expect(drawRelief).toContain('jitter: number = b.stampJitter ?? 0, round: number = 0)')
    expect(drawRelief).toContain('this.bindFootprint(p, x, y, r, angle, round, grain, grainThr, b, rough, jitter);')
    const erode = sliceBetween(ENGINE_SOURCE, 'private reliefErode(', 'private bristleReliefErode(')
    expect(erode).toContain('round: number = 0)')
    expect(erode).toContain(
      'this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush, undefined, undefined, undefined, round);',
    )
    // The import wiring: the './toothGate' import carries reliefDilute and the
    // './brushes' import carries brushGroupOf.
    expect(ENGINE_SOURCE).toContain(
      "import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, thicknessGain, tiltAcross } from './toothGate';",
    )
    expect(ENGINE_SOURCE).toContain(
      "import { BRUSH_PRESETS, brushGroupOf, brushTipCacheKey, buildBrush, isBristleResponse, isStudyTipTexture, isSurfaceBristleResponse, tipRowsForUpload, type Brush } from './brushes';",
    )
  })
})

// ---------------------------------------------------------------------------
// 7. Thickness never flows, and no other tool deposits it
// ---------------------------------------------------------------------------

describe('thickness never flows (MED-14 prohibitions)', () => {
  it('no step, fill or vector path reads or writes the thickness target', () => {
    const step = sliceBetween(ENGINE_SOURCE, 'private step(dt: number) {', 'private drawDisplay(')
    expect(step, 'the fluid step must not touch thickness').not.toContain('this.relief')
    const fill = sliceBetween(ENGINE_SOURCE, 'fillStep(from: number', 'fillEnd()')
    expect(fill, 'the bucket fill must not touch thickness').not.toContain('this.relief')
    const vector = collectFiles(join(REPO_ROOT, 'packages', 'efx-watercolor', 'src', 'vector'), ['.ts'])
      .filter((file) => !file.endsWith('.test.ts'))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n')
    expect(vector, 'a vector stroke deposits no thickness').not.toContain('relief')
  })

  it('draws relief from exactly five drawRelief sites: the deposit, the signed erode and the Replace pre-deposit pair, the Lift erosion and the two reliefDig passes', () => {
    expect(ENGINE_SOURCE.match(/this\.brushRelief\(/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/this\.drawRelief\(/g) ?? []).toHaveLength(5)
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush.match(/this\.brushRelief\(/g) ?? []).toHaveLength(1)
    // Post-UAT 2026-11-21: the bristle thickness deposit is the gather's
    // coverage, called once from the same guarded slot.
    expect(ENGINE_SOURCE.match(/this\.bristleReliefPass\(/g) ?? []).toHaveLength(1)
    expect(brush.match(/this\.bristleReliefPass\(/g) ?? []).toHaveLength(1)
    // Quick 261123-hr5 + quick 261220-owk + 261223-nih: the erode pair,
    // called from the signed negative half, the progressive Replace
    // pre-deposit pair and the water dilution (the brush watercolor gate +
    // the Water tool). Quick 261225-o78 deleted the Blender's watercolor arm
    // (the blender is colour-medium only — no relief erode).
    expect(ENGINE_SOURCE.match(/this\.reliefErode\(/g) ?? []).toHaveLength(4)
    expect(ENGINE_SOURCE.match(/this\.bristleReliefErode\(/g) ?? []).toHaveLength(2)
    expect(brush.match(/this\.reliefErode\(/g) ?? []).toHaveLength(3)
    expect(brush.match(/this\.bristleReliefErode\(/g) ?? []).toHaveLength(2)
  })
})

// Post-UAT (2026-11-21) — the emboss must follow the REAL bristle mark.
// reliefFS's solid base-footprint boundary sat inside a feathered, hairy
// stroke and lit as a dark/white seam at big sizes. The bristle response now
// deposits thickness through a third BRISTLE_GATHER consumer whose mask is the
// gather's own coverage — the exact weight the ink deposit moved by.
describe('bristleReliefFS — thickness follows the real bristle mark', () => {
  it('composes the ONE gather snippet and writes uAmount × coverage to one output', () => {
    const relief = shaderSource('bristleReliefFS')
    expect(relief).toContain('${BRISTLE_GATHER}')
    expect(relief).toContain('uniform float uAmount;')
    expect(relief).toContain('float a = clamp(gatherBristle(vUv).coverage, 0.0, 1.0);')
    expect(relief).toContain('o0 = vec4(uAmount * a + edgeTerm);')
    expect(relief).not.toContain('layout(location=1)')
    // The deposit's own square cull, never a wider stamp rect.
    expect(relief).toContain('if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;')
  })

  it('registers outside the pinned literal and binds the shared gather', () => {
    expect(ENGINE_SOURCE).toContain(
      'this.programs.bristleRelief = this.g.program(S.bristleReliefNeutralFS);',
    )
    const pass = sliceBetween(
      ENGINE_SOURCE,
      'private bristleReliefPass(',
      'private reliefErode(',
    )
    expect(pass).toContain('this.bindGather(p, x, y, r, angle, pr, alongPx, endCap);')
    expect(pass).toContain('gl.uniform1f(p.u.uAmount!, amount);')
    expect(pass).toContain('gl.blendFunc(gl.ONE, gl.ONE);')
    expect(pass).toContain('g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));')
    // It draws the thickness target only: no ink, no coverage, no snapshot.
    expect(pass).not.toContain('this.ink')
    expect(pass).not.toContain('this.cover')
    expect(pass).not.toContain('bristleSnapshot(')
  })
})

// ---------------------------------------------------------------------------
// 9. Signed emboss (quick 261123-hr5): the negative half SUBTRACTS thickness
// ---------------------------------------------------------------------------

// The artist's row spans -15..15: negative smooths a dry impasto and keeps the
// paint. The erode is the Lift blend law (destination minus the relief mask),
// gated ONLY by the recorded emboss sign — paint never auto-erodes the relief
// under its own coverage (GAP-1). Undo rides the dab's own touch: both erode
// passes draw after brushInk / bristleInk protected the identical rect, so no
// new protection site exists.
describe('signed emboss (quick 261123-hr5)', () => {
  it('declares the signed erode gain beside the Lift erode constant', () => {
    expect(ENGINE_SOURCE).toContain('const RELIEF_ERODE = 0.5;')
    expect(ENGINE_SOURCE).toMatch(/const RELIEF_ERODE_NEGATIVE = [0-9.]+;/)
  })

  it('branches on the sign after the untouched positive deposit, before the wet pass', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    const positiveAt = brush.indexOf('} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {')
    const erodeAt = brush.indexOf('else if (reliefAmount < 0) {')
    const wetAt = brush.indexOf('if (wet > 0) this.brushWet(')
    expect(positiveAt, 'positive deposit gate missing').toBeGreaterThanOrEqual(0)
    expect(erodeAt, 'signed erode branch missing').toBeGreaterThan(positiveAt)
    expect(wetAt, 'wet pass missing after the signed slot').toBeGreaterThan(erodeAt)
    const erodeBranch = brush.slice(erodeAt, wetAt)
    expect(erodeBranch).toContain('const erodeAmount = Math.min(1, -reliefAmount * RELIEF_ERODE_NEGATIVE);')
    expect(erodeBranch).toContain(
      'if (bristle) this.bristleReliefErode(tip.x, tip.y, tip.r, tip.angle, erodeAmount, contactPr, alongPx, this.bristleEndCap);',
    )
    expect(erodeBranch).toContain(
      'else this.reliefErode(tip.x, tip.y, tip.r, tip.angle, erodeAmount, dryness, grainThr);',
    )
    // GAP-1: the erode is gated by the recorded sign only — no coverage, no
    // ink and no settled-pigment term may appear in the branch.
    expect(erodeBranch).not.toContain('this.cover')
    expect(erodeBranch).not.toContain('this.ink')
    expect(erodeBranch).not.toContain('this.fixed')
  })

  it('subtracts thickness in reliefErode under ZERO / ONE_MINUS_SRC_COLOR into the thickness target only', () => {
    const erode = sliceBetween(ENGINE_SOURCE, 'private reliefErode(', 'private bristleReliefErode(')
    expect(erode).toContain('gl.enable(gl.BLEND);')
    expect(erode).toContain('gl.blendEquation(gl.FUNC_ADD);')
    expect(erode).toContain('gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);')
    expect(erode).toContain('this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush, undefined, undefined, undefined, round);')
    expect(erode).not.toContain('this.ink')
    expect(erode).not.toContain('this.fixed')
    expect(erode).not.toContain('this.cover')
    // brushInk already protected the identical rect in this same callback.
    expect(erode).not.toContain('touch(')
  })

  it('subtracts through the bristle gather for a bristle response, thickness target only', () => {
    const erode = sliceBetween(ENGINE_SOURCE, 'private bristleReliefErode(', 'private brushInk(')
    expect(erode).toContain("const p = this.gatherProgram('bristleRelief');")
    expect(erode).toContain('this.bindGather(p, x, y, r, angle, pr, alongPx, endCap);')
    expect(erode).toContain('gl.uniform1f(p.u.uAmount!, amount);')
    expect(erode).toContain('gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);')
    expect(erode).toContain('g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));')
    expect(erode).not.toContain('this.ink')
    expect(erode).not.toContain('this.cover')
    expect(erode).not.toContain('bristleSnapshot(')
  })
})

// ---------------------------------------------------------------------------
// 9b. Progressive Replace (quick 261220-owk): c' = c·(1 − λ·a) + a·reliefAmount
// ---------------------------------------------------------------------------

// The progressive per-stroke Replace amount: inside the positive deposit
// half, BEFORE the dab deposits its own thickness, the existing erode
// primitives suppress the relief under the dab through the same gather /
// brush coverage (blend ZERO / ONE_MINUS_SRC_COLOR, amount = λ). λ 0 skips
// the erode draw entirely — the additive deposit stays byte-identical. The
// open layer receives the erode on layerRelief; quick 261221-fte makes the
// weight per texel — the layer film's Y lane carries λ·cover, and the merge
// relief pass and the live reliefAt both read (1 − layerReplaceW).
describe('progressive Replace (quick 261220-owk)', () => {
  it('gates the pre-deposit erode pair inside the positive half before the deposit calls', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush).toContain('const replace = P.reliefReplace * s.replaceDrive;')
    expect(brush).toContain('if (replace > 0) {')
    expect(brush).toContain(
      'if (bristle) this.bristleReliefErode(tip.x, tip.y, tip.r, tip.angle, replace, contactPr, alongPx, this.bristleEndCap);',
    )
    expect(brush).toContain(
      'else this.reliefErode(tip.x, tip.y, tip.r, tip.angle, replace, dryness, grainThr);',
    )
    const positiveAt = brush.indexOf('} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {')
    const replaceGateAt = brush.indexOf('if (replace > 0) {')
    const depositAt = brush.indexOf('this.bristleReliefPass(tip.x, tip.y, tip.r, tip.angle, reliefAmount')
    expect(positiveAt, 'positive deposit gate missing').toBeGreaterThanOrEqual(0)
    expect(replaceGateAt, 'Replace gate missing').toBeGreaterThan(positiveAt)
    expect(replaceGateAt, 'Replace gate must precede the deposit').toBeLessThan(depositAt)
  })

  it('derives the per-dab lightness drive — inverted pen pressure, dedicated mouse speed EMA', () => {
    const constants = sliceBetween(
      ENGINE_SOURCE,
      'const REPLACE_SPEED_SMOOTHING',
      '// WebGL2 enum values',
    )
    expect(constants).toContain('const REPLACE_SPEED_SMOOTHING = 1 / 0.15;')
    expect(constants).toContain('const REPLACE_SPEED_LO = 1.0;')
    expect(constants).toContain('const REPLACE_SPEED_HI = 4.0;')
    expect(ENGINE_SOURCE).toContain('function speedDrive(speed: number): number {')
    expect(ENGINE_SOURCE).toContain(
      'return clamp((speed - REPLACE_SPEED_LO) / (REPLACE_SPEED_HI - REPLACE_SPEED_LO), 0, 1);',
    )
    const input = sliceBetween(ENGINE_SOURCE, 'private processInput(', 'private trace(')
    expect(input).toContain('s.replaceSpeed = 0;')
    expect(input).toContain('s.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : 0;')
    const speedEma =
      's.speed += (len / sdt - s.speed) * (1 - Math.exp(-sdt * SPEED_SMOOTHING));'
    const replaceEma =
      's.replaceSpeed += (len / sdt - s.replaceSpeed) * (1 - Math.exp(-sdt * REPLACE_SPEED_SMOOTHING));'
    expect(input).toContain(replaceEma)
    expect(input).toContain(
      's.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : speedDrive(s.replaceSpeed);',
    )
    expect(input.indexOf(replaceEma), 'replaceSpeed EMA follows the pressure speed EMA').toBeGreaterThan(
      input.indexOf(speedEma),
    )
    expect(ENGINE_SOURCE).toContain('replaceSpeed: 0,')
    expect(ENGINE_SOURCE).toContain('replaceDrive: s.replaceDrive,')
    expect(ENGINE_SOURCE).toContain('s.replaceDrive = dab.replaceDrive;')
    const engineDriveLine = ENGINE_SOURCE.match(/s\.replaceDrive = q\.p >= 0[^\n]*/)?.[0] ?? ''
    expect(engineDriveLine).not.toContain('simPressure')
    expect(engineDriveLine).not.toContain('sizePr')
    expect((ENGINE_SOURCE.match(/REPLACE_SPEED_SMOOTHING/g) ?? []).length).toBe(2)
  })

  it('targets layerRelief when the layer is open and leaves the signed reliefErode body untouched', () => {
    const erode = sliceBetween(ENGINE_SOURCE, 'private bristleReliefErode(', 'private reliefDig(')
    expect(erode).toContain(
      'if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));',
    )
    const signed = sliceBetween(ENGINE_SOURCE, 'private reliefErode(', 'private bristleReliefErode(')
    expect(signed).not.toContain('reliefReplace')
  })

  it('carries the per-texel replace weight through the layer film Y lane', () => {
    expect(ENGINE_SOURCE).not.toContain('uLayerReplace')
    // 261222-fhh: the ONE static read of reliefReplace is the burial gate
    // (burialOn()); the per-dab replace level still comes from
    // P.reliefReplace * s.replaceDrive.
    expect((ENGINE_SOURCE.match(/this\.params\.reliefReplace/g) ?? []).length).toBe(1)
    const burialGate = sliceBetween(ENGINE_SOURCE, 'private burialOn(): boolean', '}')
    expect(burialGate).toContain('this.params.reliefReplace > 0')
    expect((ENGINE_SOURCE.match(/P\.reliefReplace/g) ?? []).length).toBe(1)
    expect((ENGINE_SOURCE.match(/\[HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R\]/g) ?? []).length).toBe(2)
    const layerInk = sliceBetween(ENGINE_SOURCE, 'private bristleLayerInk(', 'private touch(')
    expect(layerInk).toContain('gl.uniform1f(c.u.uReplaceW!, replace);')
    expect(ENGINE_SOURCE).toContain('this.bristleEndCap, replace);')
    expect(shaderSource('strokeLayerReliefFS')).toContain('texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv))')
  })
})

// ---------------------------------------------------------------------------
// 10. Shift-held relief erosion (67-02, PROJ-16, D-12..D-15)
// ---------------------------------------------------------------------------

// The artist's need (D-12..D-15): Shift + drag is a carving tool — the stroke
// DRAWS THE RELIEF DOWN while leaving pigment untouched. Erosion is the
// REVERSED DAB: the negative deposit through reliefFS (drawRelief(-digAmount)
// under FUNC_ADD / ONE / ONE, so the field becomes c' = c − digAmount·f)
// followed by a gl.MAX clamp at c = 0 (drawRelief(0) over the identical
// footprint: dst' = max(c', 0)). One law, no new shader, program or uniform:
// the deposit's own footprint, tooth gate and uniform-set lockstep apply
// as-is. The 261128-pfd smoothing law is gone end-to-end.
describe('Shift-held relief erosion (PROJ-16)', () => {
  it('routes a Shift-held stroke into the dig branch as the first branch of case brush', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    const branchAt = brush.indexOf('if (s.smoothRelief) {')
    expect(branchAt, 'the dig branch is missing').toBeGreaterThanOrEqual(0)
    // FIRST branch of the case: before the brush read and before any bristle
    // seeding, so a dig stroke reads no brush state beyond the active brush and
    // seeds no bristle set.
    expect(branchAt).toBeLessThan(brush.indexOf('const b = this.brush;'))
    expect(branchAt).toBeLessThan(brush.indexOf('isBristleResponse(b)'))
    // 261226-qeu: the case now opens with the Blend seam (the const blend line
    // plus the blend guard) — the dig branch is still the first branch, with
    // no brush read or state write ahead of it. quick 261227-e2b widens the
    // guard's last conjunct with photoBaseBound() (a Blend runs on an
    // untouched photo base).
    const prelude = brush.slice(0, branchAt)
    expect(prelude).toContain("const blend = s.tool === 'blender';")
    expect(prelude).toContain(
      'if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;',
    )
    expect(prelude).not.toContain('const b = this.brush;')
    expect(prelude).not.toContain('this.beginBristles(')
    expect(prelude.match(/const /g) ?? [], 'the prelude carries only the const blend line').toHaveLength(1)
    // From the branch to its break: only the dig dab runs.
    const breakAt = brush.indexOf('break;', branchAt)
    expect(breakAt).toBeGreaterThan(branchAt)
    const branch = brush.slice(branchAt, breakAt)
    // The reversed dab — the normal chain's own arithmetic with solidDig.
    expect(branch).toContain('const b = this.brush;')
    expect(branch).toContain('const solidDig = SOLID_RESPONSE_IDS.has(b.id);')
    expect(branch).not.toContain('solidFilm')
    expect(branch).toContain('const reservoir = 0.25 + 0.75 * Math.exp(-s.travelled / ((1.5 + 3 * P.water) * b.capacity));')
    expect(branch).toContain('const dryness = clamp(b.grain + (1 - b.grain) * clamp((0.5 - reservoir) * 2.5, 0, 1) * 0.6, 0, 1);')
    expect(branch).toContain('const grainThr = 0.74 - 0.45 * pr - 0.05 * P.water;')
    expect(branch).toContain('const conc = 0.15 * Math.exp(P.load * 2.8) * reservoir * (solidDig ? 1 : 0.4 + 0.6 * pr) * b.load;')
    expect(branch).toContain('const norm = clamp(Math.sqrt(0.5 / b.tipMean), 0.7, 2.2);')
    expect(branch).toContain('let amount = conc * Math.min(b.spacing, 1) / 1.8 * norm * dwell / this.samplingScale();')
    expect(branch).toContain('if (amountScale !== 1) amount *= amountScale;')
    expect(branch).toContain('const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));')
    expect(branch).toContain('const reliefAmount = solidDig')
    expect(branch).toContain('? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN')
    expect(branch).toContain(': P.emboss * amount * RELIEF_GAIN * reliefPress;')
    // digAmount = Math.abs(reliefAmount), never capped: the subtraction law
    // clamps at c = 0 by construction and Emboss 0 yields digAmount 0.
    expect(branch).toContain('const digAmount = Math.abs(reliefAmount);')
    expect(branch).not.toContain('Math.min(1, Math.abs(reliefAmount))')
    // Emboss 0 / amount 0 stays neutral: no eachDab call, no rng, no touch, no draw.
    expect(branch).toContain(
      'if (digAmount > 0) this.eachDab(s, x, y, r, (dx, dy, dr, angle) => this.reliefDig(dx, dy, dr, angle, digAmount, dryness, grainThr));',
    )
    expect(branch.match(/this\.eachDab\(/g) ?? []).toHaveLength(1)
    expect(branch.match(/this\.reliefDig\(/g) ?? []).toHaveLength(1)
    // The dig paints nothing, lays no coverage and never wakes the sim.
    for (const token of [
      'brushInk', 'coverageDeposit', 'coverPass', 'brushWet', 'bristleReliefPass',
      'bristleTravel', 'carrierPass', 'beginBristles', 'splatVelocity', 'this.rng(', 'Math.random',
    ]) {
      expect(branch, `a dig dab must not reach ${token}`).not.toContain(token)
    }
  })

  it('draws the dig as the negative deposit through reliefFS then clamps at c >= 0 with gl.MAX', () => {
    expect(ENGINE_SOURCE.match(/private reliefDig\(/g) ?? []).toHaveLength(1)
    const dig = sliceBetween(ENGINE_SOURCE, 'private reliefDig(', 'private brushInk(')
    // Undo protection first: pool 0 snapshots this.relief; wake=false keeps
    // the fluid sim asleep.
    expect(dig).toContain('this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5), false);')
    const ordered = [
      'gl.enable(gl.BLEND);',
      'gl.blendEquation(gl.FUNC_ADD);',
      'gl.blendFunc(gl.ONE, gl.ONE);',
      'this.drawRelief(-amount, x, y, r, angle, grain, grainThr);',
      'gl.blendEquation(gl.MAX);',
      'this.drawRelief(0, x, y, r, angle, grain, grainThr);',
      'gl.blendEquation(gl.FUNC_ADD);',
      'gl.disable(gl.BLEND);',
    ]
    let cursor = dig.indexOf('this.touch(')
    expect(cursor, 'the wake-free touch is missing').toBeGreaterThanOrEqual(0)
    for (const literal of ordered) {
      const at = dig.indexOf(literal, cursor)
      expect(at, `missing or out of order: ${literal}`).toBeGreaterThan(cursor)
      cursor = at
    }
    // The two draws go through reliefFS with the same defaults: no ZERO /
    // ONE_MINUS_SRC_COLOR proportional blend, no pigment, no sim wake.
    for (const token of [
      'ZERO', 'ONE_MINUS_SRC_COLOR', 'this.ink', 'this.cover', 'this.fixed', 'this.wet',
      'this.lastTouch', 'this.rng(', 'Math.random', 'brushInk', 'coverageDeposit', 'coverPass',
      'brushWet', 'bristleReliefPass', 'bristleTravel', 'carrierPass', 'beginBristles',
      'splatVelocity', 'bristleSnapshot(', 'protectHistory', 'reliefErode',
    ]) {
      expect(dig, `reliefDig must not reach ${token}`).not.toContain(token)
    }
  })

  it('deletes the 261128-pfd smoothing law end-to-end', () => {
    for (const token of [
      'RELIEF_SMOOTH_', 'reliefSmooth', 'reliefScratch', 'ensureReliefScratch', 'reliefSmoothDab',
    ]) {
      expect(ENGINE_SOURCE, `Engine.ts must not contain ${token}`).not.toContain(token)
    }
    expect(ENGINE_SOURCE).not.toContain('reliefSmoothFS')
    expect(SHADERS_SOURCE).not.toContain('reliefSmoothFS')
    expect(SHADERS_SOURCE).not.toContain('uDeadband')
  })

  it('reuses reliefFS untouched: the negative uAmount deposit keeps the uniform lockstep', () => {
    const relief = shaderSource('reliefFS')
    expect(relief).toContain('o0 = vec4(uAmount * f);')
    expect(relief).toContain(PAPER_GATE)
    expect(ENGINE_SOURCE).toContain('relief: this.g.program(S.reliefFS),')
  })

  it('mirrors the negative deposit arithmetic: out = Math.max(0, dst - a * f)', () => {
    // 67-02 (PROJ-16, D-13, D-14): the two-draw reliefDig law in number form —
    // drawRelief(-digAmount) under FUNC_ADD / ONE / ONE gives c' = dst - a·f,
    // then the gl.MAX drawRelief(0) pass clamps at 0: out = max(0, dst - a·f).
    const RELIEF_GAIN = 1.5
    // 261222-sdc: the shipped taper twin is the ONE pressure authority — the
    // dig arithmetic mirrors Engine's reliefAmount with reliefPress = reliefTaper(pr).
    const reliefPressAt = (pressure: number) => reliefTaper(pressure)
    const digAmountAt = (emboss: number, amount: number, pressure: number) =>
      Math.abs(emboss * amount * RELIEF_GAIN * reliefPressAt(pressure))
    const dig = (dst: number, a: number, f: number) => Math.max(0, dst - a * f)

    // 1. a = 0 is a fixed point: no subtraction, no clamp, dst untouched.
    for (const dst of [0, 0.01, 0.4, 1, 3]) {
      expect(dig(dst, 0, 0.7)).toBe(dst)
    }
    // 2. for any footprint mask f in [0, 1], out stays in [0, dst].
    for (const dst of [0, 0.05, 0.5, 2]) {
      for (const a of [0, 0.1, 0.7, 1.4, 2.5]) {
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          const out = dig(dst, a, f)
          expect(out).toBeGreaterThanOrEqual(0)
          expect(out).toBeLessThanOrEqual(dst)
        }
      }
    }
    // 3. out is non-increasing in a (a harder dig never digs less).
    for (const dst of [0.2, 0.8, 1.5]) {
      let previous = dig(dst, 0, 0.6)
      for (const a of [0.05, 0.1, 0.25, 0.5, 0.9, 1.2, 1.8]) {
        const out = dig(dst, a, 0.6)
        expect(out).toBeLessThanOrEqual(previous)
        previous = out
      }
    }
    // 4. repeated passes converge at c = 0 and the field never goes negative.
    let field = 0.9
    for (let pass = 0; pass < 50; pass += 1) {
      field = dig(field, 0.07, 0.8)
      expect(field).toBeGreaterThanOrEqual(0)
    }
    expect(field).toBeLessThan(0.9)
    expect(field).toBeCloseTo(0, 12)
    // 5. an a above 1 (uncapped digAmount) still clamps out at 0, never below.
    expect(dig(0.3, 1.5, 1)).toBe(0)
    expect(dig(0.3, 50, 1)).toBe(0)
    // 6. digAmount = Math.abs(reliefAmount) grows with emboss and pressure.
    const at = digAmountAt(1, 0.2, 0.5)
    expect(at).toBeGreaterThan(0)
    expect(digAmountAt(2, 0.2, 0.5)).toBeGreaterThan(at)
    expect(digAmountAt(1, 0.2, 1)).toBeGreaterThan(digAmountAt(1, 0.2, 0.5))
    // The negative signed emboss still digs: the magnitude is taken.
    expect(digAmountAt(-2, 0.2, 0.5)).toBe(digAmountAt(2, 0.2, 0.5))
    // No cap: an amount above 1 is kept, and the subtraction clamps at 0.
    const big = digAmountAt(1, 50, 1)
    expect(big).toBeGreaterThan(1)
    expect(dig(1, big, 1)).toBe(0)
  })

  it('latches smoothRelief at pointerdown and threads it through scriptBegin and onStrokeEnd', () => {
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain("const smoothRelief = e.shiftKey && tool === 'brush';")
    // Stamped into the stroke literal, like the tool.
    expect(pointerdown).toContain('smoothRelief,')
    // The scripted path carries it as the 11th argument, after the pigment.
    expect(ENGINE_SOURCE).toContain(
      "scriptBegin(tool: Tool, x: number, y: number, pressure: number, step: string | false = 'Stroke', maxRadius?: number, tiltX = 0, tiltY = 0, widthScale = 1, pigment?: Pigment, smoothRelief = false, photoFluid = false): boolean {",
    )
    const script = sliceBetween(ENGINE_SOURCE, 'scriptBegin(tool: Tool,', 'this.openLayer(this.stroke);')
    expect(script).toContain('smoothRelief,')
    // The record seam: the stroke is already nulled when the callback fires, so
    // the flag rides the second argument (photoFluid rides the third).
    expect(ENGINE_SOURCE).toContain('onStrokeEnd?(tool: Tool, smoothRelief?: boolean, photoFluid?: boolean): void;')
    expect(ENGINE_SOURCE).toContain('this.callbacks.onStrokeEnd?.(s.tool, s.smoothRelief, s.photoFluid);')
  })

  it('never opens the edge layer for an erosion stroke', () => {
    // quick 261128-r9p: the gate is the OR of the two layer-opening params
    // (Edge blur alone opens the layer); smoothRelief still wins outright.
    // quick 261208-ize: a live motion stroke opens the layer as well.
    expect(ENGINE_SOURCE).toContain(
      "return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);",
    )
  })
})

// ---------------------------------------------------------------------------
// 261222-fhh Law 2: relief grain leveling — the layer path
// ---------------------------------------------------------------------------

describe('relief grain leveling — Law 2 layer path (261222-fhh)', () => {
  it('strokeLayerReliefFS declares the leveling uniforms and evaluates evalBase on both arms', () => {
    const relief = shaderSource('strokeLayerReliefFS')
    expect(relief).toContain('uniform sampler2D uMarker;')
    expect(relief).toContain('uniform float uBurialThick, uLevelBase, uKeepBase, uLevelRadiusPx, uLevelActive;')
    expect(relief).toContain('if (uLevelActive > 0.5){')
    expect(relief).toContain('float tS = texture(uReliefS, uv).x;')
    expect(relief).toContain('float tAvgS = (tS > 1e-4) ? sampleOldMean(uv, uLevelRadiusPx) : tS;')
    expect(relief).toContain('float base = evalBase(tS, tAvgS, layerAEff(uv), layerReplaceW(uv), uLevelBase, uKeepBase);')
    expect(relief).toContain('o0 = vec4(base + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x);')
    expect(relief).toContain('o0 = vec4(base + layerAEff(uv) * texture(uReliefL, uv).x);')
    expect(relief).toContain('texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x')
    expect(relief).toContain('texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + layerAEff(uv) * texture(uReliefL, uv).x')
    expect(relief).toContain('${TOOTH_LEVEL_GLSL}')
    expect(relief).toContain("${sampleOldMeanGLSL('uReliefS', 'uOutSize')}")
    // Evaluated: the helpers actually expand into the program.
    expect(strokeLayerReliefFS).toContain('float sampleOldMean(vec2 uv, float rPx){')
    expect(strokeLayerReliefFS).toContain('vec2 d = vec2(rPx) / uOutSize;')
    expect(strokeLayerReliefFS).toContain('float paintedWeight(float t, float b){ return smoothstep(0.0, 0.50*b, t); }')
  })

  it('sampleOldMean is the shared 9-tap painted-weighted old-relief mean', () => {
    expect(SHADERS_SOURCE).toContain('function sampleOldMeanGLSL(sampler: string, sizeUniform: string): string {')
    expect(SHADERS_SOURCE).toContain('float sampleOldMean(vec2 uv, float rPx){')
    expect(SHADERS_SOURCE).toContain('vec2 d = vec2(rPx) / ${sizeUniform};')
    expect(SHADERS_SOURCE).toContain('float wt[9] = float[](0.24, 0.11, 0.11, 0.11, 0.11, 0.08, 0.08, 0.08, 0.08);')
    expect(SHADERS_SOURCE).toContain('float ti = texture(${sampler}, uvi).x;')
    expect(SHADERS_SOURCE).toContain('vec4 mi = texture(uMarker, uvi);')
    expect(SHADERS_SOURCE).toContain('float bi = (mi.r > 1e-5) ? clamp(mi.b / mi.r, 0.004, 0.025) : uBurialThick;')
    expect(SHADERS_SOURCE).toContain('float w = paintedWeight(ti, bi) * wt[i];')
    expect(SHADERS_SOURCE).toContain('return (sumW > 1e-5) ? (sumT / sumW) : tS;')
    expect(SHADERS_SOURCE.indexOf('const TOOTH_LEVEL_GLSL = ')).toBeGreaterThanOrEqual(0)
    expect(SHADERS_SOURCE.indexOf('const TOOTH_LEVEL_GLSL = ')).toBeLessThan(SHADERS_SOURCE.indexOf('const TOOTH_GATE_GLSL = '))
    expect(SHADERS_SOURCE).toContain('${TOOTH_LEVEL_GLSL}`;')
  })

  it('displaySurfaceLayerFS reads the equalized field directly; displayLayerFS keeps the union', () => {
    expect(displaySurfaceLayerFS).toContain('visColorFn(texture(uRelief, uv).r, solidBury)')
    expect(displaySurfaceLayerFS).toContain('visRelief(texture(uRelief, uv).r, solidBury)')
    expect(displaySurfaceLayerFS).not.toContain('texture(uRelief, uv).x * (1.0 - layerReplaceW)')
    expect(displayLayerFS).toContain('texture(uRelief, uv).x * (1.0 - layerReplaceW) + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, uv).x : layerAeff * texture(uLayerRelief, uv).x)')
    expect(displayLayerFS).not.toContain('texture(uRelief, uv).r')
  })

  it('adds liveReliefEq right after this.relief in allocateTargets and docTargets', () => {
    expect(ENGINE_SOURCE).toContain('this.liveReliefEq = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);')
    expect(ENGINE_SOURCE).toContain('private liveReliefEq!: Target;')
    const alloc = sliceBetween(ENGINE_SOURCE, 'private allocateTargets() {', 'private allocateHistory()')
    expect(alloc.indexOf('this.relief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);')).toBeLessThan(alloc.indexOf('this.liveReliefEq = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);'))
    const body = sliceBetween(ENGINE_SOURCE, 'private docTargets(): Target[] {', 'private createDocument(')
    const openIndex = body.indexOf('return [')
    const entries = splitTopLevel(extractBracket(body, openIndex + 'return '.length))
    const last = entries.length - 1
    expect(entries[last - 10]).toBe('this.liveReliefEq')
    expect(entries[last - 11]).toBe('this.relief')
    expect(entries[last - 12]).toBe('this.smearCanvas')
  })

  it('shares one bindStrokeLayerRelief helper between merge pass 3 and the live refresh', () => {
    const helper = sliceBetween(ENGINE_SOURCE, 'private bindStrokeLayerRelief(', 'private refreshLiveReliefEq(')
    expect(helper).toContain('const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;')
    expect(helper).toContain('gl.uniform1i(p.u.uReliefS!, g.bindTex(0, this.relief.tex[0]!));')
    expect(helper).toContain('gl.uniform1i(p.u.uReliefL!, g.bindTex(1, motion ? this.motionFilm!.tex[1]! : this.layerRelief!.tex[0]!));')
    expect(helper).toContain('gl.uniform1i(p.u.uCoverL!, g.bindTex(2, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));')
    expect(helper).toContain('gl.uniform2f(p.u.uOutSize!, this.dw, this.dh);')
    expect(helper).toContain('this.bindLayerAlpha(p);')
    expect(helper).toContain('this.edgeBlurUniforms(p);')
    expect(helper).toContain('gl.uniform1i(p.u.uMarker!, g.bindTex(3, this.marker.read.tex[0]!));')
    expect(helper).toContain('gl.uniform1f(p.u.uBurialThick!, burialThickFor(this.brush.id));')
    expect(helper).toContain('gl.uniform1f(p.u.uLevelBase!, LEVEL_BASE);')
    expect(helper).toContain('gl.uniform1f(p.u.uKeepBase!, REPLACE_KEEP_BASE);')
    expect(helper).toContain('gl.uniform1f(p.u.uLevelRadiusPx!, s.levelRadiusPx);')
    expect(helper).toContain('gl.uniform1f(p.u.uLevelActive!, this.burialOn() ? 1 : 0);')
    const merge = sliceBetween(ENGINE_SOURCE, 'private mergeStrokeLayer(', 'private createDocument(')
    expect(merge).toContain('this.bindStrokeLayerRelief(r, this.layerStroke!);')
    expect(merge).not.toContain('gl.uniform1i(r.u.uReliefS!')
    const refresh = sliceBetween(ENGINE_SOURCE, 'private refreshLiveReliefEq(', 'private beginLevel(')
    expect(refresh).toContain('if (motion) this.refreshMotionMirror();')
    expect(refresh).toContain('this.bindStrokeLayerRelief(r, s);')
    expect(refresh).toContain('g.draw(this.liveReliefEq!, expanded);')
  })

  it('drawDisplay binds liveReliefEq on unit 7 only for the surface-layer program and refreshes before reading', () => {
    const display = sliceBetween(ENGINE_SOURCE, 'private drawDisplay(', 'private render() {')
    expect(display).toContain('const surfaceLayerDraw = layerLive && solidPick;')
    expect(display).toContain('if (surfaceLayerDraw && this.liveReliefDirty !== null && this.layerStroke !== null) {')
    expect(display).toContain('this.refreshLiveReliefEq(dirty, this.layerStroke);')
    expect(display).toContain('gl.bindTexture(gl.TEXTURE_2D, this.liveReliefEq.tex[0]!);')
    const unit7 = display.indexOf('gl.uniform1i(p.u.uRelief, g.bindTex(7, this.relief.tex[0]));')
    expect(unit7).toBeGreaterThanOrEqual(0)
    expect(display.indexOf('gl.bindTexture(gl.TEXTURE_2D, this.liveReliefEq.tex[0]!);')).toBeGreaterThan(unit7)
  })

  it('freezes the per-stroke radius in beginLevel and seeds liveReliefEq from the sheet', () => {
    const level = sliceBetween(ENGINE_SOURCE, 'private beginLevel(', 'private mergeStrokeLayer(')
    expect(level).toContain('if (this.burialOn()) s.levelRadiusPx = levelRadiusPx(this.radius(s.tool, 0, 0, 1) * this.dh);')
    expect(level).toContain('this.g.blit(this.relief.views[0]!, 0, 0, this.liveReliefEq!.views[0]!, 0, 0, this.dw, this.dh);')
    expect(ENGINE_SOURCE).toContain("import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, thicknessGain, tiltAcross } from './toothGate';")
    expect(ENGINE_SOURCE).toContain('levelRadiusPx: number;')
    expect(ENGINE_SOURCE).toContain('directLevel: boolean;')
    expect(ENGINE_SOURCE.match(/levelRadiusPx: 0, directLevel: false,/g) ?? []).toHaveLength(2)
  })

  it('skips the layerRelief erode on a levelActive layer stroke and still deposits', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush).toContain('const levelActive = reliefAmount >= 0 && this.burialOn();')
    expect(brush).toContain('if (!(levelActive && this.layerOpen)) {')
    const skipAt = brush.indexOf('if (!(levelActive && this.layerOpen)) {')
    const erodeAt = brush.indexOf('if (bristle) this.bristleReliefErode(tip.x, tip.y, tip.r, tip.angle, replace, contactPr, alongPx, this.bristleEndCap);')
    const depositAt = brush.indexOf('if (bristle) this.bristleReliefPass(tip.x, tip.y, tip.r, tip.angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1), ridgeAmount);')
    expect(erodeAt).toBeGreaterThan(skipAt)
    expect(depositAt).toBeGreaterThan(erodeAt)
    expect(brush).toContain('if (replace > 0) {')
  })

  it('marks and refreshes liveReliefEq across the layer dab path and the gather read', () => {
    const pass = sliceBetween(ENGINE_SOURCE, 'private bristleReliefPass(', 'private reliefErode(')
    expect(pass).toContain('this.liveReliefDirty = this.liveReliefDirty === null ? rect : union(this.liveReliefDirty, rect);')
    const layerInk = sliceBetween(ENGINE_SOURCE, 'private bristleLayerInk(', 'private touch(')
    expect(layerInk).toContain('this.refreshLiveReliefEq(dirty, this.layerStroke);')
    expect(layerInk).toContain('this.liveReliefDirty = this.liveReliefDirty === null ? rect : union(this.liveReliefDirty, rect);')
    expect((ENGINE_SOURCE.match(/this\.liveReliefDirty = this\.liveReliefDirty === null \? rect : union\(this\.liveReliefDirty, rect\);/g) ?? []).length).toBe(2)
    const bind = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expect(bind).toContain('if (p.u.uReliefRead) gl.uniform1i(p.u.uReliefRead, g.bindTex(13, this.layerOpen && this.burialOn() ? this.liveReliefEq!.tex[0]! : this.burialOn() && !this.directLevelActive() ? this.relief.tex[0]! : this.reliefRead.tex[0]!));')
  })
})

// ---------------------------------------------------------------------------
// 261222-fhh Law 2: relief grain leveling — the direct path (unified MRT)
// ---------------------------------------------------------------------------

describe('relief grain leveling — Law 2 direct path (261222-fhh)', () => {
  const unifiedDecl = () =>
    sliceBetween(SHADERS_SOURCE, 'function bristleReliefUnifiedSource(gather: string): string {', '\nexport const ')

  it('bristleReliefUnifiedSource emits the errata B1 accumulators over the shared tooth helpers', () => {
    const src = unifiedDecl()
    // Header: HEADER + the passed gather + TOOTH_GATE_GLSL (evalBase/paintedWeight).
    expect(src).toContain('return `${HEADER}${gather}${TOOTH_GATE_GLSL}')
    // B1: the REAL bristleCoverLayerFS accumulator law, never a union.
    expect(src).toContain('float target = a * uCoverTarget * g.alpha;')
    expect(src).toContain('float newCov = prevCov * (1.0 - a) + target;')
    expect(src).toContain('float newRepW = prevRepW * (1.0 - a) + uReplace * target;')
    expect(src).toContain('vec2 prevFilm = texture(uStrokeFilmRead, docUv).rg;')
    expect(src).toContain('float prevCov = prevFilm.x;')
    expect(src).toContain('float prevRepW = prevFilm.y;')
    // The 6-arg evalBase telescoping dBase.
    expect(src).toContain('float dBase = evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase)')
    expect(src).toContain('- evalBase(tS, tAvgS, prevCov, prevRepW, uLevelBase, uKeepBase);')
    expect(src).toContain('oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);')
    expect(src).toContain('oStrokeFilm = vec4(newCov, newRepW, 0.0, 1.0);')
    expect(src).toContain('layout(location = 0) out vec4 oRelief;')
    expect(src).toContain('layout(location = 1) out vec4 oStrokeFilm;')
    expect(src).toContain('float tS = texture(uReliefStart, docUv).r;')
    expect(src).toContain('float tAvgS = (tS > 1e-4) ? sampleOldMean(docUv, uLevelRadiusPx) : tS;')
    // sampleOldMean instantiated a second time on (uReliefStart, uDocSize).
    expect(src).toContain("${sampleOldMeanGLSL('uReliefStart', 'uDocSize')}")
    for (const decl of [
      'uniform sampler2D uStrokeFilmRead;',
      'uniform sampler2D uReliefStart;',
      'uniform sampler2D uMarker;',
      'uniform vec2 uDocSize;',
      'uniform float uAmount;',
      'uniform float uReplace;',
      'uniform float uCoverTarget;',
      'uniform float uLevelBase;',
      'uniform float uKeepBase;',
      'uniform float uLevelRadiusPx;',
      'uniform float uBurialThick;',
    ]) {
      expect(src, `missing unified uniform ${decl}`).toContain(decl)
    }
  })

  it('dBase reads neither tCur nor uReliefRead and calls evalBase exactly twice', () => {
    const src = unifiedDecl()
    const start = src.indexOf('float dBase')
    expect(start).toBeGreaterThanOrEqual(0)
    const end = src.indexOf(';', start)
    expect(end).toBeGreaterThan(start)
    const dBase = src.slice(start, end)
    expect(dBase).not.toContain('tCur')
    expect(dBase).not.toContain('texture(uReliefRead')
    expect((dBase.match(/evalBase\(/g) ?? []).length).toBe(2)
    // tCur enters only the final sum; tCur reads the pre-dab copy.
    expect(src).toContain('float tCur = texture(uReliefRead, docUv).r;')
    expect(src).toContain('max(0.0, tCur + dBase + uAmount * a + edgeTerm)')
  })

  it('declares uReliefRead once in every unified program — conditionally, because the surface gather carries it', () => {
    const src = unifiedDecl()
    expect(src).toContain("gather.includes('uniform sampler2D uReliefRead;')")
    for (const program of [
      bristleReliefUnifiedFS,
      bristleReliefUnifiedSurfaceFS,
      bristleReliefUnifiedSurfaceCornerFS,
      bristleReliefUnifiedSurfaceOffsetFS,
      bristleReliefUnifiedSurfaceOffsetCornerFS,
    ]) {
      expect(program.match(/uniform sampler2D uReliefRead;/g) ?? []).toHaveLength(1)
    }
    // Evaluated: the helpers expand into the surface program on the direct
    // sampler/size pair.
    expect(bristleReliefUnifiedSurfaceFS).toContain('float evalBase(float tS, float tAvgS, float cov, float repW, float lvl, float keep){')
    expect(bristleReliefUnifiedSurfaceFS).toContain('vec2 d = vec2(rPx) / uDocSize;')
    expect(bristleReliefUnifiedSurfaceFS).toContain('float ti = texture(uReliefStart, uvi).x;')
    expect(bristleReliefUnifiedSurfaceFS).toContain('float paintedWeight(float t, float b){ return smoothstep(0.0, 0.50*b, t); }')
  })

  it('exports the base and the four surface unified permutations through the helper', () => {
    expect(SHADERS_SOURCE.match(/export const bristleReliefUnifiedFS = /g) ?? []).toHaveLength(1)
    expect(SHADERS_SOURCE).toContain('export const bristleReliefUnifiedFS = bristleReliefUnifiedSource(BRISTLE_GATHER);')
    expect(SHADERS_SOURCE).toContain('export const bristleReliefUnifiedSurfaceFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE);')
    expect(SHADERS_SOURCE).toContain('export const bristleReliefUnifiedSurfaceCornerFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_CORNER);')
    expect(SHADERS_SOURCE).toContain('export const bristleReliefUnifiedSurfaceOffsetFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_OFFSET);')
    expect(SHADERS_SOURCE).toContain('export const bristleReliefUnifiedSurfaceOffsetCornerFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_OFFSET_CORNER);')
    expect(SHADERS_SOURCE.match(/export const bristleReliefUnifiedSurface/g) ?? []).toHaveLength(4)
  })

  it('instantiates sampleOldMean twice — the layer (uOutSize) and the direct path (uDocSize)', () => {
    // One definition + two instantiations.
    expect(SHADERS_SOURCE.match(/sampleOldMeanGLSL\(/g) ?? []).toHaveLength(3)
    expect(SHADERS_SOURCE).toContain("${sampleOldMeanGLSL('uReliefS', 'uOutSize')}")
    expect(SHADERS_SOURCE).toContain("${sampleOldMeanGLSL('uReliefStart', 'uDocSize')}")
  })

  it('registers the four unified programs outside the pinned literal and selects by tip offset / corner', () => {
    expect(ENGINE_SOURCE).toContain('this.programs.bristleReliefUnified = this.g.program(S.bristleReliefUnifiedSurfaceFS);')
    expect(ENGINE_SOURCE).toContain('this.programs.bristleReliefUnifiedCorner = this.g.program(S.bristleReliefUnifiedSurfaceCornerFS);')
    expect(ENGINE_SOURCE).toContain('this.programs.bristleReliefUnifiedOffset = this.g.program(S.bristleReliefUnifiedSurfaceOffsetFS);')
    expect(ENGINE_SOURCE).toContain('this.programs.bristleReliefUnifiedOffsetCorner = this.g.program(S.bristleReliefUnifiedSurfaceOffsetCornerFS);')
    const selector = sliceBetween(ENGINE_SOURCE, 'private reliefUnifiedProgram(): Program {', 'private gatherProgram(')
    expect(selector).toContain('if ((this.brush.tipOffset ?? 1) !== 1) {')
    expect(selector).toContain('this.programs.bristleReliefUnifiedOffsetCorner!')
    expect(selector).toContain('this.programs.bristleReliefUnifiedOffset!')
    expect(selector).toContain('this.programs.bristleReliefUnifiedCorner!')
    expect(selector).toContain('this.programs.bristleReliefUnified!')
  })

  it('allocates the four direct-path targets in allocateTargets, lists them in docTargets, builds unifiedFBO and frees it in destroy', () => {
    const alloc = sliceBetween(ENGINE_SOURCE, 'private allocateTargets() {', 'private allocateHistory()')
    expect(alloc).toContain('this.reliefStart = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);')
    expect(alloc).toContain('this.reliefRead = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);')
    expect(alloc).toContain('this.strokeFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);')
    expect(alloc).toContain('this.strokeFilmRead = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);')
    expect(alloc).toContain('if (this.unifiedFBO) gl.deleteFramebuffer(this.unifiedFBO);')
    expect(alloc).toContain('gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.relief.tex[0]!, 0);')
    expect(alloc).toContain('gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.strokeFilm.tex[0]!, 0);')
    expect(alloc).toContain('gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);')
    expect(alloc).toContain('this.unifiedFBO = unified;')
    expect(alloc).toContain('this.directStrokeRect = null;')
    expect(ENGINE_SOURCE).toContain('private unifiedFBO: WebGLFramebuffer | null = null;')
    expect(ENGINE_SOURCE).toContain('private directStrokeRect: Rect | null = null;')
    const destroy = sliceBetween(ENGINE_SOURCE, 'destroy() {', '/* ------------------------------------------------------------------ input */')
    expect(destroy).toContain('this.gl.deleteFramebuffer(this.unifiedFBO);')
    expect(destroy).toContain('this.unifiedFBO = null;')
    // The array literal line keeps the scattering prefix pin intact and the
    // four new entries sit right after liveReliefEq.
    expect(ENGINE_SOURCE).toContain('this.bristles.read, this.bristles.write, this.bristleShape, this.smearCanvas, this.relief, this.liveReliefEq, this.reliefStart, this.reliefRead, this.strokeFilm, this.strokeFilmRead,')
  })

  it('beginLevel snapshots relief into reliefStart and zeroes the previous direct stroke film', () => {
    const level = sliceBetween(ENGINE_SOURCE, 'private beginLevel(', 'private mergeStrokeLayer(')
    expect(level).toContain('if (this.burialOn() && !this.layerOpen) {')
    expect(level).toContain('s.directLevel = true;')
    expect(level).toContain('this.g.blit(this.relief.views[0]!, 0, 0, this.reliefStart!.views[0]!, 0, 0, this.dw, this.dh);')
    expect(level).toContain('if (this.directStrokeRect !== null) {')
    expect(level).toContain('this.g.clearTarget(this.strokeFilm!, this.directStrokeRect);')
    expect(level).toContain('this.directStrokeRect = null;')
  })

  it('the direct stamp copies relief/film per dab and draws the unified MRT once without blending', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush).toContain('const levelActive = reliefAmount >= 0 && this.burialOn();')
    expect(brush).toContain('const directLevel = s.directLevel && levelActive;')
    expect(brush).toContain('const dabRect = directLevel ? this.stampRect(tip.x, tip.y, tip.r, this.dw, this.dh, 1.6) : null;')
    expect(brush).toContain('this.g.blit(this.relief.views[0]!, dabRect.x0, dabRect.y0, this.reliefRead.views[0]!, dabRect.x0, dabRect.y0, dabRect.x1 - dabRect.x0, dabRect.y1 - dabRect.y0);')
    expect(brush).toContain('this.g.blit(this.strokeFilm.views[0]!, dabRect.x0, dabRect.y0, this.strokeFilmRead.views[0]!, dabRect.x0, dabRect.y0, dabRect.x1 - dabRect.x0, dabRect.y1 - dabRect.y0);')
    // The pre-dab copies land BEFORE the ink pass.
    const inkAt = brush.indexOf('if (bristle) this.bristleInk(')
    expect(inkAt).toBeGreaterThan(0)
    expect(brush.indexOf('this.g.blit(this.relief.views[0]!, dabRect.x0')).toBeLessThan(inkAt)
    expect(brush.indexOf('this.g.blit(this.strokeFilm.views[0]!, dabRect.x0')).toBeLessThan(inkAt)
    // The unified draw sits in the shared levelActive block, before the
    // historical reliefAmount > 0 arm.
    expect(brush).toContain('if (directLevel) {')
    const unifiedAt = brush.indexOf('if (directLevel) {')
    const histAt = brush.indexOf('} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {', unifiedAt)
    expect(histAt).toBeGreaterThan(unifiedAt)
    const unified = brush.slice(unifiedAt, histAt)
    expect(unified).toContain('const p = this.reliefUnifiedProgram();')
    expect(unified).toContain('p.bind();')
    expect(unified).toContain('gl.disable(gl.BLEND);')
    expect(unified).toContain('this.bindGather(p, tip.x, tip.y, tip.r, tip.angle, contactPr, alongPx, this.bristleEndCap);')
    expect(unified).toContain('gl.uniform1i(p.u.uStrokeFilmRead!, g.bindTex(5, this.strokeFilmRead.tex[0]!));')
    expect(unified).toContain('gl.uniform1i(p.u.uReliefStart!, g.bindTex(6, this.reliefStart.tex[0]!));')
    expect(unified).toContain('gl.uniform1i(p.u.uMarker!, g.bindTex(7, this.marker.read.tex[0]!));')
    expect(unified).toContain('gl.uniform2f(p.u.uDocSize!, this.dw, this.dh);')
    expect(unified).toContain('gl.uniform1f(p.u.uAmount!, reliefAmount);')
    expect(unified).toContain('gl.uniform1f(p.u.uReplace!, replace);')
    expect(unified).toContain('gl.uniform1f(p.u.uCoverTarget!, tip.bodyAlpha);')
    expect(unified).toContain('gl.uniform1f(p.u.uLevelBase!, LEVEL_BASE);')
    expect(unified).toContain('gl.uniform1f(p.u.uKeepBase!, REPLACE_KEEP_BASE);')
    expect(unified).toContain('gl.uniform1f(p.u.uLevelRadiusPx!, s.levelRadiusPx);')
    expect(unified).toContain('gl.uniform1f(p.u.uBurialThick!, burialThickFor(this.brush.id));')
    expect(unified).toContain('g.draw({ w: this.dw, h: this.dh, fbo: this.unifiedFBO!, tex: [], views: [] }, dabRect!);')
    expect(unified).toContain('this.directStrokeRect = this.directStrokeRect === null ? dabRect! : union(this.directStrokeRect, dabRect!);')
  })

  it('defines directLevelActive and routes the gather relief read through reliefRead while direct', () => {
    expect(ENGINE_SOURCE).toContain('private directLevelActive(): boolean {')
    expect(ENGINE_SOURCE).toContain('return this.stroke !== null && this.stroke.directLevel && this.burialOn();')
    const bind = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expect(bind).toContain('this.burialOn() && !this.directLevelActive() ? this.relief.tex[0]! : this.reliefRead.tex[0]!')
  })
})
