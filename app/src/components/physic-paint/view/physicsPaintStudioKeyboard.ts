import type { AquarelleTool } from '@efxlab/efx-watercolor/payload';
import type { PhysicsPaintWorkflowStripFrameMarker } from './PhysicsPaintWorkflowStrip';
import { RAIL_TARGET_SELECTOR } from './physicsPaintRailKeyboardNavigation';

export interface PhysicsPaintStudioKeyboardState {
  currentFrame: number;
  isPlaying: boolean;
  mutationLocked: boolean;
  /** True when a real key is in the primary selection (43.4 defect 9 gate). */
  hasSelectedRotoKey: boolean;
  /** 49-06 UAT: true while a Bg clip rail is the primary selection — a
   *  selection-driven Delete/Backspace then owns that clip (timeline delete
   *  for Bg rails, mirrored by the selected-rail trash button). */
  hasSelectedBackgroundClip?: boolean;
  /** 261008-ryq: true while a sound clip is the current selection — a
   *  selection-driven Delete/Backspace then removes it ONE-SHOT (no arm;
   *  visible Remove buttons keep the two-step arm). */
  hasSelectedSoundClip?: boolean;
  /** True while the toolbox popover is open (role="dialog" aria-modal="false"). */
  toolboxPopoverOpen?: boolean;
  /**
   * Evaluated at keypress time — the live sheet must hold standing water for
   * the W tool (261029-lel). A function, never a captured boolean: the state
   * literal is rebuilt per Studio render and a peeked value would be stale.
   */
  canSelectWater?: () => boolean;
}

export interface PhysicsPaintStudioKeyboardActions {
  navigateRotoFrame: (frame: number) => void;
  toggleOnion: () => void;
  adjustOnionCount: (delta: -1 | 1) => void;
  toggleRotoPlayback: () => void;
  toggleShortcuts: () => void;
  undo: () => void;
  redo: () => void;
  /** 47-03 Task 2: add a Paint track (Cmd/Ctrl+Shift+N). No trackId — the
   *  store makes the new track active (TML-02). */
  addTrack?: () => void;
  /** 47-03 Task 2: duplicate the ACTIVE Paint track (Cmd/Ctrl+Shift+D). */
  duplicateTrack?: () => void;
  copyRotoKey?: () => void;
  cutRotoKey?: () => void;
  pasteRotoKey?: () => void;
  /** quick-261004-hwa: Photoshop X — swap foreground/background swatch. */
  swapFgBg?: () => void;
  /** Bare N / B / W / E / P: pick a painting tool and leave Select mode.
   *  N is the Watercolor paint tool (the payload union's fifth member); the
   *  Water dry-sheet gate still applies to W only. */
  selectAquarelleTool?: (tool: AquarelleTool) => void;
  /** Bare A: toggle the Move/Edit (Select) surface; leaving resumes the
   *  previous paint tool, which the surface never replaced. (Shift+A still
   *  selects all.) */
  toggleAquarelleSelect?: () => void;
  /** Shift+A: enter Move/Edit when needed, select every stroke the live filter
   *  lists, and deselect all when the whole list is already selected. */
  toggleSelectAllAquarelleStrokes?: () => void;
  /** Bare Tab: cycle Paint → Eraser → All while Move/Edit is on. Returns true
   *  ONLY when Move/Edit consumed the key, so focus navigation survives
   *  everywhere else. */
  cycleAquarelleSelectFilter?: () => boolean;
  /** Bare F: flash-dry the sheet (the rail's Dry action). */
  dryAquarelleSheet?: () => void;
  /** Bare S: toggle Script recording (strokes into the key script) against
   *  Pixel painting (raster only) — the top-bar pulse-dot switch. */
  toggleAquarelleScriptRecording?: () => void;
  /** Bare C: clear the current Roto frame (the rail's Trash action). */
  clearAquarelleFrame?: () => void;
  /** 261029-lsr: Shift+R — reset the sheet and replay the frame's script. */
  rebakeAquarelleScript?: () => void;
  /** Bare R: cycle the paint colour mode — normal colour -> Auto-color ->
   *  photo reveal -> Photo spray -> normal colour (261230-7c0 UAT round 1).
   *  Shift+R stays the rebake hatch. */
  cycleColorMode?: () => void;
  /** Bare D: reset the swatch to a black foreground and white background. */
  resetFgBg?: () => void;
  /** Bare I: latch/unlatch the color picker (261030-cnq). */
  toggleAquarellePicker?: () => void;
  /** 61-08 (D-05): bare V latches/unlatches the vector pen — a host tool, no
   *  dry-sheet gate. Cmd/Ctrl+V stays paste (the chord branch owns it). */
  toggleVectorPen?: () => void;
  deleteRotoKey?: () => void;
  /** 49-06 UAT: delete the selected Background clip (timeline Delete/Backspace). */
  deleteBackgroundClip?: () => void;
  /** 261008-ryq: one-shot removal of the SELECTED sound clip (keyboard path —
   *  the modal-open path handles its own key inside the dialog). */
  removeSelectedSound?: () => void;
  /** 261022-pim: Delete/Backspace with a watercolor stroke selected in select
   *  mode deletes that stroke from the script. Returns true only when it
   *  consumed the key (select mode + a selection); otherwise the existing
   *  key/clip branches keep owning Delete/Backspace. */
  deleteSelectedAquarelleStroke?: () => boolean;
  selectAllRotoKeys?: () => void;
  collapseRotoSelection?: () => void;
  /** Dismiss the toolbox popover; handled on Escape before collapseRotoSelection
   *  so one Escape closes at most one layer (Pitfall 2). */
  closeToolboxPopover?: () => void;
  /** 43.4 defect 9: with a real key selected, jump to the adjacent REAL KEY
   *  frame (never generated/interpolated/empty); no wrap at the first/last. */
  selectAdjacentRotoKey?: (direction: -1 | 1) => void;
  /** 43.5-05: disarm the armed Push tool. Returns true ONLY when a tool was
   *  actually armed, so the Escape layer consumes at most one layer (Pitfall 2).
   *  Select All also disarms via this action (D-20). No Push key binding
   *  exists — activation is toolbar-only (D-10). */
  disarmPushTool?: () => boolean;
  /** 43.6-06: disarm the armed Solo arm. Returns true ONLY when solo was
   *  actually armed, so the Escape layer consumes at most one layer (D-04) —
   *  the solo layer sits between the push disarm layer and selection collapse.
   *  No Solo key binding exists — activation is toolbar-only. */
  disarmSolo?: () => boolean;
  /** 50-05 (Task 3, D-13): re-lock the reference transform. Returns true ONLY
   *  when the transform was actually unlocked (reference-transform mode), so
   *  the Escape layer consumes at most one layer (Pitfall 2). */
  relockReferenceTransform?: () => boolean;
  /** 260922-rd4: re-lock the BACKGROUND transform. Returns true ONLY when the
   *  background transform was actually unlocked — chained AFTER the reference
   *  relock so one Escape still consumes at most one layer (Pitfall 2). */
  relockBackgroundTransform?: () => boolean;
}

export function isPhysicsPaintShortcutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true;
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') return false;
  if (target.isContentEditable) return false;
  return !Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function isPhysicsPaintRotoDeleteTarget(target: EventTarget | null): boolean {
  if (!isPhysicsPaintShortcutTarget(target)) return false;
  if (!(target instanceof Element)) return true;
  // 43.5-02 (Pitfall 1): only a real modal suspends Delete/Backspace. The toolbox
  // popover is role="dialog" aria-modal="false", so it must NOT suspend routing.
  if (target.ownerDocument.querySelector('[aria-modal="true"]')) return false;
  if (target.closest('.physics-paint-roto-cell.current')) return true;
  // A selected Key Rail or Motion/Static Rail button is a valid delete target:
  // the selection-scope classifier (classifyRotoDeleteTarget) decides the
  // exact scope (43.4 defect 5). Unselected rail buttons stay protected so
  // Delete/Backspace never fires while a plain rail button merely has focus.
  if (target.closest('.physics-paint-key-rail-target.selected, .physics-paint-loop-clip-rail-target.selected')) return true;
  return !Boolean(target.closest([
    'button',
    'a[href]',
    'area[href]',
    '[role="button"]',
    '[role="checkbox"]',
    '[role="combobox"]',
    '[role="link"]',
    '[role="listbox"]',
    '[role="menuitem"]',
    '[role="menuitemcheckbox"]',
    '[role="menuitemradio"]',
    '[role="option"]',
    '[role="radio"]',
    '[role="searchbox"]',
    '[role="slider"]',
    '[role="spinbutton"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="textbox"]',
    '[role="treeitem"]',
  ].join(', ')));
}

export function dispatchPhysicsPaintStudioKeyDown(
  event: KeyboardEvent,
  state: PhysicsPaintStudioKeyboardState,
  actions: PhysicsPaintStudioKeyboardActions,
  savedRotoFrames: PhysicsPaintWorkflowStripFrameMarker[],
): void {
  if (!isPhysicsPaintShortcutTarget(event.target)) return;
  const key = event.key.toLowerCase();
  const meta = event.metaKey || event.ctrlKey;

  if (meta && event.shiftKey && key === 'z') {
    event.preventDefault();
    if (state.mutationLocked) return;
    actions.redo();
    return;
  }
  if (event.ctrlKey && key === 'y') {
    event.preventDefault();
    if (state.mutationLocked) return;
    actions.redo();
    return;
  }
  if (meta && key === 'z') {
    event.preventDefault();
    if (state.mutationLocked) return;
    actions.undo();
    return;
  }
  // 47-03 Task 2 (TML-02, Pitfall m4): guarded track CRUD shortcuts — always
  // the active track, inside the isPhysicsPaintShortcutTarget guard, skipped
  // while mutations are locked, and preventDefault only when they actually
  // fire. Delete/Backspace never bind track deletion (D-17) — the roto
  // delete flow owns those keys below.
  if (meta && event.shiftKey && key === 'n') {
    if (state.mutationLocked) return;
    event.preventDefault();
    actions.addTrack?.();
    return;
  }
  if (meta && event.shiftKey && key === 'd') {
    if (state.mutationLocked) return;
    event.preventDefault();
    actions.duplicateTrack?.();
    return;
  }
  if (meta && !event.shiftKey && !event.altKey && !event.repeat && (key === 'c' || key === 'x' || key === 'v')) {
    const action = key === 'c' ? actions.copyRotoKey : key === 'x' ? actions.cutRotoKey : actions.pasteRotoKey;
    if (!action) return;
    event.preventDefault();
    if (state.mutationLocked) return;
    action();
    return;
  }
  // 261029-lsr: Shift+R — the force-re-render escape hatch. Bare Shift (no mod)
  // so it cannot collide with the tool letters, which never fire with Shift.
  if (!meta && !event.altKey && event.shiftKey && !event.repeat && key === 'r' && actions.rebakeAquarelleScript) {
    if (state.mutationLocked) return;
    event.preventDefault();
    actions.rebakeAquarelleScript();
    return;
  }
  // Shift+A: the Move/Edit select-all switch — enter the surface when needed,
  // then select/deselect the whole visible stroke set. Selection is display
  // state, so the mutation lock does not apply.
  if (!meta && !event.altKey && event.shiftKey && !event.repeat && key === 'a' && actions.toggleSelectAllAquarelleStrokes) {
    event.preventDefault();
    actions.toggleSelectAllAquarelleStrokes();
    return;
  }
  if (event.key === '?' || (event.shiftKey && event.key === '/')) {
    event.preventDefault();
    actions.toggleShortcuts();
    return;
  }
  // 261022-pim: a watercolor stroke selected in select mode owns Delete/
  // Backspace. Meta is allowed because holding Cmd is itself a select-mode
  // arm; the action returns false outside select mode or with no selection,
  // so the existing key/clip branches below keep owning the key everywhere
  // else. Never while a real modal is open (same document-wide guard).
  if (
    (event.key === 'Backspace' || event.key === 'Delete')
    && !event.repeat
    && !event.ctrlKey
    && !event.altKey
    && !event.shiftKey
    && actions.deleteSelectedAquarelleStroke
    && !(event.target instanceof Element && event.target.ownerDocument.querySelector('[aria-modal="true"]'))
    && actions.deleteSelectedAquarelleStroke()
  ) {
    event.preventDefault();
    return;
  }
  if (
    (event.key === 'Backspace' || event.key === 'Delete')
    && !event.repeat
    && !event.metaKey
    && !event.ctrlKey
    && !event.altKey
    && !event.shiftKey
  ) {
    // 49-06 UAT: a SELECTED Bg clip owns Delete/Backspace. The deletion is
    // selection-driven (the rail click owns selection; the key never needs the
    // rail to hold focus), so it fires from the strip body or a selected rail
    // — but never while a real modal is open (the roto-side modal guard) nor
    // while typing in a field (isPhysicsPaintShortcutTarget at the top).
    if (state.hasSelectedBackgroundClip && actions.deleteBackgroundClip) {
      // Same modal guard as the roto-side path (Pitfall 1): the KEY lives
      // anywhere, so the check is document-wide, not focus-scoped.
      if (event.target instanceof Element && event.target.ownerDocument.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      if (state.mutationLocked) return;
      actions.deleteBackgroundClip();
      return;
    }
    // 261008-ryq: a SELECTED sound clip owns Delete/Backspace NEXT (Bg first
    // wins when both are selected) — one-shot removal, same shape as the Bg
    // branch: document-wide real-modal guard, preventDefault only when it
    // fires, mutationLocked stops before the mutation.
    if (state.hasSelectedSoundClip && actions.removeSelectedSound) {
      if (event.target instanceof Element && event.target.ownerDocument.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      if (state.mutationLocked) return;
      actions.removeSelectedSound();
      return;
    }
    if (!actions.deleteRotoKey || !isPhysicsPaintRotoDeleteTarget(event.target)) return;
    event.preventDefault();
    if (state.mutationLocked) return;
    actions.deleteRotoKey();
    return;
  }

  if (meta && !event.shiftKey && !event.altKey && key === 'a') {
    // Select All (D-03): strip-focus scoped so LOG text selection keeps its
    // native select-all (Pitfall 5); blocked while mutations are locked. An
    // armed Push tool is any-other-toolbar-action disarmed here (D-20); it
    // stays armed only when the Select All itself was blocked (locked / not a
    // strip target) — a blocked action never disarms.
    if (!actions.selectAllRotoKeys || state.mutationLocked) return;
    if (!(event.target instanceof Element) || event.target.closest('.physics-paint-workflow-strip') === null) return;
    event.preventDefault();
    actions.disarmPushTool?.();
    actions.selectAllRotoKeys();
    return;
  }

  if (
    event.key === 'Escape'
    && !event.repeat
    && !event.metaKey
    && !event.ctrlKey
    && !event.altKey
    && !event.shiftKey
  ) {
    // Escape layering (Pitfall 2): popover dismiss before collapseRotoSelection —
    // one Escape handles at most one layer. No new window-level or capture-phase
    // listener — the drag session's existing capture listener already wins during
    // gestures via stopImmediatePropagation, so drag-cancel keeps precedence
    // (Pitfall 4); the toolbox popover registers its own capture listener only
    // while open, so the ordering here never competes with a live drag.
    if (state.toolboxPopoverOpen && actions.closeToolboxPopover) {
      event.preventDefault();
      actions.closeToolboxPopover();
      return;
    }
    // Armed Push disarm layer (43.5-05, D-06): consumes the Escape only when a
    // tool was actually armed — and never also collapses the selection
    // (Pitfall 2). One Escape handles at most one layer.
    if (actions.disarmPushTool?.()) {
      event.preventDefault();
      return;
    }
    // Armed Solo disarm layer (43.6-06, D-04): consumes the Escape only when
    // solo was actually armed — between the push disarm layer and selection
    // collapse. One Escape handles at most one layer.
    if (actions.disarmSolo?.()) {
      event.preventDefault();
      return;
    }
    // 50-05 (Task 3, D-13): reference-transform re-lock layer — consumes the
    // Escape only when the transform was actually unlocked (reference-transform
    // mode). One Escape handles at most one layer (Pitfall 2).
    if (actions.relockReferenceTransform?.()) {
      event.preventDefault();
      return;
    }
    // 260922-rd4: background-transform re-lock — immediately AFTER the
    // reference relock; consumes the Escape only when the background was
    // actually unlocked (one Escape, one layer).
    if (actions.relockBackgroundTransform?.()) {
      event.preventDefault();
      return;
    }
    if (!actions.collapseRotoSelection) return;
    event.preventDefault();
    actions.collapseRotoSelection();
    return;
  }

  // Bare tool keys: N / B / W / M / E pick a painting tool and leave Select
  // mode (N is the Watercolor tool, M is the Blender — quick 261225-hvk — and
  // bare P is free: it consumes nothing), A toggles the
  // Move/Edit surface (leaving resumes the previous paint tool), Tab cycles
  // its stroke filter Paint → Eraser → All while Move/Edit is on; F
  // flash-dries, S toggles Script/Pixel recording, C clears the frame, D
  // resets the swatch, I latches/unlatches the color picker, R cycles the
  // paint colour mode — normal colour -> Auto-color -> photo reveal ->
  // Photo spray (Shift+R above stays the rebake hatch). H is the
  // hold-to-peek hook (quick 261227-qi8), not a dispatcher key.
  // Modifier chords (Cmd+A select-all, Cmd+Shift+D duplicate track, …) are
  // owned by the branches above, so these fire only on a bare keypress.
  if (!meta && !event.altKey && !event.shiftKey && !event.repeat) {
      if (event.key === 'Tab' && actions.cycleAquarelleSelectFilter) {
        // preventDefault only when Move/Edit consumes it — everywhere else Tab
        // keeps its native focus navigation.
        if (!actions.cycleAquarelleSelectFilter()) return;
        event.preventDefault();
        return;
      }
      if ((key === 'n' || key === 'b' || key === 'w' || key === 'e' || key === 'm') && actions.selectAquarelleTool) {
        event.preventDefault();
        // 261029-lel: W is a silent no-op while the live sheet is dry (the key
        // is still consumed). N / B / M / E never consult the gate.
        if (key === 'w' && state.canSelectWater && !state.canSelectWater()) return;
        actions.selectAquarelleTool(
          key === 'n' ? 'watercolor' : key === 'b' ? 'brush' : key === 'w' ? 'water' : key === 'm' ? 'blender' : 'lift',
        );
        return;
      }
      if (key === 'i' && actions.toggleAquarellePicker) {
        event.preventDefault();
        actions.toggleAquarellePicker();
        return;
      }
      // 61-08 (D-05): bare V latches the vector pen. No `canSelectWater` probe
      // — the pen is a host tool with no dry-sheet dependency, and the chord
      // branch above already owns Cmd/Ctrl+V as paste.
      if (key === 'v' && actions.toggleVectorPen) {
        event.preventDefault();
        actions.toggleVectorPen();
        return;
      }
      // Bare A toggles Move/Edit (Watercolor is bare N). Shift+A (select all)
      // is owned by the chord branch above.
      if (key === 'a' && actions.toggleAquarelleSelect) {
        event.preventDefault();
        actions.toggleAquarelleSelect();
        return;
      }
      if (key === 'f' && actions.dryAquarelleSheet) {
        event.preventDefault();
        actions.dryAquarelleSheet();
        return;
      }
      if (key === 's' && actions.toggleAquarelleScriptRecording) {
        event.preventDefault();
        actions.toggleAquarelleScriptRecording();
        return;
      }
      if (key === 'c' && actions.clearAquarelleFrame) {
        event.preventDefault();
        actions.clearAquarelleFrame();
        return;
      }
      if (key === 'd' && actions.resetFgBg) {
        event.preventDefault();
        actions.resetFgBg();
        return;
      }
      // 261230-7c0 UAT round 1: bare R cycles the paint colour mode — normal
      // colour -> Auto-color -> photo reveal -> Photo spray. Shift+R (the
      // chord branch above) stays the rebake hatch.
      if (key === 'r' && actions.cycleColorMode) {
        event.preventDefault();
        actions.cycleColorMode();
        return;
      }
    }
    // 261113-o26 follow-up: Shift+Space is the canvas-pan arm (the viewport
    // consumes it in a window capture listener); it must never also toggle
    // playback. Bare Space keeps the binding.
    if (event.key === ' ' && !event.shiftKey) {
      event.preventDefault();
      actions.toggleRotoPlayback();
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      // 43.4 defect 9: a focused rail target owns its Arrow/Tab cycling in the
      // shared roving rail group, so frame navigation never starts from a rail
      // (belt-and-suspenders behind the rail handler's stopPropagation).
      if (event.target instanceof Element && event.target.closest(RAIL_TARGET_SELECTOR)) return;
      if (!event.shiftKey && state.hasSelectedRotoKey && actions.selectAdjacentRotoKey) {
        // Selection-gated real-key cycling on plain arrows: the landing frame
        // becomes the new selection/focus through navigation, so repeated
        // presses chain across every real key in canonical order. Shift+Arrow
        // keeps its validated saved-frame jump below.
        actions.selectAdjacentRotoKey(direction);
        return;
      }
      const nextFrame = event.shiftKey
        ? findAdjacentSavedFrame(savedRotoFrames, state.currentFrame, direction)
        : Math.max(0, state.currentFrame + direction);
      if (nextFrame !== null) actions.navigateRotoFrame(nextFrame);
      return;
    }
    if (key === 'g') {
      event.preventDefault();
      actions.navigateRotoFrame(state.currentFrame);
      return;
    }
    if (key === 'o') {
      event.preventDefault();
      actions.toggleOnion();
      return;
    }
    if (key === 'x' && actions.swapFgBg) {
      event.preventDefault();
      actions.swapFgBg();
      return;
    }
    if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      actions.adjustOnionCount(event.key === ']' ? 1 : -1);
      return;
    }
}

export function findAdjacentRealKeyFrame(
  realKeyFrames: readonly number[],
  currentFrame: number,
  direction: -1 | 1,
): number | null {
  if (direction < 0) {
    for (let index = realKeyFrames.length - 1; index >= 0; index -= 1) {
      const frame = realKeyFrames[index]!;
      if (frame < currentFrame) return frame;
    }
    return null;
  }
  for (const frame of realKeyFrames) {
    if (frame > currentFrame) return frame;
  }
  return null;
}

function findAdjacentSavedFrame(markers: PhysicsPaintWorkflowStripFrameMarker[], currentFrame: number, direction: -1 | 1): number | null {
  const sorted = markers.filter((marker) => marker.saved !== false).map((marker) => marker.frame).sort((a, b) => a - b);
  if (direction < 0) return [...sorted].reverse().find((frame) => frame < currentFrame) ?? null;
  return sorted.find((frame) => frame > currentFrame) ?? null;
}
