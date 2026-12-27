---
phase: 261227-qi8
verified: 2026-12-27T19:45:52Z
status: human_needed
score: 6/6 must-haves verified
covered_files: [
  ".claude/skills/efx-paint-auto-color/SKILL.md",
  ".claude/skills/efx-paint-photo-placement/SKILL.md",
  ".claude/skills/efx-studio-paint/SKILL.md",
  ".planning/quick/261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph/261227-qi8-PLAN.md",
  ".planning/quick/261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph/261227-qi8-SUMMARY.md",
  "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
  "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
  "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx",
  "app/src/components/physic-paint/hooks/useAquarellePhotoPeek.test.ts",
  "app/src/components/physic-paint/hooks/useAquarellePhotoPeek.ts",
  "app/src/components/physic-paint/physicsPaintStudio.css",
  "app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx",
  "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts",
  "app/src/components/physic-paint/view/aquarelleAutoColor.ts",
  "app/src/components/physic-paint/view/aquarellePhotoPeek.test.ts",
  "app/src/components/physic-paint/view/aquarellePhotoPeek.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.test.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.ts",
  "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts",
  "app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts",
  "app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts",
  "app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts"
]
covered_digest: "v5:sha256:54888833e68cf578560a9af899a8243ce242c46e47bf2dfc1fb2b50e6e30cd17"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Photo placement on the frame; paint over it, then toggle photo reveal (R) and brush with the Medium response"
    expected: "the photo's colour comes back locally where the brush passes — the palette pigment is not deposited; the brush's relief / tip trace stays"
    why_human: "Live pen gesture over a placed photo on the canvas — the reveal look and the relief / tip feel are artist UAT (SPEC acceptance row 1)"
  - test: "Toggle photo reveal off (R again)"
    expected: "back to paint mode as before — the brush lays pigment again (Auto-color as it was)"
    why_human: "Live paint-mode restoration on the canvas (SPEC acceptance row 2)"
  - test: "While in photo reveal, switch Auto-color ON (the Auto-color button / menu)"
    expected: "back to paint mode — photo reveal is off"
    why_human: "Live button / menu interaction and the visible mode cue (SPEC acceptance row 3)"
  - test: "Photo reveal over blank paper (no photo pixel) / far from the photo"
    expected: "nothing is deposited — blank stays blank"
    why_human: "Live canvas content under the pointer (SPEC acceptance row 4)"
  - test: "Photo reveal on a frame without a photo placement"
    expected: "the shipped Blend behaviour (no crash, no special case)"
    why_human: "Live run on a frame with no placement (SPEC acceptance row 5)"
  - test: "Undo / redo, leave-reopen, Play Script bake"
    expected: "the reveal stroke replays identically — live = committed"
    why_human: "End-to-end live-vs-committed visual replay in the app (probe digests already prove the engine-level parity) (SPEC acceptance row 6)"
  - test: "Hold the peek shortcut (H)"
    expected: "the frame's photo placement appears above the canvas (over the paint); release → it disappears"
    why_human: "Live key hold and the overlay appearance (SPEC acceptance row 7)"
  - test: "Peek on a frame without a photo placement / during playback"
    expected: "nothing shows"
    why_human: "Live frames with no placement and during playback (SPEC acceptance row 8)"
  - test: "Hold the peek key, then window loses focus / the document is hidden"
    expected: "the overlay is released — never stuck"
    why_human: "Real window focus loss / tab hide in the app (SPEC acceptance row 9)"
  - test: "Mode OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical"
    why_human: "Live regression session after reveal use (SPEC acceptance row 10)"
---

# Quick Task 261227-qi8: Photo reveal mode + hold-to-peek photo overlay — Verification Report

**Task Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-14-photo-reveal-and-peek.md and implement it exactly — (1) a session-only photo-reveal brush mode toggled by bare R (exclusive with Auto-color; Medium strokes route through the shipped 261227-e2b Blend-over-photo stroke as `tool: 'blender'` with blendStrength 50 / dilution 50 / blendIgnoreMask 100; live = committed; every existing record and baseline byte-identical); (2) a hold-to-peek photo overlay via bare H (display-only, pointer-transparent, placement transform / opacity / grade, decode-once cache, inert without placement or during playback, released on keyup / blur / visibility loss / unmount); shortcuts listed in the help overlay; minimal mode cue; skill docs updated.
**Verified:** 2026-12-27T19:45:52Z
**Status:** human_needed
**Re-verification:** No — initial verification

Commits verified: `01d9207b6` (Task 1), `9e57f1f0e` (Task 2), `395cb9cfd` (Task 3 docs); diff scope `cbc7938d5..HEAD` = 25 files (+1288 / −14), zero diff under `packages/`. `261227-qi8-SUMMARY.md` is on disk untracked (the orchestrator commits it).

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Photo reveal is a session-only signal `aquarellePhotoRevealEnabled` beside `aquarelleAutoColorEnabled` (default false, never persisted); bare R toggles it through the Studio action `togglePhotoReveal` (physicsPaintStudioKeyboard bare-key block) and the shortcuts help lists R (Toggle photo reveal) and H (Hold to show photo). | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: `export const aquarellePhotoRevealEnabled = signal(false)` (line 70), compare-then-write `setAquarellePhotoRevealEnabled` (72-76), `toggleAquarellePhotoReveal` (78-80); `persistAquarelleAutoColor` (178-188) writes only `{ enabled, gridPx, source, resamplePx }` — never the reveal. `physicsPaintStudioKeyboard.ts`: `togglePhotoReveal?: () => void` (73); bare-key branch `if (key === 'r' && actions.togglePhotoReveal) { event.preventDefault(); actions.togglePhotoReveal(); return; }` (434-437) inside the `!meta && !event.altKey && !event.shiftKey && !event.repeat` block after the `isPhysicsPaintShortcutTarget` guard; Shift+R stays the rebake chord (219). `PhysicsPaintStudio.tsx`: `handleTogglePhotoReveal` (2876) wired `togglePhotoReveal: handleTogglePhotoReveal` (7709). `physicsPaintShortcutsHelp.ts` 54-55: `{keys: 'R', description: 'Toggle photo reveal'}`, `{keys: 'H', description: 'Hold to show photo'}`. Tests pass (`aquarelleAutoColor.test.ts`, `physicsPaintStudioKeyboard.test.ts`, `physicsPaintShortcutsHelp.test.ts`, `PhysicsPaintStudio.test.ts` — targeted run 10 files / 824 tests passed). |
| 2 | Exclusivity: turning Auto-color ON (`setAquarelleAutoColorEnabled(true)`, the button/menu path) clears photo reveal before its compare-then-write early return; while reveal is ON both Auto-color seams return early (`handleAquarelleAutoColorSample`, `handleAquarelleAutoColorMoveSample`) so no live pigment is pushed; toggling reveal never changes `aquarelleAutoColorEnabled` and `persistAquarelleAutoColor` never carries it. | ✓ VERIFIED | `aquarelleAutoColor.ts` line 58: `if (next && aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);` is the first statement of `setAquarelleAutoColorEnabled(next)` before the compare-then-write early return (54-60). `PhysicsPaintStudio.tsx` line 3020: `if (aquarellePhotoRevealEnabled.peek()) return;` directly after the first statement of `handleAquarelleAutoColorSample`; line 3076: same guard directly after `if (aquarelleAutoColorEnabled.peek() !== true) return;` in `handleAquarelleAutoColorMoveSample`; the `pushAquarelleLivePigment` call sites sit inside those guarded handlers; source-order pin in `PhysicsPaintStudio.test.ts`. Nothing writes `aquarelleAutoColorEnabled` from the reveal toggle; `aquarelleAutoColor.test.ts` pins the exact persisted prefs object while reveal is ON; `PhysicsPaintStudio.test.ts` counts both seam guards. Behaviour executed in targeted vitest. |
| 3 | Reveal stroke routing (zero payload, every record path): `aquarelleStrokeTool()` / `aquarelleStrokeParams()` in `aquarelleRecordState.ts` are read by `snapshotAquarelleRecord` (and `buildAquarelleStrokePayload` via `snap.tool`) and `AquarelleCanvasLayer` `applyLiveConfig`; `handleVectorCommit` records `tool: snap.tool`; with reveal ON and the active tool not lift they return tool `'blender'` with blendStrength 50 / dilution 50 / blendIgnoreMask 100 — the shipped 261227-e2b Blend-over-photo stroke; lift and reveal-OFF return the active tool and the live params reference byte-identically; the engine, payload codec, AQTL and bake are untouched. | ✓ VERIFIED | `aquarelleRecordState.ts` 863-882: frozen `PHOTO_REVEAL_BLEND_PARAMS = { blendStrength: 50, dilution: 50, blendIgnoreMask: 100 }`; `aquarelleStrokeTool()` returns `'blender'` only when reveal ON and `aquarelleActiveTool.value !== 'lift'` (870); `aquarelleStrokeParams()` returns the live `aquarelleParams.value` reference when reveal OFF or lift, else `{ ...aquarelleParams.value, ...PHOTO_REVEAL_BLEND_PARAMS }` (877-882). `snapshotAquarelleRecord` reads `const live = aquarelleStrokeParams()` (1869), `tool: aquarelleStrokeTool()` (1914); `buildAquarelleStrokePayload` reads `snap.tool`. `AquarelleCanvasLayer.tsx` `applyLiveConfig`: `toEngineParams({ ...aquarelleStrokeParams(), size: aquarelleActiveCanonicalSize() })` (407) and `engine.setTool(engineToolForAquarelleTool(aquarelleStrokeTool()))` (422); `handleVectorCommit` records `tool: snap.tool` (801). `git diff --stat cbc7938d5..HEAD -- packages/` empty — engine, payload codec, AQTL, bake untouched; baselines zero diff; probe compares re-run by the verifier all PASS (see Probe Execution). `aquarelleLiftEraseContract.test.ts` pins the applyLiveConfig route + `tool: snap.tool` and asserts absence of `tool: toolForSelection(),`. |
| 4 | Hold-to-peek: `aquarellePhotoPeekHeld` (default false) is held by the bare H keydown (modifiers, repeat and field targets refused) and released on keyup, window blur, document hidden and unmount; `PhysicsPaintPhotoPeekLayer` draws the current frame's photo placements (`getAquarellePhotoEventsForFrame`) above the composite in the `.physics-paint-photo-peek` seat beside the reference ghost, pointer-events none, display-only — never the sheet, capture, export or flattened raster — inert without placements and during playback (`shouldDrawPhotoPeek`); per placement `resolvePhotoPeekPlacement` (zoom = width / projectWidth) + `drawReferencePlacementGraded` with the placement opacity and own grade through the shared decode-once cache. | ✓ VERIFIED | `view/aquarellePhotoPeek.ts` (new, 107 lines): `aquarellePhotoPeekHeld = signal(false)` (25), compare-then-write `setAquarellePhotoPeekHeld` (27-30), `shouldDrawPhotoPeek(held, isPlaying, eventCount)` (33), `photoPeekColorGrade` (`?? 0` defaults, 38), `resolvePhotoPeekPlacement` (61 — non-finite / non-positive guards; `zoom = width / event.projectWidth`; `resolveReferenceDrawPlacement(event.transform, ...)`), `planPhotoPeekDraws` (87 — script order, skips null image / dims / placement). `hooks/useAquarellePhotoPeek.ts` (new, 50 lines): one mount `useEffect(..., [])` whose first statement is `setAquarellePhotoPeekHeld(false)` (23); keydown arms only bare H (guards: `event.key.toLowerCase() !== 'h'`, meta / ctrl / alt / shift, repeat, `!isPhysicsPaintShortcutTarget(event.target)`); keyup 'h' releases; window blur releases; `visibilitychange` hidden releases (36); listeners registered capture on window keydown/keyup + window blur + document visibilitychange (38-41); cleanup removes all and releases (43-47). Executed in `useAquarellePhotoPeek.test.ts` (11 tests). `view/PhysicsPaintPhotoPeekLayer.tsx` (new, 61 lines): effect clears the canvas, reads `getAquarellePhotoEventsForFrame(props.currentFrame)` (43), returns unless `shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)` (44), plans through `planPhotoPeekDraws` with `physicPaintStore.getReferenceSourceBytes` → `getDecodedImage` (46-47; pending decode null → no draw; `physicPaintVersion` bump in deps re-fires), draws `drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade)` (50); deps `[currentFrame, isPlaying, width, height, aquarellePhotoPeekHeld.value, aquarelleStrokesRevision.value, physicPaintVersion.value]`; canvas `class="physics-paint-photo-peek" width height aria-hidden="true"` (59). Seat `PhysicsPaintStudioView.tsx` 427-434: after the `.physics-paint-reference-ghost` seat and before the reference transform handles, same canvas-bounds style, no mixBlendMode; CSS 9898-9909 `position: absolute; z-index: 5; overflow: hidden; pointer-events: none;` + `> canvas { display: block; width: 100%; height: 100%; }`. Studio: `useAquarellePhotoPeek()` (858) after `useAquarelleColorPicker()` (855); `photoPeek: programMonitorLayerId ? { currentFrame, isPlaying, width: canvasWidth, height: canvasHeight } : null` (12405). D-06 display-only absence pins in `PhysicsPaintStudio.test.ts` (compositor / flattened cache / preview renderer / export renderer). Tests pass: `aquarellePhotoPeek.test.ts` (10), `useAquarellePhotoPeek.test.ts` (11), `PhysicsPaintPhotoPeekLayer.test.ts` (5 source pins), `PhysicsPaintStudio.test.ts` mount + seat-ordering pins. |
| 5 | Visible cue: the Auto-color trigger carries the `is-photo-reveal` class suffix (sky #38bdf8 / hover #7dd3fc) and the reveal title while photo reveal is ON, with no new panel or modal; all UI copy is mixed case. | ✓ VERIFIED | `PhysicsPaintAutoColorButton.tsx` line 110: `` class={`physics-paint-icon-button physics-paint-auto-color-button${enabled ? ' is-on' : ''}${reveal ? ' is-photo-reveal' : ''}`} ``; line 116 reveal title `'Photo reveal on — press R or turn Auto-color on to paint again'` (mixed case); `physicsPaintStudio.css` 1661-1668 `.is-photo-reveal` `#38bdf8` / hover `#7dd3fc`, placed after the `.is-on` rules so the reveal cue wins while the auto-color pref stays ON. No new panel or modal in the diff. Tests pass: `PhysicsPaintAutoColorButton.test.ts` (cue class / reveal title / precedence). |
| 6 | Docs + gates: the three skill docs document the reveal mode, the peek overlay and the exclusivity + shortcuts; the full gate set is green; the photo-blend, blender, neutral-identity and watercolor-50 probe compares exit 0 with every baseline byte-identical; the SUMMARY lists the 10 SPEC live-UAT rows PENDING (automated verification is not live UAT). | ✓ VERIFIED (note below) | Docs: `.claude/skills/efx-studio-paint/SKILL.md` (Blend entry photo reveal mode paragraph), `.claude/skills/efx-paint-photo-placement/SKILL.md` (`## Photo reveal mode + hold-to-peek (quick 261227-qi8)` + gate line), `.claude/skills/efx-paint-auto-color/SKILL.md` (exclusivity + shortcut section + Seams row); the 5 SPEC keyword greps pass. Gates re-run by the verifier: `pnpm --dir packages/efx-watercolor run build` OK, `run check` OK, `exec vitest run` 77 files / 1929 passed | 8 skipped; `pnpm --dir app exec tsc --noEmit` exit 0; app vitest full run (JSON reporter): 11532 tests, 11426 passed, 9 failed ONLY in the two pre-existing untouched files (`src/lib/projectIoFailureDialog.test.ts` 1, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` 8; zero diff in `cbc7938d5..HEAD`); the 4 probe compares re-run by the verifier all PASS 12/12 fields equal; `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` empty. `261227-qi8-SUMMARY.md` lists the 10 SPEC acceptance rows PENDING (line 282 onward, "Live UAT — SPEC acceptance rows (all PENDING, artist sign-off)") — none marked done. **Note:** SUMMARY's "Gate results (Task 3 automated chain)" table (lines 242-252) still shows `_pending_` placeholders although its prose claims green — the table is stale; the verifier's own re-runs above are the gate evidence. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | session-only reveal signal + setter + toggle + Auto-color exclusivity + persist untouched | ✓ VERIFIED | line 70 signal; 72-80 setter/toggle; 54-60 exclusivity in `setAquarelleAutoColorEnabled`; 178-188 persist only `{ enabled, gridPx, source, resamplePx }` |
| `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts` | bare R toggle action, Shift+R unchanged | ✓ VERIFIED | `togglePhotoReveal?` (73); bare-key `r` branch (434-437); Shift+R chord (219) untouched |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | R/H help entries | ✓ VERIFIED | 54-55: `R` = `Toggle photo reveal`, `H` = `Hold to show photo` |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | reveal stroke routing helpers + snapshot uses them | ✓ VERIFIED | 863-882 `PHOTO_REVEAL_BLEND_PARAMS` / `aquarelleStrokeTool` / `aquarelleStrokeParams`; 1869 `const live = aquarelleStrokeParams()`; 1914 `tool: aquarelleStrokeTool()` |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | applyLiveConfig + handleVectorCommit share the helpers | ✓ VERIFIED | 407 `toEngineParams({ ...aquarelleStrokeParams(), size: ... })`; 422 `engine.setTool(engineToolForAquarelleTool(aquarelleStrokeTool()))`; 801 `tool: snap.tool` |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | `is-photo-reveal` cue + reveal title | ✓ VERIFIED | 110 class suffix; 116 reveal title (mixed case) |
| `app/src/components/physic-paint/view/aquarellePhotoPeek.ts` | peek pure module (new) | ✓ VERIFIED | 107 lines; `aquarellePhotoPeekHeld` (25), setter (27), `shouldDrawPhotoPeek` (33), `photoPeekColorGrade` (38), `resolvePhotoPeekPlacement` (61), `planPhotoPeekDraws` (87) |
| `app/src/components/physic-paint/hooks/useAquarellePhotoPeek.ts` | bare H hold hook (new) | ✓ VERIFIED | 50 lines; one mount effect, guards, keyup / blur / visibility hidden / unmount release |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx` | graded placement canvas layer (new) | ✓ VERIFIED | 61 lines; effect 43-50 (frame events, decision, decode-once cache, graded draw), canvas 59 |
| `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` | `photoPeek` prop + `.physics-paint-photo-peek` seat after the reference ghost | ✓ VERIFIED | prop 178; seat 427-434 (after the ghost seat, before the transform handles) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `handleTogglePhotoReveal`, `togglePhotoReveal` wiring, the two seam guards, `useAquarellePhotoPeek()`, `photoPeek` canvasStack member | ✓ VERIFIED | 855/858; 2876; 3020; 3076; 7709; 12405 |
| `app/src/components/physic-paint/physicsPaintStudio.css` | `is-photo-reveal` rules + peek seat CSS | ✓ VERIFIED | 1661-1668 (`#38bdf8` / hover `#7dd3fc`, after `.is-on`); 9898-9909 (`.physics-paint-photo-peek`, z-index 5, pointer-events none) |
| `.claude/skills/efx-studio-paint/SKILL.md` | docs reveal mode | ✓ VERIFIED | keywords + photo reveal mode paragraph in the Blend entry |
| `.claude/skills/efx-paint-photo-placement/SKILL.md` | docs peek overlay + reveal | ✓ VERIFIED | `## Photo reveal mode + hold-to-peek (quick 261227-qi8)` + gate line |
| `.claude/skills/efx-paint-auto-color/SKILL.md` | docs exclusivity + shortcut | ✓ VERIFIED | exclusivity section + Seams table row |
| `.planning/quick/261227-qi8-.../261227-qi8-SUMMARY.md` | SUMMARY with the 10 SPEC rows PENDING | ✓ VERIFIED (note) | on disk, untracked (orchestrator commits); 10 rows PENDING (line 282 onward); gate-results table still `_pending_` placeholders (stale — see Truth 6 note) |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `aquarellePhotoRevealEnabled.peek()` guards the two Auto-color seams; `setAquarelleAutoColorEnabled(true)` clears reveal before its early return; `toggleAquarellePhotoReveal` wired as `togglePhotoReveal` | WIRED | Guards at Studio 3020 / 3076; setter clear at aquarelleAutoColor 58; `togglePhotoReveal: handleTogglePhotoReveal` at Studio 7709 |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `aquarelleStrokeTool()` / `aquarelleStrokeParams()` feed `snapshotAquarelleRecord` and `applyLiveConfig`; `handleVectorCommit` records `tool: snap.tool` — live = recorded, every record path agrees | WIRED | Canvas layer 407, 422, 801; snapshot 1869, 1914; `buildAquarelleStrokePayload` reads `snap.tool` |
| `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.ts` | `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | bare r → `actions.togglePhotoReveal` → `handleTogglePhotoReveal` → `toggleAquarellePhotoReveal` (Shift+R stays `rebakeAquarelleScript`) | WIRED | keyboard 434-437 → actions literal 7709 → Studio 2876 → toggle 78-80 |
| `app/src/components/physic-paint/hooks/useAquarellePhotoPeek.ts` | `app/src/components/physic-paint/view/PhysicsPaintPhotoPeekLayer.tsx` | the hold hook writes `aquarellePhotoPeekHeld`; the layer's effect deps read `aquarellePhotoPeekHeld.value` + `aquarelleStrokesRevision.value` + `physicPaintVersion.value` and draw through `planPhotoPeekDraws` + `drawReferencePlacementGraded` | WIRED | hook 23-47 sets the signal; layer 43-50 reads it and the clocks; Studio mounts the hook (858) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` | `canvasStack` `photoPeek` member → `props.photoPeek` → the `.physics-paint-photo-peek` seat after `.physics-paint-reference-ghost`, above the composite, display-only (D-06) | WIRED | Studio 12405 → view prop 178 → seat 427-434; D-06 absence pins in `PhysicsPaintStudio.test.ts` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintPhotoPeekLayer.tsx` | frame photo events → decoded image + placement | `getAquarellePhotoEventsForFrame(props.currentFrame)` → `physicPaintStore.getReferenceSourceBytes` / `getDecodedImage` (decode-once cache) → `resolvePhotoPeekPlacement` → `drawReferencePlacementGraded` | Yes — real placement records + real decoded photo bytes; a pending decode returns null → no draw | ✓ FLOWING |
| `PhysicsPaintAutoColorButton.tsx` | `reveal = aquarellePhotoRevealEnabled.value` | session signal written by the R toggle / `setAquarelleAutoColorEnabled` | Yes — live state, no literal | ✓ FLOWING |
| `aquarelleRecordState.ts` routing | `aquarelleStrokeTool()` / `aquarelleStrokeParams()` | `aquarellePhotoRevealEnabled` + `aquarelleActiveTool` + `aquarelleParams` signals | Yes — live state | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Targeted phase test files (10) — reveal state/exclusivity, keyboard R, help R/H, record routing, lift-erase contract, button cue, Studio wiring/seams/mount/D-06, peek module, peek hook, peek layer pins | `pnpm --dir app exec vitest run` on the 10 phase test files | 10 files, 824 passed | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | OK (tsup ESM + DTS) | ✓ PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | OK (`tsc --noEmit`) | ✓ PASS |
| Package full suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 77 files, 1929 passed | 8 skipped | ✓ PASS |
| App full suite (single run, JSON) | `pnpm --dir app exec vitest run --reporter=json --outputFile=...` | 11532 tests, 11426 passed, 9 failed — failures ONLY in the two pre-existing untouched files `src/lib/projectIoFailureDialog.test.ts` (1) and `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8); zero diff in `cbc7938d5..HEAD` | ✓ PASS (pre-existing failures only) |
| Baselines check | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty (exit 0) | ✓ PASS |
| Skill doc keyword greps (5) | `grep -q` photo reveal mode / `aquarellePhotoRevealEnabled` / `PhysicsPaintPhotoPeekLayer` / `aquarellePhotoPeekHeld` / `aquarellePhotoRevealEnabled` across the 3 SKILL.md files | all match | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-blend | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-blend` | PASS — all 12 fields equal vs baseline (`RESULT: PASS — all 12 fields equal (photo-blend vs baseline)`) | ✓ PASS |
| blender | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` then `node .../compare.mjs blender` | PASS — all 12 fields equal vs baseline | ✓ PASS |
| neutral-identity | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `node .../compare.mjs neutral-identity` | PASS — all 12 fields equal vs baseline | ✓ PASS |
| watercolor-50 | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `node .../compare.mjs watercolor-50` | PASS — all 12 fields equal vs baseline | ✓ PASS |

Probe runs were executed by the verifier in this pass (headless Chrome WebGL2, 2026-12-27T19:44Z); afterwards `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` stayed empty.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| qi8-01 | Task 1 | reveal mode state + bare R shortcut + shortcuts help entry | ✓ SATISFIED | `aquarelleAutoColor.ts` 70-80; keyboard 434-437; help 54-55; tests `aquarelleAutoColor.test.ts`, `physicsPaintStudioKeyboard.test.ts`, `physicsPaintShortcutsHelp.test.ts` |
| qi8-02 | Task 1 | Auto-color exclusivity + persisted pref untouched | ✓ SATISFIED | `aquarelleAutoColor.ts` 58, 178-188; Studio 3020, 3076; tests `aquarelleAutoColor.test.ts`, `PhysicsPaintStudio.test.ts` |
| qi8-03 | Task 1 | reveal stroke routing live = record = vector commit (`handleVectorCommit tool: snap.tool`), zero payload, shipped Blend-over-photo law unchanged | ✓ SATISFIED | `aquarelleRecordState.ts` 863-882, 1869, 1914; Canvas layer 407, 422, 801; `packages/` zero diff; 4 probe compares PASS; baselines byte-identical |
| qi8-04 | Task 2 | hold-to-peek photo overlay + bare H hold hook | ✓ SATISFIED | `aquarellePhotoPeek.ts`; `useAquarellePhotoPeek.ts`; `PhysicsPaintPhotoPeekLayer.tsx`; seat in `PhysicsPaintStudioView.tsx`; Studio 858, 12405; tests 3 peek files + Studio mount pins |
| qi8-05 | Task 1 | visible mode cue + R/H shortcuts help entries | ✓ SATISFIED | `PhysicsPaintAutoColorButton.tsx` 110, 116; CSS 1661-1668; help 54-55; tests `PhysicsPaintAutoColorButton.test.ts`, `physicsPaintShortcutsHelp.test.ts` |
| qi8-06 | Task 3 | three skill docs | ✓ SATISFIED | 3 SKILL.md files changed in `395cb9cfd`; 5 keyword greps pass |
| qi8-07 | Task 3 | full gate set + probes unchanged + baselines byte-identical + SUMMARY with the 10 SPEC UAT rows PENDING | ✓ SATISFIED | This report's Behavioral Spot-Checks + Probe Execution (verifier re-runs); SUMMARY line 282 onward lists 10 rows PENDING (note: SUMMARY gate table stale `_pending_`) |

Quick task — no `REQUIREMENTS.md` phase mapping applies; requirement IDs come from the PLAN frontmatter (`qi8-01`..`qi8-07`). SPEC acceptance rows 1-10 are live UAT (human) — PENDING, listed under Human Verification Required.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | Debt-marker gate: `git diff cbc7938d5..HEAD` grep for `TBD` / `FIXME` / `XXX` | — | No added matches — clean |
| — | — | Skipped-test scan on the new/modified test files (`it.skip`, `describe.skip`, `test.skip`, `xit`, `xdescribe`, `xtest`) | — | No matches — clean |
| `.planning/quick/261227-qi8-.../261227-qi8-SUMMARY.md` | 242-252 | Gate results table rows still `_pending_` while prose claims green | ℹ️ Info | Documentation blemish only — SUMMARY is untracked and the orchestrator commits it in Step 8; fill the gate table (or re-run) before committing. Does not affect code or gate evidence (verifier re-ran the gates). |

### Human Verification Required

Live UAT per SPEC "Acceptance — live UAT (human)" (rows 1-10, all recorded PENDING in SUMMARY.md; automated verification is not live UAT — artist sign-off required):

#### 1. Reveal over a painted photo placement

**Test:** Photo placement on the frame; paint over it, then toggle photo reveal (R) and brush with the Medium response
**Expected:** the photo's colour comes back locally where the brush passes — the palette pigment is not deposited; the brush's relief / tip trace stays
**Why human:** live pen gesture over a placed photo on the canvas — the reveal look and the relief / tip feel are artist UAT (SPEC acceptance row 1).

#### 2. Toggle reveal off returns to paint mode

**Test:** Toggle photo reveal off (R again)
**Expected:** back to paint mode as before — the brush lays pigment again (Auto-color as it was)
**Why human:** live paint-mode restoration on the canvas (SPEC acceptance row 2).

#### 3. Auto-color ON clears reveal

**Test:** While in photo reveal, switch Auto-color ON (the Auto-color button / menu)
**Expected:** back to paint mode — photo reveal is off
**Why human:** live button / menu interaction and the visible mode cue (SPEC acceptance row 3).

#### 4. Reveal over blank / away from the photo

**Test:** Photo reveal over blank paper (no photo pixel) / far from the photo
**Expected:** nothing is deposited — blank stays blank
**Why human:** live canvas content under the pointer (SPEC acceptance row 4).

#### 5. Reveal on a frame without a photo placement

**Test:** Photo reveal on a frame without a photo placement
**Expected:** the shipped Blend behaviour (no crash, no special case)
**Why human:** live run on a frame with no placement (SPEC acceptance row 5).

#### 6. Reveal replay — live = committed

**Test:** Undo / redo, leave-reopen, Play Script bake
**Expected:** the reveal stroke replays identically — live = committed
**Why human:** end-to-end live-vs-committed visual replay in the app (probe digests already prove the engine-level parity) (SPEC acceptance row 6).

#### 7. Hold H shows the placement

**Test:** Hold the peek shortcut (H)
**Expected:** the frame's photo placement appears above the canvas (over the paint); release → it disappears
**Why human:** live key hold and the overlay appearance (SPEC acceptance row 7).

#### 8. Peek inert without placement / during playback

**Test:** Peek on a frame without a photo placement / during playback
**Expected:** nothing shows
**Why human:** live frames with no placement and during playback (SPEC acceptance row 8).

#### 9. Peek released on focus / visibility loss

**Test:** Hold the peek key, then window loses focus / the document is hidden
**Expected:** the overlay is released — never stuck
**Why human:** real window focus loss / tab hide in the app (SPEC acceptance row 9).

#### 10. Mode OFF afterwards — existing behaviour unchanged

**Test:** Mode OFF afterwards, another stroke / tool
**Expected:** unchanged — every existing record and baseline byte-identical
**Why human:** live regression session after reveal use (SPEC acceptance row 10).

### Gaps Summary

No gaps. All 6 must-have truths are VERIFIED against the codebase (not SUMMARY claims), all 16 artifacts pass existence / substance / wiring checks, all 5 key links are WIRED, the data-flow trace on the peek layer and the cue shows real sources (no static fallback), the 4 probe compares (photo-blend, blender, neutral-identity, watercolor-50) were re-run by the verifier and exit 0 with all 12 compared fields equal and baselines byte-identical, the package build / check / suite are green (77 files, 1929 passed), app tsc is clean, the app suite's only failures are the two allow-listed pre-existing untouched files, and the 3 skill docs carry the documented keywords. No debt markers, no skipped tests. The 10 SPEC acceptance rows remain PENDING as live UAT — the artist's live verification is the only outstanding item, which drives `human_needed`. One informational blemish: `261227-qi8-SUMMARY.md`'s "Gate results (Task 3 automated chain)" table (lines 242-252) still shows `_pending_` placeholders while its prose claims green; SUMMARY is untracked on disk (the orchestrator commits it in Step 8) — fill the table before committing. Also noted: SUMMARY.md is untracked in git (`??`).

---

_Verified: 2026-12-27T19:45:52Z_
_Verifier: Claude (gsd-verifier)_
