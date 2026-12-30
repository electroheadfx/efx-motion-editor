# Quick Task 261230-jsj: Dab brush — projected multi-tip dab with the normal colour (Medium + Watercolor) - Context

**Gathered:** 2026-12-30
**Status:** Ready for planning

<domain>
## Task Boundary

Read SPECS/v2.2.1/GSD-QUICK-PROMPT-20-dab-brush-normal-colour.md and implement it exactly.

Scope: Dab brush — the photo-spray projected multi-tip dab (the five-field photoTips bag, the shared aquarellePhotoTips state and five sliders) usable with the NORMAL colour: a new session-only exclusive paint mode 'dab' beside Solid color | Auto color | Photo reveal | Photo spray (state + setters + R cycle + accordion 'Dab brush' + sidebar Color-tab sub-tab + FG thumb cue); the bag attaches with NO photo requirement and NO tip colour source (every tip = the stroke's base pigment) for the Medium tool's 8 surface responses AND the Watercolor tool's watercolor-group responses (new response predicate + gates at snapshot, live binding and brushBridge); the Engine tip loop runs the non-bristle watercolor arm per tip (fix the coverRect spread gate; settle opacityJitter on watercolor); the Cmd-print spray gate must not fire on a dab stroke (spray-only marker); the record carries the bag and the replay reproduces it (live = committed — the plan settles tipColors repeated vs bag-only); the Photo spray / reveal / auto laws and every existing record and probe baseline byte-identical; skill docs updated.

</domain>

<decisions>
## Implementation Decisions

### Record representation — OPTION (a): repeated base-colour tipColors
- The dab stroke records `photoTips` + a `tipColors` series where every entry is the stroke's base colour (one entry per emitted tip), reusing the existing present-iff pair law.
- Mechanism: dab mode installs a **null-returning tip-colour source** — the layer's existing wrapper (`registerAquarellePhotoTipSourceSink`, AquarelleCanvasLayer.tsx) already pushes `(hex ?? strokeBaseColor).toLowerCase()` per emitted tip (the null-sample fallback), so the recorded series is the base colour repeated. The engine keeps the base pigment for a null sample (shipped fallback).
- ZERO codec / Roto schema / AQTL change. All existing pair tests stay green; existing records stay byte-identical.
- Validation caps: count × dabs entries ≤ PHOTO_TIPS_MAX_COLORS (4096) — the existing cap.
- Do NOT pick (b) bag-only: no codec rewrite, no AQTL version bump.

### Watercolor opacityJitter — per-tip deposit scale (non-bristle mapping)
- Map opacityJitter onto the non-bristle (watercolor) arm per tip: scale the tip's deposit amount by `(1 − opacityJitter × opU)` — the tip's pigment coefficients c0/c1 (computed from `amount`) and the cover density follow the same per-tip alpha.
- The bristle arm's `tipBodyAlpha` law stays byte-identical. The `opU` draw order (rotation then opacity, presence-gated) is unchanged.
- NOT Medium-only: all five sliders change the stroke on both Medium and Watercolor.

### Shared slider state — one aquarellePhotoTips state for both modes
- Dab brush and Photo spray share the one `aquarellePhotoTips` state and the same five sliders (values are per-session, not per-mode; switching mode keeps the same five values).
- No split per-mode state. No persisted preference (dab is session-only like reveal/spray).

### Claude's Discretion
- Response predicate name + export from the package root (e.g. `isWatercolorResponseId` / combined `isDabBrushResponseId(brushId, tool)`) — spec delegates the name; export it.
- Spray-only marker shape for the Cmd-print gate (e.g. require the photo base bound — `photoPrintBound()` — or a dedicated spray flag bound by the layer); fail-closed; the orb-2 Photo spray Cmd-print law keeps working.
- FG-thumb cue for `data-color-source="dab"`: Lucide glyph beside `SprayCan` + mixed-case title.
- Shortcuts help R-entry copy for the fifth mode.
- Whether the Photo spray default dab image (`wc/default-oil-large`) extends to watercolor responses — default: keep the surface-only gate (watercolor keeps its own preset tip) unless justified.
- Any remaining implementation mechanics (exact gate plumbing, test names) following the spec.

</decisions>

<specifics>
## Specific Ideas

- Spec is the authority: `SPECS/v2.2.1/GSD-QUICK-PROMPT-20-dab-brush-normal-colour.md` — its "Where it lives" anchors were verified against `05a1150be`.
- Existing laws that must stay byte-identical: Photo spray gate (surface-only + photo availability), Photo reveal, Auto-color sampling, Pen 1B / Blend / Water / Lift exclusion, every existing record and probe baseline.
- The five colour modes precedence: reveal > spray > dab > auto > normal; R cycle order: normal → Auto-color → photo reveal → Photo spray → Dab brush → normal.

</specifics>

<canonical_refs>
## Canonical References

- SPECS/v2.2.1/GSD-QUICK-PROMPT-20-dab-brush-normal-colour.md (the task law, 6 requirement sections, acceptance table, gates)
- .claude/skills/efx-paint-solid-bristle/references/photo-tips.md (the photoTips bag / projected dab law)
- .claude/skills/efx-paint-auto-color/SKILL.md (the Auto-color mode law)

</canonical_refs>
