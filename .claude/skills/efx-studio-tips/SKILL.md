---
name: efx-studio-tips
description: Studio tip library management — the scripts/studio-tips.mjs CLI (v1.3.0) and its generator module scripts/gen-tip-clones.mjs. Covers the machine library (~/.config/efx-motion/brushes: catalog.json, clones.json, content-addressed 512x512 mask WebPs), the built-in app assets (app/src/assets/brush-tips: raw .mask files + manifest.json, rows optionally carrying children: [{variant, file}] registered at boot as `${baseId}#vN`), generating/previewing a tip's four variation children (exact flips + border-weighted cloud displacement, amplitude <a> or <min>..<max>), attach/detach/delete, rename, move tips between built-in and custom (carrying or dropping children in both directions), list --category, imports, and the app-side laws (clone registration `${baseId}#vN`, per-stroke clone allocation recorded as textureId, orange dot clone badge — no number, count in the title, Rust delete cascade). Load before managing, renaming, moving or deleting tips, regenerating children, editing the builtin manifest, or changing anything in the tip-clone pipeline.
---

# EFX Studio Tips — the machine library, the built-ins and the CLI

## Two realms

| | Built-in | Custom |
|---|---|---|
| Lives in | `app/src/assets/brush-tips/` (repo) | `~/.config/efx-motion/brushes/` (machine) |
| Format | raw 262,144-byte `.mask` + `manifest.json` entry `{id, name, file, children?: [{variant, file}]}` | content-addressed `<sha256>.webp` + `catalog.json` row |
| Ids | `wc/default-<slug>` | `wc/custom-<digest[..12]>` |
| Owner | app bundle (read via `builtinBrushTips`, `import.meta.glob`) | Rust `brush_library` scan; read/write via IPC or the CLI |
| Editable live | NO — edit the repo, then **rebuild the app** | YES — next boot scan |
| Children | YES — up to 4: raw `<slug>-vN.mask` files beside the base, listed in the row's `children`, registered at boot as `${baseId}#vN` (mask-registry entries only, never chips) | YES — up to 4 (`#v0..#v3`) |

Category in the UI is derived from the source arrays, not a field: the strip's
"Built-in" section is `builtinBrushTips`, "Your tips" is `customBrushTips`.

## Tools and entry points

```bash
pnpm studio-tips <command> [flags]      # = node scripts/studio-tips.mjs
node scripts/gen-tip-clones.mjs ...     # generator CLI (same core, no realm management)
```

Requirements: `magick` (ImageMagick 7) on PATH; the built package dist
(`pnpm --dir packages/efx-watercolor build`) must exist because the CLI imports
`deriveMask`, `TIP_MASK_EDGE=512`, `TIP_MASK_BYTES=262144` from
`packages/efx-watercolor/dist/brushes.mjs`.

Global flags: `--root <dir>` (default `~/.config/efx-motion/brushes`),
`--builtin-dir <dir>` (default `app/src/assets/brush-tips` — use a temp copy to
exercise move/rename on built-ins), `--magick <bin>`, `-h/--help`, `-v/--version`.

## Command reference (studio-tips 1.3.0)

| Command | Syntax | What it does |
|---|---|---|
| list | `list [--json] [--category builtin\|custom\|all]` | Custom (default): ID, NAME, CHILDREN, ROT, DIGEST. `builtin`: bundled manifest rows with ID, NAME, CHILDREN, FILE (`children` = count of valid child specs). `all`: both. `--json` mirrors the split (`{tips, builtin}`); every row carries a numeric `children`. |
| generate | `generate --id <id> [--amplitude <a\|min..max>] [--scale <8..128>]` | Writes/replaces ALL four children. **Bare `--id` with no command means generate.** |
| preview | `preview --id <id> [--amplitude ...] [--scale ...] [--out <jpg>]` | Dry run: JPEG contact sheet (ORIGINAL left, 4 variants 2x2 right), opens it with macOS `open`. `--preview` is a global alias for this command. Default output `~/Desktop/tip-clones-<digest12>-a<amp>-s<scale>.jpg`. |
| attach | `attach --id <id> --image <png\|jpg> [--variant 0..3] [--replace]` | Import an image as a CHILD (default: first free slot; `--replace` overwrites). |
| detach | `detach --id <id> [--variant 0..3 \| --all] --yes` | Removes child rows + files (only when unreferenced). Prints plan and exits 1 without `--yes`. |
| delete | `delete --id <id> --yes` | Removes the tip + its children: rows, files, orphan cleanup. Plan + `--yes`. |
| rename | `rename --id <id> --name <label>` | Custom: rewrites the catalog row (works with children). Built-in: edits the repo manifest (rebuild to see it). |
| move | `move --id <id> --to builtin\|custom [--slug <a-z0-9->] [--children] [--drop-children] --yes` | Children are carried or dropped in BOTH directions: `--children` carries them, `--drop-children` discards them; when the source has children and neither flag is passed it refuses naming both, and passing both together is always refused. custom→builtin: writes `<slug>.mask` (+ `<slug>-vN.mask` + manifest `children` with `--children`), deletes the library row + its clone rows. builtin→custom: writes a content-addressed WebP + catalog row (child-bearing built-in: `--children` writes child WebPs + clones.json rows with variants preserved; a childless built-in + `--children` generates 4 children), removes the asset file(s) + manifest entry. Rebuild after either. |
| import | `import --image <png\|jpg> [--name <label>] [--children] [--amplitude ...] [--scale ...]` | New custom tip from an image (app import law below). |
| self-test | `self-test [--amplitude ...] [--scale ...]` | Temp-root determinism/mirror/border/upsert/preview/timing check; never touches the real library. |

Shared flags: `--amplitude <a>` or `<min>..<max>` (see below); `--scale` must be
an integer divisor of 512 in 8..128 (default 64). Names: 1..200 chars, trimmed,
no control characters.

## Amplitude and the variation law

- `--amplitude 0.01` — every child shares one strength (0 = exact flips).
- `--amplitude 0.010..0.025` — the four children are spread **linearly**:
  v0=min, v1=min+1/3·range, v2=min+2/3·range, v3=max. Ranges require
  `0 <= min <= max`; both delimiters and more than two parts are refused.
- Displacement = amplitude × 512 px on a `--scale`-px bilinear node lattice,
  seeded by FNV-1a(`${baseDigest}:${variant}`) (never a clock, never the
  engine RNG), multiplied by a border fade `clamp(min(x, 511-x, y, 511-y)/64, 0, 1)`
  so edge pixels equal the flipped base exactly. Flips run first and are exact
  byte mirrors: v0 identity, v1 horizontal, v2 vertical, v3 both.
- Generation is a pure function of (base mask bytes, variant, amplitude, scale):
  two runs produce byte-identical files and the same manifest.

## On-disk model

- Library WebP: lossless 512×512, RGB constant 255, alpha = the mask; file name
  is the SHA-256 of the file bytes; file bytes never change under one digest.
- `catalog.json`: `{version:1, entries:[{id, name, digest, textureRotation,
  createdAt, tip, aspect, rotation, sizeCurve, scatter, capacity, grain,
  wetRound}]}` (camelCase; new rows get neutral multipliers 1.0 and rotation 0).
- `clones.json`: `{version:1, entries:[{baseDigest, digest, variant}]}` —
  one row per (base, variant); the app's scan validates digests (64 lower-case
  hex), variant 0..3, base present in the catalog, and a usable 512×512 WebP.
- At boot the app registers each clone as the mask-registry entry
  `${baseId}#vN`; a chip whose base has clones shows a small orange dot
  (`#f5a623`, 8px, no number — 2026-12-14 artist ruling; the count lives in
  the title) and strokes allocate one clone at
  pointerdown and record it as the stroke's `textureId` — every replay path
  uses the recorded id and never re-rolls.
- Built-in `.mask` files are the raw 262,144 mask bytes (no header).
- Built-in children: a manifest row may carry `children: [{variant 0..3, file}]`
  where `file` is a plain basename `<slug>-v<variant>.mask` beside the base
  `mask`. At boot `builtinBrushTips` registers each valid child through
  `cloneIdFor(id, variant)` as `${id}#vN` (exact fetched array, registry
  entries only, never chips) and appends them after the base entries; a bad
  child skips only itself, a failed base skips its children. The strip's orange
  dot badge is registry-driven, so built-in children light it with zero strip
  change.

## Safety laws (do not bypass)

- Never hand-edit `catalog.json` / `clones.json` / `manifest.json`: the CLI
  writes atomically (tmp + rename) and keeps row order.
- Symlinked or non-regular files are refused for read AND delete; deletions
  happen only when no remaining catalog/clone row references the digest
  (content addresses can be shared), and never through a symlink.
- Destructive commands (`detach`, `delete`, `move`) print their plan and exit 1
  without `--yes`.
- Studio UI delete (Rust `brush_library_delete`) cascades: it reads
  `clones.json` before touching anything, removes the base's clone rows, unlinks
  base + children (shared digests kept), and an unreadable manifest refuses the
  whole delete; re-running heals a half-finished one.
- Tests/experiments: pass `--root /tmp/...` (and `--builtin-dir` for
  built-ins). Never run exploratory deletes against the real library.
- Built-in edits (rename/move/import into the bundle) are repo changes: commit
  them and rebuild the app; the running app cannot see them before that.

## Image import law (identical to the app)

PNG/JPEG only (magic sniff), ≤ 64 MB and ≤ 64 MP. The image is stretched once
to 512×512 RGBA (`drawImage` law), then converted by the package's `deriveMask`:
if any alpha < 250 the mask IS the alpha channel; otherwise Rec.709 luminance
`round(0.2126r + 0.7152g + 0.0722b)` with a mean-<128 polarity flip.

## Common recipes

```bash
# find a tip id by its displayed name
pnpm studio-tips list --json | jq -r '.tips[] | select(.name=="pattern-b002.png") | .id'

# rename + vary children
pnpm studio-tips rename --id wc/custom-XXXX --name "Brush-018"
pnpm studio-tips --id wc/custom-XXXX --amplitude 0.010..0.025 --scale 64

# dry-run look first
pnpm studio-tips --id wc/custom-XXXX --amplitude 0.010..0.025 --scale 64 --preview

# promote a childless custom tip into the shipped built-ins
pnpm studio-tips move --id wc/custom-XXXX --to builtin --slug my-tip --yes

# promote a parent custom tip WITH its 4 children into the shipped built-ins
pnpm studio-tips move --id wc/custom-XXXX --to builtin --slug brush-001 --children --yes

# bring a bundled tip into the user's library with children
pnpm studio-tips move --id wc/default-wootha-002 --to custom --children --yes

# bring a bundled tip that already carries children into the library (carry or drop)
pnpm studio-tips move --id wc/default-brush-001 --to custom --children --yes
pnpm studio-tips move --id wc/default-brush-001 --to custom --drop-children --yes
```

## Gates

```bash
node scripts/studio-tips.mjs self-test --amplitude 0.01..0.03   # generator laws
pnpm --dir app exec vitest run src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts
pnpm --dir app exec tsc --noEmit
cargo test --manifest-path app/src-tauri/Cargo.toml --lib commands::brush_library
```

Vitest always `run` (never watch); do not start the dev server — live UAT is
the artist's. Any change to the built package API requires
`pnpm --dir packages/efx-watercolor build` before app gates.
