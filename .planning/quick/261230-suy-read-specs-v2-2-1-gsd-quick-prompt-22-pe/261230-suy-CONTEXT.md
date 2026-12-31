# Quick Task 261230-suy: Pen 1B photo reveal / spray / dab + Dab brush in Photo reveal - Context

**Gathered:** 2026-12-30
**Status:** Ready for planning

<domain>
## Task Boundary

Read SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md and implement it exactly.

Scope (v2.2.1, engine + app, no payload/codec/AQTL change):
1. Pen 1B photo reveal — the photoPrint dab guard admits isBristleResponse(this.brush) beside the watercolor group; new neutral print gathers (BRISTLE_PRINT_GATHER_NEUTRAL = BRISTLE_GATHER + BRISTLE_PRINT_UNIFORMS; bristleDepositPrintNeutralFS / bristleCoverPrintNeutralFS / bristleCoverLayerPrintNeutralFS / bristleMarkerPrintNeutralFS via the shipped photoPrintDeposit/Cover/Marker helpers), selected in gatherProgram's non-surface branch (before basePickupActive) via printGatherNeutralProgram, covering the layer path too.
2. Pen 1B photo spray + dab — new isBristleResponseId (9 Medium bristle responses), the photoTips attach gate becomes isBristleResponse(base) || isWatercolorResponse(base) (sprayDefaultMask stays surface-only), the three spray gates (snapshot, live sprayEnabledForSelection, autoColorSprayDisabled) and isDabBrushResponseId('brush') read isBristleResponseId.
3. Dab brush in Photo reveal — the stamp tip loop scatters when b.photoTips !== undefined (a new pointerdown-only Stroke flag sprayCmdPrint keeps the Photo spray Cmd print on its single neutral tip, never recorded), the print-scatter tips call tipColorSource (the reveal+dab () => null source records base-colour tipColors — the { photoTips, tipColors } pair), replay scatters from the recorded bag; app gates add the photo colour mode (snapshot, dabEnabledForSelection, press seam) and the AquarelleGlobalsPanel dab lock becomes spray-only.
4. Tests + pins rewritten, probe rows (Pen 1B print, reveal+dab scatter), skill docs; every existing record and baseline byte-identical.

</domain>

<decisions>
## Implementation Decisions

### Probe rows
- The two new probe rows are plain Pen 1B strokes with the photo colour options — photo reveal (photoPrint) and photo spray / reveal+dab — NOT a new brush. They use the existing Pen 1B brush id and a photo base bound via `engine.setPhotoBase` (the photo-blend scene precedent).
- Append the rows to the existing `photo-tips` scenario; re-record `baselines/photo-tips.json`. Every existing baseline digest stays byte-identical.

### Pen 1B spray/dab tip source
- Pen 1B uses its OWN tip: its texture selection when chosen, else its procedural / default tip — never the surface default dab image. `sprayDefaultMask` stays surface-only. `solidPressureSize` stays surface-only.

### Flag naming
- The pointerdown-only Stroke flag is named `sprayCmdPrint: boolean` exactly as the spec suggests. Default false in the `scriptBegin` literal and the pointerdown literal; set true ONLY where the pointerdown Cmd override retools a spray press to `photoPrint` (Engine.ts:4338). Never recorded.

### Claude's Discretion
- Any remaining implementation mechanics (exact test names, probe row key names, helper internals) following the spec.

</decisions>

<specifics>
## Specific Ideas

- Spec is the authority: `SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md` — anchors verified against `cd9938729` (HEAD).
- `SURFACE_BRISTLE_RESPONSE_IDS` stays the 8 surface responses; Pen 1B never compiles a surface permutation (2026-12-09 ruling stands). The pen print runs the NEUTRAL print gather.
- Quick 21 lock narrows to Photo spray only: `dabModeLocked = dabColorMode === 'spray'`; the reveal lock and its title leave.

</specifics>

<canonical_refs>
## Canonical References

- SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md (the task law, requirement sections, acceptance table, gates)
- .claude/skills/efx-paint-photo-placement/SKILL.md (photo placement print law)
- .claude/skills/efx-paint-solid-bristle/references/shared-engine.md + references/photo-tips.md (surface routing, photoTips bag)
- .claude/skills/efx-paint-auto-color/SKILL.md (colour-mode gates)

</canonical_refs>
