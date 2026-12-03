#!/usr/bin/env python3
"""Generate the spike-008 random-dot brush tips in the Studio's stored format.

Studio law (app/src-tauri/src/services/frame_codec.rs, encode_mask_webp):
  512x512 lossless WebP, RGB = 255 constant, alpha = the 262,144-byte mask.

One tip, seeded and reproducible:
  tip-random-dots   the artist's 2026-12-03 sample character: random splatter,
                    ~450 well-separated dots (mostly 2.4-10 px diameter, a few
                    blobs), 9.6 % lit. The first 1800-dot / 15 % version was
                    rejected in Studio as too dense ("trop de points").

Orientation: x (tip u) = ACROSS the stroke, y (tip v) = ALONG the stroke.
A dot of v-diameter h becomes a thread of h/512 * 2*L*halfWidth px; its u
diameter sets the thread width. The along-stretch L is a probe uniform.

Duty note: the tip multiplies the gather's coverage, so the white duty is the
painted duty. The 007 reference measures ink runs 15 px / gaps 2 px (blue) and
6 px / 1 px (pink) — far denser than this 15 % tip. Treat the sparse tip as
the artist's seed idea; measure the painted duty and report it. If the stroke
reads too sparse, the fix is a denser tip whose white regions form strands
(thin gaps), never a coverage multiplier.

Outputs (reference/):
  tip-random-dots.mask         512*512 raw R8 alpha bytes (engine input)
  tip-random-dots.webp         512x512 lossless WebP, RGB=255, alpha=mask
  tip-random-dots.preview.png  white dots on black, for eyeballing
"""

from math import hypot, log, exp
from pathlib import Path
import random

from PIL import Image, ImageDraw

EDGE = 512
SS = 4  # supersample factor for soft dot edges
OUT = Path(__file__).resolve().parent.parent / "reference"
SEED = 0x5EED_D075

ENVELOPE_FULL = 0.42 * EDGE   # full density inside this radius
ENVELOPE_ZERO = 0.50 * EDGE   # no dots beyond this radius

# radius bands: (share, r_min, r_max) in tip px, log-uniform inside a band
BANDS = (
    (0.35, 1.2, 2.8),   # specks: grain, thin fragments
    (0.45, 2.8, 5.0),   # thread-sized dots
    (0.17, 5.0, 7.5),   # thick threads / merges
    (0.03, 7.5, 12.0),  # blobs
)


def radius(rng: random.Random) -> float:
    pick = rng.random()
    acc = 0.0
    for share, lo, hi in BANDS:
        acc += share
        if pick <= acc:
            return exp(rng.uniform(log(lo), log(hi)))
    return 3.0


def build(name: str, seed: int, count: int) -> None:
    rng = random.Random(seed)
    big = Image.new("L", (EDGE * SS, EDGE * SS), 0)
    draw = ImageDraw.Draw(big)
    cx0 = cy0 = EDGE / 2
    dots = 0
    while dots < count:
        x = rng.random() * EDGE
        y = rng.random() * EDGE
        d = hypot(x - cx0, y - cy0)
        if d > ENVELOPE_ZERO:
            continue
        if d > ENVELOPE_FULL and rng.random() > (ENVELOPE_ZERO - d) / (ENVELOPE_ZERO - ENVELOPE_FULL):
            continue
        r = radius(rng)
        draw.ellipse(
            [(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS],
            fill=255,
        )
        dots += 1

    mask = big.resize((EDGE, EDGE), Image.LANCZOS)
    raw = mask.tobytes()
    assert len(raw) == EDGE * EDGE == 262_144

    rgba = Image.new("RGBA", (EDGE, EDGE), (255, 255, 255, 255))
    rgba.putalpha(mask)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.mask").write_bytes(raw)
    rgba.save(
        OUT / f"{name}.webp",
        "WEBP",
        lossless=True,
        quality=100,
        method=6,
        exact=True,
    )
    rgba.save(OUT / f"{name}.import.png")  # Studio import accepts PNG; alpha branch
    mask.save(OUT / f"{name}.preview.png")

    back = Image.open(OUT / f"{name}.webp").convert("RGBA")
    alpha = back.getchannel("A").tobytes()
    assert back.size == (EDGE, EDGE)
    assert alpha == raw, f"{name}: stored WebP alpha must equal the mask byte-for-byte"

    vals = list(raw)
    lit = sum(1 for v in vals if v >= 128) / len(vals)
    print(f"{name}: dots={dots} alpha mean={sum(vals) / len(vals) / 255:.3f} lit(>=128)={lit:.3f}")


def main() -> None:
    build("tip-random-dots", SEED, 450)
    print(f"wrote {OUT}/tip-random-dots.{{mask,webp,preview.png}}")


if __name__ == "__main__":
    main()
