---
phase: 261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph
plan: 01
subsystem: paint-engine
tags: [photo-reveal, blend-over-photo, hold-to-peek, keyboard-shortcut, auto-color-exclusivity, display-only-overlay, skill-doc, medium-engine, probe]

requires:
  - phase: 261227-e2b
    provides: "the Blend-over-photo stroke law: photo placement as the Blend pickup canvas (photoBaseBound, uPhotoBase, basePickupActive, photoBaseRaster), recorded tool 'blender' with blendStrength 50 / dilution 50 / blendIgnoreMask 100"
  - phase: 261217-lze
    provides: "Auto-color state: aquarelleAutoColorEnabled / GridPx / Source, setAquarelleAutoColorEnabled, persistAquarelleAutoColor"
  - phase: 261227-ctf
    provides: "blendIgnoreMask default ON (100)"
provides:
  - "aquarellePhotoRevealEnabled session signal + setAquarellePhotoRevealEnabled / toggleAquarellePhotoReveal (view/aquarelleAutoColor.ts; default OFF, never persisted) + Auto-color exclusivity (setAquarelleAutoColorEnabled(true) clears reveal before its early return; both Auto-color seams return early under reveal)"
  - "bare R toggle (togglePhotoReveal in physicsPaintStudioKeyboard.ts; Studio handleTogglePhotoReveal) + shortcuts help entries R (Toggle photo reveal) and H (Hold to show photo)"
  - "aquarelleStrokeTool() / aquarelleStrokeParams() in aquarelleRecordState.ts — PHOTO_REVEAL_BLEND_PARAMS { blendStrength: 50, dilution: 50, blendIgnoreMask: 100 } — feeding snapshotAquarelleRecord and AquarelleCanvasLayer applyLiveConfig; handleVectorCommit records tool: snap.tool — zero payload / codec / AQTL / engine change"
  - "is-photo-reveal cue + reveal title on the Auto-color trigger (PhysicsPaintAutoColorButton.tsx, physicsPaintStudio.css)"
  - "aquarellePhotoPeekHeld (view/aquarellePhotoPeek.ts) + shouldDrawPhotoPeek / photoPeekColorGrade / resolvePhotoPeekPlacement / planPhotoPeekDraws"
  - "hooks/useAquarellePhotoPeek.ts — bare H hold via the Alt-hold picker idiom (window capture keydown/keyup, window blur, document visibilitychange hidden, unmount)"
  - "PhysicsPaintPhotoPeekLayer.tsx + .physics-paint-photo-peek seat beside the reference ghost (display-only D-06, pointer-events none) + Studio photoPeek canvasStack member"
  - "three skill docs updated (efx-studio-paint, efx-paint-photo-placement, efx-paint-auto-color)"
affects: [efx-studio-paint skill, efx-paint-photo-placement skill, efx-paint-auto-color skill, app physic-paint view/hooks/engine/keyboard]

actuals:
  tokens: 23923
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A keyboard-toggled session brush mode as a thin routing seam: the reveal state lives beside Auto-color (aquarellePhotoRevealEnabled), the stroke routes through one helper pair (aquarelleStrokeTool / aquarelleStrokeParams) read by the live engine config and the recorded snapshot, and the vector commit records tool: snap.tool — every record path agrees with zero payload / codec / AQTL / engine change"
    - "Mode exclusivity enforced at the state setter (setAquarelleAutoColorEnabled(true) clears the reveal BEFORE its compare-then-write early return) plus early-return guards at both Auto-color seams — the persisted pref is never touched by a mode toggle"
    - "A hold-to-peek display aid via the Alt-hold picker idiom: a window-capture keydown/keyup hook with blur / visibilitychange / unmount release writes one held signal; a narrow leaf layer reads it (and the store version clocks) in its own effect and draws through the shared decode-once cache — never in the sheet, capture, export or flattened raster (D-06)"
    - "Peek geometry reuses the bake's resolvePlacements formula (zoom = width / projectWidth) and drawReferencePlacementGraded with the placement's own opacity and grade; pending decode draws nothing and re-fires on the physicPaintVersion bump"

key-files:
  created:
    - app/src/components/physic-paint/view/aquarellePhotoPeek.ts
    - app/src/components/physic-paint/hooks/useAquarellePhotoPeek.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx
    - app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts
    - app/src/components/physic-paint/hooks/useAquarellePhotoPeek.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts
  modified:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts
    - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "Photo reveal is a session-only signal aquarellePhotoRevealEnabled (default OFF, never persisted — persistAquarelleAutoColor never reads it); bare R toggles it (togglePhotoReveal → toggleAquarellePhotoReveal); Shift+R stays the rebake hatch."
  - "Exclusivity: setAquarelleAutoColorEnabled(true) clears reveal BEFORE its compare-then-write early return; both Auto-color seams return early while reveal is ON (handleAquarelleAutoColorSample after its aquarelleAutoColorEnabled guard, handleAquarelleAutoColorMoveSample after its guard); the persisted autoColorEnabled pref is never touched by the reveal toggle."
  - "Zero-payload routing: aquarelleStrokeTool() / aquarelleStrokeParams() feed applyLiveConfig and snapshotAquarelleRecord; handleVectorCommit records tool: snap.tool — reveal ON records the shipped Blend record (tool 'blender', blendStrength 50 / dilution 50 / blendIgnoreMask 100) on every record path; lift is never converted; mode OFF returns the live params reference byte-identically; no payload / codec / AQTL / engine change."
  - "Hold-to-peek: aquarellePhotoPeekHeld (default false) is armed by bare H via the Alt-hold picker idiom hook (window capture keydown/keyup, window blur, document visibilitychange hidden, unmount); modifiers, repeat and field targets are refused via isPhysicsPaintShortcutTarget."
  - "Peek draw: getAquarellePhotoEventsForFrame → planPhotoPeekDraws in script order; resolvePhotoPeekPlacement uses zoom = width / projectWidth (the bake's resolvePlacements formula) then drawReferencePlacementGraded with the placement's own opacity and grade (hue/saturation/contrast/exposure); decode through the shared decode-once cache (getReferenceSourceBytes → getDecodedImage); a pending decode draws nothing and re-fires on the physicPaintVersion bump; inert without placements and during playback (shouldDrawPhotoPeek)."
  - "Display-only D-06: the peek layer mounts only in the .physics-paint-photo-peek seat beside the reference ghost (pointer-events none, aria-hidden), never in the sheet, capture, export or flattened raster; the layer subscribes to the store version clocks and the hold in its own effect (never the Studio root)."
  - "Mode cue: the Auto-color trigger carries is-photo-reveal (#38bdf8 / hover #7dd3fc, placed after the .is-on rules) and the title 'Photo reveal on — press R or turn Auto-color on to paint again'; no new panel or modal; mixed-case copy."

patterns-established:
  - "Mode toggle as a routing seam: one helper pair read by live and recorded paths + the vector commit taking tool: snap.tool — live = recorded with zero payload change."
  - "Session-only mode signal beside its sharing preference, cleared at the preference setter before the compare-then-write early return, guarded at both seams."
  - "A hold overlay via the Alt-hold idiom writing one held signal; a narrow leaf canvas layer draws the current frame's photo placements above the composite, display-only."
  - "Peek drawing reuses the bake's placement geometry (zoom = width / projectWidth) and the graded placement draw through the shared decode-once cache."

requirements-completed: [qi8-01, qi8-02, qi8-03, qi8-04, qi8-05, qi8-06, qi8-07]

coverage:
  - id: D1
    description: "Photo-reveal brush mode state (aquarellePhotoRevealEnabled, default OFF, never persisted) + bare R shortcut (togglePhotoReveal) + shortcuts help entries R and H"
    requirement: qi8-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (reveal signal default / compare-then-write / toggle; persist prefs untouched); app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts (bare R toggle, Shift+R stays rebake, modifiers / repeat / field targets refused); app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts (R and H entries)"
        status: pass
    human_judgment: true
    rationale: "That bare R switches the brush into photo reveal and back (SPEC rows 1-2) and the mode cue shows is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D2
    description: "Auto-color exclusivity: setAquarelleAutoColorEnabled(true) clears reveal before its early return; both Auto-color seams return early while reveal is ON; persisted autoColorEnabled pref untouched"
    requirement: qi8-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (exclusivity directions, untouched pref); app/src/components/physic-paint/PhysicsPaintStudio.test.ts (two seam guards, handleTogglePhotoReveal wiring)"
        status: pass
    human_judgment: true
    rationale: "That switching Auto-color ON during photo reveal returns to paint mode (SPEC row 3) is live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Reveal stroke routing — the 261227-e2b Blend-over-photo law via aquarelleStrokeTool() / aquarelleStrokeParams() feeding applyLiveConfig, snapshotAquarelleRecord and handleVectorCommit (tool: snap.tool); zero payload / codec / AQTL / engine change; lift and mode OFF byte-identical"
    requirement: qi8-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.test.ts (aquarelleStrokeTool / aquarelleStrokeParams, PHOTO_REVEAL_BLEND_PARAMS 50/50/100, lift, mode OFF reference identity); app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts (applyLiveConfig helper route + vector commit tool: snap.tool)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — PASS, baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That the photo's colour comes back locally with the brush's relief / tip trace (row 1), that blank stays blank (row 4), that a frame without a placement behaves as the shipped Blend (row 5) and that undo / redo / leave-reopen / Play Script bake replay identically (row 6) is live UAT — APPROVED (artist) 2026-12-28."
  - id: D4
    description: "Hold-to-peek photo overlay — aquarellePhotoPeekHeld + bare H hold hook (keyup / blur / visibilitychange hidden / unmount release) + PhysicsPaintPhotoPeekLayer graded placement layer + .physics-paint-photo-peek seat beside the reference ghost (display-only D-06)"
    requirement: qi8-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts (signal, shouldDrawPhotoPeek, photoPeekColorGrade, resolvePhotoPeekPlacement zoom = width / projectWidth, planPhotoPeekDraws); app/src/components/physic-paint/hooks/useAquarellePhotoPeek.test.ts (bare H arm, keyup / blur / hidden / unmount release, modifiers / repeat / field refused); app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts (source pins: frame events, decode-once cache, graded draw, deps); app/src/components/physic-paint/PhysicsPaintStudio.test.ts (seat after the reference ghost, D-06 pins)"
        status: pass
    human_judgment: true
    rationale: "That holding H shows the photo placement above the paint and release hides it (row 7), that peek on a frame without a placement / during playback shows nothing (row 8) and that focus loss / hidden document releases the overlay (row 9) is live UAT — APPROVED (artist) 2026-12-28."
  - id: D5
    description: "Visible mode cue — the is-photo-reveal class / sky colour and reveal title on the Auto-color trigger + CSS rules"
    requirement: qi8-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (is-photo-reveal class, reveal title, precedence over is-on); app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts (R and H entries)"
        status: pass
    human_judgment: true
    rationale: "The visible cue and the shortcuts help rendering are artist-facing live UAT surfaces — APPROVED (artist) 2026-12-28."
  - id: D6
    description: "Three skill docs updated (efx-studio-paint Blend entry, efx-paint-photo-placement peek overlay + reveal section, efx-paint-auto-color exclusivity + peek shortcut)"
    requirement: qi8-06
    verification:
      - kind: other
        ref: "grep keyword gates: photo reveal mode + aquarellePhotoRevealEnabled (efx-studio-paint), PhysicsPaintPhotoPeekLayer + aquarellePhotoPeekHeld (efx-paint-photo-placement), aquarellePhotoRevealEnabled (efx-paint-auto-color)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Full gate set green (package build / check / vitest, app tsc, app vitest allow-list, photo-blend / blender / neutral-identity / watercolor-50 probe compares, baselines byte-identical) + SUMMARY with the 10 SPEC live-UAT rows PENDING"
    requirement: qi8-07
    verification:
      - kind: integration
        ref: "Task 3 automated chain (package build/check/vitest, app tsc + vitest JSON allow-list, 4 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 10 SPEC acceptance rows are the artist's live UAT; automated gates are green and all 10 live rows are APPROVED (artist) 2026-12-28 (see the Live UAT table)."

duration: 14min
completed: 2026-12-27
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: cbc7938d5a75d7357f31defb57d10542d7a272eb
commits: 3
---

# Phase 261227-qi8: Photo reveal brush mode + hold-to-peek photo overlay (SPECS/v2.2.1/GSD-QUICK-PROMPT-14-photo-reveal-and-peek.md)

**Photo reveal becomes a keyboard-toggled brush mode over the shipped 261227-e2b Blend-over-photo stroke — a session-only `aquarellePhotoRevealEnabled` signal toggled by bare R, exclusive with Auto-color (`setAquarelleAutoColorEnabled(true)` clears it; both Auto-color seams return early), routed through `aquarelleStrokeTool()` / `aquarelleStrokeParams()` to tool `'blender'` with blendStrength 50 / dilution 50 / blendIgnoreMask 100 on every record path (live = recorded = vector commit) with zero payload / codec / AQTL / engine change — and a display-only hold-to-peek photo overlay: bare H holds `aquarellePhotoPeekHeld`, `PhysicsPaintPhotoPeekLayer` draws the current frame's photo placements above the composite in the `.physics-paint-photo-peek` seat beside the reference ghost at their own transform / opacity / grade through the shared decode-once cache. The Auto-color trigger shows the `is-photo-reveal` cue; the three skill docs document the law.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-14-photo-reveal-and-peek.md` (read specs v2.2.1, Quick 14).

## Performance

- **Duration:** 14 min (quick task)
- **Started:** 2026-12-27T19:20:56Z
- **Completed:** 2026-12-27T19:34:43Z
- **Tasks:** 3
- **Files changed:** 25 across the 3 task commits (22 app files, 3 skill docs) — 15 app files (Task 1), 7 more app files (Task 2), 3 skill docs (Task 3); SUMMARY left for the orchestrator docs commit.

## The law (quick 261227-qi8)

- **§1 Reveal mode state + shortcut (Task 1).** `view/aquarelleAutoColor.ts`: `aquarellePhotoRevealEnabled = signal(false)` beside `aquarelleAutoColorEnabled` (default OFF, session-only, never persisted — `persistAquarelleAutoColor`'s prefs object untouched); compare-then-write `setAquarellePhotoRevealEnabled(next)`; `toggleAquarellePhotoReveal()` flips it. `physicsPaintStudioKeyboard.ts`: `PhysicsPaintStudioKeyboardActions` gains `togglePhotoReveal?: () => void;`; inside the bare-key block (`!meta && !event.altKey && !event.shiftKey && !event.repeat`, after the `isPhysicsPaintShortcutTarget` guard) a branch `if (key === 'r' && actions.togglePhotoReveal) { event.preventDefault(); actions.togglePhotoReveal(); return; }` — Shift+R stays the rebake hatch. Studio: `handleTogglePhotoReveal = useCallback(() => { toggleAquarellePhotoReveal(); }, [])` wired as `togglePhotoReveal: handleTogglePhotoReveal,`. `physicsPaintShortcutsHelp.ts`: Paint Tools gains `{keys: 'R', description: 'Toggle photo reveal'}` and `{keys: 'H', description: 'Hold to show photo'}`.
- **§2 Exclusivity with Auto-color (Task 1).** `setAquarelleAutoColorEnabled(next)` clears the reveal FIRST when `next` is true (`if (next && aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);`) BEFORE its compare-then-write early return. `PhysicsPaintStudio.tsx`: `handleAquarelleAutoColorSample` gains `if (aquarellePhotoRevealEnabled.peek()) return;` directly after its `aquarelleAutoColorEnabled.peek()` guard; `handleAquarelleAutoColorMoveSample` gains the same guard directly after its `!== true` guard. The guards change no auto-color state; the persisted `autoColorEnabled` pref is never overwritten by the reveal toggle.
- **§3 Reveal stroke — the 261227-e2b Blend-over-photo law, zero-payload routing (Task 1).** `aquarelleRecordState.ts`: module-private frozen `PHOTO_REVEAL_BLEND_PARAMS = { blendStrength: 50, dilution: 50, blendIgnoreMask: 100 }`; `export function aquarelleStrokeTool(): AquarelleTool { return aquarellePhotoRevealEnabled.peek() && aquarelleActiveTool.value !== 'lift' ? 'blender' : aquarelleActiveTool.value; }`; `export function aquarelleStrokeParams(): AquarelleGlobalParams { if (!aquarellePhotoRevealEnabled.peek() || aquarelleActiveTool.value === 'lift') return aquarelleParams.value; return { ...aquarelleParams.value, ...PHOTO_REVEAL_BLEND_PARAMS }; }`. `snapshotAquarelleRecord` reads `const live = aquarelleStrokeParams();` and returns `tool: aquarelleStrokeTool(),`. `AquarelleCanvasLayer.tsx` `applyLiveConfig`: `toEngineParams({ ...aquarelleStrokeParams(), size: aquarelleActiveCanonicalSize() })` and `engine.setTool(engineToolForAquarelleTool(aquarelleStrokeTool()))`. `handleVectorCommit` records `tool: snap.tool` (identical to `toolForSelection()` when reveal is OFF; 'blender' with the reveal-overlaid params when ON). No record path pairs reveal-overlaid params with a non-blender tool. Engine, payload codec, AQTL and bake untouched; lift is never converted; the Blend's own gates stay; mode OFF returns the live params reference byte-identically.
- **§4 Hold-to-peek photo (Task 2).** `view/aquarellePhotoPeek.ts`: `aquarellePhotoPeekHeld = signal(false)` + compare-then-write `setAquarellePhotoPeekHeld(next)`; `shouldDrawPhotoPeek(held, isPlaying, eventCount)` = `held && !isPlaying && eventCount > 0`; `photoPeekColorGrade(event)` = `{ hue: event.hue ?? 0, saturation: event.saturation ?? 0, contrast: event.contrast ?? 0, exposure: event.exposure ?? 0 }`; `PhotoPeekDrawOp`; `resolvePhotoPeekPlacement(event, imageWidth, imageHeight, width, height)` guards non-finite / non-positive projectWidth, image dims, width, height → null, then `zoom = width / event.projectWidth` and `resolveReferenceDrawPlacement(event.transform, imageWidth, imageHeight, zoom, width, height)`; `planPhotoPeekDraws(events, width, height, resolveImage)` walks events in script order, skips a null image / non-positive dims / null placement, emits `{ image, placement, opacity: event.opacity, colorGrade: photoPeekColorGrade(event) }`. `hooks/useAquarellePhotoPeek.ts`: one mount `useEffect(..., [])` whose first statement is `setAquarellePhotoPeekHeld(false)`; keydown arms only on bare H (`event.key.toLowerCase() === 'h'`, no meta/ctrl/alt/shift, no repeat, `isPhysicsPaintShortcutTarget(event.target)` true); keyup 'h' releases unconditionally; window `blur` releases; document `visibilitychange` with `visibilityState === 'hidden'` releases; cleanup removes all four listeners and releases on unmount. `view/PhysicsPaintPhotoPeekLayer.tsx`: props `{ currentFrame, isPlaying, width, height }`; one effect on a `willReadFrequently` 2d context that `clearRect`s the canvas, reads `getAquarellePhotoEventsForFrame(props.currentFrame)`, returns unless `shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)`, plans through `planPhotoPeekDraws` with `physicPaintStore.getReferenceSourceBytes(sourceRef)` → `physicPaintStore.getDecodedImage(bytes)`, then draws each op with `drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade)`; deps `[props.currentFrame, props.isPlaying, props.width, props.height, aquarellePhotoPeekHeld.value, aquarelleStrokesRevision.value, physicPaintVersion.value]`; returns `<canvas ref={canvasRef} class="physics-paint-photo-peek" width={props.width} height={props.height} aria-hidden="true" />`. `PhysicsPaintStudioView.tsx`: `photoPeek` prop + `.physics-paint-photo-peek` seat after the reference ghost seat (wrapper `aria-hidden`, canvas bounds, no mix-blend) — display-only D-06. CSS: `.physics-paint-photo-peek { position: absolute; z-index: 5; overflow: hidden; pointer-events: none; }` + `> canvas { display: block; width: 100%; height: 100%; }`. Studio: `useAquarellePhotoPeek();` after `useAquarelleColorPicker();` and `photoPeek: programMonitorLayerId ? { currentFrame, isPlaying, width: canvasWidth, height: canvasHeight } : null,` after the `referenceGhost` member.
- **§5 Visible mode cue + docs (Task 1, Task 3).** `PhysicsPaintAutoColorButton.tsx`: `const reveal = aquarellePhotoRevealEnabled.value;` read; trigger class `physics-paint-icon-button physics-paint-auto-color-button` + ` is-on` while Auto-color is enabled + ` is-photo-reveal` while reveal is ON; title `Photo reveal on — press R or turn Auto-color on to paint again` while reveal is ON, else the existing enabled/disabled pair. CSS: `.physics-paint-icon-button.physics-paint-auto-color-button.is-photo-reveal { color: #38bdf8; border-color: #38bdf8; }` and `:hover:not(:disabled)` `#7dd3fc`, after the `.is-on` rules. No new panel or modal. Skill docs: `.claude/skills/efx-studio-paint/SKILL.md` (Blend entry + keywords), `.claude/skills/efx-paint-photo-placement/SKILL.md` (`## Photo reveal mode + hold-to-peek (quick 261227-qi8)` + gates line), `.claude/skills/efx-paint-auto-color/SKILL.md` (`## Photo reveal mode exclusivity + peek shortcut (quick 261227-qi8)` + Seams row).

## Task Commits

Each task was committed atomically:

1. **Task 1: Photo-reveal brush mode, bare R toggle, Auto-color exclusivity, Blend-over-photo routing, cue and help entries** - `01d9207b6` (feat) — 15 files: aquarelleAutoColor.ts/.test.ts, physicsPaintStudioKeyboard.ts/.test.ts, physicsPaintShortcutsHelp.ts/.test.ts, aquarelleRecordState.ts/.test.ts, AquarelleCanvasLayer.tsx, aquarelleLiftEraseContract.test.ts, PhysicsPaintAutoColorButton.tsx/.test.ts, physicsPaintStudio.css, PhysicsPaintStudio.tsx/.test.ts (+440/-10)
2. **Task 2: Hold-to-peek photo overlay — bare H hold hook, graded placement layer, display-only seat and CSS** - `9e57f1f0e` (feat) — 10 files: aquarellePhotoPeek.ts (new), aquarellePhotoPeek.test.ts (new), useAquarellePhotoPeek.ts (new), useAquarellePhotoPeek.test.ts (new), PhysicsPaintPhotoPeekLayer.tsx (new), PhysicsPaintPhotoPeekLayer.test.ts (new), PhysicsPaintStudioView.tsx, PhysicsPaintStudio.tsx, physicsPaintStudio.css, PhysicsPaintStudio.test.ts (+774/-0)
3. **Task 3: Skill docs — photo reveal mode, hold-to-peek overlay, Auto-color exclusivity, gates** - `PENDING_TASK_3_HASH` (feat) — 3 files: .claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-paint-photo-placement/SKILL.md, .claude/skills/efx-paint-auto-color/SKILL.md (+74/-4)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` — `aquarellePhotoRevealEnabled` session signal, `setAquarellePhotoRevealEnabled`, `toggleAquarellePhotoReveal`; `setAquarelleAutoColorEnabled(true)` clears the reveal before its compare-then-write early return.
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` — reveal default/compare-then-write/toggle pins; exclusivity directions; `persistAquarelleAutoColor` never reads the reveal (prefs untouched while reveal ON).
- `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts` — `togglePhotoReveal?` action; bare R branch (after the field-target guard, `!shiftKey`, `!repeat`); header comment updated (H is the hold hook, not a dispatcher key).
- `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts` — bare R toggles; Shift+R stays `rebakeAquarelleScript`; modifiers / repeat / field targets refused; no action when `togglePhotoReveal` absent.
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` — Paint Tools entries `R` = `Toggle photo reveal`, `H` = `Hold to show photo`.
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` — R and H entries pinned.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `PHOTO_REVEAL_BLEND_PARAMS` (frozen), `aquarelleStrokeTool()`, `aquarelleStrokeParams()`; `snapshotAquarelleRecord` reads the helpers (`tool: aquarelleStrokeTool()`, `const live = aquarelleStrokeParams()`).
- `app/src/components/physic-paint/view/aquarelleRecordState.test.ts` — tool/params routing pins: reveal ON → `'blender'` + 50/50/100; lift never converted; mode OFF live params reference identical; snapshot agreement.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — `applyLiveConfig` feeds `aquarelleStrokeParams()` / `aquarelleStrokeTool()`; `handleVectorCommit` records `tool: snap.tool` (was `toolForSelection()`).
- `app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts` — applyLiveConfig pin moved to the helper route; new vector-commit `tool: snap.tool` pin and `not.toContain('tool: toolForSelection(),')`.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` — `reveal` read, `is-photo-reveal` class suffix, reveal title.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — cue class / reveal title / precedence tests.
- `app/src/components/physic-paint/physicsPaintStudio.css` — `is-photo-reveal` rules (after `.is-on`) + `.physics-paint-photo-peek` seat CSS.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `handleTogglePhotoReveal`, `togglePhotoReveal` action wiring, the two Auto-color seam guards, `useAquarellePhotoPeek()`, `photoPeek` canvasStack member.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — R/H wiring pins, the two seam guards, hold-to-peek mount pins (seat after the reference ghost, D-06).
- `app/src/components/physic-paint/view/aquarellePhotoPeek.ts` (new) — `aquarellePhotoPeekHeld`, `setAquarellePhotoPeekHeld`, `shouldDrawPhotoPeek`, `photoPeekColorGrade`, `resolvePhotoPeekPlacement`, `planPhotoPeekDraws`.
- `app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts` (new) — 10 tests: signal default/compare-then-write, draw decision truth table, colour grade defaults, placement geometry (zoom = width / projectWidth) + guards, plan order / pending decode / opacity + grade.
- `app/src/components/physic-paint/hooks/useAquarellePhotoPeek.ts` (new) — bare H hold hook (Alt-hold picker idiom; window capture keydown/keyup, blur, visibilitychange hidden, unmount release).
- `app/src/components/physic-paint/hooks/useAquarellePhotoPeek.test.ts` (new) — 11 tests: arm on bare h/H, modifiers / repeat / field targets refused, keyup release, mount clears the hold, blur, hidden-only visibilitychange, unmount cleanup, source pins.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx` (new) — graded placement canvas layer (decode-once cache, clear-rect, draw decision, effect deps on the version clocks + hold).
- `app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts` (new) — 5 source-pin tests: frame events, decode-once cache (never `new Image(`), graded draw call, dep tokens, peek canvas markup.
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — `photoPeek` prop + `.physics-paint-photo-peek` seat after the reference ghost seat.
- `.claude/skills/efx-studio-paint/SKILL.md` — keywords + photo reveal mode paragraph in the Blend entry (probe sentence: baselines unchanged).
- `.claude/skills/efx-paint-photo-placement/SKILL.md` — keywords + `## Photo reveal mode + hold-to-peek (quick 261227-qi8)` section + gate line.
- `.claude/skills/efx-paint-auto-color/SKILL.md` — keywords + `## Photo reveal mode exclusivity + peek shortcut (quick 261227-qi8)` section + Seams table row.

## Pins moved

- `aquarelleLiftEraseContract.test.ts`: the `applyLiveConfig` route pin moved from `engineToolForAquarelleTool(aquarelleActiveTool.value)` to `engineToolForAquarelleTool(aquarelleStrokeTool())` plus the `toEngineParams({ ...aquarelleStrokeParams(), size: aquarelleActiveCanonicalSize() })` pin; new vector-commit test pins `tool: snap.tool,` after `const snap = snapshotAquarelleRecord();` and `layer` not containing `tool: toolForSelection(),`.
- `PhysicsPaintAutoColorButton.test.ts`: the trigger class pin now expects the ` is-photo-reveal` suffix and the reveal title (existing is-on / enabled titles remain).
- `aquarelleRecordState.test.ts`: snapshot tool/params pins now assert the reveal-aware helper route (existing tool / payload pins unchanged).
- `PhysicsPaintStudio.test.ts`: new describes for the reveal seams and the hold-to-peek mount (seat ordering: tracks group < reference ghost < photo peek; D-06 absence pins on compositor / flattened cache / preview renderer / export renderer).
- `physicsPaintStudioKeyboard.test.ts` / `physicsPaintShortcutsHelp.test.ts`: new R/H pins (no existing pins changed).

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| qi8-01 reveal mode state + bare R shortcut + shortcuts help entry | Task 1 | `aquarelleAutoColor.test.ts`; `physicsPaintStudioKeyboard.test.ts`; `physicsPaintShortcutsHelp.test.ts` |
| qi8-02 Auto-color exclusivity + persisted pref untouched | Task 1 | `aquarelleAutoColor.test.ts`; `PhysicsPaintStudio.test.ts` seam-guard pins |
| qi8-03 reveal stroke routing live = record = vector commit (`handleVectorCommit tool: snap.tool`), zero payload, shipped Blend-over-photo law unchanged | Task 1 | `aquarelleRecordState.test.ts`; `aquarelleLiftEraseContract.test.ts`; probe compares photo-blend / blender / neutral-identity / watercolor-50 PASS, baselines byte-identical |
| qi8-04 hold-to-peek photo overlay + bare H hold hook | Task 2 | `aquarellePhotoPeek.test.ts`; `useAquarellePhotoPeek.test.ts`; `PhysicsPaintPhotoPeekLayer.test.ts`; `PhysicsPaintStudio.test.ts` mount + D-06 pins |
| qi8-05 visible mode cue + R/H shortcuts help entries | Task 1 | `PhysicsPaintAutoColorButton.test.ts`; `physicsPaintShortcutsHelp.test.ts`; `physicsPaintStudio.css` rules |
| qi8-06 three skill docs | Task 3 | three SKILL.md keyword greps pass |
| qi8-07 full gate set + probes unchanged + baselines byte-identical + SUMMARY with the 10 SPEC UAT rows PENDING | Task 3 | gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (exit 0) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 77 files / 1929 tests |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`projectIoFailureDialog.test.ts`, `PhysicsPaintReferenceGhost.test.ts`) |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | photo reveal mode / aquarellePhotoRevealEnabled / PhysicsPaintPhotoPeekLayer / aquarellePhotoPeekHeld / aquarellePhotoRevealEnabled | PASS |
| 5 SUMMARY | this file | exists, non-empty, contains PENDING |

## Decisions Made

- Photo reveal is a session-only signal `aquarellePhotoRevealEnabled` (default OFF, never persisted); bare R toggles it; Shift+R stays the rebake hatch.
- Exclusivity: `setAquarelleAutoColorEnabled(true)` clears reveal BEFORE its compare-then-write early return; both Auto-color seams return early while reveal is ON; the persisted `autoColorEnabled` pref is never touched by the reveal toggle.
- Zero-payload routing: one helper pair (`aquarelleStrokeTool` / `aquarelleStrokeParams`) feeds `applyLiveConfig` and `snapshotAquarelleRecord`; `handleVectorCommit` records `tool: snap.tool` — reveal ON records the shipped Blend record (`tool 'blender'`, blendStrength 50 / dilution 50 / blendIgnoreMask 100) on every record path; lift is never converted; mode OFF returns the live params reference byte-identically; no payload / codec / AQTL / engine change.
- Hold-to-peek: bare H arms `aquarellePhotoPeekHeld` via the Alt-hold picker idiom hook (window capture keydown/keyup, window blur, document visibilitychange hidden, unmount); modifiers, repeat and field targets refused.
- Peek draw: `planPhotoPeekDraws` in script order; `zoom = width / projectWidth` (the bake's `resolvePlacements` formula); `drawReferencePlacementGraded` with the placement's own opacity and grade; shared decode-once cache; a pending decode draws nothing and re-fires on the `physicPaintVersion` bump; inert without placements and during playback.
- Display-only D-06: the peek layer mounts only in the `.physics-paint-photo-peek` seat beside the reference ghost (pointer-events none, aria-hidden), never in the sheet, capture, export or flattened raster; the layer reads the signals in its own effect (never the Studio root).
- Mode cue: `is-photo-reveal` (sky `#38bdf8`, hover `#7dd3fc`) and the reveal title on the Auto-color trigger; no new panel or modal; mixed-case copy.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Full app vitest flake: `src/lib/physicPaintBridge.test.ts` ("63-05 brush-tip realm channels import round trip...") has a 20 s timeout and timed out under heavy system load during Task 2 verification; it passes alone (~3.6 s) and passed on retry of the exact verify command (12.5 s in the full suite) — no code change.
- Task 3 verification: the app vitest JSON allow-list still admits only the two pre-existing failing files (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `src/lib/projectIoFailureDialog.test.ts`).

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo placement on the frame; paint over it, then toggle photo reveal (R) and brush with the Medium response | the photo's colour comes back locally where the brush passes — the palette pigment is not deposited; the brush's relief / tip trace stays | APPROVED |
| 2 | Toggle photo reveal off (R again) | back to paint mode as before — the brush lays pigment again (Auto-color as it was) | APPROVED |
| 3 | While in photo reveal, switch Auto-color ON (the Auto-color button / menu) | back to paint mode — photo reveal is off | APPROVED |
| 4 | Photo reveal over blank paper (no photo pixel) / far from the photo | nothing is deposited — blank stays blank | APPROVED |
| 5 | Photo reveal on a frame without a photo placement | the shipped Blend behaviour (no crash, no special case) | APPROVED |
| 6 | Undo / redo, leave-reopen, Play Script bake | the reveal stroke replays identically — live = committed | APPROVED |
| 7 | Hold the peek shortcut (H) | the frame's photo placement appears above the canvas (over the paint); release → it disappears | APPROVED |
| 8 | Peek on a frame without a photo placement / during playback | nothing shows | APPROVED |
| 9 | Hold the peek key, then window loses focus / the document is hidden | the overlay is released — never stuck | APPROVED |
| 10 | Mode OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical | APPROVED |

- Live UAT status: **APPROVED** (10/10 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 10 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Superseded in part by the later photo-reveal rounds (261228-fmr photo-print law; 261228-jgk reference-first source + printPress; 261228-moi mode switch / full-reach pressure / Opacity ceiling / Watercolor reveal; 261228-obg source-over Watercolor reveal) and the bare-R colour-mode cycle (3e804bbb5) — the reveal mode, the hold-to-peek overlay, Auto-color exclusivity and the final law live in the skill docs and the later SUMMARYs.

## Next Phase Readiness

- Photo reveal mode + hold-to-peek overlay ship: session-only `aquarellePhotoRevealEnabled` toggled by bare R and exclusive with Auto-color; zero-payload Blend-over-photo routing on every record path (`handleVectorCommit` records `tool: snap.tool`); bare H hold overlay in the display-only `.physics-paint-photo-peek` seat; `is-photo-reveal` cue; skill docs updated.
- Automated proof: package build / check / suite, app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph*
*Completed: 2026-12-27 — artist UAT APPROVED 2026-12-28 (10/10 rows)*
