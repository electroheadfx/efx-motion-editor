#!/bin/sh
# Spike 009 — the 009d2 correction round the artist's review directed:
#   * COHERENT across displacement (shared wave + small residual jitter),
#   * a perceptual TRAIL CAP (10-15 countable fibres; the fine structure is
#     the within-clump hair lane, not more clumps),
#   * the additive glint REMOVED. The reference's bright separation lines are
#     pale PIGMENT (film-thinning seams), so the seam is painted, not lit.
set -e
cd "$(dirname "$0")/.."

# Blue: 14 trails at the 12.4 px pitch (the cap keeps it at 15 max).
COMMON_BLUE='--gate props --scene blue --dry 0 --load 100 --line 0 --cell 0
  --strandPitchPx 12.4 --strandFill 0.8 --strandEdge 0.95 --strandValley 0.55
  --strandEnd 1.0 --strandWander 0.12 --strandWanderLen 1.4 --strandTilt 0.10
  --strandJitter 0.02 --strandMaxClumps 15 --solid 1 --zoom 2 --tap 1'

# Pink: 39 -> 15 trails by the cap; the seam plus one hair lane reproduces
# the reference's ~31 micro-ridges (15 seams + 15 hairs).
COMMON_PINK='--gate props --scene pink --dry 0 --load 100 --line 0 --cell 0
  --strandPitchPx 4.3 --strandFill 0.8 --strandEdge 0.95 --strandValley 0.5
  --strandEnd 1.0 --strandWander 0.05 --strandWanderLen 1.6 --strandTilt 0.06
  --strandJitter 0.02 --strandMaxClumps 15 --solid 1 --zoom 2 --tap 1'

# NOTE: do not repeat a flag across COMMON and an arm — the parser keeps the
# FIRST occurrence, so an appended --specGain 0 after COMMON --specGain 2 is
# silently ignored and the arm overwrites the common file (found in 009d2).

# A — strong seam pale, shipped multiplicative sheen, no additive glint.
# The pink hair is a SUBTLE film striation (hairFilm 0.4): the seam lines
# bound ~15 countable trails; the hair texture lives inside them.
node probe/run.mjs $COMMON_BLUE --strandPale 0.9
node probe/run.mjs $COMMON_PINK --strandPale 0.9 --strandHair 0.5 --strandHairPitch 0.45 --strandHairFilm 0.4

# B — the same, with the Blinn sheen off (the emboss shade remains): the
# artist's "no glare or specular" read.
node probe/run.mjs $COMMON_BLUE --strandPale 0.9 --specGain 0
node probe/run.mjs $COMMON_PINK --strandPale 0.9 --strandHair 0.5 --strandHairPitch 0.45 --strandHairFilm 0.4 --specGain 0

# C — a softer seam (half the thinning), shipped sheen.
node probe/run.mjs $COMMON_BLUE --strandPale 0.55
node probe/run.mjs $COMMON_PINK --strandPale 0.55 --strandHair 0.5 --strandHairPitch 0.45 --strandHairFilm 0.4
