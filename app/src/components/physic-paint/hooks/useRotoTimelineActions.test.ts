import { testWebpBytes } from '../../../testUtils/testWebpBytes';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@preact/signals';

vi.mock('preact/hooks', () => ({
  useCallback: <Value>(callback: Value) => callback,
  useMemo: <Value>(factory: () => Value) => factory(),
}));

import type { PhysicPaintLaunchContext, RailSetDeleteMember } from '../../../types/physicPaint';
import type {
  PhysicPaintRotoInterpolationState,
  PhysicPaintRotoLoopClip,
  PhysicPaintRotoRealKeyPayload,
  PhysicPaintRotoRealKeyRecord,
} from '../roto/physicsPaintRotoPhysicalModel';
import type { RailSetIdentity } from '../roto/physicsPaintRotoRailSetSelection';
import { buildPhysicPaintRotoPhysicalRevision } from '../roto/physicsPaintRotoPhysicalModel';
import {
  PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
  railMotionValueToUi,
  type PhysicPaintRotoRailMotionChannelId,
  type PhysicPaintRotoRailMotionEasing,
  type PhysicPaintRotoRailMotionRecord,
} from '../roto/railMotionModel';
import { evaluateRailMotionChannel } from '../roto/railMotionEvaluator';
import {
  exitRailMotionEditing,
  railMotionSelectedChannel,
  selectRailMotionChannel,
} from '../view/railMotionEditingMode';
import type { RotoRailSetCopyPayload } from '../roto/physicsPaintRotoRailSetCopy';
import {
  derivePhysicPaintRotoLoopRanges,
  type PhysicPaintRotoFrameResolution,
  type PhysicPaintRotoPhysicalCell,
  type PhysicPaintRotoPhysicalEditProposal,
} from '../roto/physicsPaintRotoPhysicalResolver';
import { projectPhysicsPaintLoopClipGeometry } from '../view/physicsPaintLoopClipPresentation';
import { deriveKeyRailSegments, resolvePhysicPaintPushAnchor } from '../view/physicsPaintKeyRailPresentation';
import { physicPaintStore } from '../../../stores/physicPaintStore';
import {
  getPhysicsPaintRotoSourceCycleId,
  togglePhysicsPaintRotoSpacingProxy,
  type PhysicsPaintRotoSpacingSelection,
} from '../roto/physicsPaintRotoSpacingSelection';
import {
  buildRailSetCopy,
  buildRailSetTooltipSentence,
  classifyRotoDeleteTarget,
  classifyRotoInsertTarget,
  classifyRotoScissorTarget,
  mapRotoDeleteProductReason,
  mapRotoGroupDragProductReason,
  mapRotoInsertProductReason,
  mapRotoScissorAcceptedCopy,
  mapRotoScissorProductReason,
  mapRotoScissorTooltip,
  mapRotoKeyRailDragProductReason,
  mapRotoPushProductReason,
  mapRotoRailSetMoveProductReason,
  buildKeyRailDragProposalVersion,
  railMotionSelectedKey,
  selectRailMotionKey,
  toPhysicPaintRotoInterpolationSettings,
  useRotoTimelineActions,
  type RotoDeleteTarget,
  type RotoInsertTarget,
  type RotoScissorAcceptedTarget,
  type RotoScissorTargetClassificationInput,
  type RotoTimelineActionsInput,
} from './useRotoTimelineActions';

const BLANK_PNG_DATA_URL = testWebpBytes('iVBORw0KGgo=');

function blankPayload(appFrame: number): PhysicPaintRotoRealKeyPayload {
  return Object.freeze({
    frameIndex: 0,
    appFrame,
    bytes: BLANK_PNG_DATA_URL,
    width: 100,
    height: 80,
  }) as PhysicPaintRotoRealKeyPayload;
}

function realKeyRecord(keyId: string, appFrame: number): PhysicPaintRotoRealKeyRecord {
  return Object.freeze({
    kind: 'real-key',
    keyId,
    appFrame,
    payload: blankPayload(appFrame),
  }) as PhysicPaintRotoRealKeyRecord;
}

interface GroupDeleteActivation {
  readonly operationKind: 'delete-group-frame' | 'delete-group';
  readonly groupId: string;
  readonly appFrame: number;
  readonly phaseOrigin: number;
  readonly onlyOccurrence: boolean;
}

interface HarnessOptions {
  records?: PhysicPaintRotoRealKeyRecord[];
  loopClips?: readonly PhysicPaintRotoLoopClip[];
  spacingSelection?: PhysicsPaintRotoSpacingSelection | null;
  physicalCells?: readonly PhysicPaintRotoPhysicalCell[];
  frameResolution?: PhysicPaintRotoFrameResolution;
  currentAppFrame?: number;
  getCurrentAppFrame?: () => number;
  launch?: PhysicPaintLaunchContext | null;
  /** 59-12: the LIVE active track (launch snapshot is only the fallback). */
  getActiveTrackId?: () => string;
  /** 59-12: a Motion commit must arm the Studio's document sync. */
  markDocumentSyncDirty?: () => void;
  /** 59-12: and push it immediately, not only on close. */
  publishMotionDocumentSync?: () => void;
  pendingOperationId?: string | null;
  selectedKeyId?: string | null;
  selectedKeyIds?: readonly string[];
  selectedKeyRail?: Readonly<{ firstKeyId: string; keyIds: readonly string[] }> | null;
  selectedLoopClipIds?: readonly string[];
  selectedLoopRailDisplayName?: string | null;
  incomingInterpolationBreakKeyIds?: readonly string[];
  getIncomingInterpolationBreakKeyIds?: () => readonly string[];
  getRotoInterpolationState?: () => PhysicPaintRotoInterpolationState;
  getRotoLoopClips?: () => readonly PhysicPaintRotoLoopClip[];
  /** 59-18 (G3/CR-01): the active track's stored rail motion, read by the copy builder. */
  getRotoRailMotions?: () => readonly PhysicPaintRotoRailMotionRecord[];
  /** 261107: the OPEN motion block identity the canvas gizmo gate reads. */
  getMotionBlockRailIdentity?: () => RailSetIdentity | null;
  capacity?: number;
  parentEndExclusive?: number;
  blankDataUrl?: Uint8Array;
  /** Omit the four physical-edit ports (executePhysicalEdit, getRotoKeyRecords, getRotoInterpolationState, getCapacity) to exercise the guard-order rejection path. */
  omitPhysicalEditPorts?: boolean;
  executeGroupLifecycleDelete?: (activation: GroupDeleteActivation) => Promise<boolean>;
  requestSoleOccurrenceDeleteWarning?: (activation: GroupDeleteActivation) => void;
  requestGroupDeleteChoice?: (target: Extract<RotoDeleteTarget, { kind: 'group-choice' }>) => void;
  railSetMembers?: readonly RailSetIdentity[];
  executeRailSetDelete?: (target: Readonly<{
    operationKind: 'delete-rails';
    members: readonly RailSetDeleteMember[];
  }>) => Promise<boolean>;
  railSetClipboard?: RotoRailSetCopyPayload | null;
  getRailSetClipboard?: () => RotoRailSetCopyPayload | null;
  setRailSetClipboard?: (payload: RotoRailSetCopyPayload | null) => void;
  executeRailSetPaste?: (input: unknown) => Promise<boolean>;
  /** Task 2 spy: Insert must never build a blank frame. */
  buildBlankRotoFrame?: (appFrame: number) => Promise<unknown>;
}

function createHarness(options: HarnessOptions = {}) {
  const records = options.records ?? [];
  const launch = options.launch === undefined
    ? ({ operationId: 'op-1', layerId: 'layer-1' } as PhysicPaintLaunchContext)
    : options.launch;
  const publishStatus = vi.fn();
  const publishDiagnostic = vi.fn();
  const executePhysicalEdit = vi.fn(async (_input: unknown) => true);
  const pendingOperationId = signal<string | null>(options.pendingOperationId ?? null);
  const input: RotoTimelineActionsInput = {
    getModel: () => ({ settings: {}, realSourceFrames: [] }) as never,
    ...(options.omitPhysicalEditPorts ? {} : {
      getRotoKeyRecords: () => records,
      getRotoInterpolationState: options.getRotoInterpolationState
        ?? (() => ({ enabled: false, mode: 'duplicate' })),
      getCapacity: () => options.capacity ?? 10,
      getParentEndExclusive: () => options.parentEndExclusive ?? options.capacity ?? 10,
      executePhysicalEdit: executePhysicalEdit as never,
    }),
    getRotoLoopClips: options.getRotoLoopClips ?? (() => options.loopClips ?? []),
    ...(options.getRotoRailMotions ? { getRotoRailMotions: options.getRotoRailMotions } : {}),
    ...(options.getMotionBlockRailIdentity
      ? { getMotionBlockRailIdentity: options.getMotionBlockRailIdentity }
      : {}),
    getRotoSpacingSelection: () => options.spacingSelection ?? null,
    getPhysicalCells: () => options.physicalCells ?? [],
    getFrameResolution: () => options.frameResolution ?? { kind: 'empty' },
    getSelectedKeyId: () => options.selectedKeyId ?? null,
    getSelectedKeyIds: () => options.selectedKeyIds ?? options.spacingSelection?.selectedSourceKeyIds ?? [],
    getSelectedKeyRail: () => options.selectedKeyRail ?? null,
    getSelectedLoopClipIds: () => options.selectedLoopClipIds ?? [],
    getSelectedLoopRailDisplayName: () => options.selectedLoopRailDisplayName ?? null,
    getRailSetMembers: () => options.railSetMembers ?? [],
    getCurrentAppFrame: options.getCurrentAppFrame ?? (() => options.currentAppFrame ?? 3),
    getLaunchContext: () => launch,
    ...(options.getActiveTrackId ? { getActiveTrackId: options.getActiveTrackId } : {}),
    ...(options.markDocumentSyncDirty ? { markDocumentSyncDirty: options.markDocumentSyncDirty } : {}),
    ...(options.publishMotionDocumentSync
      ? { publishMotionDocumentSync: options.publishMotionDocumentSync }
      : {}),
    getIncomingInterpolationBreakKeyIds: options.getIncomingInterpolationBreakKeyIds
      ?? (() => options.incomingInterpolationBreakKeyIds ?? []),
    // Kept on the harness object (outside the typed input) so a test can prove
    // the Insert path never invokes it.
    buildBlankRotoFrame: options.buildBlankRotoFrame ?? (async (appFrame: number) => ({
      frameIndex: 0,
      appFrame,
      bytes: options.blankDataUrl ?? BLANK_PNG_DATA_URL,
      width: 100,
      height: 80,
      source: 'real-key',
    })),
    pendingOperationId,
    publishStatus,
    publishDiagnostic,
    executeGroupLifecycleDelete: options.executeGroupLifecycleDelete,
    requestSoleOccurrenceDeleteWarning: options.requestSoleOccurrenceDeleteWarning,
    requestGroupDeleteChoice: options.requestGroupDeleteChoice,
    executeRailSetDelete: options.executeRailSetDelete,
    getRailSetClipboard: options.getRailSetClipboard ?? (() => options.railSetClipboard ?? null),
    setRailSetClipboard: options.setRailSetClipboard,
    executeRailSetPaste: options.executeRailSetPaste,
  } as RotoTimelineActionsInput & {
    executeGroupLifecycleDelete?: (activation: GroupDeleteActivation) => Promise<boolean>;
    requestSoleOccurrenceDeleteWarning?: (activation: GroupDeleteActivation) => void;
  };
  const actions = useRotoTimelineActions(input);
  return { actions, executePhysicalEdit, publishStatus, publishDiagnostic, pendingOperationId };
}

function spacingSelection(selectedSourceKeyIds: readonly string[]): PhysicsPaintRotoSpacingSelection {
  const sourceKeyIds = ['A', 'B', 'C', 'D', 'E'] as const;
  return {
    sourceCycleId: getPhysicsPaintRotoSourceCycleId(sourceKeyIds),
    sourceKeyIds,
    selectedSourceKeyIds,
    anchorSourceIndex: sourceKeyIds.indexOf(selectedSourceKeyIds[0] as never),
  };
}

const linkedLoop: PhysicPaintRotoLoopClip = {
  loopId: 'loop-1',
  placementStart: 10,
  sourceKeyIds: ['A', 'B', 'C', 'D', 'E'],
  repeat: 3,
  mode: 'static',
};

function spacingLifecycleGroup(): PhysicPaintRotoLoopClip {
  return Object.freeze({
    loopId: 'spacing-group',
    placementStart: 10,
    sourceKeyIds: Object.freeze(['A', 'B', 'C']),
    repeat: 3,
    mode: 'progressive',
    scriptId: 'action-spacing',
    motion: Object.freeze({ deformation: 4, position: 2 }),
    overrideColor: '#123456',
    syncState: 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: 10,
    originalEndExclusive: 19,
    visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 19 })]),
    frameOverrides: Object.freeze([]),
  });
}

function lifecycleGroup(overrides: Partial<PhysicPaintRotoLoopClip> = {}): PhysicPaintRotoLoopClip {
  return Object.freeze({
    loopId: 'group-1',
    placementStart: 10,
    sourceKeyIds: Object.freeze(['A', 'B']),
    repeat: 2,
    mode: 'progressive',
    // 261031-vbo (Quick C1): a provenance-free clip now presents as a merged
    // Standard Rail — typed fixtures must carry the all-or-nothing provenance.
    scriptId: 'script-1',
    motion: Object.freeze({ deformation: 0, position: 0 }),
    overrideColor: null,
    syncState: 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: 10,
    originalEndExclusive: 16,
    visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 16 })]),
    frameOverrides: Object.freeze([]),
    ...overrides,
  });
}

/** 261031-vbo: a merged Standard Rail — lifecycle kept, provenance absent. */
function standardMergedGroup(overrides: Partial<PhysicPaintRotoLoopClip> = {}): PhysicPaintRotoLoopClip {
  return Object.freeze({
    loopId: 'group-1',
    placementStart: 10,
    sourceKeyIds: Object.freeze(['A', 'B']),
    repeat: 2,
    mode: 'progressive',
    syncState: 'modified',
    provenanceState: 'attached',
    phaseOrigin: 10,
    originalEndExclusive: 16,
    visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 16 })]),
    frameOverrides: Object.freeze([]),
    ...overrides,
  });
}

/** `count` contiguous real keys named `<firstKeyId><index>` starting at `startFrame`. */
function keyRailRecords(firstKeyId: string, startFrame: number, count: number): PhysicPaintRotoRealKeyRecord[] {
  const records: PhysicPaintRotoRealKeyRecord[] = [];
  for (let index = 0; index < count; index += 1) {
    records.push(realKeyRecord(`${firstKeyId}${index}`, startFrame + index));
  }
  return records;
}

/** One exact-match Key Rail set member over `count` contiguous keys named `<prefix><index>`. */
function keyRailMember(prefix: string, count: number): Readonly<{
  kind: 'key-rail';
  firstKeyId: string;
  keyIds: readonly string[];
}> {
  return Object.freeze({
    kind: 'key-rail',
    firstKeyId: `${prefix}0`,
    keyIds: Object.freeze(Array.from({ length: count }, (_, index) => `${prefix}${index}`)),
  });
}

describe('useRotoTimelineActions settings mapper (261030-ey9)', () => {
  it('toPhysicPaintRotoInterpolationSettings keeps the rotation and scale channels', () => {
    const settings = toPhysicPaintRotoInterpolationSettings({ enabled: true, inBetweenCount: 2, mode: 'duplicate', deform: 10, position: 5, rotation: 40, scale: 25 });
    expect(settings).toMatchObject({ deform: 10, position: 5, rotation: 40, scale: 25 });
  });

  it('toPhysicPaintRotoInterpolationSettings leaves rotation and scale absent when the source omits them', () => {
    const settings = toPhysicPaintRotoInterpolationSettings({ enabled: true, inBetweenCount: 2, mode: 'duplicate', deform: 10, position: 5 });
    expect('rotation' in settings).toBe(false);
    expect('scale' in settings).toBe(false);
  });
});

describe('useRotoTimelineActions selection-scoped Delete activation', () => {
  const records = [realKeyRecord('A', 0), realKeyRecord('B', 3), realKeyRecord('ordinary', 20)];

  it('classifies Group-owned occurrences as Delete Frame unless the complete Group Rail is selected', () => {
    const group = lifecycleGroup({
      frameOverrides: Object.freeze([Object.freeze({ appFrame: 15, keyId: 'override-15' })]),
    });
    const groupRecords = [...records, realKeyRecord('override-15', 15)];
    const base = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedLoopClipIds: [] as readonly string[],
      capacity: 30,
      records: groupRecords,
      loopClips: [group],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    };

    for (const appFrame of [10, 11]) {
      expect(classifyRotoDeleteTarget({ ...base, currentAppFrame: appFrame })).toEqual({
        kind: 'group-frame',
        groupId: 'group-1',
        appFrame,
        mode: 'progressive',
        phaseOrigin: 10,
        onlyOccurrence: false,
      });
    }

    // 261108-pmc: a repeat-instance cell is generated by the cycle and never
    // deletes — frame 15 is the override in repeat 1.
    expect(classifyRotoDeleteTarget({ ...base, currentAppFrame: 15 })).toEqual({
      kind: 'cycle-frame',
      groupId: 'group-1',
      appFrame: 15,
    });

    expect(classifyRotoDeleteTarget({
      ...base,
      currentAppFrame: 20,
      selectedLoopClipIds: ['group-1'],
    })).toEqual({
      kind: 'group',
      groupId: 'group-1',
      appFrame: 10,
      mode: 'progressive',
      phaseOrigin: 10,
      onlyOccurrence: false,
    });
  });

  it('classifies an exact derived Key Rail before ordinary multi-key Delete while physical selection remains authoritative', () => {
    const railRecords = [
      realKeyRecord('rail-a', 2),
      realKeyRecord('rail-b', 5),
      realKeyRecord('next-rail', 9),
    ];
    const base = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: ['rail-a', 'rail-b'] as readonly string[],
      selectedKeyRail: { firstKeyId: 'rail-a', keyIds: ['rail-a', 'rail-b'] as readonly string[] },
      selectedLoopClipIds: [] as readonly string[],
      currentAppFrame: 5,
      capacity: 20,
      records: railRecords,
      loopClips: [] as readonly PhysicPaintRotoLoopClip[],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      incomingInterpolationBreakKeyIds: ['next-rail'] as readonly string[],
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    };

    expect(classifyRotoDeleteTarget(base)).toEqual({
      kind: 'key-rail',
      firstKeyId: 'rail-a',
      keyIds: ['rail-a', 'rail-b'],
      firstKeyFrame: 2,
      lastKeyFrame: 5,
    });
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyId: 'rail-b',
      selectedKeyIds: ['rail-b'],
    })).toEqual({ kind: 'ordinary-key', keyId: 'rail-b' });
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyRail: null,
    })).toEqual({ kind: 'ordinary-key-group', keyIds: ['rail-a', 'rail-b'] });
  });

  it('fails closed when a selected Key Rail no longer matches the accepted derivation', () => {
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedKeyRail: { firstKeyId: 'rail-a', keyIds: ['rail-a', 'stale-member'] },
      selectedLoopClipIds: [] as readonly string[],
      currentAppFrame: 5,
      capacity: 20,
      records: [realKeyRecord('rail-a', 2), realKeyRecord('rail-b', 5)],
      loopClips: [] as readonly PhysicPaintRotoLoopClip[],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      incomingInterpolationBreakKeyIds: [] as readonly string[],
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    });

    expect(target).toEqual({ kind: 'stale-key-rail' });
    expect(mapRotoDeleteProductReason(target)).toBe('The selected Key Rail is no longer available.');
  });

  it('preserves ordinary single-key and multi-key Delete while mapping every non-deletable target once', () => {
    const base = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedLoopClipIds: [] as readonly string[],
      currentAppFrame: 20,
      capacity: 30,
      records,
      loopClips: [] as readonly PhysicPaintRotoLoopClip[],
      interpolation: { enabled: false, mode: 'duplicate' as const },
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    };
    expect(classifyRotoDeleteTarget({ ...base, selectedKeyId: 'ordinary' })).toEqual({
      kind: 'ordinary-key',
      keyId: 'ordinary',
    });
    expect(classifyRotoDeleteTarget({ ...base, selectedKeyIds: ['A', 'B'] })).toEqual({
      kind: 'ordinary-key-group',
      keyIds: ['A', 'B'],
    });

    const cases: readonly [RotoDeleteTarget, string][] = [
      [{ kind: 'group-gap', groupId: 'group-1', appFrame: 12 }, 'Delete is unavailable on an intentional Group gap.'],
      [{ kind: 'unresolved-group', groupId: 'group-1', appFrame: 12 }, 'Delete is unavailable because this Group frame cannot be resolved.'],
      [{ kind: 'ambiguous-group', appFrame: 12 }, 'Delete is unavailable because more than one Group owns this frame.'],
      [{ kind: 'no-target' }, 'Select a real Roto key or Group frame to delete.'],
      [{ kind: 'edit-in-flight' }, 'A Roto physical edit is already in flight.'],
      [{ kind: 'unavailable' }, 'Select a Physics Paint Roto timeline before deleting.'],
    ];
    for (const [target, reason] of cases) expect(mapRotoDeleteProductReason(target)).toBe(reason);
    // Mj2-UAT: a keyless generated or empty cursor frame is deletable — the
    // frame itself is removed and later keys shift left.
    expect(mapRotoDeleteProductReason({ kind: 'generated', appFrame: 12 })).toBeNull();
    expect(mapRotoDeleteProductReason({ kind: 'empty-frame', appFrame: 12 })).toBeNull();
  });

  it('classifies a keyless cursor frame as deletable and dispatches the inverse delete-slot intent', async () => {
    const harness = createHarness({
      records,
      capacity: 30,
      currentAppFrame: 21,
      physicalCells: [
        { kind: 'real', appFrame: 0, keyId: 'A' },
        { kind: 'real', appFrame: 3, keyId: 'B' },
        { kind: 'generated', appFrame: 21, leftKeyId: 'B', rightKeyId: 'ordinary' },
      ] as readonly PhysicPaintRotoPhysicalCell[],
    });

    expect((harness.actions.physicalActions.canDeleteFrame as { value: boolean }).value).toBe(true);
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(harness.executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = harness.executePhysicalEdit.mock.calls[0][0] as {
      intent?: { kind: string; destinationAppFrame?: number };
      operationKind?: string;
      requestedCursorAppFrame?: number;
      selectedKeyId?: string | null;
    };
    expect(dispatched.operationKind).toBe('delete-slot');
    expect(dispatched.intent).toEqual({ kind: 'delete-slot', destinationAppFrame: 21 });
    expect(dispatched.requestedCursorAppFrame).toBe(21);
    expect(dispatched.selectedKeyId).toBeNull();
  });

  it('classifies a genuinely empty cursor frame as an empty-frame delete-slot target', () => {
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [],
      selectedLoopClipIds: [],
      currentAppFrame: 21,
      capacity: 30,
      records,
      loopClips: [],
      interpolation: { enabled: false, mode: 'duplicate' },
      physicalCells: [],
    });

    expect(target).toEqual({ kind: 'empty-frame', appFrame: 21 });
  });

  it('keeps linked Loop frames undeletable even when the physical cell is empty', () => {
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [],
      selectedLoopClipIds: [],
      currentAppFrame: 21,
      capacity: 30,
      records,
      loopClips: [],
      interpolation: { enabled: false, mode: 'duplicate' },
      physicalCells: [],
      frameResolution: {
        kind: 'linked',
        loopId: 'loop-1',
        appFrame: 21,
        sourceKeyId: 'B',
        sourceIndex: 0,
        cycleOffset: 0,
        repeatInstance: 1,
      },
    });

    expect(target).toEqual({ kind: 'no-target' });
  });

  it('dispatches Delete Frame directly for an individual Group-owned physical frame without opening a choice modal', async () => {
    let currentAppFrame = 10;
    const getCurrentAppFrame = vi.fn(() => currentAppFrame);
    const executeGroupLifecycleDelete = vi.fn(async () => true);
    const requestGroupDeleteChoice = vi.fn();
    const harness = createHarness({
      records,
      loopClips: [lifecycleGroup()],
      capacity: 30,
      getCurrentAppFrame,
      executeGroupLifecycleDelete,
      requestGroupDeleteChoice,
    });

    currentAppFrame = 11;
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(getCurrentAppFrame).toHaveBeenCalledTimes(1);
    expect(executeGroupLifecycleDelete).toHaveBeenCalledWith({
      operationKind: 'delete-group-frame',
      groupId: 'group-1',
      appFrame: 11,
      phaseOrigin: 10,
      onlyOccurrence: false,
    });
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    expect(harness.publishStatus).not.toHaveBeenCalled();
  });

  it('dispatches Delete Group directly from Group Rail selection without moving or reclassifying the cursor frame', async () => {
    const executeGroupLifecycleDelete = vi.fn(async () => true);
    const requestGroupDeleteChoice = vi.fn();
    const harness = createHarness({
      records,
      loopClips: [lifecycleGroup()],
      selectedLoopClipIds: ['group-1'],
      selectedLoopRailDisplayName: 'Walk Group',
      currentAppFrame: 20,
      capacity: 30,
      executeGroupLifecycleDelete,
      requestGroupDeleteChoice,
    });

    expect(harness.actions.physicalActions.deleteScopeLabel.value).toBe('Delete Motion Rail — Walk Group');
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(executeGroupLifecycleDelete).toHaveBeenCalledWith({
      operationKind: 'delete-group',
      groupId: 'group-1',
      appFrame: 10,
      phaseOrigin: 10,
      onlyOccurrence: false,
    });
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('names a merged Standard Rail in the Delete scope copy while typed rails keep Motion (261031-vbo)', () => {
    const harness = createHarness({
      records,
      loopClips: [standardMergedGroup()],
      selectedLoopClipIds: ['group-1'],
      selectedLoopRailDisplayName: 'Walk Group',
      currentAppFrame: 20,
      capacity: 30,
    });

    expect(harness.actions.physicalActions.deleteScopeLabel.value).toBe('Delete Standard Rail — Walk Group');
  });

  it('opens only the focused sole-occurrence Delete Frame warning', async () => {
    const executeGroupLifecycleDelete = vi.fn(async () => true);
    const requestSoleOccurrenceDeleteWarning = vi.fn();
    const requestGroupDeleteChoice = vi.fn();
    const harness = createHarness({
      records: [realKeyRecord('A', 0)],
      loopClips: [lifecycleGroup({
        sourceKeyIds: Object.freeze(['A']),
        repeat: 1,
        originalEndExclusive: 11,
        visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 11 })]),
      })],
      currentAppFrame: 10,
      capacity: 30,
      executeGroupLifecycleDelete,
      requestSoleOccurrenceDeleteWarning,
      requestGroupDeleteChoice,
    });

    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(false);
    expect(requestSoleOccurrenceDeleteWarning).toHaveBeenCalledWith({
      operationKind: 'delete-group-frame',
      groupId: 'group-1',
      appFrame: 10,
      phaseOrigin: 10,
      onlyOccurrence: true,
    });
    expect(executeGroupLifecycleDelete).not.toHaveBeenCalled();
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
  });

  it('leaves a rejected direct Group command immediately reusable without resetting selection or opening a modal', async () => {
    const executeGroupLifecycleDelete = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const requestGroupDeleteChoice = vi.fn();
    const harness = createHarness({
      records,
      loopClips: [lifecycleGroup()],
      selectedLoopClipIds: ['group-1'],
      currentAppFrame: 20,
      capacity: 30,
      executeGroupLifecycleDelete,
      requestGroupDeleteChoice,
    });

    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(false);
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(executeGroupLifecycleDelete).toHaveBeenCalledTimes(2);
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
    expect(harness.pendingOperationId.value).toBeNull();
  });

  it('deletes exact multiple-key and single-key rails with the locked acceptance copy', async () => {
    const multiple = createHarness({
      records: [
        realKeyRecord('rail-a', 2),
        realKeyRecord('rail-b', 5),
        realKeyRecord('next-rail', 9),
      ],
      selectedKeyRail: { firstKeyId: 'rail-a', keyIds: ['rail-a', 'rail-b'] },
      incomingInterpolationBreakKeyIds: ['next-rail'],
      currentAppFrame: 5,
      capacity: 20,
      parentEndExclusive: 20,
    });

    expect(multiple.actions.physicalActions.deleteScopeLabel.value).toBe('Delete Key Rail — frames 2–5, 2 keys.');
    expect(await multiple.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(multiple.executePhysicalEdit).toHaveBeenCalledTimes(1);
    expect(multiple.executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'delete-key-rail',
      intent: { kind: 'delete-key-rail', keyIds: ['rail-a', 'rail-b'] },
    }));
    expect(multiple.publishStatus).toHaveBeenCalledWith(
      'Deleted Key Rail — frames 2–5, 2 keys. The interval stays an intentional gap.',
    );

    const single = createHarness({
      records: [realKeyRecord('only-rail', 4)],
      selectedKeyRail: { firstKeyId: 'only-rail', keyIds: ['only-rail'] },
      currentAppFrame: 4,
      capacity: 20,
      parentEndExclusive: 20,
    });

    expect(single.actions.physicalActions.deleteScopeLabel.value).toBe('Delete Key Rail — frame 4, 1 key.');
    expect(await single.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(single.executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'delete-key-rail',
      intent: { kind: 'delete-key-rail', keyIds: ['only-rail'] },
    }));
    expect(single.publishStatus).toHaveBeenCalledWith(
      'Deleted Key Rail — frame 4, 1 key. The interval stays an intentional gap.',
    );
  });

  it('rejects stale Key Rail selection before mutation or success publication', async () => {
    const harness = createHarness({
      records: [realKeyRecord('rail-a', 2), realKeyRecord('rail-b', 5)],
      selectedKeyRail: { firstKeyId: 'rail-a', keyIds: ['rail-a', 'stale-member'] },
      currentAppFrame: 5,
      capacity: 20,
    });

    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(false);
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    expect(harness.publishStatus).toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalledWith('The selected Key Rail is no longer available.');
  });

  it('keeps ordinary-key deletion on the existing physical edit path', async () => {
    const executeGroupLifecycleDelete = vi.fn(async () => true);
    const harness = createHarness({
      records,
      selectedKeyId: 'ordinary',
      currentAppFrame: 20,
      capacity: 30,
      executeGroupLifecycleDelete,
    });

    expect(harness.actions.physicalActions.deleteScopeLabel.value).toBe('Delete Frame');
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(harness.executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'delete-key',
      intent: { kind: 'delete-key', selectedKeyId: 'ordinary' },
    }));
    expect(executeGroupLifecycleDelete).not.toHaveBeenCalled();
  });

  it('reclassifies stale Group ownership and publishes one canonical reason without opening a warning or dialog', async () => {
    const requestSoleOccurrenceDeleteWarning = vi.fn();
    const requestGroupDeleteChoice = vi.fn();
    const harness = createHarness({
      records,
      loopClips: [lifecycleGroup({ visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 11 })]) })],
      currentAppFrame: 12,
      capacity: 30,
      requestSoleOccurrenceDeleteWarning,
      requestGroupDeleteChoice,
    });

    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(false);
    expect(requestSoleOccurrenceDeleteWarning).not.toHaveBeenCalled();
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    expect(harness.publishStatus).toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalledWith('Delete is unavailable on an intentional Group gap.');
  });

  it('classifies an active mixed rail set as Delete Rails before any single-rail branch', () => {
    const group = lifecycleGroup({
      placementStart: 12,
      sourceKeyIds: Object.freeze(['A', 'B', 'C']),
      repeat: 10,
      phaseOrigin: 12,
      originalEndExclusive: 42,
      visibleRanges: Object.freeze([Object.freeze({ start: 12, endExclusive: 41 })]),
    });
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedKeyRail: null,
      selectedLoopClipIds: ['group-1'] as readonly string[],
      railSetMembers: [
        { kind: 'loop', loopId: 'group-1' },
        { kind: 'key-rail', firstKeyId: 'rail-a' },
        { kind: 'key-rail', firstKeyId: 'rail-c' },
      ] as readonly RailSetIdentity[],
      currentAppFrame: 12,
      capacity: 100,
      records: [
        realKeyRecord('rail-a', 12),
        realKeyRecord('rail-b', 15),
        realKeyRecord('rail-c', 20),
        realKeyRecord('rail-d', 88),
      ],
      loopClips: [group],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      incomingInterpolationBreakKeyIds: ['rail-c'] as readonly string[],
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    });

    expect(target).toEqual({
      kind: 'rail-set',
      members: [
        { kind: 'loop', loopId: 'group-1' },
        { kind: 'key-rail', firstKeyId: 'rail-a', keyIds: ['rail-a', 'rail-b'] },
        { kind: 'key-rail', firstKeyId: 'rail-c', keyIds: ['rail-c', 'rail-d'] },
      ],
      firstFrame: 12,
      lastFrame: 88,
    });
    expect(mapRotoDeleteProductReason(target)).toBeNull();
  });

  it('fails closed when a rail set key-rail member no longer matches the accepted derivation', () => {
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedKeyRail: null,
      selectedLoopClipIds: [] as readonly string[],
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'rail-a' }] as readonly RailSetIdentity[],
      currentAppFrame: 5,
      capacity: 20,
      records: [realKeyRecord('rail-b', 5), realKeyRecord('rail-c', 9)],
      loopClips: [] as readonly PhysicPaintRotoLoopClip[],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      incomingInterpolationBreakKeyIds: [] as readonly string[],
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    });

    expect(target).toEqual({ kind: 'stale-key-rail' });
    expect(mapRotoDeleteProductReason(target)).toBe('The selected Key Rail is no longer available.');
  });

  it('fails closed when a rail set loop member is gone', () => {
    const target = classifyRotoDeleteTarget({
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedKeyIds: [] as readonly string[],
      selectedKeyRail: null,
      selectedLoopClipIds: [] as readonly string[],
      railSetMembers: [{ kind: 'loop', loopId: 'group-1' }] as readonly RailSetIdentity[],
      currentAppFrame: 5,
      capacity: 20,
      records: [realKeyRecord('rail-a', 2)],
      loopClips: [] as readonly PhysicPaintRotoLoopClip[],
      interpolation: { enabled: true, mode: 'duplicate' as const },
      incomingInterpolationBreakKeyIds: [] as readonly string[],
      physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    });

    expect(target).toEqual({ kind: 'stale-key-rail' });
  });

  it('dispatches Delete Rails directly through the executeRailSetDelete port with the locked acceptance copy', async () => {
    const executeRailSetDelete = vi.fn(async () => true);
    const requestGroupDeleteChoice = vi.fn();
    const requestSoleOccurrenceDeleteWarning = vi.fn();
    const harness = createHarness({
      records: [
        realKeyRecord('rail-a', 12),
        realKeyRecord('rail-b', 15),
        realKeyRecord('rail-c', 20),
        realKeyRecord('rail-d', 88),
      ],
      loopClips: [lifecycleGroup({
        placementStart: 12,
        sourceKeyIds: Object.freeze(['A', 'B', 'C']),
        repeat: 10,
        phaseOrigin: 12,
        originalEndExclusive: 42,
        visibleRanges: Object.freeze([Object.freeze({ start: 12, endExclusive: 41 })]),
      })],
      railSetMembers: [
        { kind: 'loop', loopId: 'group-1' },
        { kind: 'key-rail', firstKeyId: 'rail-a' },
        { kind: 'key-rail', firstKeyId: 'rail-c' },
      ],
      incomingInterpolationBreakKeyIds: ['rail-c'],
      currentAppFrame: 12,
      capacity: 100,
      executeRailSetDelete,
      requestGroupDeleteChoice,
      requestSoleOccurrenceDeleteWarning,
    });

    expect(harness.actions.physicalActions.deleteScopeLabel.value).toBe('Delete 3 Rails');
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(executeRailSetDelete).toHaveBeenCalledWith({
      operationKind: 'delete-rails',
      members: [
        { kind: 'loop', loopId: 'group-1' },
        { kind: 'key-rail', firstKeyId: 'rail-a', keyIds: ['rail-a', 'rail-b'] },
        { kind: 'key-rail', firstKeyId: 'rail-c', keyIds: ['rail-c', 'rail-d'] },
      ],
    });
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    expect(requestGroupDeleteChoice).not.toHaveBeenCalled();
    expect(requestSoleOccurrenceDeleteWarning).not.toHaveBeenCalled();
    expect(harness.publishStatus).toHaveBeenCalledWith(
      'Deleted 3 Rails - frames 12-88. The intervals stay intentional gaps.',
    );
  });

  it('deletes a one-member rail set with the singular locked copy', async () => {
    const executeRailSetDelete = vi.fn(async () => true);
    const harness = createHarness({
      records: [realKeyRecord('rail-a', 12)],
      loopClips: [lifecycleGroup({
        placementStart: 12,
        sourceKeyIds: Object.freeze(['A', 'B', 'C']),
        repeat: 10,
        phaseOrigin: 12,
        originalEndExclusive: 42,
        visibleRanges: Object.freeze([Object.freeze({ start: 12, endExclusive: 41 })]),
      })],
      railSetMembers: [{ kind: 'loop', loopId: 'group-1' }],
      currentAppFrame: 12,
      capacity: 100,
      executeRailSetDelete,
    });

    expect(harness.actions.physicalActions.deleteScopeLabel.value).toBe('Delete 1 Rail');
    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(true);
    expect(executeRailSetDelete).toHaveBeenCalledWith({
      operationKind: 'delete-rails',
      members: [{ kind: 'loop', loopId: 'group-1' }],
    });
    expect(harness.publishStatus).toHaveBeenCalledWith(
      'Deleted 1 Rail - frames 12-40. The interval stays an intentional gap.',
    );
  });

  it('rejects a stale rail set before mutation or success publication', async () => {
    const executeRailSetDelete = vi.fn(async () => true);
    const harness = createHarness({
      records: [realKeyRecord('rail-b', 5), realKeyRecord('rail-c', 9)],
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'rail-a' }],
      currentAppFrame: 5,
      capacity: 20,
      executeRailSetDelete,
    });

    expect(await harness.actions.physicalActions.deleteRotoFrame()).toBe(false);
    expect(executeRailSetDelete).not.toHaveBeenCalled();
    expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    expect(harness.publishStatus).toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalledWith('The selected Key Rail is no longer available.');
  });
});

describe('useRotoTimelineActions contextual Insert', () => {
  it('classifies strictly by the cursor frame, never the selection pivot', () => {
    const records = [realKeyRecord('key-a', 3), realKeyRecord('key-b', 7)];
    const cells: PhysicPaintRotoPhysicalCell[] = [
      { kind: 'empty', appFrame: 0 },
      { kind: 'empty', appFrame: 1 },
      { kind: 'empty', appFrame: 2 },
      { kind: 'real', appFrame: 3, keyId: 'key-a' },
      { kind: 'empty', appFrame: 4 },
      { kind: 'empty', appFrame: 5 },
      { kind: 'empty', appFrame: 6 },
      { kind: 'real', appFrame: 7, keyId: 'key-b' },
      { kind: 'generated', appFrame: 8, leftKeyId: 'key-b', rightKeyId: 'key-c' },
    ];
    const base = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: 'key-a',
      capacity: 10,
      records,
      physicalCells: cells,
      frameResolution: { kind: 'empty' as const },
    };

    // The selected key is A, but the cursor sits on an empty slot: insertable.
    expect(classifyRotoInsertTarget({ ...base, currentAppFrame: 4 }))
      .toEqual({ kind: 'genuinely-empty', appFrame: 4 });
    // The selected key is A, but the cursor sits on B: B owns the intent.
    expect(classifyRotoInsertTarget({ ...base, currentAppFrame: 7 }))
      .toEqual({ kind: 'occupied-real', keyId: 'key-b' });
    // Generated interpolation is insertable (no render-only rejection).
    expect(classifyRotoInsertTarget({ ...base, currentAppFrame: 8 }))
      .toEqual({ kind: 'generated', appFrame: 8 });
    // Cursor === capacity is an insertable tail slot.
    expect(classifyRotoInsertTarget({ ...base, currentAppFrame: 10 }))
      .toEqual({ kind: 'genuinely-empty', appFrame: 10 });
    // Cursor > capacity is rejected.
    expect(classifyRotoInsertTarget({ ...base, currentAppFrame: 11 }))
      .toEqual({ kind: 'out-of-capacity', appFrame: 11 });
    // A zero-record track reports its own kind.
    expect(classifyRotoInsertTarget({ ...base, records: [], currentAppFrame: 0 }))
      .toEqual({ kind: 'empty-track' });
    // Linked frames stay fail-closed.
    expect(classifyRotoInsertTarget({
      ...base,
      currentAppFrame: 4,
      frameResolution: {
        kind: 'linked', loopId: 'loop', appFrame: 4, sourceKeyId: 'source', sourceIndex: 0, cycleOffset: 0, repeatInstance: 1,
      },
    })).toEqual({ kind: 'resolved-linked', appFrame: 4 });
    expect(classifyRotoInsertTarget({
      ...base,
      currentAppFrame: 4,
      frameResolution: {
        kind: 'linked-unresolved', loopId: 'loop', appFrame: 4, placementStart: 2, sourceKeyIds: ['missing'], missingSourceKeyIds: ['missing'],
      },
    })).toEqual({ kind: 'unresolved-linked', appFrame: 4 });
  });

  it('dispatches a destination-frame gap insert without building a blank frame', async () => {
    const buildBlank = vi.fn(async (appFrame: number) => ({
      frameIndex: 0,
      appFrame,
      bytes: BLANK_PNG_DATA_URL,
      width: 100,
      height: 80,
      source: 'real-key' as const,
    }));
    const occupied = createHarness({
      records: [realKeyRecord('key-a', 3)],
      selectedKeyId: 'key-a',
      currentAppFrame: 3,
      capacity: 4,
      physicalCells: [{ kind: 'real', appFrame: 3, keyId: 'key-a' }],
      buildBlankRotoFrame: buildBlank,
    });

    expect(occupied.actions.physicalActions.canInsertFrame.value).toBe(true);
    expect(occupied.actions.physicalActions.insertTooltipDescription.value).toBe('Insert a gap before this key');
    expect(await occupied.actions.physicalActions.insertRotoFrame()).toBe(true);
    expect(buildBlank).not.toHaveBeenCalled();
    expect(occupied.executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = occupied.executePhysicalEdit.mock.calls[0][0] as unknown as {
      operationKind: string;
      intent: unknown;
      requestedCursorAppFrame?: number;
      targetCapacity?: number;
      proposal: PhysicPaintRotoPhysicalEditProposal;
    };
    expect(dispatched.operationKind).toBe('insert-slot');
    expect(dispatched.intent).toEqual({ kind: 'insert-slot', destinationAppFrame: 3 });
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ 'key-a': 4 });
    expect(dispatched.proposal.nextRecords).toBeNull();
    expect(dispatched.proposal.nextCapacity).toBe(5);
    // Mj2-UAT: the cursor stays on the keyless opened gap, so the selection
    // clears — a document cannot select a key that is not on the cursor.
    expect(dispatched.proposal.selectedKeyId).toBeNull();
    expect(dispatched.proposal.selectedAppFrame).toBeNull();
    // The resolver's ONE capacity computation rides the execute seam unchanged.
    expect(dispatched.targetCapacity).toBe(5);
    expect(dispatched.requestedCursorAppFrame).toBe(3);
    expect(occupied.publishStatus).toHaveBeenCalledWith('Inserted a gap in the Roto timeline.');

    const empty = createHarness({
      records: [realKeyRecord('key-before', 1), realKeyRecord('key-after', 5)],
      currentAppFrame: 3,
      capacity: 10,
      physicalCells: [
        { kind: 'empty', appFrame: 0 },
        { kind: 'real', appFrame: 1, keyId: 'key-before' },
        { kind: 'empty', appFrame: 2 },
        { kind: 'empty', appFrame: 3 },
      ],
      incomingInterpolationBreakKeyIds: ['key-after'],
      buildBlankRotoFrame: buildBlank,
    });

    expect(empty.actions.physicalActions.canInsertFrame.value).toBe(true);
    expect(empty.actions.physicalActions.insertTooltipDescription.value).toBe('Insert a gap at the cursor');
    const emptyAccepted = await empty.actions.physicalActions.insertRotoFrame();
    expect(emptyAccepted, JSON.stringify({ status: empty.publishStatus.mock.calls, diagnostic: empty.publishDiagnostic.mock.calls })).toBe(true);
    expect(buildBlank).not.toHaveBeenCalled();
    const emptyDispatched = empty.executePhysicalEdit.mock.calls[0][0] as unknown as {
      intent: unknown;
      targetCapacity?: number;
      requestedCursorAppFrame?: number;
      proposal: PhysicPaintRotoPhysicalEditProposal;
    };
    expect(emptyDispatched.intent).toEqual({ kind: 'insert-slot', destinationAppFrame: 3 });
    expect(Object.fromEntries(emptyDispatched.proposal.mapping)).toEqual({
      'key-before': 1,
      // Every key at/after the destination ripples right by one slot.
      'key-after': 6,
    });
    expect(emptyDispatched.targetCapacity).toBe(10);
    expect(emptyDispatched.requestedCursorAppFrame).toBe(3);
    expect(empty.publishStatus).toHaveBeenCalledWith('Inserted a gap in the Roto timeline.');
  });

  it('58 G-06: a Reveal rail in-between accepts Insert and grows the requested span', async () => {
    const revealRail: PhysicPaintRotoLoopClip = {
      loopId: 'reveal-1',
      placementStart: 0,
      sourceKeyIds: ['r0', 'r4'],
      repeat: 1,
      mode: 'static',
      railKind: 'reveal',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 5,
      visibleRanges: [{ start: 0, endExclusive: 5 }],
      frameOverrides: [],
    };
    const harness = createHarness({
      records: [realKeyRecord('r0', 0), realKeyRecord('r4', 4)],
      loopClips: [revealRail],
      currentAppFrame: 2,
      capacity: 10,
      frameResolution: {
        kind: 'linked-generated',
        loopId: 'reveal-1',
        appFrame: 2,
        leftSourceKeyId: 'r0',
        rightSourceKeyId: 'r4',
        leftSourceIndex: 0,
        rightSourceIndex: 1,
        progress: 0.5,
        sourceCycleId: 'cycle',
        cycleOffset: 2,
        repeatInstance: 0,
      },
    });
    expect(harness.actions.physicalActions.canInsertFrame.value).toBe(true);
    expect(await harness.actions.physicalActions.insertRotoFrame()).toBe(true);
    const dispatched = harness.executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: PhysicPaintRotoPhysicalEditProposal;
      operationKind: string;
    };
    expect(dispatched.operationKind).toBe('insert-slot');
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ r0: 0, r4: 5 });
    expect(dispatched.proposal.nextLoopClips?.[0]).toMatchObject({
      loopId: 'reveal-1',
      railKind: 'reveal',
      originalEndExclusive: 6,
      visibleRanges: [{ start: 0, endExclusive: 6 }],
    });
  });

  it('58 G-06: a Reveal rail gap-policy in-between also accepts Insert', async () => {
    const revealRail: PhysicPaintRotoLoopClip = {
      loopId: 'reveal-1',
      placementStart: 0,
      sourceKeyIds: ['r0', 'r4'],
      repeat: 1,
      mode: 'static',
      railKind: 'reveal',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 5,
      visibleRanges: [{ start: 0, endExclusive: 5 }],
      frameOverrides: [],
    };
    const harness = createHarness({
      records: [realKeyRecord('r0', 0), realKeyRecord('r4', 4)],
      loopClips: [revealRail],
      currentAppFrame: 2,
      capacity: 10,
      frameResolution: {
        kind: 'linked-gap',
        loopId: 'reveal-1',
        appFrame: 2,
        leftSourceKeyId: 'r0',
        rightSourceKeyId: 'r4',
        leftSourceIndex: 0,
        rightSourceIndex: 1,
        cycleOffset: 2,
        repeatInstance: 0,
      },
    });
    expect(harness.actions.physicalActions.canInsertFrame.value).toBe(true);
    expect(await harness.actions.physicalActions.insertRotoFrame()).toBe(true);
  });

  it('offers the tail slot at capacity and rejects beyond it', async () => {
    const tail = createHarness({
      records: [realKeyRecord('key-a', 2)],
      currentAppFrame: 10,
      capacity: 10,
      physicalCells: [{ kind: 'real', appFrame: 2, keyId: 'key-a' }],
    });
    expect(tail.actions.physicalActions.canInsertFrame.value).toBe(true);
    expect(await tail.actions.physicalActions.insertRotoFrame()).toBe(true);
    const dispatched = tail.executePhysicalEdit.mock.calls[0][0] as unknown as {
      targetCapacity?: number;
      requestedCursorAppFrame?: number;
    };
    expect(dispatched.targetCapacity).toBe(11);
    expect(dispatched.requestedCursorAppFrame).toBe(10);
  });

  it('reports an empty track instead of offering a failing insert', () => {
    const emptyTrack = createHarness({ records: [], currentAppFrame: 3, capacity: 10 });
    expect(emptyTrack.actions.physicalActions.canInsertFrame.value).toBe(false);
    expect(emptyTrack.actions.physicalActions.insertDisabledReason.value)
      .toBe('Insert needs at least one real key on this track.');
    expect(emptyTrack.executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('uses identical target-specific copy for disabled and racing rejection', async () => {
    const cases: readonly [RotoInsertTarget, string][] = [
      [{ kind: 'resolved-linked', appFrame: 3 }, 'Insert is unavailable on a resolved linked frame.'],
      [{ kind: 'unresolved-linked', appFrame: 3 }, 'Insert is unavailable on an unresolved linked frame.'],
      [{ kind: 'invalid-destination' }, 'Choose a valid timeline frame before inserting.'],
      [{ kind: 'out-of-capacity', appFrame: 10 }, 'This frame is outside the physical timeline capacity.'],
      [{ kind: 'edit-in-flight' }, 'A Roto physical edit is already in flight.'],
      [{ kind: 'empty-track' }, 'Insert needs at least one real key on this track.'],
    ];
    for (const [target, expected] of cases) {
      expect(mapRotoInsertProductReason(target)).toBe(expected);
    }

    const disabledHarnesses = [
      createHarness({
        records: [realKeyRecord('left', 1)],
        currentAppFrame: 3,
        frameResolution: {
          kind: 'linked', loopId: 'loop', appFrame: 3, sourceKeyId: 'source', sourceIndex: 0, cycleOffset: 0, repeatInstance: 1,
        },
      }),
      createHarness({
        records: [realKeyRecord('left', 1)],
        currentAppFrame: 3,
        frameResolution: {
          kind: 'linked-unresolved', loopId: 'loop', appFrame: 3, placementStart: 2, sourceKeyIds: ['missing'], missingSourceKeyIds: ['missing'],
        },
      }),
      createHarness({ records: [realKeyRecord('left', 1)], currentAppFrame: -1 }),
      createHarness({ records: [realKeyRecord('left', 1)], currentAppFrame: 11, capacity: 10 }),
      createHarness({ records: [], currentAppFrame: 3 }),
    ];
    // The harness order matches the copy table minus `edit-in-flight` (which
    // the racing case below covers): linked, unresolved, invalid, capacity,
    // then the zero-record `empty-track`.
    const disabledCases = [cases[0], cases[1], cases[2], cases[3], cases[5]];
    for (let index = 0; index < disabledHarnesses.length; index += 1) {
      const harness = disabledHarnesses[index];
      const expected = disabledCases[index][1];
      expect(harness.actions.physicalActions.canInsertFrame.value).toBe(false);
      expect(harness.actions.physicalActions.insertDisabledReason.value).toBe(expected);
      expect(await harness.actions.physicalActions.insertRotoFrame()).toBe(false);
      expect(harness.publishStatus).toHaveBeenCalledWith(expected);
      expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
    }

    const busyRace = createHarness({ records: [realKeyRecord('left', 1)], currentAppFrame: 3 });
    expect(busyRace.actions.physicalActions.canInsertFrame.value).toBe(true);
    busyRace.pendingOperationId.value = 'op-race';
    expect(await busyRace.actions.physicalActions.insertRotoFrame()).toBe(false);
    expect(busyRace.publishStatus).toHaveBeenCalledWith(cases[4][1]);
    expect(busyRace.executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions + Key (addEmptyKey) port', () => {
  it('exposes reactive availability that is eligible on an unoccupied current frame', () => {
    const { actions } = createHarness({ records: [realKeyRecord('key-a', 1)], currentAppFrame: 3 });
    expect(actions.physicalActions.canAddEmptyKey.value).toBe(true);
    expect(actions.physicalActions.addEmptyKeyDisabledReason.value).toBeNull();
  });

  it('is unavailable with a verbatim reason when the current frame already has a real key', () => {
    const { actions } = createHarness({ records: [realKeyRecord('key-a', 3)], currentAppFrame: 3 });
    expect(actions.physicalActions.canAddEmptyKey.value).toBe(false);
    expect(actions.physicalActions.addEmptyKeyDisabledReason.value).toBe('The current frame already has a real Roto key.');
  });

  it('is unavailable with a verbatim reason without a launch context or while an edit is in flight', () => {
    const noLaunch = createHarness({ launch: null });
    expect(noLaunch.actions.physicalActions.canAddEmptyKey.value).toBe(false);
    expect(noLaunch.actions.physicalActions.addEmptyKeyDisabledReason.value).toBe('Select a Physics Paint Roto timeline before adding a key.');

    const pending = createHarness({ pendingOperationId: 'op-busy' });
    expect(pending.actions.physicalActions.canAddEmptyKey.value).toBe(false);
    expect(pending.actions.physicalActions.addEmptyKeyDisabledReason.value).toBe('A Roto physical edit is already in flight.');
  });

  it('creates a real key at the destination frame with the supplied empty payload', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({ records: [], currentAppFrame: 3 });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(3, blankPayload(3));
    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        selectedAppFrame: number | null;
        nextRecords: readonly PhysicPaintRotoRealKeyRecord[] | null;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
      };
      operationKind: string;
    };
    expect(dispatched.operationKind).toBe('paste-key');
    expect(dispatched.proposal.mapping.size).toBe(1);
    const [newKeyId] = dispatched.proposal.mapping.keys();
    expect(dispatched.proposal.mapping.get(newKeyId)).toBe(3);
    expect(dispatched.proposal.selectedAppFrame).toBe(3);
    expect(dispatched.proposal.nextRecords).toHaveLength(1);
    expect(dispatched.proposal.nextRecords?.[0].payload.bytes).toEqual(BLANK_PNG_DATA_URL);
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    expect(publishStatus).toHaveBeenCalledWith('Added an empty Roto key.');
  });

  it('joins an existing Key Rail when the destination is strictly inside a segment span', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4), realKeyRecord('k8', 8)],
    });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(6, blankPayload(6));
    expect(accepted).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        nextRecords: readonly PhysicPaintRotoRealKeyRecord[] | null;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
      };
    };
    // 260819-wzi: a destination strictly inside the 0/4/8 segment span joins the
    // rail (→ 0/4/6/8) instead of spawning a spurious one-key rail. The resolver
    // reports an unchanged-empty break collection as null (no-change marker),
    // so the new key owns no incoming break.
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
    expect(dispatched.proposal.nextRecords).toHaveLength(4);
  });

  it('keeps a trailing-space destination on its own one-key rail (guard)', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4), realKeyRecord('k8', 8)],
      capacity: 20,
    });
    await actions.physicalKeyUtilities.addEmptyKey(10, blankPayload(10));
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
      };
    };
    const newKeyId = [...dispatched.proposal.mapping.entries()]
      .find(([, frame]) => frame === 10)?.[0];
    expect(newKeyId).toBeDefined();
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
  });

  it('+ Key with joinPreviousRail continues the previous key rail at a tail destination', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4), realKeyRecord('k8', 8)],
      capacity: 20,
      getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
    });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(10, blankPayload(10), { joinPreviousRail: true });
    expect(accepted).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
        generatedCells: readonly { kind: string; leftKeyId?: string; rightKeyId?: string }[];
      };
    };
    const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 10)?.[0];
    expect(newKeyId).toBeDefined();
    // 261019-mj2 UAT: + Key joins the previous real key's rail instead of
    // opening a new one — no break and generated in-betweens from k8.
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
    expect(dispatched.proposal.generatedCells.some(
      (cell) => cell.kind === 'generated' && cell.leftKeyId === 'k8' && cell.rightKeyId === newKeyId,
    )).toBe(true);
  });

  it('forceNewSegment opens a new rail even when the destination is inside a span', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4), realKeyRecord('k8', 8)],
    });
    await actions.physicalKeyUtilities.addEmptyKey(6, blankPayload(6), { forceNewSegment: true });
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
      };
    };
    const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 6)?.[0];
    expect(newKeyId).toBeDefined();
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
  });

  it('keeps a gap destination on its own one-key rail when no segment strictly spans it (guard)', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4), realKeyRecord('k8', 8)],
      incomingInterpolationBreakKeyIds: ['k4'],
    });
    await actions.physicalKeyUtilities.addEmptyKey(1, blankPayload(1));
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
      };
    };
    const newKeyId = [...dispatched.proposal.mapping.entries()]
      .find(([, frame]) => frame === 1)?.[0];
    expect(newKeyId).toBeDefined();
    // 43.4 SC-4: frame 1 is NOT strictly inside either derived span ([0] or
    // [4,8]), so the new key keeps its own one-key rail. The pre-existing break
    // owning k4 is preserved alongside the new key's own break.
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toContain(newKeyId);
    expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toContain('k4');
  });

  it('rejects an occupied destination through the resolver without dispatching', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: [realKeyRecord('key-a', 3)],
      currentAppFrame: 3,
    });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(3, blankPayload(3));
    expect(accepted).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Paste-to-empty destination is occupied.');
  });

  it('58 G-06: + Key on a Rail in-between inserts a source phase instead of a detached key', async () => {
    const rail: PhysicPaintRotoLoopClip = {
      loopId: 'rail-1',
      placementStart: 0,
      sourceKeyIds: ['k0', 'k4'],
      repeat: 1,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 5,
      visibleRanges: [{ start: 0, endExclusive: 5 }],
      frameOverrides: [],
    };
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4)],
      loopClips: [rail],
      currentAppFrame: 2,
      capacity: 10,
    });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(2, blankPayload(2), { joinPreviousRail: true });
    expect(accepted).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        selectedKeyId: string | null;
        nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null;
      };
      intent: { kind: string; railInsertGroupId?: string };
    };
    expect(dispatched.intent.railInsertGroupId).toBe('rail-1');
    const mapping = Object.fromEntries(dispatched.proposal.mapping);
    expect(mapping.k0).toBe(0);
    expect(mapping.k4).toBe(5);
    expect(dispatched.proposal.selectedKeyId).toBeDefined();
    expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(2);
    expect(dispatched.proposal.nextLoopClips?.[0]).toMatchObject({
      loopId: 'rail-1',
      sourceKeyIds: ['k0', dispatched.proposal.selectedKeyId, 'k4'],
      originalEndExclusive: 6,
    });
  });

  it('58 G-06: + Key on a repeat occurrence opens the key at its first-cycle phase', async () => {
    const rail: PhysicPaintRotoLoopClip = {
      loopId: 'rail-1',
      placementStart: 0,
      sourceKeyIds: ['k0', 'k4'],
      repeat: 2,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 10,
      visibleRanges: [{ start: 0, endExclusive: 10 }],
      frameOverrides: [],
    };
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4)],
      loopClips: [rail],
      currentAppFrame: 7,
      capacity: 32,
    });
    const accepted = await actions.physicalKeyUtilities.addEmptyKey(7, blankPayload(7), {
      joinPreviousRail: true,
      allowRepeatRailInsert: true,
    });
    expect(accepted).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        selectedKeyId: string | null;
        nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null;
      };
      intent: { kind: string; destinationAppFrame: number; railInsertGroupId?: string };
    };
    expect(dispatched.intent.destinationAppFrame).toBe(2);
    expect(dispatched.intent.railInsertGroupId).toBe('rail-1');
    const mapping = Object.fromEntries(dispatched.proposal.mapping);
    expect(mapping.k0).toBe(0);
    expect(mapping.k4).toBe(5);
    expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(2);
    expect(dispatched.proposal.nextLoopClips?.[0]).toMatchObject({
      sourceKeyIds: ['k0', dispatched.proposal.selectedKeyId, 'k4'],
      originalEndExclusive: 12,
    });
  });

  describe('v2.0.1 Rail dissolve (destination strictly AFTER a complete canonical rail)', () => {
    const standardRail = (repeat: number): PhysicPaintRotoLoopClip => ({
      loopId: 'rail-1',
      placementStart: 1,
      sourceKeyIds: ['k1', 'k3', 'k5'],
      repeat,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 1,
      originalEndExclusive: 1 + 5 * repeat,
      visibleRanges: [{ start: 1, endExclusive: 1 + 5 * repeat }],
      frameOverrides: [],
    });
    const sourceRecords = [realKeyRecord('k1', 1), realKeyRecord('k3', 3), realKeyRecord('k5', 5)];
    type Dispatched = {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        selectedKeyId: string | null;
        nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null;
        nextIncomingInterpolationBreakKeyIds: readonly string[] | null;
        generatedCells: readonly { kind: string; appFrame: number; leftKeyId?: string; rightKeyId?: string }[];
      };
      intent: {
        kind: string;
        destinationAppFrame: number;
        railInsertGroupId?: string;
        dissolveRailGroupId?: string;
        joinsPreviousRail?: boolean;
        startsNewSegment?: boolean;
      };
    };

    it('dissolves a repeat-1 rail and lands the new key joined at the clicked frame', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(1)],
        capacity: 20,
        getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8), { joinPreviousRail: true });
      expect(accepted).toBe(true);
      // Standard merged rails keep the silent dissolve: never a prompt.
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.destinationAppFrame).toBe(8);
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping.k3).toBe(3);
      expect(mapping.k5).toBe(5);
      const newKeyId = dispatched.proposal.selectedKeyId as string;
      expect(mapping[newKeyId]).toBe(8);
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
      expect(dispatched.proposal.generatedCells
        .filter((cell) => cell.kind === 'generated' && cell.leftKeyId === 'k5')
        .map((cell) => cell.appFrame)).toEqual([6, 7]);
    });

    it('dissolves a one-key cycle at its end instead of opening a detached rail', async () => {
      const oneKeyRail: PhysicPaintRotoLoopClip = {
        ...standardRail(5),
        sourceKeyIds: ['k1'],
        originalEndExclusive: 6,
        visibleRanges: [{ start: 1, endExclusive: 6 }],
      };
      const { actions, executePhysicalEdit } = createHarness({
        records: [realKeyRecord('k1', 1)],
        loopClips: [oneKeyRail],
        capacity: 20,
        getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(6, blankPayload(6), {
        joinPreviousRail: true,
        allowRepeatRailInsert: true,
      });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(6);
    });

    // 261108-nq0: the reported gesture — one key cycled x10, + Key at an
    // inside-span frame. The 58 insert refuses every single-source clip, so
    // without the inside-span dissolve this dispatched the plain paste and
    // split the rail into the cycle plus a detached one-key rail.
    const oneKeyCycle = (): PhysicPaintRotoLoopClip => ({
      ...standardRail(10),
      sourceKeyIds: ['k1'],
      originalEndExclusive: 11,
      visibleRanges: [{ start: 1, endExclusive: 11 }],
    });

    it('+ Key inside a one-key cycle dissolves the rail into one joined segment', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: [realKeyRecord('k1', 1)],
        loopClips: [oneKeyCycle()],
        capacity: 20,
        getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(5, blankPayload(5), {
        joinPreviousRail: true,
        allowRepeatRailInsert: true,
      });
      expect(accepted).toBe(true);
      // A Standard merged rail dissolves silently — never a prompt.
      expect(actions.railConversionDialog.request.value).toBeNull();
      expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.kind).toBe('paste-key');
      expect(dispatched.intent.destinationAppFrame).toBe(5);
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.intent.joinsPreviousRail).toBe(true);
      expect(dispatched.intent.startsNewSegment).not.toBe(true);
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(5);
    });

    it('the paint-promotion shape inside a one-key cycle reaches the same dissolve', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: [realKeyRecord('k1', 1)],
        loopClips: [oneKeyCycle()],
        capacity: 20,
      });
      // PhysicsPaintStudio's paint promotion passes `{ joinPreviousRail }`
      // only — no repeat-insert option, no forceNewSegment.
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(5, blankPayload(5), {
        joinPreviousRail: true,
      });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.kind).toBe('paste-key');
      expect(dispatched.intent.destinationAppFrame).toBe(5);
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(5);
    });

    it('a detached key inside the cycle keeps the inside-span law fail-closed', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        // The old broken document state: a detached real key at 3 inside the
        // span, so the nearest-below key is not the rail's last source key.
        records: [realKeyRecord('k1', 1), realKeyRecord('d3', 3)],
        loopClips: [oneKeyCycle()],
        capacity: 20,
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(5, blankPayload(5), {
        joinPreviousRail: true,
        allowRepeatRailInsert: true,
      });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
    });

    it('appends a post-end key to an overridden repeat-1 rail and keeps its paint', async () => {
      const overriddenRail: PhysicPaintRotoLoopClip = {
        ...standardRail(1),
        frameOverrides: [{ appFrame: 4, keyId: 'ov1' }],
      };
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [overriddenRail],
        capacity: 20,
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(6, blankPayload(6), { joinPreviousRail: true });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.railInsertGroupId).toBe('rail-1');
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      const clip = dispatched.proposal.nextLoopClips?.[0];
      expect(clip?.sourceKeyIds.slice(0, 3)).toEqual(['k1', 'k3', 'k5']);
      expect(clip?.sourceKeyIds).toHaveLength(4);
      expect(clip?.originalEndExclusive).toBe(7);
      expect(clip?.frameOverrides).toEqual([{ appFrame: 4, keyId: 'ov1' }]);
    });

    it('dissolves a repeat-2 rail: the repeats vanish with the clip', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(2)],
        capacity: 40,
        getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
      });
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(14, blankPayload(14), { joinPreviousRail: true });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      const newKeyId = dispatched.proposal.selectedKeyId as string;
      expect(mapping[newKeyId]).toBe(14);
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
      expect(dispatched.proposal.generatedCells
        .filter((cell) => cell.kind === 'generated' && cell.leftKeyId === 'k5')
        .map((cell) => cell.appFrame)).toEqual([6, 7, 8, 9, 10, 11, 12, 13]);
    });

    it('the paint-promotion shape dispatches the same dissolve', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(1)],
        capacity: 20,
      });
      // The Studio promotion passes `{ joinPreviousRail }` only (no repeat
      // insert, no forceNewSegment) — the paint path needs no Studio change.
      const accepted = await actions.physicalKeyUtilities.addEmptyKey(11, blankPayload(11), { joinPreviousRail: true });
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
    });

    it('keeps the 58 in-rail insert and never dissolves inside the footprint', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: [realKeyRecord('k0', 0), realKeyRecord('k4', 4)],
        loopClips: [{
          loopId: 'rail-1',
          placementStart: 0,
          sourceKeyIds: ['k0', 'k4'],
          repeat: 1,
          mode: 'progressive',
          syncState: 'synchronized',
          provenanceState: 'attached',
          phaseOrigin: 0,
          originalEndExclusive: 5,
          visibleRanges: [{ start: 0, endExclusive: 5 }],
          frameOverrides: [],
        }],
        capacity: 20,
      });
      await actions.physicalKeyUtilities.addEmptyKey(2, blankPayload(2), { joinPreviousRail: true });
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.railInsertGroupId).toBe('rail-1');
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
    });

    it('forceNewSegment opts out of the dissolve at a post-rail destination', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(1)],
        capacity: 20,
      });
      await actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8), { forceNewSegment: true });
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('a scripted Motion rail beyond its end asks once and converts into one joined rail', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
        }],
        capacity: 20,
      });
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      // Quick 261105-raf: the prompt is exposed synchronously and nothing is
      // dispatched until the answer arrives.
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'motion' });
      expect(executePhysicalEdit).not.toHaveBeenCalled();
      actions.railConversionDialog.answer('convert');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.destinationAppFrame).toBe(8);
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping.k3).toBe(3);
      expect(mapping.k5).toBe(5);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(8);
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
    });

    it('a scripted Motion rail beyond its end keeps the rail and lands a detached key when New rail is chosen', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
        }],
        capacity: 20,
      });
      // Real +Key / paint callers pass joinPreviousRail: New rail must still
      // start a fresh segment (the + Rail button law), not join the old rail.
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8), { joinPreviousRail: true });
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'motion' });
      actions.railConversionDialog.answer('new-rail');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      // Exactly the `dissolveTarget = null` path: no dissolve id, no rail
      // insert id, and the clip collection is left untouched.
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.intent.joinsPreviousRail).toBeUndefined();
      expect(dispatched.intent.startsNewSegment).toBe(true);
      expect(dispatched.proposal.nextLoopClips).toBeNull();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('refuses a second dissolve-triggering edit while the prompt is pending and dispatches once', async () => {
      const { actions, executePhysicalEdit, publishStatus } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
        }],
        capacity: 20,
      });
      const first = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'motion' });
      const second = await actions.physicalKeyUtilities.addEmptyKey(9, blankPayload(9));
      expect(second).toBe(false);
      expect(publishStatus).toHaveBeenCalledWith('Resolve the Rail edit prompt first.');
      // The first request survives the refusal and is the only one.
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'motion' });
      expect(executePhysicalEdit).not.toHaveBeenCalled();
      actions.railConversionDialog.answer('convert');
      expect(await first).toBe(true);
      expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.destinationAppFrame).toBe(8);
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(actions.railConversionDialog.request.value).toBeNull();
    });

    it('answers with no pending request as a no-op', () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(1)],
        capacity: 20,
      });
      expect(actions.railConversionDialog.request.value).toBeNull();
      expect(() => actions.railConversionDialog.answer('convert')).not.toThrow();
      expect(actions.railConversionDialog.request.value).toBeNull();
      expect(executePhysicalEdit).not.toHaveBeenCalled();
    });

    it('a scripted Static rail beyond its end asks once and converts into one joined rail', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          mode: 'static',
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
        }],
        capacity: 20,
      });
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'static' });
      actions.railConversionDialog.answer('convert');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.destinationAppFrame).toBe(8);
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping.k3).toBe(3);
      expect(mapping.k5).toBe(5);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(8);
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
    });

    it('a scripted Static rail beyond its end keeps the rail when New rail is chosen', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          mode: 'static',
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
        }],
        capacity: 20,
      });
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8), { joinPreviousRail: true });
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'static' });
      actions.railConversionDialog.answer('new-rail');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      // New rail = Create rail → Key: fresh segment, never a previous-rail join.
      expect(dispatched.intent.joinsPreviousRail).toBeUndefined();
      expect(dispatched.intent.startsNewSegment).toBe(true);
      expect(dispatched.proposal.nextLoopClips).toBeNull();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('a Reveal rail beyond its end asks once and converts into one joined rail', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{ ...standardRail(1), railKind: 'reveal' }],
        capacity: 20,
      });
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'reveal' });
      actions.railConversionDialog.answer('convert');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBe('rail-1');
      expect(dispatched.intent.destinationAppFrame).toBe(8);
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      expect(dispatched.proposal.nextLoopClips).toEqual([]);
      const mapping = Object.fromEntries(dispatched.proposal.mapping);
      expect(mapping.k1).toBe(1);
      expect(mapping.k3).toBe(3);
      expect(mapping.k5).toBe(5);
      expect(mapping[dispatched.proposal.selectedKeyId as string]).toBe(8);
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toBeNull();
    });

    it('a Reveal rail beyond its end keeps the rail when New rail is chosen', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{ ...standardRail(1), railKind: 'reveal' }],
        capacity: 20,
      });
      const pending = actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8), { joinPreviousRail: true });
      expect(actions.railConversionDialog.request.value).toEqual({ railKind: 'reveal' });
      actions.railConversionDialog.answer('new-rail');
      expect(await pending).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      // New rail = Create rail → Key: fresh segment, never a previous-rail join.
      expect(dispatched.intent.joinsPreviousRail).toBeUndefined();
      expect(dispatched.intent.startsNewSegment).toBe(true);
      expect(dispatched.proposal.nextLoopClips).toBeNull();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('an overridden scripted rail keeps the detached key — CR-05', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          scriptId: 'action-1',
          motion: { deformation: 0, position: 0 },
          overrideColor: null,
          frameOverrides: [{ appFrame: 4, keyId: 'O1' }],
        }],
        capacity: 20,
      });
      await actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      // Fail-closed overridden scripted rail: no prompt, detached key.
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('an overridden Reveal rail keeps the detached key — CR-05', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [{
          ...standardRail(1),
          railKind: 'reveal',
          frameOverrides: [{ appFrame: 4, keyId: 'O1' }],
        }],
        capacity: 20,
      });
      await actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });

    it('a destination with no previous real key never dissolves', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: [],
        loopClips: [standardRail(1)],
        capacity: 20,
      });
      await actions.physicalKeyUtilities.addEmptyKey(8, blankPayload(8));
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
    });

    it('ordinary Copy/Paste at the same destination never dissolves the rail', async () => {
      const { actions, executePhysicalEdit } = createHarness({
        records: sourceRecords,
        loopClips: [standardRail(1)],
        capacity: 20,
      });
      const accepted = await actions.physicalKeyUtilities.pasteKey(8, blankPayload(8), null);
      expect(accepted).toBe(true);
      expect(actions.railConversionDialog.request.value).toBeNull();
      const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as Dispatched;
      expect(dispatched.intent.kind).toBe('paste-key');
      expect(dispatched.intent.dissolveRailGroupId).toBeUndefined();
      expect(dispatched.intent.railInsertGroupId).toBeUndefined();
      const newKeyId = [...dispatched.proposal.mapping.entries()].find(([, frame]) => frame === 8)?.[0];
      expect(dispatched.proposal.nextIncomingInterpolationBreakKeyIds).toEqual([newKeyId]);
    });
  });
});

describe('useRotoTimelineActions linked source-position Force Spacing', () => {
  const linkedRecords = [
    realKeyRecord('A', 10),
    realKeyRecord('B', 12),
    realKeyRecord('C', 15),
    realKeyRecord('D', 20),
    realKeyRecord('E', 24),
  ];

  it('rejects one proxy position without resolver execution, fallback, or publication', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: linkedRecords,
      loopClips: [linkedLoop],
      spacingSelection: spacingSelection(['B']),
      capacity: 100,
    });

    const accepted = await actions.physicalActions.applyForceSpacing();

    expect(accepted).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Select at least two Loop Clip source positions to apply Key Spacing.');
  });

  it('scopes exactly the valid proxy source IDs with immutable provenance and executes one physical edit', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: linkedRecords,
      loopClips: [linkedLoop],
      spacingSelection: spacingSelection(['B', 'D']),
      capacity: 100,
    });
    actions.physicalActions.setForceSpacingInput('5');

    const accepted = await actions.physicalActions.applyForceSpacing();

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: { mapping: ReadonlyMap<string, number>; nextLoopClips: unknown };
      operationKind: string;
      intent: unknown;
    };
    expect(dispatched.operationKind).toBe('force-spacing');
    expect(dispatched.intent).toEqual({
      kind: 'force-spacing',
      emptyFrames: 5,
      selectedKeyId: null,
      scopeKeyIds: ['B', 'D'],
      linkedSourceSpacingScopes: [{
        sourceCycleId: getPhysicsPaintRotoSourceCycleId(['A', 'B', 'C', 'D', 'E']),
        sourceKeyIds: ['A', 'B', 'C', 'D', 'E'],
        selectedSourceKeyIds: ['B', 'D'],
      }],
    });
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 10, B: 12, C: 15, D: 18, E: 22 });
    expect(dispatched.proposal.nextLoopClips).toBeNull();
  });

  it('preserves the ordinary no-proxy full-timeline path exactly', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 3), realKeyRecord('C', 8)],
      spacingSelection: null,
      capacity: 20,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as { proposal: { mapping: ReadonlyMap<string, number> } };
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 2, C: 4 });
  });

  it('restores ordinary Force Spacing fallback after the final proxy is toggled off', async () => {
    const selected = spacingSelection(['B']);
    const cleared = togglePhysicsPaintRotoSpacingProxy(selected, {
      loopId: 'loop-shared',
      sourceCycleId: selected.sourceCycleId,
      sourceKeyIds: selected.sourceKeyIds,
      sourceKeyId: 'B',
      sourceIndex: 1,
    });
    expect(cleared).toBeNull();
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 3), realKeyRecord('C', 8)],
      spacingSelection: cleared,
      capacity: 20,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as { proposal: { mapping: ReadonlyMap<string, number> } };
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 2, C: 4 });
  });
});

describe('useRotoTimelineActions rail-owned multi-capsule Force Spacing', () => {
  const records = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 1),
    realKeyRecord('C', 2),
    realKeyRecord('X', 6),
    realKeyRecord('Y', 7),
  ];
  const loopClips: readonly PhysicPaintRotoLoopClip[] = [
    {
      loopId: 'loop-a',
      placementStart: 0,
      sourceKeyIds: ['A', 'B', 'C'],
      repeat: 2,
      mode: 'progressive',
    },
    {
      loopId: 'loop-b',
      placementStart: 6,
      sourceKeyIds: ['X', 'Y'],
      repeat: 4,
      mode: 'static',
    },
  ];

  it('derives complete selected rail cycles and processes them left-to-right', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records,
      loopClips,
      selectedLoopClipIds: ['loop-a', 'loop-b'],
      capacity: 30,
    });
    actions.physicalActions.setForceSpacingInput('2');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null;
      };
    };
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 3, C: 6, X: 10, Y: 13 });
    expect(dispatched.proposal.nextLoopClips?.find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(10);
  });

  // v2.0.1 v7: an end-visible rail is `frames × 18 − 2` wide (the 2px rail-end
  // inset), so the 21- and 27-frame spans project to 376 and 484.
  it.each([
    { emptyFrames: 2, mappedFrames: { A: 10, B: 13, C: 16 }, cycleLength: 7, endExclusive: 31, width: 376 },
    { emptyFrames: 3, mappedFrames: { A: 10, B: 14, C: 18 }, cycleLength: 9, endExclusive: 37, width: 484 },
  ])('rebuilds complete Repeat 3 lifecycle and rail geometry for Group spacing $emptyFrames', async ({
    emptyFrames,
    mappedFrames,
    cycleLength,
    endExclusive,
    width,
  }) => {
    const sourceRecords = [
      realKeyRecord('A', 10),
      realKeyRecord('B', 11),
      realKeyRecord('C', 12),
    ];
    const group = spacingLifecycleGroup();
    const { actions, executePhysicalEdit } = createHarness({
      records: sourceRecords,
      loopClips: [group],
      selectedLoopClipIds: [group.loopId],
      capacity: 100,
    });
    actions.physicalActions.setForceSpacingInput(String(emptyFrames));

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: {
        mapping: ReadonlyMap<string, number>;
        nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null;
      };
    };
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual(mappedFrames);
    expect(dispatched.proposal.nextLoopClips).toEqual([{
      ...group,
      phaseOrigin: 10,
      originalEndExclusive: endExclusive,
      visibleRanges: [{ start: 10, endExclusive }],
    }]);

    const mappedRecords = sourceRecords.map((entry) => {
      const appFrame = dispatched.proposal.mapping.get(entry.keyId) ?? entry.appFrame;
      return { ...entry, appFrame, payload: { ...entry.payload, appFrame } };
    });
    const ranges = derivePhysicPaintRotoLoopRanges({
      identities: mappedRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      loopClips: dispatched.proposal.nextLoopClips ?? [group],
      capacity: 100,
      interpolationEnabled: false,
    }).ranges;
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toMatchObject({
      loopId: group.loopId,
      placementStart: 10,
      phaseOrigin: 10,
      cycleLength,
      repeat: 3,
      requestedEnd: endExclusive,
      effectiveEnd: endExclusive,
      partialCycle: false,
    });
    expect(projectPhysicsPaintLoopClipGeometry(
      ranges[0],
      { startFrame: 0, endFrameExclusive: 100 },
      18,
    )).toEqual({ left: 180, width });
  });

  it('deduplicates identical shared source cycles selected through non-contiguous rails', async () => {
    const sharedClips: readonly PhysicPaintRotoLoopClip[] = [
      loopClips[0],
      { ...loopClips[0], loopId: 'loop-shared', placementStart: 20 },
    ];
    const { actions, executePhysicalEdit } = createHarness({
      records: records.slice(0, 3),
      loopClips: sharedClips,
      selectedLoopClipIds: ['loop-a', 'loop-shared'],
      capacity: 30,
    });
    actions.physicalActions.setForceSpacingInput('2');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: { mapping: ReadonlyMap<string, number>; nextLoopClips: readonly PhysicPaintRotoLoopClip[] | null };
    };
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 3, C: 6 });
    expect(dispatched.proposal.nextLoopClips).toBeNull();
  });

  it('rejects physical selection spanning more than one linked source cycle with rail guidance', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      loopClips,
      selectedKeyIds: ['A', 'X'],
      capacity: 30,
    });

    expect(await actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Select Loop Rails to apply Key Spacing across multiple Loop Clips.');
  });

  it('rejects reordered rail selection and stale hidden proxy authorization before resolver execution', async () => {
    const reordered = createHarness({
      records,
      loopClips,
      selectedLoopClipIds: ['loop-b', 'loop-a'],
      capacity: 30,
    });
    expect(await reordered.actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(reordered.executePhysicalEdit).not.toHaveBeenCalled();
    expect(reordered.publishStatus).toHaveBeenCalledWith('Loop Rail selection is stale. Select the Loop Rails again.');

    const staleProxy = createHarness({
      records,
      loopClips,
      spacingSelection: spacingSelection(['A', 'B']),
      selectedKeyIds: ['A', 'B', 'C', 'X', 'Y'],
      capacity: 30,
    });
    expect(await staleProxy.actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(staleProxy.executePhysicalEdit).not.toHaveBeenCalled();
    expect(staleProxy.publishStatus).toHaveBeenCalledWith('Physical Key Spacing selection is stale. Select the keys again.');
  });
});

describe('useRotoTimelineActions Key Rail Force Spacing (43.4 defect 2)', () => {
  const railRecords = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 1),
    realKeyRecord('C', 2),
  ];

  it('spaces a rail-only selection rigidly through the canonical edit path', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: railRecords,
      selectedKeyRail: { firstKeyId: 'A', keyIds: ['A', 'B', 'C'] as readonly string[] },
      capacity: 30,
    });
    actions.physicalActions.setForceSpacingInput('2');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      operationKind: string;
      intent: { scopeKeyIds: readonly string[] | null };
      proposal: { mapping: ReadonlyMap<string, number> };
    };
    expect(dispatched.operationKind).toBe('force-spacing');
    expect(dispatched.intent.scopeKeyIds).toEqual(['A', 'B', 'C']);
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 3, C: 6 });
  });

  it('rejects a conflicting physical key selection alongside a Key Rail selection', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: railRecords,
      selectedKeyRail: { firstKeyId: 'A', keyIds: ['A', 'B', 'C'] as readonly string[] },
      selectedKeyIds: ['A'],
      capacity: 30,
    });
    actions.physicalActions.setForceSpacingInput('2');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Rail and physical Key Spacing selections conflict. Select the Loop Rails again.');
  });
});

describe('useRotoTimelineActions rail-set Key Spacing (43.6-05, D-24/D-25/D-26)', () => {
  const setRecords = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 1),
    realKeyRecord('C', 2),
    realKeyRecord('X', 20),
    realKeyRecord('Y', 21),
  ];
  const setLoopClips: readonly PhysicPaintRotoLoopClip[] = [
    {
      loopId: 'loop-G',
      placementStart: 20,
      sourceKeyIds: ['X', 'Y'],
      repeat: 4,
      mode: 'static',
    },
  ];
  const mixedSet: readonly RailSetIdentity[] = [
    { kind: 'key-rail', firstKeyId: 'A' },
    { kind: 'loop', loopId: 'loop-G' },
  ];

  it('derives per-rail member descriptors from an active mixed set and dispatches spacing-on-set', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: setRecords,
      loopClips: setLoopClips,
      railSetMembers: mixedSet,
      capacity: 40,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      operationKind: string;
      intent: {
        kind: string;
        members: readonly { kind: string; firstKeyId?: string; keyIds?: readonly string[]; loopId?: string }[];
        emptyFrames: number;
      };
      proposal: { mapping: ReadonlyMap<string, number> };
    };
    expect(dispatched.operationKind).toBe('spacing-on-set');
    expect(dispatched.intent.kind).toBe('spacing-on-set');
    expect(dispatched.intent.emptyFrames).toBe(1);
    // The set branch expands the Plan 01 identities into per-rail member
    // descriptors (key-rail firstKeyId + keyIds / loop loopId).
    expect(dispatched.intent.members).toEqual([
      { kind: 'key-rail', firstKeyId: 'A', keyIds: ['A', 'B', 'C'] },
      { kind: 'loop', loopId: 'loop-G' },
    ]);
    // Per-rail anchors: A@0 -> 0,2,4; X@20 -> 20,22 (D-24).
    expect(Object.fromEntries(dispatched.proposal.mapping)).toEqual({ A: 0, B: 2, C: 4, X: 20, Y: 22 });
  });

  it('fails closed on a stale rail set with the mapped stale message', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: setRecords,
      loopClips: setLoopClips,
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'ZZZ' }],
      capacity: 40,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Rail set selection is stale. Select the Rails again.');
  });

  it('publishes the locked whole-set preflight rejection copy on collision (D-25)', async () => {
    // c0@4 is unselected; C lands at 4 — the whole command rejects.
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: [
        realKeyRecord('A', 0),
        realKeyRecord('B', 1),
        realKeyRecord('C', 2),
        realKeyRecord('c0', 4),
      ],
      incomingInterpolationBreakKeyIds: ['c0'],
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'A' }],
      capacity: 40,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledWith('Can\'t apply Key Spacing to the selected Rails: Spacing rejected — not enough room.');
  });

  it('publishes the locked accepted copy for a multi-rail set', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: setRecords,
      loopClips: setLoopClips,
      railSetMembers: mixedSet,
      capacity: 40,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    expect(publishStatus).toHaveBeenCalledWith('Key Spacing applied to 2 Rails.');
  });

  it('publishes the singular accepted copy for a one-rail set', async () => {
    const { actions, publishStatus } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 1)],
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'A' }],
      capacity: 40,
    });
    actions.physicalActions.setForceSpacingInput('1');

    expect(await actions.physicalActions.applyForceSpacing()).toBe(true);
    expect(publishStatus).toHaveBeenCalledWith('Key Spacing applied to 1 Rail.');
  });
});

describe('useRotoTimelineActions rigid group-drag settlement', () => {
  it('commits the exact retained A@5/B@6/D@7 proposal once', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [
        realKeyRecord('A', 0),
        realKeyRecord('B', 1),
        realKeyRecord('D', 7),
      ],
      selectedKeyIds: ['A', 'B'],
    });

    const preparation = actions.physicalActions.prepareRotoKeyGroupDrag('B', {
      kind: 'physical-cell',
      appFrame: 6,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Rigid group drag must prepare');
    expect(Object.fromEntries(preparation.publication.proposal.mapping)).toEqual({ A: 5, B: 6, D: 7 });

    const accepted = await actions.physicalActions.commitRotoKeyGroupDrag(preparation.publication);

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: unknown;
      operationKind: string;
      intent: unknown;
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.proposal).toBe(preparation.publication.proposal);
    expect(dispatched.operationKind).toBe('move-key-group');
    expect(dispatched.intent).toEqual({
      kind: 'move-key-group',
      movedKeyIds: ['A', 'B'],
      grabbedKeyId: 'B',
      target: { kind: 'physical-cell', appFrame: 6 },
    });
    expect(dispatched.selectedKeyId).toBe('B');
    expect(dispatched.selectedAppFrame).toBe(6);
  });

  it('retains resolver conflicts and never dispatches a rejected group drag', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [
        realKeyRecord('A', 0),
        realKeyRecord('B', 1),
        realKeyRecord('D', 7),
      ],
      selectedKeyIds: ['A', 'B'],
    });

    const preparation = actions.physicalActions.prepareRotoKeyGroupDrag('B', {
      kind: 'physical-cell',
      appFrame: 7,
    });

    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('Colliding group drag must reject');
    expect(preparation.reason).toBe('Move rejected — key in the way');
    expect(preparation.conflictingAppFrames).toEqual([7]);
    expect(preparation.detail).toContain('occupied by an unselected real key');
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions partial-cycle group-drag source order (CR-03)', () => {
  const D11_TEXT = 'Linked source-cycle keys move only as a rigid group. Select the whole cycle to drag it.';
  const sourceRecords = () => [
    realKeyRecord('A', 10),
    realKeyRecord('B', 11),
    realKeyRecord('C', 12),
    realKeyRecord('D', 13),
    realKeyRecord('E', 14),
  ];
  const sourceLoop: PhysicPaintRotoLoopClip = {
    loopId: 'L1',
    placementStart: 10,
    sourceKeyIds: ['A', 'B', 'C', 'D', 'E'],
    repeat: 5,
    mode: 'static',
  };

  it('rejects an order-breaking partial-cycle drag with the locked copy and never dispatches', () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: sourceRecords(),
      loopClips: [sourceLoop],
      selectedKeyIds: ['A', 'B'],
      capacity: 30,
    });

    const preparation = actions.physicalActions.prepareRotoKeyGroupDrag('A', {
      kind: 'physical-cell',
      appFrame: 20,
    });

    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('Order-breaking group drag must reject');
    expect(preparation.reason).toBe(D11_TEXT);
    expect(preparation.detail).toBe(D11_TEXT);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('prepares and commits an order-preserving partial-cycle drag exactly once', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: sourceRecords(),
      loopClips: [sourceLoop],
      selectedKeyIds: ['A', 'B'],
      capacity: 30,
    });

    const preparation = actions.physicalActions.prepareRotoKeyGroupDrag('A', {
      kind: 'physical-cell',
      appFrame: 8,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Order-preserving group drag must prepare');
    expect(Object.fromEntries(preparation.publication.proposal.mapping)).toEqual({ A: 8, B: 9, C: 12, D: 13, E: 14 });

    const accepted = await actions.physicalActions.commitRotoKeyGroupDrag(preparation.publication);

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as { operationKind: string };
    expect(dispatched.operationKind).toBe('move-key-group');
  });
});

describe('useRotoTimelineActions Key Rail drag prepare/commit publication pair', () => {
  const railRecords = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 3),
    realKeyRecord('C', 6),
    realKeyRecord('D', 10),
  ];

  it('rejects in the same launch, ports, then in-flight guard order as Group drag', () => {
    const noLaunch = createHarness({ launch: null, records: railRecords, capacity: 16 });
    expect(noLaunch.actions.physicalActions.prepareKeyRailDrag('A', 3)).toEqual({
      ok: false,
      reason: 'Select a real Roto key before editing the timeline.',
    });

    const noPorts = createHarness({ records: railRecords, capacity: 16, omitPhysicalEditPorts: true });
    expect(noPorts.actions.physicalActions.prepareKeyRailDrag('A', 3)).toEqual({
      ok: false,
      reason: 'Timeline editing is unavailable.',
    });

    const inFlight = createHarness({ records: railRecords, capacity: 16, pendingOperationId: 'op-busy' });
    expect(inFlight.actions.physicalActions.prepareKeyRailDrag('A', 3)).toEqual({
      ok: false,
      reason: 'A Roto physical edit is already in flight.',
    });
  });

  it('threads break authority into the resolver and exported proposal-version fingerprint', () => {
    const base = { records: railRecords, capacity: 16 };
    const withoutBreaks = createHarness({ ...base, incomingInterpolationBreakKeyIds: [] });
    const withFirstKeyBreak = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['A'] });

    const plain = withoutBreaks.actions.physicalActions.prepareKeyRailDrag('A', 3);
    const broken = withFirstKeyBreak.actions.physicalActions.prepareKeyRailDrag('A', 3);

    expect(plain.ok).toBe(true);
    expect(broken.ok).toBe(true);
    if (!plain.ok || !broken.ok) throw new Error('Both Key Rail preparations must succeed');
    expect(plain.publication.proposalVersion).not.toBe(broken.publication.proposalVersion);
    expect(Object.isFrozen(plain.publication)).toBe(true);
    expect(Object.isFrozen(plain.publication.memberKeyIds)).toBe(true);
    expect(plain.publication.memberKeyIds).toEqual(['A', 'B', 'C', 'D']);

    expect(buildKeyRailDragProposalVersion(
      railRecords,
      { enabled: false, mode: 'duplicate' },
      [],
      [],
      { operationId: 'op-1', layerId: 'layer-1', startFrame: 0 },
    )).not.toBe(buildKeyRailDragProposalVersion(
      railRecords,
      { enabled: false, mode: 'duplicate' },
      [],
      ['A'],
      { operationId: 'op-1', layerId: 'layer-1', startFrame: 0 },
    ));

    const invalidBreak = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['unknown-break'] });
    const rejected = invalidBreak.actions.physicalActions.prepareKeyRailDrag('A', 3);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) throw new Error('Invalid break authority must reject');
    expect(rejected.detail).toContain('does not exist');
  });

  it('rejects a no-change destination at prepare with no publication', () => {
    const { actions, executePhysicalEdit } = createHarness({ records: railRecords, capacity: 16 });
    const preparation = actions.physicalActions.prepareKeyRailDrag('A', 0);

    expect(preparation.ok).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('rejects incoherent publications and every stale structural authority silently', async () => {
    const incoherent = createHarness({ records: railRecords, capacity: 16 });
    const preparation = incoherent.actions.physicalActions.prepareKeyRailDrag('A', 3);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Key Rail drag must prepare');
    const publication = preparation.publication;

    const kindMismatch = {
      ...publication,
      proposal: {
        ...publication.proposal,
        status: { ...publication.proposal.status, operationKind: 'move-key-group' as const },
      },
    };
    const intentMismatch = {
      ...publication,
      intent: { kind: 'move-group', loopId: 'group-1', destinationPlacementStart: 3 },
    };
    const firstKeyMismatch = { ...publication, firstKeyId: 'B' };
    const memberMismatch = { ...publication, memberKeyIds: Object.freeze(['A', 'C']) };
    const emptyLaunch = { ...publication, expectedLaunch: { operationId: '', layerId: '' } };

    expect(await incoherent.actions.physicalActions.commitKeyRailDrag(kindMismatch as never)).toBe(false);
    expect(await incoherent.actions.physicalActions.commitKeyRailDrag(intentMismatch as never)).toBe(false);
    expect(await incoherent.actions.physicalActions.commitKeyRailDrag(firstKeyMismatch)).toBe(false);
    expect(await incoherent.actions.physicalActions.commitKeyRailDrag(memberMismatch)).toBe(false);
    expect(await incoherent.actions.physicalActions.commitKeyRailDrag(emptyLaunch)).toBe(false);
    expect(incoherent.executePhysicalEdit).not.toHaveBeenCalled();
    expect(incoherent.publishStatus).not.toHaveBeenCalled();

    const mutableRecords = [...railRecords];
    const staleRecords = createHarness({ records: mutableRecords, capacity: 16 });
    const recordsPublication = staleRecords.actions.physicalActions.prepareKeyRailDrag('A', 3);
    if (!recordsPublication.ok) throw new Error('Records publication must prepare');
    mutableRecords.push(realKeyRecord('E', 14));
    expect(await staleRecords.actions.physicalActions.commitKeyRailDrag(recordsPublication.publication)).toBe(false);

    let interpolation: PhysicPaintRotoInterpolationState = { enabled: false, mode: 'duplicate' };
    const staleInterpolation = createHarness({
      records: railRecords,
      capacity: 16,
      getRotoInterpolationState: () => interpolation,
    });
    const interpolationPublication = staleInterpolation.actions.physicalActions.prepareKeyRailDrag('A', 3);
    if (!interpolationPublication.ok) throw new Error('Interpolation publication must prepare');
    interpolation = { enabled: true, mode: 'duplicate' };
    expect(await staleInterpolation.actions.physicalActions.commitKeyRailDrag(interpolationPublication.publication)).toBe(false);

    let loopClips: readonly PhysicPaintRotoLoopClip[] = [];
    const staleLoops = createHarness({ records: railRecords, capacity: 16, getRotoLoopClips: () => loopClips });
    const loopsPublication = staleLoops.actions.physicalActions.prepareKeyRailDrag('A', 3);
    if (!loopsPublication.ok) throw new Error('Loop publication must prepare');
    loopClips = [lifecycleGroup({ loopId: 'new-group', placementStart: 12, sourceKeyIds: Object.freeze(['E']) })];
    expect(await staleLoops.actions.physicalActions.commitKeyRailDrag(loopsPublication.publication)).toBe(false);

    let breaks: readonly string[] = [];
    const staleBreaks = createHarness({ records: railRecords, capacity: 16, getIncomingInterpolationBreakKeyIds: () => breaks });
    const breaksPublication = staleBreaks.actions.physicalActions.prepareKeyRailDrag('A', 3);
    if (!breaksPublication.ok) throw new Error('Break publication must prepare');
    breaks = ['A'];
    expect(await staleBreaks.actions.physicalActions.commitKeyRailDrag(breaksPublication.publication)).toBe(false);

    for (const harness of [staleRecords, staleInterpolation, staleLoops, staleBreaks]) {
      expect(harness.executePhysicalEdit).not.toHaveBeenCalled();
      expect(harness.publishStatus).not.toHaveBeenCalled();
    }
  });

  it('commits the exact retained move-key-rail objects once without recomputation', async () => {
    const { actions, executePhysicalEdit } = createHarness({ records: railRecords, capacity: 16 });
    const preparation = actions.physicalActions.prepareKeyRailDrag('A', 3);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Key Rail drag must prepare');

    expect(await actions.physicalActions.commitKeyRailDrag(preparation.publication)).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as {
      proposal: unknown;
      expectedLaunch: unknown;
      operationKind: string;
      intent: unknown;
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.proposal).toBe(preparation.publication.proposal);
    expect(dispatched.expectedLaunch).toBe(preparation.publication.expectedLaunch);
    expect(dispatched.operationKind).toBe('move-key-rail');
    expect(dispatched.intent).toBe(preparation.publication.intent);
    expect(dispatched.selectedKeyId).toBe(preparation.publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(preparation.publication.proposal.selectedAppFrame);
  });
});

describe('useRotoTimelineActions Key Rail drag status and post-commit stability', () => {
  const railRecords = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 3),
    realKeyRecord('C', 6),
    realKeyRecord('D', 10),
  ];

  it('maps the exact accepted no-gap and inclusive-gap product copy', () => {
    expect(mapRotoKeyRailDragProductReason({
      kind: 'accepted',
      destinationFirstKeyAppFrame: 12,
      vacatedInterval: null,
    })).toBe('Moved Key Rail to frame 12.');
    expect(mapRotoKeyRailDragProductReason({
      kind: 'accepted',
      destinationFirstKeyAppFrame: 3,
      vacatedInterval: { phaseOrigin: 0, effectiveEnd: 3 },
    })).toBe('Moved Key Rail to frame 3. Gap left at frames 0–2.');
  });

  it('reuses the shared no-space product copy without exposing resolver diagnostics', () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({ records: railRecords, capacity: 16 });
    const preparation = actions.physicalActions.prepareKeyRailDrag('A', 0);

    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('No-space Key Rail drag must reject');
    expect(preparation.reason).toBe('No empty space in that direction.');
    expect(preparation.reason).not.toContain('no free space');
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).not.toHaveBeenCalled();
  });

  it('publishes accepted destination and gap only after acknowledged commit', async () => {
    const { actions, executePhysicalEdit, publishStatus, publishDiagnostic } = createHarness({
      records: railRecords,
      capacity: 16,
    });
    const preparation = actions.physicalActions.prepareKeyRailDrag('A', 3);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Key Rail drag must prepare');

    expect(preparation.publication.destinationFirstKeyAppFrame).toBe(3);
    expect(preparation.publication.vacatedInterval).toEqual({ phaseOrigin: 0, effectiveEnd: 3 });
    expect(await actions.physicalActions.commitKeyRailDrag(preparation.publication)).toBe(true);

    const dispatched = executePhysicalEdit.mock.calls[0][0] as {
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.selectedKeyId).toBe(preparation.publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(preparation.publication.proposal.selectedAppFrame);
    expect(publishStatus).toHaveBeenCalledTimes(1);
    expect(publishStatus).toHaveBeenCalledWith('Moved Key Rail to frame 3. Gap left at frames 0–2.');
    expect(publishDiagnostic).not.toHaveBeenCalled();
  });

  it('publishes no accepted status when the parent rejects the retained transaction', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({ records: railRecords, capacity: 16 });
    executePhysicalEdit.mockResolvedValue(false);
    const preparation = actions.physicalActions.prepareKeyRailDrag('A', 3);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Key Rail drag must prepare');

    expect(await actions.physicalActions.commitKeyRailDrag(preparation.publication)).toBe(false);
    expect(publishStatus).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions Group-drag prepare/commit publication pair', () => {
  const groupRecords = [
    realKeyRecord('A', 1),
    realKeyRecord('B', 3),
    realKeyRecord('C', 5),
    realKeyRecord('D', 10),
  ];
  const group = lifecycleGroup({
    loopId: 'group-1',
    placementStart: 1,
    sourceKeyIds: Object.freeze(['A', 'C']),
    phaseOrigin: 1,
    originalEndExclusive: 9,
    // Lifecycle validator requires strictly increasing ranges with a gap
    // (start > previous endExclusive); contiguous ranges are rejected.
    visibleRanges: Object.freeze([
      Object.freeze({ start: 1, endExclusive: 4 }),
      Object.freeze({ start: 5, endExclusive: 9 }),
    ]),
  });

  it('rejects in the same guard order as prepareRotoKeyGroupDrag', () => {
    const noLaunch = createHarness({ launch: null, records: groupRecords, loopClips: [group] });
    expect(noLaunch.actions.physicalActions.prepareRotoGroupDrag('group-1', 4)).toEqual({
      ok: false,
      reason: 'Select a real Roto key before editing the timeline.',
    });

    const noPorts = createHarness({ records: groupRecords, loopClips: [group], omitPhysicalEditPorts: true });
    expect(noPorts.actions.physicalActions.prepareRotoGroupDrag('group-1', 4)).toEqual({
      ok: false,
      reason: 'Timeline editing is unavailable.',
    });

    const inFlight = createHarness({ records: groupRecords, loopClips: [group], pendingOperationId: 'op-busy' });
    expect(inFlight.actions.physicalActions.prepareRotoGroupDrag('group-1', 4)).toEqual({
      ok: false,
      reason: 'A Roto physical edit is already in flight.',
    });
  });

  it('threads the incoming break collection into both the resolver input and a break-aware proposalVersion', () => {
    const base = { records: groupRecords, loopClips: [group], capacity: 16 };
    const withoutBreaks = createHarness({ ...base, incomingInterpolationBreakKeyIds: [] });
    const withBreaks = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['D'] });

    const plain = withoutBreaks.actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    const broken = withBreaks.actions.physicalActions.prepareRotoGroupDrag('group-1', 4);

    expect(plain.ok).toBe(true);
    expect(broken.ok).toBe(true);
    if (!plain.ok || !broken.ok) throw new Error('Both preparations must succeed');
    // Break authority reaches the fingerprint: identical except break authority
    // produce different proposalVersions (Pitfall 1).
    expect(plain.publication.proposalVersion).not.toBe(broken.publication.proposalVersion);

    // Break authority reaches the resolver input: a break owner outside the
    // identity set fails closed at prepare (resolver validation).
    const invalidBreak = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['unknown-break'] });
    const rejected = invalidBreak.actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) throw new Error('Invalid break authority must reject');
    expect(rejected.reason).toContain('does not exist');
  });

  it('rejects a no-change drag at prepare with no publication', () => {
    const { actions } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 1);
    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('No-change group drag must reject');
    expect(preparation.reason).toBe('This move would not change the timeline.');
  });

  it('prepares and publishes Infinity Group movement against the child document capacity (43.4 defect 1)', async () => {
    const infinityRecords = [realKeyRecord('A', 10), realKeyRecord('B', 12)];
    const infinityGroup = lifecycleGroup({
      placementStart: 10,
      sourceKeyIds: Object.freeze(['A', 'B']),
      repeat: 'infinity',
      mode: 'static',
      phaseOrigin: 10,
      originalEndExclusive: 40,
      visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 40 })]),
    });
    const { actions, executePhysicalEdit } = createHarness({
      records: infinityRecords,
      loopClips: [infinityGroup],
      parentEndExclusive: 40,
      capacity: 600,
    });

    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 16);

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Infinity Group drag must prepare.');
    expect(preparation.publication.proposal.nextLoopClips?.[0]).toMatchObject({
      placementStart: 16,
      phaseOrigin: 16,
      originalEndExclusive: 600,
      visibleRanges: [{ start: 16, endExclusive: 600 }],
    });

    expect(await actions.physicalActions.commitRotoGroupDrag(preparation.publication)).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'move-group',
      proposal: preparation.publication.proposal,
    }));
  });

  it('commits the exact retained move-group publication once', async () => {
    const { actions, executePhysicalEdit } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Group drag must prepare');
    // Task 1 (plan 02) clamps before computing delta (D-05): destination 4
    // clamps to 2 so the interval [2,10) stops at unowned D@10, delta 1.
    expect(Object.fromEntries(preparation.publication.proposal.mapping)).toEqual({ A: 2, B: 3, C: 6, D: 10 });

    const accepted = await actions.physicalActions.commitRotoGroupDrag(preparation.publication);

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: unknown;
      operationKind: string;
      intent: unknown;
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.proposal).toBe(preparation.publication.proposal);
    expect(dispatched.operationKind).toBe('move-group');
    expect(dispatched.intent).toBe(preparation.publication.intent);
    expect(dispatched.selectedKeyId).toBe(preparation.publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(preparation.publication.proposal.selectedAppFrame);
  });

  it('rejects a retained Group proposal when structural authority changes before commit', async () => {
    const records = [...groupRecords];
    const { actions, executePhysicalEdit } = createHarness({ records, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Group drag must prepare');

    records.push(realKeyRecord('new-authority', 15));

    expect(await actions.physicalActions.commitRotoGroupDrag(preparation.publication)).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('rejects a mismatched or empty-launch publication without dispatching', async () => {
    const { actions, executePhysicalEdit } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Group drag must prepare');
    const publication = preparation.publication;

    const kindMismatch = {
      ...publication,
      proposal: {
        ...publication.proposal,
        status: { ...publication.proposal.status, operationKind: 'move-key-group' as const },
      },
    };
    expect(await actions.physicalActions.commitRotoGroupDrag(kindMismatch)).toBe(false);

    const loopMismatch = { ...publication, loopId: 'other-loop' };
    expect(await actions.physicalActions.commitRotoGroupDrag(loopMismatch)).toBe(false);

    const emptyLaunch = { ...publication, expectedLaunch: { operationId: '', layerId: '' } };
    expect(await actions.physicalActions.commitRotoGroupDrag(emptyLaunch)).toBe(false);

    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions Group-drag status, busy gate, and post-commit stability (43.3-03 Task 2)', () => {
  const groupRecords = [
    realKeyRecord('A', 1),
    realKeyRecord('B', 3),
    realKeyRecord('C', 5),
    realKeyRecord('D', 10),
  ];
  const group = lifecycleGroup({
    loopId: 'group-1',
    placementStart: 1,
    sourceKeyIds: Object.freeze(['A', 'C']),
    phaseOrigin: 1,
    originalEndExclusive: 9,
    visibleRanges: Object.freeze([
      Object.freeze({ start: 1, endExclusive: 4 }),
      Object.freeze({ start: 5, endExclusive: 9 }),
    ]),
  });
  // A duplicated shared-source placement (D-11): placementStart 10 differs from
  // the first source key frame A@1, so its keys never move with the drag.
  const duplicatedGroup = lifecycleGroup({
    loopId: 'group-dup',
    placementStart: 10,
    sourceKeyIds: Object.freeze(['A', 'C']),
    mode: 'static',
    phaseOrigin: 10,
    originalEndExclusive: 18,
    visibleRanges: Object.freeze([
      Object.freeze({ start: 10, endExclusive: 13 }),
      Object.freeze({ start: 14, endExclusive: 18 }),
    ]),
  });
  // A source-attached Group pinned at the end of content with an unowned
  // boundary key immediately after its interval and a tight capacity: every
  // rightward destination either exceeds capacity or contains B@16, so the
  // plan-02 clamp returns ok:false (D-06 substrate).
  const endOfContentGroup = lifecycleGroup({
    loopId: 'group-1',
    placementStart: 10,
    sourceKeyIds: Object.freeze(['A', 'C']),
    phaseOrigin: 10,
    originalEndExclusive: 16,
    visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 16 })]),
  });
  const endOfContentRecords = [
    realKeyRecord('A', 10),
    realKeyRecord('B', 16),
    realKeyRecord('C', 12),
  ];

  it('publishes the locked no-space copy with zero mutation when the clamp finds no free space (D-06)', () => {
    const { actions, executePhysicalEdit } = createHarness({ records: endOfContentRecords, loopClips: [endOfContentGroup], capacity: 20 });
    // Rightward drag to 15: every destination [d, d+6) either exceeds capacity
    // 20 or contains the boundary key B@16, so the plan-02 clamp returns
    // ok:false and the mapper publishes the locked literal copy.
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 15);
    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('No-space group drag must reject');
    expect(preparation.reason).toBe('No empty space in that direction.');
    expect(preparation.reason).not.toContain('no free space');
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('publishes the accepted destination copy with no gap fact for a duplicated placement (D-07, D-11)', async () => {
    const { actions, publishStatus } = createHarness({
      records: [realKeyRecord('A', 1), realKeyRecord('C', 5)],
      loopClips: [duplicatedGroup],
      capacity: 24,
    });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-dup', 12);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Duplicated group drag must prepare');
    expect(preparation.publication.clampedDestinationPlacementStart).toBe(12);
    expect(preparation.publication.vacatedInterval).toBeNull();

    const accepted = await actions.physicalActions.commitRotoGroupDrag(preparation.publication);
    expect(accepted).toBe(true);
    expect(publishStatus).toHaveBeenCalledWith('Moved Static Rail to frame 12.');
  });

  it('reports an accepted merged-clip drag as a Standard Rail, never Motion/Static (261031-vbo)', async () => {
    // A merged rail keeps its stored `mode`; only the provenance-free
    // classification can name it Standard.
    const mergedGroup = lifecycleGroup({
      loopId: 'group-merged',
      placementStart: 10,
      sourceKeyIds: Object.freeze(['A', 'C']),
      mode: 'static',
      scriptId: undefined,
      motion: undefined,
      overrideColor: undefined,
      phaseOrigin: 10,
      originalEndExclusive: 18,
      visibleRanges: Object.freeze([
        Object.freeze({ start: 10, endExclusive: 13 }),
        Object.freeze({ start: 14, endExclusive: 18 }),
      ]),
    });
    const { actions, publishStatus } = createHarness({
      records: [realKeyRecord('A', 1), realKeyRecord('C', 5)],
      loopClips: [mergedGroup],
      capacity: 24,
    });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-merged', 12);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Merged group drag must prepare');

    const accepted = await actions.physicalActions.commitRotoGroupDrag(preparation.publication);
    expect(accepted).toBe(true);
    expect(publishStatus).toHaveBeenCalledWith('Moved Standard Rail to frame 12.');
    expect(publishStatus).not.toHaveBeenCalledWith('Moved Static Rail to frame 12.');
  });

  it('appends the inclusive vacated-gap range when a source-attached move opens a gap (D-07)', async () => {
    const { actions, publishStatus } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Group drag must prepare');
    // Destination 4 clamps to 2 (D-05); the vacated interval is the Group's
    // original half-open span [1,9) → inclusive product range 1–8.
    expect(preparation.publication.clampedDestinationPlacementStart).toBe(2);
    expect(preparation.publication.vacatedInterval).toEqual({ phaseOrigin: 1, effectiveEnd: 9 });

    const accepted = await actions.physicalActions.commitRotoGroupDrag(preparation.publication);
    expect(accepted).toBe(true);
    expect(publishStatus).toHaveBeenCalledWith('Moved Motion Rail to frame 2. Gap left at frames 1–8.');
  });

  it('publishes the shared Infinity boundary when deleted tail fragments end before the child document capacity (43.4 defect 1)', () => {
    const infinityGroup = lifecycleGroup({
      placementStart: 10,
      sourceKeyIds: Object.freeze(['A', 'B']),
      repeat: 'infinity',
      mode: 'static',
      phaseOrigin: 10,
      originalEndExclusive: 30,
      visibleRanges: Object.freeze([
        Object.freeze({ start: 10, endExclusive: 18 }),
        Object.freeze({ start: 20, endExclusive: 25 }),
      ]),
    });
    const { actions } = createHarness({
      records: [realKeyRecord('A', 10), realKeyRecord('B', 12)],
      loopClips: [infinityGroup],
      parentEndExclusive: 30,
      capacity: 40,
    });

    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 8);

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Fragmented Infinity Group drag must prepare');
    expect(preparation.publication.vacatedInterval).toEqual({ phaseOrigin: 10, effectiveEnd: 40 });
  });

  it('routes disabled, rejection, and acceptance copy through the single Group-drag mapper', () => {
    // Disabled preflight flows through the mapper.
    const noLaunch = createHarness({ launch: null, records: groupRecords, loopClips: [group] });
    const disabled = noLaunch.actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(disabled.ok).toBe(false);
    if (disabled.ok) throw new Error('Disabled preflight must reject');
    expect(disabled.reason).toBe(
      mapRotoGroupDragProductReason({ kind: 'disabled', reason: 'Select a real Roto key before editing the timeline.' }),
    );
    // Zero-space rejection maps to the locked literal copy — never the raw
    // resolver diagnostic (T-43.3-03-03).
    const { actions } = createHarness({ records: endOfContentRecords, loopClips: [endOfContentGroup], capacity: 20 });
    const rejected = actions.physicalActions.prepareRotoGroupDrag('group-1', 15);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) throw new Error('No-space group drag must reject');
    expect(rejected.reason).toBe(mapRotoGroupDragProductReason({
      kind: 'rejected',
      failureCode: 'no-free-space-in-direction',
      failureText: 'Group drag has no free space in the dragged direction.',
    }));
    expect(rejected.reason).not.toContain('no free space');
    // Acceptance copy flows through the mapper.
    expect(mapRotoGroupDragProductReason({
      kind: 'accepted',
      mode: 'progressive',
      destinationPlacementStart: 2,
      vacatedInterval: { phaseOrigin: 1, effectiveEnd: 9 },
    })).toBe('Moved Motion Rail to frame 2. Gap left at frames 1–8.');
    expect(mapRotoGroupDragProductReason({
      kind: 'accepted',
      mode: 'static',
      destinationPlacementStart: 12,
      vacatedInterval: null,
    })).toBe('Moved Static Rail to frame 12.');
  });

  it('rejects a second drag session while a Group mutation is in flight (busy gate, T-43.3-03-04)', () => {
    const { actions } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16, pendingOperationId: 'op-in-flight' });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(false);
    if (preparation.ok) throw new Error('Busy gate must reject');
    expect(preparation.reason).toBe('A Roto physical edit is already in flight.');
  });

  it('keeps the moved Group selected with the cursor unmoved and no navigation after acceptance (D-17)', async () => {
    const { actions, executePhysicalEdit, publishStatus, publishDiagnostic } = createHarness({ records: groupRecords, loopClips: [group], capacity: 16 });
    const preparation = actions.physicalActions.prepareRotoGroupDrag('group-1', 4);
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Group drag must prepare');
    const publication = preparation.publication;

    const accepted = await actions.physicalActions.commitRotoGroupDrag(publication);
    expect(accepted).toBe(true);
    // The moved Group stays selected and the physical cursor stays put: the
    // publication's selectedKeyId/selectedAppFrame are forwarded unchanged.
    const dispatched = executePhysicalEdit.mock.calls[0][0] as {
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.selectedKeyId).toBe(publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(publication.proposal.selectedAppFrame);
    // No navigation and no error diagnostics: the commit path only publishes
    // the accepted status. Canvas reconciliation runs through the existing
    // current-frame reconciliation path in the Studio handler, which re-renders
    // only when the current frame's content changed (43.1-04 precedent).
    expect(publishDiagnostic).not.toHaveBeenCalled();
    expect(publishStatus).toHaveBeenCalledTimes(1);
    expect(publishStatus).toHaveBeenCalledWith('Moved Motion Rail to frame 2. Gap left at frames 1–8.');
  });
});

describe('useRotoTimelineActions Scissor availability and activation', () => {
  const records = [
    realKeyRecord('A', 0),
    realKeyRecord('B', 3),
    realKeyRecord('C', 6),
    realKeyRecord('D', 9),
  ];
  const group = lifecycleGroup({
    placementStart: 6,
    sourceKeyIds: Object.freeze(['C']),
    phaseOrigin: 6,
    originalEndExclusive: 10,
    visibleRanges: Object.freeze([Object.freeze({ start: 6, endExclusive: 10 })]),
    frameOverrides: Object.freeze([Object.freeze({ appFrame: 9, keyId: 'D' })]),
  });
  const base = {
    launchReady: true,
    pendingOperationId: null,
    selectedKeyId: null,
    selectedLoopClipIds: [] as readonly string[],
    currentAppFrame: 0,
    capacity: 12,
    records,
    loopClips: [group],
    physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
    frameResolution: null,
    incomingInterpolationBreakKeyIds: [] as readonly string[],
  };

  it('prefers a selected ordinary key, falls back to the cursor key, and ignores rail selection alone', () => {
    expect(classifyRotoScissorTarget({ ...base, selectedKeyId: 'B' })).toEqual({
      kind: 'ok',
      keyId: 'B',
      appFrame: 3,
    });
    expect(classifyRotoScissorTarget(base)).toEqual({ kind: 'ok', keyId: 'A', appFrame: 0 });
    expect(classifyRotoScissorTarget({ ...base, selectedLoopClipIds: ['group-1'] })).toEqual({
      kind: 'ok',
      keyId: 'A',
      appFrame: 0,
    });
    expect(classifyRotoScissorTarget({ ...base, selectedKeyId: 'C' })).toEqual({
      kind: 'ok',
      keyId: 'A',
      appFrame: 0,
    });
  });

  it('classifies every guarded arm fail-closed and maps the locked product reason', () => {
    const generatedCells = [] as PhysicPaintRotoPhysicalCell[];
    generatedCells[2] = { kind: 'generated', appFrame: 2, leftKeyId: 'A', rightKeyId: 'B' };
    // Revised 43.4 decision (quick 260820-0kg): a generated in-between strictly
    // inside a Key Rail is now a genuine split target (generated-ok), so the
    // mapped reason is null — not the old disabled generated-frame copy.
    const generatedOkTarget = classifyRotoScissorTarget({
      ...base,
      currentAppFrame: 2,
      physicalCells: generatedCells,
    });
    expect(generatedOkTarget).toEqual({ kind: 'generated-ok', keyId: 'B', appFrame: 2 });
    expect(mapRotoScissorProductReason(generatedOkTarget)).toBeNull();
    const cases = [
      [classifyRotoScissorTarget({ ...base, pendingOperationId: 'busy' }), 'A Roto physical edit is already in flight.'],
      [classifyRotoScissorTarget({ ...base, launchReady: false }), 'Scissor is unavailable.'],
      [classifyRotoScissorTarget({ ...base, currentAppFrame: 2 }), 'Scissor is unavailable on an empty frame. Select a real ordinary key.'],
      [classifyRotoScissorTarget({ ...base, selectedKeyId: 'C', currentAppFrame: 6 }), 'Scissor is unavailable on a Motion or Static Group frame.'],
      [classifyRotoScissorTarget({ ...base, currentAppFrame: 2, frameResolution: { kind: 'linked' } as never }), 'Scissor is unavailable on a linked Group frame.'],
      [classifyRotoScissorTarget({ ...base, incomingInterpolationBreakKeyIds: ['A'] }), 'This key already starts a Key Rail segment.'],
      [classifyRotoScissorTarget(base), null],
    ] as const;

    for (const [target, reason] of cases) {
      expect(mapRotoScissorProductReason(target)).toBe(reason);
    }
  });

  it('classifies a generated in-between at the edge of a Key Rail segment as disabled with the new mapped reason', () => {
    // Group ownership of the left key closes the segment, so the generated frame
    // beyond that boundary has no following real key inside its own segment.
    const edgeCells = [] as PhysicPaintRotoPhysicalCell[];
    edgeCells[2] = { kind: 'generated', appFrame: 2, leftKeyId: 'A', rightKeyId: 'B' };
    const edgeGroup = lifecycleGroup({
      placementStart: 0,
      sourceKeyIds: Object.freeze(['A']),
      repeat: 1,
      mode: 'static',
      phaseOrigin: 0,
      originalEndExclusive: 12,
      visibleRanges: Object.freeze([Object.freeze({ start: 0, endExclusive: 12 })]),
    });
    const target = classifyRotoScissorTarget({
      ...base,
      loopClips: [edgeGroup],
      currentAppFrame: 2,
      physicalCells: edgeCells,
    });
    expect(target).toEqual({ kind: 'generated', appFrame: 2 });
    expect(mapRotoScissorProductReason(target)).toBe('Scissor is unavailable at the edge of a Key Rail segment.');
  });

  it('returns an exact silent no-op when the target already owns a break', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      selectedKeyId: 'A',
      incomingInterpolationBreakKeyIds: ['A'],
      capacity: 12,
    });

    expect(actions.physicalActions.canScissor.value).toBe(false);
    expect(actions.physicalActions.scissorDisabledReason.value).toBe('This key already starts a Key Rail segment.');
    expect(await actions.physicalActions.scissorKeyRail()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).not.toHaveBeenCalled();
  });

  it('routes an eligible owner through the physical runner with locked acceptance copy', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      selectedKeyId: 'B',
      incomingInterpolationBreakKeyIds: ['A'],
      capacity: 12,
    });

    expect(actions.physicalActions.canScissor.value).toBe(true);
    expect(actions.physicalActions.scissorDisabledReason.value).toBeNull();
    expect(await actions.physicalActions.scissorKeyRail()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'scissor-key-rail',
      intent: { kind: 'scissor-key-rail', breakOwnerKeyId: 'B' },
    }));
    expect(publishStatus).toHaveBeenCalledWith('Split Key Rail before frame 3.');
  });

  // ---- quick 260820-0kg: Scissor on generated frames (revised 43.4 decision) ----

  function generatedRotoScissorRecords(): PhysicPaintRotoRealKeyRecord[] {
    return [realKeyRecord('k0', 0), realKeyRecord('k2', 2), realKeyRecord('k6', 6), realKeyRecord('k8', 8)];
  }

  function generatedRotoScissorCells(rightKeyId: string): PhysicPaintRotoPhysicalCell[] {
    const cells = [] as PhysicPaintRotoPhysicalCell[];
    cells[4] = { kind: 'generated', appFrame: 4, leftKeyId: 'k2', rightKeyId };
    return cells;
  }

  it('RED 1: splits mid-interpolation — a generated in-between resolves to the next real key and leaves a persistent gap', async () => {
    const records = generatedRotoScissorRecords();
    const generatedCells = generatedRotoScissorCells('k6');
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      currentAppFrame: 4,
      physicalCells: generatedCells,
      capacity: 12,
      getRotoInterpolationState: () => ({ enabled: true, mode: 'duplicate' }),
    });

    const classificationInput: RotoScissorTargetClassificationInput = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedLoopClipIds: [],
      currentAppFrame: 4,
      capacity: 12,
      records,
      loopClips: [],
      physicalCells: generatedCells,
      frameResolution: { kind: 'empty' },
      incomingInterpolationBreakKeyIds: [],
    };
    expect(classifyRotoScissorTarget(classificationInput)).toEqual({
      kind: 'generated-ok',
      keyId: 'k6',
      appFrame: 4,
    });
    expect(actions.physicalActions.canScissor.value).toBe(true);
    expect(actions.physicalActions.scissorDisabledReason.value).toBeNull();

    expect(await actions.physicalActions.scissorKeyRail()).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as {
      readonly operationKind: string;
      readonly intent: { readonly kind: string; readonly breakOwnerKeyId: string };
      readonly proposal: PhysicPaintRotoPhysicalEditProposal;
    };
    expect(dispatched).toEqual(expect.objectContaining({
      operationKind: 'scissor-key-rail',
      intent: { kind: 'scissor-key-rail', breakOwnerKeyId: 'k6' },
    }));
    // The proposal is the exact canonical snapshot history/persistence stores.
    const proposal = dispatched.proposal;
    expect(proposal.nextIncomingInterpolationBreakKeyIds).toEqual(['k6']);
    expect(proposal.mapping).toEqual(new Map([['k0', 0], ['k2', 2], ['k6', 6], ['k8', 8]]));
    const segments = deriveKeyRailSegments({
      orderedRealKeys: [...proposal.mapping.entries()]
        .map(([keyId, appFrame]) => ({ keyId, appFrame }))
        .sort((left, right) => left.appFrame - right.appFrame || left.keyId.localeCompare(right.keyId)),
      incomingInterpolationBreakKeyIds: new Set(proposal.nextIncomingInterpolationBreakKeyIds ?? []),
      groupOwnedKeyIds: new Set(),
    });
    expect(segments).toEqual([
      { firstKeyId: 'k0', keyIds: ['k0', 'k2'], firstKeyFrame: 0, lastKeyFrame: 2 },
      { firstKeyId: 'k6', keyIds: ['k6', 'k8'], firstKeyFrame: 6, lastKeyFrame: 8 },
    ]);
    const generatedAppFrames = proposal.generatedCells.map((cell) => cell.appFrame);
    expect(generatedAppFrames).not.toContain(3);
    expect(generatedAppFrames).not.toContain(4);
    expect(generatedAppFrames).not.toContain(5);
    expect(publishStatus).toHaveBeenLastCalledWith('Split Key Rail at frame 4.');
  });

  it('RED 2: silently no-ops when the generated frame next real key already owns a break', async () => {
    const records = generatedRotoScissorRecords();
    const generatedCells = generatedRotoScissorCells('k6');
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      currentAppFrame: 4,
      physicalCells: generatedCells,
      incomingInterpolationBreakKeyIds: ['k6'],
      capacity: 12,
    });

    const classificationInput: RotoScissorTargetClassificationInput = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedLoopClipIds: [],
      currentAppFrame: 4,
      capacity: 12,
      records,
      loopClips: [],
      physicalCells: generatedCells,
      frameResolution: { kind: 'empty' },
      incomingInterpolationBreakKeyIds: ['k6'],
    };
    expect(classifyRotoScissorTarget(classificationInput)).toEqual({
      kind: 'already-owns-break',
      keyId: 'k6',
      appFrame: 4,
    });
    expect(actions.physicalActions.canScissor.value).toBe(false);
    expect(actions.physicalActions.scissorDisabledReason.value).toBe('This key already starts a Key Rail segment.');
    expect(await actions.physicalActions.scissorKeyRail()).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(publishStatus).not.toHaveBeenCalled();
  });

  it('RED 3: disables Scissor on a generated frame inside a Motion or Static Group', () => {
    const records = generatedRotoScissorRecords();
    const generatedCells = generatedRotoScissorCells('k6');
    const group = lifecycleGroup({
      loopId: 'g1',
      placementStart: 0,
      sourceKeyIds: Object.freeze(['k6']),
      repeat: 1,
      mode: 'static',
      phaseOrigin: 0,
      originalEndExclusive: 8,
      visibleRanges: Object.freeze([Object.freeze({ start: 0, endExclusive: 8 })]),
    });
    const classificationInput: RotoScissorTargetClassificationInput = {
      launchReady: true,
      pendingOperationId: null,
      selectedKeyId: null,
      selectedLoopClipIds: [],
      currentAppFrame: 4,
      capacity: 12,
      records,
      loopClips: [group],
      physicalCells: generatedCells,
      frameResolution: { kind: 'linked-generated' } as never,
      incomingInterpolationBreakKeyIds: [],
    };
    const target = classifyRotoScissorTarget(classificationInput);
    expect(target).toEqual({ kind: 'group-or-linked', ownership: 'group', appFrame: 4 });
    expect(mapRotoScissorProductReason(target)).toBe('Scissor is unavailable on a Motion or Static Group frame.');
  });

  it('maps every enabled Scissor copy variant through the one mapper family', () => {
    const okTarget: RotoScissorAcceptedTarget = { kind: 'ok', keyId: 'B', appFrame: 3 };
    const generatedOkTarget: RotoScissorAcceptedTarget = { kind: 'generated-ok', keyId: 'k6', appFrame: 4 };
    expect(mapRotoScissorTooltip(okTarget)).toBe('Split the Key Rail before this key.');
    expect(mapRotoScissorTooltip(generatedOkTarget)).toBe('Split the Key Rail at this point.');
    expect(mapRotoScissorAcceptedCopy(okTarget)).toBe('Split Key Rail before frame 3.');
    expect(mapRotoScissorAcceptedCopy(generatedOkTarget)).toBe('Split Key Rail at frame 4.');
  });
});

describe('useRotoTimelineActions Push prepare + locked copy family (43.5-03 Task 1)', () => {
  it('rejects in the same guard order as prepareRotoGroupDrag', () => {
    const noLaunch = createHarness({ launch: null });
    expect(noLaunch.actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    })).toEqual({ ok: false, reason: 'Select a real Roto key before editing the timeline.' });

    const noPorts = createHarness({ omitPhysicalEditPorts: true });
    expect(noPorts.actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    })).toEqual({ ok: false, reason: 'Timeline editing is unavailable.' });

    const inFlight = createHarness({ pendingOperationId: 'op-busy' });
    expect(inFlight.actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    })).toEqual({ ok: false, reason: 'A Roto physical edit is already in flight.' });
  });

  it('rejects a malformed anchor descriptor and a malformed delta before resolution', () => {
    const { actions } = createHarness({ records: [realKeyRecord('A', 0)], capacity: 10 });
    // XOR anchor violated: no anchor.
    expect(actions.physicalActions.prepareRotoPush({ direction: 'right', deltaFrames: 2 }))
      .toEqual({ ok: false, reason: 'The push anchor identity is malformed.' });
    // XOR anchor violated: both anchors.
    expect(actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      anchorLoopId: 'loop-1',
      deltaFrames: 2,
    })).toEqual({ ok: false, reason: 'The push anchor identity is malformed.' });
    // Unbounded anchor keyId.
    expect(actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'x'.repeat(300),
      deltaFrames: 2,
    })).toEqual({ ok: false, reason: 'The push anchor identity is malformed.' });
    // Negative delta.
    expect(actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: -1,
    })).toEqual({ ok: false, reason: 'The push delta is malformed.' });
  });

  it('threads the incoming break collection into a break-aware proposalVersion (Pitfall 3 regression)', () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1), realKeyRecord('C', 10)];
    const base = { records, capacity: 14 };
    const withoutBreaks = createHarness({ ...base });
    const withBreaks = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['B'] });

    const plain = withoutBreaks.actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });
    const broken = withBreaks.actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });

    expect(plain.ok).toBe(true);
    expect(broken.ok).toBe(true);
    if (!plain.ok || !broken.ok) throw new Error('Both push preparations must succeed');
    // Identical physical content except break authority produce different
    // proposalVersions — the break collection reaches the fingerprint (Pitfall 3).
    expect(plain.publication.proposalVersion).not.toBe(broken.publication.proposalVersion);
    // The added break (splitting the A/B rail) does not change the committed
    // mapping, so the version difference is attributable to break authority alone.
    expect(Object.fromEntries(plain.publication.proposal.mapping))
      .toEqual(Object.fromEntries(broken.publication.proposal.mapping));
  });

  it('rejects a zero-delta push with the no-change reason and no publication (D-15)', () => {
    const { actions } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 10)],
      capacity: 14,
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 0,
    });
    expect(preparation).toEqual({ ok: false, reason: 'This move would not change the timeline.' });
  });

  it('prepares a break-aware publication carrying proposal, intent, version, launch tuple, and presentation facts', () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1)];
    const group = lifecycleGroup({
      loopId: 'group-1',
      placementStart: 0,
      sourceKeyIds: Object.freeze(['A', 'B']),
      phaseOrigin: 0,
      originalEndExclusive: 2,
      visibleRanges: Object.freeze([Object.freeze({ start: 0, endExclusive: 2 })]),
    });
    const { actions } = createHarness({ records, loopClips: [group], capacity: 14 });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorLoopId: 'group-1',
      deltaFrames: 2,
    });

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Single-Group push must prepare');
    const pub = preparation.publication;
    expect(pub.proposal.status.operationKind).toBe('push-rails');
    expect(pub.proposal.status.changed).toBe(true);
    expect(pub.intent).toEqual({ kind: 'push-rails', direction: 'right', anchorLoopId: 'group-1', deltaFrames: 2 });
    expect(pub.expectedLaunch).toEqual({ operationId: 'op-1', layerId: 'layer-1' });
    expect(typeof pub.proposalVersion).toBe('string');
    expect(pub.proposalVersion.length).toBeGreaterThan(0);
    // The clamped +2 delta commits (preview-is-the-commit, D-14).
    expect(Object.fromEntries(pub.proposal.mapping)).toEqual({ A: 2, B: 3 });
    // Presentation facts: one moved Rail, clamped +2, moved set [0,2) → [2,4), gap [0,1].
    expect(pub.movedRailCount).toBe(1);
    expect(pub.clampedDeltaFrames).toBe(2);
    expect(pub.beforeRange).toEqual({ firstFrame: 0, lastFrame: 1 });
    expect(pub.afterRange).toEqual({ firstFrame: 2, lastFrame: 3 });
    expect(pub.gapInterval).toEqual({ firstFrame: 0, lastFrame: 1 });
    // The opened-gap break is recorded on the moved set's first key (PUSH-03).
    expect(pub.proposal.nextIncomingInterpolationBreakKeyIds).toEqual(['A']);
    // The moved Group clip translates with its lifecycle fields.
    expect(pub.proposal.nextLoopClips?.[0]).toMatchObject({ placementStart: 2, phaseOrigin: 2 });
  });

  it('fails closed with the no-space copy when the moved set is flush at capacity', () => {
    const records: PhysicPaintRotoRealKeyRecord[] = [];
    for (let index = 0; index < 10; index += 1) records.push(realKeyRecord(`a${index}`, index));
    for (let index = 0; index < 10; index += 1) records.push(realKeyRecord(`b${index}`, 30 + index));
    const { actions } = createHarness({ records, capacity: 40 });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'a0',
      deltaFrames: 2,
    });
    expect(preparation).toEqual({
      ok: false,
      reason: 'No empty space in that direction.',
      detail: expect.any(String),
    });
  });

  it('fails closed with the straddle copy when a moved attached Group shares its source with a fixed-side Group (D-16)', () => {
    const records = [realKeyRecord('g0', 20), realKeyRecord('g1', 21)];
    const loopG = lifecycleGroup({
      loopId: 'loop-G',
      placementStart: 20,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      phaseOrigin: 20,
      originalEndExclusive: 28,
      visibleRanges: Object.freeze([Object.freeze({ start: 20, endExclusive: 28 })]),
    });
    const loopD = lifecycleGroup({
      loopId: 'loop-D',
      placementStart: 2,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      mode: 'static',
      phaseOrigin: 2,
      originalEndExclusive: 10,
      visibleRanges: Object.freeze([Object.freeze({ start: 2, endExclusive: 10 })]),
    });
    const { actions } = createHarness({ records, loopClips: [loopD, loopG], capacity: 40 });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorLoopId: 'loop-G',
      deltaFrames: 2,
    });
    expect(preparation).toEqual({
      ok: false,
      reason: 'Can\'t push: a Group in the moved set shares its source with a fixed Group.',
      detail: expect.any(String),
    });
  });

  it('fails closed with the empty-anchor copy when the anchor is not a member of any Rail (D-07/D-17)', () => {
    const { actions } = createHarness({ records: [realKeyRecord('A', 0), realKeyRecord('B', 1)], capacity: 10 });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'nonexistent',
      deltaFrames: 2,
    });
    expect(preparation).toEqual({
      ok: false,
      reason: 'Push is unavailable on an empty frame. Drag from a key or rail.',
      detail: expect.any(String),
    });
  });

  it('maps the entire locked copy family verbatim (D-15/D-16/D-17, UI-SPEC T6)', () => {
    // Live readout, Push Right with gap — UI-SPEC T6 example verbatim.
    expect(mapRotoPushProductReason({
      kind: 'live',
      direction: 'right',
      signedDeltaFrames: 12,
      beforeRange: { firstFrame: 40, lastFrame: 87 },
      afterRange: { firstFrame: 52, lastFrame: 99 },
      gapInterval: { firstFrame: 40, lastFrame: 51 },
    })).toBe('Push Right +12 — frames 40–87 → 52–99, gap 40–51');
    // Live readout, Push Left mirror.
    expect(mapRotoPushProductReason({
      kind: 'live',
      direction: 'left',
      signedDeltaFrames: -12,
      beforeRange: { firstFrame: 52, lastFrame: 99 },
      afterRange: { firstFrame: 40, lastFrame: 87 },
      gapInterval: { firstFrame: 88, lastFrame: 99 },
    })).toBe('Push Left −12 — frames 52–99 → 40–87, gap 88–99');
    // Live readout with no gap: no gap sentence.
    expect(mapRotoPushProductReason({
      kind: 'live',
      direction: 'right',
      signedDeltaFrames: 2,
      beforeRange: { firstFrame: 0, lastFrame: 1 },
      afterRange: { firstFrame: 2, lastFrame: 3 },
      gapInterval: null,
    })).toBe('Push Right +2 — frames 0–1 → 2–3');
    // Accepted plural with gap.
    expect(mapRotoPushProductReason({
      kind: 'accepted',
      direction: 'right',
      movedRailCount: 2,
      signedDeltaFrames: 2,
      afterRange: { firstFrame: 2, lastFrame: 12 },
      gapInterval: { firstFrame: 0, lastFrame: 1 },
    })).toBe('Pushed 2 Rails right by 2 frames — moved set now frames 2–12. Gap opened at frames 0–1.');
    // Accepted singular without gap.
    expect(mapRotoPushProductReason({
      kind: 'accepted',
      direction: 'right',
      movedRailCount: 1,
      signedDeltaFrames: 2,
      afterRange: { firstFrame: 2, lastFrame: 3 },
      gapInterval: null,
    })).toBe('Pushed 1 Rail right by 2 frames — moved set now frames 2–3.');
    // Accepted plural left mirror with gap.
    expect(mapRotoPushProductReason({
      kind: 'accepted',
      direction: 'left',
      movedRailCount: 2,
      signedDeltaFrames: -2,
      afterRange: { firstFrame: 0, lastFrame: 4 },
      gapInterval: { firstFrame: 5, lastFrame: 6 },
    })).toBe('Pushed 2 Rails left by 2 frames — moved set now frames 0–4. Gap opened at frames 5–6.');
    // Disabled pass-through.
    expect(mapRotoPushProductReason({ kind: 'disabled', reason: 'A Roto physical edit is already in flight.' }))
      .toBe('A Roto physical edit is already in flight.');
    // Straddle verbatim (D-16).
    expect(mapRotoPushProductReason({ kind: 'rejected', failureCode: 'push-source-straddle', failureText: 'x' }))
      .toBe('Can\'t push: a Group in the moved set shares its source with a fixed Group.');
    // Empty anchor verbatim (D-07/D-17).
    expect(mapRotoPushProductReason({ kind: 'rejected', failureCode: 'unknown-operation-identity', failureText: 'y' }))
      .toBe('Push is unavailable on an empty frame. Drag from a key or rail.');
    // No-space delegates to the Group mapper — one literal source (43.4 precedent).
    expect(mapRotoPushProductReason({ kind: 'rejected', failureCode: 'no-free-space-in-direction', failureText: 'z' }))
      .toBe('No empty space in that direction.');
  });

  it('prepares a Push Left publication whose presentation facts feed the locked mirror copy', () => {
    // The break on D splits D into its own Key Rail; [A,B,C] stays one Rail.
    // Under the 43.5-05 suffix set, anchoring C moves BOTH rails (everything at
    ///after C's start) — [A,B,C] and [D] translate left by 2.
    const records = [
      realKeyRecord('A', 2),
      realKeyRecord('B', 3),
      realKeyRecord('C', 6),
      realKeyRecord('D', 10),
    ];
    const { actions } = createHarness({
      records,
      capacity: 14,
      incomingInterpolationBreakKeyIds: ['D'],
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'left',
      anchorKeyId: 'C',
      deltaFrames: 2,
    });

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push Left must prepare');
    const pub = preparation.publication;
    expect(Object.fromEntries(pub.proposal.mapping)).toEqual({ A: 0, B: 1, C: 4, D: 8 });
    expect(pub.movedRailCount).toBe(2);
    expect(pub.clampedDeltaFrames).toBe(-2);
    expect(pub.beforeRange).toEqual({ firstFrame: 2, lastFrame: 10 });
    expect(pub.afterRange).toEqual({ firstFrame: 0, lastFrame: 8 });
    expect(pub.gapInterval).toEqual({ firstFrame: 9, lastFrame: 10 });
    // D is now a moved key, so its break travels with it (43.4 D-19).
    expect(pub.proposal.nextIncomingInterpolationBreakKeyIds).toEqual(['D']);
    // The mapped accepted copy from the retained facts.
    expect(mapRotoPushProductReason({
      kind: 'accepted',
      direction: pub.intent.direction,
      movedRailCount: pub.movedRailCount,
      signedDeltaFrames: pub.clampedDeltaFrames,
      afterRange: pub.afterRange,
      gapInterval: pub.gapInterval,
    })).toBe('Pushed 2 Rails left by 2 frames — moved set now frames 0–8. Gap opened at frames 9–10.');
  });
});

describe('useRotoTimelineActions Push commit + stale authority (43.5-03 Task 2)', () => {
  it('commits the exact retained push-rails publication once and publishes accepted copy from the continuation', async () => {
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 1)],
      capacity: 14,
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push must prepare');

    const accepted = await actions.physicalActions.commitRotoPush(preparation.publication);

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: unknown;
      expectedLaunch: unknown;
      operationKind: string;
      intent: unknown;
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.proposal).toBe(preparation.publication.proposal);
    expect(dispatched.expectedLaunch).toBe(preparation.publication.expectedLaunch);
    expect(dispatched.operationKind).toBe('push-rails');
    expect(dispatched.intent).toBe(preparation.publication.intent);
    expect(dispatched.selectedKeyId).toBe(preparation.publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(preparation.publication.proposal.selectedAppFrame);
    // Accepted copy publishes from the .then continuation — never runPhysicalAction.
    expect(publishStatus).toHaveBeenCalledWith(
      'Pushed 1 Rail right by 2 frames — moved set now frames 2–3. Gap opened at frames 0–1.',
    );
  });

  it('rejects a mismatched or empty-launch publication without dispatching (wrapper coherence)', async () => {
    const { actions, executePhysicalEdit } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 1)],
      capacity: 14,
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push must prepare');
    const publication = preparation.publication;

    const kindMismatch = {
      ...publication,
      proposal: {
        ...publication.proposal,
        status: { ...publication.proposal.status, operationKind: 'move-group' as const },
      },
    };
    expect(await actions.physicalActions.commitRotoPush(kindMismatch)).toBe(false);

    const intentMismatch = {
      ...publication,
      intent: { ...publication.intent, kind: 'move-group' as const },
    } as unknown as import('./useRotoTimelineActions').RotoPushPublication;
    expect(await actions.physicalActions.commitRotoPush(intentMismatch)).toBe(false);

    const emptyLaunch = { ...publication, expectedLaunch: { operationId: '', layerId: '' } };
    expect(await actions.physicalActions.commitRotoPush(emptyLaunch)).toBe(false);

    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('rejects a stale break-aware proposal version with zero mutation (T-43.5-01)', async () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1)];
    const breaks = ['B'];
    const { actions, executePhysicalEdit } = createHarness({
      records,
      capacity: 14,
      getIncomingInterpolationBreakKeyIds: () => breaks,
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push must prepare');

    // A concurrent Scissor edit changes ONLY the break collection after prepare.
    breaks.push('A');

    expect(await actions.physicalActions.commitRotoPush(preparation.publication)).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(breaks).toEqual(['B', 'A']);
  });

  it('rejects a stale structural authority with zero mutation (concurrent key edit)', async () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1)];
    const { actions, executePhysicalEdit } = createHarness({ records, capacity: 14 });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: 'A',
      deltaFrames: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push must prepare');

    records.push(realKeyRecord('new-authority', 12));

    expect(await actions.physicalActions.commitRotoPush(preparation.publication)).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions batch Move prepare + locked copy family (43.6-03 Task 2)', () => {
  it('rejects in the same guard order as prepareRotoPush', () => {
    const noLaunch = createHarness({ launch: null });
    expect(noLaunch.actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12)],
      delta: 2,
    })).toEqual({ ok: false, reason: 'Select a real Roto key before editing the timeline.' });

    const noPorts = createHarness({ omitPhysicalEditPorts: true });
    expect(noPorts.actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12)],
      delta: 2,
    })).toEqual({ ok: false, reason: 'Timeline editing is unavailable.' });

    const inFlight = createHarness({ pendingOperationId: 'op-busy' });
    expect(inFlight.actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12)],
      delta: 2,
    })).toEqual({ ok: false, reason: 'A Roto physical edit is already in flight.' });
  });

  it('rejects a malformed members descriptor and a malformed delta before resolution', () => {
    const { actions } = createHarness({ records: [realKeyRecord('A', 0), realKeyRecord('B', 1)], capacity: 10 });
    // Empty members array.
    expect(actions.physicalActions.prepareRailSetMove({ members: [], delta: 2 }))
      .toEqual({ ok: false, reason: 'The rail set move members are malformed.' });
    // Key Rail member with an empty keyIds array.
    expect(actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: [] }],
      delta: 2,
    })).toEqual({ ok: false, reason: 'The rail set move members are malformed.' });
    // Unbounded loopId.
    expect(actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'loop', loopId: 'x'.repeat(300) }],
      delta: 2,
    })).toEqual({ ok: false, reason: 'The rail set move members are malformed.' });
    // Non-integer delta.
    expect(actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12)],
      delta: 1.5,
    })).toEqual({ ok: false, reason: 'The rail set move delta is malformed.' });
  });

  it('threads the incoming break collection into a break-aware proposalVersion (Pitfall 3 regression)', () => {
    // Group-owned keys g0/g1 split the derived segments without any break; a
    // break on a group-owned key reaches the fingerprint without splitting
    // (deriveKeyRailSegments skips group-owned keys before the break check).
    const records = [
      realKeyRecord('A', 0), realKeyRecord('B', 1), realKeyRecord('C', 10), realKeyRecord('D', 11),
      realKeyRecord('g0', 20), realKeyRecord('g1', 21),
    ];
    const loopG = lifecycleGroup({
      loopId: 'loop-G',
      placementStart: 20,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      phaseOrigin: 20,
      originalEndExclusive: 28,
      visibleRanges: Object.freeze([Object.freeze({ start: 20, endExclusive: 28 })]),
    });
    const base = { records, loopClips: [loopG], capacity: 30 };
    const withoutBreaks = createHarness({ ...base });
    const withBreaks = createHarness({ ...base, incomingInterpolationBreakKeyIds: ['g0'] });

    const plain = withoutBreaks.actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A', 'B', 'C', 'D'] }],
      delta: 2,
    });
    const broken = withBreaks.actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A', 'B', 'C', 'D'] }],
      delta: 2,
    });

    expect(plain.ok).toBe(true);
    expect(broken.ok).toBe(true);
    if (!plain.ok || !broken.ok) throw new Error('Both move preparations must succeed');
    // Identical physical content except break authority produce different
    // proposalVersions — the break collection reaches the fingerprint (Pitfall 3).
    expect(plain.publication.proposalVersion).not.toBe(broken.publication.proposalVersion);
    // The added break on a group-owned key does not change the committed
    // mapping, so the version difference is attributable to break authority alone.
    expect(Object.fromEntries(plain.publication.proposal.mapping))
      .toEqual(Object.fromEntries(broken.publication.proposal.mapping));
  });

  it('rejects a zero-delta move with the no-change reason and no publication (D-13)', () => {
    const { actions } = createHarness({
      records: [realKeyRecord('A', 0), realKeyRecord('B', 10)],
      capacity: 14,
      // The break on B splits the derived segments into [A] and [B] so the
      // single-key member {A,[A]} matches exactly one segment.
      incomingInterpolationBreakKeyIds: ['B'],
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A'] }],
      delta: 0,
    });
    expect(preparation).toEqual({ ok: false, reason: 'This move would not change the timeline.' });
  });

  it('prepares a break-aware publication carrying proposal, intent, version, launch tuple, and presentation facts', () => {
    // A [12,24), B [24,40), C [40,89): three flush Key Rails split by the
    // breaks on b0 and c0 (deriveKeyRailSegments never splits on gaps).
    const records = [
      ...keyRailRecords('a', 12, 12),
      ...keyRailRecords('b', 24, 16),
      ...keyRailRecords('c', 40, 49),
    ];
    const { actions } = createHarness({
      records,
      capacity: 120,
      incomingInterpolationBreakKeyIds: ['b0', 'c0'],
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12), keyRailMember('b', 16), keyRailMember('c', 49)],
      delta: 12,
    });

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Three-rail move must prepare');
    const pub = preparation.publication;
    expect(pub.proposal.status.operationKind).toBe('move-rails');
    expect(pub.proposal.status.changed).toBe(true);
    expect(pub.intent).toEqual({
      kind: 'move-rails',
      members: [keyRailMember('a', 12), keyRailMember('b', 16), keyRailMember('c', 49)],
      delta: 12,
    });
    expect(pub.expectedLaunch).toEqual({ operationId: 'op-1', layerId: 'layer-1' });
    expect(typeof pub.proposalVersion).toBe('string');
    expect(pub.proposalVersion.length).toBeGreaterThan(0);
    // The clamped +12 delta commits (preview-is-the-commit, D-17).
    expect(Object.fromEntries(pub.proposal.mapping)).toMatchObject({
      a0: 24, a11: 35, b0: 36, b15: 51, c0: 52, c48: 100,
    });
    // Presentation facts: three moved Rails, clamped +12, set [12,89) → [24,100), gap [12,24).
    expect(pub.movedRailCount).toBe(3);
    expect(pub.clampedDeltaFrames).toBe(12);
    expect(pub.beforeRange).toEqual({ firstFrame: 12, lastFrame: 88 });
    expect(pub.afterRange).toEqual({ firstFrame: 24, lastFrame: 100 });
    expect(pub.gapIntervals).toEqual([{ start: 12, end: 24 }]);
    // Internal breaks travel with moved key identity (D-11).
    expect(pub.proposal.nextIncomingInterpolationBreakKeyIds).toEqual(['b0', 'c0']);
  });

  it('prepares a leftward publication whose presentation facts feed the locked mirror copy', () => {
    const records = [
      ...keyRailRecords('a', 12, 12),
      ...keyRailRecords('b', 24, 16),
      ...keyRailRecords('c', 40, 49),
    ];
    const { actions } = createHarness({
      records,
      capacity: 120,
      incomingInterpolationBreakKeyIds: ['b0', 'c0'],
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12), keyRailMember('b', 16), keyRailMember('c', 49)],
      delta: -12,
    });

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Leftward move must prepare');
    const pub = preparation.publication;
    expect(Object.fromEntries(pub.proposal.mapping)).toMatchObject({
      a0: 0, a11: 11, b0: 12, b15: 27, c0: 28, c48: 76,
    });
    expect(pub.movedRailCount).toBe(3);
    expect(pub.clampedDeltaFrames).toBe(-12);
    expect(pub.beforeRange).toEqual({ firstFrame: 12, lastFrame: 88 });
    expect(pub.afterRange).toEqual({ firstFrame: 0, lastFrame: 76 });
    expect(pub.gapIntervals).toEqual([{ start: 77, end: 89 }]);
    // The mapped accepted copy from the retained facts.
    expect(mapRotoRailSetMoveProductReason({
      kind: 'accepted',
      movedRailCount: pub.movedRailCount,
      signedDeltaFrames: pub.clampedDeltaFrames,
      afterRange: pub.afterRange,
      gapIntervals: pub.gapIntervals,
    })).toBe('Moved 3 Rails by 12 frames — set now frames 0–76. Gap left at frames 77–88.');
  });

  it('prepares a duplicated-placement-only publication with no gap intervals (D-11)', () => {
    const records = [realKeyRecord('g0', 20), realKeyRecord('g1', 21)];
    // 58-09 (G-01): both stored ends span four 2-frame source cycles, so the
    // intent behind them is repeat 4, not the fixture helper's repeat 2.
    const loopG = lifecycleGroup({
      loopId: 'loop-G',
      placementStart: 20,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      repeat: 4,
      phaseOrigin: 20,
      originalEndExclusive: 28,
      visibleRanges: Object.freeze([Object.freeze({ start: 20, endExclusive: 28 })]),
    });
    const loopD = lifecycleGroup({
      loopId: 'loop-D',
      placementStart: 2,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      repeat: 4,
      mode: 'static',
      phaseOrigin: 2,
      originalEndExclusive: 10,
      visibleRanges: Object.freeze([Object.freeze({ start: 2, endExclusive: 10 })]),
    });
    const { actions } = createHarness({ records, loopClips: [loopD, loopG], capacity: 40 });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'loop', loopId: 'loop-D' }],
      delta: 5,
    });

    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Duplicated placement move must prepare');
    const pub = preparation.publication;
    // No physical keys move; the placement translates by the clamped delta.
    expect(Object.fromEntries(pub.proposal.mapping)).toEqual({ g0: 20, g1: 21 });
    expect(pub.proposal.status.changed).toBe(true);
    expect(pub.movedRailCount).toBe(1);
    expect(pub.clampedDeltaFrames).toBe(5);
    expect(pub.beforeRange).toEqual({ firstFrame: 2, lastFrame: 9 });
    expect(pub.afterRange).toEqual({ firstFrame: 7, lastFrame: 14 });
    // A duplicated placement opens no gap: its source keys stay (D-11).
    expect(pub.gapIntervals).toEqual([]);
    const moved = pub.proposal.nextLoopClips?.find((clip) => clip.loopId === 'loop-D');
    expect(moved?.placementStart).toBe(7);
  });

  it('fails closed with the no-space copy when the set is flush at capacity', () => {
    const { actions } = createHarness({
      records: keyRailRecords('k', 0, 10),
      capacity: 10,
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('k', 10)],
      delta: 2,
    });
    expect(preparation).toEqual({
      ok: false,
      reason: 'No empty space in that direction.',
      detail: expect.any(String),
    });
  });

  it('fails closed with the straddle copy when a selected Group shares its source with an unselected Group (D-10)', () => {
    const records = [realKeyRecord('g0', 20), realKeyRecord('g1', 21)];
    const loopG = lifecycleGroup({
      loopId: 'loop-G',
      placementStart: 20,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      phaseOrigin: 20,
      originalEndExclusive: 28,
      visibleRanges: Object.freeze([Object.freeze({ start: 20, endExclusive: 28 })]),
    });
    const loopD = lifecycleGroup({
      loopId: 'loop-D',
      placementStart: 2,
      sourceKeyIds: Object.freeze(['g0', 'g1']),
      mode: 'static',
      phaseOrigin: 2,
      originalEndExclusive: 10,
      visibleRanges: Object.freeze([Object.freeze({ start: 2, endExclusive: 10 })]),
    });
    const { actions } = createHarness({ records, loopClips: [loopD, loopG], capacity: 40 });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'loop', loopId: 'loop-G' }],
      delta: 5,
    });
    expect(preparation).toEqual({
      ok: false,
      reason: 'Can\'t move the selected Rails: a selected Group shares its source with an unselected Group.',
      detail: expect.any(String),
    });
  });

  it('maps the entire locked copy family verbatim (D-09/D-10/D-12, UI-SPEC M3/M6)', () => {
    // Live readout, rightward with gap — UI-SPEC M3 example shape.
    expect(mapRotoRailSetMoveProductReason({
      kind: 'live',
      signedDeltaFrames: 12,
      beforeRange: { firstFrame: 12, lastFrame: 88 },
      afterRange: { firstFrame: 24, lastFrame: 100 },
      gapIntervals: [{ start: 12, end: 24 }],
    })).toBe('Move Rails +12 — set frames 12–88 → 24–100, gap 12–23');
    // Live readout, leftward mirror (U+2212 MINUS SIGN).
    expect(mapRotoRailSetMoveProductReason({
      kind: 'live',
      signedDeltaFrames: -8,
      beforeRange: { firstFrame: 8, lastFrame: 17 },
      afterRange: { firstFrame: 0, lastFrame: 9 },
      gapIntervals: [{ start: 8, end: 16 }],
    })).toBe('Move Rails −8 — set frames 8–17 → 0–9, gap 8–15');
    // Live readout with no gap: no gap sentence.
    expect(mapRotoRailSetMoveProductReason({
      kind: 'live',
      signedDeltaFrames: 5,
      beforeRange: { firstFrame: 2, lastFrame: 9 },
      afterRange: { firstFrame: 7, lastFrame: 14 },
      gapIntervals: [],
    })).toBe('Move Rails +5 — set frames 2–9 → 7–14');
    // Accepted plural with gap.
    expect(mapRotoRailSetMoveProductReason({
      kind: 'accepted',
      movedRailCount: 3,
      signedDeltaFrames: 12,
      afterRange: { firstFrame: 24, lastFrame: 100 },
      gapIntervals: [{ start: 12, end: 24 }],
    })).toBe('Moved 3 Rails by 12 frames — set now frames 24–100. Gap left at frames 12–23.');
    // Accepted singular with gap.
    expect(mapRotoRailSetMoveProductReason({
      kind: 'accepted',
      movedRailCount: 1,
      signedDeltaFrames: 8,
      afterRange: { firstFrame: 8, lastFrame: 17 },
      gapIntervals: [{ start: 0, end: 8 }],
    })).toBe('Moved 1 Rail by 8 frames — set now frames 8–17. Gap left at frames 0–7.');
    // Accepted without gap (duplicated-placement-only set opens no gap).
    expect(mapRotoRailSetMoveProductReason({
      kind: 'accepted',
      movedRailCount: 1,
      signedDeltaFrames: 5,
      afterRange: { firstFrame: 7, lastFrame: 14 },
      gapIntervals: [],
    })).toBe('Moved 1 Rail by 5 frames — set now frames 7–14.');
    // Disabled pass-through.
    expect(mapRotoRailSetMoveProductReason({ kind: 'disabled', reason: 'A Roto physical edit is already in flight.' }))
      .toBe('A Roto physical edit is already in flight.');
    // Straddle verbatim (D-10).
    expect(mapRotoRailSetMoveProductReason({ kind: 'rejected', failureCode: 'move-rails-source-straddle', failureText: 'x' }))
      .toBe('Can\'t move the selected Rails: a selected Group shares its source with an unselected Group.');
    // No-space delegates to the Group mapper — one literal source (43.4 precedent).
    expect(mapRotoRailSetMoveProductReason({ kind: 'rejected', failureCode: 'no-free-space-in-direction', failureText: 'z' }))
      .toBe('No empty space in that direction.');
  });
});

describe('useRotoTimelineActions batch Move commit + stale authority (43.6-03 Task 2)', () => {
  it('commits the exact retained move-rails publication once and publishes accepted copy from the continuation', async () => {
    const records = [
      ...keyRailRecords('a', 12, 12),
      ...keyRailRecords('b', 24, 16),
      ...keyRailRecords('c', 40, 49),
    ];
    const { actions, executePhysicalEdit, publishStatus } = createHarness({
      records,
      capacity: 120,
      incomingInterpolationBreakKeyIds: ['b0', 'c0'],
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12), keyRailMember('b', 16), keyRailMember('c', 49)],
      delta: 12,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Three-rail move must prepare');

    const accepted = await actions.physicalActions.commitRailSetMove(preparation.publication);

    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
    const dispatched = executePhysicalEdit.mock.calls[0][0] as unknown as {
      proposal: unknown;
      expectedLaunch: unknown;
      operationKind: string;
      intent: unknown;
      selectedKeyId: string | null;
      selectedAppFrame: number | null;
    };
    expect(dispatched.proposal).toBe(preparation.publication.proposal);
    expect(dispatched.expectedLaunch).toBe(preparation.publication.expectedLaunch);
    expect(dispatched.operationKind).toBe('move-rails');
    expect(dispatched.intent).toBe(preparation.publication.intent);
    expect(dispatched.selectedKeyId).toBe(preparation.publication.proposal.selectedKeyId);
    expect(dispatched.selectedAppFrame).toBe(preparation.publication.proposal.selectedAppFrame);
    // Accepted copy publishes from the .then continuation — never runPhysicalAction.
    expect(publishStatus).toHaveBeenCalledWith(
      'Moved 3 Rails by 12 frames — set now frames 24–100. Gap left at frames 12–23.',
    );
  });

  it('rejects a mismatched or empty-launch publication without dispatching (wrapper coherence)', async () => {
    const records = [
      ...keyRailRecords('a', 12, 12),
      ...keyRailRecords('b', 24, 16),
      ...keyRailRecords('c', 40, 49),
    ];
    const { actions, executePhysicalEdit } = createHarness({
      records,
      capacity: 120,
      incomingInterpolationBreakKeyIds: ['b0', 'c0'],
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [keyRailMember('a', 12), keyRailMember('b', 16), keyRailMember('c', 49)],
      delta: 12,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Three-rail move must prepare');
    const publication = preparation.publication;

    const kindMismatch = {
      ...publication,
      proposal: {
        ...publication.proposal,
        status: { ...publication.proposal.status, operationKind: 'move-group' as const },
      },
    };
    expect(await actions.physicalActions.commitRailSetMove(kindMismatch)).toBe(false);

    const intentMismatch = {
      ...publication,
      intent: { ...publication.intent, kind: 'move-group' as const },
    } as unknown as import('./useRotoTimelineActions').RotoRailSetMovePublication;
    expect(await actions.physicalActions.commitRailSetMove(intentMismatch)).toBe(false);

    const emptyLaunch = { ...publication, expectedLaunch: { operationId: '', layerId: '' } };
    expect(await actions.physicalActions.commitRailSetMove(emptyLaunch)).toBe(false);

    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('rejects a stale break-aware proposal version with zero mutation (T-43.6-02)', async () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1), realKeyRecord('C', 10), realKeyRecord('D', 11)];
    // The break on C splits the derived segments into [A,B] and [C,D] so the
    // member {A,[A,B]} matches exactly one segment.
    const breaks = ['C'];
    const { actions, executePhysicalEdit } = createHarness({
      records,
      capacity: 14,
      getIncomingInterpolationBreakKeyIds: () => breaks,
    });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A', 'B'] }],
      delta: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Move must prepare');

    // A concurrent Scissor edit changes ONLY the break collection after prepare.
    breaks.push('A');

    expect(await actions.physicalActions.commitRailSetMove(preparation.publication)).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
    expect(breaks).toEqual(['C', 'A']);
  });

  it('rejects a stale structural authority with zero mutation (concurrent key edit)', async () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1)];
    const { actions, executePhysicalEdit } = createHarness({ records, capacity: 14 });
    const preparation = actions.physicalActions.prepareRailSetMove({
      members: [{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A', 'B'] }],
      delta: 2,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Move must prepare');

    records.push(realKeyRecord('new-authority', 12));

    expect(await actions.physicalActions.commitRailSetMove(preparation.publication)).toBe(false);
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('useRotoTimelineActions Push from cell anchors (43.5-05 smoke RED)', () => {
  it('commits a Push Left from a generated-frame cell anchor through the real pipeline', async () => {
    // A@2, B@5: generated in-between frames 3-4. Frame 3 is a NON-EMPTY cell
    // (generated) that must resolve to its containing Key Rail's first key (A).
    const records = [realKeyRecord('A', 2), realKeyRecord('B', 5)];
    const { actions, executePhysicalEdit } = createHarness({ records, capacity: 10 });
    const anchor = resolvePhysicPaintPushAnchor(3, {
      keyIdByAppFrame: new Map([[2, 'A'], [5, 'B']]),
      loopIdByAppFrame: new Map(),
      keyRailSegments: [{ firstKeyId: 'A', keyIds: ['A', 'B'], firstKeyFrame: 2, lastKeyFrame: 5 }],
    });
    expect(anchor).toEqual({ kind: 'key', id: 'A' });

    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'left',
      anchorKeyId: anchor!.id,
      deltaFrames: 1,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push Left from generated cell must prepare');
    const accepted = await actions.physicalActions.commitRotoPush(preparation.publication);
    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
  });

  it('commits a Push Right from a Key Rail member anchor through the real pipeline', async () => {
    const records = [realKeyRecord('A', 0), realKeyRecord('B', 1), realKeyRecord('C', 2)];
    const { actions, executePhysicalEdit } = createHarness({ records, capacity: 10 });
    const anchor = resolvePhysicPaintPushAnchor(1, {
      keyIdByAppFrame: new Map([[0, 'A'], [1, 'B'], [2, 'C']]),
      loopIdByAppFrame: new Map(),
      keyRailSegments: [{ firstKeyId: 'A', keyIds: ['A', 'B', 'C'], firstKeyFrame: 0, lastKeyFrame: 2 }],
    });
    expect(anchor).toEqual({ kind: 'key', id: 'B' });

    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'right',
      anchorKeyId: anchor!.id,
      deltaFrames: 1,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push Right from Key Rail member must prepare');
    const accepted = await actions.physicalActions.commitRotoPush(preparation.publication);
    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
  });

  it('commits a Push Left with empty space at frame 0 through the real pipeline (discrimination case B)', async () => {
    // A [5,15), B [20,30), C [40,50): the suffix set (B + C) has room to move
    // left, clamped at A's end (15). Push Left 5 must prepare and commit —
    // proving the left clamp scans the correct direction and the negative delta
    // sign survives prepare.
    const records = [
      realKeyRecord('a0', 5), realKeyRecord('a1', 6), realKeyRecord('a2', 7), realKeyRecord('a3', 8),
      realKeyRecord('a4', 9), realKeyRecord('a5', 10), realKeyRecord('a6', 11), realKeyRecord('a7', 12),
      realKeyRecord('a8', 13), realKeyRecord('a9', 14),
      realKeyRecord('b0', 20), realKeyRecord('b1', 21), realKeyRecord('b2', 22), realKeyRecord('b3', 23),
      realKeyRecord('b4', 24), realKeyRecord('b5', 25), realKeyRecord('b6', 26), realKeyRecord('b7', 27),
      realKeyRecord('b8', 28), realKeyRecord('b9', 29),
      realKeyRecord('c0', 40), realKeyRecord('c1', 41), realKeyRecord('c2', 42), realKeyRecord('c3', 43),
      realKeyRecord('c4', 44), realKeyRecord('c5', 45), realKeyRecord('c6', 46), realKeyRecord('c7', 47),
      realKeyRecord('c8', 48), realKeyRecord('c9', 49),
    ];
    const { actions, executePhysicalEdit } = createHarness({
      records,
      capacity: 60,
      getIncomingInterpolationBreakKeyIds: () => ['b0', 'c0'],
    });
    const preparation = actions.physicalActions.prepareRotoPush({
      direction: 'left',
      anchorKeyId: 'b0',
      deltaFrames: 5,
    });
    expect(preparation.ok).toBe(true);
    if (!preparation.ok) throw new Error('Push Left with empty frame 0 must prepare');
    const accepted = await actions.physicalActions.commitRotoPush(preparation.publication);
    expect(accepted).toBe(true);
    expect(executePhysicalEdit).toHaveBeenCalledTimes(1);
  });
});

describe('useRotoTimelineActions set-copy mapper family (43.6-01 Task 3, D-27)', () => {
  const keyRail = (firstFrame: number, effectiveEndExclusive: number) => ({
    kind: 'key-rail' as const,
    firstFrame,
    effectiveEndExclusive,
  });
  const motionLoop = (firstFrame: number, effectiveEndExclusive: number) => ({
    kind: 'loop' as const,
    firstFrame,
    effectiveEndExclusive,
    mode: 'progressive' as const,
  });
  const staticLoop = (firstFrame: number, effectiveEndExclusive: number) => ({
    kind: 'loop' as const,
    firstFrame,
    effectiveEndExclusive,
    mode: 'static' as const,
  });
  const standardLoop = (firstFrame: number, effectiveEndExclusive: number) => ({
    kind: 'loop' as const,
    firstFrame,
    effectiveEndExclusive,
    mode: 'static' as const,
    railKind: 'standard' as const,
  });

  it('produces the locked homogeneous copy with the type name and en-dash range', () => {
    expect(buildRailSetCopy([
      keyRail(12, 20),
      keyRail(30, 41),
    ])).toBe('2 Key Rails selected — frames 12–40.');
  });

  it('produces the locked mixed copy with the type breakdown in first-frame order', () => {
    expect(buildRailSetCopy([
      motionLoop(12, 40),
      keyRail(50, 70),
      keyRail(75, 89),
    ])).toBe('3 Rails selected — frames 12–88 (1 Motion, 2 Key).');
  });

  it('produces the locked set-of-one copy without a type breakdown', () => {
    expect(buildRailSetCopy([
      staticLoop(12, 41),
    ])).toBe('1 Rail selected — frames 12–40.');
  });

  it('produces no copy for the empty set', () => {
    expect(buildRailSetCopy([])).toBeNull();
  });

  it('names homogeneous Motion and Static loop sets by their rail type', () => {
    expect(buildRailSetCopy([
      motionLoop(12, 20),
      motionLoop(30, 41),
    ])).toBe('2 Motion Rails selected — frames 12–40.');
    expect(buildRailSetCopy([
      staticLoop(12, 20),
      staticLoop(30, 41),
    ])).toBe('2 Static Rails selected — frames 12–40.');
  });

  it('names a merged Standard rail by its classification, never its stored mode (261031-vbo)', () => {
    expect(buildRailSetCopy([
      standardLoop(12, 20),
      standardLoop(30, 41),
    ])).toBe('2 Standard Rails selected — frames 12–40.');
    expect(buildRailSetCopy([
      standardLoop(12, 40),
      keyRail(50, 70),
      keyRail(75, 89),
    ])).toBe('3 Rails selected — frames 12–88 (1 Standard, 2 Key).');
  });

  it('derives the inclusive frame range from canonical half-open intervals', () => {
    // A = first member first frame; B = last member effective end minus 1.
    expect(buildRailSetCopy([
      keyRail(4, 9),
      keyRail(12, 17),
    ])).toBe('2 Key Rails selected — frames 4–16.');
  });

  it('uses correct singular/plural type terms in the mixed breakdown', () => {
    expect(buildRailSetCopy([
      staticLoop(12, 40),
      keyRail(50, 70),
      keyRail(75, 89),
    ])).toBe('3 Rails selected — frames 12–88 (1 Static, 2 Key).');
    expect(buildRailSetCopy([
      motionLoop(12, 40),
      staticLoop(50, 70),
      keyRail(75, 89),
    ])).toBe('3 Rails selected — frames 12–88 (1 Motion, 1 Static, 1 Key).');
  });

  it('builds the M1 tooltip set sentences with the anchor prefix', () => {
    expect(buildRailSetTooltipSentence(3, false)).toBe(' One of 3 selected Rails — drag moves the set, Delete removes the set.');
    expect(buildRailSetTooltipSentence(3, true)).toBe(' Range anchor. One of 3 selected Rails — drag moves the set, Delete removes the set.');
    expect(buildRailSetTooltipSentence(0, false)).toBeNull();
  });
});

describe('useRotoTimelineActions rail-set Copy/Paste/Duplicate (quick 260820-bjw)', () => {
  const setRecords = [
    realKeyRecord('k0', 0), realKeyRecord('k2', 2),
    realKeyRecord('k6', 6), realKeyRecord('k8', 8),
  ];
  const setMembers: readonly RailSetIdentity[] = [
    { kind: 'key-rail', firstKeyId: 'k0' },
    { kind: 'key-rail', firstKeyId: 'k6' },
  ];

  it('RED: copyRailSet builds the frozen set payload and stores it on the rail-set clipboard', async () => {
    const railClipboard = signal<RotoRailSetCopyPayload | null>(null);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      getRailSetClipboard: () => railClipboard.value,
      setRailSetClipboard: (payload) => { railClipboard.value = payload; },
    });

    expect(await harness.actions.physicalActions.copyRailSet()).toBe(true);
    expect(railClipboard.value).not.toBeNull();
    expect(railClipboard.value?.anchorAppFrame).toBe(0);
    expect(railClipboard.value?.members).toHaveLength(2);
    const keyRailA = railClipboard.value!.members[0];
    const keyRailB = railClipboard.value!.members[1];
    if (keyRailA.kind !== 'key-rail' || keyRailB.kind !== 'key-rail') throw new Error('expected key-rail members');
    expect(keyRailA.entries.map((entry) => entry.sourceAppFrame)).toEqual([0, 2]);
    expect(keyRailB.entries.map((entry) => entry.sourceAppFrame)).toEqual([6, 8]);
    expect(keyRailB.firstKeyOwnsIncomingBreak).toBe(true);
    expect(harness.publishStatus).toHaveBeenCalled();
  });

  it('RED: pasteRailSet dispatches through executeRailSetPaste with placementMode paste at the cursor frame', async () => {
    const executeRailSetPaste = vi.fn(async () => true);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 10,
      capacity: 100,
      executeRailSetPaste,
      railSetClipboard: Object.freeze({
        anchorAppFrame: 0,
        // '' = legacy payload with no track context (46-03).
        sourceTrackId: '',
        // 59-15 Gate B: these fixtures carry no rail motion.
        railMotions: Object.freeze([]),
        members: Object.freeze([]),
      }) as RotoRailSetCopyPayload,
    });

    expect(await harness.actions.physicalActions.pasteRailSet()).toBe(true);
    expect(executeRailSetPaste).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'paste',
      placementMode: 'paste',
      destinationAppFrame: 10,
      payload: expect.objectContaining({ anchorAppFrame: 0 }),
    }));
  });

  it('RED: duplicateRailSet builds a FRESH payload from the current members and dispatches with placementMode duplicate and no destination', async () => {
    const executeRailSetPaste = vi.fn(async (_input: unknown) => true);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      capacity: 80,
      executeRailSetPaste,
      // A stale set-A clipboard is PRESENT but must be ignored: Duplicate builds
      // its own payload at click time and never reads the clipboard (UAT-2).
      railSetClipboard: Object.freeze({
        anchorAppFrame: 0,
        // '' = legacy payload with no track context (46-03).
        sourceTrackId: '',
        // 59-15 Gate B: these fixtures carry no rail motion.
        railMotions: Object.freeze([]),
        members: Object.freeze([]),
      }) as RotoRailSetCopyPayload,
    });

    expect(await harness.actions.physicalActions.duplicateRailSet()).toBe(true);
    const call = executeRailSetPaste.mock.calls[0][0] as Readonly<{
      placementMode?: string;
      destinationAppFrame?: number;
      payload?: RotoRailSetCopyPayload;
    }>;
    expect(call).toMatchObject({ operationKind: 'paste', placementMode: 'duplicate' });
    expect(call.destinationAppFrame).toBeUndefined();
    // The payload is built from the CURRENT effective members (k0+k6 = 2 rails),
    // not the stub clipboard payload whose members were empty.
    expect(call.payload?.members).toHaveLength(2);
    expect(call.payload?.anchorAppFrame).toBe(0);
  });

  it('RED (UAT-2): Copying set A to the clipboard never changes what a later Duplicate targets', async () => {
    // A stale 2-rail set-A payload sits on the clipboard.
    const staleSetAClone = Object.freeze({
      anchorAppFrame: 0,
      // '' = legacy payload with no track context (46-03).
      sourceTrackId: '',
      // 59-15 Gate B: this fixture carries no rail motion.
      railMotions: Object.freeze([]),
      members: Object.freeze([
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k0',
          firstKeyFrame: 0,
          firstKeyOwnsIncomingBreak: false,
          entries: Object.freeze([]),
        }),
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k6',
          firstKeyFrame: 6,
          firstKeyOwnsIncomingBreak: true,
          entries: Object.freeze([]),
        }),
      ]),
    }) as RotoRailSetCopyPayload;
    const executeRailSetPaste = vi.fn(async (_input: unknown) => true);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      // Current effective selection is a SINGLE rail B (k6/k8), not set A.
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'k6' }],
      currentAppFrame: 3,
      capacity: 80,
      executeRailSetPaste,
      railSetClipboard: staleSetAClone,
    });

    expect(await harness.actions.physicalActions.duplicateRailSet()).toBe(true);
    const call = executeRailSetPaste.mock.calls[0][0] as Readonly<{ payload?: RotoRailSetCopyPayload }>;
    // Duplicate targets the CURRENT single rail B, never the stale set-A copy.
    expect(call.payload?.members).toHaveLength(1);
    const sole = call.payload?.members[0];
    if (!sole || sole.kind !== 'key-rail') throw new Error('Expected one key-rail member.');
    expect(sole.firstKeyId).toBe('k6');
    expect(sole.entries.map((entry) => entry.sourceAppFrame)).toEqual([6, 8]);
  });

  it('RED (UAT-2): a new selection fully re-targets the next Duplicate', async () => {
    const executeRailSetPaste = vi.fn(async (_input: unknown) => true);
    const options = {
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      capacity: 80,
      executeRailSetPaste,
    };
    const harness = createHarness(options);

    // Duplicate set A (k0 + k6 = 2 rails).
    expect(await harness.actions.physicalActions.duplicateRailSet()).toBe(true);
    const firstCall = executeRailSetPaste.mock.calls[0][0] as Readonly<{ payload?: RotoRailSetCopyPayload }>;
    expect(firstCall.payload?.members).toHaveLength(2);

    // The user re-selects B ONLY; the next Duplicate targets B alone.
    options.railSetMembers = [{ kind: 'key-rail', firstKeyId: 'k6' }];
    expect(await harness.actions.physicalActions.duplicateRailSet()).toBe(true);
    const call = executeRailSetPaste.mock.calls[1][0] as Readonly<{ payload?: RotoRailSetCopyPayload }>;
    expect(call.payload?.members).toHaveLength(1);
    const sole = call.payload?.members[0];
    if (!sole || sole.kind !== 'key-rail') throw new Error('Expected one B-rail member.');
    expect(sole.firstKeyId).toBe('k6');
  });

  it('RED: pasteRailSet maps a rejected execute to the locked Paste-rejected family with zero mutation', async () => {
    const executeRailSetPaste = vi.fn(async () => false);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 10,
      capacity: 80,
      executeRailSetPaste,
      railSetClipboard: Object.freeze({
        anchorAppFrame: 0,
        // '' = legacy payload with no track context (46-03).
        sourceTrackId: '',
        // 59-15 Gate B: these fixtures carry no rail motion.
        railMotions: Object.freeze([]),
        members: Object.freeze([]),
      }) as RotoRailSetCopyPayload,
    });

    expect(await harness.actions.physicalActions.pasteRailSet()).toBe(false);
    expect(executeRailSetPaste).toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalled();
  });
});

describe('59-18 G3/CR-01 rail-set Copy/Duplicate carry rail motion', () => {
  const setRecords = [
    realKeyRecord('k0', 0), realKeyRecord('k2', 2),
    realKeyRecord('k6', 6), realKeyRecord('k8', 8),
  ];
  const setMembers: readonly RailSetIdentity[] = [
    { kind: 'key-rail', firstKeyId: 'k0' },
    { kind: 'key-rail', firstKeyId: 'k6' },
  ];
  // The stored record binds to the copied rail through its anchor (k0 is the
  // segment's firstKeyId); 59-06's assignment is the only permitted lookup.
  const storedMotion: readonly PhysicPaintRotoRailMotionRecord[] = Object.freeze([
    Object.freeze({
      railId: 'rail-a',
      anchorKeyId: 'k0',
      channels: Object.freeze([
        Object.freeze({
          id: 'opacity' as const,
          wiggle: 0,
          wiggleGlobal: true,
          keys: Object.freeze([
            Object.freeze({ frame: 0, value: 0.5, easing: 'hold' as const, wiggle: 0 }),
            Object.freeze({ frame: 2, value: 1, easing: 'ease' as const, wiggle: 0 }),
          ]),
        }),
      ]),
    }),
  ]);

  it('RED: copyRailSet builds a payload whose railMotions carries the copied rail motion', async () => {
    const railClipboard = signal<RotoRailSetCopyPayload | null>(null);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      getRotoRailMotions: () => storedMotion,
      getRailSetClipboard: () => railClipboard.value,
      setRailSetClipboard: (payload) => { railClipboard.value = payload; },
    });

    expect(await harness.actions.physicalActions.copyRailSet()).toBe(true);
    expect(railClipboard.value?.railMotions).toHaveLength(1);
    const copied = railClipboard.value!.railMotions[0];
    expect(copied.railId).toBe('rail-a');
    expect(copied.anchorKeyId).toBe('k0');
    expect(copied.channels).toEqual(storedMotion[0].channels);
    // The member keeps the SOURCE rail id so paste can re-key it (59-15).
    const keyRailA = railClipboard.value!.members[0];
    if (keyRailA.kind !== 'key-rail') throw new Error('expected key-rail member');
    expect(keyRailA.sourceRailId).toBe('rail-a');
    // The motion-free member carries no source rail id.
    const keyRailB = railClipboard.value!.members[1];
    if (keyRailB.kind !== 'key-rail') throw new Error('expected key-rail member');
    expect(keyRailB.sourceRailId).toBeUndefined();
  });

  it('RED: duplicateRailSet carries the same motion on its fresh payload', async () => {
    const executeRailSetPaste = vi.fn(async (_input: unknown) => true);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      capacity: 80,
      executeRailSetPaste,
      getRotoRailMotions: () => storedMotion,
    });

    expect(await harness.actions.physicalActions.duplicateRailSet()).toBe(true);
    const call = executeRailSetPaste.mock.calls[0][0] as Readonly<{ payload?: RotoRailSetCopyPayload }>;
    expect(call.payload?.railMotions).toHaveLength(1);
    expect(call.payload?.railMotions[0].railId).toBe('rail-a');
  });

  it('RED: the copied document revision includes the motion collection it carries', async () => {
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const breakIds = ['k6'];
    const motionFreeRevision = buildPhysicPaintRotoPhysicalRevision(
      setRecords, interpolation, [], breakIds,
    );
    const motionRevision = buildPhysicPaintRotoPhysicalRevision(
      setRecords, interpolation, [], breakIds, [], storedMotion,
    );
    // The motion term really changes the canonical revision ...
    expect(motionRevision).not.toBe(motionFreeRevision);
    // ... and `parsePhysicPaintRotoPhysicalDocument` recomputes the revision
    // from the document content and throws on a mismatch. A builder that parsed
    // the motion but hashed the four-argument revision would fail closed here,
    // so a successful copy with a non-empty payload proves both agree.
    const railClipboard = signal<RotoRailSetCopyPayload | null>(null);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      getRotoRailMotions: () => storedMotion,
      getRailSetClipboard: () => railClipboard.value,
      setRailSetClipboard: (payload) => { railClipboard.value = payload; },
    });
    expect(await harness.actions.physicalActions.copyRailSet()).toBe(true);
    expect(railClipboard.value?.railMotions).toHaveLength(1);
  });

  it('a motion-free copy keeps the shared empty collection and the four-argument revision', async () => {
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const breakIds = ['k6'];
    expect(buildPhysicPaintRotoPhysicalRevision(
      setRecords, interpolation, [], breakIds, [], PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
    )).toBe(buildPhysicPaintRotoPhysicalRevision(setRecords, interpolation, [], breakIds));

    const railClipboard = signal<RotoRailSetCopyPayload | null>(null);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      getRotoRailMotions: () => PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
      getRailSetClipboard: () => railClipboard.value,
      setRailSetClipboard: (payload) => { railClipboard.value = payload; },
    });

    expect(await harness.actions.physicalActions.copyRailSet()).toBe(true);
    expect(railClipboard.value?.railMotions).toHaveLength(0);
  });

  it('the port is optional: a copy without getRotoRailMotions succeeds with the empty collection', async () => {
    const railClipboard = signal<RotoRailSetCopyPayload | null>(null);
    const harness = createHarness({
      records: setRecords,
      incomingInterpolationBreakKeyIds: ['k6'],
      railSetMembers: setMembers,
      currentAppFrame: 3,
      getRailSetClipboard: () => railClipboard.value,
      setRailSetClipboard: (payload) => { railClipboard.value = payload; },
    });

    expect(await harness.actions.physicalActions.copyRailSet()).toBe(true);
    expect(railClipboard.value?.railMotions).toHaveLength(0);
  });
});

describe('Phase 58 G-01 frame-aware Group delete routing', () => {
  // Source S1@10 S2@11 S3@12, repeat 2 => the Group owns [10,16).
  const group = lifecycleGroup({
    loopId: 'group-g01',
    sourceKeyIds: Object.freeze(['S1', 'S2', 'S3']),
    repeat: 2,
    phaseOrigin: 10,
    originalEndExclusive: 16,
    visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 16 })]),
    frameOverrides: Object.freeze([]),
  });
  const groupRecords = [
    realKeyRecord('S1', 10),
    realKeyRecord('S2', 11),
    realKeyRecord('S3', 12),
    realKeyRecord('local-15', 15),
    realKeyRecord('ordinary', 30),
    realKeyRecord('ordinary-2', 31),
  ];
  const base = {
    launchReady: true,
    pendingOperationId: null,
    selectedKeyId: null,
    selectedKeyIds: [] as readonly string[],
    selectedLoopClipIds: [] as readonly string[],
    currentAppFrame: 30,
    capacity: 40,
    records: groupRecords,
    loopClips: [group] as readonly PhysicPaintRotoLoopClip[],
    interpolation: { enabled: false, mode: 'duplicate' as const },
    incomingInterpolationBreakKeyIds: ['ordinary'] as readonly string[],
    physicalCells: [] as readonly PhysicPaintRotoPhysicalCell[],
  };

  it('classifies a selected key at a Group frame even when the cursor moved', () => {
    // 261108-pmc: frame 15 is repeat 1, so the cell is a cycle cell — blocked.
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyId: 'local-15',
      selectedKeyIds: ['local-15'],
    })).toEqual({
      kind: 'cycle-frame',
      groupId: 'group-g01',
      appFrame: 15,
    });
    // A first-cycle source key keeps addressing its own real key: the resolver
    // dissolves the cycle in the same atomic edit.
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyId: 'S2',
      selectedKeyIds: ['S2'],
    })).toEqual({ kind: 'ordinary-key', keyId: 'S2' });
    // A first-cycle generated in-between stays a Group frame delete.
    const gapGroup = lifecycleGroup({
      loopId: 'group-gap-1',
      sourceKeyIds: Object.freeze(['S1', 'S3']),
      repeat: 2,
      phaseOrigin: 10,
      originalEndExclusive: 16,
      visibleRanges: Object.freeze([Object.freeze({ start: 10, endExclusive: 16 })]),
      frameOverrides: Object.freeze([]),
    });
    expect(classifyRotoDeleteTarget({
      ...base,
      currentAppFrame: 11,
      records: [realKeyRecord('S1', 10), realKeyRecord('S3', 12), realKeyRecord('ordinary', 30)],
      loopClips: [gapGroup] as readonly PhysicPaintRotoLoopClip[],
    })).toEqual({
      kind: 'group-frame',
      groupId: 'group-gap-1',
      appFrame: 11,
      mode: 'progressive',
      phaseOrigin: 10,
      onlyOccurrence: false,
    });
  });

  it('returns no-target for a multi-key selection containing a Group-owned frame', () => {
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyIds: ['local-15', 'ordinary'],
    })).toEqual({ kind: 'no-target' });

    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyIds: ['ordinary', 'ordinary-2'],
    })).toEqual({ kind: 'ordinary-key-group', keyIds: ['ordinary', 'ordinary-2'] });
  });

  it('returns no-target for a Key Rail whose member frame is Group-owned', () => {
    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyRail: { firstKeyId: 'local-15', keyIds: ['local-15'] },
    })).toEqual({ kind: 'no-target' });

    expect(classifyRotoDeleteTarget({
      ...base,
      selectedKeyRail: { firstKeyId: 'ordinary', keyIds: ['ordinary', 'ordinary-2'] },
    })).toEqual({
      kind: 'key-rail',
      firstKeyId: 'ordinary',
      keyIds: ['ordinary', 'ordinary-2'],
      firstKeyFrame: 30,
      lastKeyFrame: 31,
    });
  });

  it('returns no-target for a rail set whose member frame is Group-owned', () => {
    expect(classifyRotoDeleteTarget({
      ...base,
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'local-15' }] as readonly RailSetIdentity[],
    })).toEqual({ kind: 'no-target' });

    expect(classifyRotoDeleteTarget({
      ...base,
      railSetMembers: [{ kind: 'key-rail', firstKeyId: 'ordinary' }] as readonly RailSetIdentity[],
    }).kind).toBe('rail-set');
  });
});

/* ------------------------------------------------------------------ */
/* 59-17 (G1/CR-03) — the production add-channel command path          */
/* ------------------------------------------------------------------ */

describe('59-17 addMotionChannel — the host action behind the keyless menu', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'rail-59-17';

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  /**
   * The plan's seeding contract: `replaceRotoPhysicalRailMotions` requires the
   * `_rotoRealKeyRecords` track to exist, so a real key lands first. A single
   * real key yields one Key Rail segment whose firstKeyId is the record anchor.
   */
  function seedRealKeyTrack(): string {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('key-59-17', 0)],
      { enabled: false, mode: 'duplicate' },
      10,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
    // The runtime frame beside the record, exactly like the live paint path.
    physicPaintStore.upsertRealRotoKeyFrame(LAYER, TRACK, 0, {
      frameIndex: 0,
      appFrame: 0,
      bytes: testWebpBytes(btoa('59-17')),
      width: 4,
      height: 4,
    });
    return physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK)[0]!.keyId;
  }

  function seedMotionRail(): string {
    const anchorKeyId = seedRealKeyTrack();
    const seeded = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId,
      channels: [
        { id: 'position-x', keys: [{ frame: 0, value: 0, easing: 'hold', wiggle: 0 }] },
        { id: 'position-y', keys: [{ frame: 0, value: 0, easing: 'hold', wiggle: 0 }] },
      ],
    }]);
    if (!seeded.ok) throw new Error(`motion record seed failed: ${seeded.error}`);
    return anchorKeyId;
  }

  function actionsHarness(anchorKeyId: string) {
    return createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      selectedKeyRail: { firstKeyId: anchorKeyId, keyIds: [anchorKeyId] },
    });
  }

  beforeEach(() => {
    physicPaintStore.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
  });

  it('seeds Scale through the ONE motion setter, once, and publishes the success copy', async () => {
    const anchorKeyId = seedMotionRail();
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    const harness = actionsHarness(anchorKeyId);

    const pending = harness.actions.physicalActions.addMotionChannel('scale');
    // The bundle must declare the action async, never a sync body.
    expect(pending).toBeInstanceOf(Promise);
    expect(await pending).toBe(true);

    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalledWith('Motion channel added.');
    const records = physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK);
    expect(records).toHaveLength(1);
    expect(records[0]!.channels.map((channel) => channel.id)).toEqual([
      'position-x', 'position-y', 'scale',
    ]);
    // Model units: scale is a FACTOR (1 = 100%), seeded at frame 0 with stop-motion.
    expect(records[0]!.channels.find((channel) => channel.id === 'scale')!.keys).toEqual([
      { frame: 0, value: 1, easing: 'stop-motion', wiggle: 0 },
    ]);
  });

  it('refuses a channel the rail already carries with zero writes (MUI-06 visible reason)', async () => {
    const anchorKeyId = seedMotionRail();
    const harness = actionsHarness(anchorKeyId);

    expect(await harness.actions.physicalActions.addMotionChannel('scale')).toBe(true);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    harness.publishStatus.mockClear();

    expect(await harness.actions.physicalActions.addMotionChannel('scale')).toBe(false);
    expect(harness.publishStatus).toHaveBeenCalledWith('This Motion channel is already present.');
    expect(replaceSpy).not.toHaveBeenCalled();
    expect(physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)[0]!.channels).toHaveLength(3);
  });

  it('adds the grouped Position pair in ONE edit through the same door', async () => {
    const anchorKeyId = seedRealKeyTrack();
    const scaleOnly = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId,
      channels: [{ id: 'scale', keys: [{ frame: 0, value: 1, easing: 'hold', wiggle: 0 }] }],
    }]);
    if (!scaleOnly.ok) throw new Error(`scale seed failed: ${scaleOnly.error}`);
    const harness = actionsHarness(anchorKeyId);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    expect(await harness.actions.physicalActions.addMotionChannel('position-x')).toBe(true);
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    const channels = physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)[0]!.channels;
    expect(channels.map((channel) => channel.id)).toEqual([
      'position-x', 'position-y', 'scale',
    ]);
    for (const id of ['position-x', 'position-y'] as const) {
      expect(channels.find((channel) => channel.id === id)!.keys).toEqual([
        { frame: 0, value: 0, easing: 'stop-motion', wiggle: 0 },
      ]);
    }
  });

  it('creates the record when a channel is picked on an un-animated rail (261107)', async () => {
    const anchorKeyId = seedRealKeyTrack();
    const harness = actionsHarness(anchorKeyId);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    expect(await harness.actions.physicalActions.addMotionChannel('scale')).toBe(true);
    expect(harness.publishStatus).toHaveBeenCalledWith('Motion channel added.');
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    const replacement = replaceSpy.mock.calls[0]![2] as readonly { channels: readonly { id: string }[] }[];
    expect(replacement).toHaveLength(1);
    expect(replacement[0]!.channels.map((channel) => channel.id)).toEqual(['scale']);
  });

  it('refuses with no selected rail at all — Select a rail first.', async () => {
    const harness = createHarness({ launch: launchContext(), selectedKeyRail: null });

    expect(await harness.actions.physicalActions.addMotionChannel('scale')).toBe(false);
    expect(harness.publishStatus).toHaveBeenCalledWith('Select a rail first.');
  });
});

/* ------------------------------------------------------------------ */
/* 59-12 — Motion commands address the LIVE active track               */
/* ------------------------------------------------------------------ */

describe('59-12 Animate — the live active track is the motion authority', () => {
  const LAYER = 'layer-1';
  const LIVE_TRACK = 'track-live';
  const STALE_TRACK = 'track-stale';

  function seedTrack(trackId: string, keyId: string): string {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      trackId,
      [realKeyRecord(keyId, 0)],
      { enabled: false, mode: 'duplicate' },
      10,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
    return physicPaintStore.getRotoRealKeyRecords(LAYER, trackId)[0]!.keyId;
  }

  beforeEach(() => {
    physicPaintStore.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
  });

  it('animates the LIVE track when the frozen launch snapshot names another one', async () => {
    const liveKeyId = seedTrack(LIVE_TRACK, 'key-live');
    seedTrack(STALE_TRACK, 'key-stale');
    const markDirty = vi.fn();
    const publishSync = vi.fn();
    const harness = createHarness({
      markDocumentSyncDirty: markDirty,
      publishMotionDocumentSync: publishSync,
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, LIVE_TRACK),
      // The launch snapshot still points at the track that was active when the
      // Studio opened; the user switched since. Every other store read in this
      // hook resolves the live document, so Motion must too.
      launch: {
        operationId: 'op-1',
        layerId: LAYER,
        document: { activeTrackId: STALE_TRACK },
      } as unknown as PhysicPaintLaunchContext,
      getActiveTrackId: () => LIVE_TRACK,
      selectedKeyRail: { firstKeyId: liveKeyId, keyIds: [liveKeyId] },
      currentAppFrame: 0,
    });

    expect(await harness.actions.physicalActions.animateSelectedRail()).toBe(true);
    expect(harness.publishStatus).toHaveBeenCalledWith('Animated the selected rail.');
    // The Motion commit arms the document sync — without this the keys never
    // reach the main document and are lost when Studio closes.
    expect(markDirty).toHaveBeenCalledTimes(1);
    // Pushed immediately, so an app quit or a force close cannot drop the keys.
    expect(publishSync).toHaveBeenCalledTimes(1);
    const live = physicPaintStore.getRotoPhysicalRailMotions(LAYER, LIVE_TRACK);
    expect(live).toHaveLength(1);
    expect(live[0]!.anchorKeyId).toBe(liveKeyId);
    // The stale snapshot's track is never written.
    expect(physicPaintStore.getRotoPhysicalRailMotions(LAYER, STALE_TRACK)).toHaveLength(0);
  });

  it('animates the rail that OWNS the selected drawing key when no rail is selected', async () => {
    const anchorKeyId = seedTrack(LIVE_TRACK, 'key-live');
    const harness = createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, LIVE_TRACK),
      launch: {
        operationId: 'op-1',
        layerId: LAYER,
        document: { activeTrackId: LIVE_TRACK },
      } as unknown as PhysicPaintLaunchContext,
      getActiveTrackId: () => LIVE_TRACK,
      // A drawing-key selection clears the rail selection by design; the
      // Motion context must survive it.
      selectedKeyId: anchorKeyId,
      selectedKeyRail: null,
      currentAppFrame: 0,
    });

    expect(harness.actions.physicalActions.canAnimateSelectedRail.value).toBe(true);
    expect(await harness.actions.physicalActions.animateSelectedRail()).toBe(true);
    const live = physicPaintStore.getRotoPhysicalRailMotions(LAYER, LIVE_TRACK);
    expect(live).toHaveLength(1);
    expect(live[0]!.anchorKeyId).toBe(anchorKeyId);
  });

  it('falls back to the launch snapshot only when the live-track port is absent', async () => {
    const staleKeyId = seedTrack(STALE_TRACK, 'key-stale');
    const harness = createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, STALE_TRACK),
      launch: {
        operationId: 'op-1',
        layerId: LAYER,
        document: { activeTrackId: STALE_TRACK },
      } as unknown as PhysicPaintLaunchContext,
      selectedKeyRail: { firstKeyId: staleKeyId, keyIds: [staleKeyId] },
      currentAppFrame: 0,
    });

    expect(await harness.actions.physicalActions.animateSelectedRail()).toBe(true);
    expect(physicPaintStore.getRotoPhysicalRailMotions(LAYER, STALE_TRACK)).toHaveLength(1);
  });
});

/* ------------------------------------------------------------------ */
/* 59-19 (G2/CR-04) — the cursor span of an infinite Loop Clip rail    */
/* ------------------------------------------------------------------ */

describe('59-19 infinite Loop Clip cursor span', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'loop-inf-59-19';

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  /**
   * Seed an infinite progressive loop over A@0/B@4 with a motion record on the
   * loop's own identity, then return the store-resolved half-open end.
   */
  function seedInfiniteRail(): number {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('A', 0), realKeyRecord('B', 4)],
      { enabled: false, mode: 'duplicate' },
      600,
    );
    if (!seeded.ok) throw new Error(`infinite rail seed failed: ${seeded.error}`);
    const loop = physicPaintStore.replaceRotoPhysicalLoopClips(LAYER, TRACK, [{
      loopId: RAIL_ID,
      placementStart: 0,
      sourceKeyIds: ['A', 'B'],
      repeat: 'infinity',
      mode: 'progressive',
      scriptId: 'script-59-19',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
    }]);
    if (!loop.ok) throw new Error(`infinite loop seed failed: ${loop.error}`);
    const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId: 'A',
      channels: [
        { id: 'position-x', keys: [{ frame: 0, value: 0, easing: 'hold', wiggle: 0 }] },
        { id: 'position-y', keys: [{ frame: 0, value: 0, easing: 'hold', wiggle: 0 }] },
      ],
    }]);
    if (!motion.ok) throw new Error(`infinite motion seed failed: ${motion.error}`);

    const range = physicPaintStore
      .getTrackRotoResolutionContext(LAYER, TRACK)
      ?.context.ranges.find((entry) => entry.loopId === RAIL_ID);
    if (range === undefined) throw new Error('expected a resolved infinite range');
    return range.effectiveEnd;
  }

  beforeEach(() => {
    physicPaintStore.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
  });

  it('keeps the rail span alive in a later cycle and ends it at the resolved end', () => {
    const resolvedEnd = seedInfiniteRail();
    const cursor = signal(6);
    const harness = createHarness({
      launch: launchContext(),
      selectedLoopClipIds: [RAIL_ID],
      getCurrentAppFrame: () => cursor.value,
    });
    const { canSetMotionKeyAtCursor, setMotionKeyAtCursorDisabledReason } =
      harness.actions.physicalActions;

    // Frame 6 is cycle 2 — past the two-frame first occurrence, inside the
    // store-resolved span, so the toggle-key command stays enabled.
    expect(canSetMotionKeyAtCursor.value).toBe(true);
    expect(setMotionKeyAtCursorDisabledReason.value).toBeNull();

    // The last frame before the half-open end is still inside.
    cursor.value = resolvedEnd - 1;
    expect(canSetMotionKeyAtCursor.value).toBe(true);

    // At the resolved end the span is over: the same command is disabled with
    // the locked copy, so the gizmo and the lane agree with the compositor.
    cursor.value = resolvedEnd;
    expect(canSetMotionKeyAtCursor.value).toBe(false);
    expect(setMotionKeyAtCursorDisabledReason.value)
      .toBe('Move the playhead inside this rail first.');
  });
});

/* ------------------------------------------------------------------ */
/* 261107-pd8 — dragging a Motion key through time on its rail         */
/* ------------------------------------------------------------------ */

describe('261107-pd8 Motion key drag transaction', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'rail-pd8';

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  /**
   * A real A@0/B@10 key rail owns the band 0..10 (frameCount 11), and the
   * motion record stores a Scale pair plus the grouped Position pair.
   */
  function seedMotionRail(): void {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('A', 0), realKeyRecord('B', 10)],
      { enabled: false, mode: 'duplicate' },
      24,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
    const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId: 'A',
      channels: [
        {
          id: 'position-x',
          keys: [
            { frame: 0, value: 0, easing: 'ease', wiggle: 0 },
            { frame: 10, value: 100, easing: 'ease', wiggle: 0 },
          ],
        },
        {
          id: 'position-y',
          keys: [
            { frame: 0, value: 0, easing: 'ease', wiggle: 0 },
            { frame: 10, value: 50, easing: 'ease', wiggle: 0 },
          ],
        },
        {
          id: 'scale',
          keys: [
            { frame: 0, value: 1, easing: 'hold', wiggle: 0 },
            { frame: 10, value: 2, easing: 'hold', wiggle: 4 },
          ],
        },
      ],
    }]);
    if (!motion.ok) throw new Error(`motion seed failed: ${motion.error}`);
  }

  function actionsHarness(options: Partial<HarnessOptions> = {}) {
    return createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      selectedKeyRail: { firstKeyId: 'A', keyIds: ['A', 'B'] },
      capacity: 24,
      ...options,
    });
  }

  function storedChannel(id: 'position-x' | 'position-y' | 'scale') {
    const record = physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)
      .find((entry) => entry.railId === RAIL_ID);
    if (record === undefined) throw new Error('missing stored motion record');
    const channel = record.channels.find((entry) => entry.id === id);
    if (channel === undefined) throw new Error(`missing stored channel ${id}`);
    return channel;
  }

  beforeEach(() => {
    physicPaintStore.reset();
    selectRailMotionKey(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
    selectRailMotionKey(null);
  });

  it('moves a seeded key through prepare and commit with value, easing and wiggle intact', async () => {
    seedMotionRail();
    const markDocumentSyncDirty = vi.fn();
    const publishMotionDocumentSync = vi.fn();
    const harness = actionsHarness({ markDocumentSyncDirty, publishMotionDocumentSync });
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    const prepared = harness.actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    });
    expect(prepared.ok).toBe(true);
    // Prepare is a pure preview: it never writes the store.
    expect(replaceSpy).not.toHaveBeenCalled();
    if (!prepared.ok) return;
    expect(Object.isFrozen(prepared.publication)).toBe(true);
    expect(prepared.publication).toEqual({
      layerId: LAYER,
      trackId: TRACK,
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    });

    expect(await harness.actions.physicalActions.commitMotionKeyDrag(prepared.publication)).toBe(true);
    expect(harness.publishStatus).toHaveBeenCalledWith('Motion key moved.');
    expect(markDocumentSyncDirty).toHaveBeenCalledTimes(1);
    expect(publishMotionDocumentSync).toHaveBeenCalledTimes(1);
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(storedChannel('scale').keys).toEqual([
      { frame: 0, value: 1, easing: 'hold', wiggle: 0 },
      { frame: 5, value: 2, easing: 'hold', wiggle: 4 },
    ]);
  });

  it('refuses a rail with no motion, a stale rail, an out-of-band frame and an occupied frame', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const prepare = harness.actions.physicalActions.prepareMotionKeyDrag;

    expect(createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      selectedKeyRail: null,
    }).actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    })).toMatchObject({ ok: false, reason: 'Select a rail with Motion first.' });

    expect(prepare({
      railId: 'rail-other',
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    })).toMatchObject({ ok: false, reason: 'The dragged Motion key is no longer available.' });

    expect(prepare({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 11,
    })).toMatchObject({ ok: false, reason: 'The Motion key cannot leave this rail.' });

    expect(prepare({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 0,
    })).toEqual({
      ok: false,
      reason: 'The destination frame already carries a Motion key.',
      detail: 'The destination frame already carries a Motion key.',
    });
  });

  it('fails closed and writes nothing when the active track changes between prepare and commit', async () => {
    seedMotionRail();
    let activeTrack = TRACK;
    const harness = actionsHarness({ getActiveTrackId: () => activeTrack });
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    const prepared = harness.actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;

    activeTrack = 'track-2';
    expect(await harness.actions.physicalActions.commitMotionKeyDrag(prepared.publication)).toBe(false);
    expect(replaceSpy).not.toHaveBeenCalled();
    expect(harness.publishStatus).toHaveBeenCalledWith('The Motion key is no longer available.');
    expect(storedChannel('scale').keys.map((key) => key.frame)).toEqual([0, 10]);
  });

  it('moves both grouped Position axes while each axis keeps its own value', async () => {
    seedMotionRail();
    const harness = actionsHarness();

    const prepared = harness.actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'position-x',
      fromFrame: 10,
      toFrame: 7,
    });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(await harness.actions.physicalActions.commitMotionKeyDrag(prepared.publication)).toBe(true);

    expect(storedChannel('position-x').keys.map((key) => key.frame)).toEqual([0, 7]);
    expect(storedChannel('position-y').keys.map((key) => key.frame)).toEqual([0, 7]);
    expect(storedChannel('position-x').keys.find((key) => key.frame === 7)?.value).toBe(100);
    expect(storedChannel('position-y').keys.find((key) => key.frame === 7)?.value).toBe(50);
    expect(physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)[0]!.channels.map((channel) => channel.id))
      .toEqual(['position-x', 'position-y', 'scale']);
  });

  it('retargets the session Motion-key selection to the moved frame', async () => {
    seedMotionRail();
    const harness = actionsHarness();
    // A grouped Position selection keeps its own model channel id.
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'position-y', frame: 10 });

    const prepared = harness.actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'position-x',
      fromFrame: 10,
      toFrame: 4,
    });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(await harness.actions.physicalActions.commitMotionKeyDrag(prepared.publication)).toBe(true);

    expect(railMotionSelectedKey.value).toEqual({
      railId: RAIL_ID,
      channelId: 'position-y',
      frame: 4,
    });
  });

  it('leaves a selection that does not address the moved key alone', async () => {
    seedMotionRail();
    const harness = actionsHarness();
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 0 });

    const prepared = harness.actions.physicalActions.prepareMotionKeyDrag({
      railId: RAIL_ID,
      channelId: 'scale',
      fromFrame: 10,
      toFrame: 5,
    });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(await harness.actions.physicalActions.commitMotionKeyDrag(prepared.publication)).toBe(true);

    expect(railMotionSelectedKey.value).toEqual({
      railId: RAIL_ID,
      channelId: 'scale',
      frame: 0,
    });
  });
});

/* ------------------------------------------------------------------ */
/* 261107-qgj — the floating Motion dialog projection and write        */
/* ------------------------------------------------------------------ */

describe('261107-qgj floating Motion modal projection and write', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'rail-qgj';

  const HOOK_SOURCE = readFileSync(
    fileURLToPath(new URL('./useRotoTimelineActions.ts', import.meta.url)),
    'utf8',
  );

  /** The shape the dialog bundle exposes to the modal (props-driven). */
  interface RailMotionDialogBundleShape {
    readonly presentation: {
      readonly railId: string;
      readonly frame: number;
      readonly fields: readonly {
        readonly channelId: string;
        readonly label: string;
        readonly unit: string;
        readonly value: number;
        readonly present: boolean;
      }[];
    };
    readonly commit: (channelId: string, uiValue: number) => string | null;
    readonly reset: () => string | null;
    /** 261108-d5o: the key-mode easing row; null in property-only mode. */
    readonly keyEasing: {
      readonly frame: number;
      readonly easing: string;
      readonly set: (easing: string) => string | null;
    } | null;
    /** 261108-gh0: one RAW wiggle row per PRESENT channel, in D-13 order. */
    readonly channels: readonly {
      readonly channelId: string;
      readonly label: string;
      readonly wiggle: number;
      readonly wiggleGlobal: boolean;
      readonly wiggleMax: number;
      readonly setWiggle: (wiggle: number) => string | null;
      readonly setWiggleGlobal: (wiggleGlobal: boolean) => string | null;
    }[];
    /** 261108-gh0: key-mode-only apply-all, mirroring `keyEasing`. */
    readonly applyEasingToAllKeys: ((easing: string) => string | null) | null;
  }

  interface RailMotionDialogPort {
    readonly railMotionDialog: { readonly value: RailMotionDialogBundleShape | null };
    readonly clearRailMotionSelection: () => void;
  }

  /**
   * The hook port is read through a cast so RED fails on the planned
   * `toBeDefined` assertion instead of a module-load error while the
   * computed/close action do not exist yet.
   */
  function requireRailMotionDialogPort(actions: unknown): RailMotionDialogPort {
    const port = actions as Partial<RailMotionDialogPort>;
    expect(port.railMotionDialog, 'railMotionDialog is exposed by the hook').toBeDefined();
    expect(typeof port.clearRailMotionSelection, 'clearRailMotionSelection is exposed by the hook')
      .toBe('function');
    if (port.railMotionDialog === undefined || typeof port.clearRailMotionSelection !== 'function') {
      throw new Error('the floating Motion dialog port is not implemented yet');
    }
    return port as RailMotionDialogPort;
  }

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  /**
   * The 59-19 motion rail: real keys A@0/B@10 (rail-local frames 0..10),
   * the grouped Position pair and Scale keyed at 0 and 10. Rotation and
   * Opacity are absent, so the dialog must hide them.
   */
  function seedMotionRail(): void {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('A', 0), realKeyRecord('B', 10)],
      { enabled: false, mode: 'duplicate' },
      24,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
    const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId: 'A',
      channels: [
        {
          id: 'position-x',
          keys: [
            { frame: 0, value: 0, easing: 'ease', wiggle: 0 },
            { frame: 10, value: 100, easing: 'ease', wiggle: 0 },
          ],
        },
        {
          id: 'position-y',
          keys: [
            { frame: 0, value: 0, easing: 'ease', wiggle: 0 },
            { frame: 10, value: 50, easing: 'ease', wiggle: 0 },
          ],
        },
        {
          id: 'scale',
          keys: [
            { frame: 0, value: 1, easing: 'hold', wiggle: 0 },
            { frame: 10, value: 2, easing: 'hold', wiggle: 0 },
          ],
        },
      ],
    }]);
    if (!motion.ok) throw new Error(`motion seed failed: ${motion.error}`);
  }

  function actionsHarness(options: Partial<HarnessOptions> = {}) {
    return createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      selectedKeyRail: { firstKeyId: 'A', keyIds: ['A', 'B'] },
      capacity: 24,
      currentAppFrame: 3,
      ...options,
    });
  }

  function liveRecord() {
    const record = physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)
      .find((entry) => entry.railId === RAIL_ID);
    if (record === undefined) throw new Error('missing stored motion record');
    return record;
  }

  function storedChannel(id: 'position-x' | 'position-y' | 'scale') {
    const record = liveRecord();
    const channel = record.channels.find((entry) => entry.id === id);
    if (channel === undefined) throw new Error(`missing stored channel ${id}`);
    return channel;
  }

  function evaluatorUiValue(channelId: PhysicPaintRotoRailMotionChannelId, frame: number): number {
    return railMotionValueToUi(channelId, evaluateRailMotionChannel(liveRecord(), channelId, frame));
  }

  beforeEach(() => {
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  it('opens a Motion dialog at the playhead frame for a selected property and commits the displayed channel there', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    // Neither a property nor a Motion key is selected: the dialog is closed.
    expect(port.railMotionDialog.value).toBeNull();

    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    expect(bundle, 'a selected property opens the dialog').not.toBeNull();
    if (bundle === null) return;

    // Property mode reads at the playhead's rail-local frame, never a key frame.
    expect(bundle.presentation.railId).toBe(RAIL_ID);
    expect(bundle.presentation.frame).toBe(3);
    // Only the channels the rail carries are present (rotation/opacity absent).
    expect(bundle.presentation.fields.filter((field) => field.present).map((field) => field.channelId))
      .toEqual(['position-x', 'position-y', 'scale']);
    // Values are the evaluator's at frame 3 — not the stored key values at 0.
    expect(bundle.presentation.fields.find((field) => field.channelId === 'position-x')?.value)
      .toBeCloseTo(21.6, 6);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'position-y')?.value)
      .toBeCloseTo(10.8, 6);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'scale')?.value).toBe(100);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'position-x')?.value)
      .toBeCloseTo(evaluatorUiValue('position-x', 3), 6);

    // One committed write: a Scale key at frame 3, model value 1.5.
    expect(bundle.commit('scale', 150)).toBeNull();
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(storedChannel('scale').keys.find((key) => key.frame === 3)?.value).toBe(1.5);
  });

  it('keeps the Motion-key law — a key selection reads and writes at the key frame, not the playhead', () => {
    seedMotionRail();
    const cursor = signal(3);
    const harness = actionsHarness({ getCurrentAppFrame: () => cursor.value });
    const port = requireRailMotionDialogPort(harness.actions);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    const bundle = port.railMotionDialog.value;
    expect(bundle).not.toBeNull();
    if (bundle === null) return;

    // Key mode reads at the SELECTED key's frame (10), not the playhead (3).
    expect(bundle.presentation.frame).toBe(10);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'position-x')?.value)
      .toBe(100);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'position-y')?.value)
      .toBe(50);
    expect(bundle.presentation.fields.find((field) => field.channelId === 'scale')?.value).toBe(200);

    expect(bundle.commit('scale', 250)).toBeNull();
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    const scaleKeys = storedChannel('scale').keys;
    expect(scaleKeys.find((key) => key.frame === 10)?.value).toBe(2.5);
    expect(scaleKeys.some((key) => key.frame === 3)).toBe(false);
    expect(cursor.value, 'a field edit never moves the playhead').toBe(3);
  });

  it('binds the bundle to the frame it displayed even when the playhead moves later', () => {
    seedMotionRail();
    const cursor = signal(3);
    const harness = actionsHarness({ getCurrentAppFrame: () => cursor.value });
    const port = requireRailMotionDialogPort(harness.actions);

    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');
    expect(bundle.presentation.frame).toBe(3);

    // The live projection follows the playhead; the captured bundle does not.
    cursor.value = 6;
    expect(port.railMotionDialog.value?.presentation.frame).toBe(6);
    expect(bundle.presentation.frame).toBe(3);

    expect(bundle.commit('scale', 150)).toBeNull();
    expect(storedChannel('scale').keys.find((key) => key.frame === 3)?.value).toBe(1.5);
    expect(storedChannel('scale').keys.some((key) => key.frame === 6)).toBe(false);
  });

  it('refuses a bundle whose rail record has gone and writes nothing', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');

    const removed = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, []);
    expect(removed.ok).toBe(true);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    expect(bundle.commit('scale', 150)).toBe('Select a rail with Motion first.');
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('resets every present channel to the identity pose at the displayed frame in ONE commit', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');

    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');
    expect(bundle.presentation.frame).toBe(3);

    expect(bundle.reset()).toBeNull();
    // Position 0 / 0, Scale 100 % (model 1) — the absent channels stay absent.
    expect(storedChannel('position-x').keys.find((key) => key.frame === 3)?.value).toBe(0);
    expect(storedChannel('position-y').keys.find((key) => key.frame === 3)?.value).toBe(0);
    expect(storedChannel('scale').keys.find((key) => key.frame === 3)?.value).toBe(1);
    expect(liveRecord().channels.some((channel) => channel.id === 'rotation')).toBe(false);
    expect(replaceSpy, 'one reset is one store commit').toHaveBeenCalledTimes(1);
  });

  it('exposes the selected key easing in key mode only and writes through the bundle (261108-d5o)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    // Property-only mode: no selected key, so no easing row.
    selectRailMotionChannel('scale');
    expect(port.railMotionDialog.value?.keyEasing).toBeNull();

    // A key selection while a property is also selected stays property mode.
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    expect(port.railMotionDialog.value?.keyEasing).toBeNull();

    // Key mode: the row appears with the selected key's stored easing.
    exitRailMotionEditing();
    const bundle = port.railMotionDialog.value;
    expect(bundle, 'a key selection in key mode opens the dialog').not.toBeNull();
    if (bundle === null || bundle.keyEasing === null) {
      throw new Error('expected the key-mode easing row');
    }
    expect(bundle.keyEasing.frame).toBe(10);
    expect(bundle.keyEasing.easing).toBe('hold');

    expect(bundle.keyEasing.set('linear')).toBeNull();
    expect(storedChannel('scale').keys.find((key) => key.frame === 10)?.easing).toBe('linear');
    // The live projection follows the stored easing after the write.
    expect(port.railMotionDialog.value?.keyEasing?.easing).toBe('linear');
  });

  it('returns the easing rejection sentence from the bundle setter (261108-d5o)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    const bundle = port.railMotionDialog.value;
    if (bundle === null || bundle.keyEasing === null) {
      throw new Error('expected the key-mode easing row');
    }

    const removed = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, []);
    expect(removed.ok).toBe(true);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    expect(bundle.keyEasing.set('ease')).toBe('Select a Motion key first.');
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('targets the key under the playhead in property mode and writes ONLY it (261108-gh0 UAT)', () => {
    seedMotionRail();
    const cursor = signal(3);
    const harness = actionsHarness({ getCurrentAppFrame: () => cursor.value });
    const port = requireRailMotionDialogPort(harness.actions);

    // Playhead on an empty frame: no key to target, so the per-key button is inert.
    selectRailMotionChannel('scale');
    expect(port.railMotionDialog.value?.keyEasing).toBeNull();

    // Playhead on the frame-10 scale key: the sheet targets THAT key.
    cursor.value = 10;
    const bundle = port.railMotionDialog.value;
    if (bundle === null || bundle.keyEasing === null) {
      throw new Error('expected the property-mode playhead key target');
    }
    expect(bundle.keyEasing.frame).toBe(10);
    expect(bundle.keyEasing.easing).toBe('hold');
    expect(bundle.keyEasing.set('linear')).toBeNull();

    // Only the addressed key moved; the frame-0 sibling is untouched.
    expect(storedChannel('scale').keys.find((key) => key.frame === 10)?.easing).toBe('linear');
    expect(storedChannel('scale').keys.find((key) => key.frame === 0)?.easing).toBe('hold');
  });

  it('routes the surviving easing surface through ONE write authority (261108-d5o)', () => {
    // 261108-gh0 UAT: two ADDRESSES (the selection, and the property-mode key
    // under the playhead), both riding the SAME pure command + commit path.
    const authorityCalls = HOOK_SOURCE.split('applySetMotionKeyEasing(').length - 1;
    expect(authorityCalls, 'both addresses use the one command').toBe(2);
    expect(HOOK_SOURCE).toContain('const commitSelectedMotionKeyEasing = useCallback(');
    expect(HOOK_SOURCE).toContain('const commitMotionKeyEasingAtFrame = useCallback(');
    // 261108-gh0: the strip-only action that used to delegate was removed with
    // its last consumer, so the dialog bundle is the ONE remaining delegate.
    expect(HOOK_SOURCE).not.toContain('setSelectedMotionKeyEasing');
    const delegations = HOOK_SOURCE.split('commitSelectedMotionKeyEasing(').length - 1;
    expect(delegations, 'the dialog bundle is the ONE delegate').toBe(1);
  });

  it('exposes one raw wiggle row per present channel and writes through the bundle (261108-gh0)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');

    // Only the channels the rail CARRIES, in the fixed D-13 order: Rotation and
    // Opacity are absent from the record and must show no wiggle row.
    expect(bundle.channels.map((row) => row.channelId))
      .toEqual(['position-x', 'position-y', 'scale']);
    expect(bundle.channels.map((row) => row.label))
      .toEqual(['Position X', 'Position Y', 'Scale']);
    for (const row of bundle.channels) {
      expect(row.wiggle, 'the RAW model amplitude, never a UI value').toBe(0);
      expect(row.wiggleGlobal).toBe(true);
    }
    // 261108-gh0 UAT: the slider ceiling is the PROJECT size for Position and
    // the channel's own display span elsewhere — never the stored 0..1e6 cap.
    // (This harness's launch carries no width/height, so the fallbacks apply.)
    expect(bundle.channels.map((row) => row.wiggleMax)).toEqual([1920, 1080, 1]);

    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    const scaleRow = bundle.channels.find((row) => row.channelId === 'scale');
    if (scaleRow === undefined) throw new Error('missing the scale wiggle row');
    expect(scaleRow.setWiggle(12)).toBeNull();
    expect(replaceSpy, 'one accepted wiggle edit is one store commit').toHaveBeenCalledTimes(1);
    expect(storedChannel('scale').wiggle).toBe(12);
    expect(storedChannel('scale').wiggleGlobal, 'the sibling flag is forwarded, never reset').toBe(true);
    expect(harness.publishStatus).toHaveBeenCalledWith('Motion wiggle changed.');

    // The live projection re-reads the stored pair; the Global toggle passes
    // the CURRENT amplitude, so toggling never resets the wiggle.
    const nextRow = port.railMotionDialog.value?.channels.find((row) => row.channelId === 'scale');
    if (nextRow === undefined) throw new Error('missing the re-projected scale row');
    expect(nextRow.wiggle).toBe(12);
    expect(nextRow.wiggleGlobal).toBe(true);
    expect(nextRow.setWiggleGlobal(false)).toBeNull();
    expect(replaceSpy).toHaveBeenCalledTimes(2);
    expect(storedChannel('scale').wiggle).toBe(12);
    expect(storedChannel('scale').wiggleGlobal).toBe(false);
  });

  it('returns the wiggle rejection sentence and commits nothing (261108-gh0)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);
    selectRailMotionChannel('scale');
    const bundle = port.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');
    const scaleRow = bundle.channels.find((row) => row.channelId === 'scale');
    if (scaleRow === undefined) throw new Error('missing the scale wiggle row');

    // Payload rejections answer before the store is touched.
    expect(scaleRow.setWiggle(-1)).toBe('Wiggle must be between 0 and 1,000,000.');
    expect(scaleRow.setWiggleGlobal('yes' as unknown as boolean))
      .toBe('The Global wiggle flag must be on or off.');

    // The rail record goes: the helper re-reads the live state and refuses.
    const removed = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, []);
    expect(removed.ok).toBe(true);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    expect(scaleRow.setWiggle(7)).toBe('Select a rail with Motion first.');
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('applies one easing token to every key of every channel in ONE commit (261108-gh0)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    // 261108-gh0 UAT: the ALL target is always available — the motion-wide
    // write is no longer gated on a key being selected.
    selectRailMotionChannel('scale');
    expect(port.railMotionDialog.value?.applyEasingToAllKeys).toBeTypeOf('function');

    // A key selection while a property is also selected stays property mode.
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    expect(port.railMotionDialog.value?.applyEasingToAllKeys).toBeTypeOf('function');

    // Key mode still exposes it beside the per-key target.
    exitRailMotionEditing();
    const bundle = port.railMotionDialog.value;
    if (bundle === null || bundle.applyEasingToAllKeys === null) {
      throw new Error('expected the key-mode apply-all');
    }

    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    expect(bundle.applyEasingToAllKeys('linear')).toBeNull();
    expect(replaceSpy, 'apply-all is ONE model edit and ONE commit').toHaveBeenCalledTimes(1);
    expect(harness.publishStatus).toHaveBeenCalledWith('Motion easing applied to all keys.');
    for (const channel of liveRecord().channels) {
      expect(channel.keys.every((key) => key.easing === 'linear')).toBe(true);
    }
    // Frames, values and key counts are untouched.
    expect(liveRecord().channels.map((channel) => channel.keys.map((key) => key.frame)))
      .toEqual([[0, 10], [0, 10], [0, 10]]);

    // The same token again is still one commit: no no-op special case.
    expect(bundle.applyEasingToAllKeys('linear')).toBeNull();
    expect(replaceSpy).toHaveBeenCalledTimes(2);
  });

  it('returns the apply-all rejection sentence and commits nothing (261108-gh0)', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    const bundle = port.railMotionDialog.value;
    if (bundle === null || bundle.applyEasingToAllKeys === null) {
      throw new Error('expected the key-mode apply-all');
    }

    expect(bundle.applyEasingToAllKeys('bounce' as unknown as PhysicPaintRotoRailMotionEasing))
      .toBe('Easing must be Linear, Hold, Ease or Stop Motion.');

    const removed = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, []);
    expect(removed.ok).toBe(true);
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    expect(bundle.applyEasingToAllKeys('linear')).toBe('Select a rail with Motion first.');
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('routes the wiggle rows and apply-all through ONE command authority each (261108-gh0)', () => {
    expect(HOOK_SOURCE).toContain('const commitSelectedMotionChannelWiggle = useCallback(');
    expect(HOOK_SOURCE).toContain('const commitMotionAllKeysEasing = useCallback(');
    expect(HOOK_SOURCE.split('applySetMotionChannelWiggle(').length - 1,
      'one applySetMotionChannelWiggle call site').toBe(1);
    expect(HOOK_SOURCE.split('applySetMotionAllKeysEasing(').length - 1,
      'one applySetMotionAllKeysEasing call site').toBe(1);
  });

  it('clears both selections through the one close path without touching the paint tool', () => {
    seedMotionRail();
    const harness = actionsHarness();
    const port = requireRailMotionDialogPort(harness.actions);

    selectRailMotionChannel('scale');
    selectRailMotionKey({ railId: RAIL_ID, channelId: 'scale', frame: 10 });
    expect(railMotionSelectedChannel.value).toBe('scale');
    expect(railMotionSelectedKey.value).not.toBeNull();

    port.clearRailMotionSelection();

    expect(railMotionSelectedChannel.value).toBeNull();
    expect(railMotionSelectedKey.value).toBeNull();
    // No tool restore: animate mode never changed the paint tool, so the close
    // path must not write one. The source pin keeps that law visible even if a
    // later refactor reaches for `setAquarelleTool`.
    const closeAt = HOOK_SOURCE.indexOf('const clearRailMotionSelection = useCallback');
    expect(closeAt, 'the one close path exists').toBeGreaterThan(-1);
    const closeBody = HOOK_SOURCE.slice(closeAt, HOOK_SOURCE.indexOf('}, [])', closeAt));
    expect(closeBody).toContain('selectRailMotionKey(null);');
    expect(closeBody).toContain('exitRailMotionEditing();');
    expect(closeBody).not.toContain('setAquarelleTool');
  });
});

/* ------------------------------------------------------------------ */
/* 261108-d5o — the snap list reaches the gizmo and every key creator  */
/* ------------------------------------------------------------------ */

describe('261108-d5o snap-frame threading through the hook', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'rail-d5o';

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  /**
   * Real keys A@0 / B@2 / D@10 and one stop-motion Position pair on the key
   * rail: both axes go 0 -> 100 over [0, 10] (grouped Position must share its
   * frame set). The displayed-real list is therefore [0, 2, 10], and at frame
   * 5 the snapped sample is 20 (100 x 2/10) on both axes while the no-snap
   * fallback is 0.
   */
  function seedSnapRail(): void {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('A', 0), realKeyRecord('B', 2), realKeyRecord('D', 10)],
      { enabled: false, mode: 'duplicate' },
      24,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
    const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId: 'A',
      channels: [
        {
          id: 'position-x',
          keys: [
            { frame: 0, value: 0, easing: 'stop-motion', wiggle: 0 },
            { frame: 10, value: 100, easing: 'linear', wiggle: 0 },
          ],
        },
        {
          id: 'position-y',
          keys: [
            { frame: 0, value: 0, easing: 'stop-motion', wiggle: 0 },
            { frame: 10, value: 100, easing: 'linear', wiggle: 0 },
          ],
        },
      ],
    }]);
    if (!motion.ok) throw new Error(`motion seed failed: ${motion.error}`);
  }

  function actionsHarness(options: Partial<HarnessOptions> = {}) {
    return createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      selectedKeyRail: { firstKeyId: 'A', keyIds: ['A', 'B', 'D'] },
      capacity: 24,
      currentAppFrame: 5,
      ...options,
    });
  }

  function storedChannel(id: 'position-x' | 'position-y') {
    const record = physicPaintStore.getRotoPhysicalRailMotions(LAYER, TRACK)
      .find((entry) => entry.railId === RAIL_ID);
    if (record === undefined) throw new Error('missing stored motion record');
    const channel = record.channels.find((entry) => entry.id === id);
    if (channel === undefined) throw new Error(`missing stored channel ${id}`);
    return channel;
  }

  beforeEach(() => {
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  it('snaps the canvas gizmo to the displayed real keys and folds the count into the signature', () => {
    seedSnapRail();
    const snapSpy = vi.spyOn(physicPaintStore, 'getRotoRailMotionSnapFrames')
      .mockReturnValue(Object.freeze([0, 2]));
    const harness = actionsHarness({
      getMotionBlockRailIdentity: () => ({ kind: 'key-rail', firstKeyId: 'A' }),
    });
    selectRailMotionChannel('position');

    const gizmo = harness.actions.railMotionGizmo.value;
    expect(gizmo, 'an open block in animate mode shows the gizmo').not.toBeNull();
    if (gizmo === null) return;

    // Stop Motion samples the raw ramp at the greatest snap at or before the
    // cursor: 100 x 2/10 = 20 on both axes, never the linear read of 50 at 5.
    const position = gizmo.evaluated.position;
    expect(position, 'both axes are evaluated').toBeDefined();
    if (position === undefined) return;
    expect(position.x).toBeCloseTo(20, 6);
    expect(position.y).toBeCloseTo(20, 6);
    expect(snapSpy).toHaveBeenCalledWith(LAYER, TRACK, RAIL_ID);
    expect(gizmo.signature.endsWith('|2'), 'the signature carries the snap count').toBe(true);
  });

  it('seeds setMotionKeyAtCursor from the store-resolved displayed samples', async () => {
    seedSnapRail();
    const snapSpy = vi.spyOn(physicPaintStore, 'getRotoRailMotionSnapFrames');
    const harness = actionsHarness();

    expect(await harness.actions.physicalActions.setMotionKeyAtCursor('position-x')).toBe(true);
    expect(snapSpy).toHaveBeenCalledWith(LAYER, TRACK, RAIL_ID);
    // The created X key holds the displayed 20, not the hold fallback 0, and
    // the paired Y axis is seeded with its OWN displayed 100/9, not 0.
    expect(storedChannel('position-x').keys.find((key) => key.frame === 5)?.value)
      .toBeCloseTo(20, 6);
    expect(storedChannel('position-y').keys.find((key) => key.frame === 5)?.value)
      .toBeCloseTo(20, 6);
  });

  it('seeds the inspector write from the snapped sibling sample', () => {
    seedSnapRail();
    const snapSpy = vi.spyOn(physicPaintStore, 'getRotoRailMotionSnapFrames');
    const harness = actionsHarness();

    expect(harness.actions.physicalActions.commitRailMotionInspectorValue('position-x', 0, 5))
      .toBeNull();
    expect(snapSpy).toHaveBeenCalledWith(LAYER, TRACK, RAIL_ID);
    // The written X key is the typed 0; the keyless Y sibling keeps its pose.
    expect(storedChannel('position-x').keys.find((key) => key.frame === 5)?.value).toBe(0);
    expect(storedChannel('position-y').keys.find((key) => key.frame === 5)?.value)
      .toBeCloseTo(20, 6);
  });


  it('reads the accessor ONCE per reset and commits the whole reset in one store write', () => {
    seedSnapRail();
    const snapSpy = vi.spyOn(physicPaintStore, 'getRotoRailMotionSnapFrames');
    const replaceSpy = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalRailMotions');
    const harness = actionsHarness();
    selectRailMotionChannel('position');

    const bundle = harness.actions.railMotionDialog.value;
    if (bundle === null) throw new Error('expected an open Motion dialog');
    expect(bundle.presentation.frame).toBe(5);

    expect(bundle.reset()).toBeNull();
    expect(snapSpy).toHaveBeenCalledWith(LAYER, TRACK, RAIL_ID);
    // ONE memoized read per reset, never one per field.
    expect(snapSpy).toHaveBeenCalledTimes(1);
    expect(replaceSpy, 'one reset is one store commit').toHaveBeenCalledTimes(1);
  });

  /* ------------------------------------------------------------------ */
  /* 261108-kvw — cursor-free static route, cursor-owned marker          */
  /* ------------------------------------------------------------------ */

  describe('261108-kvw canvas motion path', () => {
    function seedRail(channels: PhysicPaintRotoRailMotionRecord['channels']): void {
      const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
        railId: RAIL_ID,
        anchorKeyId: 'A',
        channels,
      }]);
      if (!motion.ok) throw new Error(`motion seed failed: ${motion.error}`);
    }

    function openBlockHarness(options: Partial<HarnessOptions> = {}) {
      return actionsHarness({
        getMotionBlockRailIdentity: () => ({ kind: 'key-rail', firstKeyId: 'A' }),
        ...options,
      });
    }

    it('reads the playhead ONLY for the cursor marker', () => {
      seedSnapRail();
      const frameReads = vi.fn(() => 5);
      const harness = openBlockHarness({ getCurrentAppFrame: frameReads });
      selectRailMotionChannel('position');

      const path = harness.actions.railMotionPath.value;
      expect(frameReads, 'the static route never reads the playhead').not.toHaveBeenCalled();
      expect(path).not.toBeNull();
      if (path === null) return;
      expect(path.path.startFrame).toBe(0);
      expect(path.path.frameCount).toBe(11);
      expect(path.path.samples.length).toBeGreaterThan(1);

      const cursor = harness.actions.railMotionPathCursor.value;
      expect(frameReads).toHaveBeenCalledTimes(1);
      expect(cursor).not.toBeNull();
      expect(cursor?.frame).toBe(5);
      // Stop Motion snaps 100 x 2/10 = 20 on both axes at the cursor.
      expect(cursor?.x).toBeCloseTo(20, 6);
      expect(cursor?.y).toBeCloseTo(20, 6);
    });

    it('hides the route without a lane and on the opacity lane', () => {
      seedSnapRail();
      const harness = openBlockHarness();
      selectRailMotionChannel('position');
      expect(harness.actions.railMotionPath.value).not.toBeNull();

      exitRailMotionEditing();
      expect(harness.actions.railMotionPath.value, 'no lane selected').toBeNull();

      selectRailMotionChannel('opacity');
      expect(harness.actions.railMotionPath.value, 'opacity is numeric-only').toBeNull();
    });

    it('hides the route when the motion block is closed', () => {
      seedSnapRail();
      const harness = actionsHarness();
      selectRailMotionChannel('position');
      expect(harness.actions.railMotionPath.value).toBeNull();
    });

    it('hides the route when the record carries no Position channel', () => {
      seedSnapRail();
      const harness = openBlockHarness();
      selectRailMotionChannel('position');
      expect(harness.actions.railMotionPath.value).not.toBeNull();

      seedRail([{
        id: 'scale',
        keys: [
          { frame: 0, value: 100, easing: 'linear', wiggle: 0 },
          { frame: 10, value: 200, easing: 'linear', wiggle: 0 },
        ],
        wiggle: 0,
        wiggleGlobal: true,
      }]);
      expect(harness.actions.railMotionPath.value, 'no Position channel').toBeNull();
    });

    it('hides the route when every sampled origin is the same point', () => {
      seedSnapRail();
      const harness = openBlockHarness();
      selectRailMotionChannel('position');

      seedRail([
        {
          id: 'position-x',
          keys: [
            { frame: 0, value: 7, easing: 'linear', wiggle: 0 },
            { frame: 10, value: 7, easing: 'linear', wiggle: 0 },
          ],
          wiggle: 0,
          wiggleGlobal: true,
        },
        {
          id: 'position-y',
          keys: [
            { frame: 0, value: -3, easing: 'linear', wiggle: 0 },
            { frame: 10, value: -3, easing: 'linear', wiggle: 0 },
          ],
          wiggle: 0,
          wiggleGlobal: true,
        },
      ]);
      expect(harness.actions.railMotionPath.value).toBeNull();
    });

    it('drops the marker outside the span while keeping the static route', () => {
      seedSnapRail();
      const harness = openBlockHarness({ currentAppFrame: 11 });
      selectRailMotionChannel('position');
      expect(harness.actions.railMotionPath.value).not.toBeNull();
      expect(harness.actions.railMotionPathCursor.value).toBeNull();
    });

    it('exposes both computeds on the returned actions object', () => {
      seedSnapRail();
      const harness = openBlockHarness();
      selectRailMotionChannel('position');
      expect(harness.actions.railMotionGizmo).toBeDefined();
      expect(harness.actions.railMotionPath).toBeDefined();
      expect(harness.actions.railMotionPathCursor).toBeDefined();
    });
  });
});

/* ------------------------------------------------------------------ */
/* 261108-d5o — the hook never scans a span itself                     */
/* ------------------------------------------------------------------ */

describe('261108-d5o hook source contract', () => {
  const source = readFileSync(
    fileURLToPath(new URL('./useRotoTimelineActions.ts', import.meta.url)),
    'utf8',
  );

  it('reads the frame list from the ONE store accessor', () => {
    expect(source).toContain('physicPaintStore.getRotoRailMotionSnapFrames(');
    // No resolver import and no inline span scan: the hook never re-derives the
    // list, so the memo can never be bypassed. (The group-frame classifier is a
    // pre-existing, unrelated use of the hook and is deliberately not pinned.)
    expect(source).not.toMatch(/from '\.\.\/roto\/railMotionSnapFrames'/);
    expect(source).not.toMatch(/resolveRailMotionSnapFrames/);
  });

  it('passes the list as the third argument of the single evaluateRailMotion call', () => {
    const calls = source.split('evaluateRailMotion(').length - 1;
    expect(calls, 'one evaluated sample in the hook').toBe(1);
    expect(source).toMatch(
      /evaluateRailMotion\(\s*state\.record,\s*state\.localCursorFrame,\s*snapFrames,?\s*\)/,
    );
  });

  it('feeds the accessor to every key-creating callback and the path sampler', () => {
    const accessorCalls = source.split('physicPaintStore.getRotoRailMotionSnapFrames(').length - 1;
    // Gizmo + 261108-kvw path sampler + setMotionKeyAtCursor +
    // commitRailMotionInspectorValue + the key-mode easing commit + reset —
    // one read each, never a second resolution. (261108-gh0 removed the
    // strip-only per-key Wiggle callback, and added the property-mode
    // key-under-playhead easing commit.)
    expect(accessorCalls).toBe(7);
  });

  it('keeps the static path computed cursor-free and the marker cursor-owned', () => {
    const pathAt = source.indexOf('const railMotionPath = computed(');
    expect(pathAt, 'the static path computed exists').toBeGreaterThan(-1);
    const pathBody = source.slice(pathAt, source.indexOf('\n  });', pathAt));
    expect(pathBody).not.toContain('getCurrentAppFrame');
    expect(pathBody).not.toContain('localCursorFrame');
    expect(pathBody).toContain('sampleRailMotionPathCached(');

    const cursorAt = source.indexOf('const railMotionPathCursor = computed(');
    expect(cursorAt, 'the cursor computed exists').toBeGreaterThan(-1);
    const cursorBody = source.slice(cursorAt, source.indexOf('\n  });', cursorAt));
    expect(cursorBody).toContain('getCurrentAppFrame');
    expect(cursorBody).toContain('evaluateRailMotionPathCursor(');
  });
});

/* ------------------------------------------------------------------ */
/* 261210-p1l — the Motion boundaries visibility gate (behavior)       */
/* ------------------------------------------------------------------ */

describe('261210-p1l motion boundaries visibility gate', () => {
  const LAYER = 'layer-1';
  const TRACK = 'track-1';
  const RAIL_ID = 'rail-p1l';
  const RAIL_IDENTITY: RailSetIdentity = { kind: 'key-rail', firstKeyId: 'A' };

  function launchContext(): PhysicPaintLaunchContext {
    return {
      operationId: 'op-1',
      layerId: LAYER,
      document: { activeTrackId: TRACK },
    } as unknown as PhysicPaintLaunchContext;
  }

  function seedRealKeys(): void {
    const seeded = physicPaintStore.replaceRotoPhysicalRecords(
      LAYER,
      TRACK,
      [realKeyRecord('A', 0), realKeyRecord('B', 4)],
      { enabled: false, mode: 'duplicate' },
      24,
    );
    if (!seeded.ok) throw new Error(`real key seed failed: ${seeded.error}`);
  }

  function seedRailMotion(): void {
    seedRealKeys();
    const motion = physicPaintStore.replaceRotoPhysicalRailMotions(LAYER, TRACK, [{
      railId: RAIL_ID,
      anchorKeyId: 'A',
      channels: [{
        id: 'position-x',
        keys: [
          { frame: 0, value: 0, easing: 'stop-motion', wiggle: 0 },
          { frame: 10, value: 100, easing: 'linear', wiggle: 0 },
        ],
      }, {
        id: 'position-y',
        keys: [
          { frame: 0, value: 0, easing: 'stop-motion', wiggle: 0 },
          { frame: 10, value: 100, easing: 'linear', wiggle: 0 },
        ],
      }],
    }]);
    if (!motion.ok) throw new Error(`motion seed failed: ${motion.error}`);
  }

  function gateHarness(options: Partial<HarnessOptions> = {}) {
    return createHarness({
      records: physicPaintStore.getRotoRealKeyRecords(LAYER, TRACK),
      launch: launchContext(),
      capacity: 24,
      currentAppFrame: 5,
      ...options,
    });
  }

  beforeEach(() => {
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    physicPaintStore.reset();
    selectRailMotionKey(null);
    exitRailMotionEditing();
  });

  it('is true when the deployed motion block carries a keyed channel', () => {
    seedRailMotion();
    const deployed = signal<RailSetIdentity | null>(RAIL_IDENTITY);
    const harness = gateHarness({ getMotionBlockRailIdentity: () => deployed.value });
    expect(harness.actions.motionBoundariesAvailable.value).toBe(true);
  });

  it('re-evaluates when the block deploys after a false read (stale-cache law)', () => {
    seedRailMotion();
    const deployed = signal<RailSetIdentity | null>(null);
    const harness = gateHarness({ getMotionBlockRailIdentity: () => deployed.value });
    expect(harness.actions.motionBoundariesAvailable.value).toBe(false);
    // The deploy gesture flips ONLY the expansion signal — no motion edit, no
    // track revision bump. The gate must still invalidate (UAT 2026-12-10: the
    // entry never appeared after the artist deployed the animation).
    deployed.value = RAIL_IDENTITY;
    expect(harness.actions.motionBoundariesAvailable.value).toBe(true);
  });

  it('is false without a deployed block or animate mode, even when the track has a motion rail', () => {
    seedRailMotion();
    const harness = gateHarness();
    expect(harness.actions.motionBoundariesAvailable.value).toBe(false);
  });

  it('is false when the deployed block names a rail with no motion record', () => {
    seedRealKeys();
    const deployed = signal<RailSetIdentity | null>(RAIL_IDENTITY);
    const harness = gateHarness({ getMotionBlockRailIdentity: () => deployed.value });
    expect(harness.actions.motionBoundariesAvailable.value).toBe(false);
  });

  it('stays true in animate mode with no deployed block (the exit branch)', () => {
    seedRailMotion();
    const harness = gateHarness();
    expect(harness.actions.motionBoundariesAvailable.value).toBe(false);
    selectRailMotionChannel('position');
    expect(harness.actions.motionBoundariesAvailable.value).toBe(true);
  });
});
