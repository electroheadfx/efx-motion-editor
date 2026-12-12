# Quick Task 261212-p1x: Studio paint per-tip variation clones - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning

<domain>
## Task Boundary

Give textured tips an optional set of 4 internal clone masks — the four flip combinations (identity, H, V, HV), each carrying an independent border-weighted cloud displacement — generated deterministically from the base mask. Clones are plain mask-registry entries `${baseId}#vN` behind the existing per-stroke textureId seam. At paint time, a tip that has clones allocates one clone per stroke at random and records it as the stroke's textureId; replay paths always replay the recorded id.

</domain>

<decisions>
## Implementation Decisions

### Clone origin & storage (SUPERSEDES the original per-tip action spec)
- Dev-side pre-generated ONLY. Clone masks live in the machine tip library (user folder `~/.config/efx-motion`), never in the `.mce` project.
- Only developer-chosen tips get clones. There is NO artist generation path: no per-tip action, no regenerate, no removal.
- No app-side regeneration and no project persistence.
- On open, clones load from the user folder. An unresolved recorded `${baseId}#vN` resolves to `${baseId}` (same tip, no variation) — never crash, never substitute a different tip.

### Activation (SUPERSEDES the original per-response toggle spec)
- No per-response toggle. Activation is AUTOMATIC: painting with a tip that has clones in the registry allocates one clone per stroke; a tip without clones paints its base.
- The dices icon + count in the Brush tab → Tips chip is a PASSIVE indicator shown when the registry has clones for that tip. No click behavior.
- The recorded textureId remains the single source of truth; nothing consults any toggle at replay time.

### Displacement amplitude
- Amplitude as a FRACTION of the mask, not fixed px: ~4–8% of the 512 px chip (~20–40 mask px), sampled on a 16–32 px coarse grid, bilinearly interpolated, fading to 0 at the chip borders.
- Fixed px values are rejected: 3 mask px ≈ 0.7 paint px at a 120 px brush reads as no variation.

### Carried over unchanged from the original spec
- 4 clones: identity, H, V, HV flips; each with an independent border-weighted cloud displacement. Flips are exact byte mirrors; generation is a pure function of (base mask bytes, clone index).
- No shader change and no engine paint-law change. Clones are plain mask-registry entries `${baseId}#vN`; GPU cache key stays `response|texture`.
- At artist paint time with a cloned tip selected: choose one clone with app-side random (true random at pointerdown), set it on the LIVE engine brush before the first dab, and record it as the stroke's textureId.
- Re-render, script play, move/duplicate/undo and Roto ALWAYS replay the recorded id and never re-roll.
- Allocation is never retroactive; existing strokes stay byte-identical.
- Do not consume the engine RNG stream (bristle sets must not shift).
- A tip without clones is byte-identical to today: no registry writes, no stroke-payload change.
- Deterministic generation target < 50 ms per tip, no spinner.
- Gates: `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`; rebuild the package dist before app gates if the package API changes. Do not run the dev server; live UAT is the artist's.

### Claude's Discretion
- Exact displacement field construction (noise/hash scheme), per-clone independent seeds, and the coarse-grid ≤32 px sampling details.
- The dev-side generation entry point (script location/CLI shape) and the developer-chosen tip allowlist mechanism.
- How the clone files are named/laid out inside the machine tip library, consistent with existing tip file conventions.

</decisions>

<specifics>
## Specific Ideas

- The dices outline icon is already part of the lucide icon set used in the Studio UI.

### UAT rows (updated to the new no-toggle semantics)
1. A tip WITHOUT clones paints and re-renders identically to today (byte-identical).
2. A tip WITH clones shows the dices + count indicator in the Tips chip and allocates a clone per new stroke.
3. Each new stroke gets a random clone; the same stroke replays the same clone through re-render, move, duplicate, undo, script play and Roto.
4. Reopening a project whose strokes recorded clones, with the clone masks present in the machine tip library, replays them unchanged.
5. A recorded clone id missing from the machine tip library resolves to the base tip without crashing and without a different tip appearing.

</specifics>

<canonical_refs>
## Canonical References

- Machine tip library root: `~/.config/efx-motion` (user-stated; verify actual layout in research).

</canonical_refs>
