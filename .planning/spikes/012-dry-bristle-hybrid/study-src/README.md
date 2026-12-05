# study-src — source snapshot (not runnable)

This folder is the **tracked record** of the study sources (the artist's
original study sources plus build config), taken 2026-12-05 for spike 012. It
is **not a build and does not run**:

- `index.dev.html` here is the study's Vite **dev entry**
  (`<script type="module" src="/src/main.jsx">`), renamed from `index.html` so
  it cannot be mistaken for a build. The sources sit flat in this folder, and
  the spike guards forbid a dev server — opening it from disk gives
  `main.jsx:1 Failed to load resource: net::ERR_FILE_NOT_FOUND`.
- The tip asset is **not** copied here (guard: no tip asset in tracked files).
  In the original study, `app.jsx` references `../assets/tip.png?inline`.

## Run the study instead

```
open ../brush-demo/dist/index.html
```

That file is the self-contained build produced by `pnpm build` in the spike's
`brush-demo/` clone (JS, CSS and the tip inlined): the evaluation surface for
spike 012. Controls: Trace mode (tip stamp vs hybrid sweep), Surface
presets (axis 1), Body grain (axis 2), Seed + per-stroke readout, Measure ink
band (011 gate).
