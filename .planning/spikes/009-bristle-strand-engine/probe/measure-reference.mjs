#!/usr/bin/env node
// ============================================================
//  SPIKE 007 — measure the artist's reference stroke (reference/brush-emboss.png).
//
//  The probe page cannot decode the PNG synchronously before headless Chrome
//  dumps the DOM, so the reference is measured here instead: macOS `sips`
//  converts the PNG to a 32-bit BMP, and this script parses the BMP directly
//  (no dependency). The numbers land in results/reference.json; the reference
//  image itself is shown in results/contact-sheet.html.
//
//  What it measures, per stroke (blue / magenta):
//    - bbox (top-down image coordinates)
//    - luma p5 / p50 / p95 and the range inside the bbox
//    - the across-profile texture energy (3-tap high-pass)
//    - the thread period: the first local maximum of the mean across-profile
//      autocorrelation after its first trough, plus the half-lag and trough
//    - threads across = bbox height / period
//
//  Usage: node .planning/spikes/007-emboss-fiber-lanes/probe/measure-reference.mjs
// ============================================================

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(here, '../results')
const source = resolve(here, '../reference/brush-emboss.png')
const bmpPath = join(tmpdir(), 'spike-007-brush-emboss.bmp')

if (!existsSync(source)) {
  console.error(`reference not found: ${source}`)
  process.exit(1)
}

const sips = spawnSync('sips', ['-s', 'format', 'bmp', source, '--out', bmpPath], { encoding: 'utf8' })
if (sips.status !== 0) {
  console.error(sips.stderr || sips.stdout || 'sips failed')
  process.exit(1)
}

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
const sr = shift(maskR), sg = shift(maskG), sb = shift(maskB)

function pixel(x, y) {
  const row = topDown ? y : height - 1 - y
  const i = dataOffset + (row * width + x) * 4
  const v = buf.readUInt32LE(i)
  const r = Math.round((((v & maskR) >>> sr.shift) / sr.max) * 255)
  const g = Math.round((((v & maskG) >>> sg.shift) / sg.max) * 255)
  const b = Math.round((((v & maskB) >>> sb.shift) / sb.max) * 255)
  return [r, g, b]
}

const isBlue = (r, g, b) => b > r + 25 && b > g + 10 && b > 55
const isPink = (r, g, b) => r > g + 50 && b > g + 15 && r > 100

function bbox(mask) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y)
      if (mask(r, g, b)) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 }
}

const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d

function median(arr) {
  if (arr.length === 0) return null
  const s = [...arr].sort((a, b) => a - b)
  return s[Math.floor((s.length - 1) / 2)]
}

/**
 * The artist's own frame, measured on the reference exactly like the engine's
 * `strandStats`: ribbon width (ink run), valley width (paper run), and how many
 * ribbons one column crosses; plus the centerline wave (p10–p90 swing and the
 * zero-crossing wavelength) that the probe's scene is matched to.
 */
function strandAndWaveStats(box, mask) {
  const coreX0 = box.x0 + Math.round((box.x1 - box.x0) * 0.10)
  const coreX1 = box.x1 - Math.round((box.x1 - box.x0) * 0.10)
  const coreY0 = box.y0 + Math.round((box.y1 - box.y0) * 0.20)
  const coreY1 = box.y1 - Math.round((box.y1 - box.y0) * 0.20)
  const inkWidths = []
  const gapWidths = []
  const runs = []
  let paper = 0
  let total = 0
  for (let x = coreX0; x < coreX1; x += 1) {
    let ink = null
    let start = coreY0
    let colRuns = 0
    for (let y = coreY0; y < coreY1; y += 1) {
      const [r, g, b] = pixel(x, y)
      const isInk = (r + g + b) / 3 < 240
      total += 1
      if (!isInk) paper += 1
      if (ink === null) { ink = isInk; start = y; continue }
      if (isInk === ink) continue
      if (start > coreY0) (ink ? inkWidths : gapWidths).push(y - start)
      if (ink) colRuns += 1
      start = y
      ink = isInk
    }
    if (ink) colRuns += 1
    runs.push(colRuns)
  }
  const cy = []
  for (let x = box.x0; x < box.x1; x += 1) {
    let sum = 0
    let n = 0
    for (let y = box.y0; y < box.y1; y += 1) {
      const [r, g, b] = pixel(x, y)
      if (mask(r, g, b)) { sum += y + 0.5; n += 1 }
    }
    if (n > 0) cy.push(sum / n)
  }
  const sorted = [...cy].sort((a, b) => a - b)
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]
  const mean = cy.reduce((s, v) => s + v, 0) / Math.max(cy.length, 1)
  let crossings = 0
  for (let i = 1; i < cy.length; i += 1) {
    if ((cy[i - 1] - mean) * (cy[i] - mean) < 0) crossings += 1
  }
  return {
    inkWidthMedian: median(inkWidths),
    gapWidthMedian: median(gapWidths),
    inkRunsMedian: median(runs),
    paperCoreFraction: round(total > 0 ? paper / total : 0, 3),
    centerlineP10: round(at(0.1), 1),
    centerlineP90: round(at(0.9), 1),
    centerlineSwingP10P90: round(at(0.9) - at(0.1), 1),
    centerlineMin: round(sorted[0] ?? 0, 1),
    centerlineMax: round(sorted[sorted.length - 1] ?? 0, 1),
    waveCrossings: crossings,
    wavelengthPx: crossings >= 2 ? round((box.x1 - box.x0) / (crossings / 2), 1) : null,
  }
}

function strokeStats(box, mask) {
  const x0 = box.x0 + Math.round((box.x1 - box.x0) * 0.15)
  const x1 = box.x1 - Math.round((box.x1 - box.x0) * 0.15)
  const y0 = box.y0
  const y1 = box.y1
  const rows = y1 - y0
  const profiles = []
  const values = []
  for (let x = x0; x < x1; x += 1) {
    const p = new Float32Array(rows)
    let mean = 0
    for (let y = 0; y < rows; y += 1) {
      const [r, g, b] = pixel(x, y0 + y)
      const v = (r + g + b) / 3
      p[y] = v
      mean += v
      values.push(v)
    }
    mean /= rows
    for (let y = 0; y < rows; y += 1) p[y] -= mean
    profiles.push(p)
  }
  values.sort((a, b) => a - b)
  const at = (q) => values[Math.min(values.length - 1, Math.max(0, Math.round(q * (values.length - 1))))]
  const r = []
  const maxLag = Math.min(40, rows - 2)
  for (let lag = 1; lag <= maxLag; lag += 1) {
    let num = 0
    let den = 0
    for (const p of profiles) {
      for (let y = 0; y + lag < rows; y += 1) {
        num += p[y] * p[y + lag]
        den += p[y] * p[y]
      }
    }
    r.push(den > 0 ? num / den : 0)
  }
  let halfLag = null
  for (let i = 0; i < r.length; i += 1) {
    if (r[i] < 0.5) { halfLag = i + 1; break }
  }
  let troughLag = null
  let troughIndex = -1
  for (let i = 1; i < r.length - 1; i += 1) {
    if (r[i] <= r[i - 1] && r[i] <= r[i + 1] && r[i] < 0.2) { troughLag = i + 1; troughIndex = i; break }
  }
  let periodLag = null
  if (troughIndex >= 0) {
    for (let i = troughIndex + 1; i < r.length - 1; i += 1) {
      if (r[i] >= r[i - 1] && r[i] >= r[i + 1]) { periodLag = i + 1; break }
    }
  }
  let hp = 0
  let hpN = 0
  for (const p of profiles) {
    for (let y = 1; y < rows - 1; y += 1) {
      hp += Math.abs(p[y] - (p[y - 1] + p[y] + p[y + 1]) / 3)
      hpN += 1
    }
  }
  // Direct ridge count: local maxima of the raw luma profile with real
  // prominence. The profile autocorrelation is smeared by the reference's
  // wavy ribbons; the peak count per column is not. Median across columns.
  const median = (arr) => {
    const s = [...arr].sort((a, b) => a - b)
    return s.length ? s[Math.floor(s.length / 2)] : 0
  }
  const ridgeCounts = []
  for (let x = x0; x < x1; x += 1) {
    let count = 0
    for (let y = 1; y < rows - 1; y += 1) {
      const [r0, g0, b0] = pixel(x, y0 + y - 1)
      const [r1, g1, b1] = pixel(x, y0 + y)
      const [r2, g2, b2] = pixel(x, y0 + y + 1)
      const v0 = (r0 + g0 + b0) / 3, v1 = (r1 + g1 + b1) / 3, v2 = (r2 + g2 + b2) / 3
      if (v1 > v0 && v1 >= v2 && v1 > 120) count += 1
    }
    ridgeCounts.push(count)
  }
  const ridgesAcross = median(ridgeCounts)
  // The near-white INSIDE the stroke's CORE (the same 10 %/20 % inset the
  // engine probe uses): the competitor's ribbons are separated by unpainted
  // paper valleys, so much of the luma range is paper, not specular. This is
  // the share the engine's density-only fiber lanes cannot produce.
  let paperPx = 0
  let boxPx = 0
  const coreX0 = box.x0 + Math.round((box.x1 - box.x0) * 0.10)
  const coreX1 = box.x1 - Math.round((box.x1 - box.x0) * 0.10)
  const coreY0 = box.y0 + Math.round((box.y1 - box.y0) * 0.20)
  const coreY1 = box.y1 - Math.round((box.y1 - box.y0) * 0.20)
  for (let y = coreY0; y < coreY1; y += 1) {
    for (let x = coreX0; x < coreX1; x += 1) {
      const [r, g, b] = pixel(x, y)
      if ((r + g + b) / 3 >= 240) paperPx += 1
      boxPx += 1
    }
  }
  return {
    ridgesAcross,
    paperFraction: round(boxPx > 0 ? paperPx / boxPx : 0, 3),
    ridgePitch: ridgesAcross > 0 ? round(rows / ridgesAcross, 1) : null,
    bbox: box,
    bboxWidth: box.x1 - box.x0,
    bboxHeight: rows,
    lumaP5: Math.round(at(0.05)),
    lumaP50: Math.round(at(0.5)),
    lumaP95: Math.round(at(0.95)),
    lumaRange: Math.round(at(0.95) - at(0.05)),
    textureHP: round(hpN > 0 ? hp / hpN : 0, 3),
    corr: r.slice(0, 30).map((v) => round(v, 3)),
    halfLag,
    troughLag,
    periodLag,
    threadsAcross: periodLag !== null ? round(rows / periodLag, 1) : null,
    ...strandAndWaveStats(box, mask),
  }
}

const blueBox = bbox(isBlue)
const pinkBox = bbox(isPink)
const report = {
  source,
  image: { width, height },
  blue: blueBox ? strokeStats(blueBox, isBlue) : null,
  pink: pinkBox ? strokeStats(pinkBox, isPink) : null,
}
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'reference.json'), JSON.stringify(report, null, 2) + '\n')

console.log(`  reference : ${width} x ${height}`)
for (const key of ['blue', 'pink']) {
  const s = report[key]
  if (!s) { console.log(`  ${key.padEnd(9)} : not found`); continue }
  console.log(`  ${key.padEnd(9)} : bbox ${s.bboxWidth}x${s.bboxHeight} at (${s.bbox.x0},${s.bbox.y0})  luma p5/p50/p95 ${s.lumaP5}/${s.lumaP50}/${s.lumaP95} (range ${s.lumaRange})  textureHP ${s.textureHP}`)
  console.log(`  ${''.padEnd(9)}   thread period ${s.periodLag} px (half ${s.halfLag}, trough ${s.troughLag}) -> ${s.threadsAcross} threads across`)
  console.log(`  ${''.padEnd(9)}   ribbons: ink ${s.inkWidthMedian} px  valley ${s.gapWidthMedian} px  runs/column ${s.inkRunsMedian}  paper(core) ${s.paperCoreFraction}`)
  console.log(`  ${''.padEnd(9)}   centerline: swing p10–p90 ${s.centerlineSwingP10P90} px  min/max ${s.centerlineMin}/${s.centerlineMax}  crossings ${s.waveCrossings}  wavelength ${s.wavelengthPx} px`)
}
console.log(`\n  report: ${join(outDir, 'reference.json')}`)
