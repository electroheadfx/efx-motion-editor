#!/bin/sh
# Spike 009 — the 009b (density + hairs + taper) and 009d (additive glint)
# matrix, rendered on the 007 blue and pink scenes. Every run writes a JSON
# with its effective config and control signature; the sheets refuse a card
# whose signature does not pass.
set -e
cd "$(dirname "$0")/.."

COMMON_BLUE='--gate props --scene blue --dry 0 --load 100 --line 0 --cell 0
  --strandPitchPx 12.4 --strandFill 0.8 --strandEdge 0.95 --strandValley 0.55
  --strandEnd 1.0 --strandWander 0.10 --strandWanderLen 6 --solid 1 --zoom 2'
COMMON_PINK='--gate props --scene pink --dry 0 --load 100 --line 0 --cell 0
  --strandPitchPx 4.3 --strandFill 0.8 --strandEdge 0.95 --strandValley 0.5
  --strandEnd 1.0 --strandWander 0.10 --strandWanderLen 6 --solid 1 --zoom 2'

# 009b — geometry: density spawn law, valley floor, taper; then + hair lanes.
node probe/run.mjs $COMMON_BLUE --strandHair 0
node probe/run.mjs $COMMON_BLUE --strandHair 0.22 --strandHairPitch 0.45
node probe/run.mjs $COMMON_PINK --strandHair 0
node probe/run.mjs $COMMON_PINK --strandHair 0.22 --strandHairPitch 0.5

# 009d — illumination: control (tap 1, shipped sheen), additive only, additive
# on top of the shipped sheen. The additive term is probe-only (display mode 2
# /3; the live pigment-alpha mode keeps its multiplicative shade).
node probe/run.mjs $COMMON_BLUE --strandHair 0.22 --strandHairPitch 0.45 --tap 1 --specGain 2 --specAdd 0 --specGloss 8
node probe/run.mjs $COMMON_BLUE --strandHair 0.22 --strandHairPitch 0.45 --tap 1 --specGain 0 --specAdd 4 --specGloss 8
node probe/run.mjs $COMMON_BLUE --strandHair 0.22 --strandHairPitch 0.45 --tap 1 --specGain 2 --specAdd 4 --specGloss 8
node probe/run.mjs $COMMON_PINK --strandHair 0.22 --strandHairPitch 0.5 --tap 1 --specGain 2 --specAdd 0 --specGloss 8
node probe/run.mjs $COMMON_PINK --strandHair 0.22 --strandHairPitch 0.5 --tap 1 --specGain 0 --specAdd 4 --specGloss 8
node probe/run.mjs $COMMON_PINK --strandHair 0.22 --strandHairPitch 0.5 --tap 1 --specGain 2 --specAdd 8 --specGloss 8
