# Brush Tips

[← Back to README](../README.md)

A brush has two independent axes: the **response** (a preset id that owns the stroke physics) and the **texture** — an optional 512×512 mask that replaces the dab's footprint and nothing else. A texture applies to every response; a texture never selects a group, and a group never selects a texture.

<!-- Screenshot: Brush tab — response groups and the Tips texture strip -->

## The texture axis in the Studio

- **Brush tab → Tips section** — the Import control leads, then the texture strip: *Default* first (the response's own procedural tip), then the library tips. Each chip paints the engine's real grayscale mask; a click selects it; *Default* clears the texture.
- **Top bar** — a texture trigger beside the brush pill opens the same strip in a floating modal (draggable, resizable height, front-only Escape).
- Importing a new tip selects it on arrival, so the next stroke stamps it without a second click.

## Imported tips

- A PNG or JPG becomes the actual brush tip: one **512×512** 8-bit mask derived once at import.
  - *Alpha branch* — when the image carries meaningful transparency (any alpha < 250), the mask is the alpha.
  - *Luminance branch* — otherwise the mask is luminance, polarity from mean luminance over opaque pixels (mean < 128 → luminance, else 255 − luminance).
- **Caps** — file ≤ 64 MB and decoded pixels ≤ 64 MP, enforced before read and decode; a corrupt file (even with a valid PNG header) is refused with the existing named failure and no crash.
- **Storage** — the machine-level user library at `~/.config/efx-motion/brushes/`: content-addressed lossless WebP masks, `catalog.json`, `clones.json`. The library is scanned at app start. Custom ids are content-derived: `wc/custom-<digest[..12]>`.
- **Replay** — strokes carry the tip id and a per-stroke texture rotation (integer degrees); projects and scripts never carry texture bytes. On a machine without that texture, the stroke replays with the response's own tip; importing the same texture restores the look.
- **Degradation** — a missing, corrupt or non-512×512 mask renders as a greyed, unselectable chip with the neutral round fallback and exactly one aggregate warning line for the whole set — never a crash and never blank paint.

## Built-in tips and variations

- The app bundle ships **44 built-in tips** (120 `.mask` files in total): raw 512×512 `.mask` files plus a `manifest.json` under [`app/src/assets/brush-tips/`](../app/src/assets/brush-tips/). Built-in ids read `wc/default-<slug>`.
- **19 of the built-in tips carry four generated variation children each** (76 child masks). A valid child registers at boot as `${id}#vN` (N 0..3) beside the base mask.
- A parent tip with registered clones shows a small **orange dot** on its chip (no number — the count lives in the title). Each stroke allocates one clone variant at random and records it as its textureId, so a stroke replays the exact variant it painted.
- Custom tips can carry children too: a child is one `clones.json` row `{ baseDigest, digest, variant 0..3 }` pointing at another content-addressed WebP in the same library root.

## Generating variation children

`scripts/gen-tip-clones.mjs` generates a tip's four children deterministically: exact flips plus a border-weighted cloud displacement (`--amplitude <a|min..max>`, `--scale 8..128`), with a byte-exact self-test. `preview` writes a JPEG contact sheet (original left, four generated right).

## Managing the library — `studio-tips`

`pnpm studio-tips` (`scripts/studio-tips.mjs`, v1.3.0) manages both realms — the machine library and the bundled built-in assets:

```bash
studio-tips list [--json] [--category builtin|custom|all]
studio-tips generate --id <id> [--amplitude <a|min..max>] [--scale <8..128>]
studio-tips preview  --id <id> [--amplitude <a>] [--scale <s>] [--out <jpg>]
studio-tips attach   --id <id> --image <png|jpg> [--variant 0..3] [--replace]
studio-tips detach   --id <id> [--variant 0..3 | --all] --yes
studio-tips delete   --id <id> --yes
studio-tips rename   --id <id> --name <label>
studio-tips move     --id <id> --to builtin|custom [--slug <a-z0-9->]
                     [--children] [--drop-children] --yes
studio-tips import   --image <png|jpg> [--name <label>] [--children]
                     [--amplitude <a>] [--scale <s>]
studio-tips self-test
```

- `generate` writes the four deterministic children (replaces all four slots, including attached ones); `attach`/`detach` manage custom child images.
- `move` carries or drops children in both directions (`--children` / `--drop-children`); a parent with children refuses an ambiguous move.
- `import` decodes through ImageMagick and converts through the package's own `deriveMask` — build the package first (`pnpm --dir packages/efx-watercolor build`).
- Destructive commands print their plan and refuse without `--yes`. Built-in edits only appear after an app rebuild.
