#!/usr/bin/env node
// ============================================================
//  run.mjs — drive the open-layer-capture probe in headless Chrome.
//
//  Bundles probe.ts with esbuild, inlines it into a scratch page and renders
//  ONE load through the real WebGL2 engine. Prints the JSON readout and exits
//  non-zero unless the probe verdict is OPEN-LAYER CAPTURE PROVED:
//    partialDefault === 0   — the default export omits the open stroke layer
//    partialInclude  >  0   — includeOpenLayer shows the partially fed stroke
//    partialAdapter  >  0   — adapter.captureFrame() (the bake seam) sees it
//    mergedDefault   >  0   — after scriptEnd + ticks the merge lands and the
//                             default (stroke-only) export shows the stroke
//
//  Usage: node probe/open-layer-capture/run.mjs
// ============================================================

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '../../../..')
const outDir = '/tmp/open-layer-capture'
const esbuild = [
  join(repoRoot, 'node_modules/.pnpm/esbuild@0.27.7/node_modules/esbuild/bin/esbuild'),
  join(repoRoot, 'node_modules/.bin/esbuild'),
].find((path) => existsSync(path))
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
if (!esbuild) {
  console.error('esbuild not found')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })
const bundlePath = join(outDir, 'probe.bundle.js')
const build = spawnSync(
  esbuild,
  [
    join(here, 'probe.ts'),
    '--bundle',
    '--format=iife',
    '--platform=browser',
    '--target=es2022',
    '--log-level=warning',
    `--outfile=${bundlePath}`,
  ],
  { encoding: 'utf8' },
)
if (build.status !== 0) {
  console.error('esbuild failed:', build.stderr || build.stdout)
  process.exit(2)
}
const pagePath = join(outDir, 'page.html')
writeFileSync(
  pagePath,
  `<!doctype html>
<html><head><meta charset="utf-8"><title>open layer capture probe</title></head>
<body><pre id="result"></pre><p id="status">RUNNING</p>
<script>
${readFileSync(bundlePath, 'utf8')}
</script></body></html>`,
)
const run = spawnSync(
  chrome,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--window-size=900,700',
    '--allow-file-access-from-files',
    '--dump-dom',
    `file://${pagePath}`,
  ],
  { encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 },
)
if (run.error) {
  console.error('Chrome failed:', run.error.message)
  process.exit(2)
}
const dom = run.stdout ?? ''
const match = dom.match(/<pre id="result"[^>]*>([\s\S]*?)<\/pre>/)
if (!match || match[1].trim().length === 0) {
  writeFileSync(join(outDir, 'dom.html'), dom)
  console.error('no result element (DOM saved to /tmp/open-layer-capture/dom.html)')
  process.exit(2)
}
const unescapeHtml = (text) =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
let result
try {
  result = JSON.parse(unescapeHtml(match[1]))
} catch (error) {
  writeFileSync(join(outDir, 'dom.html'), dom)
  console.error('result JSON parse failed:', error.message)
  process.exit(2)
}
console.log(JSON.stringify(result, null, 1))
process.exit(result.verdict === 'OPEN-LAYER CAPTURE PROVED' ? 0 : 1)
