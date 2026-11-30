import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  derivePhysicPaintRotoLoopRanges,
  resolvePhysicPaintRotoLoopFrame,
} from '../roto/physicsPaintRotoPhysicalResolver';
import { resolveRotoVisibleFrameResolutions } from '../roto/rotoTimelineSelectors';
import {
  projectPhysicsPaintGroupProductReason,
  projectPhysicsPaintLoopClipGeometry,
  projectPhysicsPaintLoopClipPresentation,
} from './physicsPaintLoopClipPresentation';
import { buildRotoDeleteScopeLabel, type RotoDeleteTarget } from '../hooks/useRotoTimelineActions';
import * as stripModule from './PhysicsPaintWorkflowStrip';
import {
  resolveRailIdentityForSelectedKey,
  resolveReorderInsertionIndex,
  resolveTrackRowLayout,
} from './PhysicsPaintWorkflowStrip';

const sourcePath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintWorkflowStrip.tsx');
const legacyLanePath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintLoopClipLane.tsx');
const source = () => readFileSync(sourcePath, 'utf8');
const cssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css');
const css = () => readFileSync(cssPath, 'utf8');
const timelineActionsPath = resolve(dirname(fileURLToPath(import.meta.url)), '../hooks/useRotoTimelineActions.ts');
const timelineActionsSource = () => readFileSync(timelineActionsPath, 'utf8');
const armedToolPath = resolve(dirname(fileURLToPath(import.meta.url)), './physicsPaintPushArmedTool.ts');
const armedToolSource = () => readFileSync(armedToolPath, 'utf8');
const studioSourcePath = resolve(dirname(fileURLToPath(import.meta.url)), '../PhysicsPaintStudio.tsx');
const studioSource = () => readFileSync(studioSourcePath, 'utf8');

function getRotoMapBlock(code: string): string {
  const mapStart = code.indexOf('{frameCells.map(frame =>');
  return code.slice(mapStart, code.indexOf('physics-paint-roto-key-utilities', mapStart));
}
function getWorkflowStripPropsInterface(code: string): string {
  return code.slice(code.indexOf('export interface PhysicsPaintWorkflowStripProps'), code.indexOf('const RULER_STEP'));
}
function getStaticChromePropsInterface(code: string): string {
  return code.slice(code.indexOf('interface PhysicsPaintWorkflowStaticChromeProps'), code.indexOf('function PhysicsPaintWorkflowStaticChromeImpl'));
}
function getActionRowBlock(code: string): string {
  // Anchored at the action-row band (not the tools group) so the block spans
  // all three Gap F groups: identity → tools → key spacing (36.15-10).
  const rowStart = code.indexOf('class="physics-paint-roto-action-row"');
  const rowEnd = code.indexOf('physics-paint-timeline-scrollbar', rowStart);
  return code.slice(rowStart, rowEnd === -1 ? code.length : rowEnd);
}
function getActionAriaLabelToken(ariaLabel: string): string {
  if (ariaLabel === 'Insert key before') return 'aria-label={insertRotoKeyDescription}';
  if (ariaLabel === 'Delete Frame') return 'aria-label={deleteRotoScopeLabel}';
  // Quick 261124-gfy: the clipboard actions render a mode-derived kind
  // ('<Action> key' raster / '<Action> script' script) through one helper.
  const clipboardAction = ariaLabel.endsWith(' key') ? ariaLabel.slice(0, -' key'.length) : '';
  if (['Duplicate', 'Copy', 'Paste', 'Cut'].includes(clipboardAction)) {
    return `aria-label={clipboardActionLabel('${clipboardAction}')}`;
  }
  return `aria-label="${ariaLabel}"`;
}
function getButtonBlock(code: string, ariaLabel: string): string {
  const labelIndex = code.indexOf(getActionAriaLabelToken(ariaLabel));
  if (labelIndex === -1) return '';
  const start = code.lastIndexOf('<button', labelIndex);
  const end = code.indexOf('</button>', labelIndex) + '</button>'.length;
  return code.slice(start, end);
}
function getMatchingDivEnd(code: string, start: number): number {
  const tag = /<div\b|<\/div>/g;
  tag.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tag.exec(code)) !== null) {
    depth += match[0] === '</div>' ? -1 : 1;
    if (depth === 0) return tag.lastIndex;
  }
  return -1;
}
function countOccurrences(code: string, literal: string): number {
  return code.split(literal).length - 1;
}

describe('Delete scope copy', () => {
  const groupTarget = (
    mode: 'progressive' | 'static',
  ): Extract<RotoDeleteTarget, { kind: 'group' }> => ({
    kind: 'group',
    groupId: `${mode}-rail`,
    appFrame: 10,
    mode,
    phaseOrigin: 10,
    onlyOccurrence: false,
  });

  it('maps physical, Motion Rail, and Static Rail selection to one exact live scope', () => {
    expect(buildRotoDeleteScopeLabel({ kind: 'ordinary-key', keyId: 'frame-key' })).toBe('Delete Frame');
    expect(buildRotoDeleteScopeLabel(groupTarget('progressive'), 'Walk Cycle')).toBe(
      'Delete Motion Rail — Walk Cycle',
    );
    expect(buildRotoDeleteScopeLabel(groupTarget('static'), 'Held Pose')).toBe(
      'Delete Static Rail — Held Pose',
    );
    // 261031-vbo: a merged Standard Rail keeps its stored mode; classification wins.
    expect(buildRotoDeleteScopeLabel(groupTarget('static'), 'Merged', 'standard')).toBe(
      'Delete Standard Rail — Merged',
    );
    expect(buildRotoDeleteScopeLabel(groupTarget('progressive'), null, 'standard')).toBe(
      'Delete Standard Rail — Standard Rail at F10',
    );
  });

  it('maps multiple-key and single-key Key Rails with bounded frame/count copy', () => {
    expect(buildRotoDeleteScopeLabel({
      kind: 'key-rail',
      firstKeyId: 'rail-a',
      keyIds: ['rail-a', 'rail-b', 'rail-c'],
      firstKeyFrame: 2,
      lastKeyFrame: 8,
    })).toBe('Delete Key Rail — frames 2–8, 3 keys.');
    expect(buildRotoDeleteScopeLabel({
      kind: 'key-rail',
      firstKeyId: 'only-rail',
      keyIds: ['only-rail'],
      firstKeyFrame: 4,
      lastKeyFrame: 4,
    })).toBe('Delete Key Rail — frame 4, 1 key.');
  });
});

const ROW_ICON_ACTIONS: ReadonlyArray<{ label: string; guard: string; handler: string }> = [
  { label: 'Add key', guard: 'canAddRotoKey', handler: 'props.onAddRotoKey?.()' },
  { label: 'Create rail', guard: 'canCreateRail', handler: 'props.onCreateRotoKeyRail?.()' },
  { label: 'Insert key before', guard: 'canInsertRotoKey', handler: 'props.onInsertRotoFrame?.()' },
  { label: 'Delete Frame', guard: 'canDeleteRotoKey', handler: 'props.onDeleteRotoFrame?.()' },
  { label: 'Duplicate key', guard: 'canDuplicateRotoKey', handler: 'props.onDuplicateRotoKey?.()' },
  // Quick 261124-gfy: Copy/Paste/Cut guard on the mode-effective constants.
  { label: 'Copy key', guard: 'canCopyRotoAction', handler: 'props.onCopyRotoFrame?.()' },
  { label: 'Paste key', guard: 'canPasteRotoAction', handler: 'props.onPasteRotoFrame?.()' },
  { label: 'Cut key', guard: 'canCutRotoAction', handler: 'props.onCutRotoFrame?.()' },
  { label: 'Split Key Rail', guard: 'canScissorRotoKey', handler: 'props.onScissorKeyRail?.()' },
];

describe('PhysicsPaintWorkflowStrip source contract', () => {
  it('renders an optional supplied workflow label with a non-ordinal fallback', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('workflowLabel?: string');
    expect(code).toContain("{props.workflowLabel ?? 'PPaint'}");
    expect(code).not.toContain('PPaint #1');
  });

  it('keeps the Roto-only timeline and removes separate Play save controls', () => {
    const code = source();
    expect(code).toContain('physics-paint-roto-cell');
    expect(code).not.toContain('Render play');
    expect(code).not.toContain('onSavePlay');
    expect(code).not.toContain('getPhysicsPaintSourceLabel');
  });

  it('removes manual Roto save, pending, saving, and retry UI', () => {
    const code = source();
    for (const obsolete of ['Save current', 'Save pending', 'onSaveRotoFrame', 'onSavePendingRotoFrames', 'pendingRotoFrames', 'rotoSavingFrame', 'rotoSaveInFlight', 'Unsaved', 'Saving frame']) expect(code).not.toContain(obsolete);
  });

  it('routes visible Delete through the shared activation callback without inferring Group ownership', () => {
    const block = getButtonBlock(getActionRowBlock(source()), 'Delete Frame');
    expect(countOccurrences(block, 'props.onDeleteRotoFrame?.()')).toBe(1);
    for (const forbidden of ['loopId', 'visibleRanges', 'group-choice', 'classifyRotoDeleteTarget']) {
      expect(block).not.toContain(forbidden);
    }
  });

  it('260827-s52: onNavigateToSyncedFrame is the ONLY navigation port the ruler seek path uses', () => {
    // Region-scoped to the rulerScrub hook instantiation: the ruler gesture
    // navigates the cursor through the single cursor-only port and nothing
    // else — never the go-to navigation quartet, never a selection prop.
    const code = source();
    const start = code.indexOf('usePhysicsPaintRulerScrub({');
    expect(start).toBeGreaterThan(-1);
    const end = code.indexOf('});', start);
    const block = code.slice(start, end + 3);
    expect(block).toContain('onNavigateToSyncedFrame');
    for (const forbidden of ['onGoToFirstFrame', 'onGoToPreviousFrame', 'onGoToNextFrame', 'onGoToLastFrame', 'onSelectTrack']) {
      expect(block).not.toContain(forbidden);
    }
  });

  it('uses the same dynamic Delete scope for the accessible name and guarded tooltip while keeping the button icon-only', () => {
    const code = source();
    const row = getActionRowBlock(code);
    const block = getButtonBlock(row, 'Delete Frame');

    expect(code).toContain("const deleteRotoScopeLabel = physicalActions?.deleteScopeLabel.value ?? 'Delete Frame';");
    expect(block).toContain('aria-label={deleteRotoScopeLabel}');
    expect(code).toContain('buildGuardedActionTooltipCopy(deleteRotoScopeLabel, deleteRotoKeyDisabledReason)');
    // 43.5-05 smoke UX5: the Delete button is icon-only — the dynamic scope
    // copy lives in tooltip/aria/status, never a visible text label.
    expect(block).not.toContain('<span class="physics-paint-roto-key-icon-label">Delete</span>');
    expect(block).not.toContain('Delete key');
  });

  it('threads the clip rail-kind classification into the rail-set copy member (261031-vbo)', () => {
    // The member keeps its stored `mode`; the Standard classification is the
    // only field that lets the shared copy mapper say "Standard" for a merge.
    expect(source()).toContain('railKind: classifyLoopClipRailKind(clip),');
  });

  it('paints a merged Standard Rail gray in every drag preview surface (261031-vbo)', () => {
    const code = source();
    // (a) The push hover + ghost preview helpers classify the rail under the
    // pointer and append the standard class instead of trusting `mode` alone.
    for (const helperName of ['pushHoverRailKindClass', 'pushGhostRailKindClass']) {
      const start = code.indexOf(`const ${helperName} = (rail: PushPreviewRail)`);
      expect(start).toBeGreaterThan(-1);
      const block = code.slice(start, code.indexOf('};', start));
      expect(block).toContain("classifyLoopClipRailKind(rail.clip) === 'standard' ? ' rail-kind-standard'");
    }
    // (b) The rail-set ghost row carries the classification and the helper
    // emits the standard class for it.
    const ghostRailsStart = code.indexOf('const railSetMoveGhostRails = useMemo(');
    expect(ghostRailsStart).toBeGreaterThan(-1);
    const ghostRails = code.slice(ghostRailsStart, code.indexOf('}, [railSetMoveMembers', ghostRailsStart));
    expect(ghostRails).toContain('railKind: classifyLoopClipRailKind(clip),');
    const railSetHelperStart = code.indexOf('const railSetGhostRailKindClass = (rail: {');
    expect(railSetHelperStart).toBeGreaterThan(-1);
    const railSetHelper = code.slice(railSetHelperStart, code.indexOf('};', railSetHelperStart));
    expect(railSetHelper).toContain("rail.railKind === 'standard' ? ' rail-kind-standard'");

    // (c) The three ghost surfaces carry a gray standard rule that follows the
    // mode-static rule (equal specificity → the later rule wins).
    const styles = css();
    const ruleBackground = (selector: string): string | null => {
      const start = styles.indexOf(selector);
      return start === -1 ? null : styles.slice(start, styles.indexOf('}', start));
    };
    expect(ruleBackground('.physics-paint-push-hover-rail.rail-kind-standard {')).toContain('background: #6C8A35');
    expect(ruleBackground('.physics-paint-push-ghost.rail-kind-standard {')).toContain('background: #6C8A35');
    expect(ruleBackground('.physics-paint-rail-set-ghost.rail-kind-standard {')).toContain('background: #6C8A35');
    for (const [standardRule, modeRule] of [
      ['.physics-paint-push-hover-rail.rail-kind-standard {', '.physics-paint-push-hover-rail.mode-static {'],
      ['.physics-paint-push-ghost.rail-kind-standard {', '.physics-paint-push-ghost.mode-static {'],
      ['.physics-paint-rail-set-ghost.rail-kind-standard {', '.physics-paint-rail-set-ghost.mode-static {'],
    ]) {
      expect(styles.indexOf(standardRule)).toBeGreaterThan(styles.indexOf(modeRule));
    }
  });

  it('keeps the onion and key utility controls; the interpolation dropdown no longer renders (260911-s1j follow-up)', () => {
    const code = source();
    // 260911-s1j follow-up: the Interpolation section (mode dropdown + status
    // pill) left the Tools popover — the mode is fixed on Frame duplicate
    // until the engine's Frame blending work lands.
    expect(code).not.toContain('physics-paint-roto-interpolation-controls');
    expect(code).not.toContain('aria-label="Interpolation mode"');
    expect(code).not.toContain('physics-paint-roto-interpolation-select');
    // 260911-s1j: the Blend on/off toggle left the Tools popover — the row
    // button owns on/off per track.
    expect(code).not.toContain('physics-paint-roto-interpolation-toggle');
    expect(code).not.toContain('Disable generated in-betweens');
    // 52.2-03 (D-23): the field is a NumericStepper now, so the accessible
    // name travels as its ariaLabel prop.
    expect(code).toContain('ariaLabel="Empty frames between real keys"');
    expect(code).toContain('onOnionChange');
    expect(code).toContain('onInsertRotoFrame');
    expect(code).toContain('onDeleteRotoFrame');
    expect(code).toContain('onCopyRotoFrame');
    expect(code).toContain('onPasteRotoFrame');
  });

  it('retires the interpolation dropdown markup while the retained wiring stays declared (260911-s1j follow-up)', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('mutationLocked?: boolean');
    // Retained wiring: the disabled-state derivation and the port stay
    // declared for the re-introduction; only the rendered dropdown is gone.
    expect(code).toContain('const interpolationControlsDisabled = props.ready === false || Boolean(props.mutationLocked) || Boolean(props.rotoInterpolationPending);');
    expect(code).not.toContain('disabled={props.interpolationControlsDisabled || !props.onInterpolationModeChange}');
    // The retired toggle's click guard is gone with it.
    expect(code.match(/if \(props\.mutationLocked \|\| props\.interpolationPending\) return;/g)).toBeNull();
    expect(code).toContain('if (props.ready === false || props.mutationLocked || !forceSpacingAvailable) return;');
  });

  it('guards the Paste key icon action with aria-disabled and a styled tooltip', () => {
    const code = source();
    // 261124-gfy: the label is mode-derived; raster renders 'Paste key'.
    expect(getActionAriaLabelToken('Paste key')).toBe("aria-label={clipboardActionLabel('Paste')}");
    expect(code).toContain('ClipboardPaste');
    const pasteBlock = getButtonBlock(getActionRowBlock(code), 'Paste key');
    expect(pasteBlock).toContain('aria-disabled');
    expect(pasteBlock).toContain('aria-describedby');
    expect(pasteBlock.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(pasteBlock).not.toContain('title=');
    const guardIndex = pasteBlock.indexOf('if (!canPasteRotoAction) return;');
    const handlerIndex = pasteBlock.indexOf('props.onPasteRotoFrame?.()');
    expect(guardIndex).toBeGreaterThanOrEqual(0);
    expect(handlerIndex).toBeGreaterThan(guardIndex);
    expect(code).toContain("buildGuardedActionTooltipCopy(clipboardActionLabel('Paste'), pasteRotoActionDisabledReason)");
  });

  it('renders the Key {n} chip before any action button in the row (D-13)', () => {
    const row = getActionRowBlock(source());
    const chipIndex = row.indexOf('physics-paint-roto-key-context');
    const firstButtonIndex = row.indexOf('<button');
    expect(chipIndex).toBeGreaterThanOrEqual(0);
    expect(firstButtonIndex).toBeGreaterThan(chipIndex);
  });

  it('shows the layer name with the current frame before the first action-row icon', () => {
    const row = getActionRowBlock(source());
    const layerIndex = row.indexOf('physics-paint-roto-key-layer');
    const chipIndex = row.indexOf('physics-paint-roto-key-context');
    const firstButtonIndex = row.indexOf('<button');
    expect(layerIndex).toBeGreaterThanOrEqual(0);
    expect(chipIndex).toBeGreaterThan(layerIndex);
    expect(firstButtonIndex).toBeGreaterThan(chipIndex);
    expect(row).toContain("{props.workflowLabel ?? 'PPaint'}");
    // The layer name no longer occupies the header.
    expect(getHeaderBlock(source())).not.toContain('physics-paint-mode-label');
  });

  it('renders the nine guarded icon actions in locked order, Trash after Insert (D-10 + Mj2-UAT)', () => {
    const row = getActionRowBlock(source());
    const indices = ROW_ICON_ACTIONS.map(({ label }) => row.indexOf(getActionAriaLabelToken(label)));
    indices.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    }
    expect(source()).toContain('Plus');
    expect(source()).toContain('CopyPlus');
    expect(source()).toContain('BetweenVerticalStart');
    expect(source()).toContain('ClipboardCopy');
    expect(source()).toContain('Scissors');
    expect(source()).toContain('ClipboardPaste');
    expect(source()).toContain('Trash2');
    // Copy Script / Apply Script moved to the Scripts sidebar toolbar (Gap C);
    // 260905-dso: the buffer Apply/Clear icons now live in the Tools popover
    // Actions section, not the bottom action row.
    expect(row).not.toContain('aria-label="Copy Script"');
    expect(row).not.toContain('aria-label="Apply Script"');
    expect(source()).not.toMatch(/[^a-zA-Z]Clipboard[^a-zA-Z]/);
    expect(row).not.toContain('ClipboardPen');
    expect(getHeaderBlock(source())).toContain('ClipboardPen');
  });

  it('removes the seven text buttons, the Discard Script button, and the script action props from the row (D-11, Gap C)', () => {
    const code = source();
    const row = getActionRowBlock(code);
    for (const obsolete of ['>Insert</button>', '>Dup</button>', '>Copy</button>', '>Paste</button>', '>Delete</button>', '>Copy Script</button>', '>Apply Script</button>', '>Discard Script</button>']) {
      expect(row).not.toContain(obsolete);
    }
    expect(row).not.toContain('Discard Script');
    expect(row).not.toContain('physics-paint-roto-key-button"');
    const propsInterface = getWorkflowStripPropsInterface(code);
    expect(propsInterface).not.toContain('onDiscardRotoScript');
    expect(propsInterface).not.toContain('onCopyRotoScript');
    expect(propsInterface).not.toContain('onApplyRotoScript');
    expect(code).not.toContain('onCopyRotoScript');
    expect(code).not.toContain('onApplyRotoScript');
  });

  it('keeps every guarded action focusable without native disabled and guarded on click and keydown (D-12)', () => {
    const code = source();
    const row = getActionRowBlock(code);
    expect(row.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(row).not.toContain('title=');
    for (const { label, guard, handler } of ROW_ICON_ACTIONS) {
      const block = getButtonBlock(row, label);
      expect(block).toContain('aria-disabled');
      expect(block).toContain('aria-describedby');
      const guardIndex = block.indexOf(`if (!${guard}) return;`);
      const handlerIndex = block.indexOf(handler);
      expect(guardIndex).toBeGreaterThanOrEqual(0);
      expect(handlerIndex).toBeGreaterThan(guardIndex);
      expect(block).toContain(`(event.key === 'Enter' || event.key === ' ') && !${guard}`);
    }
  });

  it('carries de-prefixed tooltip copy via the shared guarded-action copy builder on every action (Gap D)', () => {
    const code = source();
    const row = getActionRowBlock(code);
    // The tool-name prefix is dropped: description or 'unavailable: {reason}'.
    expect(row).not.toContain(' — unavailable: ');
    expect(code).toContain('function buildGuardedActionTooltipCopy(description: string, disabledReason: string | null)');
    expect(code).toContain('return disabledReason ? `unavailable: ${disabledReason}` : description;');
    const builderCalls = (row.match(/buildGuardedActionTooltipCopy\(/g) ?? []).length;
    // Nine guarded icon actions plus the Set Key Space form.
    expect(builderCalls).toBeGreaterThanOrEqual(10);
    // Script copy/apply availability reasons now surface in the Scripts
    // sidebar toolbar, not the strip (Gap C); 260905-dso: the buffer
    // Apply/Clear availability reads now live in the Tools popover Actions
    // section, not the bottom action row.
    expect(row).not.toContain('copyDisabledReason');
    expect(row).not.toContain('applyDisabledReason');
  });

  it('renders a short visible label after each enlarged bottom-row icon (Gap D)', () => {
    const row = getActionRowBlock(source());
    const labeledActions: ReadonlyArray<{ action: string; icon: string; label: string }> = [
      { action: 'Add key', icon: 'Plus', label: 'Key' },
      { action: 'Create rail', icon: 'Plus', label: 'Rail' },
      { action: 'Duplicate key', icon: 'CopyPlus', label: 'Duplicate' },
      { action: 'Insert key before', icon: 'BetweenVerticalStart', label: 'Insert' },
      { action: 'Copy key', icon: 'ClipboardCopy', label: 'Copy' },
      { action: 'Cut key', icon: 'Scissors', label: 'Cut' },
      { action: 'Split Key Rail', icon: 'SquareSplitHorizontal', label: 'Scissor' },
      { action: 'Paste key', icon: 'ClipboardPaste', label: 'Paste' },
    ];
    for (const { action, icon, label } of labeledActions) {
      const block = getButtonBlock(row, action);
      const iconIndex = block.indexOf(`<${icon} size={18}`);
      expect(iconIndex).toBeGreaterThanOrEqual(0);
      const labelIndex = block.indexOf(`<span class="physics-paint-roto-key-icon-label">${label}</span>`);
      expect(labelIndex).toBeGreaterThan(iconIndex);
    }
    expect(row).not.toContain('size={16}');
    // 43.5-02 Task 2: the Set Key Space form relocated from the bottom row
    // into the toolbox popover (header block), carrying its own short label
    // after the icon (renamed 'Space' → 'Key spacing' in 36.15-09, UAT Gap
    // E-2) with the same 18px icon and label ordering.
    expect(row).not.toContain('physics-paint-pill--apply-spacing');
    const header = getHeaderBlock(source());
    const spacingIndex = header.indexOf('physics-paint-pill--apply-spacing');
    const form = header.slice(spacingIndex, header.indexOf('</form>', spacingIndex));
    const spacingIconIndex = form.indexOf('<AlignHorizontalSpaceAround size={18}');
    expect(spacingIconIndex).toBeGreaterThanOrEqual(0);
    expect(form.indexOf('<span class="physics-paint-roto-key-icon-label">Key spacing</span>')).toBeGreaterThan(spacingIconIndex);
  });

  it('enlarges the bottom-row icon buttons and styles the visible labels within the 34px band', () => {
    const styles = css();
    const button = getCssRuleBlock(styles, '.physics-paint-roto-key-icon-button {');
    expect(button).toContain('height: 26px');
    expect(button).toContain('min-width: 26px');
    expect(button).toContain('gap: 4px');
    const label = getCssRuleBlock(styles, '\n.physics-paint-roto-key-icon-label {');
    expect(label).not.toBe('');
    expect(label).toContain('white-space: nowrap');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-action-row {')).toContain('height: 34px');
  });

  it('keeps generated frames non-editable and real cached frames selectable', () => {
    const code = source(); const map = getRotoMapBlock(code);
    expect(code).toContain("marker.source !== 'generated-interpolation'");
    expect(map).toContain("const isGenerated = semanticCell?.kind === 'generated'");
    expect(map).toContain("const rawIsPhysicalRealKey = semanticCell?.kind === 'real'");
    // v2.0.1 UAT: clip source records outside every visible range are ghosts —
    // they must never paint or behave as real keys.
    expect(map).toContain('const isPhysicalRealKey = rawIsPhysicalRealKey && !isGhostSourceKey;');
    // 43-02 Pitfall 7: the interaction gate is a no-op for real keys (a
    // physical real key always resolves 'real') and hard-excludes virtual
    // linked occurrences when a loop resolution context is present.
    expect(map).toContain('const dragEligible = isPhysicalRealKey && !rotoDragLocked && frameInteraction?.dragEligible !== false;');
  });

  it('keeps source interpolation blue and restores a lighter mirrored-key rhythm inside dark repeats', () => {
    const map = getRotoMapBlock(source());
    expect(map).toContain("const isLinkedRepeat = frameResolution?.kind === 'linked-unresolved'");
    expect(map).toContain('frameResolution.repeatInstance > 0');
    expect(map).toContain("const isLinkedRepeatSourceKey = frameResolution?.kind === 'linked'");
    expect(map).toContain('&& !isGenerated;');
    expect(map).toContain("isLinkedRepeatSourceKey ? 'roto-linked-repeat roto-linked-repeat-source-key'");
    expect(map).toContain("frameResolution?.kind === 'linked-generated' || (frameResolution?.kind === 'linked' && isGenerated)");
    expect(map).toContain("? 'roto-linked-source-generated'");
    expect(map).toContain("${hasLinkedLoopBadge ? `roto-linked-loop-badge ${linkedLoopClass}` : ''}");
    expect(map).toContain('const lifecycleTarget = lifecycleTargetByAppFrame.get(frame)!;');
    expect(map).toContain('const fillClass = getRotoAcceptedCellFillClass({');
    expect(map).toContain('lifecycleTargetKind: lifecycleTarget.kind');
    expect(map).toContain("resolutionKind: frameResolution?.kind ?? 'empty'");
    expect(map).toContain('const dragEligible = isPhysicalRealKey && !rotoDragLocked && frameInteraction?.dragEligible !== false;');
    expect(map).toContain('getRotoResolutionCellTooltipCopy(frameResolution, existingCellTooltipKind, loopSourceFrameCountById)');
    expect(map).toContain('const cellAriaLabel =');

    const styles = css();
    const sourceGenerated = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-fill-generated {');
    const sourceGeneratedInterior = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-fill-generated::before {');
    const repeat = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-linked-repeat {');
    const repeatSourceKey = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-linked-repeat.roto-linked-repeat-source-key {');
    const repeatInterior = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-linked-repeat::before {');
    const repeatDot = getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-linked-repeat::after {');
    expect(sourceGenerated).toContain('background: #365ed6');
    expect(sourceGeneratedInterior).toContain('background: rgba(255, 255, 255, 0.72)');
    expect(styles).not.toContain('.physics-paint-roto-cell.roto-linked-source-generated::after');
    expect(repeat).toContain('background: #34383c');
    expect(repeat).toContain('box-shadow: inset 0 0 0 1px rgba(211, 215, 221, 0.82)');
    expect(repeatSourceKey).toContain('background: #43494f');
    expect(repeatSourceKey).not.toContain('#4b6382');
    expect(repeatInterior).toContain('content: none');
    expect(repeatDot).toContain('background: rgba(221, 224, 229, 0.9)');
    expect(repeatDot).toContain('width: 4px');
    expect(repeatDot).toContain('height: 4px');
    expect(repeatDot).toContain('top: 2px');
    expect(repeatDot).toContain('right: 2px');
    // 47-01 UAT round 5: the cell is 18px wide × 22px tall (17px wide + 1px
    // border, 21px tall + 1px border), centered vertically in the 30px row —
    // the frames must not stretch to fill the row height.
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cell {')).toContain('height: 22px');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cells {')).not.toContain('repeat(120, 18px)');
  });

  it('retires the blue interpolation-segment start cut (v2.0.1 UAT)', () => {
    const code = source();
    const buttonStart = code.indexOf('function RotoTimelineCellButtonImpl');
    const buttonEnd = code.indexOf('const RotoTimelineCellButton = memo', buttonStart);
    const button = code.slice(buttonStart, buttonEnd);
    // The permanent blue marker sat on the first key of every rail; the break
    // is already expressed by the new rail start / 2px gap.
    expect(button).not.toContain('physics-paint-roto-segment-start-cut');
    expect(css()).not.toContain('.physics-paint-roto-segment-start-cut');
    expect(countOccurrences(button, '<button')).toBe(1);
  });

  it('keeps the cell and Loop Rail boundary geometry unchanged', () => {
    const styles = css();
    // 47-01 UAT round 5: the cell is 16px wide × 22px tall (v2.0.1 v7), and
    // the Loop Clip boundary edges keep their white 2px border.
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cell {')).toContain('height: 22px');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cells {')).not.toContain('grid-template-columns');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-loop-boundary-start {')).toContain('border-left-color: #f8fafc');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cell.roto-loop-boundary-end {')).toContain('border-right-color: #f8fafc');
  });

  it('keeps one visible Insert label with the contextual enabled description and guarded reason path', () => {
    const code = source();
    const row = getActionRowBlock(code);
    const actions = timelineActionsSource();

    expect(countOccurrences(row, '<span class="physics-paint-roto-key-icon-label">Insert</span>')).toBe(1);
    expect(code).toContain("physicalActions?.insertTooltipDescription.value ?? 'Insert key before'");
    expect(code).toContain('buildGuardedActionTooltipCopy(insertRotoKeyDescription, insertRotoKeyDisabledReason)');
    expect(actions).toContain("? 'Insert a gap before this key'");
    expect(actions).toContain(": 'Insert a gap at the cursor'");
  });
});

describe('PhysicsPaintWorkflowStrip Cut key contract (quick 260731-9l0)', () => {
  it('keeps Trash immediately after Insert and the clipboard row in Copy, Paste, Cut, Scissor order', () => {
    const row = getActionRowBlock(source());
    const insertIndex = row.indexOf(getActionAriaLabelToken('Insert key before'));
    const deleteIndex = row.indexOf(getActionAriaLabelToken('Delete Frame'));
    const duplicateIndex = row.indexOf(getActionAriaLabelToken('Duplicate key'));
    const copyIndex = row.indexOf(getActionAriaLabelToken('Copy key'));
    const pasteIndex = row.indexOf(getActionAriaLabelToken('Paste key'));
    const cutIndex = row.indexOf(getActionAriaLabelToken('Cut key'));
    const scissorIndex = row.indexOf('aria-label="Split Key Rail"');
    expect(insertIndex).toBeGreaterThanOrEqual(0);
    expect(deleteIndex).toBeGreaterThan(insertIndex);
    expect(duplicateIndex).toBeGreaterThan(deleteIndex);
    expect(copyIndex).toBeGreaterThan(duplicateIndex);
    expect(pasteIndex).toBeGreaterThan(copyIndex);
    expect(cutIndex).toBeGreaterThan(pasteIndex);
    expect(scissorIndex).toBeGreaterThan(cutIndex);
  });

  it('enables Cut only when BOTH copy and delete availability hold, chaining the verbatim controller reasons', () => {
    const code = source();
    expect(code).toContain('const canCutRotoKey = canCopyRotoKey && canDeleteRotoKey;');
    expect(code).toContain('const cutRotoKeyDisabledReason = canCutRotoKey ? null : (copyRotoKeyDisabledReason ?? deleteRotoKeyDisabledReason);');
  });

  it('guards the Cut key icon action with aria-disabled, a verbatim reason span, and the guarded tooltip', () => {
    const code = source();
    const row = getActionRowBlock(code);
    const block = getButtonBlock(row, 'Cut key');
    // 261124-gfy: the label and guard are mode-effective; raster renders
    // 'Cut key' and the shipped raster eligibility.
    expect(block).toContain("aria-label={clipboardActionLabel('Cut')}");
    expect(block).toContain('aria-disabled={!canCutRotoAction');
    expect(block).toContain("aria-describedby={!canCutRotoAction && cutRotoActionDisabledReason ? 'roto-key-action-reason-cut' : undefined}");
    expect(block.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(block).not.toContain('title=');
    const guardIndex = block.indexOf('if (!canCutRotoAction) return;');
    const handlerIndex = block.indexOf('props.onCutRotoFrame?.()');
    expect(guardIndex).toBeGreaterThanOrEqual(0);
    expect(handlerIndex).toBeGreaterThan(guardIndex);
    expect(block).toContain("(event.key === 'Enter' || event.key === ' ') && !canCutRotoAction");
    expect(block).toContain('<Scissors size={18} aria-hidden="true" />');
    expect(block).toContain('<span class="physics-paint-roto-key-icon-label">Cut</span>');
    // Cut sits with the clipboard actions; Delete keeps the trailing destructive position.
    expect(block).not.toContain('destructive');
    expect(code).toContain('id="roto-key-action-reason-cut"');
    expect(code).toContain("buildGuardedActionTooltipCopy(clipboardActionLabel('Cut'), cutRotoActionDisabledReason)");
    expect(getWorkflowStripPropsInterface(code)).toContain('onCutRotoFrame?: () => void;');
  });
});

describe('PhysicsPaintWorkflowStrip Scissor key-rail contract (43.4-01)', () => {
  it('guards activation, exposes the locked reason and tooltip, and keeps the distinct icon', () => {
    const code = source();
    const row = getActionRowBlock(code);
    const block = getButtonBlock(row, 'Split Key Rail');

    expect(block).toContain('aria-label="Split Key Rail"');
    expect(block).toContain('aria-disabled={!canScissorRotoKey');
    expect(block).toContain("aria-describedby={!canScissorRotoKey && scissorRotoKeyDisabledReason ? 'roto-key-action-reason-scissor' : undefined}");
    expect(block.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(block).not.toContain('title=');
    expect(block.indexOf('if (!canScissorRotoKey) return;')).toBeGreaterThanOrEqual(0);
    expect(block.indexOf('props.onScissorKeyRail?.()')).toBeGreaterThan(block.indexOf('if (!canScissorRotoKey) return;'));
    expect(block).toContain("(event.key === 'Enter' || event.key === ' ') && !canScissorRotoKey");
    expect(block).toContain('<SquareSplitHorizontal size={18} aria-hidden="true" />');
    expect(block).not.toContain('<Scissors');
    expect(block).toContain('<span class="physics-paint-roto-key-icon-label">Scissor</span>');
    expect(code).toContain('id="roto-key-action-reason-scissor"');
    expect(code).toContain("buildGuardedActionTooltipCopy(physicalActions?.scissorTooltipDescription.value ?? 'Split the Key Rail before this key.', scissorRotoKeyDisabledReason)");
    expect(getWorkflowStripPropsInterface(code)).toContain('onScissorKeyRail?: () => void;');
  });
});

describe('localized render contract', () => {
  it('owns timeline observers for the mount lifetime and refreshes geometry separately', () => {
    const code = source();
    expect(code).toContain('const timelineContentRef = useRef<HTMLDivElement>(null);');
    const observerEnd = code.indexOf('}, [updateScrollbar, updateVerticalScrollbar]);');
    const observerStart = code.lastIndexOf('useEffect(() => {', observerEnd);
    const observerEffect = code.slice(observerStart, observerEnd + '}, [updateScrollbar, updateVerticalScrollbar]);'.length);
    expect(observerStart).toBeGreaterThanOrEqual(0);
    expect(observerEffect).toContain('const content = timelineContentRef.current;');
    expect(observerEffect).toContain('observer.observe(content);');
    expect(observerEffect).toContain('observer.observe(rows);');
    expect(observerEffect).toContain('updateVerticalScrollbar();');
    expect(observerEffect).not.toContain('frameCells');
    expect(observerEffect).toContain("recordPhysicsPaintPerformanceCounter('observer.timeline.resize.install')");
    expect(observerEffect).toContain("recordPhysicsPaintPerformanceCounter('observer.timeline.resize.cleanup')");
    expect(code).toContain('useLayoutEffect(() => {\n    updateScrollbar();\n    updateVerticalScrollbar();\n  }, [frameCells, currentPhysicalCells, updateScrollbar, updateVerticalScrollbar]);');
    expect(code).toContain('ref={timelineContentRef}');
    expect(code).toContain('class={`physics-paint-lane');
    expect(code).toContain('gridTemplateColumns: `${rotoLaneWidthPx}px`');
  });

  it('preserves the wheel and drag cleanup contracts while observer ownership changes', () => {
    const code = source();
    expect(code).toContain("el.addEventListener('wheel', handleTimelineWheel, { passive: false });");
    // Phase 60: the cleanup is a block now — it drops the listener AND cancels
    // the coalescer's pending animation frame.
    expect(code).toContain("el.removeEventListener('wheel', handleTimelineWheel);");
    expect(code).toContain('window.cancelAnimationFrame(wheelZoomRafRef.current);');
    expect(code).toContain("window.removeEventListener('pointermove', handlePointerMove);");
    expect(code).toContain("window.removeEventListener('keydown', handleEscape, true);");
    expect(code).toContain('if (session.rafId !== null) window.cancelAnimationFrame(session.rafId);');
    expect(code).toContain('sourceElement.setPointerCapture(session.pointerId);');
  });

  it('memoizes private timeline cells behind stable shared frame and key actions', () => {
    const code = source();
    const cellStart = code.indexOf('function RotoTimelineCellButtonImpl(');
    const cellEnd = code.indexOf('const RotoTimelineCellButton = memo(', cellStart);
    const cellBlock = code.slice(cellStart, cellEnd);
    const map = getRotoMapBlock(code);

    expect(cellStart).toBeGreaterThanOrEqual(0);
    expect(cellBlock).toContain("recordPhysicsPaintPerformanceCounter('render.rotoTimelineCellButton')");
    expect(cellBlock).toContain('const tooltip = useStyledTooltip();');
    expect(code).toContain('const RotoTimelineCellButton = memo(');
    // 52.1 (fresh-key glitch): the memo compares VM CONTENT (not identity) so a
    // key-creation rebuild does not re-render all ~626 unchanged cells.
    expect(code).toContain('rotoCellVmValuesEqual(prev.vm, next.vm)');
    expect(code).toContain('const handleRotoTimelineCellClick = useCallback(');
    expect(code).toContain('const handleRotoTimelineCellPointerDown = useCallback(');
    expect(map).toContain('key={frame}');
    expect(map).toContain('vm={vm}');
    expect(map).toContain('dragEligible={dragEligible}');
    expect(map).toContain('onCellPointerDown={handleRotoTimelineCellPointerDown}');
    expect(map).toContain('onCellClick={handleRotoTimelineCellClick}');
    expect(map).not.toContain('onCellPointerDown={dragEligible && cellKeyId ? (event) =>');
    expect(map).not.toContain('onCellClick={(event) =>');
  });
});

describe('localized static and live Workflow regions', () => {
  it('isolates private static chrome behind compat memo and keeps live status narrow', () => {
    const code = source();
    // 43.5-02: the static chrome now also portals the toolbox popover to
    // document.body, so createPortal shares the compat import line.
    expect(code).toContain("import { createPortal, memo } from 'preact/compat';");
    expect(code).toContain('function PhysicsPaintWorkflowStaticChromeImpl(');
    expect(code).toContain('const PhysicsPaintWorkflowStaticChrome = memo(PhysicsPaintWorkflowStaticChromeImpl);');
    expect(code).toContain('function PhysicsPaintWorkflowLiveStatus(');
    const staticStart = code.indexOf('function PhysicsPaintWorkflowStaticChromeImpl(');
    const staticEnd = code.indexOf('const PhysicsPaintWorkflowStaticChrome = memo(', staticStart);
    const staticBlock = code.slice(staticStart, staticEnd);
    expect(staticBlock).toContain("recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome')");
    expect(staticBlock).toContain('physics-paint-workflow-header');
    expect(staticBlock).toContain('physics-paint-pill--playback');
    expect(staticBlock).not.toContain('physics-paint-pill--interpolation');
    expect(staticBlock).toContain('aria-label="Close"');
    expect(staticBlock).toContain('<PhysicsPaintWorkflowLiveStatus');
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome')")).toBe(1);
  });

  it('keeps the public strip and StudioView mount compatible', () => {
    const code = source();
    expect(code).toContain('export function PhysicsPaintWorkflowStrip(props: PhysicsPaintWorkflowStripProps)');
    expect(code).toContain('<PhysicsPaintWorkflowStaticChrome');
    expect(code).not.toContain("recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome');\n  const [scrollbar");
  });
});

describe('localized render instrumentation', () => {
  it('counts the live strip and extracted static chrome at their implementation owners', () => {
    const code = source();
    const stripStart = code.indexOf('export function PhysicsPaintWorkflowStrip');
    const stripBody = code.slice(stripStart, code.indexOf('const [scrollbar', stripStart));
    const staticStart = code.indexOf('function PhysicsPaintWorkflowStaticChromeImpl');
    const staticBody = code.slice(staticStart, code.indexOf('const closeTooltip', staticStart));

    expect(stripStart).toBeGreaterThanOrEqual(0);
    expect(staticStart).toBeGreaterThanOrEqual(0);
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('render.workflowStrip')")).toBe(1);
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome')")).toBe(1);
    expect(stripBody).toContain("recordPhysicsPaintPerformanceCounter('render.workflowStrip')");
    expect(stripBody).not.toContain("recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome')");
    expect(staticBody).toContain("recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome')");
  });

  it('counts each private timeline cell body at its current owner', () => {
    const code = source();
    const cellStart = code.indexOf('function RotoTimelineCellButton');
    const cellBody = code.slice(cellStart, code.indexOf('const tooltip', cellStart));

    expect(cellStart).toBeGreaterThanOrEqual(0);
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('render.rotoTimelineCellButton')")).toBe(1);
    expect(cellBody).toContain("recordPhysicsPaintPerformanceCounter('render.rotoTimelineCellButton')");
  });

  it('counts timeline ResizeObserver install and cleanup at the mount-stable owner', () => {
    const code = source();
    const effectEnd = code.indexOf('}, [updateScrollbar, updateVerticalScrollbar]);');
    const effectStart = code.lastIndexOf('useEffect(() => {', effectEnd);
    const observerEffect = code.slice(effectStart, effectEnd + '}, [updateScrollbar, updateVerticalScrollbar]);'.length);

    expect(effectStart).toBeGreaterThanOrEqual(0);
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('observer.timeline.resize.install')")).toBe(1);
    expect(countOccurrences(code, "recordPhysicsPaintPerformanceCounter('observer.timeline.resize.cleanup')")).toBe(1);
    expect(observerEffect).toContain("recordPhysicsPaintPerformanceCounter('observer.timeline.resize.install')");
    expect(observerEffect).toContain("recordPhysicsPaintPerformanceCounter('observer.timeline.resize.cleanup')");
    expect(observerEffect).toContain('}, [updateScrollbar, updateVerticalScrollbar]);');
  });
});

function getHeaderBlock(code: string): string {
  const headerStart = code.indexOf('<div class="physics-paint-workflow-header">');
  if (headerStart === -1) return '';
  const headerEnd = code.indexOf('<div class="physics-paint-timeline"', headerStart);
  return code.slice(headerStart, headerEnd === -1 ? code.length : headerEnd);
}

function getCssRuleBlock(styles: string, selector: string): string {
  const start = styles.indexOf(selector);
  if (start === -1) return '';
  const end = styles.indexOf('}', start);
  return end === -1 ? '' : styles.slice(start, end + 1);
}

describe('PhysicsPaintWorkflowStrip header pill contract (36.15-04)', () => {
  it('removes the Interpolation section from the tools popover — the mode is fixed on Frame duplicate (260911-s1j follow-up)', () => {
    const code = source();
    expect(code).not.toContain('physics-paint-toolbox-section-heading">Interpolation');
    expect(code).not.toContain('aria-label="Interpolation mode"');
    expect(code).not.toContain('physics-paint-roto-interpolation-controls');
    expect(code).not.toContain('physics-paint-roto-interpolation-select');
    expect(code).not.toContain('physics-paint-roto-interpolation-mode');
    expect(code).not.toContain('Frame duplicate');
    // The popover keeps its remaining sections.
    expect(code).toContain('physics-paint-toolbox-section-heading">Key Spacing');
    expect(code).toContain('physics-paint-toolbox-section-heading">Scripts');
    expect(code).not.toContain('physics-paint-roto-interpolation-toggle');
    expect(code).not.toContain('generated in-betweens');
    expect(code).not.toContain('Interpolation count');
    expect(code).not.toContain('inBetweenCount');
  });

  it('renders the apply-spacing pill with the icon before the N input and a text Apply submit', () => {
    const code = source();
    const pillIndex = code.indexOf('physics-paint-pill--apply-spacing');
    expect(pillIndex).toBeGreaterThanOrEqual(0);
    const pillEnd = code.indexOf('</form>', pillIndex);
    const pill = code.slice(pillIndex, pillEnd === -1 ? code.length : pillEnd);
    const iconIndex = pill.indexOf('<AlignHorizontalSpaceAround');
    const inputIndex = pill.indexOf('ariaLabel="Empty frames between real keys"');
    expect(iconIndex).toBeGreaterThanOrEqual(0);
    expect(inputIndex).toBeGreaterThan(iconIndex);
    expect(pill).toContain('>Apply</button>');
    expect(code).not.toContain('<Check');
  });

  it('styles the pill islands with tonal variants, 8px gaps, and no legacy divider or bordered toggle', () => {
    const styles = css();
    const headerBlock = getCssRuleBlock(styles, '.physics-paint-workflow-header {');
    expect(headerBlock).toContain('display: flex');
    expect(headerBlock).toContain('flex-wrap: nowrap');
    expect(headerBlock).toContain('gap: 8px');
    const navigationBlock = getCssRuleBlock(styles, '.physics-paint-pill--navigation {');
    expect(navigationBlock).toContain('#34383c');
    expect(navigationBlock).toContain('#575e66');
    // 260911-s1j follow-up: the Interpolation pill left the popover with its
    // dropdown — its dedicated rules are retired outright. The select class
    // itself is reused on the Track Blend select (261018-ias AREA 2 item 5
    // gives it font-size 12px), so only the pill chrome stays gone.
    expect(styles).not.toContain('.physics-paint-pill--interpolation');
    expect(styles).not.toContain('.physics-paint-roto-interpolation-controls');
    expect(styles).not.toContain('.physics-paint-roto-interpolation-mode');
    expect(styles).toMatch(/\.physics-paint-roto-interpolation-select\s*\{[^}]*font-size:\s*12px/);
    const playbackBlock = getCssRuleBlock(styles, '.physics-paint-pill--playback {');
    expect(playbackBlock).toContain('#34383c');
    expect(playbackBlock).toContain('#59616a');
    const applySpacingBlock = getCssRuleBlock(styles, '.physics-paint-pill--apply-spacing {');
    expect(applySpacingBlock).not.toBe('');
    expect(applySpacingBlock).not.toContain('background:');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-playback-controls {')).not.toContain('border-left');
    // 260911-s1j: the retired Blend toggle's CSS is gone with it.
    expect(styles).not.toContain('.physics-paint-roto-interpolation-toggle');
    expect(styles).not.toContain('.physics-paint-toolbox-badge {');
    expect(styles).not.toContain('#2f7258');
    expect(styles).not.toContain('border-left: 1px solid rgba(145, 165, 189, 0.34)');
  });

  it('keeps the force-spacing mutation-lock guard verbatim (260911-s1j: the interpolation click guard retired with its toggle)', () => {
    const code = source();
    expect(code).toContain('if (props.ready === false || props.mutationLocked || !forceSpacingAvailable) return;');
  });

  it('exposes a header Close affordance through a plain onClose prop with no Tauri import', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('onClose?: () => void');
    expect(code).not.toContain('@tauri-apps');
    const stateActionsIndex = code.indexOf('physics-paint-state-actions');
    expect(stateActionsIndex).toBeGreaterThanOrEqual(0);
    const stateActionsStart = code.lastIndexOf('<div', stateActionsIndex);
    const stateActionsEnd = code.indexOf('</div>', stateActionsIndex) + '</div>'.length;
    const stateActions = code.slice(stateActionsStart, stateActionsEnd);
    const openingTag = code.slice(stateActionsStart, code.indexOf('>', stateActionsIndex) + 1);
    expect(openingTag).not.toContain('aria-hidden="true"');
    expect(stateActions).toContain('aria-label="Close"');
  });
});

describe('PhysicsPaintWorkflowStrip status capsule contract (36.15-05)', () => {
  it('renders the elastic status capsule between the navigation controls and Close with the Info glyph', () => {
    const code = source();
    const header = getHeaderBlock(code);
    const navigationIndex = header.indexOf('physics-paint-pill--navigation');
    const capsuleIndex = header.indexOf('<PhysicsPaintWorkflowLiveStatus');
    const closeIndex = header.indexOf('aria-label="Close"');
    expect(navigationIndex).toBeGreaterThanOrEqual(0);
    expect(capsuleIndex).toBeGreaterThan(navigationIndex);
    expect(closeIndex).toBeGreaterThan(capsuleIndex);
    const capsule = code.slice(code.indexOf('function PhysicsPaintWorkflowLiveStatus'), code.indexOf('interface PhysicsPaintWorkflowStaticChromeProps'));
    // 49-05 (UI-SPEC): the capsule keeps the polite live region, and rejections
    // additionally announce with role="alert" — the role is conditional on the
    // error tone, never a static status role.
    expect(capsule).toContain("role={props.isError ? 'alert' : 'status'}");
    expect(capsule).toContain('aria-live="polite"');
    expect(capsule).toContain('<Info size={16}');
    expect(capsule).toContain('physics-paint-status-capsule-text');
    expect(capsule).toContain('PhysicsPaintStyledTooltip');
    expect(capsule).not.toContain('title=');
    expect(header).not.toContain('physics-paint-header-capsule-slot');
    expect(code).toContain('getRotoStatusCapsuleViewModel');
  });

  it('removes the retired status stack, cell-states legend, and diagnostic lines outright', () => {
    const code = source();
    for (const obsolete of [
      'physics-paint-roto-status-stack',
      'physics-paint-roto-cell-legend',
      'physics-paint-roto-cell-swatch',
      'physics-paint-roto-key-status',
      'physics-paint-roto-interpolation-status',
      'physics-paint-roto-playback-status',
      'ROTO_CELL_LEGEND_ITEMS',
      'Completed real-key paint is cached automatically',
      'Cached reference',
      '{interpolationStatus}</p>',
    ]) {
      expect(code).not.toContain(obsolete);
    }
    // No replacement band: no toast rail, expandable diagnostics, or Log button.
    expect(code).not.toContain('aria-label="Log"');
    expect(code).not.toContain('aria-label="Open Log"');
  });

  it('routes per-cell state copy through the styled tooltip and drops the native cell title', () => {
    const code = source();
    const map = getRotoMapBlock(code);
    expect(map).toContain('getRotoCellStateTooltipCopy(');
    expect(map).toContain('RotoTimelineCellButton');
    // 47-01 UAT round 3: the strip's resize handle legitimately carries a
    // native `title=` (strip-level chrome), so the no-native-title guard is
    // scoped to the cell button usage itself, not the whole map slice.
    const cellButtonStart = map.indexOf('<RotoTimelineCellButton');
    const cellButtonEnd = map.indexOf('/>', cellButtonStart) + 2;
    const cellButton = map.slice(cellButtonStart, cellButtonEnd);
    expect(cellButton).not.toContain('title=');
    expect(map).not.toContain('dragTitle');
    // Drag machinery untouched: identity attributes and handlers stay.
    expect(map).toContain('handleRotoTimelineCellPointerDown');
    // Each cell owns one styled-tooltip controller via the child component.
    const cellComponentIndex = code.indexOf('function RotoTimelineCellButton');
    expect(cellComponentIndex).toBeGreaterThanOrEqual(0);
    // 261008-ig1 Task 2: the per-clip sound children now sit BETWEEN the cell
    // component and the strip export (narrow-read law), so end the slice at
    // the children boundary instead of the strip export.
    const soundChildrenIndex = code.indexOf('interface PhysicsPaintSoundClipChildProps');
    expect(soundChildrenIndex).toBeGreaterThan(cellComponentIndex);
    const cellComponent = code.slice(cellComponentIndex, soundChildrenIndex);
    expect(cellComponent).toContain('useStyledTooltip');
    expect(cellComponent).toContain('PhysicsPaintStyledTooltip');
    expect(cellComponent).not.toContain('title=');
    expect(cellComponent).toContain('data-roto-app-frame');
    expect(cellComponent).toContain('data-roto-kind');
    expect(cellComponent).toContain('data-roto-key-id');
  });

  it('styles the capsule as the sole flex:1 truncating region and deletes the retired stack/legend CSS', () => {
    const styles = css();
    const capsuleBlock = getCssRuleBlock(styles, '.physics-paint-status-capsule {');
    expect(capsuleBlock).not.toBe('');
    expect(capsuleBlock).toContain('flex: 1');
    expect(capsuleBlock).toContain('min-width: 0');
    expect(capsuleBlock.toLowerCase()).toContain('#2d3741');
    expect(capsuleBlock.toLowerCase()).toContain('#51606d');
    expect(capsuleBlock).toContain('11px');
    expect(capsuleBlock).toContain('700');
    expect(capsuleBlock).toContain('border-radius: 999px');
    const capsuleTextBlock = getCssRuleBlock(styles, '.physics-paint-status-capsule-text {');
    expect(capsuleTextBlock).toContain('text-overflow: ellipsis');
    expect(capsuleTextBlock).toContain('overflow: hidden');
    expect(capsuleTextBlock).toContain('white-space: nowrap');
    expect(capsuleTextBlock.toLowerCase()).toContain('#dde7f0');
    expect(getCssRuleBlock(styles, '.physics-paint-status-capsule .lucide {').toLowerCase()).toContain('#f8c96b');
    expect(getCssRuleBlock(styles, '.physics-paint-status-capsule-error .lucide {').toLowerCase()).toContain('#ff6b6b');
    for (const retired of [
      '.physics-paint-roto-status-stack',
      '.physics-paint-roto-cell-legend',
      '.physics-paint-roto-cell-swatch',
      '.physics-paint-roto-status,',
      '.physics-paint-roto-key-status',
      '.physics-paint-roto-interpolation-status',
      '.physics-paint-roto-playback-status',
      '.physics-paint-header-capsule-slot',
    ]) {
      expect(styles).not.toContain(retired);
    }
  });
});

describe('PhysicsPaintWorkflowStrip strip geometry pitch contract (36.15-06 task 1)', () => {
  it('requires the canonical physical projection and binds all scroll content to its extent', () => {
    const code = source();
    const props = getWorkflowStripPropsInterface(code);
    expect(props).toContain('rotoPhysicalCells: readonly RotoPhysicalTimelineCell[];');
    // Phase 60 (ZOOM-05): the strip declares no pitch constant — every
    // consumer reads the session metrics.
    expect(code).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(code).toContain('timelineZoom.metrics');
    expect(code).toContain('const currentPhysicalCells = props.rotoPhysicalCells;');
    expect(code).toContain('buildRotoTimelineStructuralIndex(currentPhysicalCells, cachedRotoFrames, acceptedGroupDocument)');
    expect(code).toContain('if (!cell || cell.appFrame !== appFrame) {');
    // Phase 60: the extent is the live pitch (18px × scale), never the 1x constant.
    expect(code).toContain('const rotoLaneWidthPx = frameCells.length * timelineMetrics.pitch;');
    expect(code).not.toContain('buildPhysicsPaintRotoFrameCells');
    expect(code).not.toContain('VIRTUAL_TIMELINE_FRAME_COUNT');
    expect(code).not.toContain('fallbackFrameCells');
    const rulerIndex = code.indexOf('class="physics-paint-ruler"');
    expect(rulerIndex).toBeGreaterThanOrEqual(0);
    const rulerTagEnd = code.indexOf('aria-hidden="true"', rulerIndex);
    const rulerTag = code.slice(rulerIndex, rulerTagEnd === -1 ? code.length : rulerTagEnd);
    expect(rulerTag).toContain('rotoLaneWidthPx');
    // Phase 60: the grid columns come from the live pitch and carry the
    // cell-width custom property the CSS consumes.
    expect(code).toContain('gridTemplateColumns: `repeat(${frameCells.length}, ${timelineMetrics.pitch}px)`,');
    expect(code).toContain("'--timeline-cell-width': `${timelineMetrics.cellWidth}px`,");
  });

  it('locks the dynamically sized cells grid to the live pitch with zero gap', () => {
    const styles = css();
    const cells = getCssRuleBlock(styles, '.physics-paint-roto-cells {');
    expect(cells).not.toContain('grid-template-columns');
    expect(cells).toContain('gap: 0');
    expect(source()).toContain('repeat(${frameCells.length}, ${timelineMetrics.pitch}px)');
  });

  it('keeps extent out of CSS while the ruler tick basis stays adaptive (no fixed 54px)', () => {
    const styles = css();
    expect(getCssRuleBlock(styles, '.physics-paint-ruler {')).not.toContain('2160px');
    const lane = getCssRuleBlock(styles, '.physics-paint-lane {');
    expect(lane).not.toContain('grid-template-columns');
    expect(lane).not.toContain('min-width: 2160px');
    // Phase 60 (D-09): the tick basis is inline (resolved step × live pitch).
    const tick = getCssRuleBlock(styles, '.physics-paint-ruler-tick {');
    expect(tick).not.toContain('54px');
    expect(tick).not.toContain('flex:');
    expect(source()).toContain('flex: `0 0 ${rotoRulerTickWidthPx}px`');
  });

  it('restyles the timeline scrollbar as a 14px band', () => {
    const scrollbar = getCssRuleBlock(css(), '.physics-paint-timeline-scrollbar {');
    expect(scrollbar).toContain('height: 14px');
  });

  it('keeps the drag machinery identifiers intact (guardrail)', () => {
    const code = source();
    for (const identifier of ['data-roto-app-frame', 'data-roto-kind', 'data-roto-key-id', 'classifyRotoDragTarget', 'elementFromPoint', 'setPointerCapture']) {
      expect(code).toContain(identifier);
    }
  });
});

function getActiveLaneRenderBlock(code: string): string {
  const start = code.indexOf('const renderActiveLane = (): ComponentChildren => (');
  expect(start, 'renderActiveLane definition').toBeGreaterThanOrEqual(0);
  const end = code.indexOf('\n  return (\n    <section', start);
  expect(end, 'renderActiveLane end').toBeGreaterThan(start);
  return code.slice(start, end);
}

function getBackgroundClipDragInputBlock(code: string): string {
  const start = code.indexOf('const backgroundClipDrag = usePhysicsPaintBackgroundClipDrag({');
  expect(start, 'background clip drag hook').toBeGreaterThanOrEqual(0);
  const end = code.indexOf('const backgroundResizeSourceRef', start);
  expect(end, 'background clip drag input end').toBeGreaterThan(start);
  return code.slice(start, end);
}

function getBackgroundClipResizeInputBlock(code: string): string {
  const start = code.indexOf('const backgroundClipResize = usePhysicsPaintBackgroundClipResize({');
  expect(start, 'background clip resize hook').toBeGreaterThanOrEqual(0);
  const end = code.indexOf('// Read the tick so the strip re-renders', start);
  expect(end, 'background clip resize input end').toBeGreaterThan(start);
  return code.slice(start, end);
}

describe('Phase 60 (ZOOM-05) ghost and preview geometry contract', () => {
  it('sizes every frame-scoped render ghost from the live render-body pitch, with a one-cell live-pitch floor', () => {
    const block = getActiveLaneRenderBlock(source());
    // The current-frame outline, both push armed-anchor spans, the push drag
    // ghost, the push blocked edge, the rail-set ghost and the anchor capsule
    // all cover the same frame span as the rail they preview at every zoom.
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('timelineMetrics.pitch');
    // A minimum width stays ONE CELL at the live pitch — never a pixel floor.
    expect(block).toContain('Math.max(timelineMetrics.pitch,');
  });

  it('sizes the background clip drag ghost from the live pitch peeked at event time', () => {
    const block = getBackgroundClipDragInputBlock(source());
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('const pitch = timelineZoom.metrics.peek().pitch;');
    expect(block).toContain('Math.max(pitch,');
  });

  it('sizes both background resize ghost branches from the live pitch peeked at event time', () => {
    const block = getBackgroundClipResizeInputBlock(source());
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('const pitch = timelineZoom.metrics.peek().pitch;');
    expect(block).toContain('Math.max(pitch,');
  });

  it('places the rail-set blocked-edge bar from the live pitch too', () => {
    const code = source();
    const start = code.indexOf('const railSetBlockedEdgeLeftPx = ((): number | null => {');
    expect(start).toBeGreaterThanOrEqual(0);
    const end = code.indexOf('})();', start);
    const block = code.slice(start, end);
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('timelineMetrics.pitch');
  });
});

describe('Phase 60 (ZOOM-05) sound leaves read the live pitch', () => {
  const sliceComponent = (code: string, startMarker: string, endMarker: string): string => {
    const start = code.indexOf(startMarker);
    expect(start, `${startMarker} definition`).toBeGreaterThanOrEqual(0);
    const end = code.indexOf(endMarker, start);
    expect(end, `${startMarker} end`).toBeGreaterThan(start);
    return code.slice(start, end);
  };

  it('places and sizes the stain from the pitch it reads in its own body', () => {
    const block = sliceComponent(
      source(),
      'export function PhysicsPaintSoundClipStain',
      'export function PhysicsPaintSoundClipEdges',
    );
    // Narrow leaf (efx-preact-reactivity rule 5): the stain subscribes to the
    // metrics in ITS body — the strip body gains no zoom read for it.
    expect(block).toContain('const pitch = timelineZoom.metrics.value.pitch;');
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('soundStainLeftPx(clip.startFrame, pitch)');
    expect(block).toContain('soundStainWidthPx(clip.inFrame, clip.outFrame, pitch)');
    // Source-space waveform geometry follows the same pitch.
    expect(block).toContain('sourceFrames * pitch');
    expect(block).toContain('(clip.inFrame + clip.slipOffset) * pitch');
  });

  it('sizes the edge handles from the live pitch while their own footprint stays fixed', () => {
    const block = sliceComponent(
      source(),
      'export function PhysicsPaintSoundClipEdges',
      'export function PhysicsPaintSoundDuplicateGhost',
    );
    expect(block).toContain('const pitch = timelineZoom.metrics.value.pitch;');
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('soundStainLeftPx(clip.startFrame, pitch)');
    expect(block).toContain('soundStainWidthPx(clip.inFrame, clip.outFrame, pitch)');
    // D-13 spirit: the handle keeps its own 5-8px footprint — only the stain
    // geometry scales.
    expect(block).toContain('left: `${leftPx - 3}px`');
    expect(block).toContain('leftPx + Math.max(0, widthPx - 5)');
  });

  it('sizes the duplicate ghost from the live pitch in its own body', () => {
    const block = sliceComponent(
      source(),
      'export function PhysicsPaintSoundDuplicateGhost',
      'const SOUND_DUPLICATE_PREVIEW_ELS_KEY',
    );
    expect(block).toContain('const pitch = timelineZoom.metrics.value.pitch;');
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('soundStainLeftPx(clip.startFrame, pitch)');
    expect(block).toContain('soundStainWidthPx(clip.inFrame, clip.outFrame, pitch)');
    expect(block).toContain('sourceFrames * pitch');
    expect(block).toContain('(clip.inFrame + clip.slipOffset) * pitch');
  });

  it('moves the live sound placement preview through the pitch peeked at event time', () => {
    const block = sliceComponent(
      source(),
      'const applySoundBandPreview = (clipId: string, next: SoundBandValues): void => {',
      'const startSoundBandGesture = (',
    );
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('timelineZoom.metrics.peek().pitch');
    // The preview shares the stain's placement law, at the same pitch.
    expect(block).toContain('soundStainLeftPx(next.startFrame, pitch)');
    expect(block).toContain('soundStainWidthPx(next.inFrame, next.outFrame, pitch)');
    expect(block).toContain('next.inFrame * pitch');
  });

  it('documents the viewport getter as dividing by the live pitch, not the 1x constant', () => {
    const code = source();
    expect(code).not.toContain('/ ROTO_CELL_WIDTH_PX');
    const docStart = code.indexOf('261010-ht0 F5 — module-level timeline viewport getter');
    expect(docStart).toBeGreaterThanOrEqual(0);
    const docEnd = code.indexOf('export type TimelineViewportFrames', docStart);
    expect(docEnd).toBeGreaterThan(docStart);
    const doc = code.slice(docStart, docEnd);
    expect(doc).toContain('live pitch');
    expect(doc).not.toContain('ROTO_CELL_WIDTH_PX');
  });
});

describe('Phase 60 (ZOOM-05) open-frame and reveal positioning peek the live pitch', () => {
  const effectBlock = (code: string, startMarker: string, endMarker: string): string => {
    const start = code.indexOf(startMarker);
    expect(start, `${startMarker} definition`).toBeGreaterThanOrEqual(0);
    const end = code.indexOf(endMarker, start);
    expect(end, `${startMarker} end`).toBeGreaterThan(start);
    return code.slice(start, end + endMarker.length);
  };

  it('centres the Studio-open frame on the pitch peeked inside the effect body', () => {
    const block = effectBlock(
      source(),
      'const timelineOpenPositionedRef = useRef(false);',
      '}, [props.timelineOpenFrame, props.rotoPhysicalCells.length, updateScrollbar]);',
    );
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('const pitch = timelineZoom.metrics.peek().pitch;');
    expect(block).toContain('scroller.scrollWidth < (frame + 1) * pitch');
    expect(block).toContain('frame * pitch + pitch / 2');
  });

  it('re-uses the same peeked pitch for the reveal request', () => {
    const block = effectBlock(
      source(),
      'const revealHandledNonceRef = useRef<number | null>(null);',
      '}, [props.revealRequest?.nonce, updateScrollbar]);',
    );
    expect(block).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(block).toContain('const pitch = timelineZoom.metrics.peek().pitch;');
    expect(block).toContain('scroller.scrollWidth < (frame + 1) * pitch');
    expect(block).toContain('frame * pitch + pitch / 2');
  });

  it('leaves both dependency arrays byte-identical to HEAD with no zoom reference (Pitfall 13)', () => {
    const code = source();
    const openBlock = effectBlock(
      code,
      'const timelineOpenPositionedRef = useRef(false);',
      '}, [props.timelineOpenFrame, props.rotoPhysicalCells.length, updateScrollbar]);',
    );
    const openDep = openBlock.slice(openBlock.lastIndexOf('}, ['));
    expect(openDep).toBe('}, [props.timelineOpenFrame, props.rotoPhysicalCells.length, updateScrollbar]);');
    expect(openDep).not.toContain('timelineZoom');
    expect(openDep).not.toContain('metrics');
    const revealBlock = effectBlock(
      code,
      'const revealHandledNonceRef = useRef<number | null>(null);',
      '}, [props.revealRequest?.nonce, updateScrollbar]);',
    );
    const revealDep = revealBlock.slice(revealBlock.lastIndexOf('}, ['));
    expect(revealDep).toBe('}, [props.revealRequest?.nonce, updateScrollbar]);');
    expect(revealDep).not.toContain('timelineZoom');
    expect(revealDep).not.toContain('metrics');
  });
});

describe('Phase 60 (ZOOM-05) interaction-surface conversion contract', () => {
  it('every converted projection, hook input and ghost region reads the live pitch and no legacy strip pitch constant', () => {
    const code = source();
    const sliceBetween = (startMarker: string, endMarker: string): string => {
      const start = code.indexOf(startMarker);
      expect(start, `${startMarker} definition`).toBeGreaterThanOrEqual(0);
      const end = code.indexOf(endMarker, start);
      expect(end, `${startMarker} end`).toBeGreaterThan(start);
      const block = code.slice(start, end);
      expect(block, startMarker).not.toContain('ROTO_CELL_WIDTH_PX');
      return block;
    };

    // ZOOM-05: the push and batch-move projections divide pointer travel by
    // the live pitch, peeked at event time (never a subscribed read).
    expect(sliceBetween(
      'const pushDragApi = usePhysicsPaintPushDrag<RotoPushPublication>({',
      'clampDestination: (proposedDeltaFrames, direction) => {',
    )).toContain('timelineZoom.metrics.peek().pitch');
    expect(sliceBetween(
      'const railSetDragApi = usePhysicsPaintRailSetDrag<RotoRailSetMovePublication>({',
      'clampDelta: (proposedDelta) => {',
    )).toContain('timelineZoom.metrics.peek().pitch');

    // RESEARCH Pitfall 6: the cross-track port receives the already-scaled
    // pitch and no `zoom`, so the hook applies the pitch exactly once.
    const crossTrackInput = sliceBetween(
      'const crossTrackDrag = usePhysicsPaintCrossTrackDrag({',
      "layerId: props.layerId ?? '',",
    );
    expect(crossTrackInput).toContain('framePitch: timelineZoom.metrics.peek().pitch,');
    expect(crossTrackInput).not.toContain('zoom:');

    // The ghost region (current-frame outline + every drag ghost) rides the
    // render-body metrics read, not the 1x constant.
    const ghostRegion = getActiveLaneRenderBlock(code);
    expect(ghostRegion).not.toContain('ROTO_CELL_WIDTH_PX');
    expect(ghostRegion).toContain('timelineMetrics.pitch');
  });
});

describe('Phase 60 (ZOOM-05) scaled rail gap contract', () => {
  it('passes the scaled cell gap to both rails alongside the live pitch', () => {
    const code = source();
    // Phase 60 (ZOOM-05): the real consumer set is EXACTLY five render sites —
    // both rails, the active motion block and both track rows. The authority
    // audit pins the same count, so a sixth site (or a dropped one) fails both.
    expect(code.split('frameGap={timelineMetrics.cellGap}').length - 1).toBe(5);
    const keyRailStart = code.indexOf('<PhysicsPaintKeyRail');
    const loopRailStart = code.indexOf('<PhysicsPaintLoopClipRail');
    expect(keyRailStart).toBeGreaterThanOrEqual(0);
    expect(loopRailStart).toBeGreaterThan(keyRailStart);
    const keyRailBlock = code.slice(keyRailStart, code.indexOf('/>', keyRailStart));
    const loopRailBlock = code.slice(loopRailStart, code.indexOf('/>', loopRailStart));
    for (const block of [keyRailBlock, loopRailBlock]) {
      expect(block).toContain('framePitch={timelineMetrics.pitch}');
      expect(block).toContain('frameGap={timelineMetrics.cellGap}');
    }
  });
});

describe('Phase 60 (ZOOM-05) track-row and motion-block pitch contract', () => {
  const rowPath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintTrackRow.tsx');
  const rowSource = () => readFileSync(rowPath, 'utf8');

  it('passes the live pitch and gap to both non-active rows and the active motion block', () => {
    const code = source();

    // Both PhysicsPaintTrackRow renders (the non-active paint row and the fixed
    // Background row) carry the live pair beside the strip's one metrics read.
    const rowStarts: number[] = [];
    for (
      let index = code.indexOf('<PhysicsPaintTrackRow');
      index !== -1;
      index = code.indexOf('<PhysicsPaintTrackRow', index + 1)
    ) {
      rowStarts.push(index);
    }
    expect(rowStarts).toHaveLength(2);
    for (const start of rowStarts) {
      const block = code.slice(start, code.indexOf('/>', start));
      expect(block).toContain('framePitch={timelineMetrics.pitch}');
      expect(block).toContain('frameGap={timelineMetrics.cellGap}');
    }

    // The active track's expanded motion block carries the same pair.
    const motionStart = code.indexOf('<TimelineMotionBlock');
    expect(motionStart).toBeGreaterThanOrEqual(0);
    const motionBlock = code.slice(motionStart, code.indexOf('/>', motionStart));
    expect(motionBlock).toContain('framePitch={timelineMetrics.pitch}');
    expect(motionBlock).toContain('frameGap={timelineMetrics.cellGap}');
  });

  it('requires the pair on the row and the motion block, and declares no row pitch constant', () => {
    const row = rowSource();
    expect(row).toContain('readonly framePitch: number;');
    expect(row).toContain('readonly frameGap: number;');
    // Phase 60 (ZOOM-05): the module-private 18px authority is gone.
    expect(row).not.toContain('ROW_CELL_WIDTH_PX');
    expect(row).not.toMatch(/const\s+[A-Z_]*(CELL_WIDTH|PITCH)[A-Z_]*\s*=/);
  });
});

function getMediaQueryBlock(styles: string, query: string): string {
  const start = styles.indexOf(query);
  if (start === -1) return '';
  let depth = 0;
  let end = start;
  for (let i = start; i < styles.length; i += 1) {
    if (styles[i] === '{') depth += 1;
    if (styles[i] === '}') {
      depth -= 1;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  return styles.slice(start, end);
}

describe('PhysicsPaintWorkflowStrip dynamic band stack contract (36.15-06 task 2 / 47-01 UAT round 3)', () => {
  it('makes the strip shell and studio grid third track dynamic (auto) with no legacy fixed-height literals', () => {
    const styles = css();
    // 47-01 UAT round 3: the strip height is DYNAMIC — set inline by the
    // component (default = exactly enough for every track row + the Bg row,
    // capped at 270px; the top-edge drag handle resizes within [1 row, full
    // content height]). The fixed 264px band is gone; the studio grid third
    // track is `auto` so the canvas row absorbs the difference.
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('position: relative');
    expect(getCssRuleBlock(styles, '.physics-paint-studio {')).toContain('grid-template-rows: minmax(58px, auto) minmax(0, 1fr) auto');
    expect(styles).not.toContain('height: 256px');
    expect(styles).not.toContain('height: 260px');
    expect(styles).not.toContain('height: 264px');
  });

  it('declares the dynamic 46/1/28/flex/34/14 band geometry with zeroed strip padding and gap', () => {
    const styles = css();
    const strip = getCssRuleBlock(styles, '.physics-paint-workflow-strip {');
    expect(strip).toContain('gap: 0');
    expect(strip).toContain('padding: 0 12px');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-header {')).toContain('height: 46px');
    const timeline = getCssRuleBlock(styles, '.physics-paint-timeline {');
    expect(timeline).toContain('border-top: 1px');
    expect(timeline).toContain('min-height: 0');
    const region = getCssRuleBlock(styles, '.physics-paint-rows-region {');
    expect(region).toContain('flex: 1 1 auto');
    expect(region).toContain('min-height: 0');
    const lane = getCssRuleBlock(styles, '.physics-paint-lane {');
    expect(lane).toContain('height: 31px');
    expect(lane).not.toContain('min-height');
    expect(lane).not.toContain('padding: 8px 0');
    const actionRow = getCssRuleBlock(styles, '.physics-paint-roto-action-row {');
    expect(actionRow).toContain('height: 34px');
    expect(actionRow).toContain('display: flex');
    expect(actionRow).toContain('min-width: 0');
    expect(actionRow).toContain('overflow-x: auto');
    expect(actionRow).not.toContain('min-width: 2160px');
    expect(getCssRuleBlock(styles, '.physics-paint-timeline-scrollbar {')).toContain('height: 14px');
    // Bigger bottom action-row icons (user feedback): 26px-high buttons.
    expect(getCssRuleBlock(styles, '.physics-paint-roto-key-icon-button {')).toContain('height: 26px');
  });

  it('keeps the action row fixed outside the ruler-and-lane scroll container', () => {
    const code = source();
    const scrollIndex = code.indexOf('class="physics-paint-timeline-scroll"');
    const scrollEnd = getMatchingDivEnd(code, code.lastIndexOf('<div', scrollIndex));
    // 47-01 mockup redesign: the active lane source now lives in the reusable
    // `renderActiveLane()` helper, mounted inside the rows-region here — so the
    // mount point, not the lane class string, is the scroll-containment anchor.
    const laneMountIndex = code.indexOf('renderActiveLane()', scrollIndex);
    const actionRowIndex = code.indexOf('class="physics-paint-roto-action-row"', laneMountIndex);
    const utilitiesIndex = code.indexOf('physics-paint-roto-key-utilities', actionRowIndex);
    const scrollbarIndex = code.indexOf('class="physics-paint-timeline-scrollbar"', utilitiesIndex);
    for (const index of [scrollIndex, scrollEnd, laneMountIndex, actionRowIndex, utilitiesIndex, scrollbarIndex]) {
      expect(index).toBeGreaterThanOrEqual(0);
    }
    expect(laneMountIndex).toBeLessThan(scrollEnd);
    expect(actionRowIndex).toBeGreaterThan(scrollEnd);
    expect(utilitiesIndex).toBeGreaterThan(actionRowIndex);
    expect(scrollbarIndex).toBeGreaterThan(utilitiesIndex);
    expect(code.slice(scrollIndex, scrollEnd)).not.toContain('physics-paint-roto-action-row');
    expect(code.slice(scrollIndex, scrollEnd)).toContain('renderActiveLane()');
  });

  it('makes the timeline scroll container focusable so Cmd+Z/Cmd+Shift+Z routing survives rail commits (43.4 defect 7)', () => {
    const code = source();
    const scrollIndex = code.indexOf('class="physics-paint-timeline-scroll"');
    expect(scrollIndex).toBeGreaterThanOrEqual(0);
    const openingTagStart = code.lastIndexOf('<div', scrollIndex);
    const openingTagEnd = code.indexOf('>', openingTagStart);
    const openingTag = code.slice(openingTagStart, openingTagEnd + 1);
    // After Delete Key Rail the focused rail button is removed and focus would
    // fall to body, where keydown never bubbles through the Studio section's
    // undo/redo handler. tabIndex={-1} makes the Defect 6 restoration succeed
    // and keeps focus on a Studio element for one shared routing path.
    expect(openingTag).toContain('tabIndex={-1}');
  });

  it('removes the 860px responsive collapse and declares D-18 horizontal scroll on the strip shell', () => {
    const styles = css();
    const query = getMediaQueryBlock(styles, '@media (max-width: 860px)');
    // 261130: the 860px block is fully retired — its last rule centered the
    // engine-status pill, so nothing reflows at that width anymore.
    expect(query).toBe('');
    expect(query).not.toContain('.physics-paint-workflow-strip');
    expect(query).not.toContain('.physics-paint-right-panel');
    expect(query).not.toContain('.physics-paint-studio');
    const strip = getCssRuleBlock(styles, '.physics-paint-workflow-strip {');
    expect(strip).toContain('overflow-x: auto');
    expect(strip).toContain('overflow-y: hidden');
  });

  it('keeps the drag machinery identifiers intact after the restructure (guardrail)', () => {
    const code = source();
    for (const identifier of ['data-roto-app-frame', 'data-roto-kind', 'data-roto-key-id', 'classifyRotoDragTarget', 'elementFromPoint', 'setPointerCapture']) {
      expect(code).toContain(identifier);
    }
  });
});

describe('PhysicsPaintWorkflowStrip top bar regrouping contract (36.15-08, UAT Gap A)', () => {
  it('orders the top bar as navigation, playback, capsule, Close with no interpolation pill, Tools menu, or header key actions (260911-s1j follow-up)', () => {
    const header = getHeaderBlock(source());
    const navigationIndex = header.indexOf('physics-paint-pill--navigation');
    const playbackIndex = header.indexOf('physics-paint-pill--playback');
    const capsuleIndex = header.indexOf('<PhysicsPaintWorkflowLiveStatus');
    const closeIndex = header.indexOf('aria-label="Close"');
    for (const index of [navigationIndex, playbackIndex, capsuleIndex, closeIndex]) {
      expect(index).toBeGreaterThanOrEqual(0);
    }
    expect(playbackIndex).toBeGreaterThan(navigationIndex);
    expect(capsuleIndex).toBeGreaterThan(playbackIndex);
    expect(closeIndex).toBeGreaterThan(capsuleIndex);
    expect(header).not.toContain('physics-paint-pill--interpolation');
    // 43.5-02: the ToolCase button (dynamic aria-label carrying live
    // interpolation state) and the relocated Key Spacing form now live in the
    // header block inside the toolbox popover, so the apply-spacing pill is
    // expected present there — no legacy Tools dropdown machinery remains.
    expect(header).toContain('physics-paint-pill--apply-spacing');
    expect(header).toContain('physics-paint-toolbox-section-heading');
    for (const removed of ['aria-label="Tools"', 'physics-paint-tools-menu', 'physics-paint-tools-trigger', 'physics-paint-tools-dropdown', 'aria-label="Add key"', 'aria-label="Duplicate key"', 'physics-paint-mode-label']) {
      expect(header).not.toContain(removed);
    }
  });

  it('removes the Tools dropdown machinery and its CSS outright', () => {
    const code = source();
    // The obsolete top-bar Tools dropdown is gone. (260911-s1j also retired
    // the 47-01 track-row ⋯ tools state — no toolsOpen machinery remains.)
    // 261107: aria-haspopup is no longer a Tools-only marker — the Animate
    // channel menu legitimately carries it — so the retired identifiers alone
    // prove the machinery is gone.
    for (const removed of ['toolsMenuRef', 'physics-paint-tools-menu', 'physics-paint-tools-trigger', 'physics-paint-tools-dropdown', 'aria-label="Tools"']) {
      expect(code).not.toContain(removed);
    }
    expect(code).not.toContain('toolsOpenTrackId');
    const styles = css();
    for (const removed of ['.physics-paint-tools-menu', '.physics-paint-tools-trigger', '.physics-paint-tools-dropdown']) {
      expect(styles).not.toContain(removed);
    }
  });

  it('removes the interpolation mode dropdown outright — no select, no mode options (260911-s1j follow-up)', () => {
    const code = source();
    expect(code).not.toContain('aria-label="Interpolation mode"');
    expect(code).not.toContain('<select');
    expect(code).not.toContain('<option');
    expect(code).not.toContain('value="duplicate"');
    expect(code).not.toContain('value="blend"');
  });

  it('orders the bottom action row as layer, Key chip, Add key, Create rail, Insert, Delete, Duplicate, Copy, Paste (Key Spacing relocated to the popover)', () => {
    const row = getActionRowBlock(source());
    const layerIndex = row.indexOf('physics-paint-roto-key-layer');
    const chipIndex = row.indexOf('physics-paint-roto-key-context');
    const addIndex = row.indexOf('aria-label="Add key"');
    const railIndex = row.indexOf('aria-label="Create rail"');
    const insertIndex = row.indexOf(getActionAriaLabelToken('Insert key before'));
    const deleteIndex = row.indexOf(getActionAriaLabelToken('Delete Frame'));
    const duplicateIndex = row.indexOf(getActionAriaLabelToken('Duplicate key'));
    const copyIndex = row.indexOf(getActionAriaLabelToken('Copy key'));
    const pasteIndex = row.indexOf(getActionAriaLabelToken('Paste key'));
    for (const index of [layerIndex, chipIndex, addIndex, railIndex, insertIndex, deleteIndex, duplicateIndex, copyIndex, pasteIndex]) {
      expect(index).toBeGreaterThanOrEqual(0);
    }
    expect(chipIndex).toBeGreaterThan(layerIndex);
    expect(addIndex).toBeGreaterThan(chipIndex);
    expect(railIndex).toBeGreaterThan(addIndex);
    expect(insertIndex).toBeGreaterThan(railIndex);
    expect(deleteIndex).toBeGreaterThan(insertIndex);
    expect(duplicateIndex).toBeGreaterThan(deleteIndex);
    expect(copyIndex).toBeGreaterThan(duplicateIndex);
    expect(pasteIndex).toBeGreaterThan(copyIndex);
    // 43.5-02 Task 2: the Set Key Space form moved into the toolbox popover,
    // so it no longer terminates the bottom action row.
    expect(row).not.toContain('physics-paint-pill--apply-spacing');
    expect(getHeaderBlock(source())).toContain('physics-paint-pill--apply-spacing');
  });

  it('guards the relocated Add key and Duplicate actions with the empty-key/duplicate ports', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('onAddRotoKey?: () => void');
    expect(code).toContain('canAddEmptyKey');
    expect(code).toContain('addEmptyKeyDisabledReason');
    expect(code).toContain('roto-key-action-reason-add');
    expect(code).toContain('roto-key-action-reason-duplicate');
  });

  it('converts the relocated Set Key Space form to the guarded pattern with a styled tooltip and no native disabled/title', () => {
    const header = getHeaderBlock(source());
    const spacingIndex = header.indexOf('physics-paint-pill--apply-spacing');
    expect(spacingIndex).toBeGreaterThanOrEqual(0);
    const formEnd = header.indexOf('</form>', spacingIndex);
    const form = header.slice(spacingIndex, formEnd === -1 ? header.length : formEnd);
    expect(form.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(form).not.toContain('title=');
    // 52.2-03 (D-23): the guarded pattern now travels as NumericStepper props
    // (camelCase in source) — no native disabled lands in the form markup.
    expect(form).toContain('ariaDisabled={!props.canApplyForceSpacing');
    expect(form).toContain('ariaLabel="Empty frames between real keys"');
    expect(form).toContain('aria-label="Apply force spacing"');
    expect(form).toContain('>Apply</button>');
    expect(header).toContain("buildGuardedActionTooltipCopy('Set empty physical frames between real Roto keys'");
    expect(header).toContain('PhysicsPaintStyledTooltip');
    // The submit handler keeps its verbatim mutation-lock guard.
    expect(source()).toContain('if (props.ready === false || props.mutationLocked || !forceSpacingAvailable) return;');
  });

  it('renders one Key Spacing scope line under the heading only when a rail set is active (43.6-05 M5, D-26)', () => {
    const code = source();
    const header = getHeaderBlock(code);
    const headingIndex = header.indexOf('<div class="physics-paint-toolbox-section-heading">Key Spacing</div>');
    expect(headingIndex).toBeGreaterThanOrEqual(0);
    // The scope line sits directly under the Key Spacing heading and above the
    // relocated controls — one Body-role line, no panel or divider.
    const scopeLineIndex = header.indexOf('physics-paint-toolbox-scope-line', headingIndex);
    expect(scopeLineIndex).toBeGreaterThan(headingIndex);
    const controlsIndex = header.indexOf('physics-paint-pill--apply-spacing', headingIndex);
    expect(controlsIndex).toBeGreaterThan(scopeLineIndex);
    // The line is the D-27 set copy verbatim — the same string the capsule
    // shows, fed through the static-chrome prop (one mapper authority).
    expect(code).toContain('forceSpacingScopeLine={railSetCopy}');
    expect(code).toContain('props.forceSpacingScopeLine ? (');
    // The static chrome declares the nullable scope-line port; with no set the
    // line is absent — no placeholder, no reserved space.
    expect(getStaticChromePropsInterface(code)).toContain('forceSpacingScopeLine: string | null');
    const styles = css();
    const scopeLineRule = getCssRuleBlock(styles, '.physics-paint-toolbox-scope-line {');
    expect(scopeLineRule).toContain('color: #9ca3af');
    expect(scopeLineRule).toContain('font-variant-numeric: tabular-nums');
  });
});

describe('PhysicsPaintWorkflowStrip clipping guard contract (36.15-08, UAT Gap B)', () => {
  it('maps all header tooltips from the top region to viewport-computed below placement', () => {
    const header = getHeaderBlock(source());
    const headerTopRegionCount = (header.match(/region="top"/g) ?? []).length;
    const allTopRegionCount = (source().match(/region="top"/g) ?? []).length;
    // Close declares the header region in this block (the interpolation pill
    // left with its dropdown — 260911-s1j follow-up); the extracted
    // status-capsule child declares the same region at its owner.
    expect(headerTopRegionCount).toBe(1);
    expect(allTopRegionCount).toBe(2);
    const styles = css();
    const surface = getCssRuleBlock(styles, '.physics-paint-styled-tooltip {');
    const belowNotch = getCssRuleBlock(styles, '.physics-paint-styled-tooltip--below .physics-paint-styled-tooltip-notch {');
    expect(surface).toContain('position: fixed');
    expect(belowNotch).toContain('border-bottom: 6px solid var(--color-tooltip-bg)');
  });
});

describe('PhysicsPaintWorkflowStrip Gap E cosmetic contract (36.15-09, UAT Gap E)', () => {
  it('renames the Set Key Space label to Key spacing in the relocated popover form', () => {
    const header = getHeaderBlock(source());
    expect(header).toContain('<span class="physics-paint-roto-key-icon-label">Key spacing</span>');
    expect(header).not.toContain('<span class="physics-paint-roto-key-icon-label">Space</span>');
  });

  it('removes the doubled ring artifact from the Apply submit by dropping its 999px pill radius', () => {
    const styles = css();
    const apply = getCssRuleBlock(styles, '.physics-paint-roto-force-spacing-apply {');
    expect(apply).not.toBe('');
    // The 999px pill cap inside the 999px form pill produced a second
    // concentric ring at the button's right edge; the submit is a 4px
    // rounded rect like the adjacent number input.
    expect(apply).not.toContain('border-radius: 999px');
    expect(apply).toContain('border-radius: 4px');
  });

  it('paints the cursor/selection as a bright white border plus glow, never an orange fill', () => {
    const styles = css();
    const current = getCssRuleBlock(styles, '.physics-paint-roto-cells .physics-paint-roto-cell.current,');
    expect(current).not.toBe('');
    // v2.0.1 UAT: keys, in-betweens and empty frames all need a visible
    // marker; the white border + glow + brightness is that marker. No fill,
    // no outline box, no size change, no squared radius.
    expect(current).toContain('border-color: #EAF0FF !important');
    // The marker is a WHITE ring under a white glow: a rail-coloured glow on
    // green keys was invisible, so multi-selected keys painted no visible glow
    // (quick 261124 glow fix). No CSS filter — WebKit's 110% filter region
    // clipped the glow and could skip the repaint entirely.
    expect(current).toContain('0 0 0 1px rgba(234, 240, 255, 0.92)');
    expect(current).toContain('0 0 8px 2px rgba(234, 240, 255, 0.6)');
    expect(current).not.toContain('filter:');
    expect(current).not.toContain('var(--rail-line');
    expect(current).not.toContain('background:');
    expect(current).not.toContain('#f5a623');
    expect(current).not.toContain('outline:');
    expect(current).not.toMatch(/z-index:\s*[1-9]\d*;/);
  });

  it('paints a selected rail line in a very light tint of its own colour', () => {
    const styles = css();
    const selected = getCssRuleBlock(
      styles,
      '.physics-paint-rail-target[data-rail-selected="true"] .physics-paint-rail-segment {',
    );
    expect(selected).not.toBe('');
    expect(selected).toContain('background: var(--rail-line-light, #C5E27B)');
    expect(selected).toContain('box-shadow: 0 0 6px var(--rail-line, #6C8A35)');
    // Each rail family owns its light tint (a 35% white mix — a tint, not a
    // near-white wash).
    for (const light of ['#C5E27B', '#F8C570', '#B395F9', '#77BEFF']) {
      expect(styles).toContain(`--rail-line-light: ${light}`);
    }
  });

  it('retires the 48-06 per-fill current fills in favour of the ring treatment', () => {
    const styles = css();
    // v2.0.1 v7: no per-family selection fill survives — the inset ring plus
    // brightness is the only selection treatment for every fill family.
    expect(styles).not.toContain('.physics-paint-roto-cell.roto-fill-cached.current');
    expect(styles).not.toContain('.physics-paint-roto-cell.roto-fill-empty.current');
    expect(styles).not.toContain('.physics-paint-roto-cell.roto-fill-generated.current');
    expect(styles).not.toContain('background: #86c55a !important;');
    expect(styles).not.toContain('background: #a0adbb !important;');
    expect(styles).not.toContain('background: #4d98f9 !important;');
    expect(styles).not.toContain('background: #f5a623 !important;');
  });
});

describe('PhysicsPaintWorkflowStrip Gap F grouping and casing contract (36.15-10, UAT Gap F)', () => {
  it('renders two visually separated bottom-row groups in order: identity, tools (Key Spacing relocated to the popover)', () => {
    const row = getActionRowBlock(source());
    const identityIndex = row.indexOf('physics-paint-roto-key-identity');
    const utilitiesIndex = row.indexOf('physics-paint-roto-key-utilities');
    for (const index of [identityIndex, utilitiesIndex]) {
      expect(index).toBeGreaterThanOrEqual(0);
    }
    expect(utilitiesIndex).toBeGreaterThan(identityIndex);
    // The identity group is its OWN group: it closes before the tools group
    // opens, so the layer name + Key chip are not fused with the tool icons.
    const identityCloseIndex = row.indexOf('</div>', identityIndex);
    expect(identityCloseIndex).toBeGreaterThanOrEqual(0);
    expect(identityCloseIndex).toBeLessThan(utilitiesIndex);
    // 43.5-02 Task 2: the Key Spacing form moved into the toolbox popover,
    // so the bottom row holds exactly the identity and tools groups; the
    // form lives in the header block behind the ToolCase button.
    expect(row).not.toContain('physics-paint-pill--apply-spacing');
    expect(getHeaderBlock(source())).toContain('physics-paint-pill--apply-spacing');
    // The identity group carries the layer name and the Key chip.
    const identity = row.slice(identityIndex, identityCloseIndex);
    expect(identity).toContain('physics-paint-roto-key-layer');
    expect(identity).toContain('physics-paint-roto-key-context');
  });

  it('separates the bottom-row groups with 261104 tight spacing and a bare identity chip', () => {
    const styles = css();
    // 261104: 4px gaps and a borderless/transparent identity chip.
    const actionRow = getCssRuleBlock(styles, '.physics-paint-roto-action-row {');
    expect(actionRow).toContain('gap: 4px');
    const identity = getCssRuleBlock(styles, '.physics-paint-roto-key-identity {');
    expect(identity).not.toBe('');
    expect(identity).not.toMatch(/border:\s*1px/);
    expect(identity).not.toContain('#20262d');
    // The 34px band stays intact; the strip shell is dynamic (47-01 UAT round 3).
    expect(actionRow).toContain('height: 34px');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
  });

  it('renders bottom-row tool labels lowercase by opting the icon buttons out of the global uppercase button rule', () => {
    const styles = css();
    // The global `button { text-transform: uppercase }` rule (studio chrome)
    // rendered the short labels as CAPS; the bottom-row icon buttons opt out.
    const button = getCssRuleBlock(styles, '.physics-paint-roto-key-icon-button {');
    expect(button).toContain('text-transform: none');
    // Source labels stay lowercase single words. Delete is icon-only (43.5-05
    // smoke UX5) so it carries no visible label here.
    const row = getActionRowBlock(source());
    for (const label of ['Key', 'Duplicate', 'Insert', 'Copy', 'Paste']) {
      expect(row).toContain(`<span class="physics-paint-roto-key-icon-label">${label}</span>`);
    }
  });

  it("renders the Key spacing submit as 'Apply' (not 'APPLY')", () => {
    const header = getHeaderBlock(source());
    expect(header).toContain('>Apply</button>');
    expect(header).not.toContain('>APPLY</button>');
    const styles = css();
    const apply = getCssRuleBlock(styles, '.physics-paint-roto-force-spacing-apply {');
    expect(apply).toContain('text-transform: none');
  });
});

describe('PhysicsPaintWorkflowStrip Gap G bottom-row polish contract (36.15-11, UAT Gap G-2/G-3)', () => {
  it('renders the tools group on the bare band with no background block or pill border', () => {
    const styles = css();
    const utilities = getCssRuleBlock(styles, '.physics-paint-roto-key-utilities {');
    expect(utilities).not.toBe('');
    // UAT Gap G-2: the background block/pill behind the tools group is gone.
    expect(utilities).toContain('background: transparent');
    expect(utilities).not.toMatch(/border:\s*1px/);
    expect(utilities).not.toContain('#20262d');
    // 261104: the identity chip is bare too — no pill border or background.
    const identity = getCssRuleBlock(styles, '.physics-paint-roto-key-identity {');
    expect(identity).not.toMatch(/border:\s*1px/);
    expect(identity).not.toContain('#20262d');
  });

  it('vertically centers all three bottom-row groups within the 34px band', () => {
    const styles = css();
    const actionRow = getCssRuleBlock(styles, '.physics-paint-roto-action-row {');
    expect(actionRow).toContain('align-items: center');
    expect(actionRow).toContain('height: 34px');
    for (const selector of ['.physics-paint-roto-key-identity {', '.physics-paint-roto-key-utilities {']) {
      const group = getCssRuleBlock(styles, selector);
      expect(group).not.toBe('');
      expect(group).toContain('align-items: center');
    }
    // The bare tools group fits the band exactly: no taller than the 26px
    // icon buttons (the retired pill's padding + border pushed it to 30px,
    // which is what threw the row off-center, UAT Gap G-3).
    expect(getCssRuleBlock(styles, '.physics-paint-roto-key-utilities {')).toContain('height: 26px');
    // The 34px band stays intact; the strip shell is dynamic (47-01 UAT round 3).
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
  });
});

describe('PhysicsPaintWorkflowStrip Gap H band and lane contract (36.15-12, UAT Gap H-5/H-6)', () => {
  it('offsets the timeline lane from the left edge so the selected frame-0 cell renders its full inset ring', () => {
    const styles = css();
    // v2.0.1 v7: the 6px content gutter is the shared horizontal origin — the
    // ruler, lane, and action row all start after it, so the 18px pitch and
    // the ruler-to-cell alignment stay consistent and the frame-0 cell's
    // inset ring is never clipped by the scroll edge.
    const scroll = getCssRuleBlock(styles, '.physics-paint-timeline-scroll {');
    expect(scroll).toContain('padding-left: 6px');
    // The lane geometry itself remains projection-derived with 18px abutting
    // cells and 54px ticks; CSS owns no fixed extent fallback.
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cells {')).not.toContain('grid-template-columns');
    const lane = getCssRuleBlock(styles, '.physics-paint-lane {');
    expect(lane).not.toContain('grid-template-columns');
    expect(lane).not.toContain('padding-left');
    expect(getCssRuleBlock(styles, '.physics-paint-ruler {')).not.toContain('padding-left');
    // Phase 60 (D-09): the tick basis is resolved in the strip, never fixed here.
    expect(getCssRuleBlock(styles, '.physics-paint-ruler-tick {')).not.toContain('54px');
  });

  it('locks the 34px action-row band with the dynamic strip shell and every other band unchanged', () => {
    const styles = css();
    // 47-01 UAT round 3: the fixed 264px band sum is gone — the strip shell
    // height is DYNAMIC (inline, default = exactly enough for every track row
    // + the Bg row, capped at 270px; drag handle resizes within [1 row, full
    // content height]). The ruler, action row and scrollbar keep their Plan 06
    // heights; the rows-region flex-fills the remaining height and scrolls.
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-header {')).toContain('height: 46px');
    // 52.5-01b D-07: the ruler band is 36px (28 -> 36 for the sound stain).
    expect(getCssRuleBlock(styles, '.physics-paint-ruler {')).toContain('height: 36px');
    expect(getCssRuleBlock(styles, '.physics-paint-rows-region {')).toContain('flex: 1 1 auto');
    expect(getCssRuleBlock(styles, '.physics-paint-rows-region {')).toContain('min-height: 0');
    expect(getCssRuleBlock(styles, '.physics-paint-lane {')).toContain('height: 31px');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-action-row {')).toContain('height: 34px');
    expect(getCssRuleBlock(styles, '.physics-paint-timeline-scrollbar {')).toContain('height: 14px');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
    expect(getCssRuleBlock(styles, '.physics-paint-studio {')).toContain('grid-template-rows: minmax(58px, auto) minmax(0, 1fr) auto');
    // No other historical literal may survive: the retired 155px and 161px totals are gone.
    expect(styles).not.toContain('height: 155px');
    expect(styles).not.toContain('height: 161px');
  });

  it('vertically centers the three 26px groups with visible top and bottom padding in the 34px band', () => {
    const styles = css();
    const actionRow = getCssRuleBlock(styles, '.physics-paint-roto-action-row {');
    expect(actionRow).toContain('display: flex');
    expect(actionRow).toContain('align-items: center');
    // All three groups stay 26px so the 34px band keeps clear padding around
    // each centered group (Gap I-1 then weights that clearance to the bottom
    // via the action row's 6px padding-bottom — see the Gap I contract).
    expect(getCssRuleBlock(styles, '.physics-paint-roto-key-identity {')).toContain('height: 26px');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-key-utilities {')).toContain('height: 26px');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-action-row .physics-paint-pill {')).toContain('height: 26px');
  });
});

describe('PhysicsPaintWorkflowStrip Gap I action-row padding contract (36.15-13, UAT Gap I-1)', () => {
  it('keeps the 34px action-row band with the 261104 1px bottom padding', () => {
    const styles = css();
    const actionRow = getCssRuleBlock(styles, '.physics-paint-roto-action-row {');
    // 261104: bottom padding reduced from 6px to 1px.
    expect(actionRow).toContain('padding-bottom: 1px');
    // The stylesheet sets box-sizing: border-box globally, so the padding
    // shrinks the content box instead of growing the band: the 34px band stays
    // intact and the strip shell stays dynamic (47-01 UAT round 3).
    expect(actionRow).toContain('height: 34px');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
    expect(getCssRuleBlock(styles, '.physics-paint-studio {')).toContain('grid-template-rows: minmax(58px, auto) minmax(0, 1fr) auto');
    expect(styles).not.toContain('height: 155px');
  });
});

describe('PhysicsPaintWorkflowStrip loop resolution wiring (43-02, Pitfall 7)', () => {
  it('declares the optional loop resolution context prop', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('rotoLoopResolutionContext?:');
  });

  it('derives linked repetition cells and exact source-position spacing proxies for the visible frame window only', () => {
    const code = source();
    // Both lazy projections stay keyed to frameCells — never a full-range scan
    // of any loop's effective range.
    expect(code).toContain('resolveRotoVisibleFrameResolutions(');
    expect(code).toContain('resolveRotoVisibleSpacingProxies(');
    expect(code).toContain('buildRotoSpacingProxySourceIndex(loopResolutionContext, frameCells.length)');
    for (const helperName of ['resolveRotoVisibleFrameResolutions(', 'resolveRotoVisibleSpacingProxies(']) {
      const helperCall = code.indexOf(helperName);
      const callBlock = code.slice(helperCall, code.indexOf(')', helperCall) + 200);
      expect(callBlock).toContain('frameCells');
    }
  });

  it('gates drag eligibility and tooltips through the exhaustiveness-checked resolution mappers', () => {
    const code = source();
    const mapBlock = getRotoMapBlock(code);
    // Drag stays real-key-only: virtual occurrences never start a drag even
    // when a loop resolution context is present (D-11/D-23).
    expect(mapBlock).toContain('getRotoFrameKeyInteraction(');
    expect(mapBlock).toContain('dragEligible');
    // Linked cells keep their existing fill while product tooltip/aria copy
    // consumes the typed resolution and compact source-count index.
    expect(mapBlock).toContain('getRotoResolutionCellTooltipKind(');
    expect(mapBlock).toContain('getRotoResolutionCellTooltipCopy(');
    expect(mapBlock).toContain("frameResolution?.kind === 'linked-generated'");
    expect(mapBlock).toContain("frameResolution?.kind === 'linked-gap'");
    expect(mapBlock).toContain('const cellBaseAriaLabel = isSpacingProxySelected');
    expect(mapBlock).toContain('const cellAriaLabel = cellPresentation.ariaLabel');
  });

  it('issues exactly one resolution query per visible frame for a huge-repeat loop (D-32)', () => {
    const context = derivePhysicPaintRotoLoopRanges({
      identities: [
        { keyId: 'A', appFrame: 10 },
        { keyId: 'B', appFrame: 11 },
        { keyId: 'C', appFrame: 12 },
        { keyId: 'D', appFrame: 13 },
        { keyId: 'E', appFrame: 14 },
      ],
      loopClips: [{
        loopId: 'L1',
        placementStart: 10,
        sourceKeyIds: ['A', 'B', 'C', 'D', 'E'],
        repeat: 100000,
        mode: 'static',
      }],
      capacity: 600,
      interpolationEnabled: false,
    });
    // A bounded 120-frame query sample inside the capacity-truncated repeat
    // issues exactly one lazy query per requested physical frame (43.4 defect 1).
    const visibleWindow = Array.from({ length: 120 }, (_, index) => 480 + index);
    const query = vi.fn(resolvePhysicPaintRotoLoopFrame);
    const resolutions = resolveRotoVisibleFrameResolutions(context, visibleWindow, query);

    expect(query).toHaveBeenCalledTimes(visibleWindow.length);
    expect(resolutions.size).toBe(visibleWindow.length);
    expect(resolutions.get(480)).toMatchObject({
      kind: 'linked',
      loopId: 'L1',
      sourceIndex: (480 - 10) % 5,
      repeatInstance: Math.floor((480 - 10) / 5),
    });
  });
});


describe('PhysicsPaintWorkflowStrip corrected Loop Clip ownership (43-11)', () => {
  it('keeps only the integrated rail inside the unchanged physical row', () => {
    const code = source();
    const rulerIndex = code.indexOf('class="physics-paint-ruler"');
    // 47-01 mockup redesign: the lane source lives in the reusable
    // `renderActiveLane()` helper (rendered after the ruler in the DOM), so the
    // rail/cells containment assertions anchor to that helper instead of a
    // global source offset.
    const laneFnIndex = code.indexOf('const renderActiveLane');
    const physicalLaneIndex = code.indexOf('class={`physics-paint-lane', laneFnIndex);
    const loopRailIndex = code.indexOf('<PhysicsPaintLoopClipRail', physicalLaneIndex);
    const cellsIndex = code.indexOf('class="physics-paint-roto-cells"', loopRailIndex);

    expect(getWorkflowStripPropsInterface(code)).toContain('selectedRotoLoopClipIds?: readonly string[];');
    expect(getWorkflowStripPropsInterface(code)).not.toContain('selectedRotoLoopSourceKeyIds');
    expect(getWorkflowStripPropsInterface(code)).toContain('onSelectRotoLoopClip?: (');
    expect(getWorkflowStripPropsInterface(code)).toContain('gesture?: PhysicsPaintRotoSpacingSelectionGesture,');
    expect(getWorkflowStripPropsInterface(code)).toContain('onOpenRotoLoopEdit?: (loopId: string) => Promise<');
    expect(code).toContain('loopResolutionContext.ranges.length > 0');
    expect(code).toContain('ranges={loopResolutionContext.ranges}');
    expect(code).toContain('visibleFrameWindow={{ startFrame: frameCells[0]!, endFrameExclusive: frameCells[frameCells.length - 1]! + 1 }}');
    expect(rulerIndex).toBeGreaterThanOrEqual(0);
    expect(laneFnIndex).toBeGreaterThanOrEqual(0);
    expect(physicalLaneIndex).toBeGreaterThan(laneFnIndex);
    expect(loopRailIndex).toBeGreaterThan(physicalLaneIndex);
    expect(cellsIndex).toBeGreaterThan(loopRailIndex);
    expect(code).not.toContain('PhysicsPaintLoopClipLane');
    expect(existsSync(legacyLanePath)).toBe(false);
  });

  it('derives accessible product copy without exposing the raw loop UUID', () => {
    const clip = {
      loopId: '0f65c808-raw-loop-uuid',
      placementStart: 0,
      sourceKeyIds: Array.from({ length: 5 }, (_, index) => `source-${index}`),
      repeat: 5 as const,
      mode: 'static' as const,
      scriptId: 'script-1',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
    };
    const context = derivePhysicPaintRotoLoopRanges({
      identities: Array.from({ length: 5 }, (_, index) => ({ keyId: `source-${index}`, appFrame: index })),
      loopClips: [clip],
      capacity: 120,
      interpolationEnabled: false,
    });
    const presentation = projectPhysicsPaintLoopClipPresentation(context.ranges[0], clip, 'Walk');

    expect(presentation.displayName).toBe('Walk Rail');
    expect(presentation.cycleLabel).toBe('Cycle 5f × 5 = 25f');
    expect(presentation.effectiveLabel).toBe('Effective 25f');
    expect(presentation.mode).toBe('static');
    expect(presentation.modeLabel).toBe('Static');
    expect(presentation.groupTypeLabel).toBe('Static Rail');
    expect(presentation.statusLabel).toBe('Synchronized with Script.');
    expect([
      presentation.displayName,
      presentation.sourceLabel,
      presentation.placementLabel,
      presentation.cycleLabel,
      presentation.effectiveLabel,
      presentation.modeLabel,
      presentation.statusLabel,
    ].join(' ')).not.toContain('0f65c808-raw-loop-uuid');
  });

  it('uses physical cycle duration for rail copy while source-frame copy keeps the source count', () => {
    const clip = {
      loopId: 'loop-spaced',
      placementStart: 10,
      sourceKeyIds: ['A', 'B', 'C'],
      repeat: 2 as const,
      mode: 'progressive' as const,
    };
    const context = derivePhysicPaintRotoLoopRanges({
      identities: [
        { keyId: 'A', appFrame: 0 },
        { keyId: 'B', appFrame: 3 },
        { keyId: 'C', appFrame: 6 },
      ],
      loopClips: [clip],
      capacity: 120,
      interpolationEnabled: true,
    });
    const presentation = projectPhysicsPaintLoopClipPresentation(context.ranges[0], clip, 'Walk');

    expect(presentation.cycleLabel).toBe('Cycle 7f × 2 = 14f');
    expect(context.ranges[0].sourceFrameCount).toBe(3);
  });

  it('projects one compact segment without materializing repeated frames', () => {
    const context = derivePhysicPaintRotoLoopRanges({
      identities: Array.from({ length: 5 }, (_, index) => ({ keyId: `source-${index}`, appFrame: index })),
      loopClips: [{
        loopId: 'loop-1',
        placementStart: 10,
        sourceKeyIds: Array.from({ length: 5 }, (_, index) => `source-${index}`),
        repeat: 5,
        mode: 'progressive',
      }],
      capacity: 120,
      interpolationEnabled: false,
    });

    expect(projectPhysicsPaintLoopClipGeometry(
      context.ranges[0],
      { startFrame: 0, endFrameExclusive: 120 },
      18,
    )).toEqual({ left: 180, width: 448 });
    // v2.0.1 v7: the segment reads the palette variable; hover is a
    // brightness step; the selected/retired purple family is gone.
    expect(css()).toMatch(/\.physics-paint-loop-clip-rail-segment\s*\{[^}]*height:\s*4px[^}]*background:\s*var\(--rail-line, #6C8A35\)/s);
    expect(getCssRuleBlock(css(), '.physics-paint-loop-clip-rail-target:hover .physics-paint-loop-clip-rail-segment,'))
      .toContain('filter: brightness(1.12)');
    expect(css()).not.toContain('.physics-paint-loop-clip-rail-target.selected .physics-paint-loop-clip-rail-segment');
    expect(css()).not.toContain('#8b5cf6');
    expect(css()).not.toContain('#c4b5fd');
    expect(css()).toMatch(/\.physics-paint-loop-clip-rail-target\s*\{[^}]*height:\s*6px/s);
    expect(css()).not.toContain('.physics-paint-loop-clip-rail-target::after');
  });

  it('routes spacing-proxy gestures before ordinary key selection and keeps proxies non-draggable', () => {
    const code = source();
    const props = getWorkflowStripPropsInterface(code);
    const handlerStart = code.indexOf('const handleRotoTimelineCellClick = useCallback(');
    const handlerEnd = code.indexOf('const handleRotoTimelineCellPointerDown = useCallback(', handlerStart);
    const handler = code.slice(handlerStart, handlerEnd);
    const clearLoopIndex = handler.indexOf('current.onSelectRotoLoopClip?.(null);');
    const proxyIndex = handler.indexOf('current.spacingProxyByAppFrame.get(frame)');
    const toggleProxyIndex = handler.indexOf("current.onSelectRotoSpacingProxy?.(spacingProxy, 'toggle')");
    const rangeProxyIndex = handler.indexOf("current.onSelectRotoSpacingProxy?.(spacingProxy, 'range')");
    const plainProxyIndex = handler.indexOf("current.onSelectRotoSpacingProxy?.(spacingProxy, 'plain')");
    const proxyNavigateIndex = handler.indexOf('current.onNavigateToSyncedFrame(frame);', plainProxyIndex);
    const ordinaryClearIndex = handler.indexOf('current.onClearRotoSpacingSelection?.();');
    const emptyKeyClearIndex = handler.indexOf('current.onClearRotoKeySelection?.();');
    const ordinaryToggleIndex = handler.indexOf('current.onToggleRotoKeySelection?.(cellKeyId);');

    expect(props).toContain('rotoSpacingSelection?: PhysicsPaintRotoSpacingSelection | null;');
    expect(props).toContain('onSelectRotoSpacingProxy?:');
    expect(props).toContain('onClearRotoSpacingSelection?: () => void;');
    expect(props).toContain('onClearRotoKeySelection?: () => void;');
    expect(clearLoopIndex).toBeGreaterThanOrEqual(0);
    expect(clearLoopIndex).toBeLessThan(proxyIndex);
    expect(proxyIndex).toBeGreaterThanOrEqual(0);
    expect(toggleProxyIndex).toBeGreaterThan(proxyIndex);
    expect(rangeProxyIndex).toBeGreaterThan(toggleProxyIndex);
    expect(plainProxyIndex).toBeGreaterThan(rangeProxyIndex);
    expect(proxyNavigateIndex).toBeGreaterThan(plainProxyIndex);
    expect(emptyKeyClearIndex).toBeGreaterThan(proxyNavigateIndex);
    expect(ordinaryClearIndex).toBeGreaterThan(emptyKeyClearIndex);
    expect(ordinaryToggleIndex).toBeGreaterThan(ordinaryClearIndex);
    expect(code).toContain('const dragEligible = isPhysicalRealKey && !rotoDragLocked');
  });

  it('keeps an empty frame current regardless of a replacement-style multi-selection', () => {
    const code = source();
    const map = getRotoMapBlock(code);
    const handlerStart = code.indexOf('const handleRotoTimelineCellClick = useCallback(');
    const handlerEnd = code.indexOf('const handleRotoTimelineCellPointerDown = useCallback(', handlerStart);
    const handler = code.slice(handlerStart, handlerEnd);
    const emptyBranchStart = handler.indexOf('if (cellKeyId === null)');
    const emptyBranch = handler.slice(emptyBranchStart, handler.indexOf('return;', emptyBranchStart));

    expect(emptyBranchStart).toBeGreaterThanOrEqual(0);
    expect(emptyBranch).toContain('current.onNavigateToSyncedFrame(frame);');
    expect(map).toContain("const isCurrentFrame = vm.overlays.includes('current');");
    expect(map).toContain('const hasCurrentTreatment = isCurrentFrame || isPrimarySelected;');
    expect(map).toContain("${hasCurrentTreatment ? 'current' : ''}");
    // v2.0.1 UAT: the persistent current-frame marker is its own white
    // overlay, so no selection/memo state can make the highlight flash away —
    // and an empty frame reads white, never the row's rail green.
    expect(code).toContain('class="physics-paint-current-frame-outline"');
    expect(css()).toContain('.physics-paint-current-frame-outline {');
    expect(getCssRuleBlock(css(), '.physics-paint-current-frame-outline {')).toContain('border: 1px solid #EAF0FF');
    expect(getCssRuleBlock(css(), '.physics-paint-current-frame-outline {')).toContain('rgba(234, 240, 255, 0.55)');
  });

  it('paints cycle cells with a rail-colour border and a centred circle', () => {
    const styles = css();
    const cycle = getCssRuleBlock(styles, '.physics-paint-roto-cells .physics-paint-roto-cell[data-cell-kind="cycle"],');
    expect(cycle).toContain('border-color: var(--rail-line');
    const dot = getCssRuleBlock(styles, '.physics-paint-roto-cell[data-cell-kind="cycle"]::before {');
    expect(dot).toContain('top: 50%');
    expect(dot).toContain('left: 50%');
    expect(dot).toContain('transform: translate(-50%, -50%)');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cell[data-cell-kind="cycle"]::after {')).toContain('content: none');
  });

  it('turns the in-between dash and the cycle circle white on a current/selected cell', () => {
    const styles = css();
    const glyph = getCssRuleBlock(styles, '.physics-paint-roto-cells .physics-paint-roto-cell.current[data-cell-kind="interp"]::before,');
    expect(glyph).not.toBe('');
    expect(glyph).toContain('background: #EAF0FF');
    // Both glyph families are in the same selector list.
    const ruleStart = styles.indexOf('.physics-paint-roto-cells .physics-paint-roto-cell.current[data-cell-kind="interp"]::before,');
    const rule = styles.slice(ruleStart, styles.indexOf('}', ruleStart) + 1);
    expect(rule).toContain('.physics-paint-roto-cell.selected[data-cell-kind="interp"]::before');
    expect(rule).toContain('.physics-paint-roto-cell.current[data-cell-kind="cycle"]::before');
    expect(rule).toContain('.physics-paint-roto-cell.selected[data-cell-kind="cycle"]::before');
  });

  it('keeps physical-cell activation scoped to Group selection while rail linkage inputs stay independent', () => {
    const code = source();
    const props = getWorkflowStripPropsInterface(code);
    const handlerStart = code.indexOf('const handleRotoTimelineCellClick = useCallback(');
    const handlerEnd = code.indexOf('const handleRotoTimelineCellPointerDown = useCallback(', handlerStart);
    const handler = code.slice(handlerStart, handlerEnd);
    const railStart = code.indexOf('<PhysicsPaintLoopClipRail');
    const railEnd = code.indexOf('/>', railStart);
    const rail = code.slice(railStart, railEnd);

    expect(props).toContain('selectedRotoLoopClipIds?: readonly string[];');
    expect(props).toContain('linkedRotoLoopClipIds?: readonly string[];');
    expect(rail).toContain('selectedLoopClipIds={props.selectedRotoLoopClipIds ?? []}');
    expect(rail).toContain('linkedLoopClipIds={props.linkedRotoLoopClipIds ?? []}');
    expect(rail).toContain('linkedActionName={props.linkedRotoActionName ?? null}');

    const clearGroupIndex = handler.indexOf('current.onSelectRotoLoopClip?.(null);');
    const spacingProxyIndex = handler.indexOf('current.spacingProxyByAppFrame.get(frame)');
    const navigationIndex = handler.indexOf('current.onNavigateToSyncedFrame(frame);');
    expect(clearGroupIndex).toBeGreaterThanOrEqual(0);
    expect(clearGroupIndex).toBeLessThan(spacingProxyIndex);
    expect(navigationIndex).toBeGreaterThan(clearGroupIndex);
    expect(handler).not.toMatch(/selectedAction|linkedRotoLoopClipIds|linkedRotoActionName/);
  });

  it('rejects target-level linked paint while preserving selected, endpoint, focus, and strip geometry', () => {
    const styles = css();
    // v2.0.1 v7: the action-linked purple/cyan forks are retired — every rail
    // family reads the same palette variable and hover is a brightness step.
    expect(styles).not.toContain('.physics-paint-loop-clip-rail-target.mode-progressive.action-linked');
    expect(styles).not.toContain('.physics-paint-loop-clip-rail-target.mode-static.action-linked');
    expect(getCssRuleBlock(styles, '.physics-paint-loop-clip-rail-segment {'))
      .toContain('background: var(--rail-line, #6C8A35)');
    expect(styles).not.toContain('background: #c4b5fd');
    expect(styles).not.toContain('background: #67e8f9');
    expect(styles).not.toContain('.physics-paint-loop-clip-rail-target.selected .physics-paint-loop-clip-rail-segment');
    // The white boundary caps and full-height cell edges are removed.
    expect(getCssRuleBlock(styles, '.physics-paint-rail-target.boundary-start .physics-paint-rail-segment::before,')).toContain('content: none');
    expect(getCssRuleBlock(styles, '.physics-paint-rail-target.boundary-cell-start {')).toContain('border-left: 0');
    expect(getCssRuleBlock(styles, '.physics-paint-rail-target.boundary-cell-end {')).toContain('border-right: 0');
    expect(styles).not.toContain('.physics-paint-rail-target:focus-visible::after');
    expect(getCssRuleBlock(styles, '.physics-paint-roto-cells {')).not.toContain('repeat(120, 18px)');
    expect(getCssRuleBlock(styles, '.physics-paint-lane {')).toContain('height: 31px');
    expect(getCssRuleBlock(styles, '.physics-paint-workflow-strip {')).toContain('min-height: 0');
  });

  it('keeps rail selection line-only while explicit physical spacing proxies remain visible', () => {
    const code = source();
    const props = getWorkflowStripPropsInterface(code);
    const map = getRotoMapBlock(code);
    expect(props).not.toContain('selectedRotoLoopSourceKeyIds');
    expect(props).toContain('rotoPrimarySelectedKeyId?: string | null;');
    expect(code).toContain('selectedLoopClipIds={props.selectedRotoLoopClipIds ?? []}');
    expect(map).toContain('const spacingProxy = visibleSpacingProxies?.get(frame) ?? null;');
    expect(map).toContain('const isSpacingProxySelected = spacingProxy !== null');
    expect(map).toContain('props.rotoSpacingSelection?.sourceCycleId === spacingProxy.sourceCycleId');
    expect(map).toContain('rotoSpacingSelectedSourceKeyIdSet.has(spacingProxy.sourceKeyId)');
    expect(map).not.toContain('selectedRotoLoopSourceKeyIdSet');
    expect(map).toContain("${isSpacingProxySelected ? 'roto-spacing-proxy-selected' : ''}");
    expect(map).not.toContain("${isSpacingProxySelected ? 'selected roto-spacing-proxy-selected' : ''}");
    expect(projectPhysicsPaintGroupProductReason('spacing-source-selected')).toBe('Group source position selected for Key Spacing.');
    expect(code).toContain("projectPhysicsPaintGroupProductReason('spacing-source-selected')");
    expect(map).not.toContain('Loop Clip source position selected for Key Spacing.');
    expect(map).toContain('ariaSelected={isSpacingProxySelected || isSecondarySelected}');
    expect(map).toContain('const isPrimarySelected = !isSpacingProxySelected');
    expect(map).toContain("&& props.rotoPrimarySelectedKeyId === cellKeyId;");
    expect(map).toContain('const isSecondarySelected = !isSpacingProxySelected');
    expect(map).toContain('&& !isPrimarySelected;');
    expect(map).toContain("const isCurrentFrame = vm.overlays.includes('current');");
    expect(map).toContain('const hasCurrentTreatment = isCurrentFrame || isPrimarySelected;');
    expect(map).toContain("${hasCurrentTreatment ? 'current' : ''}");
    expect(map).not.toContain("${vm.overlays.includes('current') ? 'current' : ''}");
    // 47 close-out: the mirror/repeat frames of a SELECTED source key paint a
    // lighter blue-gray (NOT the selection — the cursor/selection treatment is
    // the rail-colour inset ring). Restored after the round-12 deletion.
    expect(css()).toContain('.physics-paint-roto-cell.roto-spacing-proxy-selected:not(.current)');
    expect(css()).toContain('.physics-paint-roto-cell.roto-linked-repeat.roto-spacing-proxy-selected:not(.current)');
    const ordinarySelection = getCssRuleBlock(css(), '.physics-paint-roto-cells .physics-paint-roto-cell.current,');
    // v2.0.1 UAT: the selection is a white border over a white ring plus a
    // soft white glow — no fill, no outline, no filter, no size/radius change.
    // The glow must stay white (not the rail colour) so every multi-selected
    // key reads.
    expect(ordinarySelection).toContain('border-color: #EAF0FF !important');
    expect(ordinarySelection).toContain('0 0 0 1px rgba(234, 240, 255, 0.92)');
    expect(ordinarySelection).toContain('0 0 8px 2px rgba(234, 240, 255, 0.6)');
    expect(ordinarySelection).not.toContain('filter:');
    expect(ordinarySelection).not.toContain('var(--rail-line');
    expect(ordinarySelection).not.toContain('background:');
    expect(ordinarySelection).not.toContain('outline:');
  });
});

describe('PhysicsPaintWorkflowStrip Group-drag gap preview contract (43.3-03, UI-SPEC G3, D-02/D-05)', () => {
  it('wires the clamp provider, rejection publisher, and preview surface to the rail', () => {
    const code = source();
    expect(code).toContain('getClampInput={getRotoGroupDragClampInput}');
    expect(code).toContain('onRotoGroupDragRejected={(reason, detail) => props.onRotoGroupDragRejected?.(reason, detail ?? \'\')}');
    expect(code).toContain('onPreviewChange={setRotoGroupDragPreview}');
    expect(code).toContain('prepareRotoGroupDrag={physicalActions?.prepareRotoGroupDrag}');
    expect(code).toContain('commitRotoGroupDrag={physicalActions?.commitRotoGroupDrag}');
  });

  it('derives the clamp inputs from canonical document facts only (D-05, Pitfall 4)', () => {
    const code = source();
    expect(code).toContain('const getRotoGroupDragClampInput = useCallback(');
    expect(code).toContain('const clip = props.rotoLoopClips?.find((candidate) => candidate.loopId === loopId);');
    expect(code).toContain('const phaseOrigin = clip.phaseOrigin ?? clip.placementStart;');
    expect(code).toContain('const effectiveEnd = resolvePhysicPaintRotoGroupEffectiveEnd(clip, draggedRanges);');
    expect(code).not.toContain('Math.max(...draggedRanges.map((range) => range.effectiveEnd))');
    expect(code).toContain('identities: rotoKeyRecords.map((record) => ({ keyId: record.keyId, appFrame: record.appFrame }))');
    expect(code).toContain('loopRanges: loopResolutionContext.ranges');
    expect(code).toContain('capacity: currentPhysicalCells.length');
  });

  it('paints gap-preview frames as ordinary roto-fill-empty cells with no new DOM nodes', () => {
    const code = source();
    const map = getRotoMapBlock(code);
    expect(map).toContain('const isRotoGroupDragGapPreview = rotoGroupDragGapPreviewAppFrames.has(frame);');
    expect(map).toContain('const effectiveFillClass = isRotoGroupDragGapPreview || isRotoKeyRailDragGapPreview');
    expect(map).toContain("? 'roto-fill-empty' : fillClass;");
    expect(map).toContain('physics-paint-roto-cell ${effectiveFillClass}');
    // The gap-preview frame set derives from the rail session's retained
    // publication via the pure presentation helper (memo lives above the map).
    expect(code).toContain('collectRotoGroupDragGapPreviewAppFrames(');
    expect(code).toContain('currentPhysicalCells,');
    expect(code).toContain('rotoGroupDragPreview.publication.proposal,');
    expect(code).toContain('if (!rotoGroupDragPreview) return new Set<number>();');
  });
});

describe('PhysicsPaintWorkflowStrip Key Rail integration (43.4-06)', () => {
  it('mounts Key Rails under ordinary segment authority, independently of Group infrastructure', () => {
    const code = source();
    const keyRailStart = code.indexOf('<PhysicsPaintKeyRail');
    const keyRailGate = code.slice(code.lastIndexOf('{', keyRailStart), keyRailStart);
    expect(code).toContain('const keyRailSegments = useMemo(() => deriveKeyRailSegments({');
    expect(keyRailGate).toContain('keyRailSegments.length > 0');
    expect(keyRailGate).not.toContain('props.onSelectRotoKeyRail');
    expect(keyRailGate).not.toContain('loopResolutionContext');
    expect(keyRailGate).not.toContain('onSelectRotoLoopClip');
    expect(keyRailGate).not.toContain('onOpenRotoLoopEdit');
    expect(code.indexOf('<PhysicsPaintKeyRail')).toBeGreaterThan(code.indexOf('class={`physics-paint-lane'));
    expect(code.indexOf('<PhysicsPaintKeyRail')).toBeLessThan(code.indexOf('class="physics-paint-roto-cells"'));
  });

  it('forwards the Key Rail conversion open intent to the rail host (58-03 RAIL-01)', () => {
    const code = source();
    // D-02: the strip renders the Key Rails, so the gesture intent must thread
    // through this layer without touching drag dispatch.
    expect(getWorkflowStripPropsInterface(code)).toContain('onOpenKeyRailCycleEdit?: (firstKeyId: string) => void;');
    const start = code.indexOf('<PhysicsPaintKeyRail');
    const rail = code.slice(start, code.indexOf('/>', start));
    expect(rail).toContain('onOpenKeyRailCycleEdit={props.onOpenKeyRailCycleEdit}');
  });

  it('derives ordinary segments by excluding all Motion and Static Group-owned identities', () => {
    const code = source();
    expect(code).toContain('const keyRailGroupOwnedKeyIds = useMemo(() => {');
    expect(code).toContain('clip.sourceKeyIds.forEach((keyId) => owned.add(keyId));');
    expect(code).toContain('(clip.frameOverrides ?? []).forEach((override) => owned.add(override.keyId));');
    expect(code).toContain('incomingInterpolationBreakKeyIds: new Set(props.rotoIncomingInterpolationBreakKeyIds ?? [])');
    expect(code).toContain('groupOwnedKeyIds: keyRailGroupOwnedKeyIds');
  });

  it('wires prepare, commit, clamp, rejection, selection, and preview ports to the Key Rail host', () => {
    const code = source();
    const start = code.indexOf('<PhysicsPaintKeyRail');
    const rail = code.slice(start, code.indexOf('/>', start));
    expect(rail).toContain('selectedKeyRail={props.selectedRotoKeyRail ?? null}');
    expect(rail).toContain('onSelectKeyRail={props.onSelectRotoKeyRail ?? NOOP_KEY_RAIL_SELECTION}');
    expect(rail).toContain('prepareKeyRailDrag={physicalActions?.prepareKeyRailDrag}');
    expect(rail).toContain('commitKeyRailDrag={physicalActions?.commitKeyRailDrag}');
    expect(rail).toContain('getClampInput={getRotoKeyRailDragClampInput}');
    expect(rail).toContain('onKeyRailDragRejected={props.onRotoKeyRailDragRejected}');
    expect(rail).toContain('onPreviewChange={setRotoKeyRailDragPreview}');
  });

  it('paints Key Rail vacated and destination gaps through the existing empty-cell class and clears with null preview', () => {
    const code = source();
    const map = getRotoMapBlock(code);
    expect(code).toContain('const [rotoKeyRailDragPreview, setRotoKeyRailDragPreview]');
    expect(code).toContain('if (!rotoKeyRailDragPreview) return new Set<number>();');
    expect(code).toContain('rotoKeyRailDragPreview.publication.vacatedInterval');
    expect(code).toContain('rotoKeyRailDragPreview.publication.destinationFirstKeyAppFrame');
    expect(map).toContain('const isRotoKeyRailDragGapPreview = rotoKeyRailDragGapPreviewAppFrames.has(frame);');
    expect(map).toContain('isRotoGroupDragGapPreview || isRotoKeyRailDragGapPreview');
    expect(map).toContain("? 'roto-fill-empty' : fillClass");
    expect(code).toContain('onPreviewChange={setRotoKeyRailDragPreview}');
    expect(css()).not.toContain('key-rail-gap-preview');
  });
});

describe('PhysicsPaintWorkflowStrip single-rail drag-routing split (quick 260820-lwd)', () => {
  it('derives drag-routing membership from the explicit movable set, not the set-of-one paint classifier', () => {
    const code = source();
    // The fix lives in the strip: railSetMoveMemberKeyRailIds and
    // railSetMoveMemberLoopIds are derived ONLY from railSetMoveMembers (the
    // explicit, actually-movable set). A plain-selected single rail is a paint
    // member (effectiveRailSetMembers) but NOT a move member, so its drag must
    // fall back to its own 43.3/43.4 path.
    expect(code).toContain('const railSetMoveMemberKeyRailIds = useMemo(');
    expect(code).toContain('.filter((member): member is Extract<PhysicPaintRailSetMoveMember, { kind: \'key-rail\' }> => member.kind === \'key-rail\')');
    expect(code).toContain('.map((member) => member.firstKeyId)');
    expect(code).toContain('const railSetMoveMemberLoopIds = useMemo(');
    expect(code).toContain('.filter((member): member is Extract<PhysicPaintRailSetMoveMember, { kind: \'loop\' }> => member.kind === \'loop\')');
    expect(code).toContain('.map((member) => member.loopId)');
    expect(code).toContain('[railSetMoveMembers],');
  });

  it('passes the movable membership to both rail hosts for batch pointer-down routing', () => {
    const code = source();
    const keyRailStart = code.indexOf('<PhysicsPaintKeyRail');
    const keyRail = code.slice(keyRailStart, code.indexOf('/>', keyRailStart));
    expect(keyRail).toContain('railSetMoveMemberKeyRailIds={railSetMoveMemberKeyRailIds}');

    const loopRailStart = code.indexOf('<PhysicsPaintLoopClipRail');
    const loopRail = code.slice(loopRailStart, code.indexOf('/>', loopRailStart));
    expect(loopRail).toContain('railSetMoveMemberLoopIds={railSetMoveMemberLoopIds}');
  });
});

describe('Directional Push tool source contract (43.5-05: ONE mode-toggle Push tool, anchor resolved per-drag)', () => {
  it('A1: gates the Push tool on busy/lock state ONLY — arming needs no selection (mode toggle)', () => {
    const code = source();
    const gateStart = code.indexOf('const pushToolDisabled =');
    const gate = code.slice(gateStart, code.indexOf(';', gateStart));
    expect(gate).toContain('keyUtilitiesDisabledByBusyState');
    expect(gate).toContain('!physicalActions');
    // No selection requirement: the button arms freely, and the anchor is
    // resolved from the rail under the pointer on drag.
    expect(gate).not.toContain('pushAnchor');
    expect(gate).not.toContain('physicalDragAvailable');
    expect(gate).not.toContain('canDragKey');
  });

  it('A2: pointer-down resolves the anchor from the Rail under the pointer and rejects ruler/empty-lane targets', () => {
    const code = source();
    const handlerStart = code.indexOf('const handleLanePushPointerDownCapture');
    const handler = code.slice(handlerStart, code.indexOf('const handleLanePushClickCapture', handlerStart));
    // The pointer must land INSIDE the lane (never the sibling ruler); the
    // anchor is resolved from the rail under the pointer via its data attribute,
    // and only a rail target starts a push (empty/gap frames are inert).
    expect(handler).toContain('laneElement.contains(event.target)');
    expect(handler).toContain('closest(\'.physics-paint-key-rail-target\')');
    expect(handler).toContain('closest(\'.physics-paint-loop-clip-rail-target\')');
    expect(handler).toContain('data-rail-first-frame');
    expect(handler).toContain('armedAnchorRef.current = anchor');
    expect(handler).toContain('if (anchor === null) return;');
    expect(handler).toContain('pushSessionRef.current = {');
  });

  it('A3: projects pointer travel in FRAMES, not raw pixels (raw signed delta)', () => {
    const code = source();
    const projectStart = code.indexOf('projectDestination:');
    const project = code.slice(projectStart, code.indexOf('clampDestination:', projectStart));
    // The resolver clamp consumes FRAME deltas; raw CSS-pixel travel must be
    // converted by the LIVE session pitch (18px × zoom) before clamping — the
    // 1x constant would move double the intended frames at 2x. Event-time read:
    // the handler peeks, it never subscribes.
    expect(project).toContain('timelineZoom.metrics.peek().pitch');
    expect(project).toContain('Math.round');
    expect(project).not.toContain('ROTO_CELL_WIDTH_PX');
  });

  it('A4: projectDestination returns a raw SIGNED frame delta — the hook derives the direction from the drag sign', () => {
    const code = source();
    const projectStart = code.indexOf('projectDestination:');
    const project = code.slice(projectStart, code.indexOf('clampDestination:', projectStart));
    expect(project).toContain('timelineZoom.metrics.peek().pitch');
    expect(project).not.toContain('ROTO_CELL_WIDTH_PX');
    // No directional clamping at projection time — the direction is chosen by
    // the drag and locked in the hook.
    expect(project).not.toContain("direction === 'right'");
    expect(project).not.toContain('Math.min(0,');
  });

  it('A5: while armed, the lane pointer-down capture stops propagation so cell/rail drags and selection never fire', () => {
    const code = source();
    const handlerStart = code.indexOf('const handleLanePushPointerDownCapture');
    const handler = code.slice(handlerStart, code.indexOf('const handleLanePushClickCapture', handlerStart));
    // While armed, ALL other lane interactivity is suspended — the push gesture
    // owns the lane. stopPropagation in the capture phase keeps cell/rail
    // pointer-down handlers (selection, drags, Scissor arming) from firing.
    expect(handler).toContain('event.stopPropagation()');
  });

  it('A5: while armed, a plain click moves the playback cursor only — never selection', () => {
    const code = source();
    const handlerStart = code.indexOf('const handleLanePushClickCapture');
    const handler = code.slice(handlerStart, code.indexOf('// Controller-owned selection set', handlerStart));
    // A sub-threshold plain click while armed navigates the playback cursor and
    // swallows the click so cell/rail click handlers (selection) never fire.
    expect(handler).toContain('isPushToolArmed()');
    expect(handler).toContain('onNavigateToSyncedFrame');
    expect(handler).toContain('event.stopPropagation()');
  });

  it('A6: the anchor is NOT selection-derived — the tool arms freely and resolves the anchor per-drag (mode toggle)', () => {
    const code = source();
    // No selection-derived `pushAnchor` gate/arm-binding remains.
    expect(code).not.toContain('const pushAnchor = useMemo');
    expect(code).not.toContain('armedAnchorRef.current = pushAnchor');
    // The armed capsule still derives from the selected rail for display.
    expect(code).toContain('pushArmedAnchorRail');
    expect(code).toContain('selectedRotoKeyRail');
  });

  it('A7: one Push button only (now labeled in the Tools popover), and the action-row Delete stays icon-only', () => {
    const code = source();
    expect(code).not.toContain('>Push Left</span>');
    expect(code).not.toContain('>Push Right</span>');
    // Scoped to the action row: the Tools-popover Scripts clone (261022-ne3) is a
    // separate labeled surface, but this row's Delete stays icon-only.
    expect(getActionRowBlock(code)).not.toContain('>Delete</span>');
    // ONE Push button, not two.
    expect(code).toContain('aria-label="Push"');
    expect(code).not.toContain('aria-label="Push Left"');
    expect(code).not.toContain('aria-label="Push Right"');
  });

  it('A8: Delete renders immediately after Insert, before the All button (Mj2-UAT trash relocation)', () => {
    const code = source();
    const insertIndex = code.indexOf('aria-label={insertRotoKeyDescription}');
    const deleteIndex = code.indexOf('aria-label={deleteRotoScopeLabel}');
    const allIndex = code.indexOf('aria-label="Select all keys"');
    expect(insertIndex).toBeGreaterThan(-1);
    expect(deleteIndex).toBeGreaterThan(insertIndex);
    expect(allIndex).toBeGreaterThan(deleteIndex);
  });

  it('A9: a blocked drag direction shows not-allowed + guarded tooltip for that direction only — the other direction stays available', () => {
    const code = source();
    // The hook exposes onBlocked; the strip shows the guarded tooltip while the
    // drag is live in a blocked direction (frame-0/capacity flush or straddle).
    expect(code).toContain('onBlocked');
    expect(code).toContain('pushDragBlocked');
    expect(code).toContain('pushHoverInvalid = pushDragBlocked.value !== null');
    // The other direction stays available: a rejected drop keeps the tool armed.
    expect(code).toContain('pushDragBlocked.value = null');
  });

  it('A10: arming is a pure mode toggle — no arm-time anchor binding, no selection-derived disarm', () => {
    const code = source();
    // The button only toggles the mode; the anchor is resolved per-drag.
    expect(code).not.toContain('armedAnchorRef.current = pushAnchor');
    expect(code).not.toContain('const pushAnchor = useMemo');
    // The anchor is resolved in the pointer-down handler.
    expect(code).toContain('armedAnchorRef.current = anchor');
    // The captured anchor is cleared only when the tool is actually disarmed.
    expect(code).toContain('if (!pushArmed) armedAnchorRef.current = null;');
    // Escape / other tool / re-click still disarm via the shared vectors.
    expect(code).toContain('disarmPushTool()');
  });

  it('A11: the blocked-direction tooltip anchors to the pointer position, never an unrelated panel element (43.5-05 Defect 2)', () => {
    const code = source();
    // The hook passes pointer viewport coords to onBlocked; the strip stores
    // them and positions a zero-size anchor span the tooltip reads.
    expect(code).toContain('pushBlockedPointer');
    expect(code).toContain('pointer.clientX');
    expect(code).toContain('pushBlockedAnchorRef');
    expect(code).toContain('position: \'fixed\'');
  });

  it('A12: the ghost paints EVERY moved-set rail (including the anchor) at the clamped destination — painted range == readout range for both directions (smoke 1)', () => {
    const code = source();
    // The anchor is never skipped: the whole moved set ghosts at the destination,
    // so the painted range equals the readout range for Push Right AND Push Left.
    expect(code).not.toContain('isSelectedPushRail');
    // Ghost left is the destination interval (original + the clamped signed
    // delta), never the original position — preview-is-the-commit (D-14).
    expect(code).toContain('rail.intervalStart + pushDragGhost.deltaFrames');
  });

  it('A13: no raw internal reason code surfaces — a zero-delta/no-op drop filters PUSH_DROP_NOOP in onBlocked (smoke 1)', () => {
    const code = source();
    const onBlockedStart = code.indexOf('onBlocked: (reason, detail, pointer)');
    const onBlocked = code.slice(onBlockedStart, code.indexOf('onPreviewChange:', onBlockedStart));
    // A no-op drop must show no tooltip and no status — the internal sentinel
    // clears the blocked state instead of surfacing as copy.
    expect(onBlocked).toContain('reason === PUSH_DROP_NOOP');
    expect(onBlocked).toContain('pushDragBlocked.value = null');
    expect(onBlocked).toContain('pushBlockedPointer.value = null');
  });

  it('A15: a valid preview clears the stale blocked-direction tooltip/cursor (43.5 WR-01)', () => {
    const code = source();
    const previewStart = code.indexOf('onPreviewChange: (');
    const onPreviewChange = code.slice(previewStart, code.indexOf('clearClickSequence:', previewStart));
    // The blocked verdict must clear whenever a valid (non-null) preview is
    // produced, not only on a null preview — otherwise the guarded tooltip and
    // not-allowed cursor linger after a blocked drag becomes valid again.
    expect(onPreviewChange).not.toContain('if (preview === null)');
    expect(onPreviewChange).toContain('pushDragBlocked.value = null');
    expect(onPreviewChange).toContain('pushBlockedPointer.value = null');
    expect(onPreviewChange).toContain('pushPaintTick.value += 1');
  });

  it('A14: the anchor keeps its orange capsule above the hover/ghost layers through armed→drag→commit (smoke 2)', () => {
    const code = source();
    // A dedicated anchor-capsule element renders whenever an anchor rail exists
    // (armed OR dragging) — never gated on drag state, so it persists across
    // armed→drag→commit and the reference is never lost.
    expect(code).toContain('physics-paint-push-anchor-capsule');
    expect(code).toContain('pushArmedAnchorRail !== null ? (');
    // The capsule paints the anchor's ORIGINAL interval as the reference.
    expect(code).toContain('pushArmedAnchorRail.intervalStart');
    // CSS: the capsule layer sits ABOVE the hover (7) and ghost (8).
    expect(css()).toContain('.physics-paint-push-anchor-capsule');
    expect(css()).toContain('z-index: 9');
  });

  it('A15: a successful push commit keeps the tool armed and re-selects the moved anchor rail (smoke 3)', () => {
    const code = source();
    const commitStart = code.indexOf('onDropCommit: (publication) => {');
    const commit = code.slice(commitStart, code.indexOf('onCancel:', commitStart));
    // The commit marks the push in flight (exempting the Studio mutation-lock
    // disarm) and records the anchor for the re-arm watchdog.
    expect(commit).toContain('setPushCommitInFlight(true)');
    expect(commit).toContain('rearmAnchorRef.current = anchor');
    // A re-arm watchdog re-selects the moved anchor rail and re-arms once when
    // the async settlement disarms the tool.
    expect(code).toContain('const pushArmedNow = isPushToolArmed();');
    expect(code).toContain('rearmAnchorRef.current = null');
    expect(code).toContain('props.onSelectRotoKeyRail');
    expect(code).toContain('togglePushTool()');
    // The Studio's disarm-on-mutation effect is guarded by the commit-in-flight
    // flag.
    expect(studioSource()).toContain('isPushCommitInFlight()');
    // The armed-tool module owns the commit-in-flight guard.
    const armedTool = armedToolSource();
    expect(armedTool).toContain('setPushCommitInFlight');
    expect(armedTool).toContain('isPushCommitInFlight');
  });

  it('A16: disarm vectors stay locked (cancel, Escape, toolbar) — a single re-arm watchdog is the only exemption', () => {
    const code = source();
    // A cancel (Escape / pointercancel / lostpointercapture) still disarms.
    const cancelStart = code.indexOf('onCancel: () => {');
    const cancel = code.slice(cancelStart, code.indexOf('onRejected:', cancelStart));
    expect(cancel).toContain('disarmPushTool()');
    // The toolbar onClickCapture still disarms on any non-Push action (D-20).
    expect(code).toContain('disarmPushTool()');
    // The armed anchor is cleared whenever the tool is actually disarmed.
    expect(code).toContain('if (!pushArmed) armedAnchorRef.current = null;');
    // The re-arm lives solely in the watchdog, which clears its pending ref so
    // a LATER Escape/another-tool disarm is not undone.
    expect(code).toContain('rearmAnchorRef.current = null');
  });
});

describe('Solo armed tint source contract (260905-d1w: relocated into the playback pill as a nav-button; 261022-iff: one global track Solo)', () => {
  it('the relocated Solo button block carries the pill nav-button classes and the .active armed class, and soloArmedClass uses the pill .active convention', () => {
    const code = source();
    const header = getHeaderBlock(code);
    // Slice the relocated Solo button block from the header (the block
    // containing 'Solo selected track').
    const labelIndex = header.indexOf('aria-label="Solo selected track"');
    expect(labelIndex).toBeGreaterThan(-1);
    const buttonStart = header.lastIndexOf('<button', labelIndex);
    const buttonEnd = header.indexOf('</button>', labelIndex) + '</button>'.length;
    const button = header.slice(buttonStart, buttonEnd);
    expect(button).toContain('physics-paint-nav-button');
    expect(button).toContain('physics-paint-roto-solo-toggle');
    // The relocated button lives in the memoized static-chrome component, so
    // the armed class arrives as a prop (the main component still defines
    // soloArmedClass with the pill .active convention, asserted below).
    expect(button).toContain('${props.soloArmedClass}');
    // The relocated button is icon-only — no action-row icon-button class and
    // no visible label.
    expect(button).not.toContain('physics-paint-roto-key-icon-button');
    expect(button).not.toContain('>Solo</span>');
    // The armed class is the pill .active convention (the
    // physics-paint-push-tool-armed compound selector requires the
    // physics-paint-push-tool-button base class, which a nav-button does not
    // carry) — one armed visual, no new color literals.
    expect(code).toContain("const soloArmedClass = soloArmed ? ' active' : '';");
  });

  it('the one global Solo targets the ACTIVE track (261022-iff): enabled only with one, selection-followed, capsule shows the live target', () => {
    const code = source();
    // Enabled exactly when the document HAS an active track (and editing is not
    // mutation-locked) — no rail-set or document-solo input.
    expect(code).toContain('const soloToolDisabled = keyUtilitiesDisabledByBusyState || !props.activeTrackId;');
    expect(code).toContain("'Select a Track to solo.'");
    expect(code).toContain('const soloCapsuleLine = useMemo(() => {');
    expect(code).toContain('const track = props.tracks?.find((candidate) => candidate.id === props.activeTrackId);');
    expect(code).toContain('return `Solo - ${track.name}.`;');
    // The strip never routes a per-track document solo toggle (the row S chip
    // is retired — one Solo concept only).
    expect(code).not.toContain(['onToggle', 'Solo'].join(''));
  });
});

describe('260905-d1w action-row layout + Solo-in-pill source contracts', () => {
  it('orders the action row as Key, Rail, Insert, Trash, Duplicate, Copy, Paste, Cut, Scissor, All — Push moved to the Tools popover (261105-cgl)', () => {
    const row = getActionRowBlock(source());
    const tokens = [
      'aria-label="Add key"',
      'aria-label="Create rail"',
      getActionAriaLabelToken('Insert key before'),
      getActionAriaLabelToken('Delete Frame'),
      getActionAriaLabelToken('Duplicate key'),
      getActionAriaLabelToken('Copy key'),
      getActionAriaLabelToken('Paste key'),
      getActionAriaLabelToken('Cut key'),
      getActionAriaLabelToken('Split Key Rail'),
      'aria-label="Select all keys"',
    ];
    const indices = tokens.map((token) => row.indexOf(token));
    indices.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    }
    // 261105-cgl: the row renders no Push button and no Push group — the
    // single mode toggle moved into the Tools popover.
    expect(row).not.toContain('aria-label="Push"');
    expect(row).not.toContain('physics-paint-push-tool-group');
    // The Solo group is gone from the action row (relocated to the pill).
    expect(row).not.toContain('physics-paint-solo-tool-group');
  });

  it('renders the relocated Push mode toggle in the Tools popover with its icon, label, tint, toggle and guarded tooltip (261105-cgl)', () => {
    const header = getHeaderBlock(source());
    expect(header).toContain('physics-paint-toolbox-section-heading">Push');
    expect(header).toContain('>Push mode</span>');
    expect(header).toContain('<MoveHorizontal size={18} aria-hidden="true" />');
    expect(header).toContain('togglePushTool()');
    expect(header).toContain('aria-pressed={props.pushArmed');
    expect(header).toContain('${props.pushArmedClass}');
    expect(header).toContain('physics-paint-roto-key-icon-button physics-paint-push-tool-button');
    expect(header).toContain('Push mode: drag any Rail to select it and move it (and everything after it) right or left.');
    // The toggle flow stays prop-driven so the memoized chrome stays cacheable.
    const code = source();
    expect(code).toContain('pushArmed={pushArmed}');
    expect(code).toContain('pushArmedClass={pushArmedClass}');
    expect(code).toContain('pushToolDisabled={pushToolDisabled}');
    expect(code).toContain('pushToolDisabledReason={pushToolDisabledReason}');
    // The retired row group CSS is gone.
    expect(css()).not.toContain('.physics-paint-push-tool-group');
  });

  it('restores the single-purpose + Rail button without the rail-kind menu (261022-cfn follow-up)', () => {
    const row = getActionRowBlock(source());
    expect(row).toContain('aria-label="Add key"');
    expect(row).toContain('aria-label="Create rail"');
    expect(row).toContain('props.onCreateRotoKeyRail?.()');
    expect(row).not.toContain('Rail kind');
    expect(row).not.toContain('physics-paint-rail-create-group');
    expect(row).not.toContain('PhysicsPaintRailCreateMenu');
    const code = source();
    expect(code).toContain('canCreateRail');
    expect(code).toContain('isLinkedRepeatFrameResolution');
    expect(code).not.toContain('railCreateMenuOpen');
    // Motion/Static/Reveal stay retired from the timeline; they live in the
    // sidebar Scripts tab's Run Script dialog. The + Rail prop is alive again.
    for (const deadProp of ['onCreate' + 'PlayScriptRail', 'onCreate' + 'RevealRail']) {
      expect(code).not.toContain(deadProp);
    }
    expect(code).toContain('onCreate' + 'RotoKeyRail');
  });

  it('relocates Solo into the playback pill as an icon-only nav-button (260905-d1w)', () => {
    const code = source();
    const header = getHeaderBlock(code);
    const loopIndex = header.indexOf('physics-paint-roto-loop-toggle');
    const soloIndex = header.indexOf('aria-label="Solo selected track"');
    const audioIndex = header.indexOf('physics-paint-audio-preview-toggle-anchor');
    expect(loopIndex).toBeGreaterThanOrEqual(0);
    expect(soloIndex).toBeGreaterThan(loopIndex);
    expect(audioIndex).toBeGreaterThan(soloIndex);
    const buttonStart = header.lastIndexOf('<button', soloIndex);
    const buttonEnd = header.indexOf('</button>', soloIndex) + '</button>'.length;
    const button = header.slice(buttonStart, buttonEnd);
    expect(button).toContain('physics-paint-nav-button');
    expect(button).toContain('physics-paint-roto-solo-toggle');
    expect(button).toContain('${props.soloArmedClass}');
    expect(button).toContain('aria-pressed');
    expect(button).toContain('aria-disabled={props.soloToolDisabled');
    expect(button).toContain('toggleSolo()');
    expect(button).toContain('disarmPushTool()');
    expect(button).not.toContain('physics-paint-roto-key-icon-button');
    expect(button).not.toContain('>Solo</span>');
    expect(css()).toContain('.physics-paint-roto-solo-toggle.active');
    expect(code).toContain("const soloArmedClass = soloArmed ? ' active' : '';");
  });
});

describe('PhysicsPaintWorkflowStrip track CRUD wiring (47-02 Task 2)', () => {
  const dialogPath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintDeleteTrackDialog.tsx');
  const dialogSource = () => readFileSync(dialogPath, 'utf8');
  const headerColumnPath = resolve(dirname(fileURLToPath(import.meta.url)), 'physicsPaintTrackHeaderColumn.tsx');
  const headerColumnSource = () => readFileSync(headerColumnPath, 'utf8');
  const trackRowPath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintTrackRow.tsx');
  const trackRowSource = () => readFileSync(trackRowPath, 'utf8');
  // French-only copy tokens never allowed on the CRUD surfaces (D-14); note
  // 'clips' is intentionally excluded — the English labels 'loop clips' and
  // the 'rotoLoopClips' identifiers contain it legitimately. Word boundaries
  // keep English identifiers like 'copiedAppFrame'/'copiedStrokeCount' (the
  // roto copy/paste surface) from tripping the 'copie' token.
  const frenchCopyPattern = /\b(copie|supprimer|renommer|bloquant|confirmer|annuler)\b/;

  it('commits rename fail-closed in the strip: trim, 64-char cap, control-char rejection, then the intent (T-47-02-01 / ASVS V5)', () => {
    const strip = source();
    expect(strip).toContain('.trim()');
    expect(strip).toContain('MAX_TRACK_NAME_LENGTH');
    expect(strip).toContain('TRACK_NAME_CONTROL_CHAR');
    expect(strip).toContain('props.onRenameTrack?.(');
  });

  it('opens the acknowledge-and-delete dialog only through requestDeleteTrack; the commit lives only in the dialog (D-17)', () => {
    const strip = source();
    expect(strip).toContain('requestDeleteTrack(layerId, trackId)');
    // The strip never commits — the dialog's Confirm is the only delete entry.
    expect(strip).not.toContain('commitDeleteTrack');
    const dialog = dialogSource();
    expect(dialog).toContain('commitDeleteTrack(layerId, trackId, true)');
    expect(dialog).toContain('At least one Paint track is required.');
  });

  it('routes the header-drag reorder through reorderTrack with the stable id and a numeric order only (T-47-02-03 / Pitfall 1)', () => {
    const strip = source();
    expect(strip).toContain('onReorderTrack?.(');
    // The grip lives on the row surface (PhysicsPaintTrackRowHeader renders
    // it and fires onGripPointerDown); the column passes the intent through to
    // the rows, and the strip never renders the grip itself.
    const rowSource = trackRowSource();
    expect(rowSource).toContain('physics-paint-track-row-grip');
    expect(rowSource).toContain('onGripPointerDown');
    expect(headerColumnSource()).toContain('onGripPointerDown');
    const studio = studioSource();
    expect(studio).toContain('reorderTrack(layerId, trackId, newOrder)');
    // 261022-iff: the document solo setter is retired — the one global Solo is
    // session-only (physicsPaintSoloArm), never a document mutation. Split the
    // literal so this absence assertion cannot read as a live reference.
    expect(studio).not.toContain(['setTrack', 'Solo('].join(''));
  });

  it('keeps every new CRUD surface copy English (D-14)', () => {
    const surfaces = `${source()}\n${dialogSource()}\n${headerColumnSource()}`;
    expect(surfaces).not.toMatch(frenchCopyPattern);
    const dialog = dialogSource();
    expect(dialog).toContain('Delete track');
    expect(dialog).toContain('frames');
    expect(dialog).toContain('Hold reference');
  });
});

describe('PhysicsPaintWorkflowStrip cross-track drag wiring (47-05 Task 1)', () => {
  it('wires the cross-track gesture ONLY through the rows-region capture listener, never through the header reorder grab (D-18)', () => {
    const strip = source();
    // The gesture hook is mounted in the strip.
    expect(strip).toContain('usePhysicsPaintCrossTrackDrag');
    expect(strip).toContain('crossTrackDrag.onPointerDown');
    // The rows-region is the only entry point for the content gesture.
    expect(strip).toContain('physics-paint-rows-region');
    // The reorder grip (47-02) never starts the cross-track session — the
    // grip wires ONLY handleGripPointerDown, which routes through reorderTrack.
    expect(strip).not.toContain('onGripPointerDown={crossTrackDrag');
    expect(strip).not.toContain('onGripPointerDown={(event) => crossTrackDrag');
  });

  it('passes the read-only destination highlight and insertion preview to the rows (D-16)', () => {
    const strip = source();
    expect(strip).toContain('crossDestination={');
    expect(strip).toContain('crossInsertionFrame={');
  });

  it('ships the destination-highlight and insertion-preview CSS classes', () => {
    const stylesheet = css();
    expect(stylesheet).toContain('.physics-paint-track-row-cross-destination');
    expect(stylesheet).toContain('.physics-paint-track-row-insertion-preview');
  });
});

describe('PhysicsPaintWorkflowStrip cross-track commit wiring (47-05 Task 2)', () => {
  it('routes the crossed release through physicPaintStore.moveTrackItems and publishes through the action bundle (D-17)', () => {
    const strip = source();
    expect(strip).toContain('physicPaintStore.moveTrackItems(layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource)');
    expect(strip).toContain('moveTrackItems: async (layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource) =>');
    expect(strip).toContain('publishStatus: (message) => props.rotoPhysicalActions?.publishStatus?.(message)');
    expect(strip).toContain('setApplyStatus: (status) => props.rotoPhysicalActions?.setApplyStatus?.(status)');
  });

  it('ships the two moved tracks to the main window before the gesture resolves (studio-realm-divergence)', () => {
    // moveTrackItems mutates BOTH tracks in this realm with no applyPayload —
    // the coordinator's delete-rails cannot express its exact-key delete half.
    // Without this ship the parent's records go stale and every later physical
    // edit is rejected ("Roto physical record ref ... no longer matches").
    const strip = source();
    expect(strip).toContain('publishDocumentSync?: () => Promise<void>');
    const portStart = strip.indexOf('moveTrackItems: async (layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource) => {');
    const portEnd = strip.indexOf('publishStatus: (message)', portStart);
    const port = strip.slice(portStart, portEnd);
    expect(port).toContain('await props.publishDocumentSync?.()');
  });

  it('wires one-click cross-track frame/rail selection through the rows (47 close-out UAT round 5)', () => {
    const strip = source();
    expect(strip).toContain('onSelectTrackFrame?: (trackId: string, frame: number) => void');
    expect(strip).toContain('onSelectTrackRail?: (trackId: string, rail: TrackRowRailSelection) => void');
    // Every non-active row receives both intents — a click selects AND
    // activates the track in one gesture.
    expect(strip).toContain('onSelectTrackFrame={props.onSelectTrackFrame}');
    expect(strip).toContain('onSelectTrackRail={props.onSelectTrackRail}');
  });

  it('wires the one-click cross-track selection intents in the Studio bundle (47 close-out UAT rounds 5+7)', () => {
    const studio = studioSource();
    // The Studio owns the intents: the click activates the track and applies
    // the selection SYNCHRONOUSLY in the click handler (the deferred seam
    // effect ran after the paint, so the first click's selection was never
    // visible — the 2-click bug). The ref guard keeps the track-switch reset
    // effect from reseeding over the just-applied selection.
    expect(studio).toContain('onSelectTrackFrame: handleSelectTrackFrame');
    expect(studio).toContain('onSelectTrackRail: handleSelectTrackRail');
    expect(studio).toContain('const handleSelectTrackFrame');
    expect(studio).toContain('const handleSelectTrackRail');
    const frameStart = studio.indexOf('const handleSelectTrackFrame');
    const frameBlock = studio.slice(frameStart, studio.indexOf('const handleSelectTrackRail', frameStart));
    expect(frameBlock).toContain('switchActiveTrack(layerId, trackId, () => {');
    expect(frameBlock).toContain('crossTrackSelectionPendingRef.current = true');
    expect(frameBlock).toContain('handleNavigateToSyncedFrame(frame)');
    expect(frameBlock).toContain('getRotoRealKeyRecordByAppFrame');
    expect(frameBlock).toContain('selectedKeyId.value = key?.keyId ?? null');
    // The rail intent routes through the canonical plain-selection handler.
    const railStart = studio.indexOf('const handleSelectTrackRail');
    const railBlock = studio.slice(railStart, studio.indexOf('const navigateLinkedGroup', railStart));
    expect(railBlock).toContain("handleSelectRotoKeyRail({ firstKeyId: rail.firstKeyId, keyIds: rail.keyIds }, 'plain')");
    expect(railBlock).toContain('selectedLoopClipIds.value = [rail.loopId]');
  });

  it('activates the destination track after a committed move (47 close-out UAT)', () => {
    const strip = source();
    // The commit wrapper activates the destination through the same
    // onSelectTrack route a row click uses — only on success, never on a
    // rejection (the source track stays active on a failed move).
    const portStart = strip.indexOf('moveTrackItems: async (layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource) => {');
    const portEnd = strip.indexOf('publishStatus: (message)', portStart);
    const port = strip.slice(portStart, portEnd);
    expect(port).toContain('physicPaintStore.moveTrackItems(layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource)');
    expect(port).toContain('if (!result.ok) return result;');
    expect(port).toContain('props.onSelectTrack?.(toTrackId)');
  });

  it('keeps the header reorder grab release completely outside the cross-track commit (D-18)', () => {
    const strip = source();
    const gripStart = strip.indexOf('const handleGripPointerDown');
    const gripBlock = strip.slice(gripStart, strip.indexOf('}, [computeReorderInsertionIndex, props.onReorderTrack]);', gripStart));
    // The grip routes through reorderTrack (47-02) — order-only intent.
    expect(gripBlock).toContain('onReorderTrack');
    expect(gripBlock).not.toContain('moveTrackItems');
    expect(gripBlock).not.toContain('crossTrackDrag');
  });
});

describe('PhysicsPaintWorkflowStrip Bg rail click-to-select pass-through (49-06 UAT round 8)', () => {
  it('passes onSelectBackgroundClip down to the Bg row so a rail click reaches the controller', () => {
    const strip = source();
    const bgRowStart = strip.indexOf('kind="background"');
    expect(bgRowStart).toBeGreaterThanOrEqual(0);
    const bgRowEnd = strip.indexOf('/>', bgRowStart);
    const bgRow = strip.slice(bgRowStart, bgRowEnd);
    // The whole-rail onClick routes to the controller — without this pass-through
    // the rail's onClick fires with an undefined handler and selection never
    // happens.
    expect(bgRow).toContain('onSelectBackgroundClip={props.onSelectBackgroundClip}');
    expect(bgRow).toContain('selectedBackgroundClipId={props.selectedBackgroundClipId}');
  });
});

describe('PhysicsPaintWorkflowStrip toolbox Actions section (260905-dso)', () => {
  it('renders the Actions section with guarded Apply and Clear buffer buttons in the toolbox popover', () => {
    const header = getHeaderBlock(source());
    const headingIndex = header.indexOf('<div class="physics-paint-toolbox-section-heading">Scripts</div>');
    expect(headingIndex).toBeGreaterThanOrEqual(0);
    // The two buffer buttons sit side by side on one line (260905-dso).
    expect(header).toContain('physics-paint-toolbox-actions-row');
    const applyIndex = header.indexOf('aria-label="Apply Script to Frame"', headingIndex);
    const clearIndex = header.indexOf('aria-label="Clear Script Buffer"', headingIndex);
    expect(applyIndex).toBeGreaterThan(headingIndex);
    expect(clearIndex).toBeGreaterThan(applyIndex);
    const applyBlock = getButtonBlock(header, 'Apply Script to Frame');
    expect(applyBlock).toContain('aria-disabled');
    expect(applyBlock.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(applyBlock).toContain('aria-describedby');
    expect(applyBlock).not.toContain('title=');
    expect(applyBlock).toContain("(event.key === 'Enter' || event.key === ' ') && !props.canApplyScriptAction");
    // Both buttons use the guarded styled-tooltip idiom with region bottom.
    expect(header).toContain("buildGuardedActionTooltipCopy('Apply Script to Frame'");
    expect(header).toContain("buildGuardedActionTooltipCopy('Clear Script from buffer'");
    expect(header).toContain('region="bottom"');
  });

  it('guards activation before the handler and reads availability reactively from the controller ports', () => {
    const code = source();
    expect(code).toContain('props.rotoScript?.availability.value');
    expect(code).toContain('scriptAvailability?.canApply');
    expect(code).toContain('scriptAvailability?.canDiscard');
    expect(code).toContain('props.rotoScriptActionMutationDisabledReason?.value');
    const applyGuard = code.indexOf('if (!props.canApplyScriptAction) return;');
    expect(applyGuard).toBeGreaterThanOrEqual(0);
    expect(code.indexOf('props.onApplyScript?.()')).toBeGreaterThan(applyGuard);
    const clearGuard = code.indexOf('if (!props.canClearScriptBuffer) return;');
    expect(clearGuard).toBeGreaterThanOrEqual(0);
    expect(code.indexOf('props.onDiscardScript?.()')).toBeGreaterThan(clearGuard);
  });

  it('opens the popover from the Actions section alone and carries the plain Tools label (260911-s1j)', () => {
    const code = source();
    expect(code).toContain('props.onApplyScript || props.onDiscardScript');
    // 260911-s1j: the enable intent + its state-carrying aria-label and the
    // interpolation badge are retired — the row button owns per-track on/off.
    expect(code).not.toContain('onInterpolationEnabledChange');
    expect(code).toContain('aria-label="Timeline tools"');
    expect(code).not.toContain('class="physics-paint-toolbox-badge"');
  });

  it('declares the Actions ports on the strip and static chrome props and wires them from the Studio workflow memo', () => {
    const code = source();
    const propsInterface = getWorkflowStripPropsInterface(code);
    expect(propsInterface).toContain('onApplyScript?: () => void;');
    expect(propsInterface).toContain('onDiscardScript?: () => void;');
    expect(propsInterface).toContain('rotoScriptActionMutationDisabledReason?: ReadonlySignal<string | null>;');
    const staticChrome = getStaticChromePropsInterface(code);
    expect(staticChrome).toContain('onApplyScript?: () => void;');
    expect(staticChrome).toContain('onDiscardScript?: () => void;');
    expect(staticChrome).toContain('canApplyScriptAction: boolean;');
    expect(staticChrome).toContain('applyScriptActionDisabledReason: string | null;');
    expect(staticChrome).toContain('canClearScriptBuffer: boolean;');
    expect(staticChrome).toContain('clearScriptBufferDisabledReason: string | null;');
    const studio = studioSource();
    expect(studio).toContain('onApplyScript: handleApplyScript,');
    expect(studio).toContain('onDiscardScript: handleDiscardScript,');
    expect(studio).toContain('rotoScriptActionMutationDisabledReason: rotoScriptLibrary.actionMutationDisabledReason,');
  });
});

describe('Tools popover Scripts / Living Script regroup (261022-o2a, supersedes 261022-ne3)', () => {
  it('keeps the Scripts section to three actions ending before the Living Script heading', () => {
    const header = getHeaderBlock(source());
    const headingIndex = header.indexOf('<div class="physics-paint-toolbox-section-heading">Scripts</div>');
    expect(headingIndex).toBeGreaterThanOrEqual(0);
    const scriptsRowIndex = header.indexOf('class="physics-paint-toolbox-scripts-row"', headingIndex);
    expect(scriptsRowIndex).toBeGreaterThan(headingIndex);
    const livingHeadingIndex = header.indexOf('<div class="physics-paint-toolbox-section-heading">Living Script</div>', scriptsRowIndex);
    expect(livingHeadingIndex).toBeGreaterThan(scriptsRowIndex);
    // The divider separates the saved-Script actions from the buffer row.
    const dividerIndex = header.indexOf('class="physics-paint-toolbox-divider"', scriptsRowIndex);
    expect(dividerIndex).toBeGreaterThan(scriptsRowIndex);
    expect(livingHeadingIndex).toBeGreaterThan(dividerIndex);
    const actionsIndex = header.indexOf('class="physics-paint-toolbox-actions-row"', livingHeadingIndex);
    expect(actionsIndex).toBeGreaterThan(livingHeadingIndex);

    const row = header.slice(scriptsRowIndex, livingHeadingIndex);
    const order = ['aria-label="Save Script"', 'aria-label="Load + Apply to Frame"', 'aria-label="Run Script"'];
    const indices = order.map((token) => row.indexOf(token));
    indices.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    }
    const guards: ReadonlyArray<readonly [string, string]> = [
      ['Save Script', 'canSaveScript'],
      ['Load + Apply to Frame', 'canLoadAndApplyScript'],
      ['Run Script', 'canCreateRailFromScript'],
    ];
    for (const [label, guard] of guards) {
      const block = getButtonBlock(row, label);
      expect(block).toContain('physics-paint-roto-key-icon-button');
      expect(block).toContain(`if (!props.${guard}) return;`);
      expect(block).toContain(`aria-disabled={!props.${guard}`);
      expect(block.replace(/aria-disabled/g, '')).not.toContain('disabled=');
      expect(block).toContain("(event.key === 'Enter' || event.key === ' ')");
    }
    // 261022-o2a UAT: Save is icon-only; Apply and Run Script keep labels and
    // the three actions stay on one line.
    const saveBlock = getButtonBlock(row, 'Save Script');
    expect(saveBlock).not.toContain('physics-paint-roto-key-icon-label');
    expect(row).toContain('physics-paint-roto-key-icon-label">Apply<');
    expect(row).not.toContain('physics-paint-roto-key-icon-label">Load + Apply<');
    expect(row).toContain('physics-paint-roto-key-icon-label">Run Script<');
    expect(row).toContain("buildGuardedActionTooltipCopy('Save Script', props.saveScriptDisabledReason)");
    expect(row).toContain("buildGuardedActionTooltipCopy('Load + Apply to Frame', props.loadAndApplyScriptDisabledReason)");
    expect(row).toContain("buildGuardedActionTooltipCopy('Run Script', props.createRailFromScriptDisabledReason)");
    expect(row).toContain('id="roto-key-action-reason-save-script"');
    expect(row).toContain('id="roto-key-action-reason-load-apply"');
    // Both selection-dependent actions route through the picker.
    expect(row).toContain("props.onOpenScriptPicker?.('load-apply')");
    expect(row).toContain("props.onOpenScriptPicker?.('create-rail')");
    // Delete / Refresh clones are gone with their reason ids.
    expect(header).not.toContain('aria-label="Delete Script"');
    expect(header).not.toContain('aria-label="Refresh Scripts"');
    expect(header).not.toContain('roto-key-action-reason-delete-script');
    expect(header).not.toContain('roto-key-action-reason-refresh-scripts');
  });

  it('puts Copy / Apply / Clear in the Living Script row in that order', () => {
    const header = getHeaderBlock(source());
    const livingHeadingIndex = header.indexOf('<div class="physics-paint-toolbox-section-heading">Living Script</div>');
    expect(livingHeadingIndex).toBeGreaterThanOrEqual(0);
    const actionsIndex = header.indexOf('class="physics-paint-toolbox-actions-row"', livingHeadingIndex);
    expect(actionsIndex).toBeGreaterThan(livingHeadingIndex);
    const rowEnd = getMatchingDivEnd(header, actionsIndex);
    const row = header.slice(actionsIndex, rowEnd);
    const order = [
      'aria-label="Copy Script"',
      'aria-label="Apply Script to Frame"',
      'aria-label="Clear Script Buffer"',
    ];
    const indices = order.map((token) => row.indexOf(token));
    indices.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    }
    expect(row).toContain('physics-paint-roto-key-icon-label">Copy<');
    expect(row).toContain('physics-paint-roto-key-icon-label">Apply<');
    expect(row).toContain('physics-paint-roto-key-icon-label">Clear<');
    const copyBlock = getButtonBlock(row, 'Copy Script');
    expect(copyBlock).toContain('if (!props.canCopyScriptAction) return;');
    expect(copyBlock).toContain('aria-disabled={!props.canCopyScriptAction');
    expect(copyBlock.replace(/aria-disabled/g, '')).not.toContain('disabled=');
    expect(copyBlock).toContain("(event.key === 'Enter' || event.key === ' ') && !props.canCopyScriptAction");
    expect(row).toContain('id="roto-key-action-reason-copy-script"');
    expect(row).toContain("buildGuardedActionTooltipCopy('Copy Script', props.copyScriptActionDisabledReason)");
    // The preserved buffer actions keep their exact guarded shape.
    expect(row).toContain('aria-label="Apply Script to Frame"');
    expect(row).toContain('aria-label="Clear Script Buffer"');
    expect(row).toContain("buildGuardedActionTooltipCopy('Apply Script to Frame', props.applyScriptActionDisabledReason)");
    expect(row).toContain("buildGuardedActionTooltipCopy('Clear Script from buffer', props.clearScriptBufferDisabledReason)");
  });

  it('declares the clone ports, derives availability in render, wraps the row, and wires the Studio callback', () => {
    const code = source();
    const propsInterface = getWorkflowStripPropsInterface(code);
    expect(propsInterface).toContain('onSaveScript?: () => void;');
    expect(propsInterface).toContain('rotoScriptLibraryAvailability?: ReadonlySignal<RotoScriptLibraryAvailability>;');
    const staticChrome = getStaticChromePropsInterface(code);
    expect(staticChrome).toContain('onSaveScript?: () => void;');
    expect(staticChrome).toContain('canSaveScript: boolean;');
    expect(staticChrome).toContain('saveScriptDisabledReason: string | null;');
    // Render-time reads of the signal references — no state, no effect.
    expect(code).toContain('const scriptLibraryAvailability = props.rotoScriptLibraryAvailability?.value ?? null;');
    // 261022-o2a UAT: Save also mirrors the Living Script Copy gate — no
    // script in memory greys it out, and painting activates it.
    expect(code).toContain('&& (scriptAvailability?.canCopy ?? false);');
    expect(code).toContain('scriptLibraryAvailability?.saveDisabledReason ?? scriptAvailability?.copyDisabledReason');
    expect(code).toContain('onSaveScript={props.onSaveScript}');
    const rule = getCssRuleBlock(css(), '.physics-paint-toolbox-scripts-row {');
    expect(rule).toContain('flex-wrap: nowrap');
    const studio = studioSource();
    expect(studio).toContain('const handleSaveScript = useCallback(');
    expect(studio).toContain('void rotoScriptLibrary.saveActiveFrame();');
    expect(studio).toContain('onSaveScript: handleSaveScript,');
    expect(studio).toContain('rotoScriptLibraryAvailability: rotoScriptLibrary.availability,');
  });

  it('derives Load + Apply without the sidebar-selection fallback and wraps both rows', () => {
    const code = source();
    // The sidebar-selection fallback and its copy are gone.
    expect(code).not.toContain('scriptLibraryHasSelection');
    expect(code).not.toContain("'Select a project Script first.'");
    expect(code).not.toContain('const scriptPlayDisabledReason = props.rotoScriptPlayDisabledReason?.value ?? null;');
    expect(code).toContain('const hasProjectScripts = (props.rotoScriptLibraryRows?.value.length ?? 0) > 0;');
    expect(code).toContain("'No project Scripts yet. Save the current frame as a Script first.'");
    expect(code).toContain('scriptAvailability?.replacementApplyDisabledReason');
    expect(code).toContain('scriptAvailability?.canCopy');
    expect(code).toContain('scriptAvailability?.copyDisabledReason');
    expect(code).toContain("props.onOpenScriptPicker?.('load-apply')");
    expect(code).toContain("props.onOpenScriptPicker?.('create-rail')");
    // Scripts stays on one line; the Living Script row wraps.
    expect(getCssRuleBlock(css(), '.physics-paint-toolbox-scripts-row {')).toContain('flex-wrap: nowrap');
    expect(getCssRuleBlock(css(), '.physics-paint-toolbox-actions-row {')).toContain('flex-wrap: wrap');
    expect(getCssRuleBlock(css(), '.physics-paint-toolbox-popover {')).toContain('max-height: 360px');
  });

  it('removes the retired ports and the Studio wiring they fed', () => {
    const code = source();
    const propsInterface = getWorkflowStripPropsInterface(code);
    for (const port of [
      'onLoadAndApplyScript',
      'onDeleteScript',
      'onRefreshScripts',
      'rotoScriptLibrarySelected',
      'rotoScriptPlayDisabledReason',
    ]) {
      expect(propsInterface).not.toContain(port);
    }
    const staticChrome = getStaticChromePropsInterface(code);
    for (const port of [
      'onLoadAndApplyScript',
      'onDeleteScript',
      'canDeleteScript',
      'deleteScriptDisabledReason',
      'onRefreshScripts',
      'canRefreshScripts',
      'refreshScriptsDisabledReason',
    ]) {
      expect(staticChrome).not.toContain(port);
    }
    // The surviving ports stay declared.
    expect(propsInterface).toContain('onSaveScript?: () => void;');
    expect(propsInterface).toContain("onOpenScriptPicker?: (intent: 'load-apply' | 'create-rail') => void;");
    expect(propsInterface).toContain('rotoScriptLibraryRows?: ReadonlySignal<readonly RotoScriptLibraryRow[]>;');
    expect(propsInterface).toContain('onCopyScript?: () => void;');
    expect(propsInterface).toContain('rotoScriptLibraryAvailability?: ReadonlySignal<RotoScriptLibraryAvailability>;');
    expect(staticChrome).toContain('canLoadAndApplyScript: boolean;');
    expect(staticChrome).toContain('loadAndApplyScriptDisabledReason: string | null;');
    expect(staticChrome).toContain('canCreateRailFromScript: boolean;');
    const studio = studioSource();
    for (const retired of [
      'const handleLoadAndApplyScript = useCallback(',
      'const handleDeleteScript = useCallback(',
      'const handleRefreshScripts = useCallback(',
      'onLoadAndApplyScript: handleLoadAndApplyScript,',
      'onDeleteScript: handleDeleteScript,',
      'onRefreshScripts: handleRefreshScripts,',
      'rotoScriptLibrarySelected: rotoScriptLibrary.selected,',
      'rotoScriptPlayDisabledReason: rotoPlayScript.disabledReason,',
    ]) {
      expect(studio).not.toContain(retired);
    }
    // Neither retired controller call is wired to the workflow strip anymore
    // (the right-panel Scripts tab keeps its own onRefresh/onRequestDelete).
    expect(studio).not.toContain('onRefreshScripts:');
    expect(studio).not.toContain('onDeleteScript:');
    // The surviving Studio wiring.
    expect(studio).toContain('const handleSaveScript = useCallback(');
    expect(studio).toContain('const handleCopyScript = useCallback(');
    expect(studio).toContain('const openScriptPicker = useCallback(');
    expect(studio).toContain('void handleSelectedScriptLoadAndApply();');
    expect(studio).toContain('void rotoPlayScript.openConfirmation();');
    expect(studio).toContain('void rotoScript.copyScript().then((success) => {');
    expect(studio).toContain('onSaveScript: handleSaveScript,');
    expect(studio).toContain('onOpenScriptPicker: openScriptPicker,');
    expect(studio).toContain('rotoScriptLibraryRows: rotoScriptLibrary.rows,');
    expect(studio).toContain('onCopyScript: handleCopyScript,');
    expect(studio).toContain('rotoScriptLibraryAvailability: rotoScriptLibrary.availability,');
  });
});

describe('PhysicsPaintWorkflowStrip scrub playhead feed contract (G-52-9 drag-gate)', () => {
  it('declares the optional rotoScrubFrame signal prop on the strip interface', () => {
    const code = source();
    expect(getWorkflowStripPropsInterface(code)).toContain('rotoScrubFrame?: ReadonlySignal<number | null>;');
  });

  it('feeds the playhead bar the scrub signal and lets the armed feed win inside the bar leaf', () => {
    const code = source();
    // The call site passes the signal REFERENCE (the strip body never reads
    // .value, so the strip never subscribes to per-drag-frame updates).
    const barStart = code.indexOf('function PhysicsPaintPlayheadBar(');
    expect(barStart).toBeGreaterThanOrEqual(0);
    const barEnd = code.indexOf('function PhysicsPaintWorkflowLiveStatus(', barStart);
    const bar = code.slice(barStart, barEnd);
    expect(bar).toContain('scrubFrame?: ReadonlySignal<number | null>;');
    expect(bar).toContain('props.scrubFrame?.value ?? props.currentFrame.value');
    const callStart = code.indexOf('<PhysicsPaintPlayheadBar');
    expect(callStart).toBeGreaterThanOrEqual(0);
    const call = code.slice(callStart, code.indexOf('/>', callStart));
    expect(call).toContain('scrubFrame={props.rotoScrubFrame}');
  });
});

describe('Frame go-to popover source contract (261105-cgl Task 2)', () => {
  const outputLiteral = '<output class="physics-paint-current-frame">{playbackAppFrame ?? props.currentFrame.value}</output>';

  it('keeps the pinned output literal exactly once, inside the trigger button', () => {
    const code = source();
    expect(countOccurrences(code, outputLiteral)).toBe(1);
    const outputIndex = code.indexOf(outputLiteral);
    const triggerStart = code.lastIndexOf('<button', outputIndex);
    const triggerEnd = code.indexOf('</button>', outputIndex);
    expect(triggerStart).toBeGreaterThanOrEqual(0);
    expect(triggerEnd).toBeGreaterThan(outputIndex);
    const trigger = code.slice(triggerStart, triggerEnd);
    expect(trigger).toContain('physics-paint-current-frame-trigger');
    // The popover shell positions itself from this anchor; without the ref it
    // stays mounted with visibility:hidden (the 261105-cgl UAT "no work" bug).
    expect(trigger).toContain('ref={triggerRef}');
    expect(trigger).toContain('aria-haspopup="dialog"');
    expect(trigger).toContain('aria-expanded={open.value}');
    expect(trigger).toContain('aria-controls={open.value ? \'physics-paint-frame-goto-popover\' : undefined}');
  });

  it('opens in Frame mode, seeds from the live read, and never follows playback ticks while open', () => {
    const code = source();
    const openStart = code.indexOf('const openFrameGoto = () => {');
    const openBlock = code.slice(openStart, code.indexOf('};', openStart) + 2);
    expect(openStart).toBeGreaterThanOrEqual(0);
    // The unit is a timeline display choice — opening never resets it.
    expect(openBlock).not.toContain('setTimelineUnitMode');
    expect(openBlock).toContain('props.playbackTick?.peek()?.appFrame ?? props.currentFrame.peek()');
    expect(openBlock).toContain('normalizeFrameGotoFrame(live, lastFrame)');
    expect(openBlock).toContain('open.value = true');
    // The draft is a state seed, not a derived read of the playback tick.
    expect(code).toContain('const draftFrame = useSignal(0);');
  });

  it('resolves every entry through the shared helper and forwards to the Studio navigation path', () => {
    const code = source();
    const commitStart = code.indexOf('const commitFrameGoto = (value: number) => {');
    const commitBlock = code.slice(commitStart, code.indexOf('};', commitStart) + 2);
    expect(commitStart).toBeGreaterThanOrEqual(0);
    expect(commitBlock).toContain('resolveFrameGotoTarget(unitMode, value, fps, lastFrame)');
    expect(commitBlock).toContain('if (target === null) return;');
    expect(commitBlock).toContain('props.onGoToFrame?.(target)');
    // The stepper value is the display projection, never the raw frame in
    // seconds mode.
    expect(code).toContain('resolveFrameGotoValue(unitMode, draftFrame.value, fps)');
    // The static-chrome call wires the existing synced-frame path.
    expect(code).toContain('onGoToFrame={props.onNavigateToSyncedFrame}');
    expect(code).toContain('lastFrame={Math.max(0, frameCells.length - 1)}');
  });

  it('reuses the toolbox popover shell with its own id/class and a one-layer dismissal', () => {
    const code = source();
    expect(code).toContain('panelId="physics-paint-frame-goto-popover"');
    expect(code).toContain('className="physics-paint-frame-goto-popover"');
    expect(code).toContain("panelId?: string;");
    expect(code).toContain("className?: string;");
    expect(code).toContain("id={props.panelId ?? 'physics-paint-toolbox-popover'}");
    // Escape consumes only its own layer; outside pointerdown uses the shared
    // classifier so interior/portaled hits never dismiss.
    expect(code).toContain('shouldDismissToolboxPopover(event.target, [triggerRef.current, panelRef.current])');
    expect(code).toContain('event.stopImmediatePropagation();');
  });

  it('switches the unit on pointerdown and commits a typed value before dismissal', () => {
    const code = source();
    // Interior presses can never close the panel, even if the containment
    // probe is inconclusive (UAT: the Seconds switch appeared dead).
    expect(code).toContain('dismissExempt');
    expect(code).toContain("data-toolbox-dismiss-exempt={props.dismissExempt ? '' : undefined}");
    expect(code).toContain("onPointerDown={(event) => { event.preventDefault(); setTimelineUnitMode('frame'); }}");
    expect(code).toContain("onPointerDown={(event) => { event.preventDefault(); setTimelineUnitMode('seconds'); }}");
    // The ruler labels follow the same shared unit signal.
    expect(code).toContain('const timelineUnitMode = getTimelineUnitMode();');
    expect(code).toContain("timelineUnitMode === 'seconds'");
    expect(code).toContain('formatRulerSecondsLabel(framesToSeconds(frame, props.projectFps ?? 1))');
    // A typed value must commit before the outside click unmounts the panel.
    expect(code).toContain('if (active instanceof HTMLElement && panelRef.current?.contains(active)) active.blur();');
  });
});

describe('59-11 Task 2: resolveTrackRowLayout — one measured layout for body, header and content height (MUI-04/MUI-05)', () => {
  it('reserves exactly one row unit per collapsed rail — byte-identical to the pre-59-11 rowCount product', () => {
    const layout = resolveTrackRowLayout([
      { trackId: 'a', laneCount: 0 },
      { trackId: 'b', laneCount: 0 },
      { trackId: 'bg', laneCount: 0 },
    ]);
    // The old derivation was `rowCount * 31`; the measured one must produce the
    // same numbers for every collapsed document.
    expect(layout.rows.map((row) => row.height)).toEqual([31, 31, 31]);
    expect(layout.rows.map((row) => row.offset)).toEqual([0, 31, 62]);
    expect(layout.totalHeight).toBe(3 * 31);
  });

  it('adds one 18px lane row per visible display lane plus ONE 2px post-block gap', () => {
    const layout = resolveTrackRowLayout([
      { trackId: 'a', laneCount: 0 },
      { trackId: 'b', laneCount: 1 },
      { trackId: 'c', laneCount: 3 },
    ]);
    expect(layout.rows.map((row) => row.height)).toEqual([31, 31 + 18 + 2, 31 + 3 * 18 + 2]);
    expect(layout.rows.map((row) => row.height)).toEqual([31, 51, 87]);
    expect(layout.rows.map((row) => row.offset)).toEqual([0, 31, 82]);
    expect(layout.totalHeight).toBe(169);
    // Every entry's rail band stays one row unit — only the block grows.
    expect(layout.rows.map((row) => row.railHeight)).toEqual([31, 31, 31]);
  });

  it('caps a fully populated block at four display lanes (105px), never five (123px)', () => {
    const layout = resolveTrackRowLayout([{ trackId: 'a', laneCount: 4 }]);
    expect(layout.rows[0]!.laneCount).toBe(4);
    expect(layout.rows[0]!.height).toBe(31 + 4 * 18 + 2);
    expect(layout.rows[0]!.height).toBe(105);
    expect(layout.rows[0]!.height).not.toBe(123);
    // A caller that smuggles a fifth lane (five MODEL channels) is clamped to
    // the four DISPLAY lanes 59-10 can produce.
    expect(resolveTrackRowLayout([{ trackId: 'a', laneCount: 5 }]).rows[0]!.laneCount).toBe(4);
    // Non-finite / negative inputs fail closed to a collapsed row.
    expect(resolveTrackRowLayout([{ trackId: 'a', laneCount: Number.NaN }]).rows[0]!.laneCount).toBe(0);
    expect(resolveTrackRowLayout([{ trackId: 'a', laneCount: -2 }]).rows[0]!.laneCount).toBe(0);
  });

  it('derives the content height, the row offsets and the lane count from the SAME measured array', () => {
    const code = source();
    // The uniform product is gone — the content height is the layout total.
    expect(code).not.toContain('rowCount * STRIP_ROW_HEIGHT_PX');
    expect(code).toContain('const contentHeightPx = rowLayout.totalHeight;');
    // The row unit appears in exactly three places: its definition, its ONE use
    // inside resolveTrackRowLayout, and the min-height row unit.
    const rowUnitLines = code.split('\n').filter((line) => line.includes('STRIP_ROW_HEIGHT_PX'));
    expect(rowUnitLines).toHaveLength(3);
    expect(rowUnitLines[0]).toContain('const STRIP_ROW_HEIGHT_PX = 31;');
    expect(rowUnitLines[1]).toContain('const railHeight = STRIP_ROW_HEIGHT_PX;');
    expect(rowUnitLines[2]).toContain('STRIP_MIN_ROWS * STRIP_ROW_HEIGHT_PX');
    // The lane count is the shared row-side derivation (59-10's display
    // projection), never a second guess, and the strip reads the one session
    // expansion signal narrowly — it never writes it.
    expect(code).toContain('resolveTrackMotionLaneCount');
    expect(code).toContain('const expandedRailSelection = railMotionExpandedSelection.value;');
    expect(code).not.toContain('railMotionExpandedSelection.value =');
    // The header column consumes the SAME array instance the body uses.
    expect(code).toContain('rowLayout: rowLayout.rows,');
    expect(code).toContain('rowLayout.rows');
  });
});

describe('261107: resolveTrackRowLayout — rail row + lanes + post-block gap only', () => {
  function heightOf(laneCount: number): number {
    return resolveTrackRowLayout([{ trackId: 'a', laneCount }]).rows[0]!.height;
  }

  it('measures 31 + lanes × 18 + the 2px gap', () => {
    expect(heightOf(0)).toBe(31);
    expect(heightOf(1)).toBe(51);
    expect(heightOf(2)).toBe(69);
    expect(heightOf(3)).toBe(87);
    expect(heightOf(4)).toBe(105);
    expect(resolveTrackRowLayout([{ trackId: 'a', laneCount: 3 }]).rows[0]!.height).toBe(87);
  });

  it('fails a non-finite lane count closed to a collapsed row', () => {
    const nan = resolveTrackRowLayout([{ trackId: 'a', laneCount: Number.NaN }]);
    expect(nan.rows[0]!.height).toBe(31);
  });

  it('keeps the following row offsets measured from the taller block', () => {
    const layout = resolveTrackRowLayout([
      { trackId: 'a', laneCount: 2 },
      { trackId: 'b', laneCount: 0 },
    ]);
    expect(layout.rows.map((row) => row.height)).toEqual([69, 31]);
    expect(layout.rows.map((row) => row.offset)).toEqual([0, 69]);
    expect(layout.totalHeight).toBe(100);
    expect(resolveReorderInsertionIndex(68, { top: 0, scrollTop: 0 }, layout.rows)).toBe(0);
    expect(resolveReorderInsertionIndex(69, { top: 0, scrollTop: 0 }, layout.rows)).toBe(1);
  });

  it('keeps the retired Add channel row and its menu out of the layout', () => {
    const code = source();
    expect(code).not.toContain('addChannelRow');
    expect(code).not.toContain('activeMotionAddChannelRow');
    expect(code).not.toContain('resolveMotionCommandAvailability(');
    expect(code).not.toContain('resolveKeylessMotionDisplayLanes(');
    // The menu identity is still read-only here.
    expect(code).not.toMatch(/railMotionChannelMenuRailId\.value\s*=(?!=)/);
  });
});

describe('261107: the Animate button hosts the channel menu', () => {
  it('hands the header column the bundle built from the same record/view/cursor the body consumes', () => {
    const code = source();
    expect(code).toContain('motionHeader: activeMotionHeader,');
    expect(code).toContain('const activeMotionHeader: TimelineMotionHeaderGroupProps | null');
    expect(code).toContain('channels: activeMotionRecord.channels,');
    expect(code).toContain('view: activeMotionView,');
    expect(code).toContain('cursorFrame: activeMotionLocalCursorFrame,');
    expect(code).not.toContain('addChannel:');
  });

  it('opens the menu from the Animate button and renders ONE fixed overlay', () => {
    const code = source();
    expect(code).toContain('aria-label="Animate — motion channels"');
    expect(code).toContain('aria-haspopup="menu"');
    expect(code).toContain('toggleRailMotionChannelMenu(');
    expect(code).toContain('<TimelineMotionChannelMenuOverlay');
    expect(code.match(/<TimelineMotionChannelMenuOverlay/g) ?? []).toHaveLength(1);
    expect(code).toContain('onToggleChannel={(channelId, present) => {');
    expect(code).toContain('physicalActions?.removeMotionChannel?.(channelId)');
    expect(code).toContain('physicalActions?.addMotionChannel?.(channelId)');
  });

  it('no longer renders the removed sidebar add row or the block slot', () => {
    const code = source();
    expect(code).not.toContain('TimelineMotionAddChannelRow');
    expect(code).not.toContain('physics-paint-motion-block-add-slot');
    expect(code).not.toContain('addChannelMenuOpen=');
  });
});

describe('59-11 Task 3: resolveReorderInsertionIndex — measured, block-aware reorder (MUI-05, T-59-31)', () => {
  /** The pre-59-11 uniform computation, kept here as the equivalence oracle. */
  function legacyIndex(clientY: number, bandTop: number, scrollTop: number, paintCount: number): number {
    const raw = Math.floor((clientY - bandTop + scrollTop) / 31);
    return Math.max(0, Math.min(paintCount - 1, raw));
  }

  const collapsed = (count: number) => resolveTrackRowLayout(
    Array.from({ length: count }, (_, index) => ({ trackId: `t${index}`, laneCount: 0 })),
  );

  it('is byte-identical to the uniform computation for every integer point when no block is open', () => {
    for (const paintCount of [1, 2, 3, 5]) {
      const layout = collapsed(paintCount);
      for (let y = -31; y <= paintCount * 31 + 62; y += 1) {
        for (const [bandTop, scrollTop] of [[100, 0], [0, 0], [40, 31], [200, 77]] as const) {
          const expected = legacyIndex(y + bandTop, bandTop, scrollTop, paintCount);
          const actual = resolveReorderInsertionIndex(y + bandTop, { top: bandTop, scrollTop }, layout.rows);
          expect(actual, `count=${paintCount} y=${y} top=${bandTop} scroll=${scrollTop}`).toBe(expected);
        }
      }
    }
  });

  it('resolves three points INSIDE an open block to that block\'s own rail index, never a neighbour', () => {
    // Row 0: three lanes → height 31 + 54 + 2 = 87. Row 1's rail starts at 87.
    const layout = resolveTrackRowLayout([
      { trackId: 't0', laneCount: 3 },
      { trackId: 't1', laneCount: 0 },
    ]);
    expect(layout.rows[0]!.height).toBe(87);
    const band = { top: 0, scrollTop: 0 };
    // 31 and 50 would both divide to index 1 under the uniform rule; 86 is the
    // block's last pixel before the next rail row.
    for (const y of [31, 50, 86]) {
      expect(resolveReorderInsertionIndex(y, band, layout.rows), `y=${y}`).toBe(0);
    }
    // The next row's rail band begins exactly at 87.
    expect(resolveReorderInsertionIndex(87, band, layout.rows)).toBe(1);
    expect(resolveReorderInsertionIndex(86.9, band, layout.rows)).toBe(0);

    // A block on the SECOND row (offset 31, height 87) resolves its interior
    // to index 1 — the block's own rail — and the row after it to index 2.
    const middle = resolveTrackRowLayout([
      { trackId: 't0', laneCount: 0 },
      { trackId: 't1', laneCount: 3 },
      { trackId: 't2', laneCount: 0 },
    ]);
    expect(middle.rows[1]!.offset).toBe(31);
    expect(middle.rows[2]!.offset).toBe(118);
    expect(resolveReorderInsertionIndex(32, band, middle.rows)).toBe(1);
    expect(resolveReorderInsertionIndex(60, band, middle.rows)).toBe(1);
    expect(resolveReorderInsertionIndex(117, band, middle.rows)).toBe(1);
    expect(resolveReorderInsertionIndex(118, band, middle.rows)).toBe(2);
  });

  it('clamps at both ends and folds the band scroll into the point', () => {
    const layout = resolveTrackRowLayout([
      { trackId: 't0', laneCount: 0 },
      { trackId: 't1', laneCount: 3 },
      { trackId: 't2', laneCount: 0 },
    ]);
    // Above the band → first rail row; below the content → last rail row.
    expect(resolveReorderInsertionIndex(-500, { top: 0, scrollTop: 0 }, layout.rows)).toBe(0);
    expect(resolveReorderInsertionIndex(100000, { top: 0, scrollTop: 0 }, layout.rows)).toBe(2);
    // The same viewport point maps deeper rows as the band scrolls.
    const point = 50;
    expect(resolveReorderInsertionIndex(point, { top: 0, scrollTop: 0 }, layout.rows)).toBe(1);
    expect(resolveReorderInsertionIndex(point, { top: 0, scrollTop: 87 }, layout.rows)).toBe(2);
    // An empty layout (no tracks) fails closed to 0.
    expect(resolveReorderInsertionIndex(point, { top: 0, scrollTop: 0 }, [])).toBe(0);
  });

  it('shares ONE function between the live preview and the release commit, and the indicator rides the layout', () => {
    const code = source();
    // The uniform division is gone — the gesture derives from the measured array.
    expect(code).not.toContain('/ STRIP_ROW_HEIGHT_PX');
    expect(code).toContain('return resolveReorderInsertionIndex(');
    expect(code).toContain('reorderLayoutRows');
    // Preview (pointerdown / pointermove) and commit (pointerup) all route
    // through the same `computeReorderInsertionIndex` reference.
    const calls = code.split('computeReorderInsertionIndex(').length - 1;
    expect(calls).toBe(3);
    expect(code).toContain('props.onReorderTrack?.(trackId, computeReorderInsertionIndex(upEvent.clientY));');
    // The header column positions the indicator from the layout array (the
    // same instance), never from index × 31.
    const headerSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'physicsPaintTrackHeaderColumn.tsx'),
      'utf8',
    );
    expect(headerSource).toContain('rowLayout[reorderDragIndex]!.offset');
    // The constant only survives as the documented legacy fallback for a
    // caller that supplies no layout.
    const legacyUses = headerSource.split('reorderDragIndex * HEADER_ROW_HEIGHT_PX').length - 1;
    expect(legacyUses).toBe(1);
  });
});

describe('261108-gh0: Motion easing and Wiggle left the tool strip (spec 3)', () => {
  it('deletes the control, its props interface, the call site and every dead local', () => {
    const code = source();
    expect(code).not.toContain('PhysicsPaintRotoMotionKeyControls');
    expect(code).not.toContain('PhysicsPaintRailMotionEasingControl');
    expect(code).not.toContain('data-roto-motion-key-controls');
    expect(code).not.toContain('Selected Motion key');
    expect(code).not.toContain('Motion key wiggle');
    expect(code).not.toContain('data-rail-motion-easing');
    // The scope plumbing existed only to gate the removed control.
    expect(code).not.toContain('motionSelectionScope');
    expect(code).not.toContain('contextualRotoCommands');
    expect(code).not.toContain('motionKeyScopeActive');
    expect(code).not.toContain('resolveContextualMotionCommands');
    expect(code).not.toContain('resolveSelectionScope');
    expect(code).not.toContain('setSelectedMotionKeyEasing');
    expect(code).not.toContain('setSelectedMotionKeyWiggle');
    expect(code).not.toContain('canSetSelectedMotionKeyEasing');
    expect(code).not.toContain('canSetSelectedMotionKeyWiggle');
    expect(code).not.toContain('setSelectedMotionKeyEasingDisabledReason');
    expect(code).not.toContain('setSelectedMotionKeyWiggleDisabledReason');
  });

  it('the loaded module no longer exposes the removed controls', () => {
    // A rendered-tree proof at the module boundary: the component that painted
    // the easing buttons and the Wiggle field is not part of the surface any
    // more, so no host can mount it.
    expect('PhysicsPaintRotoMotionKeyControls' in stripModule).toBe(false);
  });

  it('keeps the tool strip, the lane wiring and the session motion selection intact', () => {
    const code = source();
    expect(code).toContain('class="physics-paint-roto-action-row"');
    expect(code).toContain('<div class="physics-paint-roto-key-utilities" role="group" aria-label={`Roto key tools for frame ${props.currentFrame}`}>');
    expect(code).toContain('<TimelineMotionBlock');
    // The lane addresses the host with the channel the click hit, and the
    // cursor it reads is the rail-LOCAL frame the lane contract expects.
    expect(code).toContain('onSelectMotionKey={(frame, channelId) => {');
    // 261107-mkn: the two nav intents moved into the header bundle (an object
    // literal hosted by the pinned header column), not the lane block.
    expect(code).toContain('onMotionCursorStep: (direction, channelId) => {');
    expect(code).toContain('onToggleMotionKeyAtCursor: (channelId) => {');
    expect(code).toContain('cursorFrame={activeMotionLocalCursorFrame}');
    expect(code).toContain('disabledReasons={motionLaneDisabledReasons}');
    // The diamond reason is a command-layer projection of the add OR remove
    // availability — never computed from selection shape in the strip.
    expect(code).toContain('if (canSetMotionKeyAtCursor || canRemoveMotionKeyAtCursor) return {};');
    expect(code).toContain('const reason = setMotionKeyAtCursorDisabledReason ?? removeMotionKeyAtCursorDisabledReason;');
    expect(code).toContain('diamond: reason');
    // The session key still feeds the row host and the lane selection.
    expect(code).toContain('selectedMotionKey={selectedMotionKeyData === null ? null : selectedMotionKey}');
    // NumericStepper survives for the other rows that use it.
    expect(code).toContain("import { NumericStepper } from '../../shared/NumericStepper';");
    // Session key selection rides the action bundle, not a second store.
    const actions = timelineActionsSource();
    expect(actions).toContain('export const railMotionSelectedKey = signal<RailMotionKeySelection | null>(null);');
    expect(actions.split('physicPaintStore.replaceRotoPhysicalRailMotions(').length - 1).toBe(1);
  });

  it('keeps the shared easing table styling for the Motion sheet host (261108-d5o/gh0)', () => {
    const styles = css();
    expect(styles).toContain('.physics-paint-motion-easing-table {');
    expect(styles).toContain('.physics-paint-motion-easing-target {');
    // The tint lives in the existing #3a424c button palette, never a new token
    // and never an un-scoped aria-pressed rule.
    expect(getCssRuleBlock(styles, '.physics-paint-motion-easing-target'))
      .toContain('#2a3540');
    // 261108-gh0 UAT: the selected easing speaks the ORANGE selection language.
    expect(getCssRuleBlock(styles, '.physics-paint-motion-easing-target[aria-pressed="true"]'))
      .toContain('#f59e0b');
    expect(styles).not.toMatch(/(^|\n)\[aria-pressed="true"\]/);
  });
});

describe('59-12 Task 3: the action bar derives from the one scope table (MOTN-11)', () => {
  it('no strip control is gated from the contextual command table any more (261108-gh0)', () => {
    const code = source();
    expect(code).not.toContain('const contextualRotoCommands = resolveContextualMotionCommands(motionSelectionScope);');
    expect(code).not.toContain("const motionKeyScopeActive = contextualRotoCommands.includes('set-motion-key-easing');");
    expect(code).not.toContain('{motionKeyScopeActive ? (');
    expect(code).not.toContain("motionSelectionScope === 'motion-key'");
  });

  it('clears the drawing-key selection when a motion key is selected, keeping the rail scope', () => {
    const code = source();
    const handlerStart = code.indexOf('onSelectMotionKey={(frame, channelId) => {');
    // 261107: the next block prop is the rail-select handler; the slice must
    // stop before it so its loop-clip call never leaks into this assertion.
    const handler = code.slice(handlerStart, code.indexOf('onSelectMotionRail=', handlerStart));
    expect(handler).toContain('props.onClearRotoKeySelection?.();');
    expect(handler).toContain('props.onClearRotoSpacingSelection?.();');
    expect(handler).toContain('physicalActions?.selectMotionKey?.({');
    // The rail set is never cleared here — the expanded block stays open.
    expect(handler).not.toContain('onSelectRotoLoopClip');
  });

  it('ends the motion-key scope on a drawing-key selection and highlights the selected key in its lane', () => {
    const code = source();
    expect(code).toContain('selectMotionKey: physicalActions?.selectMotionKey,');
    expect(code).toContain('current.selectMotionKey?.(null);');
    expect(code).toContain('selectedMotionKey={selectedMotionKeyData === null ? null : selectedMotionKey}');
    expect(code).toContain('props.onSelectAllRotoKeys?.();');
    // The lane receives the selection through the block, not a second signal.
    const trackRow = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintTrackRow.tsx'),
      'utf8',
    );
    expect(trackRow).toContain('readonly selectedMotionKey?: {');
    // 261107-pd8: the block builds ONE laneProps object before branching to the
    // pure lane or the drag leaf; the selection still reaches the lane here.
    expect(trackRow).toContain('selectedKeyFrames: laneSelectedKeyFrames,');
    expect(trackRow).toContain('lane.channels.some((channel) => channel.id === selectedMotionKey.channelId)');
  });
});

describe('59-12 Task 4: merge-drop confirmation row (MOTN-10)', () => {
  it('renders the built copy verbatim inside a polite status row with a wired Dismiss', () => {
    const code = source();
    expect(code).toContain("from '../roto/railMotionMergeNotice';");
    const rowStart = code.indexOf('function RailMotionMergeNoticeRow()');
    expect(rowStart).toBeGreaterThan(-1);
    const row = code.slice(rowStart, code.indexOf('/**', rowStart + 10));
    expect(row).toContain('const notice = railMotionMergeNotice.value;');
    expect(row).toContain('const undoable = railMotionMergeNoticeUndoable.value;');
    expect(row).toContain('if (notice === null) return null;');
    expect(row).toContain('role="status"');
    expect(row).toContain('aria-live="polite"');
    expect(row).toContain('{buildRailMotionMergeNoticeCopy(notice, { undoable })}');
    expect(row).toContain('aria-label="Dismiss rail merge notice"');
    expect(row).toContain('onClick={() => dismissRailMotionMergeNotice()}');
    // The strip body never subscribes to the notice signal — only the leaf does.
    expect(code.split('railMotionMergeNotice.value').length - 1).toBe(1);
    // The row renders at the top of the action-bar region.
    expect(code).toContain('<RailMotionMergeNoticeRow />');
  });
});

describe('59-20: the move wrapper publishes a non-undoable drop notice (CR-02)', () => {
  it('imports the publisher and the companion signal beside the existing notice imports', () => {
    const code = source();
    expect(code).toContain('publishRailMotionMergeNotice,');
    expect(code).toContain('railMotionMergeNoticeUndoable,');
  });

  it('publishes the store drop as non-undoable and dismisses a stale notice otherwise', () => {
    const code = source();
    const portStart = code.indexOf('moveTrackItems: async (layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource) => {');
    expect(portStart).toBeGreaterThan(-1);
    const portEnd = code.indexOf('publishStatus: (message)', portStart);
    const port = code.slice(portStart, portEnd);
    // The store's drop report is the ONLY input — the wrapper never invents
    // an id or a span, and this direct-write path creates no undo entry.
    expect(port).toContain('if (result.mergedDrop) {');
    expect(port).toContain('publishRailMotionMergeNotice(result.mergedDrop, { undoable: false });');
    expect(port).toContain('dismissRailMotionMergeNotice();');
    // Publication happens before the destination selection, so a failing
    // selection can never swallow the report.
    expect(port.indexOf('publishRailMotionMergeNotice(result.mergedDrop, { undoable: false });'))
      .toBeLessThan(port.indexOf('props.onSelectTrack?.(toTrackId);'));
    // The pre-existing ship assertion stays inside the same slice.
    expect(port).toContain('await props.publishDocumentSync?.()');
  });
});

describe('59-12 UAT: the selected drawing key supplies the motion rail context', () => {
  it('resolves a Key Rail key to its segment and a Loop Clip key to its clip', () => {
    const segments = [{ firstKeyId: 'k0', keyIds: ['k0', 'k2', 'k6'] }] as never;
    const clips = [{ loopId: 'loop-a', sourceKeyIds: ['s1'], frameOverrides: [{ keyId: 'ov1' }] }] as never;
    expect(resolveRailIdentityForSelectedKey('k2', clips, segments))
      .toEqual({ kind: 'key-rail', firstKeyId: 'k0' });
    expect(resolveRailIdentityForSelectedKey('s1', clips, segments))
      .toEqual({ kind: 'loop', loopId: 'loop-a' });
    expect(resolveRailIdentityForSelectedKey('ov1', clips, segments))
      .toEqual({ kind: 'loop', loopId: 'loop-a' });
    expect(resolveRailIdentityForSelectedKey('nope', clips, segments)).toBeNull();
    expect(resolveRailIdentityForSelectedKey(null, clips, segments)).toBeNull();
  });

  it('feeds the Animate gate and the block identity from the fallback', () => {
    const code = source();
    expect(code).toContain('const motionRailIdentity: RailSetIdentity | null = activeRailSetIdentity');
    expect(code).toContain('resolveRailIdentityForSelectedKey(');
    expect(code).toContain('resolveSelectedRailMotionId(activeMotionFacts.views, motionRailIdentity)');
    expect(code).toContain('selectedRail: motionRailIdentity,');
    // 261107: the Animate button (now the channel menu) additionally needs a
    // resolvable menu key, so an un-animated rail can still open it. The
    // button is always mounted and greys out through this ONE gate.
    expect(code).toContain('const canAnimateRail = motionRailIdentity !== null && activeMotionMenuKey !== null;');
    expect(code).toContain("aria-disabled={canAnimateRail ? undefined : 'true'}");
  });
});

describe('261107-pd8 motion-key drag ports wiring', () => {
  it('builds exactly ONE ports bundle from the physical action bundle', () => {
    const code = source();
    expect(code.match(/const motionKeyDragPorts = useMemo<TimelineMotionKeyDragPorts \| null>/g) ?? [])
      .toHaveLength(1);
    expect(code).toContain('prepare: (request) => physicalActions.prepareMotionKeyDrag(request),');
    expect(code).toContain('commit: (publication) => physicalActions.commitMotionKeyDrag(publication),');
    // One consumer only: the ACTIVE track's block.
    expect(code.match(/motionKeyDragPorts=\{/g) ?? []).toHaveLength(1);
  });

  it('gates the ports on readiness and the mutation lock', () => {
    const code = source();
    expect(code).toContain(
      'if (physicalActions === undefined || props.ready === false || props.mutationLocked) return null;',
    );
    expect(code).toContain('}, [physicalActions, props.ready, props.mutationLocked]);');
  });

  it('forwards the command refusal sentence verbatim instead of authoring one', () => {
    const code = source();
    expect(code).toContain('physicalActions.setApplyStatus?.(\'error\');');
    expect(code).toContain('physicalActions.publishStatus?.(reason);');
    // No Motion-key refusal sentence is written in this host.
    expect(code).not.toMatch(/publishStatus(?:\?)?\.?\(\s*[`'"][^`'"]*Motion key/);
  });
});

/* ------------------------------------------------------------------ */
/* 261108-d5o — both motion-block hosts resolve the snap list once     */
/* ------------------------------------------------------------------ */

describe('261108-d5o snap-frame host plumbing', () => {
  const trackRowPath = resolve(dirname(fileURLToPath(import.meta.url)), 'PhysicsPaintTrackRow.tsx');

  it('resolves the active block list once and passes it into the block', () => {
    const code = source();
    expect(countOccurrences(code, 'physicPaintStore.getRotoRailMotionSnapFrames(')).toBe(1);
    expect(code).toContain('const activeMotionSnapFrames = activeMotionRecord === null');
    expect(code).toContain('snapFrames={activeMotionSnapFrames}');
  });

  it('resolves the presentational row list once and passes it into the block', () => {
    const code = readFileSync(trackRowPath, 'utf8');
    expect(countOccurrences(code, 'physicPaintStore.getRotoRailMotionSnapFrames(')).toBe(1);
    expect(code).toContain('const motionSnapFrames = motionRecord === null');
    expect(code).toContain('snapFrames={motionSnapFrames}');
  });
});

/* ------------------------------------------------------------------ */
/* 261124-gfy — grouped clipboard sub-section + Raster|Script toggle   */
/* ------------------------------------------------------------------ */

describe('261124-gfy clipboard group and Raster|Script toggle', () => {
  function getClipboardGroupBlock(row: string): string {
    const groupStart = row.indexOf('<span class="physics-paint-roto-key-clipboard-group"');
    if (groupStart === -1) return '';
    // The group closes immediately before the Scissor action span.
    const groupEnd = row.indexOf('onPointerEnter={scissorKeyTooltip.onPointerEnter}', groupStart);
    return row.slice(groupStart, groupEnd === -1 ? row.length : groupEnd);
  }

  it('declares the session mode props and mirrors the Studio default', () => {
    const code = source();
    const propsInterface = getWorkflowStripPropsInterface(code);
    expect(propsInterface).toContain("rotoClipboardMode?: 'raster' | 'script'");
    expect(propsInterface).toContain("onRotoClipboardModeChange?: (mode: 'raster' | 'script') => void");
    // Raster is pressed when the prop is absent — the Studio signal owns the
    // session mode, the strip never keeps its own copy.
    expect(code).toContain("const isScriptClipboardMode = (props.rotoClipboardMode ?? 'raster') === 'script';");
    expect(code).toContain("const clipboardActionLabel = (action: string): string => `${action} ${isScriptClipboardMode ? 'script' : 'key'}`;");
  });

  it('wraps exactly the four clipboard actions in one tonal group after Delete and before Scissor', () => {
    const row = getActionRowBlock(source());
    expect(countOccurrences(row, 'physics-paint-roto-key-clipboard-group"')).toBe(1);
    const groupStart = row.indexOf('<span class="physics-paint-roto-key-clipboard-group"');
    expect(groupStart).toBeGreaterThanOrEqual(0);
    expect(groupStart).toBeGreaterThan(row.indexOf(getActionAriaLabelToken('Delete Frame')));
    expect(groupStart).toBeLessThan(row.indexOf('aria-label="Split Key Rail"'));
    expect(row).toContain('role="group" aria-label="Copy and paste actions"');
    const group = getClipboardGroupBlock(row);
    const ordered = [
      getActionAriaLabelToken('Duplicate key'),
      getActionAriaLabelToken('Copy key'),
      getActionAriaLabelToken('Paste key'),
      getActionAriaLabelToken('Cut key'),
    ];
    const indices = ordered.map((token) => group.indexOf(token));
    indices.forEach((index) => expect(index).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i += 1) expect(indices[i]).toBeGreaterThan(indices[i - 1]);
    // Add / Rail / Insert / Delete and Scissor / All stay outside the group.
    for (const outside of [
      'aria-label="Add key"',
      'aria-label="Create rail"',
      getActionAriaLabelToken('Insert key before'),
      getActionAriaLabelToken('Delete Frame'),
      'aria-label="Split Key Rail"',
      'aria-label="Select all keys"',
    ]) {
      expect(group).not.toContain(outside);
    }
  });

  it('renders one mode-derived label helper on every clipboard action', () => {
    const code = source();
    // Four aria-labels + four tooltip first arguments.
    expect(countOccurrences(code, 'clipboardActionLabel(')).toBe(8);
    for (const action of ['Duplicate', 'Copy', 'Paste', 'Cut'] as const) {
      expect(code).toContain(`aria-label={clipboardActionLabel('${action}')}`);
      expect(code).toContain(`buildGuardedActionTooltipCopy(clipboardActionLabel('${action}'),`);
    }
    // The static raster literals are gone; the kind is rendered.
    expect(code).not.toContain('aria-label="Duplicate key"');
    expect(code).not.toContain('aria-label="Copy key"');
    expect(code).not.toContain('aria-label="Paste key"');
    expect(code).not.toContain('aria-label="Cut key"');
  });

  it('renders the Raster|Script segmented toggle at the end of the group, never a dropdown', () => {
    const row = getActionRowBlock(source());
    const group = getClipboardGroupBlock(row);
    const modeStart = group.indexOf('<span class="physics-paint-roto-key-clipboard-mode"');
    expect(modeStart).toBeGreaterThanOrEqual(0);
    expect(group).toContain('role="group" aria-label="Copy and paste kind"');
    // The toggle follows Cut and is the group's last child.
    expect(modeStart).toBeGreaterThan(group.indexOf(getActionAriaLabelToken('Cut key')));
    const toggle = group.slice(modeStart);
    expect(countOccurrences(toggle, '<button')).toBe(2);
    expect(countOccurrences(toggle, 'class="physics-paint-roto-key-clipboard-mode-option"')).toBe(2);
    expect(toggle).toContain('>Raster</button>');
    expect(toggle).toContain('>Script</button>');
    // Both options carry aria-pressed; Raster is pressed when the prop is absent.
    expect(toggle).toContain("aria-pressed={isScriptClipboardMode ? 'false' : 'true'}");
    expect(toggle).toContain("aria-pressed={isScriptClipboardMode ? 'true' : 'false'}");
    // Each option routes its literal through the single Studio callback.
    expect(toggle).toContain("props.onRotoClipboardModeChange?.('raster')");
    expect(toggle).toContain("props.onRotoClipboardModeChange?.('script')");
    // Explanatory styled tooltips, never a native title/dropdown.
    expect(toggle).toContain('Raster — Duplicate, Copy, Paste and Cut move painted keys.');
    expect(toggle).toContain("Script — they move the key's watercolor script instead of its pixels.");
    expect(countOccurrences(toggle, '<PhysicsPaintStyledTooltip')).toBe(2);
    expect(toggle).not.toContain('<select');
    expect(toggle).not.toContain('<option');
    expect(toggle).not.toContain('title=');
  });

  it('computes the mode-effective availability after the untouched raster block', () => {
    const code = source();
    expect(code).toContain('const canCopyRotoAction = isScriptClipboardMode ? canCopyScriptAction : canCopyRotoKey;');
    expect(code).toContain('const copyRotoActionDisabledReason = isScriptClipboardMode ? copyScriptActionDisabledReason : copyRotoKeyDisabledReason;');
    expect(code).toContain('const canPasteRotoAction = isScriptClipboardMode ? (canApplyScriptAction && Boolean(props.rotoScript?.hasCopiedScript.value)) : canPasteRotoKey;');
    expect(code).toContain('const pasteRotoActionDisabledReason = isScriptClipboardMode ? applyScriptActionDisabledReason : pasteRotoKeyDisabledReason;');
    expect(code).toContain('const canCutRotoAction = isScriptClipboardMode ? (canCopyScriptAction && canDeleteRotoKey) : canCutRotoKey;');
    expect(code).toContain('const cutRotoActionDisabledReason = isScriptClipboardMode ? (canCutRotoAction ? null : (copyScriptActionDisabledReason ?? deleteRotoKeyDisabledReason)) : cutRotoKeyDisabledReason;');
    // The shipped raster literals stay byte-identical.
    expect(code).toContain('const canCutRotoKey = canCopyRotoKey && canDeleteRotoKey;');
    expect(code).toContain('const cutRotoKeyDisabledReason = canCutRotoKey ? null : (copyRotoKeyDisabledReason ?? deleteRotoKeyDisabledReason);');
    // Every rendered guard/reason uses the effective constant; Duplicate keeps
    // its shipped single-real-key gate (only its label changes).
    const row = getActionRowBlock(code);
    const duplicateBlock = getButtonBlock(row, 'Duplicate key');
    expect(duplicateBlock).toContain('aria-disabled={!canDuplicateRotoKey');
    expect(duplicateBlock).toContain('duplicateRotoKeyDisabledReason');
    const copyBlock = getButtonBlock(row, 'Copy key');
    expect(copyBlock).toContain('aria-disabled={!canCopyRotoAction');
    expect(copyBlock).toContain("aria-describedby={!canCopyRotoAction && copyRotoActionDisabledReason ? 'roto-key-action-reason-copy' : undefined}");
    expect(copyBlock).toContain('if (!canCopyRotoAction) return;');
    const pasteBlock = getButtonBlock(row, 'Paste key');
    expect(pasteBlock).toContain('aria-disabled={!canPasteRotoAction');
    expect(pasteBlock).toContain("aria-describedby={!canPasteRotoAction && pasteRotoActionDisabledReason ? 'roto-key-action-reason-paste' : undefined}");
    const cutBlock = getButtonBlock(row, 'Cut key');
    expect(cutBlock).toContain('aria-disabled={!canCutRotoAction');
    expect(cutBlock).toContain("aria-describedby={!canCutRotoAction && cutRotoActionDisabledReason ? 'roto-key-action-reason-cut' : undefined}");
  });

  it('styles the recessed group and segmented toggle and stabilizes the identity chip', () => {
    const styles = css();
    const group = getCssRuleBlock(styles, '.physics-paint-roto-key-clipboard-group {');
    expect(group).toContain('display: inline-flex');
    expect(group).toContain('align-items: center');
    expect(group).toContain('gap: 2px');
    expect(group).toContain('height: 26px');
    expect(group).toContain('padding: 2px 3px');
    expect(group).toContain('border-radius: 8px');
    expect(group).toContain('background: #161d25');
    expect(group).toContain('box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.35)');
    expect(group).not.toMatch(/border:\s*1px/);

    // The toggle groups the four actions: inside the well they drop the raised
    // pill chrome and read as segments of the recessed surface.
    const groupedButton = getCssRuleBlock(
      styles,
      '.physics-paint-roto-key-clipboard-group .physics-paint-roto-key-icon-button {',
    );
    expect(groupedButton).toContain('height: 22px');
    expect(groupedButton).toContain('border: 0');
    expect(groupedButton).toContain('background: transparent');
    expect(groupedButton).toContain('border-radius: 5px');

    const groupedDisabled = getCssRuleBlock(
      styles,
      '.physics-paint-roto-key-clipboard-group .physics-paint-roto-key-icon-button[aria-disabled="true"] {',
    );
    expect(groupedDisabled).toContain('background: transparent');
    expect(groupedDisabled).toContain('color: #6d7883');

    const mode = getCssRuleBlock(styles, '.physics-paint-roto-key-clipboard-mode {');
    expect(mode).toContain('display: inline-flex');
    expect(mode).toContain('align-self: stretch');
    expect(mode).toContain('gap: 2px');
    expect(mode).toContain('margin-left: 2px');
    expect(mode).toContain('padding-left: 4px');
    expect(mode).toContain('border-left: 1px solid #2a3540');

    const option = getCssRuleBlock(styles, '.physics-paint-roto-key-clipboard-mode-option {');
    expect(option).toContain('height: 20px');
    expect(option).toContain('min-width: 40px');
    expect(option).toContain('padding: 0 6px');
    expect(option).toContain('background: transparent');
    expect(option).toContain('color: #9aa5b1');
    expect(option).toContain('text-transform: none');
    expect(option).toContain('border-radius: 5px');
    expect(option).toContain('font-size: 9.5px');
    expect(option).toContain('font-weight: 700');

    const pressed = getCssRuleBlock(styles, ".physics-paint-roto-key-clipboard-mode-option[aria-pressed='true'] {");
    expect(pressed).toContain('background: #2f67e8');
    expect(pressed).toContain('color: #ffffff');

    const identity = getCssRuleBlock(styles, '.physics-paint-roto-key-identity {');
    expect(identity).toContain('flex: 0 0 auto');
    expect(identity).toContain('min-width: 154px');
    expect(identity).toContain('height: 26px');
    expect(identity).not.toMatch(/border:\s*1px/);
    expect(identity).not.toContain('#20262d');

    const layer = getCssRuleBlock(styles, '.physics-paint-roto-key-layer {');
    expect(layer).toContain('flex: 1 1 auto');
    expect(layer).toContain('min-width: 0');
    expect(layer).toContain('max-width: 88px');
    expect(layer).toContain('overflow: hidden');
    expect(layer).toContain('text-overflow: ellipsis');

    const context = getCssRuleBlock(styles, '.physics-paint-roto-key-context {');
    expect(context).toContain('flex: 0 0 auto');
    expect(context).toContain('min-width: 44px');
  });
});
