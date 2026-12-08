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
//      uAmount, with the same paper-tooth gate and tip-rotation law.
//   6. The deposit is one per dab, inside the brush callback, after the
//      ink and before the wet branch, additive and guarded at emboss 0;
//      its depth follows the pen pressure between EMBOSS_PRESS_FLOOR
//      and 1; Lift erodes with the same rect and amount.
//   7. No step, fill, pen or vector path reads or writes the target.
//   8. Post-UAT 2026-11-21: a bristle response deposits thickness through
//      the gather's REAL coverage (bristleReliefFS), never the solid base
//      footprint — the footprint boundary lit as a seam inside the mark.
//   9. Quick 261128-pfd: Cmd + drag smooths the EXISTING thickness only —
//      a 5-tap cross diffusion inside a soft dab mask at a small per-dab
//      rate, presence- and deadband-gated, a convex mix that never raises
//      the peak, no pigment / water / sim wake, undo through a wake-free
//      touch. The scratch is document-sized, lives outside docTargets(),
//      and is nulled on BOTH full-clear (re)creation paths (a same-size
//      restore included) BEFORE disposeTargets() frees it.
// ============================================================

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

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
    expect(entries[last - 6]).toBe('this.relief')
    expect(entries.filter((entry) => entry.includes('relief'))).toHaveLength(1)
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
      'HALF_FLOAT_R',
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
    expect(formats[formats.length - 2]).toBe('HALF_FLOAT_R')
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
        (file.endsWith('.rs') && /relief/i.test(text)) ||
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
    // reliefFS = the same footprint + the deposit amount, nothing else.
    expect(relief).toEqual([...FOOTPRINT_UNIFORMS, 'uAmount'].sort())
    expect(shaderSource('reliefFS')).not.toContain('layout(location=1)')
    expect(shaderSource('reliefFS')).toContain('o0 = vec4(uAmount * f);')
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
  })

  it('deposits once per dab inside the brush callback, after the ink and before the wet branch', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    // Post-UAT: a light touch lays a thin film, full pressure the delivered
    // depth; the factor never exceeds 1, so the emboss cannot exceed the
    // (reduced) full-press look.
    expect(ENGINE_SOURCE).toContain('const EMBOSS_PRESS_FLOOR = 0.15;')
    expect(brush).toContain(
      'const embossPress = EMBOSS_PRESS_FLOOR + (1 - EMBOSS_PRESS_FLOOR) * clamp(pr, 0, 1);',
    )
    // Solid Bristle corrective (261206-gjh) / quick 261206-q3u: the solid
    // response deposits its film at a FIXED reference (the UI row 2); since
    // q3u the dab amount is itself pressure-free (the conc gate), so the
    // reference is applied directly — no pressure division remains. The live
    // Emboss row scales only the display, so the row is applied exactly once.
    // Every other brush keeps the generic law.
    expect(brush).toContain('const reliefAmount = solidFilm')
    expect(brush).toContain('? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN')
    expect(brush).not.toContain('(amount / (0.4 + 0.6 * pr))')
    expect(brush).toContain(': P.emboss * amount * RELIEF_GAIN * embossPress;')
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
      'if (bristle) this.bristleReliefPass(dx, dy, dr, angle, reliefAmount, contactPr, alongPx, this.bristleEndCap);',
    )
    expect(brush).toContain(
      'else this.brushRelief(dx, dy, dr, angle, reliefAmount, dryness, grainThr);',
    )
  })

  it('blends the deposit additively and draws only into the thickness target', () => {
    const brushRelief = sliceBetween(ENGINE_SOURCE, 'private brushRelief(', 'private reliefErode(')
    expect(brushRelief).toContain('gl.enable(gl.BLEND);')
    expect(brushRelief).toContain('gl.blendEquation(gl.FUNC_ADD);')
    expect(brushRelief).toContain('gl.blendFunc(gl.ONE, gl.ONE);')
    expect(brushRelief).toContain('this.drawRelief(')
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
})

// ---------------------------------------------------------------------------
// 7. Thickness never flows, and no other tool deposits it
// ---------------------------------------------------------------------------

describe('thickness never flows (MED-14 prohibitions)', () => {
  it('no step, fill or pen path reads or writes the thickness target', () => {
    const step = sliceBetween(ENGINE_SOURCE, 'private step(dt: number) {', 'private drawDisplay(')
    expect(step, 'the fluid step must not touch thickness').not.toContain('this.relief')
    const fill = sliceBetween(ENGINE_SOURCE, 'fillStep(from: number', 'fillEnd()')
    expect(fill, 'the bucket fill must not touch thickness').not.toContain('this.relief')
    const pen = sliceBetween(ENGINE_SOURCE, "case 'pen': {", "case 'lift': {")
    expect(pen.toLowerCase(), 'a pen stroke deposits no thickness').not.toContain('relief')
    const vector = collectFiles(join(REPO_ROOT, 'packages', 'efx-watercolor', 'src', 'vector'), ['.ts'])
      .filter((file) => !file.endsWith('.test.ts'))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n')
    expect(vector, 'a vector stroke deposits no thickness').not.toContain('relief')
  })

  it('draws relief from exactly three drawRelief sites: the deposit, the signed erode and the Lift erosion', () => {
    expect(ENGINE_SOURCE.match(/this\.brushRelief\(/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/this\.drawRelief\(/g) ?? []).toHaveLength(3)
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush.match(/this\.brushRelief\(/g) ?? []).toHaveLength(1)
    // Post-UAT 2026-11-21: the bristle thickness deposit is the gather's
    // coverage, called once from the same guarded slot.
    expect(ENGINE_SOURCE.match(/this\.bristleReliefPass\(/g) ?? []).toHaveLength(1)
    expect(brush.match(/this\.bristleReliefPass\(/g) ?? []).toHaveLength(1)
    // Quick 261123-hr5: the signed erode pair, called once each from the
    // negative half of the same signed slot.
    expect(ENGINE_SOURCE.match(/this\.reliefErode\(/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/this\.bristleReliefErode\(/g) ?? []).toHaveLength(1)
    expect(brush.match(/this\.reliefErode\(/g) ?? []).toHaveLength(1)
    expect(brush.match(/this\.bristleReliefErode\(/g) ?? []).toHaveLength(1)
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
    expect(relief).toContain('o0 = vec4(uAmount * a);')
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
    const positiveAt = brush.indexOf('if (reliefAmount > 0) {')
    const erodeAt = brush.indexOf('else if (reliefAmount < 0) {')
    const wetAt = brush.indexOf('if (wet > 0) this.brushWet(')
    expect(positiveAt, 'positive deposit gate missing').toBeGreaterThanOrEqual(0)
    expect(erodeAt, 'signed erode branch missing').toBeGreaterThan(positiveAt)
    expect(wetAt, 'wet pass missing after the signed slot').toBeGreaterThan(erodeAt)
    const erodeBranch = brush.slice(erodeAt, wetAt)
    expect(erodeBranch).toContain('const erodeAmount = Math.min(1, -reliefAmount * RELIEF_ERODE_NEGATIVE);')
    expect(erodeBranch).toContain(
      'if (bristle) this.bristleReliefErode(dx, dy, dr, angle, erodeAmount, contactPr, alongPx, this.bristleEndCap);',
    )
    expect(erodeBranch).toContain(
      'else this.reliefErode(dx, dy, dr, angle, erodeAmount, dryness, grainThr);',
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
    expect(erode).toContain('this.drawRelief(amount, x, y, r, angle, grain, grainThr);')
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
// 10. Cmd-held relief smoothing (quick 261128-pfd)
// ---------------------------------------------------------------------------

// The artist's request, verbatim: "Ajouter cmd + paint pour lisser l'emboss
// tres doucement au lieu de peindre (en peignant un flou qui l'applatit
// doucement)". The abandoned 261123-jak/kpy modifier wrote relief with no ink,
// composed with gl.MAX and left a smooth band the paint did not have. This law
// is the artist's own reading: a DIFFUSION of the existing thickness — a
// constant field and a linear ramp are fixed points, bare paper is never
// written, the convex mix bounds the peak — nothing but the emboss's own
// high-frequency detail decays. The flow is PAIR-SYMMETRIC (261128-pfd
// calibration): the first, centre-mask-weighted form measured a net sink on
// the relief-blur relation (-8.3 % band mean per pass at kernel 2 rate 0.3,
// -16.7 % at kernel 3) — a blur must redistribute, never erode.
describe('Cmd-held relief smoothing (261128-pfd)', () => {
  it('declares reliefSmoothFS with exactly the eight diffusion uniforms', () => {
    const relief = shaderSource('reliefSmoothFS')
    expect(uniformNames(relief)).toEqual(
      ['uAspect', 'uDeadband', 'uPoint', 'uRadius', 'uRate', 'uRelief', 'uTap', 'uTexel'].sort(),
    )
  })

  it('samples the 5-tap cross and writes the pair-symmetric flow, gated by presence and the deadband', () => {
    const relief = shaderSource('reliefSmoothFS')
    // The stamp family's aspect convention, in the dab-mask helper.
    expect(relief).toContain('vec2 q = uv - uPoint; q.x *= uAspect;')
    expect(relief).toContain('return 1.0 - smoothstep(0.0, 1.0, dot(q, q) / (uRadius * uRadius));')
    // The centre and the four cross taps, at the document-texel kernel radius.
    expect(relief).toContain('float c = texture(uRelief, vUv).r;')
    expect(relief).toContain('float L = texture(uRelief, vUv - vec2(uTexel.x * uTap, 0.0)).r;')
    expect(relief).toContain('float R = texture(uRelief, vUv + vec2(uTexel.x * uTap, 0.0)).r;')
    expect(relief).toContain('float D = texture(uRelief, vUv - vec2(0.0, uTexel.y * uTap)).r;')
    expect(relief).toContain('float U = texture(uRelief, vUv + vec2(0.0, uTexel.y * uTap)).r;')
    expect(relief).toContain('float avg = (c + L + R + D + U) / 5.0;')
    // Presence gate: bare paper is never written. Deadband: a locally flat
    // field writes nothing (a constant field and a linear ramp are fixed points).
    expect(relief).toContain('float gate = (c > 0.0 ? 1.0 : 0.0) * step(uDeadband, abs(avg - c));')
    // The pair-symmetric flow: each (centre, neighbour) pair carries the mean
    // of the two masks in BOTH directions, so a mask gradient over a non-flat
    // field cannot pump mass out of the band (the measured sink of the first
    // form is why the mean bar exists). Never above the local 5-tap hull, so
    // the peak never rises.
    expect(relief).toContain('float m0 = dabMask(vUv);')
    expect(relief).toContain('((m0 + dabMask(vUv - vec2(uTexel.x * uTap, 0.0))) * 0.5) * (L - c)')
    expect(relief).toContain('((m0 + dabMask(vUv + vec2(uTexel.x * uTap, 0.0))) * 0.5) * (R - c)')
    expect(relief).toContain('((m0 + dabMask(vUv - vec2(0.0, uTexel.y * uTap))) * 0.5) * (D - c)')
    expect(relief).toContain('((m0 + dabMask(vUv + vec2(0.0, uTexel.y * uTap))) * 0.5) * (U - c)')
    expect(relief).toContain('o0 = vec4(c + uRate * gate * flow / 5.0, 0.0, 0.0, 0.0);')
    // No cull beyond the soft mask, and one output.
    expect(relief).not.toContain('discard')
    expect(relief).not.toContain('layout(location=1)')
  })

  it('declares the three calibration constants once, each with its band', () => {
    expect(ENGINE_SOURCE.match(/const RELIEF_SMOOTH_KERNEL = 3;/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/const RELIEF_SMOOTH_RATE = 0\.3;/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/const RELIEF_SMOOTH_DEADBAND = 1e-4;/g) ?? []).toHaveLength(1)
    const block = sliceBetween(
      ENGINE_SOURCE,
      'const RELIEF_ERODE_NEGATIVE = 20;',
      'const BRISTLE_BODY_ALPHA_FLOOR = 0.5;',
    )
    expect(block).toContain('const RELIEF_SMOOTH_KERNEL = 3;')
    expect(block).toContain('const RELIEF_SMOOTH_RATE = 0.3;')
    expect(block).toContain('const RELIEF_SMOOTH_DEADBAND = 1e-4;')
    expect(block).toContain('band 1-4')
    expect(block).toContain('band 0.04-0.30')
    expect(block).toContain('band 1e-4-2e-3')
  })

  it('registers reliefSmooth outside the pinned twenty-three-program literal', () => {
    expect(ENGINE_SOURCE).toContain('this.programs.reliefSmooth = this.g.program(S.reliefSmoothFS);')
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(literal).not.toContain('reliefSmooth')
    // The literal keeps the shipped pair that closes it.
    expect(literal).toContain('coverMask: this.g.program(S.coverMaskFS),')
  })

  it('declares one lazy document-sized scratch, reused only at the same dimensions', () => {
    expect(ENGINE_SOURCE.match(/private reliefScratch: Target \| null = null;/g) ?? []).toHaveLength(1)
    const ensure = sliceBetween(ENGINE_SOURCE, 'private ensureReliefScratch(', 'private reliefSmoothDab(')
    expect(
      ensure.match(/this\.reliefScratch = g\.target\(this\.dw, this\.dh, \[HALF_FLOAT_R\], gl\.LINEAR\)/g) ?? [],
    ).toHaveLength(1)
    // Reuse only at the same dimensions; a non-null stale target is freed first.
    expect(ensure).toContain('this.reliefScratch !== null')
    expect(ensure).toContain('this.reliefScratch.w === this.dw')
    expect(ensure).toContain('this.reliefScratch.h === this.dh')
    expect(ensure).toContain('this.g.disposeTarget(this.reliefScratch)')
    // The thickness-allocation pin stays at exactly one match: the scratch name
    // never matches this pattern.
    expect(ENGINE_SOURCE.match(/this\.relief\s*=/g) ?? []).toHaveLength(1)
    // Document-sized, but never a docTargets() entry: no sheet wipe or resize
    // copy may reach it; its disposal is the explicit full-clear path only.
    const docTargets = sliceBetween(ENGINE_SOURCE, 'private docTargets(): Target[] {', 'private createDocument(')
    expect(docTargets).not.toContain('reliefScratch')
  })

  it('nulls the scratch beside forgetLayer() in createDocument and restore, before disposeTargets frees every target', () => {
    const slices = [
      sliceBetween(ENGINE_SOURCE, 'private createDocument(', 'private resetPaintState('),
      sliceBetween(ENGINE_SOURCE, 'restore(s: DocumentSnapshot)', 'get zoom()'),
    ]
    for (const body of slices) {
      expect(body.match(/this\.reliefScratch = null;/g) ?? []).toHaveLength(1)
      const nullAt = body.indexOf('this.reliefScratch = null;')
      const forgetAt = body.indexOf('this.forgetLayer();')
      const disposeAt = body.indexOf('this.g.disposeTargets();')
      expect(forgetAt, 'forgetLayer() missing').toBeGreaterThanOrEqual(0)
      expect(disposeAt, 'disposeTargets() missing').toBeGreaterThanOrEqual(0)
      expect(forgetAt).toBeLessThan(disposeAt)
      expect(nullAt).toBeLessThan(disposeAt)
      // Bare and unconditional, immediately after forgetLayer(): a SAME-SIZE
      // restore never changes dw/dh, so ensureReliefScratch's dimension check
      // cannot fire there — only this null can stop the next smoothing dab from
      // blitting into a framebuffer disposeTargets() just deleted.
      expect(body).toContain('this.forgetLayer();\n    this.reliefScratch = null;\n    this.g.disposeTargets();')
    }
  })

  it('smooths one dab: a grown read rect blitted to the scratch, one wake-free touch', () => {
    expect(ENGINE_SOURCE.match(/private reliefSmoothDab\(/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/private ensureReliefScratch\(/g) ?? []).toHaveLength(1)
    const pass = sliceBetween(ENGINE_SOURCE, 'private reliefSmoothDab(', 'private brushInk(')
    // The write rect is the dab's own footprint, never a wider stamp extent.
    expect(pass).toContain('this.stampRect(x, y, r, this.dw, this.dh, 1.0)')
    // The read rect grows by the kernel radius + 1 texels a side.
    expect(pass).toContain('Math.ceil(RELIEF_SMOOTH_KERNEL) + 1')
    expect(pass).toContain('g.blit(this.relief.views[0]')
    expect(pass).toContain('scratch.views[0]')
    // The program reads the scratch and only the shipped constants.
    expect(pass).toContain('const p = this.programs.reliefSmooth;')
    for (const uniform of ['uRelief', 'uTexel', 'uPoint', 'uAspect', 'uRadius', 'uRate', 'uTap', 'uDeadband']) {
      expect(pass, `missing uniform ${uniform}`).toContain(`.${uniform}`)
    }
    expect(pass).toContain('gl.disable(gl.BLEND);')
    expect(pass).toContain('g.draw(this.relief, writeRect);')
    // Undo rides the dab's own wake-free touch (pool 0 snapshots this.relief;
    // wake=false never wakes the fluid sim).
    expect(pass).toContain('this.touch(grown, false);')
    // Relief only: no pigment, water, coverage, last-touch or protection site.
    for (const token of [
      'this.ink', 'this.fixed', 'this.wet', 'this.cover', 'this.lastTouch', 'protectHistory', 'bristleSnapshot(',
    ]) {
      expect(pass, `the pass must not reach ${token}`).not.toContain(token)
    }
  })

  it('routes a smoothing stroke into the diffusion branch before any brush work', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush.match(/this\.reliefSmoothDab\(/g) ?? []).toHaveLength(1)
    const branchAt = brush.indexOf('if (s.smoothRelief) {')
    const brushAt = brush.indexOf('const b = this.brush;')
    const bristleAt = brush.indexOf('isBristleResponse(b)')
    expect(branchAt, 'the smoothing branch is missing').toBeGreaterThanOrEqual(0)
    // FIRST statement of the case: before the brush read and before any bristle
    // seeding, so a smoothing stroke reads no brush state and seeds no set.
    expect(branchAt).toBeLessThan(brushAt)
    expect(branchAt).toBeLessThan(bristleAt)
    expect(brush.slice(0, branchAt), 'the branch must be the case first statement').not.toContain('const ')
    // From the branch to its break: only the diffusion pass runs.
    const breakAt = brush.indexOf('break;', branchAt)
    expect(breakAt).toBeGreaterThan(branchAt)
    const branch = brush.slice(branchAt, breakAt)
    expect(branch).toContain('this.eachDab(')
    expect(branch).toContain('this.reliefSmoothDab(')
    for (const token of [
      'brushInk', 'coverageDeposit', 'bristleInk', 'coverPass', 'brushWet', 'bristleTouch',
      'carrierPass', 'bristleTravel', 'beginBristles', 'splatVelocity', 'reliefAmount',
    ]) {
      expect(branch, `a smoothing dab must not reach ${token}`).not.toContain(token)
    }
  })

  it('draws no entropy of its own', () => {
    const pass = sliceBetween(ENGINE_SOURCE, 'private ensureReliefScratch(', 'private brushInk(')
    expect(pass).not.toContain('this.rng(')
    expect(pass).not.toContain('Math.random')
  })

  it('latches smoothRelief at pointerdown and threads it through scriptBegin and onStrokeEnd', () => {
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain("const smoothRelief = e.metaKey && tool === 'brush';")
    // Stamped into the stroke literal, like the tool.
    expect(pointerdown).toContain('smoothRelief,')
    // The scripted path carries it as the 11th argument, after the pigment.
    expect(ENGINE_SOURCE).toContain(
      "scriptBegin(tool: Tool, x: number, y: number, pressure: number, step: string | false = 'Stroke', maxRadius?: number, tiltX = 0, tiltY = 0, widthScale = 1, pigment?: Pigment, smoothRelief = false): boolean {",
    )
    const script = sliceBetween(ENGINE_SOURCE, 'scriptBegin(tool: Tool,', 'this.openLayer(this.stroke);')
    expect(script).toContain('smoothRelief,')
    // The record seam: the stroke is already nulled when the callback fires, so
    // the flag rides the second argument.
    expect(ENGINE_SOURCE).toContain('onStrokeEnd?(tool: Tool, smoothRelief?: boolean): void;')
    expect(ENGINE_SOURCE).toContain('this.callbacks.onStrokeEnd?.(s.tool, s.smoothRelief);')
  })

  it('never opens the edge layer for a smoothing stroke', () => {
    // quick 261128-r9p: the gate is the OR of the two layer-opening params
    // (Edge blur alone opens the layer); smoothRelief still wins outright.
    // quick 261208-ize: a live motion stroke opens the layer as well.
    expect(ENGINE_SOURCE).toContain(
      "return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && s.tool === 'brush' && isBristleResponse(this.brush);",
    )
  })
})
