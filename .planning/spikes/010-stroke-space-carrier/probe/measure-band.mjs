#!/usr/bin/env node
// ============================================================
//  SPIKE 009 Step 0 — the low-frequency colour-noise gate.
//
//  The blotch the artist rejects is a ~4-12 px scale mottle. The probe's
//  existing `hpStd` is a 3x3 high-pass residual (fine texture), and
//  `chromaStd` is a whole-window spread (mixes every scale), so neither
//  isolates the band the artist actually sees.
//
//  This script measures ONE definition on any PNG — the reference crop or a
//  probe render — so the gate is like-for-like by construction:
//
//    luma   = 0.2126 R + 0.7152 G + 0.0722 B
//    chroma = max(R,G,B) - min(R,G,B)
//    band   = boxBlur(field, r=2) - boxBlur(field, r=6)
//             (5x5 minus 13x13 -> passband roughly 5-13 px features)
//    reported = std of `band` over the core window
//
//  The core window is the probe's own `coreWindow(bbox)`: inset 8 % in x and
//  20 % in y. The bbox is the inked extent, ink = (R+G+B)/3 < 240, which is
//  the same ink test the 007 reference measurement used.
//
//  Usage:
//    node probe/measure-band.mjs <png> [<png> ...] [--json]
// ============================================================

import { readFileSync, existsSync } from 'node:fs'
import { join, basename, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'

const R1 = 2 // 5x5 box
const R2 = 6 // 13x13 box

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const files = args.filter((a) => !a.startsWith('--'))

if (files.length === 0) {
  console.error('usage: node probe/measure-band.mjs <png> [<png> ...] [--json]')
  process.exit(1)
}

/** Decode a PNG to raw RGB via sips -> 32-bit BMP (no dependency). */
function decodePng(path) {
  if (!existsSync(path)) throw new Error(`not found: ${path}`)
  const bmpPath = join(tmpdir(), `spike-009-band-${process.pid}-${basename(path)}.bmp`)
  const sips = spawnSync('sips', ['-s', 'format', 'bmp', path, '--out', bmpPath], { encoding: 'utf8' })
  if (sips.status !== 0) throw new Error(sips.stderr || sips.stdout || 'sips failed')
  const buf = readFileSync(bmpPath)
  if (buf.toString('ascii', 0, 2) !== 'BM') throw new Error('not a BMP')
  const dataOffset = buf.readUInt32LE(10)
  const width = buf.readInt32LE(18)
  const heightRaw = buf.readInt32LE(22)
  const topDown = heightRaw < 0
  const height = Math.abs(heightRaw)
  const bpp = buf.readUInt16LE(28)
  if (bpp !== 32) throw new Error(`expected 32-bit BMP, got ${bpp}`)
  const maskR = buf.readUInt32LE(54)
  const maskG = buf.readUInt32LE(58)
  const maskB = buf.readUInt32LE(62)
  const shift = (mask) => {
    if (mask === 0) return { shift: 0, max: 0 }
    let s = 0
    while (((mask >>> s) & 1) === 0) s += 1
    return { shift: s, max: mask >>> s }
  }
  const sr = shift(maskR)
  const sg = shift(maskG)
  const sb = shift(maskB)
  const rgb = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y += 1) {
    const row = topDown ? y : height - 1 - y
    for (let x = 0; x < width; x += 1) {
      const v = buf.readUInt32LE(dataOffset + (row * width + x) * 4)
      const o = (y * width + x) * 3
      rgb[o] = Math.round((((v & maskR) >>> sr.shift) / sr.max) * 255)
      rgb[o + 1] = Math.round((((v & maskG) >>> sg.shift) / sg.max) * 255)
      rgb[o + 2] = Math.round((((v & maskB) >>> sb.shift) / sb.max) * 255)
    }
  }
  return { width, height, rgb }
}

/** The inked extent: ink = (R+G+B)/3 < 240, as in the 007 reference measurement. */
function inkBBox({ width, height, rgb }) {
  let x0 = width
  let y0 = height
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 3
      if ((rgb[o] + rgb[o + 1] + rgb[o + 2]) / 3 < 240) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 }
}

/** The probe's own coreWindow(bbox): inset 8 % in x, 20 % in y. */
function coreWindow(bbox) {
  const w = bbox.x1 - bbox.x0
  const h = bbox.y1 - bbox.y0
  const dx = Math.max(3, Math.round(w * 0.08))
  const dy = Math.max(3, Math.round(h * 0.2))
  return {
    x0: bbox.x0 + dx,
    y0: bbox.y0 + dy,
    x1: Math.max(bbox.x0 + dx + 8, bbox.x1 - dx),
    y1: Math.max(bbox.y0 + dy + 8, bbox.y1 - dy),
  }
}

/** Separable box blur, edge-clamped to the window. */
function boxBlur(field, cw, ch, r) {
  const tmp = new Float32Array(cw * ch)
  const out = new Float32Array(cw * ch)
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const a = Math.max(0, x - r)
      const b = Math.min(cw - 1, x + r)
      let s = 0
      for (let xx = a; xx <= b; xx += 1) s += field[y * cw + xx]
      tmp[y * cw + x] = s / (b - a + 1)
    }
  }
  for (let y = 0; y < ch; y += 1) {
    const a = Math.max(0, y - r)
    const b = Math.min(ch - 1, y + r)
    for (let x = 0; x < cw; x += 1) {
      let s = 0
      for (let yy = a; yy <= b; yy += 1) s += tmp[yy * cw + x]
      out[y * cw + x] = s / (b - a + 1)
    }
  }
  return out
}

function stdOf(a) {
  let m = 0
  for (const v of a) m += v
  m /= Math.max(1, a.length)
  let s = 0
  for (const v of a) s += (v - m) ** 2
  return Math.sqrt(s / Math.max(1, a.length))
}

function bandStd(field, cw, ch) {
  const lo = boxBlur(field, cw, ch, R1)
  const hi = boxBlur(field, cw, ch, R2)
  const band = new Float32Array(cw * ch)
  for (let i = 0; i < band.length; i += 1) band[i] = lo[i] - hi[i]
  return stdOf(band)
}

/**
 * The band field restricted to INK, using a normalized (masked) convolution so
 * paper does not bleed into the film estimate. This separates the two things
 * the unmasked band std conflates: film mottle, and high-contrast open-paper
 * gaps between ribbons. `mask` is 1 on ink, 0 on paper.
 *
 * Returns the band value per texel plus a validity flag (false where the texel
 * is paper, or where its blur window is mostly paper and the normalized
 * estimate would import the paper edge instead of the film).
 */
function maskedBandField(field, mask, cw, ch) {
  const weighted = new Float32Array(cw * ch)
  for (let i = 0; i < weighted.length; i += 1) weighted[i] = field[i] * mask[i]
  const loW = boxBlur(weighted, cw, ch, R1)
  const hiW = boxBlur(weighted, cw, ch, R2)
  const loM = boxBlur(mask, cw, ch, R1)
  const hiM = boxBlur(mask, cw, ch, R2)
  const band = new Float32Array(cw * ch)
  const valid = new Uint8Array(cw * ch)
  for (let i = 0; i < field.length; i += 1) {
    if (mask[i] < 0.5) continue
    if (loM[i] < 0.85 || hiM[i] < 0.85) continue
    band[i] = loW[i] / loM[i] - hiW[i] / hiM[i]
    valid[i] = 1
  }
  return { band, valid }
}

function maskedBandStd(field, mask, cw, ch) {
  const { band, valid } = maskedBandField(field, mask, cw, ch)
  const vals = []
  for (let i = 0; i < band.length; i += 1) if (valid[i]) vals.push(band[i])
  if (vals.length < 16) return null
  return stdOf(Float32Array.from(vals))
}

/**
 * Directional coherence of the band field: the mean normalized autocorrelation
 * at lags 1..MAXLAG along the stroke (x) versus across it (y).
 *
 * This is the measurement a scalar std cannot make. A scalar band std is blind
 * to whether its variance is STRUCTURE (strands coherent along the stroke) or
 * GRAIN (isotropic mottle). The reference is strands, so its along-coherence
 * must dominate; an isotropic mottle scores ~1 on the ratio.
 */
const MAXLAG = 8

function anisotropy(field, mask, cw, ch) {
  const { band, valid } = maskedBandField(field, mask, cw, ch)
  const corr = (dx, dy) => {
    let n = 0
    let sa = 0
    let sb = 0
    let sab = 0
    let sa2 = 0
    let sb2 = 0
    for (let y = 0; y < ch; y += 1) {
      const yy = y + dy
      if (yy < 0 || yy >= ch) continue
      for (let x = 0; x < cw; x += 1) {
        const xx = x + dx
        if (xx < 0 || xx >= cw) continue
        const i = y * cw + x
        const j = yy * cw + xx
        if (!valid[i] || !valid[j]) continue
        const a = band[i]
        const b = band[j]
        sa += a
        sb += b
        sab += a * b
        sa2 += a * a
        sb2 += b * b
        n += 1
      }
    }
    if (n < 32) return null
    const ma = sa / n
    const mb = sb / n
    const va = sa2 / n - ma * ma
    const vb = sb2 / n - mb * mb
    if (va <= 1e-12 || vb <= 1e-12) return null
    return (sab / n - ma * mb) / Math.sqrt(va * vb)
  }
  const along = []
  const across = []
  for (let k = 1; k <= MAXLAG; k += 1) {
    const a = corr(k, 0)
    const c = corr(0, k)
    if (a !== null) along.push(a)
    if (c !== null) across.push(c)
  }
  if (along.length === 0 || across.length === 0) return null
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length
  const ma = mean(along)
  const mc = mean(across)
  // The difference, not the ratio: acAcross sits near 0 for an isotropic
  // field, so a ratio blows up and says nothing.
  return { along: ma, across: mc, diff: ma - mc }
}

/** 3x3 high-pass luma residual std — the probe's existing hpStd, for continuity. */
function hp3Std(luma, cw, ch) {
  const hp = new Float32Array(cw * ch)
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      let s = 0
      let n = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy
        if (yy < 0 || yy >= ch) continue
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx
          if (xx < 0 || xx >= cw) continue
          s += luma[yy * cw + xx]
          n += 1
        }
      }
      hp[y * cw + x] = luma[y * cw + x] - s / n
    }
  }
  return stdOf(hp)
}

function measure(path) {
  const img = decodePng(path)
  const bbox = inkBBox(img)
  if (!bbox) return { file: path, error: 'no ink found' }
  const win = coreWindow(bbox)
  const cw = win.x1 - win.x0
  const ch = win.y1 - win.y0
  if (cw < 8 || ch < 8) return { file: path, error: `core window too small (${cw}x${ch})` }
  const luma = new Float32Array(cw * ch)
  const chroma = new Float32Array(cw * ch)
  const mask = new Float32Array(cw * ch)
  let i = 0
  let paper = 0
  for (let y = win.y0; y < win.y1; y += 1) {
    for (let x = win.x0; x < win.x1; x += 1) {
      const o = (y * img.width + x) * 3
      const r = img.rgb[o]
      const g = img.rgb[o + 1]
      const b = img.rgb[o + 2]
      luma[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b
      chroma[i] = Math.max(r, g, b) - Math.min(r, g, b)
      // ink test: the same (R+G+B)/3 < 240 used for the bbox
      mask[i] = (r + g + b) / 3 < 240 ? 1 : 0
      if (mask[i] < 0.5) paper += 1
      i += 1
    }
  }
  const sorted = [...luma].sort((a, b) => a - b)
  const pct = (q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]
  const r2 = (v) => (v === null ? null : Math.round(v * 100) / 100)
  const inkLuma = maskedBandStd(luma, mask, cw, ch)
  const inkChroma = maskedBandStd(chroma, mask, cw, ch)
  const aniso = anisotropy(luma, mask, cw, ch)
  return {
    file: path,
    image: `${img.width}x${img.height}`,
    bbox: `${bbox.x1 - bbox.x0}x${bbox.y1 - bbox.y0}`,
    core: `${cw}x${ch}`,
    paperFrac: r2(paper / Math.max(1, cw * ch)),
    lumaP5: r2(pct(0.05)),
    lumaP50: r2(pct(0.5)),
    lumaP95: r2(pct(0.95)),
    chromaMean: r2(chroma.reduce((a, b) => a + b, 0) / Math.max(1, chroma.length)),
    lumaBandStd: r2(bandStd(luma, cw, ch)),
    chromaBandStd: r2(bandStd(chroma, cw, ch)),
    inkLumaBandStd: r2(inkLuma),
    inkChromaBandStd: r2(inkChroma),
    acAlong: aniso ? Math.round(aniso.along * 1000) / 1000 : null,
    acAcross: aniso ? Math.round(aniso.across * 1000) / 1000 : null,
    anisoDiff: aniso ? Math.round(aniso.diff * 1000) / 1000 : null,
    hp3Std: r2(hp3Std(luma, cw, ch)),
  }
}

const results = []
for (const f of files) {
  try {
    results.push(measure(resolve(f)))
  } catch (error) {
    results.push({ file: f, error: String(error.message || error) })
  }
}

if (asJson) {
  console.log(JSON.stringify(results, null, 2))
} else {
  const cols = ['file', 'image', 'bbox', 'core', 'paperFrac', 'lumaP5', 'lumaP50', 'lumaP95', 'chromaMean', 'lumaBandStd', 'chromaBandStd', 'inkLumaBandStd', 'inkChromaBandStd', 'acAlong', 'acAcross', 'anisoDiff', 'hp3Std']
  const rows = results.map((r) => cols.map((c) => (r[c] === undefined ? (r.error ? `ERR ${r.error}` : '-') : String(r[c]))))
  const widths = cols.map((c, i) => Math.max(c.length, ...rows.map((r) => r[i].length)))
  const line = (cells) => cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join('  ')
  console.log(line(cols))
  console.log(widths.map((w) => '-'.repeat(w)).join('  '))
  for (const r of rows) console.log(line(r))
}
