---
phase: 261230-suy
reviewed: 2026-12-31T11:02:44Z
depth: quick
files_reviewed: 28
files_reviewed_list:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-photo-placement/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
  - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/photoPrint.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
findings:
  critical: 0
  warning: 0
  info: 1
  total: 1
status: issues_found
---

# Quick 261230-suy: Code Review Report

**Reviewed:** 2026-12-31T11:02:44Z
**Depth:** quick
**Files Reviewed:** 28
**Status:** issues_found

## Summary

Quick-depth pattern review (grep-based: hardcoded secrets, dangerous functions, debug artifacts, empty catch blocks, commented-out code) over the 28 changed files of the three commits (b0aee945b suy-01, ab0cc7ecb suy-02, d86aa740e suy-04) for Pen 1B photo reveal / spray / dab and Dab brush in Photo reveal.

No secrets, no eval/innerHTML/exec, no debug artifacts in changed code (the single `console.log` in `probe.ts:12705` is the probe's pre-existing `PROBE_RESULT` report output), no empty catch blocks, no commented-out code in changed hunks. All changed test files were executed (watercolor package: 548 tests across 6 files; app: 734 tests across 6 files — all passing) and the watercolor package typechecks (`tsc --noEmit`, exit 0).

Extra checks beyond the quick checklist (diff-traced):

- `sprayCmdPrint` is computed before `tool` mutates, defaults `false` in `scriptBegin`, and never enters payload/codec — live vs replay parity holds for both the spray Cmd print (the neutral path emits zero tip-colour calls, so the record's `photoTips !== undefined && tipColors.length > 0` gate drops the pair and replay stays the neutral single tip) and the reveal+dab scatter (record keeps the `{photoTips, tipColors}` pair, replay scatters identically; the probe `revealDabScatter` row pins this).
- The new non-surface print branch in `gatherProgram` (`Engine.ts:6810`) sits below the `isSurfaceBristleResponse` branch and above `basePickupActive`, mirrors the surface branch's four-consumer set, and only affects Pen 1B (watercolor strokes are non-bristle and never reach `gatherProgram`).
- `BRISTLE_PRINT_GATHER_NEUTRAL` is built from the extended `BRISTLE_GATHER` (which computes `g.shape`), and all four neutral consumers compile — the probe `penPrint` row exercises `printGatherNeutralProgram`, which lazily builds all four programs, and the re-recorded baseline passes.
- The colour-mode precedence (`aquarelleColorModeFrom`: reveal > spray > auto) is read the same way by the panel (`dabColorMode`), the record gate, the live gate and the press handler; the dab-branch and spray-branch mode lists are mutually exclusive, so no state reaches two bag branches at once.
- Test source pins in `solidMarker.test.ts` (13 / 10 / 4) and `scattering.test.ts` (2 in the brush case) match the actual `Engine.ts` occurrences after comment-stripping.

## Narrative Findings (AI reviewer)

No Critical or Warning findings at quick depth. One documentation inconsistency is noted:

### Info

#### IN-01: Stale parenthetical beside the updated spray Cmd-print text

**File:** `.claude/skills/efx-paint-photo-placement/SKILL.md:249-250`
**Issue:** While updating the same paragraph for quick 261230-suy, the sentence still says the Cmd spray retool triggers on "`this.brush.photoTips !== undefined` — the bag is the spray-mode marker, Medium only". That is no longer true (since quick 261230-jsj the marker is the spray-only `photoSprayArmed` flag, precisely because the dab brush carries the same bag and "must never become a photo print"), and "Medium only" is now false too (Pen 1B joined the spray gate). The stale claim now sits directly above the new text that says the gate is `this.photoSprayArmed` and that a reveal+dab print stroke scatters with a bag, so the paragraph contradicts itself.
**Fix:** Replace the parenthetical with the actual gate, e.g. "Cmd held at the press on the Photo spray brush (`this.photoSprayArmed` — the spray-only marker armed by `setPhotoSprayArmed(sprayEnabledForSelection)`; never the photoTips bag, which the dab brush carries too)".

---

_Reviewed: 2026-12-31T11:02:44Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
