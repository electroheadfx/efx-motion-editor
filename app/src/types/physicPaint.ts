import type { EfxPaintDocument as EfxPaintDocumentPayload } from '../efx-paint/document/efxPaintDocument';
import { isGrainScaleValue, isPaperEmbossValue } from '../efx-paint/document/efxPaintDocument';
import { parseEfxPaintDocument } from '../efx-paint/document/efxPaintDocumentParsers';
import type { FadeCurve } from './audio';
import type { MceDecalSet, MceImageRef, MceLibraryImageRef } from './project';
import { readMceDecalSets } from '../lib/mceDecalSets';
import type { PersistedRotoScriptAnyV1, RotoScriptLibraryRow } from '../components/physic-paint/roto/physicsPaintRotoScriptSchema';
import { isCanonicalRotoScriptId, isPersistedRotoScriptV1, normalizeRotoScriptName } from '../components/physic-paint/roto/physicsPaintRotoScriptSchema';
import { getPhysicsPaintRotoSourceCycleId } from '../components/physic-paint/roto/physicsPaintRotoSpacingSelection';
import {
  parsePhysicPaintRotoRailMotions,
  type PhysicPaintRotoRailMotionRecord,
} from '../components/physic-paint/roto/railMotionModel';
import type {
  RotoRailSetCopyPayload,
  RotoRailSetCopyPlacementMode,
  RotoRailSetFreshIdentityAllocation,
  RotoRailSetPasteIdentity,
} from '../components/physic-paint/roto/physicsPaintRotoRailSetCopy';
import {
  buildPhysicPaintRotoProjectEquality,
  isPhysicPaintRotoLoopClip,
  isPhysicPaintRotoRealKeyPayload,
  parsePhysicPaintRotoPhysicalDocument,
  type PhysicPaintRotoInterpolationMode,
  type PhysicPaintRotoLoopClip,
  type PhysicPaintRotoPhysicalDocument,
  type PhysicPaintRotoRealKeyPayload,
} from '../components/physic-paint/roto/physicsPaintRotoPhysicalModel';

export type { PhysicPaintRotoInterpolationMode } from '../components/physic-paint/roto/physicsPaintRotoPhysicalModel';

import { isWebpBytes, isPngBytes, buildFrameBytesToken } from '../lib/webpBytes';
export { isWebpBytes, isPngBytes, buildFrameBytesToken };
import { parseFrameMediaReference, type FrameMediaReference } from '../lib/efxPaintPackage';
import { asTipRecord, TIP_MASK_BYTES, type AquarelleTip } from '@efxlab/efx-watercolor';

/**
 * 59-12 Task 4 (MOTN-10): session-only settlement metadata for a rail merge
 * that dropped rail motion. Declared ONCE here — the notice module imports this
 * shape and never redeclares it.
 *
 * This is a child-realm UI notice, never document state: it is never persisted,
 * never joins a document allowlist, and never enters the revision or any
 * fingerprint. The railId and frame span are the reconciler's `droppedRailId`
 * and the dropped rail's prior app-frame span, delivered unchanged through the
 * settlement contract; this type never classifies a merge itself.
 */
export interface PhysicPaintRailMotionMergeNotice {
  readonly railId: string;
  readonly startFrame: number;
  readonly endFrameExclusive: number;
}

export type PhysicPaintActionTransactionDirection = 'forward' | 'undo' | 'redo';
export type PhysicPaintActionTransactionMode = 'keep-groups' | 'delete-action-and-groups';
export type PhysicPaintActionHistoryReleaseReason = 'eviction' | 'redo-branch-truncation' | 'session-history-clear';

export interface PhysicPaintActionTransactionAuthority {
  readonly projectContextId: string;
  readonly layerId: string;
  readonly launchOperationId: string;
  readonly actionId: string;
  readonly expectedActionPresent: boolean;
  readonly expectedActionRevision: string;
  readonly expectedPhysicalRevision: string;
  readonly expectedPhysicalHash: string;
}

export interface PhysicPaintActionRetainedArtifactReference {
  readonly commandId: string;
  readonly generation: number;
  readonly actionId: string;
  readonly managedPath: string;
  readonly originalRevision: string;
  readonly integritySha256: string;
}

export interface PhysicPaintActionTransactionTarget {
  readonly physicalRevision: string;
  readonly physicalHash: string;
  readonly physicalDocument: PhysicPaintRotoPhysicalDocument;
  readonly selectedGroupId: string | null;
  readonly cursorAppFrame: number;
}

export interface PhysicPaintActionTransactionPrepareRequest {
  readonly token: string;
  readonly commandId: string;
  readonly generation: number;
  readonly operationId: string;
  readonly leaseToken: string;
  readonly direction: PhysicPaintActionTransactionDirection;
  readonly mode: PhysicPaintActionTransactionMode;
  readonly authority: PhysicPaintActionTransactionAuthority;
  readonly impactDigest: string;
  readonly retainedArtifact: PhysicPaintActionRetainedArtifactReference;
  readonly target: PhysicPaintActionTransactionTarget;
}

export interface PhysicPaintActionTransactionTokenRequest {
  readonly token: string;
}

export interface PhysicPaintActionTransactionAcknowledgeRequest {
  readonly token: string;
  readonly commandId: string;
  readonly generation: number;
  readonly operationId: string;
  readonly leaseToken: string;
  readonly direction: PhysicPaintActionTransactionDirection;
}

export interface PhysicPaintActionHistoryReleaseRequest {
  readonly projectContextId: string;
  readonly launchOperationId: string;
  readonly commandId: string;
  readonly generation: number;
  readonly reason: PhysicPaintActionHistoryReleaseReason;
}

export type PhysicPaintActionTransactionFailureCode =
  | 'active-recovery-blocked'
  | 'invoke-failed'
  | 'malformed-response'
  | 'correlation-mismatch'
  | 'transaction-failed';

export interface PhysicPaintActionTransactionFailure {
  readonly state: 'failed';
  readonly code: PhysicPaintActionTransactionFailureCode;
  readonly error: string;
}

export type PhysicPaintActionTransactionRecord = PhysicPaintActionTransactionPrepareRequest & {
  readonly schemaVersion: 1;
  readonly state: 'prepared' | 'committed' | 'recovery-required';
};

export interface PhysicPaintActionRecoveredPreparedResult {
  readonly state: 'recovered-prepared';
  readonly token: string;
  readonly actionPresent: boolean;
}

export interface PhysicPaintActionTransactionCleanupPendingResult extends PhysicPaintActionTransactionAcknowledgeRequest {
  readonly schemaVersion: 1;
  readonly state: 'cleanup-pending';
}

export interface PhysicPaintActionTransactionAcknowledgedReceipt extends PhysicPaintActionTransactionAcknowledgeRequest {
  readonly schemaVersion: 1;
  readonly state: 'acknowledged';
}

export interface PhysicPaintActionTransactionAcknowledgedResult extends PhysicPaintActionTransactionAcknowledgeRequest {
  readonly state: 'acknowledged';
  readonly cleaned: boolean;
}

export interface PhysicPaintActionHistoryCleanupPendingResult extends PhysicPaintActionHistoryReleaseRequest {
  readonly schemaVersion: 1;
  readonly state: 'cleanup-pending';
}

export interface PhysicPaintActionHistoryReleasedResult extends PhysicPaintActionHistoryReleaseRequest {
  readonly state: 'released';
  readonly released: boolean;
}

export interface PhysicPaintActionRetainedArtifactStatus extends PhysicPaintActionRetainedArtifactReference {
  readonly schemaVersion: 1;
  readonly state: 'retained';
  readonly projectContextId: string;
  readonly launchOperationId: string;
  readonly byteLength: number;
}

export type PhysicPaintActionTransactionResult =
  | PhysicPaintActionTransactionRecord
  | PhysicPaintActionRecoveredPreparedResult
  | PhysicPaintActionTransactionCleanupPendingResult
  | PhysicPaintActionTransactionAcknowledgedReceipt
  | PhysicPaintActionTransactionAcknowledgedResult
  | PhysicPaintActionHistoryCleanupPendingResult
  | PhysicPaintActionHistoryReleasedResult
  | PhysicPaintActionRetainedArtifactStatus
  | PhysicPaintActionTransactionFailure;

const ACTION_TRANSACTION_PREPARE_KEYS = [
  'token', 'commandId', 'generation', 'operationId', 'leaseToken', 'direction',
  'mode', 'authority', 'impactDigest', 'retainedArtifact', 'target',
] as const;

function isPhysicPaintActionTransactionDirection(value: unknown): value is PhysicPaintActionTransactionDirection {
  return value === 'forward' || value === 'undo' || value === 'redo';
}

function isPhysicPaintActionTransactionMode(value: unknown): value is PhysicPaintActionTransactionMode {
  return value === 'keep-groups' || value === 'delete-action-and-groups';
}

function isPhysicPaintActionHistoryReleaseReason(value: unknown): value is PhysicPaintActionHistoryReleaseReason {
  return value === 'eviction' || value === 'redo-branch-truncation' || value === 'session-history-clear';
}

function isActionTransactionText(value: unknown): value is string {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 256
    && !Array.from(value).some((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint <= 31 || codePoint === 127;
    });
}

function isActionTransactionToken(value: unknown): value is string {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

function isActionTransactionGeneration(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isActionTransactionSha256(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-fA-F]{64}$/.test(value);
}

function isPhysicPaintActionTransactionAuthority(value: unknown): value is PhysicPaintActionTransactionAuthority {
  return isRecord(value)
    && hasOnlyKeys(value, [
      'projectContextId', 'layerId', 'launchOperationId', 'actionId',
      'expectedActionPresent', 'expectedActionRevision', 'expectedPhysicalRevision',
      'expectedPhysicalHash',
    ])
    && isActionTransactionText(value.projectContextId)
    && isActionTransactionText(value.layerId)
    && isActionTransactionText(value.launchOperationId)
    && isActionTransactionText(value.actionId)
    && typeof value.expectedActionPresent === 'boolean'
    && isActionTransactionText(value.expectedActionRevision)
    && isActionTransactionText(value.expectedPhysicalRevision)
    && isActionTransactionText(value.expectedPhysicalHash);
}

function isPhysicPaintActionRetainedArtifactReference(value: unknown): value is PhysicPaintActionRetainedArtifactReference {
  return isRecord(value)
    && hasOnlyKeys(value, ['commandId', 'generation', 'actionId', 'managedPath', 'originalRevision', 'integritySha256'])
    && isActionTransactionText(value.commandId)
    && isActionTransactionGeneration(value.generation)
    && isActionTransactionText(value.actionId)
    && value.managedPath === `scripts/${value.actionId}.efx-roto-script.json`
    && isActionTransactionText(value.originalRevision)
    && isActionTransactionSha256(value.integritySha256);
}

function isPhysicPaintActionTransactionTarget(value: unknown): value is PhysicPaintActionTransactionTarget {
  if (!isRecord(value)
    || !hasOnlyKeys(value, ['physicalRevision', 'physicalHash', 'physicalDocument', 'selectedGroupId', 'cursorAppFrame'])
    || !isActionTransactionText(value.physicalRevision)
    || !isActionTransactionText(value.physicalHash)
    || (value.selectedGroupId !== null && !isActionTransactionText(value.selectedGroupId))
    || !isNonNegativeInteger(value.cursorAppFrame)) return false;
  try {
    const physicalDocument = parsePhysicPaintRotoPhysicalDocument(value.physicalDocument);
    return value.physicalRevision === physicalDocument.revision
      && value.cursorAppFrame === physicalDocument.cursorAppFrame
      // WR-01: the physical hash is the recovery settlement anchor — recompute
      // the canonical project equality from the parsed document and reject a
      // caller-supplied hash that does not match before any settlement.
      && value.physicalHash === buildPhysicPaintRotoProjectEquality(physicalDocument);
  } catch {
    return false;
  }
}

export function isPhysicPaintActionTransactionPrepareRequest(value: unknown): value is PhysicPaintActionTransactionPrepareRequest {
  if (!isRecord(value)
    || !hasOnlyKeys(value, ACTION_TRANSACTION_PREPARE_KEYS)
    || !isActionTransactionToken(value.token)
    || !isActionTransactionText(value.commandId)
    || !isActionTransactionGeneration(value.generation)
    || !isActionTransactionText(value.operationId)
    || !isActionTransactionText(value.leaseToken)
    || !isPhysicPaintActionTransactionDirection(value.direction)
    || !isPhysicPaintActionTransactionMode(value.mode)
    || !isPhysicPaintActionTransactionAuthority(value.authority)
    || !isActionTransactionSha256(value.impactDigest)
    || !isPhysicPaintActionRetainedArtifactReference(value.retainedArtifact)
    || !isPhysicPaintActionTransactionTarget(value.target)) return false;
  const expectedActionPresent = value.direction !== 'undo';
  return value.authority.expectedActionPresent === expectedActionPresent
    && value.retainedArtifact.commandId === value.commandId
    && value.retainedArtifact.generation === value.generation
    && value.retainedArtifact.actionId === value.authority.actionId
    && value.retainedArtifact.originalRevision === value.authority.expectedActionRevision;
}

export function isPhysicPaintActionTransactionTokenRequest(value: unknown): value is PhysicPaintActionTransactionTokenRequest {
  return isRecord(value) && hasOnlyKeys(value, ['token']) && isActionTransactionToken(value.token);
}

export function isPhysicPaintActionTransactionAcknowledgeRequest(value: unknown): value is PhysicPaintActionTransactionAcknowledgeRequest {
  return isRecord(value)
    && hasOnlyKeys(value, ['token', 'commandId', 'generation', 'operationId', 'leaseToken', 'direction'])
    && isActionTransactionToken(value.token)
    && isActionTransactionText(value.commandId)
    && isActionTransactionGeneration(value.generation)
    && isActionTransactionText(value.operationId)
    && isActionTransactionText(value.leaseToken)
    && isPhysicPaintActionTransactionDirection(value.direction);
}

export function isPhysicPaintActionHistoryReleaseRequest(value: unknown): value is PhysicPaintActionHistoryReleaseRequest {
  return isRecord(value)
    && hasOnlyKeys(value, ['projectContextId', 'launchOperationId', 'commandId', 'generation', 'reason'])
    && isActionTransactionText(value.projectContextId)
    && isActionTransactionText(value.launchOperationId)
    && isActionTransactionText(value.commandId)
    && isActionTransactionGeneration(value.generation)
    && isPhysicPaintActionHistoryReleaseReason(value.reason);
}

export function isPhysicPaintActionRetainedArtifactStatus(value: unknown): value is PhysicPaintActionRetainedArtifactStatus {
  if (!isRecord(value) || !hasOnlyKeys(value, [
    'schemaVersion', 'state', 'projectContextId', 'launchOperationId', 'commandId',
    'generation', 'actionId', 'managedPath', 'originalRevision', 'integritySha256', 'byteLength',
  ])) return false;
  return value.schemaVersion === 1
    && value.state === 'retained'
    && isActionTransactionText(value.projectContextId)
    && isActionTransactionText(value.launchOperationId)
    && isPhysicPaintActionRetainedArtifactReference({
      commandId: value.commandId,
      generation: value.generation,
      actionId: value.actionId,
      managedPath: value.managedPath,
      originalRevision: value.originalRevision,
      integritySha256: value.integritySha256,
    })
    && isActionTransactionGeneration(value.byteLength);
}

function isPhysicPaintActionTransactionFailure(value: Record<string, unknown>): value is Record<string, unknown> & PhysicPaintActionTransactionFailure {
  return hasOnlyKeys(value, ['state', 'code', 'error'])
    && value.state === 'failed'
    && (value.code === 'active-recovery-blocked'
      || value.code === 'invoke-failed'
      || value.code === 'malformed-response'
      || value.code === 'correlation-mismatch'
      || value.code === 'transaction-failed')
    && isNonEmptyString(value.error);
}

export function isPhysicPaintActionTransactionResult(value: unknown): value is PhysicPaintActionTransactionResult {
  if (!isRecord(value) || typeof value.state !== 'string') return false;
  if (value.state === 'prepared' || value.state === 'committed' || value.state === 'recovery-required') {
    const { schemaVersion, state: _state, ...request } = value;
    return schemaVersion === 1 && isPhysicPaintActionTransactionPrepareRequest(request);
  }
  if (value.state === 'recovered-prepared') {
    return hasOnlyKeys(value, ['state', 'token', 'actionPresent'])
      && isActionTransactionToken(value.token)
      && typeof value.actionPresent === 'boolean';
  }
  if (value.state === 'cleanup-pending') {
    if (hasOnlyKeys(value, ['schemaVersion', 'state', 'token', 'commandId', 'generation', 'operationId', 'leaseToken', 'direction'])) {
      const { schemaVersion, state: _state, ...request } = value;
      return schemaVersion === 1 && isPhysicPaintActionTransactionAcknowledgeRequest(request);
    }
    if (hasOnlyKeys(value, ['schemaVersion', 'state', 'projectContextId', 'launchOperationId', 'commandId', 'generation', 'reason'])) {
      const { schemaVersion, state: _state, ...request } = value;
      return schemaVersion === 1 && isPhysicPaintActionHistoryReleaseRequest(request);
    }
    return false;
  }
  if (value.state === 'acknowledged') {
    if (hasOnlyKeys(value, ['schemaVersion', 'state', 'token', 'commandId', 'generation', 'operationId', 'leaseToken', 'direction'])) {
      const { schemaVersion, state: _state, ...request } = value;
      return schemaVersion === 1 && isPhysicPaintActionTransactionAcknowledgeRequest(request);
    }
    const { state: _state, cleaned, ...request } = value;
    return typeof cleaned === 'boolean' && isPhysicPaintActionTransactionAcknowledgeRequest(request);
  }
  if (value.state === 'released') {
    const { state: _state, released, ...request } = value;
    return typeof released === 'boolean' && isPhysicPaintActionHistoryReleaseRequest(request);
  }
  if (value.state === 'retained') return isPhysicPaintActionRetainedArtifactStatus(value);
  if (value.state === 'failed') return isPhysicPaintActionTransactionFailure(value);
  return false;
}

export const PHYSIC_PAINT_MAX_APPLY_FRAMES = 600;
export const PHYSIC_PAINT_DEFAULT_APPLY_FRAMES = 4;

/**
 * Quick 261019-mj2: range guard for the optional gap-insert capacity raise.
 * The resolver's `proposal.nextCapacity` is the only producer; transport
 * validators use this helper before the parent bridge checks that the value
 * never shrinks the current capacity.
 */
export function isPhysicPaintRotoPhysicalEditTargetCapacity(value: unknown): value is number {
  return typeof value === 'number'
    && Number.isInteger(value)
    && value >= 0
    && value <= PHYSIC_PAINT_MAX_APPLY_FRAMES;
}

export const PHYSIC_PAINT_MIN_APPLY_FRAMES = 1;

/** Transport-safe target for one ordinary physical key move. */
export type PhysicPaintRotoPhysicalEditTarget =
  | { readonly kind: 'physical-cell'; readonly appFrame: number }
  | { readonly kind: 'before-key'; readonly targetKeyId: string }
  | { readonly kind: 'after-key'; readonly targetKeyId: string };

/** Ordered authorization for one linked source-cycle spacing group. */
export interface PhysicPaintRotoLinkedSourceSpacingScope {
  readonly sourceCycleId: string;
  readonly sourceKeyIds: readonly string[];
  readonly selectedSourceKeyIds: readonly string[];
}

/**
 * Closed transport-safe authorization request for every ordinary physical edit.
 * This standalone contract is intentionally not part of the active apply payload
 * until the producer/consumer activation cutover.
 */
export type PhysicPaintRotoPhysicalEditIntent =
  | {
      /**
       * Quick 261019-mj2: Insert is a pure gap. Every real key at or after
       * `destinationAppFrame` shifts one slot right and no key is created; the
       * cursor stays on the opened slot.
       */
      readonly kind: 'insert-slot';
      readonly destinationAppFrame: number;
    }
  | {
      /**
       * Inverse of `insert-slot`: Delete on an empty or generated cursor frame
       * removes that physical slot. Every real key strictly after
       * `destinationAppFrame` shifts one slot left; no key is created or
       * removed, and the cursor stays on the closed slot.
       */
      readonly kind: 'delete-slot';
      readonly destinationAppFrame: number;
    }
  | { readonly kind: 'delete-key'; readonly selectedKeyId: string }
  | { readonly kind: 'delete-key-group'; readonly keyIds: readonly string[] }
  | { readonly kind: 'delete-key-rail'; readonly keyIds: readonly string[] }
  | { readonly kind: 'scissor-key-rail'; readonly breakOwnerKeyId: string }
  | {
      readonly kind: 'move-key-rail';
      readonly memberKeyIds: readonly string[];
      readonly destinationFirstKeyAppFrame: number;
    }
  | {
      readonly kind: 'move-key';
      readonly movedKeyId: string;
      readonly target: PhysicPaintRotoPhysicalEditTarget;
    }
  | {
      readonly kind: 'move-key-group';
      readonly movedKeyIds: readonly string[];
      readonly grabbedKeyId: string;
      readonly target: PhysicPaintRotoPhysicalEditTarget;
    }
  | {
      readonly kind: 'move-group';
      readonly loopId: string;
      readonly destinationPlacementStart: number;
    }
  | {
      readonly kind: 'force-spacing';
      readonly emptyFrames: number;
      readonly selectedKeyId: string | null;
      readonly scopeKeyIds?: readonly string[] | null;
      readonly linkedSourceSpacingScopes?: readonly PhysicPaintRotoLinkedSourceSpacingScope[] | null;
    }
  | {
      readonly kind: 'duplicate-key';
      readonly sourceKeyId: string;
      readonly newKeyId: string;
    }
  | {
      readonly kind: 'paste-key';
      readonly destinationAppFrame: number;
      readonly destinationKeyId: string | null;
      readonly newKeyId: string | null;
      readonly clipboardPayload: PhysicPaintRotoRealKeyPayload;
      /** Quick 260816-tv7: when true, the pasted key owns a persistent incoming interpolation break (Paint-on-empty / + Key broken-key contract). Absent for ordinary Copy/Paste. */
      readonly startsNewSegment?: boolean;
      /** Quick 261019-mj2 UAT: + Key clones the nearest previous real key's paint and must JOIN that key's rail, not open a new segment. Takes precedence over startsNewSegment/boundary breaks. */
      readonly joinsPreviousRail?: boolean;
      /** 58: the destination lies inside one canonical Rail's first cycle — insert the new key as a source phase (the rail grows) instead of creating a detached key that splits it. */
      readonly railInsertGroupId?: string;
      /**
       * v2.0.1: the destination lies strictly AFTER one complete Standard
       * merged rail, so the resolver removes that clip and joins the new key
       * to its last source key in the same atomic edit. The user rebuilds a
       * cycle afterwards if wanted; never used by ordinary Copy/Paste.
       */
      readonly dissolveRailGroupId?: string;
    }
  | {
      readonly kind: 'paste-key-group';
      readonly destinationAppFrame: number;
      readonly entries: readonly {
        readonly payload: PhysicPaintRotoRealKeyPayload;
        readonly sourceAppFrame: number;
        readonly sourceKeyId: string;
        readonly newKeyId: string;
      }[];
    }
  | {
      readonly kind: 'push-rails';
      readonly direction: 'right' | 'left';
      /** Ordinary key or Key Rail member anchor; XOR with anchorLoopId. */
      readonly anchorKeyId?: string;
      /** Motion/Static Rail anchor; XOR with anchorKeyId. */
      readonly anchorLoopId?: string;
      readonly deltaFrames: number;
    }
  | {
      readonly kind: 'move-rails';
      readonly members: readonly PhysicPaintRotoRailSetMoveMember[];
      /** Signed integer delta: positive moves right, negative moves left. */
      readonly delta: number;
    }
  | {
      readonly kind: 'spacing-on-set';
      readonly members: readonly PhysicPaintRotoRailSetMoveMember[];
      /** Finite non-negative integer: empty frames between keys per rail (N = 0 adjacent). */
      readonly emptyFrames: number;
    };

/**
 * One explicit rail-set member crossing the bridge (43.6-01): a Key Rail
 * segment matched exactly by firstKeyId + ordered keyIds, or a Group Rail
 * matched by loopId. Structurally identical to the resolver's
 * PhysicPaintRailSetMoveMember; the transport stays dependency-safe.
 */
export type PhysicPaintRotoRailSetMoveMember =
  | { readonly kind: 'key-rail'; readonly firstKeyId: string; readonly keyIds: readonly string[] }
  | { readonly kind: 'loop'; readonly loopId: string };

function hasUniqueBoundedPhysicalKeyIds(value: unknown, minimumLength = 1): value is readonly string[] {
  return Array.isArray(value)
    && value.length >= minimumLength
    && value.length <= PHYSIC_PAINT_MAX_APPLY_FRAMES
    && value.every(isBoundedPhysicalKeyId)
    && new Set(value).size === value.length;
}

function isPhysicPaintRotoPhysicalEditTarget(value: unknown): value is PhysicPaintRotoPhysicalEditTarget {
  if (!isRecord(value)) return false;
  if (value.kind === 'physical-cell') {
    return hasOnlyKeys(value, ['kind', 'appFrame']) && isNonNegativeInteger(value.appFrame);
  }
  if (value.kind === 'before-key' || value.kind === 'after-key') {
    return hasOnlyKeys(value, ['kind', 'targetKeyId']) && isBoundedPhysicalKeyId(value.targetKeyId);
  }
  return false;
}

function isPhysicPaintRotoLinkedSourceSpacingScopes(
  value: unknown,
  scopeKeyIds: unknown,
): value is readonly PhysicPaintRotoLinkedSourceSpacingScope[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > PHYSIC_PAINT_MAX_APPLY_FRAMES) return false;
  const seenCycleIds = new Set<string>();
  const seenSelectedKeyIds = new Set<string>();
  const flattenedSelectedKeyIds: string[] = [];
  for (const scope of value) {
    if (!isRecord(scope) || !hasOnlyKeys(scope, ['sourceCycleId', 'sourceKeyIds', 'selectedSourceKeyIds'])) return false;
    const sourceKeyIds = scope.sourceKeyIds;
    const selectedSourceKeyIds = scope.selectedSourceKeyIds;
    if (!hasUniqueBoundedPhysicalKeyIds(sourceKeyIds, 2)) return false;
    if (!hasUniqueBoundedPhysicalKeyIds(selectedSourceKeyIds, 2)) return false;
    const sourceCycleId = getPhysicsPaintRotoSourceCycleId(sourceKeyIds);
    if (scope.sourceCycleId !== sourceCycleId || seenCycleIds.has(sourceCycleId)) return false;
    const selectedSet = new Set(selectedSourceKeyIds);
    const orderedSelectedKeyIds = sourceKeyIds.filter((keyId) => selectedSet.has(keyId));
    if (orderedSelectedKeyIds.length !== selectedSourceKeyIds.length
      || orderedSelectedKeyIds.some((keyId, index) => keyId !== selectedSourceKeyIds[index])) return false;
    if (selectedSourceKeyIds.some((keyId) => seenSelectedKeyIds.has(keyId))) return false;
    seenCycleIds.add(sourceCycleId);
    selectedSourceKeyIds.forEach((keyId) => {
      seenSelectedKeyIds.add(keyId);
      flattenedSelectedKeyIds.push(keyId);
    });
  }
  return hasUniqueBoundedPhysicalKeyIds(scopeKeyIds)
    && scopeKeyIds.length === flattenedSelectedKeyIds.length
    && scopeKeyIds.every((keyId, index) => keyId === flattenedSelectedKeyIds[index]);
}

function isPhysicPaintRotoPasteKeyGroupEntries(value: unknown): value is Extract<PhysicPaintRotoPhysicalEditIntent, { kind: 'paste-key-group' }>['entries'] {
  if (!Array.isArray(value) || value.length < 2 || value.length > PHYSIC_PAINT_MAX_APPLY_FRAMES) return false;
  const sourceKeyIds = new Set<string>();
  const newKeyIds = new Set<string>();
  let previousSourceAppFrame = -1;
  for (const entry of value) {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['payload', 'sourceAppFrame', 'sourceKeyId', 'newKeyId'])) return false;
    if (!isPhysicPaintRotoRealKeyPayload(entry.payload)) return false;
    if (!isNonNegativeInteger(entry.sourceAppFrame) || entry.sourceAppFrame <= previousSourceAppFrame) return false;
    if (!isBoundedPhysicalKeyId(entry.sourceKeyId) || !isBoundedPhysicalKeyId(entry.newKeyId)) return false;
    if (sourceKeyIds.has(entry.sourceKeyId) || newKeyIds.has(entry.newKeyId)) return false;
    sourceKeyIds.add(entry.sourceKeyId);
    newKeyIds.add(entry.newKeyId);
    previousSourceAppFrame = entry.sourceAppFrame;
  }
  return true;
}

/** Strict standalone parser for every ordinary physical-edit authorization request. */
export function isPhysicPaintRotoPhysicalEditIntent(value: unknown): value is PhysicPaintRotoPhysicalEditIntent {
  if (!isRecord(value)) return false;
  if (value.kind === 'insert-slot' || value.kind === 'delete-slot') {
    return hasOnlyKeys(value, ['kind', 'destinationAppFrame'])
      && isNonNegativeInteger(value.destinationAppFrame)
      && value.destinationAppFrame <= PHYSIC_PAINT_MAX_APPLY_FRAMES;
  }
  if (value.kind === 'delete-key') {
    return hasOnlyKeys(value, ['kind', 'selectedKeyId']) && isBoundedPhysicalKeyId(value.selectedKeyId);
  }
  if (value.kind === 'delete-key-group' || value.kind === 'delete-key-rail') {
    return hasOnlyKeys(value, ['kind', 'keyIds']) && hasUniqueBoundedPhysicalKeyIds(value.keyIds);
  }
  if (value.kind === 'scissor-key-rail') {
    return hasOnlyKeys(value, ['kind', 'breakOwnerKeyId'])
      && isBoundedPhysicalKeyId(value.breakOwnerKeyId);
  }
  if (value.kind === 'move-key-rail') {
    return hasOnlyKeys(value, ['kind', 'memberKeyIds', 'destinationFirstKeyAppFrame'])
      && hasUniqueBoundedPhysicalKeyIds(value.memberKeyIds)
      && isNonNegativeInteger(value.destinationFirstKeyAppFrame);
  }
  if (value.kind === 'move-key') {
    return hasOnlyKeys(value, ['kind', 'movedKeyId', 'target'])
      && isBoundedPhysicalKeyId(value.movedKeyId)
      && isPhysicPaintRotoPhysicalEditTarget(value.target);
  }
  if (value.kind === 'move-key-group') {
    return hasOnlyKeys(value, ['kind', 'movedKeyIds', 'grabbedKeyId', 'target'])
      && hasUniqueBoundedPhysicalKeyIds(value.movedKeyIds)
      && isBoundedPhysicalKeyId(value.grabbedKeyId)
      && value.movedKeyIds.includes(value.grabbedKeyId)
      && isPhysicPaintRotoPhysicalEditTarget(value.target);
  }
  if (value.kind === 'move-group') {
    return hasOnlyKeys(value, ['kind', 'loopId', 'destinationPlacementStart'])
      && isBoundedPhysicalKeyId(value.loopId)
      && isNonNegativeInteger(value.destinationPlacementStart);
  }
  if (value.kind === 'force-spacing') {
    if (!hasOnlyKeys(value, ['kind', 'emptyFrames', 'selectedKeyId', 'scopeKeyIds', 'linkedSourceSpacingScopes'])) return false;
    if (!isNonNegativeInteger(value.emptyFrames)) return false;
    if (value.selectedKeyId !== null && !isBoundedPhysicalKeyId(value.selectedKeyId)) return false;
    if (value.scopeKeyIds !== undefined && value.scopeKeyIds !== null && !hasUniqueBoundedPhysicalKeyIds(value.scopeKeyIds)) return false;
    if (value.linkedSourceSpacingScopes === undefined || value.linkedSourceSpacingScopes === null) return true;
    return isPhysicPaintRotoLinkedSourceSpacingScopes(value.linkedSourceSpacingScopes, value.scopeKeyIds);
  }
  if (value.kind === 'duplicate-key') {
    return hasOnlyKeys(value, ['kind', 'sourceKeyId', 'newKeyId'])
      && isBoundedPhysicalKeyId(value.sourceKeyId)
      && isBoundedPhysicalKeyId(value.newKeyId)
      && value.sourceKeyId !== value.newKeyId;
  }
  if (value.kind === 'paste-key') {
    if (!hasOnlyKeys(value, ['kind', 'destinationAppFrame', 'destinationKeyId', 'newKeyId', 'clipboardPayload', 'startsNewSegment', 'joinsPreviousRail', 'railInsertGroupId', 'dissolveRailGroupId'])) return false;
    if (!isNonNegativeInteger(value.destinationAppFrame) || !isPhysicPaintRotoRealKeyPayload(value.clipboardPayload)) return false;
    if (value.destinationKeyId !== null && !isBoundedPhysicalKeyId(value.destinationKeyId)) return false;
    if (value.newKeyId !== null && !isBoundedPhysicalKeyId(value.newKeyId)) return false;
    if (value.startsNewSegment !== undefined && typeof value.startsNewSegment !== 'boolean') return false;
    if (value.joinsPreviousRail !== undefined && typeof value.joinsPreviousRail !== 'boolean') return false;
    if (value.railInsertGroupId !== undefined && (typeof value.railInsertGroupId !== 'string' || value.railInsertGroupId.length === 0)) return false;
    // 58: a rail insert always creates a fresh source identity.
    if (value.railInsertGroupId !== undefined && value.destinationKeyId !== null) return false;
    // v2.0.1: a rail dissolve is a DIFFERENT rail authority — it needs one
    // fresh joining key and can never share an intent with a rail insert.
    if (value.dissolveRailGroupId !== undefined) {
      if (typeof value.dissolveRailGroupId !== 'string' || value.dissolveRailGroupId.length === 0) return false;
      if (value.railInsertGroupId !== undefined) return false;
      if (value.destinationKeyId !== null || value.newKeyId === null) return false;
      if (value.startsNewSegment === true) return false;
    }
    return (value.destinationKeyId === null) !== (value.newKeyId === null);
  }
  if (value.kind === 'paste-key-group') {
    return hasOnlyKeys(value, ['kind', 'destinationAppFrame', 'entries'])
      && isNonNegativeInteger(value.destinationAppFrame)
      && isPhysicPaintRotoPasteKeyGroupEntries(value.entries);
  }
  if (value.kind === 'push-rails') {
    if (!hasOnlyKeys(value, ['kind', 'direction', 'anchorKeyId', 'anchorLoopId', 'deltaFrames'])) return false;
    if (value.direction !== 'right' && value.direction !== 'left') return false;
    if (!isNonNegativeInteger(value.deltaFrames)) return false;
    const hasAnchorKeyId = value.anchorKeyId !== undefined;
    const hasAnchorLoopId = value.anchorLoopId !== undefined;
    if (hasAnchorKeyId === hasAnchorLoopId) return false;
    return hasAnchorKeyId
      ? isBoundedPhysicalKeyId(value.anchorKeyId)
      : isBoundedPhysicalKeyId(value.anchorLoopId);
  }
  if (value.kind === 'move-rails') {
    if (!hasOnlyKeys(value, ['kind', 'members', 'delta'])) return false;
    if (!Number.isInteger(value.delta)) return false;
    if (!Array.isArray(value.members) || value.members.length === 0) return false;
    const seenRailIds = new Set<string>();
    for (const member of value.members) {
      if (!isRecord(member)) return false;
      if (member.kind === 'key-rail') {
        if (!hasOnlyKeys(member, ['kind', 'firstKeyId', 'keyIds'])) return false;
        if (!isBoundedPhysicalKeyId(member.firstKeyId)) return false;
        if (!hasUniqueBoundedPhysicalKeyIds(member.keyIds)) return false;
        if (member.keyIds[0] !== member.firstKeyId) return false;
        if (seenRailIds.has(member.firstKeyId)) return false;
        seenRailIds.add(member.firstKeyId);
      } else if (member.kind === 'loop') {
        if (!hasOnlyKeys(member, ['kind', 'loopId'])) return false;
        if (!isBoundedPhysicalKeyId(member.loopId)) return false;
        if (seenRailIds.has(member.loopId)) return false;
        seenRailIds.add(member.loopId);
      } else {
        return false;
      }
    }
    return true;
  }
  if (value.kind === 'spacing-on-set') {
    if (!hasOnlyKeys(value, ['kind', 'members', 'emptyFrames'])) return false;
    if (!isNonNegativeInteger(value.emptyFrames)) return false;
    if (!Array.isArray(value.members) || value.members.length === 0) return false;
    const seenRailIds = new Set<string>();
    for (const member of value.members) {
      if (!isRecord(member)) return false;
      if (member.kind === 'key-rail') {
        if (!hasOnlyKeys(member, ['kind', 'firstKeyId', 'keyIds'])) return false;
        if (!isBoundedPhysicalKeyId(member.firstKeyId)) return false;
        if (!hasUniqueBoundedPhysicalKeyIds(member.keyIds)) return false;
        if (member.keyIds[0] !== member.firstKeyId) return false;
        if (seenRailIds.has(member.firstKeyId)) return false;
        seenRailIds.add(member.firstKeyId);
      } else if (member.kind === 'loop') {
        if (!hasOnlyKeys(member, ['kind', 'loopId'])) return false;
        if (!isBoundedPhysicalKeyId(member.loopId)) return false;
        if (seenRailIds.has(member.loopId)) return false;
        seenRailIds.add(member.loopId);
      } else {
        return false;
      }
    }
    return true;
  }
  return false;
}

/**
 * 52.1 (D-05): the canonical JSON form of a physical-edit payload. Raw bytes
 * cannot survive JSON.stringify (a Uint8Array becomes an index object), so the
 * canonical form carries the bytes as base64 — a stable string for the action
 * transaction records and the Rust boundary hash. The validator accepts this
 * canonical form alongside the live Uint8Array form.
 *
 * 52.2-02 (D-07, Law 1): a payload carries exactly one raster carrier. A
 * reference-only payload has no pixels to encode, so its canonical form carries
 * the media reference instead — the bytes branch below is unchanged for every
 * payload that carries `bytes`, so no existing canonical value or boundary hash
 * moves.
 */
function canonicalPhysicalEditPayload(payload: PhysicPaintRotoRealKeyPayload): Record<string, unknown> {
  const media = payload.media;
  if (media !== undefined) {
    const reference = media.width === undefined
      ? { relativePath: media.relativePath, digest: media.digest }
      : { relativePath: media.relativePath, digest: media.digest, width: media.width, height: media.height };
    return payload.width === undefined
      ? { frameIndex: payload.frameIndex, appFrame: payload.appFrame, media: reference }
      : { frameIndex: payload.frameIndex, appFrame: payload.appFrame, media: reference, width: payload.width, height: payload.height };
  }
  const inline = payload.bytes as Uint8Array | string;
  const bytes = typeof inline === 'string' ? inline : bytesToBase64(inline);
  return payload.width === undefined
    ? { frameIndex: payload.frameIndex, appFrame: payload.appFrame, bytes }
    : { frameIndex: payload.frameIndex, appFrame: payload.appFrame, bytes, width: payload.width, height: payload.height };
}

/**
 * 52.2-10 (D-12): one real-key TRANSFER ENTRY crossing the Studio→main bridge.
 *
 * The bridge carries the layer document as references + metadata; a frame's
 * pixels ride in the `changedBytes` channel, keyed by the very digest that
 * identifies them, and only for a digest the receiver does not already hold.
 * So the steady-state sync of an N-key layer carries N short entries and zero
 * rasters, and a one-frame edit carries exactly one raster however many keys
 * reference that digest (`PAYLOAD` never rides alongside `media`: ownership of
 * the pixels stays unambiguous).
 */
export interface PhysicPaintRotoRealKeyTransferEntry {
  readonly keyId: string;
  readonly appFrame: number;
  readonly media: FrameMediaReference;
  /**
   * Digest → raster, for the digests this sync is actually shipping. Every key
   * is a 64 lower-case hex SHA-256 and the entry's own `media.digest` MUST be
   * present: the channel's whole contract is that a receiver can decide what it
   * needs from the digest alone, without inspecting values. Values are the live
   * `Uint8Array` or its canonical base64 form.
   */
  readonly changedBytes?: Readonly<Record<string, string | Uint8Array>>;
}

/** 52.2-10 (D-12): the exact member set — an entry with any other key is refused. */
const REAL_KEY_TRANSFER_ENTRY_KEYS = ['keyId', 'appFrame', 'media', 'changedBytes'] as const;
const FRAME_MEDIA_DIGEST_PATTERN = /^[0-9a-f]{64}$/;

function base64ToBytes(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

/** A byte-channel value is a rendered WebP, live or in its canonical base64 form. */
function isTransferByteChannelValue(value: unknown): boolean {
  if (value instanceof Uint8Array) return isWebpBytes(value);
  if (typeof value !== 'string') return false;
  const bytes = base64ToBytes(value);
  return bytes !== null && isWebpBytes(bytes);
}

/**
 * Fail-closed guard for {@link PhysicPaintRotoRealKeyTransferEntry} (D-12).
 *
 * Rejects non-records, unknown members (including a `payload`/`bytes` carrier
 * smuggled in beside the reference — the exact ambiguity D-12 exists to kill),
 * malformed identity, and any media reference `parseFrameMediaReference` would
 * refuse. A `changedBytes` channel must be non-empty, keyed only by digests,
 * carry the entry's own digest, and hold only rendered WebP bytes: an entry
 * that ships bytes under a digest it does not reference cannot deduplicate by
 * digest, so it is refused outright.
 */
export function isPhysicPaintRotoRealKeyTransferEntry(
  value: unknown,
): value is PhysicPaintRotoRealKeyTransferEntry {
  if (!isRecord(value)) return false;
  if (!hasOnlyKeys(value, REAL_KEY_TRANSFER_ENTRY_KEYS)) return false;
  if (!isBoundedPhysicalKeyId(value.keyId)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  let media: FrameMediaReference;
  try {
    media = parseFrameMediaReference(value.media, 'transferEntry.media');
  } catch {
    return false;
  }
  if (value.changedBytes === undefined) return true;
  if (!isRecord(value.changedBytes)) return false;
  const changedBytes = value.changedBytes as Record<string, unknown>;
  const digests = Object.keys(changedBytes);
  if (digests.length === 0) return false;
  if (!digests.every((digest) => FRAME_MEDIA_DIGEST_PATTERN.test(digest))) return false;
  if (!Object.prototype.hasOwnProperty.call(changedBytes, media.digest)) return false;
  return digests.every((digest) => isTransferByteChannelValue(changedBytes[digest]));
}

/**
 * Canonical stable JSON form for one validated transfer entry (D-12): the
 * reference first, and any changed raster as base64 under a digest-sorted
 * channel, so the same entry always produces the same bytes on the wire.
 * Throws on a malformed entry — a caller never ships an unvalidated entry.
 */
export function serializePhysicPaintRotoRealKeyTransferEntry(
  entry: PhysicPaintRotoRealKeyTransferEntry,
): string {
  if (!isPhysicPaintRotoRealKeyTransferEntry(entry)) {
    throw new Error('PhysicPaintRotoRealKeyTransferEntry: malformed transfer entry.');
  }
  const canonical: Record<string, unknown> = {
    keyId: entry.keyId,
    appFrame: entry.appFrame,
    media: canonicalFrameMediaReference(entry.media),
  };
  if (entry.changedBytes !== undefined) {
    const channel: Record<string, string> = {};
    for (const digest of Object.keys(entry.changedBytes).sort()) {
      const value = entry.changedBytes[digest];
      channel[digest] = typeof value === 'string'
        ? bytesToBase64(base64ToBytes(value) as Uint8Array)
        : bytesToBase64(value);
    }
    canonical.changedBytes = channel;
  }
  return JSON.stringify(canonical);
}

/** The one canonical media-reference form: dimensions appear together or not at all. */
function canonicalFrameMediaReference(media: FrameMediaReference): Record<string, unknown> {
  return media.width === undefined
    ? { relativePath: media.relativePath, digest: media.digest }
    : { relativePath: media.relativePath, digest: media.digest, width: media.width, height: media.height };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function canonicalPhysicalEditTarget(target: PhysicPaintRotoPhysicalEditTarget): PhysicPaintRotoPhysicalEditTarget {
  return target.kind === 'physical-cell'
    ? { kind: 'physical-cell', appFrame: target.appFrame }
    : { kind: target.kind, targetKeyId: target.targetKeyId };
}

/** Canonical stable JSON serialization for one validated ordinary edit intent. */
export function serializePhysicPaintRotoPhysicalEditIntent(intent: PhysicPaintRotoPhysicalEditIntent): string {
  if (!isPhysicPaintRotoPhysicalEditIntent(intent)) {
    throw new Error('PhysicPaintRotoPhysicalEditIntent: malformed intent.');
  }
  switch (intent.kind) {
    case 'insert-slot':
    case 'delete-slot':
      return JSON.stringify({ kind: intent.kind, destinationAppFrame: intent.destinationAppFrame });
    case 'delete-key':
      return JSON.stringify({ kind: intent.kind, selectedKeyId: intent.selectedKeyId });
    case 'delete-key-group':
    case 'delete-key-rail':
      return JSON.stringify({ kind: intent.kind, keyIds: [...intent.keyIds] });
    case 'scissor-key-rail':
      return JSON.stringify({ kind: intent.kind, breakOwnerKeyId: intent.breakOwnerKeyId });
    case 'move-key-rail':
      return JSON.stringify({ kind: intent.kind, memberKeyIds: [...intent.memberKeyIds], destinationFirstKeyAppFrame: intent.destinationFirstKeyAppFrame });
    case 'move-key':
      return JSON.stringify({ kind: intent.kind, movedKeyId: intent.movedKeyId, target: canonicalPhysicalEditTarget(intent.target) });
    case 'move-key-group':
      return JSON.stringify({ kind: intent.kind, movedKeyIds: [...intent.movedKeyIds], grabbedKeyId: intent.grabbedKeyId, target: canonicalPhysicalEditTarget(intent.target) });
    case 'move-group':
      return JSON.stringify({ kind: intent.kind, loopId: intent.loopId, destinationPlacementStart: intent.destinationPlacementStart });
    case 'force-spacing': {
      const canonical: Record<string, unknown> = { kind: intent.kind, emptyFrames: intent.emptyFrames, selectedKeyId: intent.selectedKeyId };
      if (intent.scopeKeyIds !== undefined) canonical.scopeKeyIds = intent.scopeKeyIds === null ? null : [...intent.scopeKeyIds];
      if (intent.linkedSourceSpacingScopes !== undefined) {
        canonical.linkedSourceSpacingScopes = intent.linkedSourceSpacingScopes === null
          ? null
          : intent.linkedSourceSpacingScopes.map((scope) => ({
              sourceCycleId: scope.sourceCycleId,
              sourceKeyIds: [...scope.sourceKeyIds],
              selectedSourceKeyIds: [...scope.selectedSourceKeyIds],
            }));
      }
      return JSON.stringify(canonical);
    }
    case 'duplicate-key':
      return JSON.stringify({ kind: intent.kind, sourceKeyId: intent.sourceKeyId, newKeyId: intent.newKeyId });
    case 'paste-key': {
      const canonical: Record<string, unknown> = {
        kind: intent.kind,
        destinationAppFrame: intent.destinationAppFrame,
        destinationKeyId: intent.destinationKeyId,
        newKeyId: intent.newKeyId,
        clipboardPayload: canonicalPhysicalEditPayload(intent.clipboardPayload),
      };
      if (intent.startsNewSegment === true) canonical.startsNewSegment = true;
      if (intent.joinsPreviousRail === true) canonical.joinsPreviousRail = true;
      if (intent.railInsertGroupId !== undefined) canonical.railInsertGroupId = intent.railInsertGroupId;
      if (intent.dissolveRailGroupId !== undefined) canonical.dissolveRailGroupId = intent.dissolveRailGroupId;
      return JSON.stringify(canonical);
    }
    case 'paste-key-group':
      return JSON.stringify({
        kind: intent.kind,
        destinationAppFrame: intent.destinationAppFrame,
        entries: intent.entries.map((entry) => ({
          payload: canonicalPhysicalEditPayload(entry.payload),
          sourceAppFrame: entry.sourceAppFrame,
          sourceKeyId: entry.sourceKeyId,
          newKeyId: entry.newKeyId,
        })),
      });
    case 'push-rails':
      return JSON.stringify({
        kind: intent.kind,
        direction: intent.direction,
        ...(intent.anchorKeyId !== undefined ? { anchorKeyId: intent.anchorKeyId } : {}),
        ...(intent.anchorLoopId !== undefined ? { anchorLoopId: intent.anchorLoopId } : {}),
        deltaFrames: intent.deltaFrames,
      });
    case 'move-rails':
      return JSON.stringify({
        kind: intent.kind,
        members: intent.members.map((member) => (
          member.kind === 'key-rail'
            ? { kind: member.kind, firstKeyId: member.firstKeyId, keyIds: [...member.keyIds] }
            : { kind: member.kind, loopId: member.loopId }
        )),
        delta: intent.delta,
      });
    case 'spacing-on-set':
      return JSON.stringify({
        kind: intent.kind,
        members: intent.members.map((member) => (
          member.kind === 'key-rail'
            ? { kind: member.kind, firstKeyId: member.firstKeyId, keyIds: [...member.keyIds] }
            : { kind: member.kind, loopId: member.loopId }
        )),
        emptyFrames: intent.emptyFrames,
      });
  }
}

// ---------------------------------------------------------------------------
// Standalone generic physical-edit request/result envelope (Plan 36.14-04
// Task 1). These successor interfaces are INACTIVE additions: they are NOT
// members of the active `PhysicPaintApplyPayload` union or `PhysicPaintApplyResult`
// below, and they are NOT routed through `isPhysicPaintApplyPayload` bridge
// validation. Plan 36.14-04 Task 3 will activate them as the sole physical
// branch and remove the current `replace-roto-key-frames` move-era branch in
// the same atomic cutover; until then the current move path remains the only
// live transaction route.
//
// Locked decisions honored:
// - D-01/D-03: payload remains owned by stable `keyId` while a complete
//   validated map changes direct physical `appFrame` placement; no
//   source/display alias, migration adapter, generated durable record,
//   fallback transaction, or dual publication path participates.
// - D-09: the request carries the complete immutable final records, canonical
//   interpolation state, selected identity, and selected direct frame; the
//   result echoes the exact settlement tuple and carries accepted revision
//   only on success.
// - D-10: direct physical downstream authority; no source/display coordinate
//   translation.
// ---------------------------------------------------------------------------

/**
 * Operation kind literal for the generic acknowledged physical-edit
 * transaction. Plan 36.14-06 through 36.14-08 will route Insert, Delete,
 * Drag, and Force Spacing intents through this single kind after the Task 3
 * cutover. Plan 36.14-05 Task 1 adds the `undo` and `redo` replay kinds so
 * the generic physical history hook can route Undo/Redo through the same
 * coordinator execute seam; Task 2 attaches replay provenance to these
 * kinds only. Plan 36.14-22 adds the non-history canonical interpolation
 * operations to that same acknowledged envelope. Phase 37 adds the group
 * kinds `move-key-group` and `delete-key-group`; they ride the same generic
 * acknowledged envelope as ordinary mapping-only edits with no semantic
 * delta and no multi-selection field crossing the bridge.
 */
export type PhysicPaintRotoPhysicalEditOperationKind =
  | 'insert-slot'
  | 'delete-slot'
  | 'delete-key'
  | 'delete-key-group'
  | 'delete-key-rail'
  | 'scissor-key-rail'
  | 'move-key-rail'
  | 'move-key'
  | 'move-key-group'
  | 'move-group'
  | 'force-spacing'
  | 'duplicate-key'
  | 'paste-key'
  | 'paste-key-group'
  | 'push-rails'
  | 'move-rails'
  | 'spacing-on-set'
  | 'play-script'
  | 'paint-group-frame'
  | 'delete-group-frame'
  | 'delete-group'
  | 'regenerate-group'
  | 'detach-action-groups'
  | 'delete-action-groups'
  | 'set-interpolation-enabled'
  | 'set-interpolation-mode'
  | 'delete-rails'
  | 'paste'
  | 'undo'
  | 'redo';

/**
 * One explicit rail-set delete member (43.6-04): a Key Rail segment matched
 * exactly by firstKeyId + ordered keyIds, or a Group Rail matched by loopId.
 * The same descriptor shape as the move-rails member; the delete-rails
 * semantic delta carries the ordered member list verbatim.
 */
export type RailSetDeleteMember =
  | { readonly kind: 'key-rail'; readonly firstKeyId: string; readonly keyIds: readonly string[] }
  | { readonly kind: 'loop'; readonly loopId: string };

/**
 * Declared semantic delta for ordinary identity/payload-changing edits.
 * The parent validates this declaration against its authoritative current
 * records and the submitted complete next records before mutation.
 */
export type PhysicPaintRotoPhysicalEditSemanticDelta =
  | {
      readonly kind: 'duplicate-key';
      readonly sourceKeyId: string;
      readonly newKeyId: string;
    }
  | {
      readonly kind: 'paste-key';
      readonly destinationAppFrame: number;
      readonly destinationKeyId: string | null;
      readonly newKeyId: string | null;
      readonly clipboardPayload: PhysicPaintRotoPhysicalEditRecord['payload'];
      /** 58: the key was inserted as a new source phase of a Rail; later rail sources shift right by one. */
      readonly railInsert?: true;
      /** 58: trailing content at/after the rail's old end shifts right by the rail's repeat (footprint growth). */
      readonly trailingShift?: number;
    }
  | {
      readonly kind: 'paste-key-group';
      readonly destinationAppFrame: number;
      readonly entries: readonly {
        readonly payload: PhysicPaintRotoPhysicalEditRecord['payload'];
        readonly sourceAppFrame: number;
        readonly sourceKeyId: string;
        readonly newKeyId: string;
      }[];
    }
  | {
      readonly kind: 'play-script';
      readonly affectedStartAppFrame: number;
      readonly affectedEndAppFrame: number;
      readonly expectedLayerCapacity: number;
      readonly expectedLayerEndExclusive: number;
      readonly proposedRecords: readonly PhysicPaintRotoPhysicalEditRecord[];
      readonly freshKeyIds: readonly string[];
      /**
       * Phase 43-06 loop-only declaration (D-01/D-03/D-05/D-10/D-31): the op
       * changes ONLY the Loop Clip collection (payload.loopClips required) and
       * leaves every physical record byte-identical. Encoded as the empty
       * affected range `affectedEndAppFrame === affectedStartAppFrame - 1`
       * anchored at the loop's placement start; freshKeyIds is empty.
       */
      readonly loopOnly?: true;
      /**
       * Phase 43-06 source-edit/repair regeneration (D-02/D-31): records
       * change inside the affected range but the op was opened from a Loop
       * Clip, not from a timeline selection at the start — the current
       * selection is preserved instead of selecting the range start.
       */
      readonly preserveSelection?: true;
    }
  | {
      readonly kind: 'paint-group-frame';
      readonly groupId: string;
      readonly appFrame: number;
      readonly phaseAppFrame: number;
      readonly affectedAppFrames: readonly number[];
      readonly overrideKeyId: string;
      readonly createdOverride: boolean;
      readonly filledDeletedOccurrence: boolean;
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'delete-group-frame';
      readonly groupId: string;
      readonly appFrame: number;
      readonly phaseAppFrame: number;
      readonly affectedAppFrames: readonly number[];
      readonly cleanupKeyIds: readonly string[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'delete-group';
      readonly groupId: string;
      readonly cleanupKeyIds: readonly string[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'delete-rails';
      readonly members: readonly RailSetDeleteMember[];
      readonly cleanupKeyIds: readonly string[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'paste';
      readonly payload: RotoRailSetCopyPayload;
      readonly placementMode: RotoRailSetCopyPlacementMode;
      readonly destinationAppFrame: number | null;
      readonly freshIdentityAllocation: RotoRailSetFreshIdentityAllocation;
      readonly identities: readonly RotoRailSetPasteIdentity[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'regenerate-group';
      readonly groupId: string;
      readonly expectedActionRevision: string;
      readonly cleanupKeyIds: readonly string[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    }
  | {
      readonly kind: 'detach-action-groups' | 'delete-action-groups';
      readonly actionId: string;
      readonly expectedActionRevision: string;
      readonly affectedGroupIds: readonly string[];
      readonly cleanupKeyIds: readonly string[];
      readonly previousRevision: string;
      readonly nextRevision: string;
    };

/**
 * Replay provenance for Undo/Redo physical-edit requests (Plan 36.14-05
 * Task 2). Per D-05/D-06/D-08/D-09: attached to the closed physical apply
 * envelope only when `operationKind === 'undo' | 'redo'`. The parent
 * authority retains a canonical accepted-operation ledger keyed by
 * `historyCommandId` (the original accepted operation ID); on replay, it
 * requires the current authoritative state to match `sourceRevision` and
 * the submitted complete target state to match `targetRevision` before
 * one store replacement. Undo carries `historyDirection: 'undo'`,
 * `sourceRevision = original.acceptedRevision`, `targetRevision =
 * revision(original.before)`; Redo is the inverse. Forbidden on ordinary
 * kinds; required on replay kinds; no second transport branch.
 */
export interface PhysicPaintRotoPhysicalEditReplayProvenance {
  readonly historyCommandId: string;
  readonly historyDirection: 'undo' | 'redo';
  readonly sourceRevision: string;
  readonly targetRevision: string;
}

/**
 * Active generic physical-edit apply payload for the closed
 * `replace-roto-physical-map` branch.
 *
 * Per D-09: the request carries operation ID, operation kind, layer,
 * launch/project context identity, expected revision, immutable complete
 * final records, canonical interpolation state, selected `keyId | null`,
 * and selected direct `appFrame`. The parent independently revalidates every
 * field before one store replacement.
 *
 * Per D-05/D-06/D-08/D-09 (Plan 36.14-05 Task 2): the request carries
 * `historyProvenance` only when `operationKind` is `'undo'` or `'redo'`,
 * and the parent revalidates it against the accepted-operation ledger
 * before authorizing an identity-set replay.
 *
 * This interface is the exact physical branch carried by
 * `PhysicPaintApplyPayload`; unrelated apply kinds retain their generic shape.
 */
export type PhysicPaintRotoPhysicalOperationLeaseOwner = 'exclusive' | 'recovery';

export interface PhysicPaintRotoPhysicalOperationLeaseToken {
  readonly projectContextId: string;
  readonly layerId: string;
  /** 46-01 TRK-03: stable UUID of the internal track the lease guards (never an array index). */
  readonly trackId: string;
  readonly generation: number;
  readonly owner: PhysicPaintRotoPhysicalOperationLeaseOwner;
}

interface PhysicPaintRotoPhysicalEditApplyPayloadBase {
  readonly kind: 'replace-roto-physical-map';
  readonly operationId: string;
  readonly layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  readonly trackId: string;
  /** Required by runtime validation; optional in construction-only test fixtures. */
  readonly leaseToken?: PhysicPaintRotoPhysicalOperationLeaseToken;
  readonly startFrame: number;
  readonly launchOperationId: string;
  readonly projectContextId?: string;
  readonly expectedRevision: string;
  readonly records: readonly PhysicPaintRotoPhysicalEditRecord[];
  readonly groupOverrideRecords?: readonly PhysicPaintRotoPhysicalEditRecord[];
  readonly interpolationEnabled: boolean;
  readonly interpolationMode: PhysicPaintRotoInterpolationMode;
  readonly rotoBackground?: PhysicPaintRotoBackgroundMetadata;
  readonly selectedKeyId: string | null;
  readonly selectedAppFrame: number | null;
  /** Complete physical cursor authority, independent from selection and operation target. */
  readonly cursorAppFrame: number;
  /**
   * studio-undo-replay-mismatch: the child's captured PRE-edit selection and
   * cursor — the same pair its history `before` snapshot carries and replays on
   * Undo. The parent ledger's `before` snapshot must use this authority: the
   * parent document is a passive mirror, so a child-local navigation or a
   * paint-driven document sync can move its selection independently of the edit
   * about to be accepted, and a mirror-derived `before` then rejects a faithful
   * Undo with a cursor/selectedKeyId/selectedAppFrame target mismatch. Forward
   * (non-replay) edits carry the pair; both fields appear together or not at
   * all, and replay kinds never carry them.
   */
  readonly beforeSelectedKeyId?: string | null;
  readonly beforeCursorAppFrame?: number;
  /**
   * Quick 261019-mj2: capacity raise authorized only for a gap insert. The
   * resolver's `proposal.nextCapacity` is the single computation; the child
   * coordinator stages against it and the parent bridge owns the FX span
   * extension. Never present on replay/undo/redo or any other operation kind.
   */
  readonly targetCapacity?: number;
  readonly semanticDelta?: PhysicPaintRotoPhysicalEditSemanticDelta;
  readonly historyProvenance?: PhysicPaintRotoPhysicalEditReplayProvenance;
  /**
   * Complete staged Loop Clip collection (Phase 43, D-29). When present, the
   * parent validates it fail-closed and delivers it to the store apply path
   * unchanged; when absent, the layer's current loopClips are preserved.
   */
  readonly loopClips?: readonly PhysicPaintRotoLoopClip[];
  /**
   * Complete staged rail-motion collection (Phase 59, MOTN-12). 59-01 D-05/D-06
   * places motion at document level, exactly like Loop Clips: the collection is
   * a complete value, so `undefined` preserves the target track's current
   * collection and an explicit array replaces it atomically. Motion is never a
   * per-frame payload, so it can never smuggle pixels or a sampled value.
   */
  readonly railMotions?: readonly PhysicPaintRotoRailMotionRecord[];
  /** Complete stable-key-owned incoming interpolation break collection. */
  readonly incomingInterpolationBreakKeyIds?: readonly string[];
}

type PhysicPaintRotoOrdinaryPhysicalEditApplyPayload = {
  [Kind in PhysicPaintRotoPhysicalEditIntent['kind']]: PhysicPaintRotoPhysicalEditApplyPayloadBase & {
    readonly operationKind: Kind;
    readonly intent: Extract<PhysicPaintRotoPhysicalEditIntent, { readonly kind: Kind }>;
  };
}[PhysicPaintRotoPhysicalEditIntent['kind']];

type PhysicPaintRotoSpecializedPhysicalEditApplyPayload = PhysicPaintRotoPhysicalEditApplyPayloadBase & {
  readonly operationKind: Exclude<PhysicPaintRotoPhysicalEditOperationKind, PhysicPaintRotoPhysicalEditIntent['kind']>;
  readonly intent?: never;
};

/**
 * Active physical apply payload. Ordinary mapping operations require the exact
 * typed resolver intent; specialized Play Script, interpolation, and replay
 * operations remain separate discriminants and cannot carry ordinary intent.
 */
export type PhysicPaintRotoPhysicalEditApplyPayload =
  | PhysicPaintRotoOrdinaryPhysicalEditApplyPayload
  | PhysicPaintRotoSpecializedPhysicalEditApplyPayload;

/**
 * Immutable real-key record carried by the generic apply payload. Composed
 * from the same strict allowlisted fields as the canonical physical model:
 * stable `keyId`, direct `appFrame`, and the rendered payload (`frameIndex`,
 * `appFrame`, `dataUrl`, `width`, `height`). No source/display provenance,
 * generated-cell discriminator, or timing override survives.
 */
export interface PhysicPaintRotoPhysicalEditRecord {
  readonly keyId: string;
  readonly appFrame: number;
  readonly payload: PhysicPaintRotoRealKeyPayload;
}

/**
 * 52.1 (Part 2) wire-only record reference. On the bridge, a real-key record
 * whose bytes are unchanged relative to the expected (parent-current) state
 * rides as a content-token ref instead of re-sending the full byte payload;
 * the parent resolves the ref against its own store before validation, so the
 * in-memory payload contract above never changes shape.
 */
export interface PhysicPaintRotoPhysicalEditRecordRef {
  readonly keyId: string;
  readonly appFrame: number;
  readonly refToken: string;
}

export function isPhysicPaintRotoPhysicalEditRecordRef(value: unknown): value is PhysicPaintRotoPhysicalEditRecordRef {
  if (!isRecord(value) || !hasOnlyKeys(value, ['keyId', 'appFrame', 'refToken'])) return false;
  return isBoundedPhysicalKeyId(value.keyId) && isNonNegativeInteger(value.appFrame) && isNonEmptyString(value.refToken);
}

/**
 * Active parent-authoritative physical-edit acknowledgement. The result
 * echoes the exact settlement tuple (operation ID, kind, layer,
 * launch/project context), staged and accepted revisions, selection, outcome,
 * semantic declaration for Duplicate/Paste, and replay provenance only for
 * Undo/Redo.
 */
export interface PhysicPaintRotoPhysicalEditApplyResult {
  readonly operationId: string;
  readonly kind: 'replace-roto-physical-map';
  readonly operationKind: PhysicPaintRotoPhysicalEditOperationKind;
  readonly layerId: string;
  readonly startFrame: number;
  readonly launchOperationId: string;
  readonly projectContextId?: string;
  readonly expectedRevision: string;
  readonly stagedRevision: string;
  readonly acceptedRevision: string | null;
  readonly interpolationMode: PhysicPaintRotoInterpolationMode;
  readonly selectedKeyId: string | null;
  readonly selectedAppFrame: number | null;
  /** Echo of the accepted complete physical cursor authority. */
  readonly cursorAppFrame: number;
  readonly appliedFrameCount: number;
  readonly ok: boolean;
  readonly error?: string;
  readonly semanticDelta?: PhysicPaintRotoPhysicalEditSemanticDelta;
  readonly historyProvenance?: PhysicPaintRotoPhysicalEditReplayProvenance;
  // studio-realm-divergence (nature: contract): the settlement return leg is
  // the correlation contract, not a document channel. It MUST NOT carry frame
  // bytes — `loopClips` used to be echoed here and made every `paste` settlement
  // too large to land inside PHYSICAL_EDIT_TIMEOUT_MS. The validator rejects a
  // result that carries it, so the contract fails loud at the boundary.
  /** Echo of the submitted incoming break collection when the payload carried one. */
  readonly incomingInterpolationBreakKeyIds?: readonly string[];
  /**
   * 59-15 (MOTN-10): optional scalar settlement metadata produced ONLY by a
   * two-sided rail-merge classification — the dropped rail id and its prior
   * app-frame span, delivered unchanged from the reconciler's drop report.
   * Never persisted: it does not join the document, the revision, any
   * fingerprint, the accepted-command snapshot, or a replay payload.
   */
  readonly railMotionMergeNotice?: PhysicPaintRailMotionMergeNotice;
}

const PHYSIC_PAINT_ROTO_PHYSICAL_KEY_ID_MAX_LENGTH = 256;

function isBoundedPhysicalKeyId(value: unknown): value is string {
  return isNonEmptyString(value) && value.length <= PHYSIC_PAINT_ROTO_PHYSICAL_KEY_ID_MAX_LENGTH;
}

function isPhysicPaintRailMotionMergeNotice(value: unknown): value is PhysicPaintRailMotionMergeNotice {
  if (!isRecord(value) || !hasOnlyKeys(value, ['railId', 'startFrame', 'endFrameExclusive'])) return false;
  return isBoundedPhysicalKeyId(value.railId)
    && isNonNegativeInteger(value.startFrame)
    && isNonNegativeInteger(value.endFrameExclusive)
    && value.endFrameExclusive > value.startFrame;
}

function isPhysicPaintRotoPhysicalEditOperationKind(value: unknown): value is PhysicPaintRotoPhysicalEditOperationKind {
  return value === 'insert-slot'
    || value === 'delete-slot'
    || value === 'delete-key'
    || value === 'delete-key-group'
    || value === 'delete-key-rail'
    || value === 'scissor-key-rail'
    || value === 'move-key-rail'
    || value === 'move-key'
    || value === 'move-key-group'
    || value === 'move-group'
    || value === 'force-spacing'
    || value === 'duplicate-key'
    || value === 'paste-key'
    || value === 'paste-key-group'
    || value === 'push-rails'
    || value === 'move-rails'
    || value === 'spacing-on-set'
    || value === 'play-script'
    || value === 'paint-group-frame'
    || value === 'delete-group-frame'
    || value === 'delete-group'
    || value === 'regenerate-group'
    || value === 'detach-action-groups'
    || value === 'delete-action-groups'
    || value === 'set-interpolation-enabled'
    || value === 'set-interpolation-mode'
    || value === 'delete-rails'
    || value === 'paste'
    || value === 'undo'
    || value === 'redo';
}

function isPhysicPaintRotoOrdinaryOperationKind(
  value: PhysicPaintRotoPhysicalEditOperationKind,
): value is PhysicPaintRotoPhysicalEditIntent['kind'] {
  return value === 'insert-slot'
    || value === 'delete-slot'
    || value === 'delete-key'
    || value === 'delete-key-group'
    || value === 'delete-key-rail'
    || value === 'scissor-key-rail'
    || value === 'move-key-rail'
    || value === 'move-key'
    || value === 'move-key-group'
    || value === 'move-group'
    || value === 'force-spacing'
    || value === 'duplicate-key'
    || value === 'paste-key'
    || value === 'paste-key-group'
    || value === 'push-rails'
    || value === 'move-rails'
    || value === 'spacing-on-set';
}

function isPhysicPaintRotoPhysicalEditPayload(value: unknown): value is PhysicPaintRotoPhysicalEditRecord['payload'] {
  return isPhysicPaintRotoRealKeyPayload(value);
}

export function isPhysicPaintRotoPhysicalOperationLeaseToken(
  value: unknown,
): value is PhysicPaintRotoPhysicalOperationLeaseToken {
  return isRecord(value)
    && hasOnlyKeys(value, ['projectContextId', 'layerId', 'trackId', 'generation', 'owner'])
    && isNonEmptyString(value.projectContextId)
    && isNonEmptyString(value.layerId)
    && isNonEmptyString(value.trackId)
    && Number.isSafeInteger(value.generation)
    && (value.generation as number) >= 1
    && (value.owner === 'exclusive' || value.owner === 'recovery');
}

function isLifecycleCompletePhysicPaintRotoLoopClip(value: unknown): value is PhysicPaintRotoLoopClip {
  return isPhysicPaintRotoLoopClip(value)
    && value.syncState !== undefined
    && value.provenanceState !== undefined
    && value.phaseOrigin !== undefined
    && value.originalEndExclusive !== undefined
    && value.visibleRanges !== undefined
    && value.frameOverrides !== undefined;
}

/**
 * Strict guard for {@link PhysicPaintRotoPhysicalEditRecord}. Rejects
 * non-records, unknown members, overlong identity, malformed payload, and a
 * payload placement that disagrees with the record's direct physical frame.
 */
export function isPhysicPaintRotoPhysicalEditRecord(value: unknown): value is PhysicPaintRotoPhysicalEditRecord {
  if (!isRecord(value)) return false;
  if (!hasOnlyKeys(value, ['keyId', 'appFrame', 'payload'])) return false;
  if (!isBoundedPhysicalKeyId(value.keyId)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  if (!isPhysicPaintRotoPhysicalEditPayload(value.payload)) return false;
  return value.payload.appFrame === value.appFrame;
}

function isUniqueBoundedPhysicalKeyIdCollection(value: unknown, allowEmpty = true): value is readonly string[] {
  return Array.isArray(value)
    && (allowEmpty || value.length > 0)
    && value.every(isBoundedPhysicalKeyId)
    && new Set(value).size === value.length;
}

function hasValidPhysicalRevisionTransition(value: Record<string, unknown>): boolean {
  return isNonEmptyString(value.previousRevision)
    && isNonEmptyString(value.nextRevision)
    && value.previousRevision !== value.nextRevision;
}

function isRotoRailSetCopyEntryValue(value: unknown): boolean {
  if (!isRecord(value) || !hasOnlyKeys(value, ['sourceKeyId', 'sourceAppFrame', 'payload', 'ownsIncomingBreak'])) return false;
  if (!isBoundedPhysicalKeyId(value.sourceKeyId)) return false;
  if (!isNonNegativeInteger(value.sourceAppFrame)) return false;
  if (typeof value.ownsIncomingBreak !== 'boolean') return false;
  return isPhysicPaintRotoPhysicalEditPayload(value.payload);
}

function isRotoRailSetCopyMemberValue(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.kind === 'key-rail') {
    if (!hasOnlyKeys(value, ['kind', 'firstKeyId', 'firstKeyFrame', 'entries', 'firstKeyOwnsIncomingBreak', 'sourceRailId'])) return false;
    if (!isBoundedPhysicalKeyId(value.firstKeyId)) return false;
    if (!isNonNegativeInteger(value.firstKeyFrame)) return false;
    if (typeof value.firstKeyOwnsIncomingBreak !== 'boolean') return false;
    // 59-15 Gate B: present only on a member that carries copied rail motion.
    if (value.sourceRailId !== undefined && !isBoundedPhysicalKeyId(value.sourceRailId)) return false;
    if (!Array.isArray(value.entries) || value.entries.length === 0) return false;
    return value.entries.every(isRotoRailSetCopyEntryValue);
  }
  if (value.kind === 'loop') {
    // 46 UAT R1/R5: loop members carry the resolver-resolved effective end and
    // an optional frozen finite repeat (infinity sources). Both must be
    // accepted by the semantic-delta validator or every paste payload rejects
    // at bad-semanticDelta.
    // WR-06: a loop member also carries its own source entries (the clip-owned
    // keys it materializes on cross-track paste) — without this key in the
    // whitelist every Option B paste payload rejects at bad-semanticDelta.
    if (!hasOnlyKeys(value, ['kind', 'loopId', 'placementStart', 'clip', 'effectiveEndExclusive', 'repeat', 'sourceEntries'])) return false;
    if (!isBoundedPhysicalKeyId(value.loopId)) return false;
    if (!isNonNegativeInteger(value.placementStart)) return false;
    if (!isNonNegativeInteger(value.effectiveEndExclusive)) return false;
    if (value.repeat !== undefined
      && (typeof value.repeat !== 'number' || !Number.isSafeInteger(value.repeat) || value.repeat < 1)) return false;
    if (!Array.isArray(value.sourceEntries)
      || !value.sourceEntries.every(isRotoRailSetCopyEntryValue)) return false;
    return isPhysicPaintRotoLoopClip(value.clip);
  }
  return false;
}

function isRotoRailSetCopyPayloadValue(value: unknown): boolean {
  if (!isRecord(value) || !hasOnlyKeys(value, ['anchorAppFrame', 'members', 'sourceTrackId', 'railMotions'])) return false;
  // 46-03 D-06: the track the set was copied from ('' = legacy, no track
  // context). Cross-track paste re-pointing keys off this field.
  if (typeof value.sourceTrackId !== 'string') return false;
  if (!isNonNegativeInteger(value.anchorAppFrame)) return false;
  // 59-15 Gate B: the frozen motion snapshot rides the payload.
  if (!isPhysicPaintRotoRailMotionCollection(value.railMotions)) return false;
  if (!Array.isArray(value.members) || value.members.length === 0) return false;
  return value.members.every(isRotoRailSetCopyMemberValue);
}

function isRotoRailSetFreshIdentityAllocationValue(value: unknown): boolean {
  if (!isRecord(value) || !hasOnlyKeys(value, ['keyIds', 'loopIds', 'railIds'])) return false;
  if (!isRecord(value.keyIds) || !isRecord(value.loopIds) || !isRecord(value.railIds)) return false;
  const keysValid = Object.entries(value.keyIds).every(([source, fresh]) => (
    isBoundedPhysicalKeyId(source) && isBoundedPhysicalKeyId(fresh)
  ));
  const loopsValid = Object.entries(value.loopIds).every(([source, fresh]) => (
    isBoundedPhysicalKeyId(source) && isBoundedPhysicalKeyId(fresh)
  ));
  // 59-15 Gate B: source railId -> destination railId for the animated members.
  const railsValid = Object.entries(value.railIds).every(([source, fresh]) => (
    isBoundedPhysicalKeyId(source) && isBoundedPhysicalKeyId(fresh)
  ));
  return keysValid && loopsValid && railsValid;
}

function isRotoRailSetPasteIdentityCollection(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every((entry) => {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['kind', 'id', 'firstFrame', 'effectiveEndExclusive'])) return false;
    if (entry.kind !== 'key-rail' && entry.kind !== 'loop') return false;
    if (!isBoundedPhysicalKeyId(entry.id)) return false;
    if (!isNonNegativeInteger(entry.firstFrame)) return false;
    if (!isNonNegativeInteger(entry.effectiveEndExclusive)) return false;
    return entry.effectiveEndExclusive > entry.firstFrame;
  });
}

function isRotoRailSetPasteSemanticDelta(value: Record<string, unknown>): boolean {
  if (!hasOnlyKeys(value, ['kind', 'payload', 'placementMode', 'destinationAppFrame', 'freshIdentityAllocation', 'identities', 'previousRevision', 'nextRevision'])) return false;
  if (value.placementMode !== 'paste' && value.placementMode !== 'duplicate') return false;
  if (value.destinationAppFrame !== null && !isNonNegativeInteger(value.destinationAppFrame)) return false;
  if (value.placementMode === 'paste' && value.destinationAppFrame === null) return false;
  if (!isRotoRailSetCopyPayloadValue(value.payload)) return false;
  if (!isRotoRailSetFreshIdentityAllocationValue(value.freshIdentityAllocation)) return false;
  if (!isRotoRailSetPasteIdentityCollection(value.identities)) return false;
  return hasValidPhysicalRevisionTransition(value);
}

export function isPhysicPaintRotoPhysicalEditSemanticDelta(value: unknown): value is PhysicPaintRotoPhysicalEditSemanticDelta {
  if (!isRecord(value)) return false;
  if (value.kind === 'duplicate-key') {
    return hasOnlyKeys(value, ['kind', 'sourceKeyId', 'newKeyId'])
      && isBoundedPhysicalKeyId(value.sourceKeyId)
      && isBoundedPhysicalKeyId(value.newKeyId)
      && value.sourceKeyId !== value.newKeyId;
  }
  if (value.kind === 'paste-key') {
    const railInsert = value.railInsert === true;
    if (!hasOnlyKeys(value, railInsert
      ? ['kind', 'destinationAppFrame', 'destinationKeyId', 'newKeyId', 'clipboardPayload', 'railInsert', 'trailingShift']
      : ['kind', 'destinationAppFrame', 'destinationKeyId', 'newKeyId', 'clipboardPayload'])) return false;
    if (!isNonNegativeInteger(value.destinationAppFrame)) return false;
    if (value.destinationKeyId !== null && !isBoundedPhysicalKeyId(value.destinationKeyId)) return false;
    if (value.newKeyId !== null && !isBoundedPhysicalKeyId(value.newKeyId)) return false;
    if ((value.destinationKeyId === null) === (value.newKeyId === null)) return false;
    if (railInsert) {
      if (value.destinationKeyId !== null) return false;
      if (!isNonNegativeInteger(value.trailingShift) || value.trailingShift < 1) return false;
    }
    return isPhysicPaintRotoPhysicalEditPayload(value.clipboardPayload);
  }
  if (value.kind === 'paste-key-group') {
    if (!hasOnlyKeys(value, ['kind', 'destinationAppFrame', 'entries'])) return false;
    if (!isNonNegativeInteger(value.destinationAppFrame)) return false;
    if (!Array.isArray(value.entries) || value.entries.length < 2) return false;
    return value.entries.every((entry) => {
      if (!isRecord(entry)) return false;
      if (!hasOnlyKeys(entry, ['payload', 'sourceAppFrame', 'sourceKeyId', 'newKeyId'])) return false;
      if (!isPhysicPaintRotoPhysicalEditPayload(entry.payload)) return false;
      if (!isNonNegativeInteger(entry.sourceAppFrame)) return false;
      if (!isBoundedPhysicalKeyId(entry.sourceKeyId)) return false;
      return isBoundedPhysicalKeyId(entry.newKeyId);
    });
  }
  if (value.kind === 'play-script') {
    if (!hasOnlyKeys(value, ['kind', 'affectedStartAppFrame', 'affectedEndAppFrame', 'expectedLayerCapacity', 'expectedLayerEndExclusive', 'proposedRecords', 'freshKeyIds', 'loopOnly', 'preserveSelection'])) return false;
    if (!isNonNegativeInteger(value.affectedStartAppFrame)) return false;
    if (value.loopOnly !== undefined && value.loopOnly !== true) return false;
    if (value.preserveSelection !== undefined && value.preserveSelection !== true) return false;
    if (value.loopOnly === true) {
      // Empty affected range convention: affectedEnd === affectedStart - 1
      // (may be -1 when the loop sits at frame 0).
      if (!Number.isInteger(value.affectedEndAppFrame) || value.affectedEndAppFrame !== value.affectedStartAppFrame - 1) return false;
    } else {
      if (!isNonNegativeInteger(value.affectedEndAppFrame)) return false;
      if (value.affectedEndAppFrame < value.affectedStartAppFrame) return false;
    }
    if (!isNonNegativeInteger(value.expectedLayerCapacity) || value.expectedLayerCapacity <= 0) return false;
    if (!isNonNegativeInteger(value.expectedLayerEndExclusive) || value.expectedLayerEndExclusive <= value.affectedEndAppFrame || value.expectedLayerEndExclusive > value.expectedLayerCapacity) return false;
    if (!Array.isArray(value.proposedRecords) || !value.proposedRecords.every(isPhysicPaintRotoPhysicalEditRecord)) return false;
    if (!Array.isArray(value.freshKeyIds) || !value.freshKeyIds.every(isBoundedPhysicalKeyId)) return false;
    return new Set(value.freshKeyIds).size === value.freshKeyIds.length;
  }
  if (value.kind === 'paint-group-frame') {
    return hasOnlyKeys(value, ['kind', 'groupId', 'appFrame', 'phaseAppFrame', 'affectedAppFrames', 'overrideKeyId', 'createdOverride', 'filledDeletedOccurrence', 'previousRevision', 'nextRevision'])
      && isBoundedPhysicalKeyId(value.groupId)
      && isNonNegativeInteger(value.appFrame)
      && isNonNegativeInteger(value.phaseAppFrame)
      && Array.isArray(value.affectedAppFrames)
      && value.affectedAppFrames.length > 0
      && value.affectedAppFrames.every(isNonNegativeInteger)
      && new Set(value.affectedAppFrames).size === value.affectedAppFrames.length
      && value.affectedAppFrames.includes(value.phaseAppFrame)
      && isBoundedPhysicalKeyId(value.overrideKeyId)
      && typeof value.createdOverride === 'boolean'
      && typeof value.filledDeletedOccurrence === 'boolean'
      && hasValidPhysicalRevisionTransition(value);
  }
  if (value.kind === 'delete-group-frame') {
    return hasOnlyKeys(value, ['kind', 'groupId', 'appFrame', 'phaseAppFrame', 'affectedAppFrames', 'cleanupKeyIds', 'previousRevision', 'nextRevision'])
      && isBoundedPhysicalKeyId(value.groupId)
      && isNonNegativeInteger(value.appFrame)
      && isNonNegativeInteger(value.phaseAppFrame)
      && Array.isArray(value.affectedAppFrames)
      && value.affectedAppFrames.length > 0
      && value.affectedAppFrames.every(isNonNegativeInteger)
      && new Set(value.affectedAppFrames).size === value.affectedAppFrames.length
      && value.affectedAppFrames.includes(value.phaseAppFrame)
      && isUniqueBoundedPhysicalKeyIdCollection(value.cleanupKeyIds)
      && hasValidPhysicalRevisionTransition(value);
  }
  if (value.kind === 'delete-group') {
    return hasOnlyKeys(value, ['kind', 'groupId', 'cleanupKeyIds', 'previousRevision', 'nextRevision'])
      && isBoundedPhysicalKeyId(value.groupId)
      && isUniqueBoundedPhysicalKeyIdCollection(value.cleanupKeyIds)
      && hasValidPhysicalRevisionTransition(value);
  }
  if (value.kind === 'delete-rails') {
    if (!hasOnlyKeys(value, ['kind', 'members', 'cleanupKeyIds', 'previousRevision', 'nextRevision'])) return false;
    if (!Array.isArray(value.members) || value.members.length === 0) return false;
    const seenRailIds = new Set<string>();
    for (const member of value.members) {
      if (!isRecord(member)) return false;
      if (member.kind === 'key-rail') {
        if (!hasOnlyKeys(member, ['kind', 'firstKeyId', 'keyIds'])) return false;
        if (!isBoundedPhysicalKeyId(member.firstKeyId)) return false;
        if (!hasUniqueBoundedPhysicalKeyIds(member.keyIds)) return false;
        if (member.keyIds[0] !== member.firstKeyId) return false;
        if (seenRailIds.has(member.firstKeyId)) return false;
        seenRailIds.add(member.firstKeyId);
      } else if (member.kind === 'loop') {
        if (!hasOnlyKeys(member, ['kind', 'loopId'])) return false;
        if (!isBoundedPhysicalKeyId(member.loopId)) return false;
        if (seenRailIds.has(member.loopId)) return false;
        seenRailIds.add(member.loopId);
      } else {
        return false;
      }
    }
    return isUniqueBoundedPhysicalKeyIdCollection(value.cleanupKeyIds)
      && hasValidPhysicalRevisionTransition(value);
  }
  if (value.kind === 'paste') {
    return isRotoRailSetPasteSemanticDelta(value);
  }
  if (value.kind === 'regenerate-group') {
    return hasOnlyKeys(value, ['kind', 'groupId', 'expectedActionRevision', 'cleanupKeyIds', 'previousRevision', 'nextRevision'])
      && isBoundedPhysicalKeyId(value.groupId)
      && isNonEmptyString(value.expectedActionRevision)
      && isUniqueBoundedPhysicalKeyIdCollection(value.cleanupKeyIds)
      && hasValidPhysicalRevisionTransition(value);
  }
  if (value.kind === 'detach-action-groups' || value.kind === 'delete-action-groups') {
    return hasOnlyKeys(value, ['kind', 'actionId', 'expectedActionRevision', 'affectedGroupIds', 'cleanupKeyIds', 'previousRevision', 'nextRevision'])
      && isBoundedPhysicalKeyId(value.actionId)
      && isNonEmptyString(value.expectedActionRevision)
      && isUniqueBoundedPhysicalKeyIdCollection(value.affectedGroupIds, false)
      && isUniqueBoundedPhysicalKeyIdCollection(value.cleanupKeyIds)
      && hasValidPhysicalRevisionTransition(value);
  }
  return false;
}

function operationSemanticDeltaIsValid(
  operationKind: PhysicPaintRotoPhysicalEditOperationKind,
  semanticDelta: unknown,
  allowMissingOnFailure = false,
): boolean {
  if (operationKind === 'duplicate-key'
    || operationKind === 'paste-key'
    || operationKind === 'paste-key-group'
    || operationKind === 'play-script'
    || operationKind === 'paint-group-frame'
    || operationKind === 'delete-group-frame'
    || operationKind === 'delete-group'
    || operationKind === 'delete-rails'
    || operationKind === 'paste'
    || operationKind === 'regenerate-group'
    || operationKind === 'detach-action-groups'
    || operationKind === 'delete-action-groups') {
    if (semanticDelta === undefined) return allowMissingOnFailure;
    return isPhysicPaintRotoPhysicalEditSemanticDelta(semanticDelta) && semanticDelta.kind === operationKind;
  }
  return semanticDelta === undefined;
}

/**
 * Strict guard for {@link PhysicPaintRotoPhysicalEditReplayProvenance}.
 * Rejects non-records, unknown members, malformed identifiers, and
 * unknown directions. Used by the payload/result validators to authorize
 * identity-changing Undo/Redo against the original accepted command.
 */
export function isPhysicPaintRotoPhysicalEditReplayProvenance(value: unknown): value is PhysicPaintRotoPhysicalEditReplayProvenance {
  if (!isRecord(value)) return false;
  if (!hasOnlyKeys(value, ['historyCommandId', 'historyDirection', 'sourceRevision', 'targetRevision'])) return false;
  if (!isNonEmptyString(value.historyCommandId)) return false;
  if (value.historyDirection !== 'undo' && value.historyDirection !== 'redo') return false;
  if (!isNonEmptyString(value.sourceRevision)) return false;
  if (!isNonEmptyString(value.targetRevision)) return false;
  return true;
}

/**
 * Strict guard for {@link PhysicPaintRotoPhysicalEditApplyPayload}. Rejects
 * non-records, unknown members, wrong kind, malformed operation/layer IDs,
 * missing expected revision, malformed records, and invalid selection
 * state. This is a closed allowlist validator: it does not normalize, alias,
 * or fall back to any move-era shape.
 *
 * Per Plan 36.14-05 Task 2: replay provenance is required when
 * `operationKind` is `'undo'` or `'redo'` and forbidden on ordinary
 * kinds; the validator rejects unknown fields and accepts only the two
 * directions.
 */
let debugApplyPayloadValidation = false;
/** Debug hook (46 UAT): toggle per-clause rejection logging for the apply-payload validator. */
export function setDebugApplyPayloadValidation(enabled: boolean): void {
  debugApplyPayloadValidation = enabled;
}
function failApplyPayload(clause: string): false {
  if (debugApplyPayloadValidation) {
    // eslint-disable-next-line no-console
    console.error(`[apply-payload-validation] rejected at clause: ${clause}`);
  }
  return false;
}

/**
 * Thin fail-closed guard over the 59-02 rail-motion parser. The parser is the
 * single shape authority (caps, allowlists, domains, grouped-Position pairing);
 * this guard never repairs, reorders or drops anything — it only answers
 * "would the parser accept this value?" so callers can reject before mutating.
 */
export function isPhysicPaintRotoRailMotionCollection(
  value: unknown,
): value is readonly PhysicPaintRotoRailMotionRecord[] {
  try {
    parsePhysicPaintRotoRailMotions(value);
    return true;
  } catch {
    return false;
  }
}

export function isPhysicPaintRotoPhysicalEditApplyPayload(value: unknown): value is PhysicPaintRotoPhysicalEditApplyPayload {
  if (!isRecord(value)) return failApplyPayload('not-record');
  if (!hasOnlyKeys(value, ['kind', 'operationId', 'operationKind', 'intent', 'layerId', 'trackId', 'leaseToken', 'startFrame', 'launchOperationId', 'projectContextId', 'expectedRevision', 'records', 'groupOverrideRecords', 'interpolationEnabled', 'interpolationMode', 'rotoBackground', 'selectedKeyId', 'selectedAppFrame', 'cursorAppFrame', 'beforeSelectedKeyId', 'beforeCursorAppFrame', 'targetCapacity', 'semanticDelta', 'historyProvenance', 'loopClips', 'railMotions', 'incomingInterpolationBreakKeyIds'])) return failApplyPayload('unknown-keys');
  if (value.kind !== 'replace-roto-physical-map') return failApplyPayload('wrong-kind');
  if (!isNonEmptyString(value.operationId)) return failApplyPayload('bad-operationId');
  if (!isNonEmptyString(value.trackId)) return failApplyPayload('bad-trackId');
  if (!isPhysicPaintRotoPhysicalEditOperationKind(value.operationKind)) return failApplyPayload('bad-operationKind');
  const intent = value.intent;
  const isOrdinary = isPhysicPaintRotoPhysicalEditIntent(intent);
  if (isOrdinary) {
    if (intent.kind !== value.operationKind) return failApplyPayload('intent-kind-mismatch');
  } else if (intent !== undefined || isPhysicPaintRotoOrdinaryOperationKind(value.operationKind)) return failApplyPayload('intent-undefined-mismatch');
  if (!isNonEmptyString(value.layerId)) return failApplyPayload('bad-layerId');
  if (!isPhysicPaintRotoPhysicalOperationLeaseToken(value.leaseToken)) return failApplyPayload('bad-leaseToken');
  if (value.leaseToken.layerId !== value.layerId) return failApplyPayload('lease-layer-mismatch');
  if (value.leaseToken.trackId !== value.trackId) return failApplyPayload('lease-track-mismatch');
  if (!isNonNegativeInteger(value.startFrame)) return failApplyPayload('bad-startFrame');
  if (!isNonEmptyString(value.launchOperationId)) return failApplyPayload('bad-launchOperationId');
  if (value.projectContextId !== undefined && !isNonEmptyString(value.projectContextId)) return failApplyPayload('bad-projectContextId');
  if (value.projectContextId !== undefined
    && value.leaseToken.projectContextId !== value.projectContextId) return failApplyPayload('lease-projectContext-mismatch');
  if (!isNonEmptyString(value.expectedRevision)) return failApplyPayload('bad-expectedRevision');
  if (!Array.isArray(value.records) || !value.records.every(isPhysicPaintRotoPhysicalEditRecord)) return failApplyPayload('bad-records');
  if (value.groupOverrideRecords !== undefined
    && (!Array.isArray(value.groupOverrideRecords) || !value.groupOverrideRecords.every(isPhysicPaintRotoPhysicalEditRecord))) return failApplyPayload('bad-groupOverrideRecords');
  if (value.loopClips !== undefined && (!Array.isArray(value.loopClips) || !value.loopClips.every(isLifecycleCompletePhysicPaintRotoLoopClip))) return failApplyPayload('bad-loopClips');
  if (value.railMotions !== undefined && !isPhysicPaintRotoRailMotionCollection(value.railMotions)) return failApplyPayload('bad-railMotions');
  if (value.incomingInterpolationBreakKeyIds !== undefined && (!Array.isArray(value.incomingInterpolationBreakKeyIds) || !value.incomingInterpolationBreakKeyIds.every(isBoundedPhysicalKeyId))) return failApplyPayload('bad-incomingBreaks');
  if (typeof value.interpolationEnabled !== 'boolean') return failApplyPayload('bad-interpolationEnabled');
  if (value.interpolationMode !== 'duplicate' && value.interpolationMode !== 'blend') return failApplyPayload('bad-interpolationMode');
  if (value.operationKind === 'play-script') {
    if (!isPhysicPaintRotoBackgroundMetadata(value.rotoBackground)) return failApplyPayload('bad-rotoBackground');
  } else if (value.rotoBackground !== undefined) return failApplyPayload('unexpected-rotoBackground');
  if (value.selectedKeyId !== null && !isBoundedPhysicalKeyId(value.selectedKeyId)) return failApplyPayload('bad-selectedKeyId');
  if (value.selectedAppFrame !== null && !isNonNegativeInteger(value.selectedAppFrame)) return failApplyPayload('bad-selectedAppFrame');
  if ((value.selectedKeyId === null) !== (value.selectedAppFrame === null)) return failApplyPayload('selected-mismatch');
  if (!isNonNegativeInteger(value.cursorAppFrame)) return failApplyPayload('bad-cursorAppFrame');
  // studio-undo-replay-mismatch: the captured pre-edit selection rides forward
  // edits only, as a pair. Replays carry their target snapshot instead.
  if ((value.beforeSelectedKeyId === undefined) !== (value.beforeCursorAppFrame === undefined)) return failApplyPayload('before-selection-pair-mismatch');
  if (value.beforeSelectedKeyId !== undefined) {
    if (value.beforeSelectedKeyId !== null && !isBoundedPhysicalKeyId(value.beforeSelectedKeyId)) return failApplyPayload('bad-beforeSelectedKeyId');
    if (!isNonNegativeInteger(value.beforeCursorAppFrame)) return failApplyPayload('bad-beforeCursorAppFrame');
    if (value.operationKind === 'undo' || value.operationKind === 'redo') return failApplyPayload('unexpected-beforeSelection');
  }
  if (value.targetCapacity !== undefined) {
    // Quick 261019-mj2: only a gap insert may raise capacity. Replay kinds and
    // every other operation carry no targetCapacity.
    if (value.operationKind !== 'insert-slot') return failApplyPayload('unexpected-targetCapacity');
    if (!isOrdinary || intent === undefined || intent.kind !== 'insert-slot') return failApplyPayload('targetCapacity-intent-mismatch');
    if (!isPhysicPaintRotoPhysicalEditTargetCapacity(value.targetCapacity)) return failApplyPayload('bad-targetCapacity');
  }
  if (!operationSemanticDeltaIsValid(value.operationKind, value.semanticDelta)) return failApplyPayload('bad-semanticDelta');
  const isReplay = value.operationKind === 'undo' || value.operationKind === 'redo';
  if (isReplay) {
    if (!isPhysicPaintRotoPhysicalEditReplayProvenance(value.historyProvenance)) return failApplyPayload('bad-historyProvenance');
    if (value.historyProvenance.historyDirection !== value.operationKind) return failApplyPayload('history-direction-mismatch');
  } else {
    if (value.historyProvenance !== undefined) return failApplyPayload('unexpected-historyProvenance');
  }
  return true;
}

/**
 * Strict guard for {@link PhysicPaintRotoPhysicalEditApplyResult}. Rejects
 * non-records, unknown members, wrong kind, malformed settlement tuple, and
 * missing accepted revision on success.
 *
 * Per Plan 36.14-05 Task 2: replay provenance is required on the result
 * when `operationKind` is `'undo'` or `'redo'` and forbidden on ordinary
 * kinds; the validator mirrors the payload contract.
 */
export function isPhysicPaintRotoPhysicalEditApplyResult(value: unknown): value is PhysicPaintRotoPhysicalEditApplyResult {
  if (!isRecord(value)) return false;
  // studio-realm-divergence (nature: contract): `loopClips` is deliberately NOT
  // an allowed key. A settlement result carrying frame bytes is a contract
  // violation and is rejected here rather than shipped (fail loud at the edge).
  if (!hasOnlyKeys(value, ['operationId', 'kind', 'operationKind', 'layerId', 'startFrame', 'launchOperationId', 'projectContextId', 'expectedRevision', 'stagedRevision', 'acceptedRevision', 'interpolationMode', 'selectedKeyId', 'selectedAppFrame', 'cursorAppFrame', 'appliedFrameCount', 'ok', 'error', 'semanticDelta', 'historyProvenance', 'incomingInterpolationBreakKeyIds', 'railMotionMergeNotice'])) return false;
  if (value.kind !== 'replace-roto-physical-map') return false;
  if (!isNonEmptyString(value.operationId)) return false;
  if (!isPhysicPaintRotoPhysicalEditOperationKind(value.operationKind)) return false;
  if (!isNonEmptyString(value.layerId)) return false;
  if (!isNonNegativeInteger(value.startFrame)) return false;
  if (!isNonEmptyString(value.launchOperationId)) return false;
  if (value.projectContextId !== undefined && !isNonEmptyString(value.projectContextId)) return false;
  if (!isNonEmptyString(value.expectedRevision)) return false;
  if (!isNonEmptyString(value.stagedRevision)) return false;
  if (value.acceptedRevision !== null && !isNonEmptyString(value.acceptedRevision)) return false;
  if (value.interpolationMode !== 'duplicate' && value.interpolationMode !== 'blend') return false;
  if (value.selectedKeyId !== null && !isBoundedPhysicalKeyId(value.selectedKeyId)) return false;
  if (value.selectedAppFrame !== null && !isNonNegativeInteger(value.selectedAppFrame)) return false;
  if ((value.selectedKeyId === null) !== (value.selectedAppFrame === null)) return false;
  if (!isNonNegativeInteger(value.cursorAppFrame)) return false;
  if (!isNonNegativeInteger(value.appliedFrameCount)) return false;
  if (typeof value.ok !== 'boolean') return false;
  if (value.error !== undefined && typeof value.error !== 'string') return false;
  if (value.incomingInterpolationBreakKeyIds !== undefined && (!Array.isArray(value.incomingInterpolationBreakKeyIds) || !value.incomingInterpolationBreakKeyIds.every(isBoundedPhysicalKeyId))) return false;
  // 59-15 (MOTN-10): the merge-drop notice is authorized only on an ordinary
  // accepted settlement. A failed result and a replay result (which carries an
  // explicit collection, so reconciliation is bypassed) must never carry it.
  if (value.railMotionMergeNotice !== undefined) {
    if (!isPhysicPaintRailMotionMergeNotice(value.railMotionMergeNotice)) return false;
    if (!value.ok) return false;
    if (value.operationKind === 'undo' || value.operationKind === 'redo') return false;
  }
  if (value.ok && value.acceptedRevision === null) return false;
  if (!value.ok && value.acceptedRevision !== null) return false;
  if (!operationSemanticDeltaIsValid(value.operationKind, value.semanticDelta, !value.ok)) return false;
  const isReplay = value.operationKind === 'undo' || value.operationKind === 'redo';
  if (isReplay) {
    if (!isPhysicPaintRotoPhysicalEditReplayProvenance(value.historyProvenance)) return false;
    if (value.historyProvenance.historyDirection !== value.operationKind) return false;
  } else {
    if (value.historyProvenance !== undefined) return false;
  }
  return true;
}
const FORBIDDEN_APPLY_FIELDS = new Set(['engine', 'internals', 'strokes']);

export type PhysicPaintApplyKind = 'apply-canvas' | 'delete-roto-frame' | 'replace-roto-key-frames' | 'replace-roto-physical-map' | 'update-roto-interpolation-settings' | 'update-roto-playback-settings';
export type PhysicPaintRotoFrameSource = 'real-key' | 'generated-interpolation' | 'background-only-support';
/**
 * 56-05 (PAPER-01): the Studio paper library joins the background metadata —
 * `paper/<id>` library textures are first-class alongside the legacy
 * canvas1/2/3 aliases.
 */
export type PhysicPaintRotoBackgroundMode =
  | 'transparent'
  | 'white'
  | 'canvas1'
  | 'canvas2'
  | 'canvas3'
  | `paper/${string}`;

export interface PhysicPaintRotoBackgroundMetadata {
  background: PhysicPaintRotoBackgroundMode;
  grainStrength: number;
  color?: string;
  /**
   * 260923-bcm: paper pattern scale (1 = natural tile). OPTIONAL member —
   * consumers normalize with `?? 1` (optional-member idiom).
   */
  grainScale?: number;
  /**
   * quick 261222-tgt: paper-level emboss amplitude (uPaperEmboss, 0..2,
   * default 0.3). OPTIONAL member — consumers normalize with `paperEmboss ?? 0.3`.
   */
  paperEmboss?: number;
}

export interface PhysicPaintRotoPlaybackSettings {
  loop: boolean;
  fps: number;
}

export interface PhysicPaintRotoSegmentSpacingOverride {
  fromSourceFrame: number;
  toSourceFrame: number;
  inBetweenCount: number;
}

export interface PhysicPaintRotoInterpolationSettings {
  enabled: boolean;
  inBetweenCount: number;
  mode: PhysicPaintRotoInterpolationMode;
  deform: number;
  position: number;
  rotation?: number;
  scale?: number;
  segmentSpacingOverrides?: PhysicPaintRotoSegmentSpacingOverride[];
}

export interface PhysicPaintRotoCacheFrame extends PhysicPaintRenderedFrame {
  source: PhysicPaintRotoFrameSource;
  nearestRealKeyFrame?: number;
  sourceFrame?: number;
  displayFrame?: number;
  fromSourceFrame?: number;
  toSourceFrame?: number;
  interpolationT?: number;
  backgroundOnly?: boolean;
  onionBytes?: Uint8Array;
}

/**
 * quick-260922-al1: one live physic-paint layer as the Studio realm sees it —
 * the id the Scripts panel filter matches rows against, and the LIVE name both
 * the filter entries and the provenance line render. The child realm owns no
 * layer list of its own, so this travels on the project-context channel.
 */
export interface PhysicPaintProjectContextLayer {
  id: string;
  name: string;
}

export interface PhysicPaintProjectContext {
  name: string;
  saved: boolean;
  contextId: string;
  /**
   * quick-261023-l35: the DURABLE package identity (`projectStore.projectId`,
   * the manifest's projectId), unlike `contextId` which rotates on every
   * project open. The Studio script snapshot cache is keyed by it
   * (`<app_data_dir>/studio-script-snapshots/<projectId>/...`), so a rotated
   * context can never orphan or mix a snapshot.
   */
  projectId?: string;
  /** Opaque Rust capability forwarded only to the trusted Physics Paint webview. */
  scriptLibraryAuthority?: string;
  /** Live physic-paint layers; absent means the child renders All-only with snapshotted provenance. */
  layers?: readonly PhysicPaintProjectContextLayer[];
  /** The main realm's stored Scripts-panel scope: `'all'` or a live layer id. */
  scriptScope?: string;
}

/**
 * quick-260922-al1: the child→main request that reads (and optionally writes)
 * the project context. `scriptScope` is OPTIONAL ON PURPOSE — the mount pull
 * carries NO scope, so reopening the Studio is a read-only republish and can
 * never reset the main realm's stored scope to the child's default. The request
 * names no layer data; the main realm resolves everything itself.
 */
export interface PhysicPaintProjectContextRequest {
  operationId: string;
  scriptScope?: string;
}

export interface PhysicPaintProjectContextRequestMessage {
  type: 'physic-paint:project-context-request';
  payload: PhysicPaintProjectContextRequest;
}

/** Closed plain-data physical document carried by launch and bridge envelopes. */
export interface PhysicPaintRotoPhysicalDocumentPayload {
  readonly capacity: number;
  /** Authoritative current parent/layer end, independently derived from sequence timing. */
  readonly layerEndExclusive: number;
  readonly records: readonly PhysicPaintRotoPhysicalEditRecord[];
  readonly groupOverrideRecords?: readonly PhysicPaintRotoPhysicalEditRecord[];
  readonly interpolationEnabled: boolean;
  readonly interpolationMode: PhysicPaintRotoInterpolationMode;
  readonly scriptMotion: {
    readonly deformation: number;
    readonly position: number;
  };
  readonly background: PhysicPaintRotoBackgroundMetadata | null;
  readonly selectedKeyId: string | null;
  readonly cursorAppFrame: number;
  readonly revision: string;
  /** Additive Loop Clip collection (Phase 43, D-29); absent means empty. */
  readonly loopClips?: readonly PhysicPaintRotoLoopClip[];
  /** Stable-key-owned incoming interpolation breaks; absent means empty. */
  readonly incomingInterpolationBreakKeyIds?: readonly string[];
}

export interface EfxPaintAudioPreviewTrack {
  id: string;
  assetUrl: string;
  offsetFrame: number;
  inFrame: number;
  outFrame: number;
  slipOffset: number;
  fadeInFrames: number;
  fadeOutFrames: number;
  volume: number;
  muted: boolean;
  fadeInCurve: FadeCurve;
  fadeOutCurve: FadeCurve;
}

export interface EfxPaintAudioPreviewContext {
  revision: number;
  fps: number;
  tracks: EfxPaintAudioPreviewTrack[];
}

/**
 * One ref into a placed document sound clip — `clipId` is the PLACED clip's
 * own `DocumentSoundClip.id` (261008-ig1 two-identity law: never the shared
 * `sourceId` of the imported file), plus an `efxasset://` URL, never bytes,
 * never a filePath. Closed keys: exactly {clipId, assetUrl}.
 */
export interface PhysicPaintDocumentAudioClipRef {
  clipId: string;
  assetUrl: string;
}

/**
 * 52.5-01a (Q1, T-52.5-08) reshaped (dup-clip-plays-audios-0, 261008-ig1
 * D-01 follow-up): the CLOSED document sound section now carries EVERY placed
 * clip — one ref per `audios[]` member keyed by its own id — under a single
 * monotonic `revision` for the whole list. Rides the launch alongside
 * `audioPreview`; `null` (section absent) still clears the child's store.
 */
export interface PhysicPaintDocumentAudioSection {
  revision: number;
  clips: PhysicPaintDocumentAudioClipRef[];
}

export interface PhysicPaintLaunchContext {
  operationId: string;
  layerId: string;
  project?: PhysicPaintProjectContext;
  startFrame: number;
  layerName?: string;
  workflowLabel?: string;
  width?: number;
  height?: number;
  fps?: number;
  /** v1.0 document carrier (D-03): the launch IS the document, no fetch round-trip. */
  document?: EfxPaintDocumentPayload;
  rotoPlayback?: PhysicPaintRotoPlaybackSettings;
  audioPreview?: EfxPaintAudioPreviewContext;
  /** 52.5-01a: closed document sound section (absent when the layer has no sound clip). */
  documentAudio?: PhysicPaintDocumentAudioSection;
}

export interface PhysicPaintFrameSyncMessage {
  type: 'physic-paint:seek-frame';
  frame: number;
}

export interface PhysicPaintStateSaveRequest {
  operationId: string;
  filename: string;
  contents: string;
}

export interface PhysicPaintStateSaveResult {
  operationId: string;
  status: 'saved' | 'cancelled' | 'error';
  error?: string;
}

export interface PhysicPaintRenderedFrame {
  /** Generated sequence-local frame index. For still applies this is 0. */
  frameIndex: number;
  /** Editor timeline frame that should receive this rendered output. */
  appFrame: number;
  /** Rendered WebP-lossless output only (compact bytes, D-05/D-18). Editable stroke/engine state is never transported here. */
  bytes: Uint8Array;
  /** Canonical sidecar ref (D-08): refs-only load returns this path with empty bytes; the decode path fetches bytes on demand. */
  cachePath?: string;
  width?: number;
  height?: number;
  /** Roto cache provenance; generated frames are render-only and never editable. */
  source?: PhysicPaintRotoFrameSource;
  nearestRealKeyFrame?: number;
}

export interface PhysicPaintApplyCanvasPayload {
  kind: 'apply-canvas';
  operationId: string;
  layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  trackId: string;
  startFrame: number;
  sourceFrame?: number;
  displayFrame?: number;
  renderedFrame: PhysicPaintRenderedFrame;
  backgroundOnly?: boolean;
  onionBytes?: Uint8Array;
  rotoBackground?: PhysicPaintRotoBackgroundMetadata;
  rotoInterpolationSettings?: PhysicPaintRotoInterpolationSettings;
  closeWindowAfterApply?: boolean;
}

export interface PhysicPaintDeleteRotoFramePayload {
  kind: 'delete-roto-frame';
  operationId: string;
  layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  trackId: string;
  startFrame: number;
  sourceFrame?: number;
}

export interface PhysicPaintReplaceRotoKeyFramesPayload {
  kind: 'replace-roto-key-frames';
  operationId: string;
  layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  trackId: string;
  startFrame: number;
  projectContextId?: string;
  frameCount?: number;
  expectedLayerEndExclusive?: number;
  expectedRotoRevision?: string;
  /** 46-04: captured deterministic track revision the commit gate revalidates (capture-then-revalidate, T-46-10). */
  expectedTrackRevision?: string;
  /** 46-04: captured deterministic document revision the commit gate revalidates (capture-then-revalidate). */
  expectedDocumentRevision?: string;
  frames: PhysicPaintRotoCacheFrame[];
  rotoBackground?: PhysicPaintRotoBackgroundMetadata;
  rotoInterpolationSettings?: PhysicPaintRotoInterpolationSettings;
}

export interface PhysicPaintRotoAuthorityRequest {
  operationId: string;
  projectContextId: string;
  layerId: string;
  canonicalStart: number;
  /** 46-04: stable UUID of the internal track the authority fingerprints (never the live active track). */
  trackId: string;
  /**
   * 261031-dm1: ask for key identities only (no raster bytes). Absent is the
   * full payload mode every other consumer reads; only the literal `true` is
   * accepted, and any other value fails the whole request before store reads.
   */
  identitiesOnly?: true;
}

export interface PhysicPaintRotoAuthorityResult {
  operationId: string;
  ok: boolean;
  projectContextId: string;
  layerId: string;
  canonicalStart: number;
  /** 46-04: the requested track identity, echoed on every success AND failure. */
  trackId: string;
  /** 46-04: deterministic track revision (buildEfxPaintTrackRevision) of the requested track; empty when the track was unreachable. */
  trackRevision: string;
  /** 46-04: deterministic document revision (buildEfxPaintDocumentRevision) of the parent document; empty when the document was unreachable. */
  documentRevision: string;
  layerEndExclusive: number;
  capacity: number;
  physicalCapacity: number;
  rotoRevision: string;
  physicalRevision: string;
  physicalRecords: readonly PhysicPaintRotoPhysicalEditRecord[];
  interpolationEnabled: boolean;
  interpolationMode: PhysicPaintRotoInterpolationMode;
  frames: PhysicPaintRotoCacheFrame[];
  interpolationSettings: PhysicPaintRotoInterpolationSettings;
  /**
   * 261031-dm1: echoed from the request. When true, `physicalRecords` carry
   * identities only (`{ frameIndex, appFrame }`) and `frames` is empty — any
   * bytes-needing consumer MUST fail closed instead of publishing them.
   */
  identitiesOnly?: true;
  error?: string;
}

export interface PhysicPaintRotoAuthorityRequestMessage {
  type: 'physic-paint:roto-authority-request';
  payload: PhysicPaintRotoAuthorityRequest;
}

export interface PhysicPaintRotoAuthorityResultMessage {
  type: 'physic-paint:roto-authority-result';
  payload: PhysicPaintRotoAuthorityResult;
}

export interface PhysicPaintUpdateRotoInterpolationSettingsPayload {
  kind: 'update-roto-interpolation-settings';
  operationId: string;
  layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  trackId: string;
  startFrame: number;
  settings: PhysicPaintRotoInterpolationSettings;
}

export interface PhysicPaintUpdateRotoPlaybackSettingsPayload {
  kind: 'update-roto-playback-settings';
  operationId: string;
  layerId: string;
  /** 46-01: stable UUID of the target internal track (never an array index). */
  trackId: string;
  startFrame: number;
  settings: PhysicPaintRotoPlaybackSettings;
}

/**
 * Active apply payload for the generic acknowledged physical-edit
 * transaction (Plan 36.14-04 Task 3). Replaces the move-era use of
 * `replace-roto-key-frames` for the acknowledged move path; non-acknowledged
 * insert/delete/duplicate/paste operations continue to use
 * `replace-roto-key-frames` until Plans 36.14-06 through 36.14-08 migrate
 * them. The parent revalidates project/launch/layer identity, expected
 * revision, complete records, unique identity/frame placement, payload
 * ownership, capacity, interpolation, and selected identity before one
 * store replacement.
 */
export type PhysicPaintReplaceRotoPhysicalMapPayload = PhysicPaintRotoPhysicalEditApplyPayload;

export type PhysicPaintApplyPayload = PhysicPaintApplyCanvasPayload | PhysicPaintDeleteRotoFramePayload | PhysicPaintReplaceRotoKeyFramesPayload | PhysicPaintReplaceRotoPhysicalMapPayload | PhysicPaintUpdateRotoInterpolationSettingsPayload | PhysicPaintUpdateRotoPlaybackSettingsPayload;

export interface PhysicPaintGenericApplyResult {
  operationId: string;
  kind: PhysicPaintApplyKind;
  layerId: string;
  startFrame: number;
  appliedFrameCount: number;
  ok: boolean;
  error?: string;
}

/** Physical results use the exact parent-authoritative acknowledgement shape. */
export type PhysicPaintApplyResult = PhysicPaintGenericApplyResult | PhysicPaintRotoPhysicalEditApplyResult;

export interface PhysicPaintApplyResultMessage {
  type: 'physic-paint:apply-result';
  payload: PhysicPaintApplyResult;
}

export type PhysicPaintScriptLibraryKind = 'scan' | 'save' | 'load' | 'rename' | 'delete';
export type PhysicPaintScriptLibraryRequest =
  | { kind: 'scan'; operationId: string }
  | { kind: 'save'; operationId: string; script: PersistedRotoScriptAnyV1 }
  | { kind: 'load'; operationId: string; scriptId: string }
  | { kind: 'rename'; operationId: string; scriptId: string; expectedRevision: string; name: string }
  | { kind: 'delete'; operationId: string; scriptId: string; expectedRevision: string };

export interface PhysicPaintScriptLibraryDiagnostic {
  code: string;
  message: string;
  filename?: string;
}

export interface PhysicPaintScriptLibraryResult {
  operationId: string;
  kind: PhysicPaintScriptLibraryKind;
  ok: boolean;
  rows: RotoScriptLibraryRow[];
  skippedInvalidCount: number;
  diagnostics: PhysicPaintScriptLibraryDiagnostic[];
  script?: PersistedRotoScriptAnyV1;
  error?: string;
}

export interface PhysicPaintScriptLibraryRequestMessage {
  type: 'physic-paint:script-library-request';
  payload: PhysicPaintScriptLibraryRequest;
}

export interface PhysicPaintScriptLibraryResultMessage {
  type: 'physic-paint:script-library-result';
  payload: PhysicPaintScriptLibraryResult;
}

/**
 * 49-04 (Task 1): the image-library request/result pair that fills the Studio
 * realm's empty imageStore (Pitfall 2). The Studio webview requests
 * `{ images: MceImageRef[], projectDir: string }` from the main webview — the
 * authoritative imageStore realm — so the scoped asset picker can render the
 * project library and legally import new images inside it (Pitfall 3).
 */
export interface PhysicPaintImageLibraryRequest {
  operationId: string;
  /** 52.5-01a (Q2, D-03): selects the listing/filter target only — no parallel import path. 65-05 (D-01): decal joins the gallery kinds. */
  kind?: 'image' | 'audio' | 'decal';
}

/** 261009-ofk: an audio library ref carried as the absolute on-disk path (disk reference — never copied into the package). */
export interface PhysicPaintAudioAssetRef {
  id: string;
  name: string;
  sourcePath: string;
}

export interface PhysicPaintImageLibraryResult {
  operationId: string;
  ok: boolean;
  images: MceImageRef[];
  projectDir: string;
  /** 52.5-01a: present only for `kind: 'audio'` listings. */
  audioAssets?: PhysicPaintAudioAssetRef[];
  /** 65-05 (D-03, D-15): decal library refs by absolute path, present for the image/decal listing. */
  decalRefs?: MceLibraryImageRef[];
  /**
   * Phase 67 (PROJ-13): the converted decal sets behind those refs (maps incl.
   * the Height path). The Studio realm's relief deposit and Relief depth gate
   * read `imageStore.decalSets` — the refs alone carry no map paths.
   */
  decalSets?: MceDecalSet[];
  error?: string;
}

export interface PhysicPaintImageLibraryRequestMessage {
  type: 'physic-paint:image-library-request';
  payload: PhysicPaintImageLibraryRequest;
}

export interface PhysicPaintImageLibraryResultMessage {
  type: 'physic-paint:image-library-result';
  payload: PhysicPaintImageLibraryResult;
}

/**
 * 67-UAT: remove one library item from the main realm's imageStore — an
 * imported image (`kind: 'image'`) or a converted decal set
 * (`kind: 'decal'`) — so the gallery can drop an import and retry. Mirrors
 * the image-library request/result pair; the Studio re-requests the listing
 * after a removal.
 */
export interface PhysicPaintImageLibraryRemoveRequest {
  operationId: string;
  kind: 'image' | 'decal';
  id: string;
}

export interface PhysicPaintImageLibraryRemoveResult {
  operationId: string;
  ok: boolean;
  error?: string;
}

export interface PhysicPaintImageLibraryRemoveRequestMessage {
  type: 'physic-paint:image-library-remove-request';
  payload: PhysicPaintImageLibraryRemoveRequest;
}

export interface PhysicPaintImageLibraryRemoveResultMessage {
  type: 'physic-paint:image-library-remove-result';
  payload: PhysicPaintImageLibraryRemoveResult;
}

export function isPhysicPaintImageLibraryRemoveRequest(
  value: unknown,
): value is PhysicPaintImageLibraryRemoveRequest {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, ['operationId', 'kind', 'id'])
      && isBoundedOperationId(value.operationId)
      && (value.kind === 'image' || value.kind === 'decal')
      && isNonEmptyString(value.id),
  );
}

export function isPhysicPaintImageLibraryRemoveResult(
  value: unknown,
): value is PhysicPaintImageLibraryRemoveResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'error'])) return false;
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  return value.error === undefined || typeof value.error === 'string';
}

/**
 * quick-260921-bjm: the image-import request/result pair — the missing
 * child→main leg. The scoped picker's Import ran in the STUDIO webview, so it
 * wrote that realm's own `imageStore` module instance: a different module
 * instance from the main webview's, and never the one that feeds the persisted
 * manifest `images` array (`projectStore.buildMceProject` → `imageStore.toMceImages`).
 * The bytes landed in `<projectDir>/images/` (Rust `process_image`), the
 * library RECORD never left the child, and every clip/reference naming the ref
 * resolved `asset-not-found` on the next launch.
 *
 * The child now names the dialog-selected PATHS only; the MAIN realm — the one
 * that owns the library and the manifest — resolves its own destination
 * directory and answers with the post-import library snapshot. No format
 * change, no new IPC command: the existing save/open/hydration chain carries
 * the record.
 *
 * T-260921-bjm-01/03: the payload is whitelisted to `operationId` + `paths`
 * (a payload naming a destination directory is REJECTED at the boundary) and
 * every entry is non-empty, length-bounded, and count-bounded.
 */
export interface PhysicPaintImageImportRequest {
  operationId: string;
  paths: string[];
  /** 52.5-01a (Q2, D-03): selects the copy target (images/ vs audio/) inside the MAIN-realm handler. 65-05 (D-01): decal selects the pack conversion path. */
  kind?: 'image' | 'audio' | 'decal';
  /** 65-15 (CR-08): optional batch id registered by the picker for a decal conversion batch. */
  batchId?: number;
}

export interface PhysicPaintImageImportResult {
  operationId: string;
  ok: boolean;
  images: MceImageRef[];
  errors: string[];
  /** 52.5-01a: present only for `kind: 'audio'` imports (the copied asset refs). */
  audioAssets?: PhysicPaintAudioAssetRef[];
  /** 65-05 (D-03, D-15): converted decal library refs by absolute path, present for decal imports. */
  decalRefs?: MceLibraryImageRef[];
  error?: string;
}

export interface PhysicPaintImageImportRequestMessage {
  type: 'physic-paint:image-import-request';
  payload: PhysicPaintImageImportRequest;
}

export interface PhysicPaintImageImportResultMessage {
  type: 'physic-paint:image-import-result';
  payload: PhysicPaintImageImportResult;
}

/**
 * 63-05 (D-15 / D-20 / T-63-04): the brush-tip realm channels.
 *
 * The import pair is the SAME child→main shape as the image-import pair: the
 * Studio decodes the picked file and derives the 36,864-byte mask, then names
 * the mask and the file here; the MAIN realm encodes it, registers it, adds
 * the catalog entry and answers with the entry. The mask travels as base64
 * because `emitTo` JSON-serializes `Uint8Array` into an index object.
 *
 * The catalog pair is the project-context pattern applied to the brush state:
 * the main realm publishes ONE full snapshot of the machine library's rows
 * (each with its mask when the registry holds one), the Studio applies that
 * snapshot into its OWN module instances (`aquarelleBrushCatalog`,
 * `maskRegistry`), and pulls once on mount so a Studio re-booted by a layer
 * switch lists and paints the library's textures without a new import. The
 * library owns the WebP files on disk, so no stored-WebP leg travels.
 */
export interface PhysicPaintBrushImportRequest {
  operationId: string;
  fileName: string;
  /** Base64 of the derived mask; exactly TIP_MASK_BYTES after decode (T-63-04). */
  maskBase64: string;
}

/**
 * Why one import was refused on the wire. `library-failed` mirrors the
 * main-realm handler's native-library refusal (quick 261116-inu); `bad-mask`
 * and `bad-file-name` are its validation refusals; the last two are
 * synthesized by the child's request when the bridge is unavailable or the
 * bounded wait expires.
 */
export type PhysicPaintBrushImportFailureReason =
  | 'bad-mask'
  | 'bad-file-name'
  | 'encode-failed'
  | 'library-failed'
  | 'bridge-unavailable'
  | 'timed-out';

/** The import answer — correlation id plus status/identity only (T-63-04). */
export interface PhysicPaintBrushImportResult {
  operationId: string;
  ok: boolean;
  entry?: AquarelleTip;
  reason?: PhysicPaintBrushImportFailureReason;
}

/**
 * One machine-library row in the catalog snapshot. `digest` is the row's
 * content address (64 lower-case hex) and `textureRotation` is integer DEGREES
 * in -180..180 — both REQUIRED: they are the only way the Studio child realm
 * ever learns a row's digest and rotation. `maskBase64` is OPTIONAL so an
 * unavailable tip travels with no mask leg — its id also appears in
 * `unavailableTipIds`. quick 261116-inu: no WebP byte leg — the library owns
 * every stored file.
 */
export interface PhysicPaintBrushCatalogEntry {
  tip: AquarelleTip;
  digest: string;
  textureRotation: number;
  maskBase64?: string;
}

/**
 * One `${baseId}#vN` clone row in the catalog snapshot (quick 261212-p1x):
 * the BASE tip's id (the pickable, payload-carried identity), the variant
 * digit 0..3 (identity / H / V / HV flips) and the clone mask. `maskBase64`
 * is OPTIONAL exactly like the catalog entry's — a clone whose bytes the
 * sending realm does not hold travels without a mask.
 */
export interface PhysicPaintBrushCatalogCloneEntry {
  baseId: string;
  variant: number;
  maskBase64?: string;
}

/**
 * The ONE cross-realm machine-library snapshot; the revision is the staleness
 * key. `clones` is an OPTIONAL leg (quick 261212-p1x, the `maskBase64`
 * optional-member precedent): a sender with no clones omits it and older
 * payload shapes stay valid.
 */
export interface PhysicPaintBrushCatalogPayload {
  libraryRevision: number;
  entries: PhysicPaintBrushCatalogEntry[];
  unavailableTipIds: string[];
  clones?: PhysicPaintBrushCatalogCloneEntry[];
}

/**
 * quick 261202-m70 — ONE saved user brush response, shared by the store, the
 * bridge, the Rust home catalog and the `.mce`. `params` carries the canonical
 * stored values of every Paint-tab row the tool rendered at save time (the
 * fixed Grain row included; never `size`/`lift`); `sizePx` is the VISIBLE
 * integer Brush size in 1..512 (landing maps it back through the ONE px law);
 * `textureId` names the bound bundled tip or null for procedural.
 */
export interface PhysicPaintSavedBrushResponse {
  id: string;
  // quick 261225-hvk: the three save-surface tools — the Blender and the
  // Eraser own no saved-response family.
  tool: 'brush' | 'watercolor' | 'water';
  name: string;
  sizePx: number;
  params: Record<string, number>;
  textureId: string | null;
  /**
   * The factory response this snapshot was saved from — the shared preview's
   * identity. Absent on a legacy row (the UI falls back by tool); every new
   * save names it.
   */
  basePresetId?: string;
}

/** What the Studio captures for a save — Rust mints the id, so the draft never carries one. */
export interface PhysicPaintBrushResponseDraft {
  tool: PhysicPaintSavedBrushResponse['tool'];
  name: string;
  sizePx: number;
  params: Record<string, number>;
  textureId: string | null;
  basePresetId: string;
}

/**
 * quick 261202-m70: ONE child→main saved-response mutation. The Studio child
 * owns the save surface while the home catalog, its Rust IO and the store live
 * in the main realm — each operation travels as a request the owner applies.
 */
export type PhysicPaintBrushResponseMutation =
  | { operation: 'save'; entry: PhysicPaintBrushResponseDraft }
  | { operation: 'rename'; id: string; name: string }
  | { operation: 'delete'; id: string };

/** The cross-realm saved-response snapshot; the revision is the staleness key. */
export interface PhysicPaintBrushResponsesPayload {
  revision: number;
  entries: PhysicPaintSavedBrushResponse[];
}

/** The child's read-only pull for a fresh snapshot (mount + post-mutation pull). */
export interface PhysicPaintBrushResponsesRequest {
  operationId: string;
}

export interface PhysicPaintBrushResponseMutationRequest {
  operationId: string;
  mutation: PhysicPaintBrushResponseMutation;
}

/**
 * Why one saved-response mutation was refused on the wire. `invalid-request`
 * is the fail-closed answer to a request the guard refused whole;
 * `mutation-failed` collapses the native/IPC refusal unless Rust named a
 * specific cause (invalid-name … name-taken); the last two are synthesized by
 * the child's request when the bridge is unavailable or the bounded wait
 * expires.
 */
export type PhysicPaintBrushResponseMutationFailureReason =
  | 'invalid-request'
  | 'mutation-failed'
  | 'bridge-unavailable'
  | 'timed-out'
  | 'invalid-name'
  | 'invalid-tool'
  | 'invalid-size'
  | 'invalid-params'
  | 'invalid-texture'
  | 'invalid-base-preset'
  | 'catalog-full'
  | 'catalog-unreadable'
  | 'catalog-too-large'
  | 'unknown-id'
  | 'name-taken';

/** The mutation answer — correlation id plus status (the catalog itself is pulled). */
export interface PhysicPaintBrushResponseMutationResult {
  operationId: string;
  ok: boolean;
  reason?: PhysicPaintBrushResponseMutationFailureReason;
}

/** The child's read-only pull for a fresh snapshot (mount pull after a re-boot). */
export interface PhysicPaintBrushCatalogRequest {
  operationId: string;
}

/**
 * quick 261116-inu / Task 6: ONE child→main library mutation request.
 *
 * The Textures surfaces mount only in the Studio child realm while the machine
 * library, its store and its publisher live in the main realm. A delete (and
 * Task 10's rotation) therefore travels as a request the owner applies. The
 * renderer names a DIGEST only — never a path — and `textureRotation` is
 * integer DEGREES in -180..180 (never hundredths: `3700` exists only inside
 * the AQTL byte body).
 */
export type PhysicPaintBrushTextureMutation =
  | { operation: 'delete'; digest: string }
  | { operation: 'set-rotation'; digest: string; textureRotation: number };

export interface PhysicPaintBrushTextureMutationRequest {
  operationId: string;
  mutation: PhysicPaintBrushTextureMutation;
}

/**
 * Why one mutation was refused on the wire. `invalid-request` is the
 * fail-closed answer to a request the guard refused whole; `mutation-failed`
 * is the owner's native/IPC refusal; the last two are synthesized by the
 * child's request when the bridge is unavailable or the bounded wait expires.
 */
export type PhysicPaintBrushTextureMutationFailureReason =
  | 'invalid-request'
  | 'mutation-failed'
  | 'bridge-unavailable'
  | 'timed-out';

/**
 * The mutation answer — correlation id, status and the digest it named. The
 * digest is echoed as a bounded string (not re-validated as 64-hex) so a
 * refused request can still answer with whatever it sent.
 */
export interface PhysicPaintBrushTextureMutationResult {
  operationId: string;
  ok: boolean;
  digest: string;
  reason?: PhysicPaintBrushTextureMutationFailureReason;
}

export interface PhysicPaintReadinessState {
  ready: boolean;
  engineReady: boolean;
  canvasMounted: boolean;
  hasLaunchContext: boolean;
  bridgeAvailable: boolean;
  applying: boolean;
  missingReasons: string[];
  lastError?: string;
}

export function clampPhysicPaintFrameCount(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return PHYSIC_PAINT_DEFAULT_APPLY_FRAMES;
  const integer = Math.trunc(numeric);
  if (integer < PHYSIC_PAINT_MIN_APPLY_FRAMES) return PHYSIC_PAINT_MIN_APPLY_FRAMES;
  if (integer > PHYSIC_PAINT_MAX_APPLY_FRAMES) return PHYSIC_PAINT_MAX_APPLY_FRAMES;
  return integer;
}

function isEfxPaintDocumentPayload(value: unknown): boolean {
  try {
    parseEfxPaintDocument(value);
    return true;
  } catch {
    return false;
  }
}

export function isPhysicPaintLaunchContext(value: unknown): value is PhysicPaintLaunchContext {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.operationId) &&
    isNonEmptyString(value.layerId) &&
    optionalProjectContext(value.project) &&
    isNonNegativeInteger(value.startFrame) &&
    optionalNumber(value.width) &&
    optionalNumber(value.height) &&
    optionalPositiveNumber(value.fps) &&
    (value.rotoPlayback === undefined || isPhysicPaintRotoPlaybackSettings(value.rotoPlayback)) &&
    (value.audioPreview === undefined || isEfxPaintAudioPreviewContext(value.audioPreview)) &&
    (value.documentAudio === undefined || isPhysicPaintDocumentAudioSection(value.documentAudio)) &&
    (value.document === undefined || isEfxPaintDocumentPayload(value.document)) &&
    optionalNonEmptyString(value.workflowLabel) &&
    (value.layerName === undefined || typeof value.layerName === 'string')
  );
}

export function isPhysicPaintFrameSyncMessage(value: unknown): value is PhysicPaintFrameSyncMessage {
  return Boolean(
    isRecord(value) &&
      value.type === 'physic-paint:seek-frame' &&
      isNonNegativeInteger(value.frame)
  );
}

export function isPhysicPaintApplyPayload(value: unknown): value is PhysicPaintApplyPayload {
  if (!isRecord(value) || containsForbiddenApplyField(value)) return false;

  if (!isBaseApplyPayload(value)) return false;


  if (value.kind === 'update-roto-interpolation-settings') {
    return isPhysicPaintRotoInterpolationSettings(value.settings);
  }

  if (value.kind === 'update-roto-playback-settings') {
    return hasOnlyKeys(value, ['kind', 'operationId', 'layerId', 'trackId', 'startFrame', 'settings'])
      && isPhysicPaintRotoPlaybackSettings(value.settings);
  }

  if (value.kind === 'delete-roto-frame') return optionalNonNegativeInteger(value.sourceFrame);

  if (value.kind === 'replace-roto-key-frames') {
    return Array.isArray(value.frames) &&
      value.frames.every((frame) => isPhysicPaintRotoCacheFrame(frame) && frame.source === 'real-key') &&
      (value.projectContextId === undefined || isNonEmptyString(value.projectContextId)) &&
      (value.frameCount === undefined || optionalFrameCount(value.frameCount)) &&
      optionalNonNegativeInteger(value.expectedLayerEndExclusive) &&
      (value.expectedRotoRevision === undefined || isNonEmptyString(value.expectedRotoRevision)) &&
      (value.expectedTrackRevision === undefined || isNonEmptyString(value.expectedTrackRevision)) &&
      (value.expectedDocumentRevision === undefined || isNonEmptyString(value.expectedDocumentRevision)) &&
      optionalRotoBackgroundMetadata(value.rotoBackground) &&
      optionalRotoInterpolationSettings(value.rotoInterpolationSettings);
  }

  if (value.kind === 'apply-canvas') {
    const sourceFrame = typeof value.sourceFrame === 'number' ? value.sourceFrame : value.startFrame;
    return optionalNonNegativeInteger(value.sourceFrame) &&
      optionalNonNegativeInteger(value.displayFrame) &&
      isPhysicPaintRenderedFrame(value.renderedFrame, sourceFrame, 0) &&
      (value.backgroundOnly === undefined || typeof value.backgroundOnly === 'boolean') &&
      (value.onionBytes === undefined || isWebpBytes(value.onionBytes)) &&
      optionalRotoBackgroundMetadata(value.rotoBackground) &&
      optionalRotoInterpolationSettings(value.rotoInterpolationSettings) &&
      (value.closeWindowAfterApply === undefined || typeof value.closeWindowAfterApply === 'boolean');
  }

  if (value.kind === 'replace-roto-physical-map') {
    return isPhysicPaintRotoPhysicalEditApplyPayload(value);
  }


  return false;
}

export function isPhysicPaintRotoCacheFrame(value: unknown): value is PhysicPaintRotoCacheFrame {
  if (!isPhysicPaintRenderedFrame(value)) return false;
  if (!isRecord(value)) return false;
  if (value.source !== 'real-key' && value.source !== 'generated-interpolation' && value.source !== 'background-only-support') return false;
  if (value.source === 'background-only-support' && value.backgroundOnly !== true) return false;
  if (!optionalNonNegativeInteger(value.nearestRealKeyFrame)) return false;
  if (!optionalNonNegativeInteger(value.sourceFrame)) return false;
  if (!optionalNonNegativeInteger(value.displayFrame)) return false;
  if (!optionalNonNegativeInteger(value.fromSourceFrame)) return false;
  if (!optionalNonNegativeInteger(value.toSourceFrame)) return false;
  if (value.interpolationT !== undefined && (typeof value.interpolationT !== 'number' || !Number.isFinite(value.interpolationT) || value.interpolationT < 0 || value.interpolationT > 1)) return false;
  if (value.onionBytes !== undefined && !isWebpBytes(value.onionBytes)) return false;
  return value.backgroundOnly === undefined || typeof value.backgroundOnly === 'boolean';
}

export function isPhysicPaintRotoInterpolationSettings(value: unknown): value is PhysicPaintRotoInterpolationSettings {
  if (!isRecord(value)) return false;
  return (
    typeof value.enabled === 'boolean' &&
    isRotoInBetweenFrameCount(value.inBetweenCount) &&
    (value.mode === 'duplicate' || value.mode === 'blend') &&
    isPercentInteger(value.deform) &&
    isPercentInteger(value.position) &&
    (value.rotation === undefined || isPercentInteger(value.rotation)) &&
    (value.scale === undefined || isPercentInteger(value.scale)) &&
    optionalRotoSegmentSpacingOverrides(value.segmentSpacingOverrides)
  );
}

export function normalizePhysicPaintRotoSegmentSpacingOverrides(value: unknown): PhysicPaintRotoSegmentSpacingOverride[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const overrides: PhysicPaintRotoSegmentSpacingOverride[] = [];
  for (const candidate of value) {
    if (!isPhysicPaintRotoSegmentSpacingOverride(candidate)) continue;
    const key = `${candidate.fromSourceFrame}:${candidate.toSourceFrame}`;
    if (seen.has(key)) continue;
    seen.add(key);
    overrides.push({
      fromSourceFrame: candidate.fromSourceFrame,
      toSourceFrame: candidate.toSourceFrame,
      inBetweenCount: candidate.inBetweenCount,
    });
  }
  return overrides.sort((a, b) => a.fromSourceFrame - b.fromSourceFrame || a.toSourceFrame - b.toSourceFrame);
}

export function isPhysicPaintRotoBackgroundMetadata(value: unknown): value is PhysicPaintRotoBackgroundMetadata {
  if (!isRecord(value)) return false;
  const backgroundOk =
    value.background === 'transparent'
    || value.background === 'white'
    || value.background === 'canvas1'
    || value.background === 'canvas2'
    || value.background === 'canvas3'
    // 56-05 (PAPER-01): Studio paper library ids (`paper/<id>`).
    || (typeof value.background === 'string' && value.background.startsWith('paper/'));
  return (
    backgroundOk &&
    typeof value.grainStrength === 'number' &&
    Number.isFinite(value.grainStrength) &&
    value.grainStrength >= 0 &&
    value.grainStrength <= 1 &&
    (value.color === undefined || typeof value.color === 'string') &&
    // 260923-bcm / T-260923-01: optional grain scale — absent OK, present must
    // be finite and in range (fail-closed, same class as grainStrength).
    (value.grainScale === undefined || isGrainScaleValue(value.grainScale)) &&
    // quick 261222-tgt: optional paper emboss — absent OK, present must be
    // finite and in 0..5 (fail-closed, same class as grainScale).
    (value.paperEmboss === undefined || isPaperEmbossValue(value.paperEmboss))
  );
}

export function isPhysicPaintRotoPlaybackSettings(value: unknown): value is PhysicPaintRotoPlaybackSettings {
  return isRecord(value)
    && hasOnlyKeys(value, ['loop', 'fps'])
    && typeof value.loop === 'boolean'
    && typeof value.fps === 'number'
    && Number.isFinite(value.fps)
    && value.fps >= 1
    && value.fps <= 60;
}

/**
 * D-04: the audio preview section is a read-only projection of the main
 * editor's audio tracks. It carries ONLY an efxasset:// protocol URL per
 * track — never filePath/relativePath fields and never raw bytes.
 */
export function isEfxPaintAudioPreviewTrack(value: unknown): value is EfxPaintAudioPreviewTrack {
  return isRecord(value)
    && hasOnlyKeys(value, ['id', 'assetUrl', 'offsetFrame', 'inFrame', 'outFrame', 'slipOffset', 'fadeInFrames', 'fadeOutFrames', 'volume', 'muted', 'fadeInCurve', 'fadeOutCurve'])
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.assetUrl)
    && isFiniteNumber(value.offsetFrame)
    && isFiniteNumber(value.inFrame)
    && isFiniteNumber(value.outFrame)
    && isFiniteNumber(value.slipOffset)
    && isFiniteNumber(value.fadeInFrames)
    && isFiniteNumber(value.fadeOutFrames)
    && isFiniteNumber(value.volume)
    && typeof value.muted === 'boolean'
    && isEfxPaintAudioFadeCurve(value.fadeInCurve)
    && isEfxPaintAudioFadeCurve(value.fadeOutCurve);
}

export function isEfxPaintAudioPreviewContext(value: unknown): value is EfxPaintAudioPreviewContext {
  return isRecord(value)
    && hasOnlyKeys(value, ['revision', 'fps', 'tracks'])
    && typeof value.revision === 'number'
    && Number.isInteger(value.revision)
    && value.revision >= 0
    && typeof value.fps === 'number'
    && Number.isFinite(value.fps)
    && value.fps > 0
    && Array.isArray(value.tracks)
    && value.tracks.every(isEfxPaintAudioPreviewTrack);
}

/**
 * Closed per-clip ref — exactly {clipId, assetUrl}. An entry carrying the
 * shared `sourceId` (or any other member) fails the whole section: the
 * placed-clip id is the ONLY identity this channel transports.
 */
export function isPhysicPaintDocumentAudioClipRef(value: unknown): value is PhysicPaintDocumentAudioClipRef {
  return isRecord(value)
    && hasOnlyKeys(value, ['clipId', 'assetUrl'])
    && isNonEmptyString(value.clipId)
    && isNonEmptyString(value.assetUrl);
}

/**
 * 52.5-01a (Q1, T-52.5-08) reshaped (dup-clip-plays-audios-0): closed
 * `documentAudio` section — exactly {revision, clips}; any other member fails
 * the whole launch, and every `clips[]` entry must itself be a closed
 * {clipId, assetUrl} ref.
 */
export function isPhysicPaintDocumentAudioSection(value: unknown): value is PhysicPaintDocumentAudioSection {
  return isRecord(value)
    && hasOnlyKeys(value, ['revision', 'clips'])
    && isNonNegativeInteger(value.revision)
    && Array.isArray(value.clips)
    && value.clips.every(isPhysicPaintDocumentAudioClipRef);
}

function isEfxPaintAudioFadeCurve(value: unknown): value is FadeCurve {
  return value === 'linear' || value === 'exponential' || value === 'logarithmic';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isPhysicPaintApplyResult(value: unknown): value is PhysicPaintApplyResult {
  if (!isRecord(value)) return false;
  if (value.kind === 'replace-roto-physical-map') {
    return isPhysicPaintRotoPhysicalEditApplyResult(value);
  }
  return (
    isNonEmptyString(value.operationId) &&
    (value.kind === 'apply-canvas' || value.kind === 'delete-roto-frame' || value.kind === 'replace-roto-key-frames' || value.kind === 'update-roto-interpolation-settings' || value.kind === 'update-roto-playback-settings') &&
    isNonEmptyString(value.layerId) &&
    isNonNegativeInteger(value.startFrame) &&
    isNonNegativeInteger(value.appliedFrameCount) &&
    typeof value.ok === 'boolean' &&
    (value.error === undefined || typeof value.error === 'string')
  );
}

export function isPhysicPaintApplyResultMessage(value: unknown): value is PhysicPaintApplyResultMessage {
  return Boolean(
    isRecord(value) &&
      value.type === 'physic-paint:apply-result' &&
      isPhysicPaintApplyResult(value.payload)
  );
}

export function isPhysicPaintScriptLibraryRequest(value: unknown): value is PhysicPaintScriptLibraryRequest {
  if (!isRecord(value) || !isNonEmptyString(value.operationId)) return false;
  if (value.kind === 'scan') return Object.keys(value).every((key) => key === 'kind' || key === 'operationId');
  if (value.kind === 'save') return Object.keys(value).every((key) => key === 'kind' || key === 'operationId' || key === 'script') && isPersistedRotoScriptV1(value.script);
  if (value.kind === 'load') return Object.keys(value).every((key) => key === 'kind' || key === 'operationId' || key === 'scriptId') && isCanonicalRotoScriptId(value.scriptId);
  if (value.kind === 'delete') return Object.keys(value).every((key) => key === 'kind' || key === 'operationId' || key === 'scriptId' || key === 'expectedRevision') && isCanonicalRotoScriptId(value.scriptId) && isNonEmptyString(value.expectedRevision);
  if (value.kind === 'rename') return Object.keys(value).every((key) => key === 'kind' || key === 'operationId' || key === 'scriptId' || key === 'expectedRevision' || key === 'name') && isCanonicalRotoScriptId(value.scriptId) && isNonEmptyString(value.expectedRevision) && normalizeRotoScriptName(value.name) !== null;
  return false;
}

export function isPhysicPaintScriptLibraryResult(value: unknown): value is PhysicPaintScriptLibraryResult {
  if (!isRecord(value) || !isNonEmptyString(value.operationId)) return false;
  if (value.kind !== 'scan' && value.kind !== 'save' && value.kind !== 'load' && value.kind !== 'rename' && value.kind !== 'delete') return false;
  if (typeof value.ok !== 'boolean' || !Array.isArray(value.rows) || !isNonNegativeInteger(value.skippedInvalidCount) || !Array.isArray(value.diagnostics)) return false;
  if (!value.rows.every(isScriptLibraryRow) || !value.diagnostics.every(isScriptLibraryDiagnostic)) return false;
  if (value.script !== undefined && !isPersistedRotoScriptV1(value.script)) return false;
  return value.error === undefined || typeof value.error === 'string';
}

export function isPhysicPaintScriptLibraryResultMessage(value: unknown): value is PhysicPaintScriptLibraryResultMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:script-library-result' && isPhysicPaintScriptLibraryResult(value.payload));
}

export function isMceImageRef(value: unknown): value is MceImageRef {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['id', 'original_filename', 'relative_path', 'thumbnail_relative_path', 'width', 'height', 'format']) &&
      isNonEmptyString(value.id) &&
      isNonEmptyString(value.original_filename) &&
      isNonEmptyString(value.relative_path) &&
      isNonEmptyString(value.thumbnail_relative_path) &&
      isNonNegativeInteger(value.width) &&
      isNonNegativeInteger(value.height) &&
      isNonEmptyString(value.format)
  );
}

/** 65-05 (D-03, D-15, T-65-21): total guard for the decal library ref wire shape. */
export function isMceLibraryImageRef(value: unknown): value is MceLibraryImageRef {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['id', 'original_filename', 'source_path', 'thumbnail_path', 'width', 'height', 'format']) &&
      isNonEmptyString(value.id) &&
      isNonEmptyString(value.original_filename) &&
      isNonEmptyString(value.source_path) &&
      isNonEmptyString(value.thumbnail_path) &&
      isPositiveInteger(value.width) &&
      isPositiveInteger(value.height) &&
      isNonEmptyString(value.format)
  );
}

/** 52.5-01a (Q2): the shared gallery discriminator — absent means 'image'. 65-05 (D-01): decal joins the kinds. */
function isGalleryKind(value: unknown): boolean {
  return value === undefined || value === 'image' || value === 'audio' || value === 'decal';
}

export function isPhysicPaintAudioAssetRef(value: unknown): value is PhysicPaintAudioAssetRef {
  return isRecord(value)
    && hasOnlyKeys(value, ['id', 'name', 'sourcePath'])
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.name)
    && isNonEmptyString(value.sourcePath);
}

export function isPhysicPaintImageLibraryRequest(value: unknown): value is PhysicPaintImageLibraryRequest {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, ['operationId', 'kind'])
      && isBoundedOperationId(value.operationId)
      && isGalleryKind(value.kind),
  );
}

function isMceDecalSetList(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  try {
    readMceDecalSets(value);
    return true;
  } catch {
    return false;
  }
}

export function isPhysicPaintImageLibraryResult(value: unknown): value is PhysicPaintImageLibraryResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'images', 'projectDir', 'audioAssets', 'decalRefs', 'decalSets', 'error'])) return false;
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  if (!Array.isArray(value.images) || !value.images.every(isMceImageRef)) return false;
  if (typeof value.projectDir !== 'string' || value.projectDir.length === 0) return false;
  if (value.audioAssets !== undefined && !(Array.isArray(value.audioAssets) && value.audioAssets.every(isPhysicPaintAudioAssetRef))) return false;
  if (value.decalRefs !== undefined && !(Array.isArray(value.decalRefs) && value.decalRefs.every(isMceLibraryImageRef))) return false;
  if (value.decalSets !== undefined && !isMceDecalSetList(value.decalSets)) return false;
  return value.error === undefined || typeof value.error === 'string';
}

export function isPhysicPaintImageLibraryRequestMessage(value: unknown): value is PhysicPaintImageLibraryRequestMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:image-library-request' && isPhysicPaintImageLibraryRequest(value.payload));
}

export function isPhysicPaintImageLibraryResultMessage(value: unknown): value is PhysicPaintImageLibraryResultMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:image-library-result' && isPhysicPaintImageLibraryResult(value.payload));
}

/** quick-260921-bjm: the import request bound — count-capped, length-capped. */
const PHYSIC_PAINT_IMAGE_IMPORT_MAX_PATHS = 64;
const PHYSIC_PAINT_IMAGE_IMPORT_MAX_PATH_LENGTH = 4096;

export function isPhysicPaintImageImportRequest(value: unknown): value is PhysicPaintImageImportRequest {
  return Boolean(
    isRecord(value) &&
      // `projectDir` is structurally forbidden: the destination directory is
      // the MAIN realm's own resolved dir, never a child-supplied one.
      // 52.5-01a (Q2): `kind` selects the copy target inside that same handler.
      // 65-15 (CR-08): optional batch id for a decal conversion batch.
      hasOnlyKeys(value, ['operationId', 'paths', 'kind', 'batchId']) &&
      isBoundedOperationId(value.operationId) &&
      isGalleryKind(value.kind) &&
      (value.batchId === undefined ||
        (typeof value.batchId === 'number' && Number.isSafeInteger(value.batchId) && value.batchId > 0)) &&
      Array.isArray(value.paths) &&
      value.paths.length > 0 &&
      value.paths.length <= PHYSIC_PAINT_IMAGE_IMPORT_MAX_PATHS &&
      value.paths.every((path: unknown) => isNonEmptyString(path) && path.length <= PHYSIC_PAINT_IMAGE_IMPORT_MAX_PATH_LENGTH)
  );
}

export function isPhysicPaintImageImportResult(value: unknown): value is PhysicPaintImageImportResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'images', 'errors', 'audioAssets', 'decalRefs', 'error'])) return false;
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  if (!Array.isArray(value.images) || !value.images.every(isMceImageRef)) return false;
  if (!Array.isArray(value.errors) || !value.errors.every((entry: unknown) => typeof entry === 'string')) return false;
  if (value.audioAssets !== undefined && !(Array.isArray(value.audioAssets) && value.audioAssets.every(isPhysicPaintAudioAssetRef))) return false;
  if (value.decalRefs !== undefined && !(Array.isArray(value.decalRefs) && value.decalRefs.every(isMceLibraryImageRef))) return false;
  return value.error === undefined || typeof value.error === 'string';
}

export function isPhysicPaintImageImportRequestMessage(value: unknown): value is PhysicPaintImageImportRequestMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:image-import-request' && isPhysicPaintImageImportRequest(value.payload));
}

export function isPhysicPaintImageImportResultMessage(value: unknown): value is PhysicPaintImageImportResultMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:image-import-result' && isPhysicPaintImageImportResult(value.payload));
}

// ---------------------------------------------------------------------------
// 63-05: brush-tip realm channels (T-63-04). Every guard is total and
// fail-closed — a malformed member is refused before anything reaches a store.
// ---------------------------------------------------------------------------

/** Bounded caps for the brush channels: a payload over any cap is refused whole. */
const PHYSIC_PAINT_BRUSH_FILE_NAME_MAX_LENGTH = 512;
const PHYSIC_PAINT_BRUSH_ID_MAX_LENGTH = 256;
const PHYSIC_PAINT_BRUSH_CATALOG_MAX_ENTRIES = 4096;

/**
 * Exactly 64 lower-case hex characters — a library row's content address.
 * Anything else is refused before it can name a file (T-01).
 */
export function isBrushLibraryDigest(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/**
 * Integer DEGREES in -180..180 — the ONE rotation unit on every in-memory and
 * JSON carrier. `3700` exists only inside the AQTL byte body.
 */
export function isTextureRotationDegrees(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= -180 && value <= 180;
}

/** A non-negative safe integer: the library revision is a monotonic counter. */
function isLibraryRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** The exact custom-tip member set — anything else is an unknown member shape. */
const AQUARELLE_TIP_MEMBER_KEYS = [
  'id', 'category', 'name', 'tip', 'aspect', 'rotation', 'sizeCurve',
  'scatter', 'capacity', 'grain', 'wetRound',
] as const;

const BRUSH_IMPORT_FAILURE_REASONS: ReadonlySet<string> = new Set<PhysicPaintBrushImportFailureReason>([
  'bad-mask',
  'bad-file-name',
  'encode-failed',
  'library-failed',
  'bridge-unavailable',
  'timed-out',
]);

/**
 * The guards' own totality boundary (WR-01 / T-63-26). The documented
 * never-throws contract belongs to the GUARD, not to whatever decode it
 * delegates to: a non-canonical string yields null here rather than an
 * exception thrown into a listener body that has no catch.
 */
function decodeBase64OrNull(value: unknown): Uint8Array | null {
  if (typeof value !== 'string') return null;
  try {
    return base64ToBytes(value);
  } catch {
    return null;
  }
}

/**
 * The wire shape of one custom tip: the exact member set plus the pack-side
 * field law (`asTipRecord`, single carrier — the retired inline `mask` member
 * and any `asset` ref are refused). Category is pinned to `custom`: a machine
 * library row is always a custom texture and never a response.
 */
function isCustomTipWire(value: unknown): value is AquarelleTip {
  if (!isRecord(value) || !hasOnlyKeys(value, AQUARELLE_TIP_MEMBER_KEYS)) return false;
  const tip = asTipRecord(value);
  return tip !== null && tip.category === 'custom';
}

export function isPhysicPaintBrushCatalogEntry(value: unknown): value is PhysicPaintBrushCatalogEntry {
  if (
    !isRecord(value)
    || !hasOnlyKeys(value, ['tip', 'digest', 'textureRotation', 'maskBase64'])
  ) return false;
  if (!isCustomTipWire(value.tip)) return false;
  if (!isBrushLibraryDigest(value.digest)) return false;
  if (!isTextureRotationDegrees(value.textureRotation)) return false;
  if (value.maskBase64 !== undefined) {
    const mask = decodeBase64OrNull(value.maskBase64);
    if (mask === null || mask.length !== TIP_MASK_BYTES) return false;
  }
  return true;
}

/**
 * One clone leg entry (quick 261212-p1x / T-261212-p1x-04): a bounded,
 * non-empty base tip id (a registry id — never a path), the variant digit
 * 0..3, and an optional mask that must strict-decode to exactly
 * TIP_MASK_BYTES. The variant ceiling mirrors the package's four-flip law.
 */
export function isPhysicPaintBrushCatalogCloneEntry(
  value: unknown,
): value is PhysicPaintBrushCatalogCloneEntry {
  if (!isRecord(value) || !hasOnlyKeys(value, ['baseId', 'variant', 'maskBase64'])) return false;
  if (!isNonEmptyString(value.baseId) || value.baseId.length > PHYSIC_PAINT_BRUSH_ID_MAX_LENGTH) return false;
  if (typeof value.variant !== 'number' || !Number.isInteger(value.variant)) return false;
  if (value.variant < 0 || value.variant > 3) return false;
  if (value.maskBase64 !== undefined) {
    const mask = decodeBase64OrNull(value.maskBase64);
    if (mask === null || mask.length !== TIP_MASK_BYTES) return false;
  }
  return true;
}

/**
 * Fail-closed guard for the whole catalog snapshot. Any malformed member —
 * an unknown key, a duplicate id, a mask that is not exactly TIP_MASK_BYTES
 * after decode, or a malformed clone row in the optional `clones` leg —
 * refuses the payload WHOLE (nothing is partially applied), and it never
 * throws.
 */
export function isPhysicPaintBrushCatalogPayload(value: unknown): value is PhysicPaintBrushCatalogPayload {
  if (!isRecord(value) || !hasOnlyKeys(value, ['libraryRevision', 'entries', 'unavailableTipIds', 'clones'])) return false;
  if (!isLibraryRevision(value.libraryRevision)) return false;
  if (!Array.isArray(value.entries) || value.entries.length > PHYSIC_PAINT_BRUSH_CATALOG_MAX_ENTRIES) return false;
  if (!value.entries.every(isPhysicPaintBrushCatalogEntry)) return false;
  if (!Array.isArray(value.unavailableTipIds) || value.unavailableTipIds.length > PHYSIC_PAINT_BRUSH_CATALOG_MAX_ENTRIES) return false;
  if (!value.unavailableTipIds.every((id: unknown) => isNonEmptyString(id) && id.length <= PHYSIC_PAINT_BRUSH_ID_MAX_LENGTH)) return false;
  if (value.clones !== undefined) {
    if (!Array.isArray(value.clones) || value.clones.length > PHYSIC_PAINT_BRUSH_CATALOG_MAX_ENTRIES) return false;
    if (!value.clones.every(isPhysicPaintBrushCatalogCloneEntry)) return false;
    // One `${baseId}#vN` slot may list once: a duplicate would let payload
    // order decide which bytes a recorded clone id replays.
    const cloneSlots = value.clones.map((clone) => `${clone.baseId}#${clone.variant}`);
    if (new Set(cloneSlots).size !== cloneSlots.length) return false;
  }
  const ids = value.entries.map((entry) => entry.tip.id);
  return new Set(ids).size === ids.length;
}

/** The mask is decoded ONCE at the boundary: the decoded length is the law (T-63-04). */
export function isPhysicPaintBrushImportRequest(value: unknown): value is PhysicPaintBrushImportRequest {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'fileName', 'maskBase64'])) return false;
  if (!isBoundedOperationId(value.operationId)) return false;
  if (!isNonEmptyString(value.fileName) || value.fileName.length > PHYSIC_PAINT_BRUSH_FILE_NAME_MAX_LENGTH) return false;
  const mask = decodeBase64OrNull(value.maskBase64);
  return mask !== null && mask.length === TIP_MASK_BYTES;
}

export function isPhysicPaintBrushImportResult(value: unknown): value is PhysicPaintBrushImportResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'entry', 'reason'])) return false;
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  if (value.ok) {
    return value.reason === undefined && value.entry !== undefined && isCustomTipWire(value.entry);
  }
  return value.entry === undefined
    && typeof value.reason === 'string'
    && BRUSH_IMPORT_FAILURE_REASONS.has(value.reason);
}

export function isPhysicPaintBrushCatalogRequest(value: unknown): value is PhysicPaintBrushCatalogRequest {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['operationId']) &&
      isBoundedOperationId(value.operationId),
  );
}

/** Bounded digest echo on the result: never used as a path, only correlated. */
const PHYSIC_PAINT_BRUSH_DIGEST_ECHO_MAX_LENGTH = 128;

const BRUSH_TEXTURE_MUTATION_FAILURE_REASONS: ReadonlySet<string> =
  new Set<PhysicPaintBrushTextureMutationFailureReason>([
    'invalid-request',
    'mutation-failed',
    'bridge-unavailable',
    'timed-out',
  ]);

/**
 * quick 261116-inu / Task 6: the mutation guard trio. Total and fail-closed —
 * a digest that is not 64 lower-case hex, a rotation that is not an integer in
 * -180..180, or an unknown member refuses the value before anything reaches a
 * store. The result guard refuses unknown keys and an unbounded reason.
 */
export function isPhysicPaintBrushTextureMutation(
  value: unknown,
): value is PhysicPaintBrushTextureMutation {
  if (!isRecord(value) || !isBrushLibraryDigest(value.digest)) return false;
  if (value.operation === 'delete') {
    return hasOnlyKeys(value, ['operation', 'digest']);
  }
  if (value.operation === 'set-rotation') {
    return (
      hasOnlyKeys(value, ['operation', 'digest', 'textureRotation'])
      && isTextureRotationDegrees(value.textureRotation)
    );
  }
  return false;
}

export function isPhysicPaintBrushTextureMutationRequest(
  value: unknown,
): value is PhysicPaintBrushTextureMutationRequest {
  return Boolean(
    isRecord(value)
    && hasOnlyKeys(value, ['operationId', 'mutation'])
    && isBoundedOperationId(value.operationId)
    && isPhysicPaintBrushTextureMutation(value.mutation),
  );
}

export function isPhysicPaintBrushTextureMutationResult(
  value: unknown,
): value is PhysicPaintBrushTextureMutationResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'digest', 'reason'])) {
    return false;
  }
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  if (
    typeof value.digest !== 'string'
    || value.digest.length > PHYSIC_PAINT_BRUSH_DIGEST_ECHO_MAX_LENGTH
  ) {
    return false;
  }
  if (value.ok) return value.reason === undefined;
  return typeof value.reason === 'string' && BRUSH_TEXTURE_MUTATION_FAILURE_REASONS.has(value.reason);
}

// ---------------------------------------------------------------------------
// quick 261202-m70 — saved brush-response wire guards. The Rust home catalog
// states the same bounds (design law 11); a disagreement refuses on the wire.
// ---------------------------------------------------------------------------

const SAVED_BRUSH_RESPONSE_ID_PATTERN = /^resp-[a-z0-9-]{8,56}$/;
const SAVED_BRUSH_RESPONSE_MAX_ENTRIES = 500;
/**
 * The name cap in CODE POINTS — the same unit as Rust's `chars().count()`
 * (WR-02). A UTF-16 `length` check would let Rust's own auto-suffix mint an
 * emoji name the renderer then refuses whole.
 */
export const SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS = 80;
const SAVED_BRUSH_RESPONSE_PARAMS_MAX_KEYS = 40;
const SAVED_BRUSH_RESPONSE_TEXTURE_ID_MAX_CHARS = 128;
const SAVED_BRUSH_RESPONSE_BASE_PRESET_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const SAVED_BRUSH_RESPONSE_TOOLS: ReadonlySet<string> = new Set([
  'brush',
  'watercolor',
  'water',
]);

const BRUSH_RESPONSE_MUTATION_FAILURE_REASONS: ReadonlySet<string> =
  new Set<PhysicPaintBrushResponseMutationFailureReason>([
    'invalid-request',
    'mutation-failed',
    'bridge-unavailable',
    'timed-out',
    'invalid-name',
    'invalid-tool',
    'invalid-size',
    'invalid-params',
    'invalid-texture',
    'invalid-base-preset',
    'catalog-full',
    'catalog-unreadable',
    'catalog-too-large',
    'unknown-id',
    'name-taken',
  ]);

function isSavedBrushResponseId(value: unknown): value is string {
  return typeof value === 'string' && SAVED_BRUSH_RESPONSE_ID_PATTERN.test(value);
}

function hasSavedBrushResponseControlChar(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

function isSavedBrushResponseName(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0
    && [...trimmed].length <= SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS
    && !hasSavedBrushResponseControlChar(value)
  );
}

function isSavedBrushResponseParams(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  if (keys.length > SAVED_BRUSH_RESPONSE_PARAMS_MAX_KEYS) return false;
  return keys.every((key) => {
    const entry = value[key];
    return typeof entry === 'number' && Number.isFinite(entry);
  });
}

function isSavedBrushResponseTextureId(value: unknown): value is string | null {
  if (value === null) return true;
  return (
    typeof value === 'string'
    && value.length <= SAVED_BRUSH_RESPONSE_TEXTURE_ID_MAX_CHARS
    && value.startsWith('wc/default-')
  );
}

function isSavedBrushResponseSizePx(value: unknown): value is number {
  return (
    typeof value === 'number'
    && Number.isInteger(value)
    && value >= 1
    && value <= 512
  );
}

function isSavedBrushResponseBasePresetId(value: unknown): value is string {
  return (
    typeof value === 'string'
    && SAVED_BRUSH_RESPONSE_BASE_PRESET_ID_PATTERN.test(value)
  );
}

export function isPhysicPaintSavedBrushResponse(
  value: unknown,
): value is PhysicPaintSavedBrushResponse {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, [
        'id',
        'tool',
        'name',
        'sizePx',
        'params',
        'textureId',
        'basePresetId',
      ])
      && isSavedBrushResponseId(value.id)
      && typeof value.tool === 'string'
      && SAVED_BRUSH_RESPONSE_TOOLS.has(value.tool)
      && isSavedBrushResponseName(value.name)
      && isSavedBrushResponseSizePx(value.sizePx)
      && isSavedBrushResponseParams(value.params)
      && isSavedBrushResponseTextureId(value.textureId)
      && (
        value.basePresetId === undefined
        || isSavedBrushResponseBasePresetId(value.basePresetId)
      ),
  );
}

export function isPhysicPaintBrushResponseDraft(
  value: unknown,
): value is PhysicPaintBrushResponseDraft {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, [
        'tool',
        'name',
        'sizePx',
        'params',
        'textureId',
        'basePresetId',
      ])
      && typeof value.tool === 'string'
      && SAVED_BRUSH_RESPONSE_TOOLS.has(value.tool)
      && isSavedBrushResponseName(value.name)
      && isSavedBrushResponseSizePx(value.sizePx)
      && isSavedBrushResponseParams(value.params)
      && isSavedBrushResponseTextureId(value.textureId)
      && isSavedBrushResponseBasePresetId(value.basePresetId),
  );
}

export function isPhysicPaintBrushResponsesPayload(
  value: unknown,
): value is PhysicPaintBrushResponsesPayload {
  if (!isRecord(value) || !hasOnlyKeys(value, ['revision', 'entries'])) return false;
  if (!isNonNegativeInteger(value.revision)) return false;
  if (!Array.isArray(value.entries)) return false;
  if (value.entries.length > SAVED_BRUSH_RESPONSE_MAX_ENTRIES) return false;
  const ids = new Set<string>();
  for (const entry of value.entries) {
    if (!isPhysicPaintSavedBrushResponse(entry)) return false;
    if (ids.has(entry.id)) return false;
    ids.add(entry.id);
  }
  return true;
}

export function isPhysicPaintBrushResponseMutation(
  value: unknown,
): value is PhysicPaintBrushResponseMutation {
  if (!isRecord(value)) return false;
  if (value.operation === 'save') {
    return (
      hasOnlyKeys(value, ['operation', 'entry'])
      && isPhysicPaintBrushResponseDraft(value.entry)
    );
  }
  if (value.operation === 'rename') {
    return (
      hasOnlyKeys(value, ['operation', 'id', 'name'])
      && isSavedBrushResponseId(value.id)
      && isSavedBrushResponseName(value.name)
    );
  }
  if (value.operation === 'delete') {
    return hasOnlyKeys(value, ['operation', 'id']) && isSavedBrushResponseId(value.id);
  }
  return false;
}

export function isPhysicPaintBrushResponsesRequest(
  value: unknown,
): value is PhysicPaintBrushResponsesRequest {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, ['operationId'])
      && isBoundedOperationId(value.operationId),
  );
}

export function isPhysicPaintBrushResponseMutationRequest(
  value: unknown,
): value is PhysicPaintBrushResponseMutationRequest {
  return Boolean(
    isRecord(value)
      && hasOnlyKeys(value, ['operationId', 'mutation'])
      && isBoundedOperationId(value.operationId)
      && isPhysicPaintBrushResponseMutation(value.mutation),
  );
}

export function isPhysicPaintBrushResponseMutationResult(
  value: unknown,
): value is PhysicPaintBrushResponseMutationResult {
  if (!isRecord(value) || !hasOnlyKeys(value, ['operationId', 'ok', 'reason'])) return false;
  if (!isBoundedOperationId(value.operationId) || typeof value.ok !== 'boolean') return false;
  if (value.ok) return value.reason === undefined;
  return (
    typeof value.reason === 'string'
    && BRUSH_RESPONSE_MUTATION_FAILURE_REASONS.has(value.reason)
  );
}

export function isPhysicPaintProjectContextLayer(value: unknown): value is PhysicPaintProjectContextLayer {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['id', 'name']) &&
      isNonEmptyString(value.id) &&
      value.id.length <= PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYER_ID_LENGTH &&
      typeof value.name === 'string' &&
      value.name.length <= PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYER_NAME_LENGTH,
  );
}

/**
 * quick-260922-al1: the child→main scope request. `scriptScope` is optional and
 * bounded WHEN PRESENT — absent is the read-only mount pull, an empty or
 * oversized or non-string value is malformed and the request is dropped whole
 * (nothing imported, nothing published).
 */
export function isPhysicPaintProjectContextRequest(value: unknown): value is PhysicPaintProjectContextRequest {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['operationId', 'scriptScope']) &&
      isBoundedOperationId(value.operationId) &&
      optionalPhysicPaintProjectContextScope(value.scriptScope),
  );
}

export function isPhysicPaintProjectContextRequestMessage(value: unknown): value is PhysicPaintProjectContextRequestMessage {
  return Boolean(isRecord(value) && value.type === 'physic-paint:project-context-request' && isPhysicPaintProjectContextRequest(value.payload));
}

export function isPhysicPaintRotoAuthorityRequest(value: unknown): value is PhysicPaintRotoAuthorityRequest {
  return Boolean(
    isRecord(value) &&
      hasOnlyKeys(value, ['operationId', 'projectContextId', 'layerId', 'canonicalStart', 'trackId', 'identitiesOnly']) &&
      isBoundedOperationId(value.operationId) &&
      isNonEmptyString(value.projectContextId) &&
      isNonEmptyString(value.layerId) &&
      isNonEmptyString(value.trackId) &&
      isNonNegativeInteger(value.canonicalStart) &&
      // 261031-dm1: the lean flag is exactly-literal — `hasOnlyKeys` only
      // allowlists the KEY, so any fabricated value (false, 'true', 1, null)
      // must fail the whole request before a store read.
      (value.identitiesOnly === undefined || value.identitiesOnly === true)
  );
}

function isScriptLibraryRow(value: unknown): value is RotoScriptLibraryRow {
  if (!isRecord(value) || !isCanonicalRotoScriptId(value.id) || !isNonEmptyString(value.revision) || !isActionTransactionSha256(value.integritySha256) || normalizeRotoScriptName(value.name) === null) return false;
  if (!isNonEmptyString(value.createdAt) || !isNonEmptyString(value.updatedAt) || !isNonNegativeInteger(value.brushCount)) return false;
  return isRecord(value.source) && isRecord(value.thumbnail);
}

function isScriptLibraryDiagnostic(value: unknown): value is PhysicPaintScriptLibraryDiagnostic {
  return isRecord(value) && isNonEmptyString(value.code) && isNonEmptyString(value.message) && (value.filename === undefined || typeof value.filename === 'string');
}

function isBaseApplyPayload(value: Record<string, unknown>): value is Record<string, unknown> & {
  kind: PhysicPaintApplyKind;
  operationId: string;
  layerId: string;
  trackId: string;
  startFrame: number;
} {
  return (
    (value.kind === 'apply-canvas' || value.kind === 'delete-roto-frame' || value.kind === 'replace-roto-key-frames' || value.kind === 'replace-roto-physical-map' || value.kind === 'update-roto-interpolation-settings' || value.kind === 'update-roto-playback-settings') &&
    isNonEmptyString(value.operationId) &&
    isNonEmptyString(value.layerId) &&
    // 46-01: every apply targets one internal track by stable UUID (T-46-01/02).
    isNonEmptyString(value.trackId) &&
    isNonNegativeInteger(value.startFrame) &&
    optionalNonEmptyString(value.playScriptId) &&
    true
  );
}

export function isPhysicPaintRenderedFrame(value: unknown, expectedAppFrame?: number, expectedFrameIndex?: number): value is PhysicPaintRenderedFrame {
  if (!isRecord(value)) return false;
  if (!isNonNegativeInteger(value.frameIndex)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  if (expectedFrameIndex !== undefined && value.frameIndex !== expectedFrameIndex) return false;
  if (expectedAppFrame !== undefined && value.appFrame !== expectedAppFrame) return false;
  if (value.source !== undefined && value.source !== 'real-key' && value.source !== 'generated-interpolation' && value.source !== 'background-only-support') return false;
  if (value.source === 'background-only-support') {
    // Distinct non-raster marker (Pitfall 4): never decoded, so empty bytes are valid.
    if (!(value.bytes instanceof Uint8Array)) return false;
  } else if (!isWebpBytes(value.bytes)) {
    return false;
  }
  return optionalNumber(value.width) && optionalNumber(value.height);
}

function containsForbiddenApplyField(value: Record<string, unknown>): boolean {
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_APPLY_FIELDS.has(key)) return true;
  }
  return false;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  const keys = new Set(allowed);
  return Object.keys(value).every((key) => keys.has(key));
}

function isBoundedOperationId(value: unknown): value is string {
  return isNonEmptyString(value) && value.length <= 256 && !/[^\x20-\x7e]/.test(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** 65-05: decal ref dimensions are positive integers (>= 1, matching readMceDecalSet). */
function isPositiveInteger(value: unknown): value is number {
  return isNonNegativeInteger(value) && value >= 1;
}

function optionalNumber(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

function optionalPositiveNumber(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value) && value > 0);
}

function optionalProjectContext(value: unknown): boolean {
  return value === undefined || (isRecord(value)
    && isNonEmptyString(value.name)
    && typeof value.saved === 'boolean'
    && isNonEmptyString(value.contextId)
    // quick-261023-l35: the durable package id rides the same context. It is
    // bounded like every other context string and MUST be listed in the closed
    // union below — an unlisted key is silently refused whole.
    && optionalBoundedContextString(value.projectId)
    && optionalNonEmptyString(value.scriptLibraryAuthority)
    // quick-260922-al1: the widened project shape stays a LEGAL launch-context
    // project — both new keys are optional and bounded under the same
    // discipline as `scriptLibraryAuthority`. Leave them strict and a context
    // the child now expects to accept is refused on every re-validation.
    && optionalProjectContextLayers(value.layers)
    && optionalPhysicPaintProjectContextScope(value.scriptScope)
    && Object.keys(value).every((key) => key === 'name' || key === 'saved' || key === 'contextId' || key === 'projectId' || key === 'scriptLibraryAuthority' || key === 'layers' || key === 'scriptScope'));
}

/** quick-260922-al1: the project-context bounds — count-capped, length-capped. */
export const PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYERS = 64;
export const PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYER_ID_LENGTH = 256;
export const PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYER_NAME_LENGTH = 128;
export const PHYSIC_PAINT_PROJECT_CONTEXT_MAX_SCOPE_LENGTH = 256;

function optionalProjectContextLayers(value: unknown): boolean {
  if (value === undefined) return true;
  return Array.isArray(value)
    && value.length <= PHYSIC_PAINT_PROJECT_CONTEXT_MAX_LAYERS
    && value.every(isPhysicPaintProjectContextLayer);
}

function optionalPhysicPaintProjectContextScope(value: unknown): boolean {
  return value === undefined || (isNonEmptyString(value) && value.length <= PHYSIC_PAINT_PROJECT_CONTEXT_MAX_SCOPE_LENGTH);
}

/** quick-261023-l35: optional non-empty context string capped at the scope bound. */
function optionalBoundedContextString(value: unknown): boolean {
  return value === undefined || (isNonEmptyString(value) && value.length <= PHYSIC_PAINT_PROJECT_CONTEXT_MAX_SCOPE_LENGTH);
}

function optionalNonEmptyString(value: unknown): boolean {
  return value === undefined || isNonEmptyString(value);
}

function optionalNonNegativeInteger(value: unknown): boolean {
  return value === undefined || isNonNegativeInteger(value);
}

function optionalRotoInterpolationSettings(value: unknown): boolean {
  return value === undefined || isPhysicPaintRotoInterpolationSettings(value);
}

function optionalRotoSegmentSpacingOverrides(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const seen = new Set<string>();
  for (const candidate of value) {
    if (!isPhysicPaintRotoSegmentSpacingOverride(candidate)) return false;
    const key = `${candidate.fromSourceFrame}:${candidate.toSourceFrame}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

function isPhysicPaintRotoSegmentSpacingOverride(value: unknown): value is PhysicPaintRotoSegmentSpacingOverride {
  if (!isRecord(value)) return false;
  if (!isNonNegativeInteger(value.fromSourceFrame)) return false;
  if (!isNonNegativeInteger(value.toSourceFrame)) return false;
  if (value.toSourceFrame <= value.fromSourceFrame) return false;
  return isRotoInBetweenFrameCount(value.inBetweenCount);
}

function optionalFrameCount(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= PHYSIC_PAINT_MIN_APPLY_FRAMES && value <= PHYSIC_PAINT_MAX_APPLY_FRAMES);
}

function optionalRotoBackgroundMetadata(value: unknown): value is PhysicPaintRotoBackgroundMetadata | undefined {
  return value === undefined || isPhysicPaintRotoBackgroundMetadata(value);
}

function isPercentInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;
}

function isRotoInBetweenFrameCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= PHYSIC_PAINT_MAX_APPLY_FRAMES;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
