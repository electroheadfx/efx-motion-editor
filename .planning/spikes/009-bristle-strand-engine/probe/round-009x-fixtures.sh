#!/bin/sh
# 009x — the isolated fixture matrix (2026-12-03).
# One headless process per fixture, 256², the real engine, a BINARY gate.
# Exits non-zero if any fixture fails (the integration chain must not start).
set -u
cd "$(dirname "$0")/.."
OUT=${OUT:-/tmp/agent-runs/009x-fixtures}
R=probe/run.mjs
fail=0
run() { node "$R" "$@" || fail=1; }

# 1. Fusion: two single hairs crossing at 30°, Load 1.0 / 0.6.
#    Gate: heights add, no notch, the wedge stays paper.
run --gate fixture --fixture fusion --sheet 256 --strand 0 --height 1 \
  --bristleCount 1 --bristleCentered 1 --bristleRMin 0.10 --bristleRMax 0.16 \
  --tag fusion --outdir "$OUT/fusion"

# 2. Heights: five single hairs, Load 0.2..1.0.
#    Gate: five monotonic levels, paper→thick, no saturated pair.
run --gate fixture --fixture heights --sheet 256 --strand 0 --height 1 \
  --bristleCount 1 --bristleCentered 1 --bristleRMin 0.10 --bristleRMax 0.16 \
  --tag heights --outdir "$OUT/heights"

# 3. Tips: one hair at slow / medium / fast entry and exit.
#    Gate: taper length and opacity monotonic in speed, continuous, no dot-dash.
run --gate fixture --fixture tips --sheet 256 --strand 0 --height 1 --arctaper 1 \
  --bristleCount 1 --bristleCentered 1 --bristleRMin 0.10 --bristleRMax 0.16 \
  --tag tips --outdir "$OUT/tips"

# 4. Paper: bare paper vs a thin paint patch (the flat-sheet control runs
#    inside the fixture). Gate: grain through paint, valleys filled, no flat white.
run --gate fixture --fixture paper --sheet 256 --strand 0 \
  --tag paper --outdir "$OUT/paper"

# 5. Placement: 20 hairs from the correlated field.
#    The fair 20-hair field is 6 masses of 3-4 (10 chunks forces every size
#    to 2, which is itself part of the finding); both are recorded.
run --gate fixture --fixture placement --sheet 256 --strand 0 --chunk 1 \
  --chunkCount 6 --bristleCount 20 --tag placement-cc6 --outdir "$OUT/placement"
run --gate fixture --fixture placement --sheet 256 --strand 0 --chunk 1 \
  --chunkCount 10 --bristleCount 20 --tag placement-cc10 --outdir "$OUT/placement"

# 6. Light: synthetic plateau + groove + sphere in the real relief target,
#    lit by the real display. Gate: crest/shadow sides, azimuth flip, no clip,
#    and the measured shading recovers the configured light.
run --gate fixture --fixture light --sheet 256 --strand 0 \
  --tag light --outdir "$OUT/light"

exit "$fail"
