#!/usr/bin/env node
// Scratch driver for the photo-underlay probe (261220-f3y investigation).
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..', '..', '..')
const outDir = '/tmp/photo-underlay'
const bundlePath = join(outDir, 'probe.bundle.js')
const pagePath = join(outDir, 'page.html')

const args = process.argv.slice(2)
const flag = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}
const fail = (message) => {
  console.error(`[photo-underlay] ${message}`)
  process.exit(1)
}

const esbuild = [
  join(repoRoot, 'node_modules/.pnpm/esbuild@0.27.7/node_modules/esbuild/bin/esbuild'),
  join(repoRoot, 'node_modules/.bin/esbuild'),
].find((path) => existsSync(path))
if (!esbuild) fail('esbuild not found')
const chrome = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].find((path) => existsSync(path))
if (!chrome) fail('Chrome/Chromium not found')

const label = flag('--label')
const mode = flag('--mode') ?? 'on'
const brush = flag('--brush') ?? 'impasto'
const index = flag('--index') ?? '0'
const underlay = flag('--underlay') ?? 'black'
if (!label) fail('usage: node run.mjs --label <name> [--mode on|off|flip] [--brush impasto|round] [--index 0..2] [--underlay split|white|black|none]')

function unescapeHtml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

mkdirSync(outDir, { recursive: true })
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
if (build.status !== 0) fail(build.stderr || build.stdout || 'esbuild failed')
if (build.stderr.trim()) console.error(build.stderr.trim())
const template = readFileSync(join(here, 'index.html'), 'utf8')
const bundle = readFileSync(bundlePath, 'utf8')
writeFileSync(pagePath, template.replace('<!--PC-BUNDLE-->', `<script>\n${bundle}\n</script>`))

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
    `file://${pagePath}?mode=${mode}&brush=${brush}&index=${index}&underlay=${underlay}`,
  ],
  { encoding: 'utf8', timeout: 600000, maxBuffer: 256 * 1024 * 1024 },
)
if (run.error) fail(`Chrome failed: ${run.error.message}`)
const dom = run.stdout ?? ''
const match = dom.match(/<pre id="result"[^>]*>([\s\S]*?)<\/pre>/)
if (!match || match[1].trim().length === 0) {
  writeFileSync(join(outDir, `dom-${label}.html`), dom)
  fail('no result element')
}
const result = JSON.parse(unescapeHtml(match[1]))
if (result.verdict !== 'PHOTO-UNDERLAY CAPTURED') fail(`page failed: ${result.verdict}`)
for (const [key, suffix] of [['sheetPng', 'sheet'], ['coverPng', 'cover'], ['livePng', 'live'], ['actualPng', 'actual']]) {
  const dataUrl = result[key]
  if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/png;base64,')) {
    writeFileSync(join(outDir, `${label}-${suffix}.png`), Buffer.from(dataUrl.slice(22), 'base64'))
  }
  delete result[key]
}
writeFileSync(join(outDir, `${label}.json`), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
console.log(`[photo-underlay] wrote /tmp/photo-underlay/${label}.json`)
