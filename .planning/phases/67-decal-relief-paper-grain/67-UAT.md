---
status: complete
phase: 67-decal-relief-paper-grain
source: [67-VERIFICATION.md]
started: 2026-12-19T11:54:58Z
updated: 2026-12-19T16:58:03Z
---

## Current Test

[testing complete]

## Tests

### 1. Live UAT: paint a converted decal with a Height map through Photo Reference Paint at Relief depth 100%, rotate/scale, toggle Light; then Paint again at Relief depth 0 and with a decal that has no Height map.
expected: Light/emboss shades the decal relief mixed with the paper tooth; depth 0 leaves the relief field byte-identical; no-Height leaves it unchanged; identical inputs give identical relief and the tooth follows the paper origin/scale.
result: pass

### 2. Live UAT: paint thin/semi-transparent washes, a fresh opaque stroke and stacked opaque strokes; paint a decal at partial opacity vs 100%; compare the paper-grain visibility.
expected: Full paper grain where thin/semi-transparent, zero where opaque or stacked, exact neutral at full coverage; one gate law for brush and decal.
result: pass

### 3. Live UAT: dark pigment thick stroke + max Emboss + raking Light; compare live view, committed frame and bake/re-render; inspect at 1:1 for speckle.
expected: Crests lift above the unshaded pigment (additive glint), shadows never crush to black (0.35 floor), no 1-texel speckle/pixelization, live = committed = re-render.
result: pass

### 4. Live UAT: Cmd+drag on a thick Emboss>0 stroke (and at Emboss 0), repeat the dig, undo; sweep the Light panel elevation grazing vs high; check neutral settings and the reliefShade export; optionally run the headless-Chrome probe --gate neutral-identity.
expected: The dig erodes relief only (no paint/coverage/wet wake), clamps at c=0, repeated passes converge, Emboss 0 inert, deterministic replay, undo restores; grazing elevation shows strong crest highlight/shadow; all neutral identities byte-exact; probe digests unchanged without re-capture.
result: pass

### 5. Live UAT: open the Photo Reference modal on a converted decal, drag the Relief depth slider in the Compositing accordion, check the disabled/tooltip states, Paint and reopen.
expected: The Relief depth row sits after Opacity with a 0-100% slider and % readout; the preview updates live; disabled without a source or for a non-decal source with the unavailable tooltip; Paint records the depth and it persists on reopen.
result: pass

### 6. Live UAT (67-UAT-2): Photo Reference modal Compositing accordion — Hue / Saturation / Contrast / Exposure sliders; move each one and Paint; reopen.
expected: The four bipolar sliders sit after Opacity (0 = neutral middle); the ghost previews the graded photo live (plain and decal-relief paths); Paint records the grade on the placement event and the baked decal matches the preview; legacy documents decode neutral 0; AQTL v12 round-trips the grade and v11/v10 buffers decode saturation 0.
result: pass

### 7. Live UAT (67-UAT-2): Auto-color with the Photo source on a painted photo placement — compare against the Alt 1×1 pick at the same point.
expected: Auto-color picks the painted image's colour on the canvas (the baked decal: grade + decal fold + blend + opacity, the visible composite — the Alt picker's own law), never the pre-bake source; the document Photo Reference (ghost) source keeps its graded source sample.
result: pass

## Summary

total: 7
passed: 7
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
