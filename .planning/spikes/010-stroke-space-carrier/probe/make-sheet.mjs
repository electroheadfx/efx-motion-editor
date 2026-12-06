#!/usr/bin/env node
// ============================================================
//  SPIKE 009 — build a reference side-by-side from a manifest.
//
//  CONTROL-INTEGRITY GATE (2026-12-03): a card built from a probe JSON must
//  carry a PASSING run signature for the arm it claims, and the run JSON must
//  echo its effective config. Any failure ABORTS the sheet — nothing is
//  written. This is the guard the mislabeled 008 tip control exposed: the
//  first contact sheet embedded the shipped dab-space tip while the caption
//  said 008 stroke advection.
//
//  Usage:
//    node probe/make-sheet.mjs [--manifest probe/sheets/009a.json] [--dry-run]
//
//  Manifest (paths relative to the spike root):
//    {
//      "title": "...", "lede": "...", "out": "results/side-by-side.html",
//      "correction": "optional red banner",
//      "rows": [{
//        "name": "Blue — ...",
//        "cards": [
//          { "label": "Reference · 007 crop", "img": "reference/reference-blue.png",
//            "note": "...", "metrics": { "ridges": "13 @ 12.4", "paper": 0.027, ... } },
//          { "label": "Baseline · shipped lanes", "img": "results/....png",
//            "json": "results/....json", "arm": "baseline" }
//        ]
//      }]
//    }
// ============================================================

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}
const manifestPath = resolve(root, flag('manifest', 'probe/sheets/009a.json'))
const dryRun = args.includes('--dry-run')
const abs = (p) => resolve(root, p)

const errors = []
const abort = (msg) => { errors.push(msg) }

if (!existsSync(manifestPath)) {
  console.error(`[sheet] manifest not found: ${manifestPath}`)
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))

// --- validation (before any HTML is built) ---------------------------------

// Re-evaluate the arm's KNOWN SIGNATURE from the run's own config + metrics.
// The embedded `signature` is the probe's self-check; this is the sheet's
// independent check, so a stale or hand-edited JSON cannot enter a sheet.
function recomputeSignature(arm, run) {
  const cfg = run.config
  const m = run.metrics ?? {}
  const strands = (cfg.scene ?? []).map((e) => e.strand)
  const paper = m.strands?.paperFraction
  const ridges = m.strands?.ridgesAcross
  const pitch = m.strands?.ridgePitch
  const checks = []
  if (arm === 'baseline') {
    checks.push(['fibers 70/30', cfg.params?.fiberLine === 70 && cfg.params?.fiberCell === 30,
      `fiberLine=${cfg.params?.fiberLine} fiberCell=${cfg.params?.fiberCell}`])
    checks.push(['strand off', strands.every((s) => s === null),
      strands.map((s) => (s === null ? 'not applied' : `on=${s.on}`)).join(' · ')])
  } else if (arm === 'candidate') {
    checks.push(['strand on', strands.some((s) => s !== null && s.on === 1),
      strands.map((s) => (s === null ? 'not applied' : `on=${s.on}`)).join(' · ')])
    checks.push(['strand field present (paper < 0.35)', typeof paper === 'number' && paper < 0.35, `paper=${paper ?? 'n/a'}`])
  } else if (arm === 'tip') {
    const eff = cfg.moduleLoad?.effective ?? {}
    checks.push(['tipmode=stroke', eff.tipmode === 'stroke',
      `effective tipmode=${eff.tipmode ?? 'n/a'} (tipalong=${eff.tipalong ?? 'n/a'} tipwrap=${eff.tipwrap ?? 'n/a'})`])
    checks.push(['008 paper 0.40-0.65', typeof paper === 'number' && paper >= 0.4 && paper <= 0.65, `paper=${paper ?? 'n/a'}`])
    checks.push(['sparse lanes', typeof ridges === 'number' && typeof pitch === 'number' && ridges <= 15 && pitch >= 5,
      `${ridges ?? 'n/a'} ridges @ ${pitch ?? 'n/a'} px`])
  } else {
    checks.push([`known arm (${arm})`, false, 'unknown arm'])
  }
  return checks.map(([name, ok, detail]) => ({ name, ok: Boolean(ok), detail }))
}

function loadArmCard(card, rowIdx, cardIdx) {
  const where = `row ${rowIdx + 1} card ${cardIdx + 1} (“${card.label}”)`
  if (!card.arm) { abort(`${where}: arm card has no arm`); return null }
  if (!card.json) { abort(`${where}: arm card has no run JSON`); return null }
  if (!existsSync(abs(card.json))) { abort(`${where}: missing ${card.json}`); return null }
  if (!card.img || !existsSync(abs(card.img))) { abort(`${where}: missing image ${card.img}`); return null }
  let report
  try { report = JSON.parse(readFileSync(abs(card.json), 'utf8')) } catch (e) {
    abort(`${where}: unreadable JSON (${e.message})`); return null
  }
  if (report.error) { abort(`${where}: run JSON is an error report`); return null }
  if (!report.config) { abort(`${where}: run JSON has no root effective-config echo`); return null }
  if (report.signaturesOk === false) { abort(`${where}: root signaturesOk is false`); return null }
  const run = (report.runs ?? []).find((r) => r.flavor === card.arm)
  if (!run) { abort(`${where}: no run with flavor=${card.arm} in ${card.json}`); return null }
  if (!run.config) { abort(`${where}: run has no per-run effective-config echo`); return null }
  const sig = run.signature
  if (!sig) { abort(`${where}: run has no control signature (re-run the probe with the 2026-12-03 harness)`); return null }
  if (sig.arm !== card.arm) { abort(`${where}: signature arm=${sig.arm}, card claims ${card.arm}`); return null }
  const failed = (sig.checks ?? []).filter((c) => !c.ok)
  if (!sig.passed || failed.length) {
    abort(`${where}: embedded signature FAILED: ${failed.map((c) => `${c.name} (${c.detail})`).join('; ')}`)
    return null
  }
  const recomputed = recomputeSignature(card.arm, run)
  const reFailed = recomputed.filter((c) => !c.ok)
  if (reFailed.length) {
    abort(`${where}: re-evaluated signature FAILED (stale or edited JSON?): ${reFailed.map((c) => `${c.name} (${c.detail})`).join('; ')}`)
    return null
  }
  return { card, run, report, checks: recomputed }
}

const rows = (manifest.rows ?? []).map((row, rowIdx) => {
  const cards = (row.cards ?? []).map((card, cardIdx) => {
    if (card.json || card.arm) {
      const validated = loadArmCard(card, rowIdx, cardIdx)
      if (validated) return { kind: 'arm', ...validated }
      return null
    }
    if (!card.img || !existsSync(abs(card.img))) {
      abort(`row ${rowIdx + 1} card ${cardIdx + 1} (“${card.label}”): missing image ${card.img}`)
      return null
    }
    return { kind: 'reference', card }
  })
  return { ...row, cards }
})

if (errors.length) {
  console.error('[sheet] ABORTED — control-integrity gate failed; no sheet written.')
  for (const e of errors) console.error(`  ✗ ${e}`)
  process.exit(1)
}

console.log('[sheet] control-integrity gate: all signatures pass, every arm echo present.')

// --- rendering --------------------------------------------------------------

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

function imgData(path) {
  const buf = readFileSync(abs(path))
  return `data:image/png;base64,${buf.toString('base64')}`
}

function configLine(run) {
  const c = run.config
  const p = c.params
  const bits = [`flavor=${c.flavor}`]
  if (c.flavor === 'baseline') bits.push(`Fibers ${p.fiberLine}/${p.fiberCell}`)
  if (c.flavor === 'tip') {
    const e = (c.moduleLoad?.effective) ?? {}
    bits.push(`module-load tipmode=${e.tipmode} · tipalong=${e.tipalong} · tipwrap=${e.tipwrap}`)
    bits.push(`Fibers ${p.fiberLine}/${p.fiberCell}`)
  }
  if (c.flavor === 'candidate') {
    const st = c.scene?.[0]?.strand ?? {}
    bits.push(`clumps ${st.count}${c.strandPitchPx ? ` (pitch law ${c.strandPitchPx} px)` : ''}`)
    bits.push(`fill ${st.fill} · edge ${st.edge} · valley ${st.valley} · wander ${st.wander}/${st.wanderLen} · seed ${st.seed}`)
    bits.push(`hair ${st.hair}${st.hair > 0 ? ` @ ${st.hairPitch}` : ''} · end ${st.end}`)
    bits.push(`spec gain ${st.specGain} · tap ${st.reliefTap}${st.specAdd > 0 ? ` · add ${st.specAdd} @ gloss ${st.specGloss}` : ''}`)
  }
  bits.push(`dry ${p.dry} / load ${p.load}`, `size ${c.sizePx} px`, `sheet ${c.sheet}²`)
  return bits.join(' · ')
}

function metricCells(metrics) {
  if (!metrics) return ['—', '—', '—', '—', '—', '—']
  const s = metrics.strands ?? {}
  const sh = metrics.sheen ?? {}
  const r = metrics.relief ?? {}
  return [
    `${s.ridgesAcross ?? '—'} @ ${s.ridgePitch ?? '—'}`,
    `${s.paperFraction ?? '—'} / ${s.paperMidBody ?? '—'}`,
    `${sh.lumaP5 ?? '—'} / ${sh.lumaP50 ?? '—'} / ${sh.lumaP95 ?? '—'}`,
    `${sh.shadeP95 ?? '—'} / ${sh.shadeMax ?? '—'}`,
    r.peak ?? '—',
    `${metrics.taper?.startRatio ?? '—'} / ${metrics.taper?.endRatio ?? '—'}`,
  ]
}

let html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(manifest.title)}</title>
<style>
  :root { --ink:#111827; --muted:#6b7280; --line:#d1d5db; --bg:#f8fafc; --card:#ffffff; --accent:#1d4ed8; }
  body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif; }
  header { padding:32px 40px 20px; border-bottom:1px solid var(--line); background:var(--card); }
  h1 { margin:0 0 6px; font-size:24px; letter-spacing:-.02em; }
  h2 { margin:34px 40px 10px; font-size:17px; }
  p.lede { margin:0; color:var(--muted); max-width:1100px; }
  .wrap { padding:0 40px 48px; }
  .controls { display:flex; gap:10px; padding:14px 40px 0; font-size:12px; color:var(--muted); flex-wrap:wrap; }
  .controls span { background:#eef2ff; color:#3730a3; border-radius:999px; padding:3px 10px; }
  .row { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:14px 0 4px; }
  figure { margin:0; background:var(--card); border:1px solid var(--line); border-radius:10px; overflow:hidden; display:flex; flex-direction:column; }
  figure img { width:100%; height:190px; object-fit:contain; background:#fff; }
  figcaption { padding:8px 10px; border-top:1px solid var(--line); font-size:12px; }
  figcaption .note { color:var(--muted); }
  figcaption .cfg { display:block; margin-top:5px; padding-top:5px; border-top:1px dashed var(--line); color:#374151; font-size:10.5px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; line-height:1.45; }
  figcaption .sig { display:block; margin-top:4px; color:#047857; font-size:10.5px; }
  .ref { outline:2px solid #f59e0b; outline-offset:-2px; }
  .warn { border-left:3px solid #dc2626; background:#fef2f2; padding:10px 14px; border-radius:0 8px 8px 0; margin:14px 0; max-width:1100px; font-size:13px; }
  table { border-collapse:collapse; width:100%; background:var(--card); border:1px solid var(--line); border-radius:10px; overflow:hidden; font-size:12.5px; }
  th,td { padding:7px 9px; border-bottom:1px solid var(--line); text-align:right; }
  th:first-child, td:first-child { text-align:left; }
  thead th { background:#f1f5f9; font-weight:600; }
  tr:last-child td { border-bottom:none; }
  .callout { border-left:3px solid var(--accent); background:#eff6ff; padding:12px 16px; border-radius:0 8px 8px 0; margin:14px 0; max-width:1100px; }
  footer { padding:22px 40px 40px; color:var(--muted); font-size:12px; border-top:1px solid var(--line); margin-top:30px; }
  @media (max-width:900px) { .row { grid-template-columns:repeat(2,minmax(0,1fr)); } }
</style></head><body>
<header>
  <h1>${esc(manifest.title)}</h1>
  <p class="lede">${esc(manifest.lede ?? '')}</p>
</header>
<div class="controls"><span>headless Chrome · real WebGL2</span><span>control-integrity gate: pass</span><span>effective config echoed in every run JSON</span></div>
${manifest.correction ? `<div class="warn"><strong>${esc(manifest.correction)}</strong></div>` : ''}
`

for (const row of rows) {
  html += `<h2>${esc(row.name)}</h2>\n<div class="row">\n`
  for (const c of row.cards) {
    if (c.kind === 'reference') {
      html += `<figure class="ref"><img alt="${esc(c.card.label)}" src="${imgData(c.card.img)}">
<figcaption><strong>${esc(c.card.label)}</strong><br><span class="note">${esc(c.card.note ?? '')}</span></figcaption></figure>\n`
    } else {
      const checks = (c.checks ?? [])
        .map((k) => `${k.ok ? '✓' : '✗'} ${k.name}`).join(' · ')
      html += `<figure><img alt="${esc(c.card.label)}" src="${imgData(c.card.img)}">
<figcaption><strong>${esc(c.card.label)}</strong><br><span class="note">${esc(c.card.note ?? '')}</span>
<code class="cfg">${esc(configLine(c.run))}</code>
<span class="sig">signature ✓ ${esc(checks)}</span></figcaption></figure>\n`
    }
  }
  html += `</div>\n`
  const allCards = row.cards ?? []
  const metricRows = allCards.map((c) => {
    const label = c.kind === 'reference' ? c.card.label : c.card.label
    const metrics = c.kind === 'reference' ? c.card.metrics : c.run.metrics
    return { label, cells: metricCells(metrics) }
  })
  html += `<table><thead><tr><th>Run</th><th>Ridges @ pitch</th><th>Paper core/mid</th><th>Luma p5/p50/p95</th><th>|shade| p95/max</th><th>Relief peak</th><th>Start/end ratio</th></tr></thead><tbody>\n`
  for (const r of metricRows) {
    html += `<tr><td>${esc(r.label)}</td>${r.cells.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>\n`
  }
  html += `</tbody></table>\n`
}

html += `<footer>
  Generated by <code>probe/make-sheet.mjs</code> from <code>${esc(manifestPath.startsWith(root) ? manifestPath.slice(root.length + 1) : manifestPath)}</code>.
  Every arm card passed its control signature; every card's effective config is printed under the image.
  <br>Spike 009 — scratch workbench, no shipped change.
</footer>
</body></html>
`

const outPath = abs(manifest.out)
if (dryRun) {
  console.log(`[sheet] dry-run OK (${rows.reduce((n, r) => n + r.cards.length, 0)} cards) — would write ${manifest.out}`)
  process.exit(0)
}
writeFileSync(outPath, html)
console.log(`[sheet] wrote ${outPath} (${(html.length / 1024 / 1024).toFixed(2)} MiB)`)
