// Scratch probe — 261220-f3y: faithful replay of the artist's recorded strokes
// over a dark opaque underlay (a photo placement), basePickup on vs off.
// Real WatercolorEngine via createAquarelleEngineAdapter, headless Chrome.
import strokes from './strokes.json'
import { PHOTO_DATA_URL } from './photoData'
import { WatercolorEngine } from '../../src/playground/Engine'
import { createAquarelleEngineAdapter } from '../../src/adapter/engineAdapter'
import { PAPERS, type PaperPreset } from '../../src/playground/papers'
import { toStudioStroke, type AquarelleStrokePayload } from '../../src/payload/toStudioStroke'
import type { StudioStroke } from '@efxlab/efx-paint-host/animation'

const SHEET = 1080
const PAPER_SEED = 0xc0ffee
const COLD: PaperPreset | undefined = PAPERS.find((preset) => preset.id === 'cold')

interface RecordedPoint { x: number; y: number; p: number; tx: number; ty: number; tw: number }
interface RecordedStroke {
  brushId: string
  color: string
  params: Record<string, number>
  mutationId: number
  pts: RecordedPoint[]
}

let capturedEngine: WatercolorEngine | null = null

type Proto = { setManual: (manual: boolean) => void }
const enginePrototype = WatercolorEngine.prototype as unknown as Proto
const originalSetManual = enginePrototype.setManual
enginePrototype.setManual = function patchedSetManual(this: WatercolorEngine, manual: boolean) {
  if (capturedEngine === null) capturedEngine = this
  return originalSetManual.call(this, manual)
}

function makeStroke(rec: RecordedStroke): StudioStroke<AquarelleStrokePayload> {
  return toStudioStroke({
    tool: 'brush',
    color: rec.color,
    params: rec.params,
    brushId: rec.brushId,
    points: rec.pts.map((point) => ({ ...point })),
    mutationId: rec.mutationId,
    timestamp: 0,
  })
}

type UnderlayKind = 'split' | 'white' | 'black' | 'none' | 'photo'

function makeUnderlay(kind: UnderlayKind): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = SHEET
  canvas.height = SHEET
  const ctx = canvas.getContext('2d')!
  if (kind === 'black') {
    ctx.fillStyle = 'rgb(20,20,20)'
    ctx.fillRect(0, 0, SHEET, SHEET)
    return Promise.resolve(canvas)
  }
  if (kind === 'white' || kind === 'none') {
    ctx.fillStyle = 'rgb(242,242,242)'
    ctx.fillRect(0, 0, SHEET, SHEET)
    return Promise.resolve(canvas)
  }
  if (kind === 'split') {
    ctx.fillStyle = 'rgb(242,242,242)'
    ctx.fillRect(0, 0, SHEET / 2, SHEET)
    ctx.fillStyle = 'rgb(20,20,20)'
    ctx.fillRect(SHEET / 2, 0, SHEET / 2, SHEET)
    return Promise.resolve(canvas)
  }
  // 'photo' — the app's real key cache (Reference Paint bake of the portrait).
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, SHEET, SHEET)
      resolve(canvas)
    }
    img.onerror = () => reject(new Error('photo underlay failed to decode'))
    img.src = PHOTO_DATA_URL
  })
}

function readPixels(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('no 2d context')
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data
}

const toLinear = (v: number): number => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
const toSrgb = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)

interface Stats {
  texels: number
  paintedFraction: number
  meanCover: number
  meanSheet: [number, number, number]
  meanLive: [number, number, number]
}

/** Footprint mask: discs (radius px) around every recorded point, in texel space. */
function buildMask(recs: RecordedStroke[], w: number, h: number, radiusPx: number): Uint8Array {
  const mask = new Uint8Array(w * h)
  const r = Math.max(1, Math.round(radiusPx))
  const r2 = r * r
  for (const rec of recs) {
    for (const p of rec.pts) {
      const cx = Math.round(p.x * w)
      const cy = Math.round((1 - p.y) * h)
      for (let dy = -r; dy <= r; dy += 1) {
        const yy = cy + dy
        if (yy < 0 || yy >= h) continue
        for (let dx = -r; dx <= r; dx += 1) {
          if (dx * dx + dy * dy > r2) continue
          const xx = cx + dx
          if (xx < 0 || xx >= w) continue
          mask[yy * w + xx] = 1
        }
      }
    }
  }
  return mask
}

interface MaskBucket {
  texels: number
  paintedFraction: number
  coverAbove90: number
  meanCover: number
}

function maskStats(mask: Uint8Array, cover: Uint8ClampedArray, base: Uint8ClampedArray, w: number, h: number, dark: boolean): MaskBucket {
  let n = 0
  let painted = 0
  let above90 = 0
  let sum = 0
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x
      if (mask[idx] === 0) continue
      const i = idx * 4
      const minBase = Math.min(base[i]!, base[i + 1]!, base[i + 2]!)
      if (dark ? minBase >= 60 : minBase <= 180) continue
      const cov = cover[i]! / 255
      n += 1
      if (cov > 0.5) painted += 1
      if (cov >= 0.9) above90 += 1
      sum += cov
    }
  }
  return {
    texels: n,
    paintedFraction: Number((painted / Math.max(n, 1)).toFixed(4)),
    coverAbove90: Number((above90 / Math.max(n, 1)).toFixed(4)),
    meanCover: Number((sum / Math.max(n, 1)).toFixed(4)),
  }
}

/** Coarse ASCII maps: cover (#>0.9 +>0.5 .>0.1 else ' ') and base (B<60, w>180, else '.'). */
function asciiMaps(
  cover: Uint8ClampedArray,
  base: Uint8ClampedArray,
  w: number,
  h: number,
): { cover: string[]; base: string[] } {
  const cols = 54
  const rows = 36
  const coverRows: string[] = []
  const baseRows: string[] = []
  for (let ry = 0; ry < rows; ry += 1) {
    let line = ''
    let bline = ''
    for (let rx = 0; rx < cols; rx += 1) {
      const x0 = Math.floor((rx * w) / cols)
      const x1 = Math.floor(((rx + 1) * w) / cols)
      const y0 = Math.floor((ry * h) / rows)
      const y1 = Math.floor(((ry + 1) * h) / rows)
      let csum = 0
      let bsum = 0
      let n = 0
      let dark = 0
      let bright = 0
      for (let y = y0; y < y1; y += 4) {
        for (let x = x0; x < x1; x += 4) {
          const i = (y * w + x) * 4
          csum += cover[i]! / 255
          bsum += (base[i]! + base[i + 1]! + base[i + 2]!) / 3
          if (Math.min(base[i]!, base[i + 1]!, base[i + 2]!) < 60) dark += 1
          else if (Math.min(base[i]!, base[i + 1]!, base[i + 2]!) > 180) bright += 1
          n += 1
        }
      }
      const c = csum / Math.max(n, 1)
      line += c > 0.9 ? '#' : c > 0.5 ? '+' : c > 0.1 ? '.' : ' '
      bline += dark > n / 2 ? 'B' : bright > n / 2 ? 'w' : '.'
    }
    coverRows.push(line)
    baseRows.push(bline)
  }
  return { cover: coverRows, base: baseRows }
}

/** Dark-base texels by cover band: count and how many composite dark (live max < 90). */
function darkCoverBands(
  sheet: Uint8ClampedArray,
  cover: Uint8ClampedArray,
  base: Uint8ClampedArray,
  w: number,
  h: number,
): { band: string; count: number; liveDark: number; liveMean: number }[] {
  const bands = [
    { band: '0-0.1', lo: 0, hi: 0.1 },
    { band: '0.1-0.3', lo: 0.1, hi: 0.3 },
    { band: '0.3-0.5', lo: 0.3, hi: 0.5 },
    { band: '0.5-0.7', lo: 0.5, hi: 0.7 },
    { band: '0.7-0.9', lo: 0.7, hi: 0.9 },
    { band: '0.9-1.01', lo: 0.9, hi: 1.01 },
  ].map((b) => ({ ...b, count: 0, liveDark: 0, liveSum: 0, sheetSum: 0, baseSum: 0, sheetDark: 0 }))
  const examples: Record<string, unknown>[] = []
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      if (Math.min(base[i]!, base[i + 1]!, base[i + 2]!) >= 60) continue
      const cov = cover[i]! / 255
      const band = bands.find((b) => cov >= b.lo && cov < b.hi)
      if (!band) continue
      let m = 0
      for (let k = 0; k < 3; k += 1) {
        const tS = toLinear(sheet[i + k]! / 255)
        const tB = toLinear(base[i + k]! / 255)
        m = Math.max(m, Math.round(Math.min(1, toSrgb(tS * Math.pow(tB, 1 - cov))) * 255))
      }
      band.count += 1
      band.liveSum += m
      band.sheetSum += Math.max(sheet[i]!, sheet[i + 1]!, sheet[i + 2]!)
      band.baseSum += Math.max(base[i]!, base[i + 1]!, base[i + 2]!)
      if (m < 90) {
        band.liveDark += 1
        if (band.band === '0.9-1.01' && examples.length < 5) {
          examples.push({
            x, y, cover: cov,
            sheet: [sheet[i], sheet[i + 1], sheet[i + 2]],
            base: [base[i], base[i + 1], base[i + 2]],
            live: m,
          })
        }
      }
      if (Math.max(sheet[i]!, sheet[i + 1]!, sheet[i + 2]!) < 128) band.sheetDark += 1
    }
  }
  return bands.map((b) => ({
    band: b.band,
    count: b.count,
    liveDark: b.liveDark,
    liveMean: Number((b.liveSum / Math.max(b.count, 1)).toFixed(1)),
    sheetMeanMax: Number((b.sheetSum / Math.max(b.count, 1)).toFixed(1)),
    baseMeanMax: Number((b.baseSum / Math.max(b.count, 1)).toFixed(1)),
    sheetDark: b.sheetDark,
    ...(b.band === '0.9-1.01' ? { examples } : {}),
  }))
}

interface RegionStats {
  all: Stats
  darkBase: Stats
  brightBase: Stats
  darkPainted: Stats
  darkHoles: Stats
  inFootprintDark?: MaskBucket
  inFootprintBright?: MaskBucket
  interiorGaps?: { dark: number; bright: number; darkUnpainted: number; brightUnpainted: number; darkCover: number; brightCover: number }
}

/**
 * Interior gap = an unpainted texel (cover < 0.3) with a painted texel
 * (cover > 0.5) within 60 px on BOTH sides in the same row — i.e. a hole
 * INSIDE the painted swath, not a gap between strokes.
 */
function interiorGaps(
  cover: Uint8ClampedArray,
  base: Uint8ClampedArray,
  w: number,
  h: number,
): NonNullable<RegionStats['interiorGaps']> {
  const REACH = 60
  let dark = 0
  let bright = 0
  let darkUnpainted = 0
  let brightUnpainted = 0
  let darkCover = 0
  let brightCover = 0
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      const cov = cover[i]! / 255
      if (cov >= 0.3) continue
      let left = false
      for (let dx = 1; dx <= REACH && x - dx >= 0; dx += 1) {
        if (cover[(y * w + x - dx) * 4]! / 255 > 0.5) { left = true; break }
      }
      if (!left) continue
      let right = false
      for (let dx = 1; dx <= REACH && x + dx < w; dx += 1) {
        if (cover[(y * w + x + dx) * 4]! / 255 > 0.5) { right = true; break }
      }
      if (!right) continue
      const minBase = Math.min(base[i]!, base[i + 1]!, base[i + 2]!)
      if (minBase < 60) {
        dark += 1
        darkUnpainted += cov < 0.05 ? 1 : 0
        darkCover += cov
      } else if (minBase > 180) {
        bright += 1
        brightUnpainted += cov < 0.05 ? 1 : 0
        brightCover += cov
      }
    }
  }
  return {
    dark,
    bright,
    darkUnpainted,
    brightUnpainted,
    darkCover: Number((darkCover / Math.max(dark, 1)).toFixed(4)),
    brightCover: Number((brightCover / Math.max(bright, 1)).toFixed(4)),
  }
}

interface Bucket {
  n: number
  painted: number
  coverSum: number
  sheet: number[]
  live: number[]
  covers: number[]
}

/**
 * Classify every texel by the UNDERLAY brightness (min channel): dark < 60,
 * bright > 180. Deposit (cover) and the live composite per class — the direct
 * question: does the paint fail where the photo is dark? `darkHoles` = dark
 * base texels whose LIVE COMPOSITE is still dark (max channel < 90) — the
 * black leaf areas; report the cover and sheet sitting behind them.
 */
function measureRegions(
  sheet: Uint8ClampedArray,
  cover: Uint8ClampedArray,
  base: Uint8ClampedArray,
  w: number,
  h: number,
): RegionStats {
  const mk = (): Bucket => ({ n: 0, painted: 0, coverSum: 0, sheet: [0, 0, 0], live: [0, 0, 0], covers: [] })
  const acc = { all: mk(), dark: mk(), bright: mk(), darkPainted: mk(), darkHoles: mk() }
  const add = (bucket: Bucket, i: number, cov: number, live: [number, number, number]): void => {
    bucket.n += 1
    if (cov > 0.5) bucket.painted += 1
    bucket.coverSum += cov
    if (bucket.covers.length < 4096) bucket.covers.push(cov)
    for (let k = 0; k < 3; k += 1) {
      bucket.sheet[k]! += sheet[i + k]!
      bucket.live[k]! += live[k]!
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      const cov = cover[i]! / 255
      const live: [number, number, number] = [0, 0, 0]
      for (let k = 0; k < 3; k += 1) {
        const tS = toLinear(sheet[i + k]! / 255)
        const tB = toLinear(base[i + k]! / 255)
        live[k] = Math.round(Math.min(1, toSrgb(tS * Math.pow(tB, 1 - cov))) * 255)
      }
      add(acc.all, i, cov, live)
      const minBase = Math.min(base[i]!, base[i + 1]!, base[i + 2]!)
      if (minBase < 60) {
        add(acc.dark, i, cov, live)
        if (cov > 0.5) add(acc.darkPainted, i, cov, live)
        if (Math.max(live[0], live[1], live[2]) < 90) add(acc.darkHoles, i, cov, live)
      } else if (minBase > 180) {
        add(acc.bright, i, cov, live)
      }
    }
  }
  const pct = (values: number[], q: number): number => {
    if (values.length === 0) return 0
    const sorted = [...values].sort((a, b) => a - b)
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]!
  }
  const finish = (b: Bucket): Stats & { coverP10: number; coverP90: number } => ({
    texels: b.n,
    paintedFraction: Number((b.painted / Math.max(b.n, 1)).toFixed(4)),
    meanCover: Number((b.coverSum / Math.max(b.n, 1)).toFixed(4)),
    coverP10: Number(pct(b.covers, 0.1).toFixed(3)),
    coverP90: Number(pct(b.covers, 0.9).toFixed(3)),
    meanSheet: b.sheet.map((v) => Number((v / Math.max(b.n, 1)).toFixed(1))) as [number, number, number],
    meanLive: b.live.map((v) => Number((v / Math.max(b.n, 1)).toFixed(1))) as [number, number, number],
  })
  return {
    all: finish(acc.all),
    darkBase: finish(acc.dark),
    brightBase: finish(acc.bright),
    darkPainted: finish(acc.darkPainted),
    darkHoles: finish(acc.darkHoles),
  }
}

type Mode = 'on' | 'off' | 'flip'
type BrushKey = 'impasto' | 'round' | 'batch' | 'batch2'

function pickStrokes(brush: BrushKey, index: number): RecordedStroke[] {
  if (brush === 'impasto') return [(strokes as { impasto: RecordedStroke }).impasto]
  if (brush === 'batch') return (strokes as { batch: RecordedStroke[] }).batch
  if (brush === 'batch2') return (strokes as { batch2: RecordedStroke[] }).batch2
  const rounds = (strokes as { rounds: RecordedStroke[] }).rounds
  return [rounds[Math.min(Math.max(0, index), rounds.length - 1)]!]
}

async function runScene(mode: Mode, brush: BrushKey, index: number, underlayKind: UnderlayKind): Promise<Record<string, unknown>> {
  if (!COLD) throw new Error("paper preset 'cold' is not in PAPERS")
  capturedEngine = null
  const recs = pickStrokes(brush, index)
  const adapter = createAquarelleEngineAdapter({
    width: SHEET,
    height: SHEET,
    paperPreset: COLD,
    paperStrength: 1,
    paperSeed: PAPER_SEED,
  })
  try {
    const engine = capturedEngine
    if (engine === null) throw new Error('probe never captured the adapter engine')
    const underlay = await makeUnderlay(underlayKind)
    if (underlayKind !== 'none') {
      if (mode === 'on') engine.setUnderlay(underlay, true)
      else if (mode === 'off') engine.setUnderlay(underlay, false)
      else {
        engine.setUnderlay(underlay, true)
        engine.setUnderlay(underlay, false)
      }
    }
    for (const rec of recs) adapter.applyStroke(makeStroke(rec))
    const sheetCanvas = engine.exportCanvas('transparent')
    const coverCanvas = engine.exportCoverageCanvas()
    const sheet = readPixels(sheetCanvas)
    const cover = readPixels(coverCanvas)
    const base = readPixels(underlay)
    const w = sheetCanvas.width
    const h = sheetCanvas.height
    // The live display composite: t' = sRGB(lin(tSheet) * lin(tBase)^(1 - cover)).
    const liveCanvas = document.createElement('canvas')
    liveCanvas.width = w
    liveCanvas.height = h
    const lctx = liveCanvas.getContext('2d')!
    const limg = lctx.createImageData(w, h)
    for (let i = 0; i < sheet.length; i += 4) {
      const cov = cover[i]! / 255
      for (let k = 0; k < 3; k += 1) {
        const tS = toLinear(sheet[i + k]! / 255)
        const tB = toLinear(base[i + k]! / 255)
        limg.data[i + k] = Math.round(Math.min(1, toSrgb(tS * Math.pow(tB, 1 - cov))) * 255)
      }
      limg.data[i + 3] = 255
    }
    lctx.putImageData(limg, 0, 0)
    // The REAL displayFS (mode 4 + underlay): render to the engine canvas and
    // read the default framebuffer — the GLSL pow(0.0, 0.0) is not JS's.
    let actualDisplay: Record<string, unknown> | null = null
    let actualPng: string | null = null
    try {
      // The adapter's engine canvas is detached (fitCanvas reads a 0×0 box).
      // Lay it out at document size, re-fit, and switch to compositor mode so
      // view maps 1:1 onto the sheet and drawDisplay takes the mode-4 path.
      const pe = engine as unknown as {
        gl: WebGL2RenderingContext
        canvas: HTMLCanvasElement
        dirty: unknown
        dirtyAll: boolean
        render(): void
        fitCanvas(): void
      }
      pe.canvas.style.width = `${SHEET}px`
      pe.canvas.style.height = `${SHEET}px`
      pe.canvas.style.display = 'block'
      document.body.appendChild(pe.canvas)
      pe.fitCanvas()
      engine.setCompositorLayer(true)
      pe.dirty = null
      pe.dirtyAll = true
      pe.render()
      const gl = pe.gl
      const gw = gl.drawingBufferWidth
      const gh = gl.drawingBufferHeight
      const buf = new Uint8Array(gw * gh * 4)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.readPixels(0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      const ac = document.createElement('canvas')
      ac.width = gw
      ac.height = gh
      const actx = ac.getContext('2d')!
      const aimg = actx.createImageData(gw, gh)
      // Mode 4 writes PREMULTIPLIED pigment; convert over-white and flip rows.
      let actualDarkOnDarkPainted = 0
      let actualDarkOnDarkPaintedBaseZero = 0
      let darkPainted = 0
      for (let y = 0; y < gh; y += 1) {
        const srcRow = gh - 1 - y
        for (let x = 0; x < gw; x += 1) {
          const si = (srcRow * gw + x) * 4
          const di = (y * gw + x) * 4
          const a = buf[si + 3]! / 255
          // over white: rgb_a + (1 - a)
          const r = Math.min(255, buf[si]! + Math.round((1 - a) * 255))
          const g = Math.min(255, buf[si + 1]! + Math.round((1 - a) * 255))
          const b = Math.min(255, buf[si + 2]! + Math.round((1 - a) * 255))
          aimg.data[di] = r
          aimg.data[di + 1] = g
          aimg.data[di + 2] = b
          aimg.data[di + 3] = 255
          const cov = cover[di]! / 255
          const baseMin = Math.min(base[di]!, base[di + 1]!, base[di + 2]!)
          if (baseMin < 60 && cov > 0.5) {
            darkPainted += 1
            if (Math.max(r, g, b) < 90) {
              actualDarkOnDarkPainted += 1
              if (Math.max(base[di]!, base[di + 1]!, base[di + 2]!) === 0) actualDarkOnDarkPaintedBaseZero += 1
            }
          }
        }
      }
      actx.putImageData(aimg, 0, 0)
      actualPng = ac.toDataURL('image/png')
      actualDisplay = { gw, gh, darkPainted, actualDarkOnDarkPainted, actualDarkOnDarkPaintedBaseZero }
    } catch (error) {
      actualDisplay = { error: error instanceof Error ? error.message : String(error) }
    }
    return {
      mode,
      brush,
      index,
      underlayKind,
      strokeCount: recs.length,
      brushId: recs[0]!.brushId,
      color: recs[0]!.color,
      pickup: recs[0]!.params.pickup,
      sheet: { w, h },
      regions: {
        ...measureRegions(sheet, cover, base, w, h),
        inFootprintDark: maskStats(buildMask(recs, w, h, 12), cover, base, w, h, true),
        inFootprintBright: maskStats(buildMask(recs, w, h, 12), cover, base, w, h, false),
        interiorGaps: interiorGaps(cover, base, w, h),
      },
      ascii: asciiMaps(cover, base, w, h),
      darkBands: darkCoverBands(sheet, cover, base, w, h),
      coverMax: (() => {
        let max = 0
        let atOne = 0
        let above98 = 0
        let painted = 0
        for (let i = 0; i < cover.length; i += 4) {
          const c = cover[i]! / 255
          if (c > max) max = c
          if (c >= 0.999) atOne += 1
          if (c >= 0.975) above98 += 1
          if (c > 0.5) painted += 1
        }
        return { max, atOne, above98, painted }
      })(),
      baseZeroSplit: (() => {
        // Painted texels whose base is exact zero, split at cover == 1.
        let none = 0
        let partial = 0
        let atOne = 0
        for (let i = 0; i < cover.length; i += 4) {
          if (Math.max(base[i]!, base[i + 1]!, base[i + 2]!) !== 0) continue
          const c = cover[i]! / 255
          if (c <= 0.5) none += 1
          else if (c >= 0.999) atOne += 1
          else partial += 1
        }
        return { unpainted: none, partial, atOne }
      })(),
      sheetPng: sheetCanvas.toDataURL('image/png'),
      coverPng: coverCanvas.toDataURL('image/png'),
      livePng: liveCanvas.toDataURL('image/png'),
      actualPng,
      actualDisplay,
    }
  } finally {
    adapter.dispose()
  }
}

function main(): void {
  const fail = (error: unknown): void => {
    const message = error instanceof Error ? error.message : String(error)
    const pre = document.getElementById('result')
    if (pre) pre.textContent = JSON.stringify({ verdict: `PHOTO-UNDERLAY FAIL ${message}`, error: message })
  }
  try {
    const params = new URLSearchParams(location.search)
    const modeRaw = params.get('mode') ?? 'on'
    if (modeRaw !== 'on' && modeRaw !== 'off' && modeRaw !== 'flip') throw new Error(`invalid mode "${modeRaw}"`)
    const brushRaw = params.get('brush') ?? 'impasto'
    if (
      brushRaw !== 'impasto' &&
      brushRaw !== 'round' &&
      brushRaw !== 'batch' &&
      brushRaw !== 'batch2'
    ) {
      throw new Error(`invalid brush "${brushRaw}"`)
    }
    const index = Number(params.get('index') ?? '0')
    const underlayRaw = params.get('underlay') ?? 'black'
    if (
      underlayRaw !== 'split' &&
      underlayRaw !== 'white' &&
      underlayRaw !== 'black' &&
      underlayRaw !== 'none' &&
      underlayRaw !== 'photo'
    ) {
      throw new Error(`invalid underlay "${underlayRaw}"`)
    }
    runScene(modeRaw, brushRaw, index, underlayRaw)
      .then((result) => {
        const pre = document.getElementById('result')
        if (!pre) throw new Error('missing pre#result')
        pre.textContent = JSON.stringify({ verdict: 'PHOTO-UNDERLAY CAPTURED', ...result })
        const status = document.getElementById('status')
        if (status) status.textContent = 'DONE'
      })
      .catch(fail)
  } catch (error) {
    fail(error)
  }
}

main()
