#!/usr/bin/env python3
"""Compose the matched-scale comparison sheets for pass 2 (real fiber paint).

Two outputs in results/:
  - fibercohesion-sweep.png : reference strokes at 1:1 across the top, then the
    17-card sweep grid (body crop, 1:1).
  - fibercohesion-best.png  : reference at 1:1 and 2x, then the best composites
    at 1:1 and their 2x close-ups.

Scale law: 1 engine sheet px = 1 reference px (see probe.ts fibercohesion wave
comment: 0.015 x 512 = 14.6 px p10-p90 swing, matched to the reference's
~26.8 px full swing and ~4.3 px pink ridge pitch).
"""

from PIL import Image, ImageDraw, ImageFont
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
RESULTS = HERE.parent / 'results'
REFERENCE = HERE.parent / 'reference' / 'brush-emboss.png'
REPORT = RESULTS / 'fibercohesion.json'

FONT = '/System/Library/Fonts/Supplemental/Arial.ttf'
F_TITLE = ImageFont.truetype(FONT, 26)
F_SUB = ImageFont.truetype(FONT, 17)
F_LABEL = ImageFont.truetype(FONT, 15)
F_SMALL = ImageFont.truetype(FONT, 13)

BG = (247, 247, 248)
CARD = (255, 255, 255)
INK = (34, 34, 38)
MUTED = (108, 112, 122)

SHORT = [
    '0 rejected · K10 sp11 size2 · paper 14.9%',
    '1 overlap only · K22 uniform size2 · .55',
    '2 varied only · 16 sizes · .50 (no base)',
    '3 base only · 2x24 span40',
    '4 base + uniform · overlap .55',
    '5 base + varied · overlap .50',
    '6 base + varied dense · overlap .62',
    '7 base + varied sparse · overlap .38',
    '8 base + varied · lateral jitter .15',
    '9 base 3x24 span64 + varied · .50',
    '10 raking · base + varied · .50',
    '11 raking · base + varied dense · .62',
    '12 base + varied · .55 · pair jitter .18',
    '13 raking · base + varied · .55 · pair jitter .18',
    '14 base 4x32 span24 + varied · jitter .28',
    '15 base 2x20 span40 + varied · .55',
    '16 base + varied broad 16...16 · .55 · jitter .18',
]

BEST = [16, 13, 14]
BEST_TITLES = {
    16: 'v16 · broad varied fibers + pair jitter · default light',
    13: 'v13 · same fibers · raking light',
    14: 'v14 · 4x32 smooth base + jitter .28',
}

HEADER = 26          # title strip inside a card
PAD = 8              # image inset


def paste_card(base, im, x, y, w, title, sub=None):
    draw = ImageDraw.Draw(base)
    h = HEADER + im.height + (24 if sub else PAD)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=10, fill=CARD, outline=(224, 224, 228))
    pos = (x + (w - im.width) // 2, y + HEADER)
    if im.mode == 'RGBA':
        base.paste(im, pos, im)
    else:
        base.paste(im, pos)
    draw.text((x + 14, y + 6), title, font=F_LABEL, fill=INK)
    if sub:
        draw.text((x + 14, y + HEADER + im.height + 3), sub, font=F_SMALL, fill=MUTED)
    return h


def load_body(i):
    return Image.open(RESULTS / f'fibercohesion-v{i:02d}-body.png').convert('RGBA')


def load_close(i):
    return Image.open(RESULTS / f'fibercohesion-v{i:02d}-close.png').convert('RGBA')


def main():
    report = json.loads(REPORT.read_text())
    runs = report['runs']
    assert len(runs) == len(SHORT), (len(runs), len(SHORT))

    ref = Image.open(REFERENCE).convert('RGB')
    pink = ref.crop((152, 287, 833, 421))          # 681 x 134, 1:1
    blue = ref.crop((142, 56, 826, 217))           # 684 x 161, 1:1
    pink2 = pink.resize((pink.width * 2, pink.height * 2), Image.NEAREST)

    # ---------------- sweep sheet ----------------
    body0 = load_body(0)
    cw = body0.width + 24
    ch = HEADER + body0.height + 24
    cols, gap, margin = 3, 14, 28
    grid_w = cols * cw + (cols - 1) * gap
    header_h = 150
    ref_h = 205
    rows = (len(runs) + cols - 1) // cols
    W = max(grid_w + 2 * margin, 1600)
    H = header_h + ref_h + rows * (ch + gap) + margin + 40
    sheet = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(sheet)
    d.text((margin, 26), 'Spike 007 · pass 2 — real fiber paint, cohesion + width variation', font=F_TITLE, fill=INK)
    d.text((margin, 64), '1 engine sheet px = 1 reference px. Reference: 681 px long, pink 134 px tall, ~31 ridges at 4.3 px pitch; '
                         'engine strokes 153–221 px wide, 17–22 ridges at 5.4–6.0 px pitch.', font=F_SUB, fill=MUTED)
    d.text((margin, 88), 'Every card is one WatercolorEngine render (seeded, emboss 12, transparent readback), cropped at 1:1. The v00 card IS the artist-rejected look, reproduced with its measured parameters.', font=F_SUB, fill=MUTED)

    # reference strip
    ry = header_h
    d.rounded_rectangle((margin, ry, margin + 700, ry + ref_h - 20), radius=10, fill=CARD, outline=(224, 224, 228))
    sheet.paste(pink, (margin + 10, ry + 30))
    d.text((margin + 10, ry + 6), 'ARTIST REFERENCE · pink · 1:1 · 31 ridges, 4.3 px pitch', font=F_LABEL, fill=INK)
    d.rounded_rectangle((margin + 710, ry, margin + 1410, ry + ref_h - 20), radius=10, fill=CARD, outline=(224, 224, 228))
    sheet.paste(blue, (margin + 720, ry + 22))
    d.text((margin + 720, ry + 6), 'ARTIST REFERENCE · blue · 1:1 · 13 ridges, 12.4 px pitch, 684 px long', font=F_LABEL, fill=INK)

    gy = header_h + ref_h
    for i, run in enumerate(runs):
        col = i % cols
        row = i // cols
        x = margin + col * (cw + gap)
        y = gy + row * (ch + gap)
        film = run['film']
        strands = film.get('strands', {})
        paper = strands.get('paperFraction', film.get('paperFraction', 0))
        ridges = film.get('ridgesAcross', '?')
        pitch = film.get('ridgePitch', '?')
        tex = run['display']['texelEnergy']
        sub = f"paper {paper * 100:.1f}% · {ridges} ridges · {pitch} px pitch · texE {tex:.1f} · peak {run['reliefPeak']:.2f}"
        paste_card(sheet, load_body(i), x, y, cw, SHORT[i], sub)

    sheet.save(RESULTS / 'fibercohesion-sweep.png')
    print('wrote', RESULTS / 'fibercohesion-sweep.png', sheet.size)

    # ---------------- best composites ----------------
    body_w, body_h = load_body(16).width, load_body(16).height
    close_w, close_h = load_close(16).width, load_close(16).height
    card_w = body_w + 24
    W2 = max(margin + 3 * card_w + 2 * gap + margin, pink2.width + 2 * margin)
    best = Image.new('RGB', (W2, 1600), BG)  # cropped exactly after layout
    d2 = ImageDraw.Draw(best)
    d2.text((margin, 26), 'Spike 007 · pass 2 — best composites vs the artist reference', font=F_TITLE, fill=INK)
    d2.text((margin, 64), 'Matched scale: engine sheet pixels are reference pixels. The reference pink stroke at 1:1 and 2x nearest, then '
                          'v16 / v13 / v14 at 1:1 and their 2x close-ups (same windows).', font=F_SUB, fill=MUTED)

    y = 118
    h = paste_card(best, pink, margin, y, pink.width + 24, 'REFERENCE · pink · 1:1', 'reference.json: 31 ridges · 4.3 px pitch · paper 7.3%')
    y += h + 16
    h = paste_card(best, pink2, margin, y, pink2.width + 24, 'REFERENCE · pink · 2x nearest')
    y += h + 40

    body_y = y
    for k, i in enumerate(BEST):
        x = margin + k * (card_w + gap)
        run = runs[i]
        film = run['film']
        strands = film.get('strands', {})
        paper = strands.get('paperFraction', film.get('paperFraction', 0))
        sub = f"paper {paper * 100:.2f}% · {film.get('ridgesAcross')} ridges · {film.get('ridgePitch')} px pitch · texE {run['display']['texelEnergy']:.1f}"
        h = paste_card(best, load_body(i), x, body_y, card_w, f'v{i} · {BEST_TITLES[i]}', sub)
    close_y = body_y + h + 40
    for k, i in enumerate(BEST):
        x = margin + k * (card_w + gap)
        paste_card(best, load_close(i), x, close_y, card_w, f'v{i} · close x2', 'same 164 px window, nearest 2x')

    final_h = close_y + HEADER + close_h + 24 + margin
    best = best.crop((0, 0, W2, final_h))
    best.save(RESULTS / 'fibercohesion-best.png')
    print('wrote', RESULTS / 'fibercohesion-best.png', best.size)


if __name__ == '__main__':
    main()
