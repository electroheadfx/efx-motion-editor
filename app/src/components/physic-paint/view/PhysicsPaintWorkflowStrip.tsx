import { AlignHorizontalSpaceAround, BetweenVerticalStart, ChevronFirst, ChevronLast, ChevronsLeft, ChevronsRight, ClipboardCopy, ClipboardPaste, ClipboardPen, ClipboardX, CopyPlus, Focus, GripHorizontal, Info, ListChecks, MoveHorizontal, Paintbrush, Play, Plus, RotateCcw, Save, Scissors, Square, SquareSplitHorizontal, Stamp, ToolCase, Trash2, TriangleAlert, Volume2, VolumeX, X } from 'lucide-preact';

import { Fragment, type ComponentChildren, type CSSProperties, type RefObject } from 'preact';
import { createPortal, memo } from 'preact/compat';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signal, useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import type { RotoCachedPlaybackTick } from '../hooks/useRotoCachedPlayback';
import { PhysicsPaintStyledTooltip, useStyledTooltip } from './PhysicsPaintStyledTooltip';
import {
  classifyLoopClipRailKind,
  collectRotoDragVacatedAppFrames,
  collectRotoGroupDragGapPreviewAppFrames,
  getRotoAcceptedCellFillClass,
  getRotoCellFill, getRotoCellPresentationViewModel, getRotoCellViewModel,
  getRotoCellSelectedTooltipCopy,
  getRotoCellStateTooltipCopy,
  getRotoDragPreviewViewModel,
  getRotoResolutionCellTooltipCopy,
  getRotoResolutionCellTooltipKind,
  getRotoStatusCapsuleIdleContext,
  getRotoStatusCapsuleViewModel,
  type PhysicsPaintOnionState,
  type RotoCellSemanticTooltipKind,
  type RotoCellViewModel, type RotoMissingFrameStatusKind,
  type RotoDragPreviewViewModel,
  type RotoRailKind,
} from './physicsPaintWorkflowPresentation';
import { PHYSIC_PAINT_MAX_APPLY_FRAMES } from '../../../types/physicPaint';
import type { PhysicPaintRotoCacheFrame } from '../../../types/physicPaint';
import {
  formatRasterRailRange,
  resolveRasterKeyPresentation,
  resolveRasterRailPresentation,
  type RasterRailTarget,
} from './rasterKeyPresentation';
import type { FrameScriptOwner } from '../../shared/frameModuleLock';
import type { RotoKeyUtilityActionState } from '../roto/physicsPaintRotoKeyController';
import type { RotoScriptClipboardController } from '../roto/physicsPaintRotoScriptClipboard';
import type { RotoScriptLibraryAvailability } from '../roto/physicsPaintRotoScriptLibrary';
import type { RotoScriptLibraryRow } from '../roto/physicsPaintRotoScriptSchema';
import type {
  PhysicPaintRotoInterpolationState,
  PhysicPaintRotoLoopClip,
  PhysicPaintRotoPhysicalDocument,
  PhysicPaintRotoRealKeyRecord,
} from '../roto/physicsPaintRotoPhysicalModel';
import {
  classifyPhysicPaintRotoGroupFrameTarget,
  type PhysicPaintRotoGroupFrameTarget,
} from '../roto/physicsPaintRotoGroupLifecycle';
import {
  clampPhysicPaintPushDestination,
  clampPhysicPaintRailSetMoveDelta,
  derivePhysicPaintPushSet,
  resolvePhysicPaintRotoGroupEffectiveEnd,
  type PhysicPaintRotoFrameResolution,
  type PhysicPaintRotoGroupDragClampInput,
  type PhysicPaintRotoKeyRailDragClampInput,
  type PhysicPaintRotoLoopResolutionContext,
  type PhysicPaintRailSetMoveMember,
} from '../roto/physicsPaintRotoPhysicalResolver';
import {
  getRotoFrameKeyInteraction,
  buildRotoSpacingProxySourceIndex,
  resolveRotoVisibleFrameResolutions,
  resolveRotoVisibleSpacingProxies,
} from '../roto/rotoTimelineSelectors';
import type {
  PhysicsPaintRotoSpacingProxy,
  PhysicsPaintRotoSpacingSelection,
  PhysicsPaintRotoSpacingSelectionGesture,
} from '../roto/physicsPaintRotoSpacingSelection';
import type { RotoPhysicalTimelineCell } from '../roto/rotoPhysicalTimelinePorts';
import { PhysicsPaintLoopClipRail } from './PhysicsPaintLoopClipRail';
import { PhysicsPaintKeyRail } from './PhysicsPaintKeyRail';
import {
  disarmPushTool,
  isPushToolArmed,
  setPushCommitInFlight,
  togglePushTool,
} from './physicsPaintPushArmedTool';
import { NumericStepper } from '../../shared/NumericStepper';
import { framesToSeconds } from '../../../lib/audioGain';
import {
  normalizeFrameGotoFrame,
  resolveFrameGotoTarget,
  resolveFrameGotoValue,
} from './physicsPaintFrameGoto';
import {
  formatRulerSecondsLabel,
  getTimelineUnitMode,
  setTimelineUnitMode,
} from './physicsPaintTimelineUnit';
import { FPS_PRESETS } from '../../../lib/fpsPresets';
import { isSoloArmed, toggleSolo } from './physicsPaintSoloArm';
import { deriveKeyRailSegments, type KeyRailSegment } from './physicsPaintKeyRailPresentation';
import { shouldRestoreOrphanedKeyRailFocus } from './physicsPaintKeyRailFocus';
import type { GroupRailDragPreviewState } from '../hooks/usePhysicsPaintGroupRailDrag';
import type { KeyRailDragPreviewState } from '../hooks/usePhysicsPaintKeyRailDrag';
import {
  usePhysicsPaintPushDrag,
  type PushDragGhostState,
  type PushDragSessionApi,
  type PushToolDirection,
} from '../hooks/usePhysicsPaintPushDrag';
import {
  projectPhysicsPaintGroupProductReason,
  type PhysicsPaintLoopClipPresentation,
} from './physicsPaintLoopClipPresentation';
import {
  resolveFrameRail,
  resolveTimelineCellPresentation,
  resolveTimelineRailPalette,
  resolveTimelineRailType,
  timelineRailCellStyle,
  TIMELINE_MOTION,
  type TimelineCellKind,
  type TimelineCellPresentation,
  type TimelineRailType,
} from './timelineRailDesign';
import {
  nextTimelineZoomWheelScale,
  registerTimelineZoomScrollPort,
  resolveRulerStep,
  TIMELINE_LANE_ORIGIN_PX,
  timelineZoom,
} from './physicsPaintTimelineZoom';
import { PhysicsPaintTimelineZoomBar } from './PhysicsPaintTimelineZoomBar';
import type {
  RotoDragPublication,
  RotoDragPreparationResult,
  RotoDragTarget,
  RotoDragTargetSignature,
  RotoKeyRailDragPublication,
  RotoKeyRailSelection,
  RotoPhysicalTimelineActionBundle,
  RotoPushIntentDescriptor,
  RotoPushPublication,
} from '../hooks/useRotoTimelineActions';
import {
  buildRailSetCopy,
  mapRotoPushProductReason,
  mapRotoRailSetMoveProductReason,
  type RailSetCopyMember,
  type RotoRailSetMovePublication,
} from '../hooks/useRotoTimelineActions';
import {
  usePhysicsPaintRailSetDrag,
  type RailSetDragSessionApi,
} from '../hooks/usePhysicsPaintRailSetDrag';
import {
  usePhysicsPaintCrossTrackDrag,
  type CrossTrackDragSource,
  type CrossTrackRowBounds,
} from '../hooks/usePhysicsPaintCrossTrackDrag';
import { usePhysicsPaintRulerScrub } from '../hooks/usePhysicsPaintRulerScrub';
import { usePhysicsPaintBackgroundClipDrag } from '../hooks/usePhysicsPaintBackgroundClipDrag';
import { usePhysicsPaintBackgroundClipResize, type BackgroundClipResizeSource } from '../hooks/usePhysicsPaintBackgroundClipResize';
import { deriveEfxPaintBackgroundResolution } from '../../../efx-paint/compositor/efxPaintBackgroundResolution';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import type { BackgroundTrack, DocumentSoundClip, InternalPaintTrack } from '../../../efx-paint/document/efxPaintDocument';
// 52.5-01b Task 3 (D-04/D-07/D-08/D-09), revised by UAT round 3: the sound
// band — pure geometry helpers and the shared 3-tier peaks cache (no new
// decode path). The clip is NOT a scrub target (press stops propagation):
// selecting it arms a reposition drag; the vertical end bars are the in/out
// trim handles. A small square on the playhead is the dedicated scrub handle.
import {
  SOUND_BAND_HEIGHT_PX,
  SOUND_OVERLAY_STROKE,
  SOUND_OVERLAY_STROKE_PX,
  SOUND_STAIN_ARM_PX,
  SOUND_TRIM_ARM_PX,
  SOUND_WAVEFORM_FILL,
  applyTrimEndSound,
  applyTrimStartSound,
  clampSoundRepositionStart,
  selectSoundPeaks,
  soundFadeInPathD,
  soundFadeOutPathD,
  soundGainLineSpan,
  soundGainLineY,
  soundStainLeftPx,
  soundStainWidthPx,
  soundWaveformPathD,
  type SoundBandGestureKind,
  type SoundBandGesturePatch,
  type SoundBandValues,
} from './soundBandGeometry';
import { audioPeaksCache, peaksCacheRevision } from '../../../lib/audioPeaksCache';
import { audioWaveformGain } from '../../../lib/audioWaveformGain';
import { beginInteraction, endInteraction, markInteractionActive } from '../bridge/gestureIdleScheduler';
// 47-02 Task 2: the track CRUD wiring. The strip imports ONLY the pure-read
// requestDeleteTrack preview plus the rename-validation constants — every
// destructive mutation routes through a controller intent (the delete commit
// lives exclusively in the PhysicsPaintDeleteTrackDialog leaf).
import {
  MAX_TRACK_NAME_LENGTH,
  moveBackgroundClip,
  requestDeleteTrack,
  resizeBackgroundClip,
  setBackgroundClipRepeat,
  TRACK_NAME_CONTROL_CHAR,
  type TrackDeletePreview,
} from '../../../stores/efxPaintStore';
import { getTrackRotorRevision, physicPaintStore } from '../../../stores/physicPaintStore';
import {
  dismissRailMotionChannelMenu,
  EMPTY_RAIL_MOTION_HOST_FACTS,
  PhysicsPaintTrackRow,
  TimelineMotionBlock,
  railMotionChannelMenuAnchor,
  railMotionChannelMenuRailId,
  railMotionExpandedSelection,
  readTrackRailMotionFacts,
  resolveMotionRecordForRail,
  resolveSelectedRailMotionId,
  resolveTrackMotionLaneCount,
  toggleRailMotionChannelMenu,
  toggleRailMotionExpansion,
  type RailMotionHostFacts,
  type TrackRowRailSelection,
} from './PhysicsPaintTrackRow';
import { physicsPaintTrackHeaderColumn } from './physicsPaintTrackHeaderColumn';
import {
  railMotionSelectedChannel,
  toggleRailMotionChannelSelection,
} from './railMotionEditingMode';
import { setAquarelleSelectMode } from './aquarelleStrokeSelection';
import { disarmAquarellePicker } from './aquarelleColorPicker';
import type { RailSetIdentity } from '../roto/physicsPaintRotoRailSetSelection';
import {
  resolveMotionKeyAtFrame,
  resolveSelectedRailView,
} from '../roto/railMotionCommands';
import { RAIL_MOTION_SNAP_FRAMES_EMPTY } from '../roto/railMotionSnapFrames';
import {
  buildRailMotionMergeNoticeCopy,
  dismissRailMotionMergeNotice,
  publishRailMotionMergeNotice,
  railMotionMergeNotice,
  railMotionMergeNoticeUndoable,
} from '../roto/railMotionMergeNotice';
import {
  type TimelineMotionHeaderGroupProps,
  type TimelineMotionLaneControl,
} from './TimelineMotionChannels';
import type { TimelineMotionKeyDragPorts } from './TimelineMotionKeyDrag';
import { TimelineMotionChannelMenuOverlay } from './TimelineMotionChannelMenuOverlay';
import { PhysicsPaintDeleteTrackDialog } from './PhysicsPaintDeleteTrackDialog';

const GENERATED_ROTO_TITLE_TEMPLATE = 'Generated frame {frame} — render-only.';
const GENERATED_ROTO_DISABLED_STATUS_TEMPLATE = 'Generated frame {frame} is render-only. Use timeline navigation or playback; edit a real Roto key to paint.';
const INTERPOLATION_ENABLED_STATUS = 'Generated in-betweens on — render-only frames refresh from real keys.';
const INTERPOLATION_DISABLED_STATUS = 'Generated in-betweens off — real Roto keys only.';
const ROTO_KEY_BUSY_STATUS_TEMPLATE = 'Finish the current key action before using key tools.';
/**
 * Internal zero-delta drop sentinel (43.5-05, D-15): a release that returned
 * to the origin publishes NOTHING — the onRejected port filters it silently.
 * Never surfaced as product copy; the resolver's mapped no-space copy owns the
 * real rejection strings.
 */
const PUSH_DROP_NOOP = 'push-drop-noop';
/**
 * Presentation-only structural view of a push-set Rail (43.5-05 Task 2). The
 * resolver's PushRail interface is intentionally not exported; the strip needs
 * only the geometry + kind facts for hover/ghost paint, so this structural type
 * is assignment-compatible with the resolver's movedRails (D-17 — the set
 * membership still derives from the shared pure derivation, never re-derived
 * here).
 */
interface PushPreviewRail {
  readonly kind: 'key-rail' | 'group';
  readonly id: string;
  readonly intervalStart: number;
  readonly intervalEndExclusive: number;
  readonly clip?: PhysicPaintRotoLoopClip;
}

/** Inactive ghost fallback (mirrors the hook's frozen sentinel). */
const PUSH_GHOST_INACTIVE: PushDragGhostState = Object.freeze({
  active: false,
  deltaFrames: 0,
  blockedEdge: null,
});

/** Empty gap-preview set shared by every non-drag render. */
const EMPTY_PUSH_GAP_PREVIEW_FRAMES: ReadonlySet<number> = new Set<number>();
type RotoKeyUtilityAction = 'insert' | 'duplicate' | 'copy' | 'paste' | 'delete';
export interface PhysicsPaintWorkflowRotoKeyState {
  actionAvailability: RotoKeyUtilityActionState;
  hasCopiedRotoKey: boolean;
}

export type PhysicsPaintWorkflowRotoScriptState = Pick<RotoScriptClipboardController,
  | 'availability'
  | 'hasCopiedScript'
  | 'copiedAppFrame'
  | 'copiedStrokeCount'
  | 'applying'
  | 'applyProgress'
  | 'status'
  | 'error'
>;

export interface PhysicsPaintWorkflowStripFrameMarker {
  frame: number;
  saved?: boolean;
  label?: string;
  source?: 'real-key' | 'generated-interpolation';
}

export interface PhysicsPaintWorkflowOnionPreviewFrame {
  frame: number;
  bytes: Uint8Array;
  direction: 'previous' | 'next';
  distance: number;
  source: 'roto';
  kind?: 'stroke-preview' | 'cached-composite';
}

export interface PhysicsPaintWorkflowStripProps {
  workflowLabel?: string;
  currentFrame: number;
  /**
   * 260922-qad: the launch startFrame at Studio open — one-shot viewport
   * positioning target; null/absent = no launch context.
   */
  timelineOpenFrame?: number | null;
  /**
   * G-52-9 drag-gate: non-null ONLY while the ruler scrub gesture is armed —
   * the dragged playhead position. The strip body NEVER reads it; it is passed
   * as a reference to the playhead bar leaf, the single per-drag-frame
   * subscriber, so a ruler scrub moves only the vertical line.
   */
  rotoScrubFrame?: ReadonlySignal<number | null>;
  isPlaying: boolean;
  ready?: boolean;
  occupiedRotoFrames?: number[];
  savedRotoFrames?: PhysicsPaintWorkflowStripFrameMarker[];
  cachedRotoFrames?: PhysicPaintRotoCacheFrame[];
  rotoInterpolationEnabled?: boolean;
  rotoInterpolationMode?: PhysicPaintRotoInterpolationState['mode'];
  rotoInterpolationPending?: boolean;
  statusMessage?: string | null;
  /** Capsule icon tone: the current status message is an apply/rejection error. */
  statusIsError?: boolean;
  /** 52.1 (warm progress): 0..100 while a blank key's settle gate holds the pen.
   *  The capsule renders a thin bar so the artist knows when the canvas is
   *  released. Absent/0 = idle. */
  warmProgress?: ReadonlySignal<number>;
  /** Persisted operation-result line (UAT-3): survives the operation's own
   *  selection publication until a NEW explicit gesture or the next operation. */
  operationResult?: string | null;
  rotoMissingFrameStatusKind?: RotoMissingFrameStatusKind | null;
  onion: PhysicsPaintOnionState;
  onionPreviewFrames?: PhysicsPaintWorkflowOnionPreviewFrame[];
  showOnionHiddenDuringPreview?: boolean;
  rotoCachedPlaybackAvailable?: boolean;
  rotoCachedPlaybackStatus?: string | null;
  rotoCachedPlaybackLoop?: boolean;
  rotoCachedPlaybackFps?: number;
  projectFps?: number;
  onToggleRotoPlayback?: () => void;
  onRotoPlaybackLoopChange?: (loop: boolean) => void;
  onRotoPlaybackFpsChange?: (fps: number) => void;
  /**
   * 41-04 (D-12..D-14): session-local Audio Preview toggle. State defaults
   * Off per session (52.5 UAT — the Studio previews the studio sound alone;
   * never persisted); the intent routes through the monitor's single control
   * funnel for immediate mid-playback effect. The Document sound modal carries
   * the SAME signal as a second surface (one source of truth).
   */
  audioPreviewEnabled?: boolean;
  onAudioPreviewToggle?: () => void;
  isRotoCachedPlaybackActive?: boolean;
  /**
   * 38.1-D-01 per-tick playback surface, passed through as a signal reference.
   * Read ONLY by the nav-pill current-frame output child during active
   * playback — never .value-read in the strip body (that would subscribe all
   * ~120 cells per tick).
   */
  rotoCachedPlaybackTick?: Signal<RotoCachedPlaybackTick | null> | null;
  /** 260911-s1j: the document-level interpolation mode intent (writes every
   *  track); per-track on/off lives on the row's blend button. */
  onRotoInterpolationModeChange?: (mode: PhysicPaintRotoInterpolationState['mode']) => void;
  /** + Key header action: promote the current frame to an empty real key. */
  onAddRotoKey?: () => void;
  /**
   * quick-261025-awl (D-04): convert the current key to raster-only. The
   * confirmation lives in the strip's Raster leaf; the Studio handler does the
   * pixel-preserving purge. Absent = the Raster control is not rendered.
   */
  onRasterKey?: (frame: number) => void;
  /**
   * quick-261101-f5v: rail-scoped Raster. A selected key rail retargets the
   * action at the whole rail; the Studio re-resolves the rail at call time,
   * so this carries only the clicked rail's first key id.
   */
  onRasterRail?: (kind: RasterRailTarget['kind'], railId: string) => void;
  /**
   * quick-261025-awl: the current key's script owner. Passed as a signal
   * REFERENCE — only the Raster leaf reads .value, so the strip body and the
   * memoized chrome never subscribe to ownership changes.
   */
  frameScriptOwner?: ReadonlySignal<FrameScriptOwner>;
  /**
   * quick-261101-f5v: the rail target, also a signal REFERENCE — read only by
   * the Raster leaf (null = the key scope).
   */
  rasterRailTarget?: ReadonlySignal<RasterRailTarget | null>;
  /** + Rail header action: create a blank key that deliberately starts a NEW rail. */
  onCreateRotoKeyRail?: () => void;
  onDuplicateRotoKey?: () => void;
  onInsertRotoFrame?: () => void;
  onDeleteRotoFrame?: () => void;
  /** Stable physical timeline action bundle (D-05/D-06/D-09). */
  rotoPhysicalActions?: RotoPhysicalTimelineActionBundle;
  /**
   * studio-realm-divergence: force the document sync to the main window and
   * resolve once it has been sent. A cross-track move mutates two tracks in
   * this realm without an applyPayload (the coordinator's delete-rails cannot
   * express its exact-key delete half), so it must ship via document sync or
   * the parent's records go stale and every later physical edit is rejected.
   */
  publishDocumentSync?: () => Promise<void>;
  /** Controller-owned multi-selection set (37-02 signal). The strip never mutates or reorders it (D-05). */
  rotoSelectedKeyIds?: readonly string[];
  /** Nullable primary real-key identity; absent after replacement-style Select All. */
  rotoPrimarySelectedKeyId?: string | null;
  /** Session-only exact source-position selection shared across equivalent Loop Clip occurrences. */
  rotoSpacingSelection?: PhysicsPaintRotoSpacingSelection | null;
  /** Plain/toggle/range selection intent for one exact Loop Clip source position. */
  onSelectRotoSpacingProxy?: (proxy: PhysicsPaintRotoSpacingProxy, gesture: PhysicsPaintRotoSpacingSelectionGesture) => void;
  /** Ordinary real-key selection clears the disjoint spacing-proxy selection. */
  onClearRotoSpacingSelection?: () => void;
  /** Empty-frame navigation clears active ordinary key selection. */
  onClearRotoKeySelection?: () => void;
  /** Cmd/Ctrl-click toggle intent on a real-key cell (D-01). Never navigates. */
  onToggleRotoKeySelection?: (keyId: string) => void;
  /** Plain-click collapse intent: reduce the multi-selection to the clicked key (D-02). */
  onCollapseRotoSelectionToKey?: (keyId: string) => void;
  /**
   * Release-time group-drag reject publication (D-07/D-09, 37-03 contract):
   * fires exactly once when a group session is released on a resolver-level
   * invalid target — concise capsule copy plus the full resolver detail.
   */
  onRotoGroupDragRejected?: (reason: string, detail: string) => void;
  /** Shift-click range-selection intent on a real-key cell (D-01). Never navigates. */
  onExtendRotoKeySelection?: (keyId: string) => void;
  /** Select All guarded icon route (D-03) — shares the Studio callback with Cmd/Ctrl+A. */
  onSelectAllRotoKeys?: () => void;
  onCopyRotoFrame?: () => void;
  onCutRotoFrame?: () => void;
  onScissorKeyRail?: () => void;
  onPasteRotoFrame?: () => void;
  /**
   * Quick 261124-gfy: the Roto clipboard kind governing Duplicate, Copy,
   * Paste and Cut. Session-local (the Studio owns the signal): defaults to
   * 'raster' (Raster pressed) and resets on every Studio open; never persisted.
   */
  rotoClipboardMode?: 'raster' | 'script';
  /** Quick 261124-gfy: the segmented Raster|Script toggle intent. */
  onRotoClipboardModeChange?: (mode: 'raster' | 'script') => void;
  /** Physical real-key records for identity-based Drag targeting (D-01/D-07). */
  rotoKeyRecords?: readonly PhysicPaintRotoRealKeyRecord[];
  /** Accepted lifecycle Groups used to distinguish owned deletion gaps from unrelated empty cells. */
  rotoLoopClips?: readonly PhysicPaintRotoLoopClip[];
  /** Accepted stable real-key owners of incoming interpolation breaks. */
  rotoIncomingInterpolationBreakKeyIds?: readonly string[];
  /** Complete bounded `0 .. capacity - 1` physical projection and horizontal extent authority. */
  rotoPhysicalCells: readonly RotoPhysicalTimelineCell[];
  /**
   * Phase 43: prepared loop resolution context (one compact interval record
   * per Loop Clip). When present, the strip resolves the lazy per-frame
   * contract for its VISIBLE window only (D-32); linked occurrences keep
   * their existing cell-state semantics and are never key-selectable or
   * draggable (D-18/D-23). Absent means no loops — behavior is byte-identical
   * to the pre-43 strip.
   */
  rotoLoopResolutionContext?: PhysicPaintRotoLoopResolutionContext | null;
  /** Accepted product facts keyed by the same canonical Loop Clip identity. */
  rotoLoopPresentations?: ReadonlyMap<string, PhysicsPaintLoopClipPresentation>;
  /** Selected Group Rails in canonical placement order. */
  selectedRotoLoopClipIds?: readonly string[];
  /** Loop Rails that are members of the session rail-set (43.6 D-01); they
   *  paint the same orange selection line as single selection — no new color. */
  railSetMemberLoopIds?: readonly string[];
  /** The set anchor Loop Rail identity, if any — carries the anchor tick. */
  railSetAnchorLoopId?: string | null;
  /** Key Rails that are members of the session rail-set (43.6 D-01). */
  railSetMemberKeyRailIds?: readonly string[];
  /** The set anchor Key Rail identity, if any — carries the anchor tick. */
  railSetAnchorKeyRailId?: string | null;
  /** Passive Groups linked to the active Action; never operation scope. */
  linkedRotoLoopClipIds?: readonly string[];
  /** Product name used only by passive linked-rail accessibility copy. */
  linkedRotoActionName?: string | null;
  /** Rail selection intent; null clears rail mode before physical selection. */
  onSelectRotoLoopClip?: (
    loopId: string | null,
    gesture?: PhysicsPaintRotoSpacingSelectionGesture,
  ) => void;
  /** Session-only exact Key Rail identity; never persisted or bridged. */
  selectedRotoKeyRail?: RotoKeyRailSelection | null;
  /** Plain-only Key Rail selection intent. */
  onSelectRotoKeyRail?: (selection: RotoKeyRailSelection) => void;
  /** Key Rail rejection copy publisher for the shared status capsule. */
  onRotoKeyRailDragRejected?: (reason?: string, detail?: string) => void;
  /** 43.5-05: Push rejection copy publisher (status channel). Fires on a
   *  release-time resolver rejection; zero-delta no-op drops are filtered
   *  inside the strip (D-15) and never reach this channel. */
  onRotoPushDragRejected?: (reason?: string, detail?: string) => void;
  /** 43.6-03: batch Move rejection copy publisher (status channel). Fires on
   *  a release-time resolver rejection; zero-delta no-op drops are filtered
   *  inside the hook (D-13) and never reach this channel. */
  onRotoRailSetMoveRejected?: (reason?: string, detail?: string) => void;
  /** 43.6-03: the explicit set members in Plan 01 canonical order — the exact
   *  list the resolver validates (D-17: set membership is never re-derived in
   *  the view). */
  railSetMoveMembers?: readonly PhysicPaintRailSetMoveMember[];
  /** Accepted parent boundary used by the canonical Key Rail clamp. */
  rotoParentEndExclusive?: number;
  /** Existing Studio-local Loop Edit controller port (D-37/D-39). */
  onOpenRotoLoopEdit?: (loopId: string) => Promise<unknown>;
  /** 58-03 D-02: the Studio-local Key Rail cycle conversion entry. */
  onOpenKeyRailCycleEdit?: (firstKeyId: string) => void;
  rotoDragContextKey?: string;
  hasCopiedRotoKey?: boolean;
  keyActionInFlight?: boolean;
  mutationLocked?: boolean;
  rotoKeyState?: PhysicsPaintWorkflowRotoKeyState;
  rotoScript?: PhysicsPaintWorkflowRotoScriptState;
  /** 260905-dso: relocated buffer Apply intent — the Tools popover Actions
   *  section routes through the Studio's identity-stable handleApplyScript. */
  onApplyScript?: () => void;
  /** 260905-dso: relocated buffer Clear intent — the Tools popover Actions
   *  section routes through the Studio's identity-stable handleDiscardScript. */
  onDiscardScript?: () => void;
  /** 260905-dso: the library's transaction-phase mutation lock, passed as a
   *  signal reference so the workflow memo stays cacheable (the strip reads
   *  `.value` in render like the sibling physicalActions signal reads). */
  rotoScriptActionMutationDisabledReason?: ReadonlySignal<string | null>;
  /** 261022-ne3/261022-o2a: cloned Tools-popover Scripts + Living Script
   *  actions — the same controller actions the right-panel Scripts tab runs.
   *  Availability is passed as signal references so the workflow memo stays
   *  cacheable (the strip reads `.value` in render, like the sibling script
   *  signal reads). */
  onSaveScript?: () => void;
  /** 261022-o2a: Tools Load + Apply / Create Rail open the floating Script
   *  picker with this intent; the pick then selects the Script and runs it. */
  onOpenScriptPicker?: (intent: 'load-apply' | 'create-rail') => void;
  /** The UNFILTERED project Script library (the picker is not scope-filtered). */
  rotoScriptLibraryRows?: ReadonlySignal<readonly RotoScriptLibraryRow[]>;
  /** Living Script buffer actions (Copy / Apply / Clear). */
  onCopyScript?: () => void;
  rotoScriptLibraryAvailability?: ReadonlySignal<RotoScriptLibraryAvailability>;
  /** Header Close affordance — Studio routes through the guarded close-flush path. */
  onClose?: () => void;
  onNavigateToSyncedFrame: (frame: number) => void;
  /** D-02 amendment (audible scrub): ruler scrub armed (4px threshold crossed). */
  onScrubStart?: () => void;
  /** D-02 amendment: ruler scrub released — the final frame for the audio re-anchor. */
  onScrubEnd?: (frame: number) => void;
  onGoToFirstFrame: () => void;
  onGoToPreviousFrame: () => void;
  onGoToNextFrame: () => void;
  onGoToLastFrame: () => void;
  onOnionChange: (onion: PhysicsPaintOnionState) => void;
  /**
   * 47-01 multi-track row slice: when `tracks` is present the strip renders
   * the rows-region — the active track's rich lane PLUS one presentational
   * `PhysicsPaintTrackRow` per non-active Paint track and the fixed Background
   * row. When absent the strip renders byte-identical to the pre-47 single-lane
   * surface. Row-header clicks route through `onSelectTrack`, never mutating
   * directly in the view (controller routes through setActiveTrackId).
   */
  tracks?: readonly InternalPaintTrack[];
  /** The document's current active track id — the active lane keeps the rich strip. */
  activeTrackId?: string;
  /** The EFX Paint layer the runtime store keys per-row reads on. */
  layerId?: string;
  /** Fixed Background track (clips/fallback/visible) rendered as the muted Bg row. */
  background?: BackgroundTrack | null;
  /** Row-header click intent; the controller routes it through setActiveTrackId. */
  onSelectTrack?: (trackId: string) => void;
  /** 47 close-out UAT round 5: one-click cross-track selection — a click on a
   *  non-active row's frame/key cell selects it and activates the track in the
   *  same click (controller routes through setActiveTrackId + selection). */
  onSelectTrackFrame?: (trackId: string, frame: number) => void;
  /** One-click rail selection on a non-active row — activates the track and
   *  selects the clicked Key Rail / Loop Clip rail (controller-owned). */
  onSelectTrackRail?: (trackId: string, rail: TrackRowRailSelection) => void;
  /** 47-01 mockup redesign: '+' add-track intent (controller routes through addTrack). */
  onAddTrack?: () => void;
  /** Eye toggle intent (controller routes through setTrackVisible). */
  onToggleTrackVisible?: (trackId: string, visible: boolean) => void;
  /** 47 UAT: per-row frame-blending toggle intent — the controller toggles
   *  the track's canonical interpolation state (physicPaintStore). */
  onToggleBlend?: (trackId: string) => void;
  /** Rename commit intent (controller routes through renameTrack). */
  onRenameTrack?: (trackId: string, name: string) => void;
  /** Copy intent (controller routes through duplicateTrack). */
  onDuplicateTrack?: (trackId: string) => void;
  /** Trash intent — the strip opens the acknowledge-and-delete dialog through
   *  the pure requestDeleteTrack preview; the dialog's Confirm is the ONLY
   *  commit surface (D-17). */
  onDeleteTrack?: (trackId: string) => void;
  /** 47-02 Task 2: header-drag reorder intent (controller routes through
   *  reorderTrack(layerId, trackId, newOrder) — writes the order field only). */
  onReorderTrack?: (trackId: string, newOrder: number) => void;
  /** 49-05 Task 1 (S1): the locked Bg row's Import control — the controller
   *  routes it through the Studio's picker swap signal (49-04 mount). */
  onImportBackground?: () => void;
  /** 49-05 Task 2 (S4): a click on a Bg clip rail routes clip selection to the
   *  right-panel `Background Clip` section (consumed by 49-06). The strip never
   *  owns the selection signal — the controller does. */
  onSelectBackgroundClip?: (clipId: string) => void;
  /** 49-06 (UAT round 2): clicking an EMPTY Background row cell is the
   *  placement gesture — the controller selects the target frame (the import
   *  icon then imports AT that frame) and clears any selected Bg clip. */
  onSelectBackgroundFrame?: (frame: number) => void;
  /** 49-06 (UAT round 2): the selected Bg clip id — the matching rail paints
   *  the orange selection treatment. */
  selectedBackgroundClipId?: string | null;
  /** 49-06 (UAT round 2): the placement-target frame — the clicked empty Bg
   *  cell carries a subtle marker. */
  backgroundPlacementFrame?: number | null;
  /* ---- 52.5-01b Task 3 (D-06/D-07/D-08/D-09): the document sound band ----
     261008-ig1 Task 2: the BAND takes the full clip LIST (array order
     canonical) plus the Studio-owned selection signal — the strip body never
     reads the selection (narrow-read law; only the per-clip children do). */
  /** The placed document sound clips (absent/empty = the band renders the
   *  frame numbers only — no stain, no trim bar). */
  documentAudios?: readonly DocumentSoundClip[];
  /** Studio-owned selection signal — handlers are the only writers. */
  selectedSoundId?: Signal<string | null> | null;
  /** Double-click a clip band — opens THAT clip's modal (quick 261218-vgz:
   *  the Document sound launcher moved to the canvas action stack). */
  onDocumentSoundDblClick?: (clipId: string) => void;
  /** Gesture settle — commits a dragged start/in/out through the Studio's
   *  per-clip store door (the patch carries the gesture's clipId); returns
   *  whether the commit was accepted (rejected or no-op clamps restore the
   *  prior accepted span). */
  onDocumentSoundSettle?: (patch: SoundBandGesturePatch) => boolean;
  /** Reveal request {frame, nonce} from a modal list-row click — the strip
   *  positions the viewport ONCE per nonce (qad law; never snaps back). */
  revealRequest?: { frame: number; nonce: number } | null;
}

/** Phase 60 (D-10): the ruler never subdivides below this many frames. */
const RULER_STEP = 3;
/* Phase 60 (ZOOM-05): there is no module-private pitch constant any more.
   Every pitch consumer reads the session authority (`timelineZoom.metrics`,
   18 × scale in 0.25x–4x); the cell GAP scales with it and rides the same
   metrics record into both rail types. */

/* 47-01 UAT round 3: flexible strip height. The fixed chrome bands are
   46 (header) + 1 (strip border) + 1 (timeline border) + 36 (ruler, the
   52.5-01b D-07 band 28 -> 36 for the waveform stain) + 34 (action row) +
   14 (scrollbar), i.e. 46 + 1 + 1 + 36 + 34 + 14 = 132. The strip
   defaults to exactly enough
   height for every track row + the Bg row (31px each — 30px layout + 1px
   between stacked rows, v2.0.1 UAT), capped at 270px so the canvas keeps
   room; the top-edge drag handle lets the user shrink (vertical scroll
   appears) or grow up to the full content height — never beyond the number
   of tracks. */
// 47-01 UAT round 7: the row is 31px (6px rail band + 22px cells + 3px floor).
const STRIP_ROW_HEIGHT_PX = 31;
const STRIP_CHROME_HEIGHT_PX = 132;
const STRIP_MAX_HEIGHT_PX = 270;
const STRIP_MIN_ROWS = 1;

/** 59-11 (MUI-04/MUI-05): the ONE measured row layout. Every rail row is one
 *  strip row unit (31px) tall; an expanded motion block adds one
 *  `TIMELINE_MOTION.laneHeight` row per VISIBLE display lane (grouped Position
 *  counts once, so the maximum is four) plus a single post-block gap. The
 *  content height, the header column and the reorder insertion index all read
 *  this array — there is no second height derivation anywhere. */
export interface TrackRowLayoutInput {
  readonly trackId: string;
  /** Visible DISPLAY-lane count for this row (0 for every row whose block is
   *  closed, which is every row except the expanded one). */
  readonly laneCount: number;
}

export interface TrackRowLayoutEntry {
  readonly trackId: string;
  /** Row top in the strip's scroll content, in px. */
  readonly offset: number;
  /** The rail/cell band — always one row unit. */
  readonly railHeight: number;
  /** Clamped visible display-lane count. */
  readonly laneCount: number;
  /** railHeight + lanes × laneHeight + (lanes > 0 ? postBlockGap : 0). */
  readonly height: number;
}

export interface TrackRowLayout {
  readonly rows: readonly TrackRowLayoutEntry[];
  readonly totalHeight: number;
}

/** The display projection can never exceed four rows (59-10). */
const MAX_MOTION_DISPLAY_LANES = 4;

/** The reorder band's geometry: viewport top + the band's current scroll. */
export interface ReorderBandMetrics {
  readonly top: number;
  readonly scrollTop: number;
}

/**
 * 59-11 Task 3 (MUI-05, T-59-31): the measured, block-aware reorder insertion
 * index. Walks the ONE layout array and returns the index of the row whose
 * RAIL band contains the point, clamped to `[0, layout.length - 1]`.
 *
 * A point inside an expanded channel block resolves to that block's OWN rail
 * index — never to a neighbouring row and never to a fractional position
 * between lanes. With no lanes this is exactly the pre-59-11 uniform
 * computation (`floor(y / rowUnit)`), because every height is one row unit.
 */
export function resolveReorderInsertionIndex(
  clientY: number,
  band: ReorderBandMetrics,
  layout: readonly TrackRowLayoutEntry[],
): number {
  const lastIndex = layout.length - 1;
  if (lastIndex < 0) return 0;
  const contentY = clientY - band.top + band.scrollTop;
  if (!Number.isFinite(contentY) || contentY <= 0) return 0;
  for (let index = 0; index <= lastIndex; index += 1) {
    const entry = layout[index]!;
    if (contentY < entry.offset + entry.height) return index;
  }
  return lastIndex;
}

export function resolveTrackRowLayout(
  rows: readonly TrackRowLayoutInput[],
): TrackRowLayout {
  // The strip always supplies the placeholder row for an empty document, so
  // no rows here genuinely means no content (total 0), never a hidden 31.
  const railHeight = STRIP_ROW_HEIGHT_PX;
  const entries: TrackRowLayoutEntry[] = [];
  let offset = 0;
  for (const row of rows) {
    const laneCount = Number.isFinite(row.laneCount)
      ? Math.max(0, Math.min(MAX_MOTION_DISPLAY_LANES, Math.floor(row.laneCount)))
      : 0;
    const height = railHeight
      + laneCount * TIMELINE_MOTION.laneHeight
      + (laneCount > 0 ? TIMELINE_MOTION.postBlockGap : 0);
    entries.push({ trackId: row.trackId, offset, railHeight, laneCount, height });
    offset += height;
  }
  return { rows: entries, totalHeight: offset };
}

/** 52.5-01b Task 3: the live sound-band gesture session (identity fixed at
 *  pointer-down; `next` is the clamped preview state, `origin` the commit
 *  baseline for rejected settles). */
interface SoundBandGestureSession {
  /** 261008-ig1 Task 3: `'duplicate'` joins the union — the bare-alt clone
   *  intent is stamped at pointer-down and never switches mid-gesture. */
  readonly kind: SoundBandGestureKind;
  /** 261008-ig1 Task 2: the clip this gesture drives — stamped once at
   *  pointer-down; the settle payload routes through the per-clip door. */
  readonly clipId: string;
  readonly pointerId: number;
  readonly originX: number;
  readonly origin: SoundBandValues;
  armed: boolean;
  next: SoundBandValues;
  removeWindowListeners: () => void;
}

/** Per-clip DOM handles the gesture preview mutates directly (no per-move
 *  strip re-render). One record per clip id, created on first sight. */
interface SoundClipDomEls {
  stain: HTMLDivElement | null;
  wave: SVGSVGElement | null;
  overlay: SVGGElement | null;
  edgeStart: HTMLDivElement | null;
  edgeEnd: HTMLDivElement | null;
}

/**
 * 47-02 Task 3 (TML-03/D-05): the pure ensure-active-row-visible delta.
 * Given one row's lane bounds and the rows-region viewport bounds, all in
 * CONTENT coordinates (lane = absolute scrollable content position;
 * viewportTop = current scrollTop; viewportBottom = scrollTop + clientHeight),
 * returns the scrollTop adjustment that brings the row into view:
 * - row below the viewport → positive delta aligning the row's bottom with
 *   the viewport's bottom;
 * - row above the viewport → negative delta aligning the row's top with the
 *   viewport's top;
 * - fully visible → 0.
 * A row TALLER than the viewport can never be fully visible, so the delta
 * clamps to align the row's TOP with the viewport's top (never scrolls past
 * the row's own top). The caller additionally clamps the result to the
 * scroll extent; this function stays pure so the test can prove the whole
 * geometry table without a DOM.
 */
export function computeEnsureRowScrollDelta(
  laneTop: number,
  laneBottom: number,
  viewportTop: number,
  viewportBottom: number,
): number {
  const laneHeight = laneBottom - laneTop;
  const viewportHeight = viewportBottom - viewportTop;
  if (laneHeight >= viewportHeight) {
    // Taller-than-viewport row: pin the row's top to the viewport's top.
    return laneTop - viewportTop;
  }
  if (laneTop < viewportTop) return laneTop - viewportTop;
  if (laneBottom > viewportBottom) return laneBottom - viewportBottom;
  return 0;
}
const EMPTY_LOOP_PRESENTATIONS: ReadonlyMap<string, PhysicsPaintLoopClipPresentation> = new Map();
const EMPTY_SPACING_PROXIES: ReadonlyMap<number, PhysicsPaintRotoSpacingProxy> = new Map();
const EMPTY_CACHED_ROTO_FRAMES: readonly PhysicPaintRotoCacheFrame[] = [];
const EMPTY_STRING_IDS: readonly string[] = [];
const EMPTY_KEY_ID_SET: ReadonlySet<string> = new Set<string>();
const EMPTY_RAIL_SET_MOVE_MEMBERS: readonly PhysicPaintRailSetMoveMember[] = [];
const EMPTY_RAIL_SET_GAP_PREVIEW_FRAMES: ReadonlySet<number> = new Set<number>();
const NOOP_KEY_RAIL_SELECTION = (_selection: RotoKeyRailSelection): void => {};

/** D-09: the step is adaptive (smallest multiple of RULER_STEP leaving ≥40px). */
function buildRulerTicks(frameCells: number[], step: number): number[] {
  // D-10: never subdivide below the minimum step — the guard doubles as the
  // fallback when a bad pitch reaches the filter.
  const resolvedStep = Number.isFinite(step) && step >= RULER_STEP ? step : RULER_STEP;
  return frameCells.filter((frame) => frame % resolvedStep === 0);
}

interface RotoTimelineStructuralIndex {
  readonly frameCells: number[];
  readonly physicalCellByAppFrame: ReadonlyMap<number, RotoPhysicalTimelineCell>;
  readonly generatedRotoFrames: readonly number[];
  readonly cachedFrameByAppFrame: ReadonlyMap<number, PhysicPaintRotoCacheFrame>;
  readonly realCachedFrameSet: ReadonlySet<number>;
  readonly lifecycleTargetByAppFrame: ReadonlyMap<number, PhysicPaintRotoGroupFrameTarget>;
}

/**
 * The strip's sole physical extent boundary. A projection is safe to render
 * only when every array position names that same physical frame; otherwise a
 * partial, duplicate, or reordered input could silently create a second extent.
 */
export function buildRotoTimelineStructuralIndex(
  physicalCells: readonly RotoPhysicalTimelineCell[],
  cachedFrames: readonly PhysicPaintRotoCacheFrame[],
  acceptedGroupDocument: Pick<PhysicPaintRotoPhysicalDocument, 'realKeyRecords' | 'loopClips'>,
  classifyTarget: typeof classifyPhysicPaintRotoGroupFrameTarget = classifyPhysicPaintRotoGroupFrameTarget,
): RotoTimelineStructuralIndex {
  if (physicalCells.length === 0 || physicalCells.length > PHYSIC_PAINT_MAX_APPLY_FRAMES) {
    throw new Error(`Invalid Roto physical projection length: expected 1 to ${PHYSIC_PAINT_MAX_APPLY_FRAMES} cells.`);
  }
  const frameCells: number[] = [];
  const physicalCellByAppFrame = new Map<number, RotoPhysicalTimelineCell>();
  const generatedRotoFrames: number[] = [];
  const cachedFrameByAppFrame = new Map<number, PhysicPaintRotoCacheFrame>();
  const realCachedFrameSet = new Set<number>();
  for (const cachedFrame of cachedFrames) {
    const existing = cachedFrameByAppFrame.get(cachedFrame.appFrame);
    if (!existing || (existing.source !== 'real-key' && cachedFrame.source === 'real-key')) {
      cachedFrameByAppFrame.set(cachedFrame.appFrame, cachedFrame);
    }
    if (cachedFrame.source === 'real-key') realCachedFrameSet.add(cachedFrame.appFrame);
  }

  const lifecycleTargetByAppFrame = new Map<number, PhysicPaintRotoGroupFrameTarget>();
  for (let appFrame = 0; appFrame < physicalCells.length; appFrame += 1) {
    const cell = physicalCells[appFrame];
    if (!cell || cell.appFrame !== appFrame) {
      throw new Error(`Invalid Roto physical projection at index ${appFrame}: expected appFrame ${appFrame}.`);
    }
    frameCells.push(appFrame);
    physicalCellByAppFrame.set(appFrame, cell);
    if (cell.kind === 'generated') {
      generatedRotoFrames.push(appFrame);
      if (!cachedFrameByAppFrame.has(appFrame)) {
        cachedFrameByAppFrame.set(appFrame, {
          frameIndex: 0,
          appFrame,
          bytes: new Uint8Array(0),
          source: 'generated-interpolation',
        });
      }
    }
    lifecycleTargetByAppFrame.set(appFrame, classifyTarget({
      document: acceptedGroupDocument,
      appFrame,
    }));
  }
  return { frameCells, physicalCellByAppFrame, generatedRotoFrames, cachedFrameByAppFrame, realCachedFrameSet, lifecycleTargetByAppFrame };
}



function isSavedFrame(markers: PhysicsPaintWorkflowStripFrameMarker[] | undefined, frame: number): boolean {
  return Boolean(markers?.some(marker => marker.frame === frame && marker.saved !== false && marker.source !== 'generated-interpolation'));
}

/**
 * Shared guarded-action tooltip copy (36.15-08, UAT Gap D). The tooltip shows
 * only the description or 'unavailable: {verbatim controller reason}' — the
 * Plan 01 '{Action} — ' tool-name prefix is dropped because every bottom-row
 * action now carries a short visible label next to its icon.
 */
function buildGuardedActionTooltipCopy(description: string, disabledReason: string | null): string {
  return disabledReason ? `unavailable: ${disabledReason}` : description;
}

/** 261022-cfn follow-up: a linked Rail repeat is any virtual linked occurrence
 *  past the source cycle — 'linked-unresolved' (always a repeat) or a
 *  linked/linked-generated/linked-gap cell with repeatInstance > 0. The + Rail
 *  button greys on these so it can never break a linked repeat silently. */
function isLinkedRepeatFrameResolution(resolution: PhysicPaintRotoFrameResolution | null | undefined): boolean {
  return resolution?.kind === 'linked-unresolved'
    || ((resolution?.kind === 'linked'
      || resolution?.kind === 'linked-generated'
      || resolution?.kind === 'linked-gap')
      && resolution.repeatInstance > 0);
}

type RotoDragCandidateKind = 'empty' | 'real-key' | 'generated' | 'outside' | 'locked';
interface RotoDragPreviewState {
  movedKeyId: string;
  sourceAppFrame: number;
  publication: RotoDragPublication | null;
  candidateKind: RotoDragCandidateKind;
  candidateValid: boolean;
  error: string | null;
  pending: boolean;
  /** True when the gesture session is a group drag (selection >= 2 containing the grabbed key). */
  groupDrag: boolean;
  /** Resolver-supplied blocked destination frames for the blocked-target preview (D-08); null otherwise. */
  conflictingAppFrames: readonly number[] | null;
}

interface RotoDragGestureSession {
  pointerId: number;
  movedKeyId: string;
  sourceAppFrame: number;
  sourceElement: HTMLButtonElement;
  originX: number;
  originY: number;
  latestX: number;
  latestY: number;
  started: boolean;
  groupDrag: boolean;
  candidateTarget: RotoDragTarget | null;
  candidateKind: RotoDragCandidateKind;
  candidateValid: boolean;
  candidateError: string | null;
  /** Group-preparation failure detail retained for release-time publication (D-07/D-09); null on single-key paths. */
  candidateConflicts: readonly number[] | null;
  candidateDetail: string | null;
  publication: RotoDragPublication | null;
  rafId: number | null;
  lastRafTime: number | null;
  validityKey: string;
  cleanup: () => void;
}

const ROTO_DRAG_THRESHOLD_PX = 6;
const ROTO_EDGE_SCROLL_ZONE_PX = 32;
const ROTO_EDGE_SCROLL_MIN_PX_PER_SECOND = 40;
const ROTO_EDGE_SCROLL_MAX_PX_PER_SECOND = 160;

/**
 * Identity-based target signature equality (D-09). Two targets are equal when
 * their kind, resolved appFrame (for physical-cell), and targetKeyId (for
 * before-key/after-key) all match. The strip uses this to require that the
 * pointer-up release target matches the retained publication's target
 * signature before committing — preventing stale or sliding-target commits.
 */
function targetSignaturesEqual(
  target: RotoDragTarget,
  signature: RotoDragTargetSignature,
): boolean {
  if (target.kind !== signature.kind) return false;
  if (target.kind === 'physical-cell') {
    if (signature.kind !== 'physical-cell') return false;
    return (target.appFrame ?? null) === (signature.appFrame ?? null);
  }
  // before-key / after-key
  if (signature.kind === 'physical-cell') return false;
  return (target.targetKeyId ?? null) === (signature.targetKeyId ?? null);
}

/**
 * Locate a mounted Roto key cell by its opaque bounded key identity (CR-04).
 * Key IDs are opaque resolver strings; interpolating them into a CSS
 * attribute selector can throw for valid CSS-string edge cases, so the lookup
 * compares `dataset.rotoKeyId` directly instead of building a selector.
 */
function findRotoKeyCellByKeyId(scroller: HTMLElement, keyId: string): HTMLElement | null {
  for (const cell of scroller.querySelectorAll<HTMLElement>('[data-roto-key-id]')) {
    if (cell.dataset.rotoKeyId === keyId) return cell;
  }
  return null;
}

function getRotoDragFeedback(preview: RotoDragPreviewState | null): string | null {
  if (!preview) return null;
  if (preview.pending) {
    return preview.publication
      ? getRotoDragPreviewViewModel(preview.publication.proposal, { committing: true }).conciseStatus
      : 'Committing Roto key move...';
  }
  if (!preview.candidateValid || !preview.publication) return preview.error;
  return getRotoDragPreviewViewModel(preview.publication.proposal).conciseStatus;
}

/**
 * 38.1-D-01 live surface 2: the minimal current-frame indicator — the EXISTING
 * nav-pill element `<output class="physics-paint-current-frame">` (Open
 * Question 1 RESOLVED: element, class, and placement pinned, unchanged).
 * During active cached playback it reads the per-tick playback appFrame signal
 * (only this child re-renders per tick); otherwise it shows props.currentFrame
 * exactly as before. The signal is never read when playback is inactive, so an
 * idle strip holds zero per-tick subscriptions.
 *
 * 261105-cgl Task 2: the readout is now the go-to-frame trigger. The output
 * element/class/content/placement are untouched; the popover is anchored to a
 * zero-chrome button wrapping it. The mode/draft state is local session UI —
 * nothing is persisted, and the popover never follows playback ticks while
 * open (the draft seeds once on open from the live read). Every commit resolves
 * through the pure `resolveFrameGotoTarget` (finite-checked, rounded, clamped)
 * before it reaches the Studio's existing synced-frame navigation path.
 */
function RotoPlaybackCurrentFrameOutput(props: {
  currentFrame: Signal<number>;
  playbackActive: boolean;
  playbackTick: Signal<RotoCachedPlaybackTick | null> | null | undefined;
  /** Project fps — the Frame<->Seconds unit law (playback fps never applies). */
  fps?: number;
  /** Last reachable frame index; every entry clamps into [0, lastFrame]. */
  lastFrame?: number;
  onGoToFrame?: (frame: number) => void;
}) {
  const playbackAppFrame = props.playbackActive ? props.playbackTick?.value?.appFrame ?? null : null;
  const frame = playbackAppFrame ?? props.currentFrame.value;
  const lastFrame = Math.max(0, props.lastFrame ?? 0);
  const fps = props.fps ?? 1;
  // 261105-cgl UAT: local popup state is signal-backed (the project's
  // reactivity law) so the unit switch re-renders deterministically.
  const open = useSignal(false);
  // Shared timeline unit — the switch also retimes the ruler tick labels.
  const unitMode = getTimelineUnitMode();
  // The canonical position, kept in FRAMES. Both units display the same
  // position, so switching Frame<->Seconds never re-derives or drifts.
  const draftFrame = useSignal(0);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const closeFrameGoto = useCallback(() => { open.value = false; }, []);

  // Dismissal mirrors the Tools popover's one-layer rule: listeners exist only
  // while open, and Escape consumes the key before the Studio dispatcher (one
  // Escape handles at most one layer). No backdrop, no focus trap.
  useEffect(() => {
    if (!open.value) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!shouldDismissToolboxPopover(event.target, [triggerRef.current, panelRef.current])) return;
      // Commit a typed value before the panel unmounts: the stepper commits on
      // blur, and closing first would drop the entry (UAT "no work").
      const active = typeof document !== 'undefined' ? document.activeElement : null;
      if (active instanceof HTMLElement && panelRef.current?.contains(active)) active.blur();
      closeFrameGoto();
    };
    const onEscapeKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      closeFrameGoto();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onEscapeKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onEscapeKeyDown, true);
    };
  }, [open.value, closeFrameGoto]);

  const openFrameGoto = () => {
    // The unit is a timeline display choice — it survives close/reopen.
    // Seed ONCE from the live read — the popover never follows playback ticks.
    const live = props.playbackActive
      ? props.playbackTick?.peek()?.appFrame ?? props.currentFrame.peek()
      : props.currentFrame.peek();
    draftFrame.value = normalizeFrameGotoFrame(live, lastFrame) ?? 0;
    open.value = true;
  };

  const commitFrameGoto = (value: number) => {
    const target = resolveFrameGotoTarget(unitMode, value, fps, lastFrame);
    if (target === null) return;
    draftFrame.value = target;
    props.onGoToFrame?.(target);
  };

  const displayValue = resolveFrameGotoValue(unitMode, draftFrame.value, fps);
  const frameMode = unitMode === 'frame';

  return (
    <Fragment>
      <button
        ref={triggerRef}
        type="button"
        class="physics-paint-current-frame-trigger"
        aria-haspopup="dialog"
        aria-expanded={open.value}
        aria-controls={open.value ? 'physics-paint-frame-goto-popover' : undefined}
        aria-label={`Frame ${frame} — open the go-to-frame popup`}
        title="Frame — click to go to a frame"
        onClick={() => { if (open.value) closeFrameGoto(); else openFrameGoto(); }}
      >
        <output class="physics-paint-current-frame">{playbackAppFrame ?? props.currentFrame.value}</output>
      </button>
      <PhysicsPaintToolboxPopover
        anchorRef={triggerRef}
        panelRef={panelRef}
        open={open.value}
        panelId="physics-paint-frame-goto-popover"
        className="physics-paint-frame-goto-popover"
        ariaLabel="Go to frame"
        dismissExempt
      >
        <div class="physics-paint-frame-goto-mode" role="group" aria-label="Go-to unit">
          <button
            type="button"
            aria-pressed={frameMode}
            // UAT: switch on pointerdown as well as click — the unit must
            // change the instant the press lands, before any dismissal path.
            onPointerDown={(event) => { event.preventDefault(); setTimelineUnitMode('frame'); }}
            onClick={() => { setTimelineUnitMode('frame'); }}
          >Frame</button>
          <button
            type="button"
            aria-pressed={!frameMode}
            onPointerDown={(event) => { event.preventDefault(); setTimelineUnitMode('seconds'); }}
            onClick={() => { setTimelineUnitMode('seconds'); }}
          >Seconds</button>
        </div>
        <label class="physics-paint-frame-goto-field">
          <span>{frameMode ? 'Frame number' : 'Time in seconds'}</span>
          <NumericStepper
            value={displayValue}
            onChange={commitFrameGoto}
            min={0}
            max={frameMode ? lastFrame : framesToSeconds(lastFrame, fps)}
            step={frameMode ? undefined : 0.1}
            precision={frameMode ? undefined : 2}
            ariaLabel={frameMode ? 'Frame number' : 'Time in seconds'}
            class="physics-paint-frame-goto-stepper"
          />
        </label>
      </PhysicsPaintToolboxPopover>
    </Fragment>
  );
}

/**
 * 260827-s52 Task 2: the full-height playhead bar — a 2px accent line overlaying
 * the ruler, every track row, and the Bg row at the current frame. It derives
 * from the EXISTING current-frame signal plus (only while playback is active)
 * the per-tick playback signal — mirroring RotoPlaybackCurrentFrameOutput, so
 * an idle strip holds zero per-tick subscriptions and only this leaf re-renders
 * per tick during playback. No new position state exists here: cursorAppFrame
 * (props.currentFrame, fed by launchContext.startFrame) stays the single
 * position source, so the bar follows seeks, cell navigation, playback ticks,
 * and undo/redo restores for free. CSS enforces pointer-events: none (T-s52-03).
 */
function PhysicsPaintPlayheadBar(props: { currentFrame: Signal<number>; scrubFrame?: ReadonlySignal<number | null>; playbackActive: boolean; playbackTick: Signal<RotoCachedPlaybackTick | null> | null | undefined; frameCount: number; onHandlePointerDown?: (event: PointerEvent) => void }) {
  // G-52-9 drag-gate: while the ruler scrub gesture is armed the scrub feed
  // wins — this leaf is the ONLY strip UI that follows the drag (the Studio
  // runs no startFrame propagation mid-drag, so props.currentFrame holds the
  // gesture's origin frame until the release settle).
  const frame = props.playbackActive
    ? (props.playbackTick?.value?.appFrame ?? props.currentFrame.value)
    : (props.scrubFrame?.value ?? props.currentFrame.value);
  const clampedFrame = Math.max(0, Math.min(frame, Math.max(0, props.frameCount - 1)));
  // Phase 60 (D-13): the bar follows the live pitch. TIMELINE_LANE_ORIGIN_PX is
  // the v2.0.1 timeline-scroll content gutter (README §3 — the ruler/cell
  // origin); + pitch/2 − 1 = half a cell minus half the 2px line, so the bar
  // centres on the frame. At scale 1 this is exactly the former 6 + f*18 + 8.
  const pitch = timelineZoom.metrics.value.pitch;
  const left = TIMELINE_LANE_ORIGIN_PX + clampedFrame * pitch + pitch / 2 - 1;
  return (
    <>
      <div class="physics-paint-playhead-bar" aria-hidden="true" style={{ left: `${left}px` }}>
        {/* UAT round 3: the dedicated scrub handle — a small square on the
            playhead. Dragging it scrubs without ever touching the clip (the
            clip is a selection/drag target, never a scrub target). The bar
            stays pointer-events:none (T-s52-03); only this square takes input. */}
        <div
          class="physics-paint-playhead-handle"
          title="Drag to scrub"
          onPointerDown={(event) => props.onHandlePointerDown?.(event as unknown as PointerEvent)}
        ></div>
      </div>
      {/* The band-edge continuation: a 1px translucent line spanning the key
          cells and rows, painted separately so the ruler-band accent keeps its
          solid 2px weight. +0.5px centres the 1px line on the 2px bar. */}
      <div
        class="physics-paint-playhead-trail"
        aria-hidden="true"
        style={{ left: `${left + 0.5}px` }}
      ></div>
    </>
  );
}

function PhysicsPaintWorkflowLiveStatus(props: { capsuleText: Signal<string>; isError: boolean; warmProgress?: ReadonlySignal<number> }) {
  const tooltip = useStyledTooltip();
  const capsuleText = props.capsuleText.value;
  const warm = props.warmProgress?.value ?? 0;
  const warming = warm > 0 && warm < 100;
  return (
    <div
      class={`physics-paint-status-capsule${props.isError ? ' physics-paint-status-capsule-error' : ''}`}
      role={props.isError ? 'alert' : 'status'}
      aria-live="polite"
      onPointerEnter={tooltip.onPointerEnter}
      onPointerLeave={tooltip.onPointerLeave}
    >
      {props.isError
        ? <TriangleAlert size={16} aria-hidden="true" />
        : <Info size={16} aria-hidden="true" />}
      <span class="physics-paint-status-capsule-text">{capsuleText}</span>
      {warming && (
        <span class="physics-paint-status-capsule-warm" aria-hidden="true">
          <span class="physics-paint-status-capsule-warm-fill" style={{ width: `${warm}%` }} />
        </span>
      )}
      <PhysicsPaintStyledTooltip visible={tooltip.visible} region="top">{capsuleText}</PhysicsPaintStyledTooltip>
    </div>
  );
}

/**
 * 59-12 Task 4 (MOTN-10): the merge-drop confirmation row. This leaf alone
 * subscribes to the session notice signal — the strip body never reads it, so a
 * notice change re-renders just this row. Inline token styling keeps this task
 * out of physicsPaintStudio.css. The notice is session-only: publish performs
 * no store write, no revision bump and creates no undo entry.
 */
function RailMotionMergeNoticeRow() {
  const notice = railMotionMergeNotice.value;
  const undoable = railMotionMergeNoticeUndoable.value;
  if (notice === null) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-roto-motion-merge-notice="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        minHeight: '24px',
        margin: '0 8px',
        padding: '2px 8px',
        border: '1px solid var(--color-border-subtle, #2a3a4a)',
        borderRadius: '4px',
        background: 'var(--color-bg-root, #0f0f0f)',
        color: 'var(--sidebar-text-primary, #e5edf8)',
        fontSize: '11px',
        lineHeight: '16px',
      }}
    >
      <span>{buildRailMotionMergeNoticeCopy(notice, { undoable })}</span>
      <button
        type="button"
        class="physics-paint-roto-key-icon-button"
        aria-label="Dismiss rail merge notice"
        onClick={() => dismissRailMotionMergeNotice()}
      >
        Dismiss
      </button>
    </div>
  );
}

/**
 * quick-261025-awl (D-04): the Raster header action, rendered immediately
 * before Tools. The leaf owns the confirmation state (a ref-held signal — never
 * useState), the styled tooltip and the portaled dialog, so the strip body
 * never subscribes to ownership: only this leaf reads `props.ownerSignal.value`.
 *
 * The dialog reuses the Memory-tab confirmation classes and focus contract:
 * Cancel is focused synchronously on open, Escape closes, Tab cycles the two
 * buttons. Confirm closes first, then forwards the frame — the Studio handler
 * re-validates everything and does the pixel-preserving purge.
 */
function PhysicsPaintRasterKeyControl(props: {
  currentFrame: Signal<number>;
  ownerSignal: ReadonlySignal<FrameScriptOwner>;
  ready: boolean;
  playbackActive: boolean;
  mutationLocked: boolean;
  onRasterKey?: (frame: number) => void;
  onRasterRail?: (kind: RasterRailTarget['kind'], railId: string) => void;
  railTargetSignal?: ReadonlySignal<RasterRailTarget | null>;
}) {
  const tooltip = useStyledTooltip();
  // One signal for the lifetime of the leaf — created in a ref (never a fresh
  // signal per render, never useState).
  const openRef = useRef<Signal<boolean> | null>(null);
  if (openRef.current === null) openRef.current = signal(false);
  const openSignal = openRef.current;
  const open = openSignal.value;
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  const frame = props.currentFrame.value;
  const owner = props.ownerSignal.value;
  // quick-261101-f5v (D-01): a selected key rail wins the Raster scope. The
  // rail target arrives as a signal REFERENCE and is read HERE only, so the
  // strip body and the memoized chrome never subscribe to it.
  const railTarget = props.railTargetSignal?.value ?? null;
  const railMode = railTarget !== null;
  const presentation = railTarget !== null
    ? resolveRasterRailPresentation({
      hasScript: railTarget.hasScript,
      ready: props.ready,
      playbackActive: props.playbackActive,
      mutationLocked: props.mutationLocked,
      frameCount: railTarget.frames.length,
    })
    : resolveRasterKeyPresentation({
      hasScript: owner !== null,
      ready: props.ready,
      playbackActive: props.playbackActive,
      mutationLocked: props.mutationLocked,
    });

  // Modal focus: Cancel is the quiet default, exactly like the Memory tab.
  // Synchronous (no rAF) so the harness and Node tests can run the whole flow.
  useEffect(() => {
    if (!open) return;
    const target = cancelRef.current;
    if (target && typeof target.focus === 'function') target.focus();
  }, [open]);

  // The strip clips overflow, so the dialog portals to document.body and is
  // positioned above the strip with the shared toolbox placement helper
  // (start hidden, then set left/top/visibility — the PhysicsPaintToolboxPopover
  // contract).
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    if (!open || !dialog || !trigger) return;
    const panelSize = { width: dialog.offsetWidth, height: dialog.offsetHeight };
    const anchorRect = trigger.getBoundingClientRect();
    const strip = trigger.closest('.physics-paint-workflow-strip');
    const stripRect = strip ? strip.getBoundingClientRect() : anchorRect;
    const placement = computeToolboxPopoverPlacement({ anchorRect, stripRect, panelSize });
    dialog.style.left = `${placement.left}px`;
    dialog.style.top = `${placement.top}px`;
    dialog.style.visibility = 'visible';
  });

  const closeConfirm = () => {
    openSignal.value = false;
  };
  const confirmRaster = () => {
    closeConfirm();
    // quick-261101-f5v: the rail scope forwards the clicked rail identity; the
    // Studio re-resolves it at call time. The key scope is unchanged.
    if (railTarget !== null) {
      props.onRasterRail?.(railTarget.kind, railTarget.railId);
      return;
    }
    props.onRasterKey?.(props.currentFrame.peek());
  };

  // quick-261101-f5v (D-08): the dialog names the scope. A multi-key rail
  // names its frame range and the skip rule; a ONE-key rail reuses the exact
  // key copy with that rail's own frame, and the key scope keeps the current
  // frame. An empty rail never opens a dialog (the control is disabled with
  // the empty-rail reason).
  const railRange = railTarget ? formatRasterRailRange(railTarget.frames) : '';
  const multiKeyRail = railTarget !== null && railTarget.frames.length > 1;
  const scopeFrame = railTarget !== null && railTarget.frames.length === 1
    ? railTarget.frames[0]!
    : frame;
  const dialogAria = multiKeyRail ? `Raster rail keys ${railRange}` : `Raster key ${scopeFrame}`;
  const dialogTitle = multiKeyRail ? `Raster rail keys ${railRange}?` : `Raster key ${scopeFrame}?`;
  const dialogBody = multiKeyRail
    ? 'Every scripted key on this rail loses its Brush and Water color script and keeps its painted pixels. Keys without cached pixels are skipped. Move, Select and replay are lost for those keys.'
    : "This removes the key's Brush and Water color script and keeps the painted pixels. Move, Select and replay are lost for this key.";
  const dialogConfirm = multiKeyRail ? 'Raster rail keys' : 'Raster key';

  const dialog = open ? (
    <div
      ref={dialogRef}
      class="physics-paint-memory-confirmation physics-paint-raster-confirmation"
      role="dialog"
      aria-modal="true"
      aria-label={dialogAria}
      style={{ visibility: 'hidden' }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeConfirm();
          return;
        }
        if (event.key !== 'Tab') return;
        const controls = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        );
        if (!controls.length) return;
        const first = controls[0]!;
        const last = controls[controls.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    >
      <strong>{dialogTitle}</strong>
      <p class="physics-paint-memory-confirm-copy">
        {dialogBody}
      </p>
      <div class="physics-paint-memory-confirm-actions">
        <button
          ref={cancelRef}
          type="button"
          class="physics-paint-memory-confirm-cancel"
          onClick={closeConfirm}
        >
          Cancel
        </button>
        <button
          type="button"
          class="physics-paint-memory-confirm-ok destructive"
          onClick={confirmRaster}
        >
          {dialogConfirm}
        </button>
      </div>
    </div>
  ) : null;

  return (
    <Fragment>
      <span
        ref={triggerRef}
        class="physics-paint-roto-key-icon-action"
        onPointerEnter={tooltip.onPointerEnter}
        onPointerLeave={tooltip.onPointerLeave}
      >
        <button
          type="button"
          class="physics-paint-roto-key-icon-button"
          aria-label={railMode ? 'Raster the rail' : 'Raster the key'}
          aria-disabled={presentation.disabled ? 'true' : undefined}
          onFocus={tooltip.onFocus}
          onBlur={tooltip.onBlur}
          onClick={() => {
            if (presentation.disabled) return;
            tooltip.hide();
            openSignal.value = true;
          }}
          onKeyDown={(event) => {
            if (!presentation.disabled) return;
            if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
          }}
        >
          <span class="physics-paint-toolbox-badge-anchor">
            <Stamp size={18} aria-hidden="true" />
          </span>
          <span class="physics-paint-roto-key-icon-label">Raster</span>
        </button>
        <PhysicsPaintStyledTooltip visible={tooltip.visible} region="bottom">
          {buildGuardedActionTooltipCopy(
            railMode
              ? "Raster the rail — remove every key's script and keep the painted pixels."
              : 'Raster the key — remove its script and keep the painted pixels.',
            presentation.reason,
          )}
        </PhysicsPaintStyledTooltip>
      </span>
      {dialog && typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog}
    </Fragment>
  );
}

interface PhysicsPaintWorkflowStaticChromeProps {
  currentFrame: Signal<number>;
  capsuleText: Signal<string>;
  /** Capsule icon tone: a warning triangle when the current message is an error. */
  capsuleIsError: boolean;
  /** 52.1 (warm progress): 0..100 while a blank key's settle gate holds the pen. */
  warmProgress?: ReadonlySignal<number>;
  ready: boolean;
  playbackAvailable: boolean;
  playbackActive: boolean;
  /** quick-261025-awl (D-04): Raster header action — signal reference + stable callback. */
  onRasterKey?: (frame: number) => void;
  frameScriptOwner?: ReadonlySignal<FrameScriptOwner>;
  /** quick-261101-f5v: the rail-scoped Raster bundle (same reference+callback shape). */
  onRasterRail?: (kind: RasterRailTarget['kind'], railId: string) => void;
  rasterRailTarget?: ReadonlySignal<RasterRailTarget | null>;
  playbackTick: Signal<RotoCachedPlaybackTick | null> | null | undefined;
  playbackLoop: boolean;
  playbackFps: number;
  projectFps: number;
  /** 261105-cgl: the current-frame readout is the go-to trigger. `lastFrame`
   *  is the last reachable frame index; `onGoToFrame` forwards to the Studio's
   *  existing synced-frame navigation path. */
  lastFrame: number;
  onGoToFrame?: (frame: number) => void;
  interpolationEnabled: boolean;
  interpolationMode: PhysicPaintRotoInterpolationState['mode'];
  interpolationPending: boolean;
  interpolationControlsDisabled: boolean;
  interpolationStatus: string;
  onTogglePlayback?: () => void;
  onPlaybackLoopChange?: (loop: boolean) => void;
  onPlaybackFpsChange?: (fps: number) => void;
  /** 41-04 (D-12/D-13): session-local Audio Preview toggle state + intent. */
  audioPreviewEnabled?: boolean;
  onAudioPreviewToggle?: () => void;
  /** 260905-d1w: relocated Solo toggle state — the pill nav-button reads the
   *  session solo arm + availability; the armed visual is the pill .active
   *  treatment (soloArmedClass carries the conditional ' active' suffix). */
  soloArmed: boolean;
  soloArmedClass: string;
  soloToolDisabled: boolean;
  soloToolDisabledReason: string | null;
  /** 261105-cgl: the Push mode toggle relocated into the Tools popover (the
   *  action row no longer carries it). Armed state and guarded availability
   *  arrive as plain values — the same convention as the relocated Solo props —
   *  so the memoized chrome stays cacheable. */
  pushArmed: boolean;
  pushArmedClass: string;
  pushToolDisabled: boolean;
  pushToolDisabledReason: string | null;
  onInterpolationModeChange?: (mode: PhysicPaintRotoInterpolationState['mode']) => void;
  onGoToFirstFrame: () => void;
  onGoToPreviousFrame: () => void;
  onGoToNextFrame: () => void;
  onGoToLastFrame: () => void;
  onClose?: () => void;
  mutationLocked: boolean;
  /** 43.5-02 Task 2: relocated Key Spacing form ports (bottom-row verbatim).
   *  The form renders inside the toolbox popover's second section with the
   *  exact guards/pending/disabled idioms; state authority stays in the
   *  timeline — the static chrome never mirrors interpolation or spacing. */
  forceSpacingInput: string;
  forceSpacingControlsPresent: boolean;
  canApplyForceSpacing: boolean;
  forceSpacingActionDisabledReason: string | null;
  /** 43.6-05 D-26/D-27: the D-27 set copy rendered as ONE Body-role scope line
   *  under the Key Spacing heading when a rail set is active; null renders
   *  nothing (popover byte-identical to 43.5). The popover never creates or
   *  modifies the set — this is a pure read of the Plan 01 mapper output. */
  forceSpacingScopeLine: string | null;
  /** The stepper emits the committed field value (D-23/D-24). */
  onForceSpacingInput?: (value: string) => void;
  onForceSpacingSubmit?: (event: Event) => void;
  /** 260905-dso: relocated buffer Apply/Clear ports + derived availability for
   *  the toolbox popover's third "Actions" section. The handlers are the
   *  Studio's identity-stable useCallbacks; the four plain values are derived
   *  in the strip body from the rotoScript availability + library mutation
   *  lock (same sources the ScriptsPanel read). */
  onApplyScript?: () => void;
  onDiscardScript?: () => void;
  canApplyScriptAction: boolean;
  applyScriptActionDisabledReason: string | null;
  canClearScriptBuffer: boolean;
  clearScriptBufferDisabledReason: string | null;
  /** 261022-ne3: cloned Scripts-toolbar actions — the popover mirrors the
   *  right-panel Scripts tab's handlers and guarded availability (plain values
   *  derived in the strip body keep the memo cacheable). */
  onSaveScript?: () => void;
  canSaveScript: boolean;
  saveScriptDisabledReason: string | null;
  /** 261022-o2a: Load + Apply and Create Rail open the shared Script picker
   *  instead of acting on the current sidebar selection. */
  onOpenScriptPicker?: (intent: 'load-apply' | 'create-rail') => void;
  canLoadAndApplyScript: boolean;
  loadAndApplyScriptDisabledReason: string | null;
  canCreateRailFromScript: boolean;
  createRailFromScriptDisabledReason: string | null;
  onCopyScript?: () => void;
  canCopyScriptAction: boolean;
  copyScriptActionDisabledReason: string | null;
  /** 261231: the timeline grip's drag ports — the visible grip in the header
   *  row shares the strip-resize pointer handlers with the top-edge band. */
  onStripResizePointerDown?: (event: PointerEvent) => void;
  onStripResizePointerMove?: (event: PointerEvent) => void;
  onStripResizePointerEnd?: (event: PointerEvent) => void;
}

/**
 * 43.5-02 smoke fix 1 (BLOCKER): a surface whose subtree must never trigger
 * popover dismissal. Structural type (contains method) so plain node-testable
 * objects can stand in for live DOM elements.
 */
export interface ToolboxPopoverDismissSurface {
  contains(target: EventTarget | null): boolean;
}

/**
 * True when `target` sits outside the document tree — a native WKWebView select
 * popup artifact: the OS-drawn listbox delivers pointerdown targets that are no
 * longer attached to the document. Such a target can never be proved inside a
 * popover surface, so dismissing on it would swallow the selection apply.
 */
export function defaultIsDetachedTarget(target: EventTarget | null): boolean {
  return typeof Node !== 'undefined'
    && target instanceof Node
    && typeof document !== 'undefined'
    && !document.contains(target);
}

/**
 * 261022-o2a: a surface portaled OUT of the popover that stays mounted beside
 * it (the floating Script picker) marks its root with this attribute. The
 * popover must neither dismiss on a pointerdown inside it (the trigger button
 * stays mounted so the picker can restore focus) nor swallow its Escape.
 */
export const TOOLBOX_DISMISS_EXEMPT_SELECTOR = '[data-toolbox-dismiss-exempt]';

/**
 * True when `target` sits inside an open exempt surface. Structural DOM probe
 * guarded for the node test harness: without a DOM (or for plain stand-in
 * objects) nothing is exempt, so the classifier's existing behavior holds.
 */
export function isToolboxDismissExemptTarget(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined') return false;
  if (!(target instanceof Element)) return false;
  return target.closest?.(TOOLBOX_DISMISS_EXEMPT_SELECTOR) != null;
}

/**
 * Classifies an outside-pointerdown dismissal (43.5-02 smoke fix 1). The popover
 * is portaled to document.body, so `anchor.contains` alone cannot prove an
 * interior hit — the panel and every surface portaled out of it (e.g. the native
 * select's detached popup) must be listed as surfaces too. Dismisses only when
 * the target is provably outside every registered surface AND outside any open
 * exempt surface (261022-o2a); a detached target never dismisses (its
 * containment cannot be proved).
 */
export function shouldDismissToolboxPopover(
  target: EventTarget | null,
  surfaces: readonly (ToolboxPopoverDismissSurface | null)[],
  isDetached: (target: EventTarget | null) => boolean = defaultIsDetachedTarget,
): boolean {
  if (target === null) return true;
  if (isDetached(target)) return false;
  if (isToolboxDismissExemptTarget(target)) return false;
  return !surfaces.some((surface) => surface !== null && surface.contains(target));
}

export interface ToolboxPopoverPlacement {
  left: number;
  top: number;
}

/**
 * Pure viewport placement for the toolbox popover (43.5-02 smoke fix 2): the
 * panel right-aligns to the anchor button's right edge and extends LEFT over the
 * strip, clamped 8px inside the strip's horizontal bounds so it never covers the
 * Actions sidebar lane (Studio grid column 3). The bottom edge sits
 * `gapAboveStrip` (4px) above the strip top.
 */
export function computeToolboxPopoverPlacement(options: {
  anchorRect: DOMRect;
  stripRect: DOMRect;
  panelSize: { width: number; height: number };
  gapAboveStrip?: number;
  viewportMargin?: number;
}): ToolboxPopoverPlacement {
  const margin = options.viewportMargin ?? 8;
  const gap = options.gapAboveStrip ?? 4;
  const minLeft = Math.max(margin, options.stripRect.left + margin);
  const maxRight = Math.max(
    minLeft + options.panelSize.width,
    options.stripRect.right - margin,
  );
  const left = Math.max(
    minLeft,
    Math.min(
      options.anchorRect.right - options.panelSize.width,
      maxRight - options.panelSize.width,
    ),
  );
  const top = Math.max(margin, options.stripRect.top - gap - options.panelSize.height);
  return { left, top };
}

/**
 * 43.5-02 (D-01/D-05): the ToolCase toolbox popover — a Studio-local, non-modal
 * dialog portaled to document.body so the shared horizontal scroller can never
 * clip it (RESEARCH Open Question 3). Renders entirely above the workflow strip
 * with its bottom edge 4px above the strip top, right edge aligned to the anchor
 * button's right edge and clamped 8px inside the strip so it never covers the
 * Actions sidebar lane (43.5-02 smoke fix 2). The owning chrome passes its own
 * panel ref so dismissal classification can prove interior hits through the
 * portal (43.5-02 smoke fix 1). No focus trap, no backdrop, no automatic focus
 * move; dismissal is handled by the owning chrome (outside pointerdown / Escape
 * window capture listeners) so the dispatcher keeps its layering guarantee. Must
 * stay transform/filter-free: the relocated interpolation tooltip is
 * position:fixed and must keep the viewport as its containing block.
 */
function PhysicsPaintToolboxPopover(props: {
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  open: boolean;
  ariaLabel: string;
  /** 261105-cgl: the frame go-to popup reuses this placement/dismissal shell;
   *  the Tools instance keeps its own id so aria-controls stays exact. */
  panelId?: string;
  /** Appended to the panel class (surface-specific width/padding overrides). */
  className?: string;
  /**
   * 261105-cgl UAT: mark the panel as a dismissal-exempt surface. Interior
   * pointerdowns can never close it, even if the panel ref containment probe
   * cannot prove the hit — the unit switch must always land.
   */
  dismissExempt?: boolean;
  children: ComponentChildren;
}) {
  useLayoutEffect(() => {
    const panel = props.panelRef.current;
    const anchor = props.anchorRef.current;
    if (!props.open || !panel || !anchor) return;
    const panelSize = { width: panel.offsetWidth, height: panel.offsetHeight };
    const anchorRect = anchor.getBoundingClientRect();
    const strip = anchor.closest('.physics-paint-workflow-strip');
    const stripRect = strip ? strip.getBoundingClientRect() : anchorRect;
    const placement = computeToolboxPopoverPlacement({ anchorRect, stripRect, panelSize });
    panel.style.left = `${placement.left}px`;
    panel.style.top = `${placement.top}px`;
    panel.style.visibility = 'visible';
  });

  if (!props.open) return null;
  const panel = (
    <div
      ref={props.panelRef}
      id={props.panelId ?? 'physics-paint-toolbox-popover'}
      class={`physics-paint-toolbox-popover${props.className ? ` ${props.className}` : ''}`}
      role="dialog"
      aria-modal="false"
      aria-label={props.ariaLabel}
      data-toolbox-dismiss-exempt={props.dismissExempt ? '' : undefined}
      style={{ visibility: 'hidden' }}
    >
      {props.children}
    </div>
  );
  if (typeof document !== 'undefined') return createPortal(panel, document.body);
  return panel;
}

function PhysicsPaintWorkflowStaticChromeImpl(props: PhysicsPaintWorkflowStaticChromeProps) {
  recordPhysicsPaintPerformanceCounter('render.workflowStaticChrome');
  const closeTooltip = useStyledTooltip();
  const interpolationTooltip = useStyledTooltip();
  const audioPreviewTooltip = useStyledTooltip();
  // 260905-d1w: the relocated Solo nav-button owns its tooltip here, beside
  // the other playback-pill tooltips.
  const soloTooltip = useStyledTooltip();
  // 261105-cgl: the relocated Push mode toggle owns its tooltip here, beside
  // the other popover-internal tooltips.
  const pushTooltip = useStyledTooltip();
  const toolboxTooltip = useStyledTooltip();
  // 43.5-02 Task 2: the relocated Key Spacing form owns its tooltip here,
  // beside the other popover-internal tooltips.
  const forceSpacingTooltip = useStyledTooltip();
  // 260905-dso: the relocated buffer Apply/Clear buttons own their tooltips
  // here, beside the other popover-internal tooltips.
  const applyScriptTooltip = useStyledTooltip();
  const clearScriptBufferTooltip = useStyledTooltip();
  // 261022-ne3/261022-o2a: one tooltip per cloned Scripts / Living Script
  // action, beside the existing shifted buffer-action tooltips. Delete and
  // Refresh are no longer cloned here (Refresh lives in the sidebar list;
  // Delete became a per-row trash).
  const saveScriptTooltip = useStyledTooltip();
  const loadAndApplyScriptTooltip = useStyledTooltip();
  const createRailScriptTooltip = useStyledTooltip();
  const copyScriptTooltip = useStyledTooltip();
  // 43.5-02 (D-01/D-02): toolbox popover toggle + self-contained dismissal.
  // Outside pointerdown and Escape dismiss it via window capture-phase listeners
  // registered ONLY while open; no focus trap, no backdrop, no automatic focus
  // move. The Escape listener calls stopImmediatePropagation so popover dismissal
  // wins over the Studio bubble-phase dispatcher's collapseRotoSelection
  // (Pitfall 2: one Escape handles at most one layer).
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const toolboxAnchorRef = useRef<HTMLSpanElement | null>(null);
  // 43.5-02 smoke fix 1: the owning chrome keeps the portaled panel ref so the
  // outside-pointerdown classifier can prove interior hits through the portal.
  const toolboxPanelRef = useRef<HTMLDivElement>(null);
  // 43.5-02 smoke fix 4: opening/closing the popover suppresses the relocated
  // interpolation tooltip — a tooltip left visible across the open transition
  // would measure the panel at its unpositioned end-of-body location (bottom-left
  // of the window) and float disconnected from any hovered control.
  const closeToolboxPopover = useCallback(() => {
    interpolationTooltip.hide();
    setToolboxOpen(false);
  }, []);
  useEffect(() => {
    if (!toolboxOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      // 43.5-02 smoke fix 1 (BLOCKER): the popover is portaled to document.body
      // and the native select popup is detached from it, so a lone
      // anchor.contains check dismisses on interior/portaled hits. Every surface
      // that must never dismiss (anchor wrapper, panel, portaled listbox
      // surfaces) is registered and a detached target is treated as unprovable.
      if (shouldDismissToolboxPopover(
        event.target,
        [toolboxAnchorRef.current, toolboxPanelRef.current],
      )) closeToolboxPopover();
    };
    const onEscapeKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // 261022-o2a: an open exempt surface (the floating Script picker) owns
      // this Escape — step aside without stopping it, so the picker closes and
      // the NEXT Escape closes the popover. The popover stays mounted behind
      // the picker, which is what keeps the trigger button alive for focus
      // restoration.
      if (typeof document !== 'undefined' && document.querySelector(TOOLBOX_DISMISS_EXEMPT_SELECTOR)) return;
      event.stopImmediatePropagation();
      closeToolboxPopover();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onEscapeKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onEscapeKeyDown, true);
    };
  }, [toolboxOpen]);
  // D-23, reshaped by 260924-ffd: the shared − [field] + stepper owns the fps
  // PRESET menu (FPS_PRESETS, ends 6/60 clamp with disabled end buttons —
  // D-24 fps 0.5 OBSOLETE); this handler keeps the old finite-value guard.
  // STUDIO tier: writes only onPlaybackFpsChange → setRotoPlaybackFps → the
  // playback hook — never the project store (two-tier fps law, pinned).
  function handleRotoPlaybackFpsChange(value: number) {
    if (Number.isFinite(value)) props.onPlaybackFpsChange?.(value);
  }
  return (
    <div class="physics-paint-workflow-header">
      <div class="physics-paint-pill physics-paint-pill--navigation physics-paint-roto-navigation-controls" role="group" aria-label="Roto frame navigation">
        <button type="button" class="physics-paint-nav-button" aria-label="Go to first frame" onClick={props.onGoToFirstFrame}><ChevronFirst size={15} /></button>
        <button type="button" class="physics-paint-nav-button" aria-label="Go to previous frame" onClick={props.onGoToPreviousFrame}><ChevronsLeft size={15} /></button>
        <button type="button" class={`physics-paint-nav-button physics-paint-roto-transport ${props.playbackActive ? 'active' : ''}`} aria-label={props.playbackActive ? 'Stop cached Roto playback' : 'Play cached Roto frames'} disabled={!props.ready || !props.playbackAvailable || !props.onTogglePlayback} onClick={props.onTogglePlayback}>{props.playbackActive ? <Square size={15} /> : <Play size={15} />}</button>
        <RotoPlaybackCurrentFrameOutput
          currentFrame={props.currentFrame}
          playbackActive={props.playbackActive}
          playbackTick={props.playbackTick}
          fps={props.projectFps}
          lastFrame={props.lastFrame}
          onGoToFrame={props.onGoToFrame}
        />
        <button type="button" class="physics-paint-nav-button" aria-label="Go to next frame" onClick={props.onGoToNextFrame}><ChevronsRight size={15} /></button>
        <button type="button" class="physics-paint-nav-button" aria-label="Go to last frame" onClick={props.onGoToLastFrame}><ChevronLast size={15} /></button>
      </div>
      <div class="physics-paint-pill physics-paint-pill--playback physics-paint-roto-playback-controls" role="group" aria-label="Roto playback settings">
        <button type="button" class={`physics-paint-nav-button physics-paint-roto-loop-toggle ${props.playbackLoop ? 'active' : ''}`} aria-label="Loop cached Roto playback" aria-pressed={props.playbackLoop} disabled={!props.ready || !props.onPlaybackLoopChange} onClick={() => props.onPlaybackLoopChange?.(!props.playbackLoop)}><RotateCcw size={15} /></button>
        <span
          class="physics-paint-roto-solo-toggle-anchor"
          onPointerEnter={soloTooltip.onPointerEnter}
          onPointerLeave={soloTooltip.onPointerLeave}
        >
          {/* 260905-d1w: Solo relocated from the action row into the playback
              pill as an icon-only nav-button beside the Loop toggle. The
              onClick disarms an armed Push tool FIRST, unconditionally (D-20
              preserved explicitly — the action-row capture guard no longer
              covers this button). 261022-iff IFF-01: the button is the GLOBAL
              track Solo — the armed session focus on the selected track. It
              never opens a playback window and never filters the playback
              frame enumeration. */}
          <button
            type="button"
            class={`physics-paint-nav-button physics-paint-roto-solo-toggle${props.soloArmedClass}`}
            aria-label="Solo selected track"
            aria-pressed={props.soloArmed ? 'true' : 'false'}
            aria-disabled={props.soloToolDisabled ? 'true' : undefined}
            aria-describedby={props.soloToolDisabled ? 'roto-key-action-reason-solo' : undefined}
            onFocus={soloTooltip.onFocus}
            onBlur={soloTooltip.onBlur}
            onClick={() => {
              disarmPushTool();
              soloTooltip.hide();
              if (props.soloToolDisabled) return;
              // Mode toggle: arming never starts or stops transport
              // (D-16); re-click disarms.
              toggleSolo();
            }}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && props.soloToolDisabled) event.preventDefault();
            }}
          >
            <Focus size={15} aria-hidden="true" />
          </button>
          {props.soloToolDisabled ? (
            <span id="roto-key-action-reason-solo" class="physics-paint-sr-only">{props.soloToolDisabledReason}</span>
          ) : null}
          <PhysicsPaintStyledTooltip visible={soloTooltip.visible} region="bottom">
            {props.soloArmed
              ? 'Exit solo.'
              : buildGuardedActionTooltipCopy('Solo the selected track - show only its content. Click again or press Escape to exit.', props.soloToolDisabledReason)}
          </PhysicsPaintStyledTooltip>
        </span>
        {props.onAudioPreviewToggle ? (
          <span
            class="physics-paint-audio-preview-toggle-anchor"
            onPointerEnter={audioPreviewTooltip.onPointerEnter}
            onPointerLeave={audioPreviewTooltip.onPointerLeave}
          >
            {/* 41-04 (D-12): session-local Audio Preview toggle — guarded icon
                with styled tooltip, mirroring the loop-toggle button pattern. */}
            <button
              type="button"
              class={`physics-paint-nav-button physics-paint-audio-preview-toggle ${props.audioPreviewEnabled ? 'active' : ''}`}
              aria-label={props.audioPreviewEnabled ? 'Disable audio preview' : 'Enable audio preview'}
              aria-pressed={props.audioPreviewEnabled === true}
              disabled={!props.ready}
              onFocus={audioPreviewTooltip.onFocus}
              onBlur={audioPreviewTooltip.onBlur}
              onClick={() => { audioPreviewTooltip.hide(); props.onAudioPreviewToggle?.(); }}
            >
              {props.audioPreviewEnabled ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
            </button>
            <PhysicsPaintStyledTooltip visible={audioPreviewTooltip.visible} region="bottom">{props.audioPreviewEnabled ? 'Audio preview On — click to mute monitoring' : 'Audio preview Off — click to hear monitoring'}</PhysicsPaintStyledTooltip>
          </span>
        ) : null}
        {/* 260924-ffd UAT follow-up: the playback fps value control moved out
            of the strip into the Tools popover (Playback section). STUDIO tier
            unchanged — onPlaybackFpsChange → setRotoPlaybackFps → playback
            hook only; the PROJECT fps store is never touched here. */}
      </div>
      {/* Phase 60 (D-01): the timeline zoom pill — always visible between
          playback and the live status; percent display-only, 100% reset one-shot. */}
      <PhysicsPaintTimelineZoomBar />
      {/* 261231: the visible timeline grip lives in the header row, beside the
          status capsule — it can never overlap the capsule copy. The top-edge
          band stays as a full-width drag target. */}
      <div
        class="physics-paint-strip-grip"
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize timeline height"
        title="Drag to resize the timeline height"
        onPointerDown={props.onStripResizePointerDown}
        onPointerMove={props.onStripResizePointerMove}
        onPointerUp={props.onStripResizePointerEnd}
        onPointerCancel={props.onStripResizePointerEnd}
      >
        <GripHorizontal aria-hidden="true" size={42} strokeWidth={1.8} />
        <GripHorizontal aria-hidden="true" size={42} strokeWidth={1.8} />
        <GripHorizontal aria-hidden="true" size={42} strokeWidth={1.8} />
      </div>
      <PhysicsPaintWorkflowLiveStatus capsuleText={props.capsuleText} isError={props.capsuleIsError} warmProgress={props.warmProgress} />
      {/* quick-261025-awl (D-04): Raster sits immediately before Tools. Rendered
          only when the Studio supplies the ownership signal (older render-only
          mounts without it stay byte-identical). */}
      {props.frameScriptOwner ? (
        <PhysicsPaintRasterKeyControl
          currentFrame={props.currentFrame}
          ownerSignal={props.frameScriptOwner}
          ready={props.ready}
          playbackActive={props.playbackActive}
          mutationLocked={props.mutationLocked}
          onRasterKey={props.onRasterKey}
          onRasterRail={props.onRasterRail}
          railTargetSignal={props.rasterRailTarget}
        />
      ) : null}
      <span
        class="physics-paint-roto-key-icon-action physics-paint-toolbox-button-anchor"
        ref={toolboxAnchorRef}
        onPointerEnter={toolboxTooltip.onPointerEnter}
        onPointerLeave={toolboxTooltip.onPointerLeave}
      >
        <button
          type="button"
          class={`physics-paint-roto-key-icon-button physics-paint-toolbox-toggle${toolboxOpen ? ' physics-paint-toolbox-toggle-open' : ''}`}
          aria-label="Timeline tools"
          aria-haspopup="dialog"
          aria-expanded={toolboxOpen}
          aria-controls={toolboxOpen ? 'physics-paint-toolbox-popover' : undefined}
          onFocus={toolboxTooltip.onFocus}
          onBlur={toolboxTooltip.onBlur}
          onClick={() => { toolboxTooltip.hide(); interpolationTooltip.hide(); setToolboxOpen((open) => !open); }}
        >
          <span class="physics-paint-toolbox-badge-anchor">
            <ToolCase size={18} aria-hidden="true" />
          </span>
          <span class="physics-paint-roto-key-icon-label">Tools</span>
        </button>
        <PhysicsPaintStyledTooltip visible={toolboxTooltip.visible} region="bottom">
          {buildGuardedActionTooltipCopy('Open timeline tools — Playback fps, Key Spacing and Scripts.', null)}
        </PhysicsPaintStyledTooltip>
      </span>
      {(props.onApplyScript || props.onDiscardScript) ? (
        <PhysicsPaintToolboxPopover anchorRef={toolboxAnchorRef} panelRef={toolboxPanelRef} open={toolboxOpen} ariaLabel="Timeline tools">
          {/* 260911-s1j follow-up: the Interpolation section (mode dropdown +
              status pill) is removed from the UI — the mode is fixed on Frame
              duplicate until the engine's Frame blending slowdown work lands
              (the store coerces every blend state to duplicate). The retained
              interpolation props/handler stay wired on the static chrome for
              the re-introduction. */}
          {/* 261105-cgl: the Push mode toggle relocated here from the bottom
              action row — the popover owns timeline controls, and the row is
              compact. Icon, armed tint, guarded tooltip and the toggle path
              are unchanged; only the surface moved. */}
          <div class="physics-paint-toolbox-section">
            <div class="physics-paint-toolbox-section-heading">Push</div>
            <span class="physics-paint-roto-key-icon-action" onPointerEnter={pushTooltip.onPointerEnter} onPointerLeave={pushTooltip.onPointerLeave}>
              <button
                type="button"
                class={`physics-paint-roto-key-icon-button physics-paint-push-tool-button${props.pushArmedClass}`}
                aria-label="Push"
                aria-pressed={props.pushArmed ? 'true' : 'false'}
                aria-disabled={props.pushToolDisabled ? 'true' : undefined}
                aria-describedby={props.pushToolDisabled ? 'roto-key-action-reason-push' : undefined}
                onFocus={pushTooltip.onFocus}
                onBlur={pushTooltip.onBlur}
                onClick={() => {
                  pushTooltip.hide();
                  if (props.pushToolDisabled) return;
                  // Mode toggle: the anchor is resolved from the rail under
                  // the pointer on drag — no selection is required to arm.
                  togglePushTool();
                }}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && props.pushToolDisabled) event.preventDefault();
                }}
              >
                <MoveHorizontal size={18} aria-hidden="true" />
                <span class="physics-paint-roto-key-icon-label">Push mode</span>
              </button>
              {props.pushToolDisabled ? (
                <span id="roto-key-action-reason-push" class="physics-paint-sr-only">{props.pushToolDisabledReason}</span>
              ) : null}
              <PhysicsPaintStyledTooltip visible={pushTooltip.visible} region="bottom">
                {buildGuardedActionTooltipCopy('Push mode: drag any Rail to select it and move it (and everything after it) right or left. Escape or another tool leaves push mode.', props.pushToolDisabledReason)}
              </PhysicsPaintStyledTooltip>
            </span>
          </div>
          <div class="physics-paint-toolbox-divider" />
          {/* 260924-ffd UAT follow-up: playback fps relocated here from the
              strip's playback pill — preset stepper over FPS_PRESETS, STUDIO
              preview tier only (the PROJECT fps store is never touched). */}
          <div class="physics-paint-toolbox-section">
            <div class="physics-paint-toolbox-section-heading">Playback</div>
            <label class="physics-paint-roto-fps-control"><span>fps</span><NumericStepper
              value={props.playbackFps || props.projectFps || 1}
              onChange={handleRotoPlaybackFpsChange}
              presets={FPS_PRESETS}
              min={6}
              max={60}
              disabled={!props.ready}
              ariaLabel="Cached Roto playback frames per second"
              class="physics-paint-roto-fps-stepper"
              inputStyle={{
                width: '40px',
                color: '#f8fafc',
                fontWeight: 700,
              }}
              buttonStyle={{
                width: '22px',
                color: '#f8fafc',
              }}
            /></label>
          </div>
          <div class="physics-paint-toolbox-divider" />
          <div class="physics-paint-toolbox-section">
            <div class="physics-paint-toolbox-section-heading">Key Spacing</div>
            {props.forceSpacingScopeLine ? (
              <div class="physics-paint-toolbox-scope-line">{props.forceSpacingScopeLine}</div>
            ) : null}
            {props.forceSpacingControlsPresent ? (
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={forceSpacingTooltip.onPointerEnter} onPointerLeave={forceSpacingTooltip.onPointerLeave}>
                <form
                  class="physics-paint-pill physics-paint-pill--apply-spacing physics-paint-roto-force-spacing-controls"
                  aria-label="Set Key Space"
                  onSubmit={props.onForceSpacingSubmit}
                >
                  <AlignHorizontalSpaceAround size={18} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Key spacing</span>
                  <NumericStepper
                    value={Number.isFinite(Number(props.forceSpacingInput)) ? Number(props.forceSpacingInput) : 0}
                    onChange={(value) => {
                      if (!props.canApplyForceSpacing) return;
                      props.onForceSpacingInput?.(String(value));
                    }}
                    step={1}
                    min={0}
                    ariaLabel="Empty frames between real keys"
                    ariaDisabled={!props.canApplyForceSpacing}
                    ariaDescribedBy={!props.canApplyForceSpacing && props.forceSpacingActionDisabledReason ? 'roto-key-action-reason-spacing' : undefined}
                    onFocus={forceSpacingTooltip.onFocus}
                    onBlur={forceSpacingTooltip.onBlur}
                    inputStyle={{ width: '34px' }}
                    buttonStyle={{ width: '18px' }}
                  />
                  <button
                    type="submit"
                    class="physics-paint-roto-force-spacing-apply"
                    aria-label="Apply force spacing"
                    aria-disabled={!props.canApplyForceSpacing ? 'true' : undefined}
                    onFocus={forceSpacingTooltip.onFocus}
                    onBlur={forceSpacingTooltip.onBlur}
                  >Apply</button>
                </form>
                {!props.canApplyForceSpacing && props.forceSpacingActionDisabledReason ? (
                  <span id="roto-key-action-reason-spacing" class="physics-paint-sr-only">{props.forceSpacingActionDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={forceSpacingTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Set empty physical frames between real Roto keys', props.forceSpacingActionDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
            ) : null}
          </div>
          <div class="physics-paint-toolbox-divider" />
          <div class="physics-paint-toolbox-section">
            <div class="physics-paint-toolbox-section-heading">Scripts</div>
            {/* 261022-o2a: Scripts act on SAVED project Scripts; the Living
                Script row below acts on the in-memory buffer. Save stays
                icon-only; Apply and Create Rail keep labels and all three fit
                one line. Guards use aria-disabled only, never the native
                attribute. */}
            <div class="physics-paint-toolbox-scripts-row" role="group" aria-label="Script actions">
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={saveScriptTooltip.onPointerEnter} onPointerLeave={saveScriptTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Save Script"
                  aria-disabled={!props.canSaveScript ? 'true' : undefined}
                  aria-describedby={!props.canSaveScript && props.saveScriptDisabledReason ? 'roto-key-action-reason-save-script' : undefined}
                  onFocus={saveScriptTooltip.onFocus}
                  onBlur={saveScriptTooltip.onBlur}
                  onClick={() => {
                    saveScriptTooltip.hide();
                    if (!props.canSaveScript) return;
                    props.onSaveScript?.();
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canSaveScript) event.preventDefault();
                  }}
                >
                  <Save size={15} aria-hidden="true" />
                </button>
                {!props.canSaveScript && props.saveScriptDisabledReason ? (
                  <span id="roto-key-action-reason-save-script" class="physics-paint-sr-only">{props.saveScriptDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={saveScriptTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Save Script', props.saveScriptDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={loadAndApplyScriptTooltip.onPointerEnter} onPointerLeave={loadAndApplyScriptTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Load + Apply to Frame"
                  aria-disabled={!props.canLoadAndApplyScript ? 'true' : undefined}
                  aria-describedby={!props.canLoadAndApplyScript && props.loadAndApplyScriptDisabledReason ? 'roto-key-action-reason-load-apply' : undefined}
                  onFocus={loadAndApplyScriptTooltip.onFocus}
                  onBlur={loadAndApplyScriptTooltip.onBlur}
                  onClick={() => {
                    loadAndApplyScriptTooltip.hide();
                    if (!props.canLoadAndApplyScript) return;
                    props.onOpenScriptPicker?.('load-apply');
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canLoadAndApplyScript) event.preventDefault();
                  }}
                >
                  <Paintbrush size={15} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Apply</span>
                </button>
                {!props.canLoadAndApplyScript && props.loadAndApplyScriptDisabledReason ? (
                  <span id="roto-key-action-reason-load-apply" class="physics-paint-sr-only">{props.loadAndApplyScriptDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={loadAndApplyScriptTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Load + Apply to Frame', props.loadAndApplyScriptDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={createRailScriptTooltip.onPointerEnter} onPointerLeave={createRailScriptTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Run Script"
                  aria-disabled={!props.canCreateRailFromScript ? 'true' : undefined}
                  aria-describedby={!props.canCreateRailFromScript && props.createRailFromScriptDisabledReason ? 'roto-key-action-reason-create-rail-script' : undefined}
                  onFocus={createRailScriptTooltip.onFocus}
                  onBlur={createRailScriptTooltip.onBlur}
                  onClick={() => {
                    createRailScriptTooltip.hide();
                    if (!props.canCreateRailFromScript) return;
                    props.onOpenScriptPicker?.('create-rail');
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canCreateRailFromScript) event.preventDefault();
                  }}
                >
                  <Play size={15} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Run Script</span>
                </button>
                {!props.canCreateRailFromScript && props.createRailFromScriptDisabledReason ? (
                  <span id="roto-key-action-reason-create-rail-script" class="physics-paint-sr-only">{props.createRailFromScriptDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={createRailScriptTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Run Script', props.createRailFromScriptDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
            </div>
            <div class="physics-paint-toolbox-divider" />
            <div class="physics-paint-toolbox-section-heading">Living Script</div>
            {/* 261022-o2a: Living Script acts on the in-memory buffer only —
                Copy clones the current buffer, Apply writes it to the frame,
                Clear discards it. */}
            <div class="physics-paint-toolbox-actions-row">
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={copyScriptTooltip.onPointerEnter} onPointerLeave={copyScriptTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Copy Script"
                  aria-disabled={!props.canCopyScriptAction ? 'true' : undefined}
                  aria-describedby={!props.canCopyScriptAction && props.copyScriptActionDisabledReason ? 'roto-key-action-reason-copy-script' : undefined}
                  onFocus={copyScriptTooltip.onFocus}
                  onBlur={copyScriptTooltip.onBlur}
                  onClick={() => {
                    copyScriptTooltip.hide();
                    if (!props.canCopyScriptAction) return;
                    props.onCopyScript?.();
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canCopyScriptAction) event.preventDefault();
                  }}
                >
                  <ClipboardCopy size={15} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Copy</span>
                </button>
                {!props.canCopyScriptAction && props.copyScriptActionDisabledReason ? (
                  <span id="roto-key-action-reason-copy-script" class="physics-paint-sr-only">{props.copyScriptActionDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={copyScriptTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Copy Script', props.copyScriptActionDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={applyScriptTooltip.onPointerEnter} onPointerLeave={applyScriptTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Apply Script to Frame"
                  aria-disabled={!props.canApplyScriptAction ? 'true' : undefined}
                  aria-describedby={!props.canApplyScriptAction && props.applyScriptActionDisabledReason ? 'roto-key-action-reason-apply' : undefined}
                  onFocus={applyScriptTooltip.onFocus}
                  onBlur={applyScriptTooltip.onBlur}
                  onClick={() => {
                    applyScriptTooltip.hide();
                    if (!props.canApplyScriptAction) return;
                    props.onApplyScript?.();
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canApplyScriptAction) event.preventDefault();
                  }}
                >
                  <ClipboardPen size={15} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Apply</span>
                </button>
                {!props.canApplyScriptAction && props.applyScriptActionDisabledReason ? (
                  <span id="roto-key-action-reason-apply" class="physics-paint-sr-only">{props.applyScriptActionDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={applyScriptTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Apply Script to Frame', props.applyScriptActionDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
              <span class="physics-paint-roto-key-icon-action" onPointerEnter={clearScriptBufferTooltip.onPointerEnter} onPointerLeave={clearScriptBufferTooltip.onPointerLeave}>
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Clear Script Buffer"
                  aria-disabled={!props.canClearScriptBuffer ? 'true' : undefined}
                  aria-describedby={!props.canClearScriptBuffer && props.clearScriptBufferDisabledReason ? 'roto-key-action-reason-clear' : undefined}
                  onFocus={clearScriptBufferTooltip.onFocus}
                  onBlur={clearScriptBufferTooltip.onBlur}
                  onClick={() => {
                    clearScriptBufferTooltip.hide();
                    if (!props.canClearScriptBuffer) return;
                    props.onDiscardScript?.();
                  }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && !props.canClearScriptBuffer) event.preventDefault();
                  }}
                >
                  <ClipboardX size={15} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Clear</span>
                </button>
                {!props.canClearScriptBuffer && props.clearScriptBufferDisabledReason ? (
                  <span id="roto-key-action-reason-clear" class="physics-paint-sr-only">{props.clearScriptBufferDisabledReason}</span>
                ) : null}
                <PhysicsPaintStyledTooltip visible={clearScriptBufferTooltip.visible} region="bottom">
                  {buildGuardedActionTooltipCopy('Clear Script from buffer', props.clearScriptBufferDisabledReason)}
                </PhysicsPaintStyledTooltip>
              </span>
            </div>
          </div>
        </PhysicsPaintToolboxPopover>
      ) : null}
      <div class="physics-paint-state-actions">
        <span class="physics-paint-roto-key-icon-action" onPointerEnter={closeTooltip.onPointerEnter} onPointerLeave={closeTooltip.onPointerLeave}>
          <button type="button" class="physics-paint-roto-key-icon-button" aria-label="Close" onFocus={closeTooltip.onFocus} onBlur={closeTooltip.onBlur} onClick={() => { closeTooltip.hide(); props.onClose?.(); }}><X size={15} aria-hidden="true" /></button>
          <PhysicsPaintStyledTooltip visible={closeTooltip.visible} region="top">Close</PhysicsPaintStyledTooltip>
        </span>
      </div>
    </div>
  );
}

const PhysicsPaintWorkflowStaticChrome = memo(PhysicsPaintWorkflowStaticChromeImpl);

interface RotoTimelineCellButtonProps {
  frame: number;
  vm: RotoCellViewModel;
  cellClass: string;
  semanticKind: 'empty' | 'real-key' | 'generated';
  cellKeyId: string | null;
  dragEligible: boolean;
  startsInterpolationSegment: boolean;
  ariaLabel: string;
  ariaSelected?: boolean;
  tooltipCopy: string;
  onCellPointerDown: (event: PointerEvent, frame: number, keyId: string) => void;
  onCellClick: (frame: number, vm: RotoCellViewModel, event: MouseEvent) => void;
  /** v2.0.1 (README §4): the cell matrix state and its owning rail type — the
   *  four primitives below drive the data attributes and the palette custom
   *  properties for this cell. */
  railCellKind: TimelineCellKind;
  railCellCycle?: 2 | 3;
  railType: TimelineRailType;
  railSelected: boolean;
}

/**
 * Per-cell derivation bundle (38.1-04, Option A — 38.1-D-08 link 2, RESEARCH
 * Pattern 3). Each entry holds the expensive per-cell derivations for one
 * frame: `getRotoCellViewModel` (whose per-call cachedFrames filter/find scan
 * is O(N)) and `getRotoCellFill` (O(N) some). `currentFrame` feeds nothing in
 * these derivations except the view model's `current` overlay, so a pure
 * frame change invalidates ONLY the previously-current and newly-current
 * entries; every other entry serves the byte-identical cached value.
 */
interface RotoCellDerivation {
  vm: RotoCellViewModel;
  fill: ReturnType<typeof getRotoCellFill>;
}

interface RotoCellDerivationCache {
  physicalCellByAppFrame: ReadonlyMap<number, RotoPhysicalTimelineCell>;
  cachedFrameByAppFrame: ReadonlyMap<number, PhysicPaintRotoCacheFrame>;
  realCachedFrameSet: ReadonlySet<number>;
  currentFrame: number;
  entries: Map<number, RotoCellDerivation>;
}

/**
 * One physical-frame cell with its own styled-tooltip controller (D-16/C-06).
 * Hooks cannot run inside the physical-cell map in the strip body, so each cell is
 * a child component owning one `useStyledTooltip` instance. The button keeps
 * every `data-roto-*` attribute, class hook, and drag handler verbatim — only
 * the native `title` is retired in favor of the styled tooltip (Pitfall 4).
 */
function RotoTimelineCellButtonImpl(props: RotoTimelineCellButtonProps) {
  recordPhysicsPaintPerformanceCounter('render.rotoTimelineCellButton');
  const tooltip = useStyledTooltip();
  // v2.0.1 (README §4): rebuild the presentation from the two primitives the
  // memo compares (kind + cycle), then let the design module own the palette
  // custom properties — the component never hardcodes a colour.
  const railCellPresentation: TimelineCellPresentation = props.railCellCycle === undefined
    ? { kind: props.railCellKind }
    : { kind: props.railCellKind, cycle: props.railCellCycle };
  const railCellStyle = timelineRailCellStyle(
    railCellPresentation,
    resolveTimelineRailPalette(props.railType, props.railSelected ? 'selected' : 'active'),
    props.railSelected,
  ) as unknown as CSSProperties;
  return (
    <span
      class="physics-paint-roto-cell-anchor"
      onPointerEnter={tooltip.onPointerEnter}
      onPointerLeave={tooltip.onPointerLeave}
    >
      <button
        type="button"
        class={props.cellClass}
        data-roto-app-frame={props.frame}
        data-roto-kind={props.semanticKind}
        data-roto-key-id={props.cellKeyId ?? undefined}
        data-cell-kind={props.railCellKind}
        data-cycle={props.railCellCycle}
        data-rail-type={props.railType}
        data-rail-selected={props.railSelected ? 'true' : undefined}
        style={railCellStyle}
        aria-label={props.ariaLabel}
        aria-selected={props.ariaSelected === true ? 'true' : undefined}
        onPointerDown={props.dragEligible && props.cellKeyId !== null
          ? (event) => {
              tooltip.hide();
              props.onCellPointerDown(event as unknown as PointerEvent, props.frame, props.cellKeyId as string);
            }
          : undefined}
        onFocus={tooltip.onFocus}
        onBlur={tooltip.onBlur}
        onClick={(event) => {
          tooltip.hide();
          props.onCellClick(props.frame, props.vm, event as unknown as MouseEvent);
        }}
      >
        <span>{props.frame}</span>
      </button>
      <PhysicsPaintStyledTooltip visible={tooltip.visible} region="bottom">{props.tooltipCopy}</PhysicsPaintStyledTooltip>
    </span>
  );
}

// 52.1 (fresh-key glitch): the per-cell derivation cache full-invalidates
// whenever physicalCellByAppFrame identity changes (a fresh key inserts a new
// cell), handing EVERY cell a brand-new RotoCellViewModel object. The default
// memo identity check then re-renders all ~626 cells on each key creation even
// though their content is byte-identical — a ~157ms JS burst + DOM-diff churn
// inside the paint window. Compare VM CONTENT (not identity) so unchanged cells
// bail and only the frame(s) whose derivation actually changed re-render.
function rotoCellVmValuesEqual(a: RotoCellViewModel, b: RotoCellViewModel): boolean {
  if (a.frame !== b.frame) return false;
  if (a.baseMeaning !== b.baseMeaning) return false;
  if (a.state !== b.state) return false;
  if (a.label !== b.label) return false;
  if (a.title !== b.title) return false;
  if (a.ariaLabel !== b.ariaLabel) return false;
  if (a.fillClass !== b.fillClass) return false;
  if (a.isEditableTarget !== b.isEditableTarget) return false;
  if (a.isCurrent !== b.isCurrent) return false;
  if (a.isDirty !== b.isDirty) return false;
  if (a.isPending !== b.isPending) return false;
  if (a.overlays.length !== b.overlays.length) return false;
  for (let i = 0; i < a.overlays.length; i++) {
    if (a.overlays[i] !== b.overlays[i]) return false;
  }
  return true;
}

const RotoTimelineCellButton = memo(
  RotoTimelineCellButtonImpl,
  (prev, next) => prev.frame === next.frame
    && prev.semanticKind === next.semanticKind
    && prev.cellKeyId === next.cellKeyId
    && prev.cellClass === next.cellClass
    && prev.dragEligible === next.dragEligible
    && prev.startsInterpolationSegment === next.startsInterpolationSegment
    && prev.ariaLabel === next.ariaLabel
    && prev.ariaSelected === next.ariaSelected
    && prev.tooltipCopy === next.tooltipCopy
    && prev.railCellKind === next.railCellKind
    && prev.railCellCycle === next.railCellCycle
    && prev.railType === next.railType
    && prev.railSelected === next.railSelected
    && prev.onCellPointerDown === next.onCellPointerDown
    && prev.onCellClick === next.onCellClick
    && rotoCellVmValuesEqual(prev.vm, next.vm),
);

/* ----------------------------------------------------------------------------
 * 261008-ig1 Task 2 — the per-clip sound band children (D-01 multi-clip).
 * HOOK-FREE by law: expanded by direct function call in tests, and the NARROW
 * selection reads (`selectedSoundId.value`) live HERE — never in the strip
 * body — so a band deselect re-renders exactly these vnodes
 * (efx-preact-reactivity narrow-read). Declared BEFORE the strip export so
 * the body source slice excludes them. Fail-closed: the stain child returns
 * null without peaks (loading / missing source -> plain band).
 * ------------------------------------------------------------------------- */

/** The placed clip + Studio-owned selection + per-clip DOM handles. */
interface PhysicsPaintSoundClipChildProps {
  readonly clip: DocumentSoundClip;
  readonly selectedSoundId: Signal<string | null>;
  readonly els: SoundClipDomEls;
}

interface PhysicsPaintSoundClipStainProps extends PhysicsPaintSoundClipChildProps {
  readonly onPointerDown: (event: PointerEvent, clip: DocumentSoundClip) => void;
  readonly onDblClick: (event: MouseEvent, clip: DocumentSoundClip) => void;
}

interface PhysicsPaintSoundClipEdgesProps extends PhysicsPaintSoundClipChildProps {
  readonly onPointerDown: (event: PointerEvent, kind: 'trim-start' | 'trim-end', clip: DocumentSoundClip) => void;
}

export function PhysicsPaintSoundClipStain(props: PhysicsPaintSoundClipStainProps) {
  const clip = props.clip;
  const pitch = timelineZoom.metrics.value.pitch;
  const leftPx = soundStainLeftPx(clip.startFrame, pitch);
  const widthPx = soundStainWidthPx(clip.inFrame, clip.outFrame, pitch);
  // UAT round 4: the waveform is drawn once in SOURCE space and windowed by
  // the SVG viewBox to [in, out] — trimming reveals the cut live.
  // 261010 UAT: the window starts at the AUDIBLE source frame (in + slip), so
  // dragging Offset slides the waveform under a stationary bar.
  const sourceFrames = clip.sourceFrames
    ?? audioPeaksCache.getSourceFrames(clip.sourceId)
    ?? clip.outFrame;
  const sourceWidthPx = sourceFrames * pitch;
  const inPx = (clip.inFrame + clip.slipOffset) * pitch;
  const peaks = selectSoundPeaks(audioPeaksCache.get(clip.sourceId), sourceWidthPx);
  // 261010 UAT: display-only x1..x4 amplification so subtle audio is visible.
  const waveformGain = audioWaveformGain.value;
  const pathD = peaks ? soundWaveformPathD(peaks, sourceWidthPx, waveformGain) : null;
  if (pathD === null) return null; // fail-closed: loading / missing source.
  const gainY = soundGainLineY(clip.gain);
  // UAT round 5: the gain line is clipped to the gap between active fades.
  const gainSpan = soundGainLineSpan(clip.fadeInFrames, clip.fadeOutFrames, clip.inFrame, clip.outFrame, widthPx);
  const fadeInD = soundFadeInPathD(clip.fadeInFrames, clip.inFrame, clip.outFrame, widthPx, clip.gain, clip.fadeInCurve);
  const fadeOutD = soundFadeOutPathD(clip.fadeOutFrames, clip.inFrame, clip.outFrame, widthPx, clip.gain, clip.fadeOutCurve);
  const isSelected = props.selectedSoundId.value === clip.id;
  return (
    <div
      ref={(element) => { props.els.stain = element; }}
      class={`physics-paint-sound-stain${isSelected ? ' is-selected' : ''}`}
      style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
      title="Drag to reposition, double-click to open Document sound"
      onPointerDown={(event) => props.onPointerDown(event as unknown as PointerEvent, clip)}
      onDblClick={(event) => props.onDblClick(event as unknown as MouseEvent, clip)}
    >
      <svg
        ref={(element) => { props.els.wave = element; }}
        class="physics-paint-sound-stain-wave"
        width={widthPx}
        height={SOUND_BAND_HEIGHT_PX}
        viewBox={`${inPx} 0 ${widthPx} ${SOUND_BAND_HEIGHT_PX}`}
        aria-hidden="true"
      >
        {/* UAT round 3/4/5: waveform RGB (22 110 203); fade curves + gain line
            share the lightened overlay stroke at 1px, gain clipped around any
            active transition. */}
        <path d={pathD} fill={SOUND_WAVEFORM_FILL} />
        <g ref={(element) => { props.els.overlay = element; }} transform={`translate(${inPx}, 0)`}>
          {fadeInD !== null ? (
            <path
              d={fadeInD}
              stroke={SOUND_OVERLAY_STROKE}
              stroke-width={SOUND_OVERLAY_STROKE_PX}
              fill="none"
            />
          ) : null}
          {fadeOutD !== null ? (
            <path
              d={fadeOutD}
              stroke={SOUND_OVERLAY_STROKE}
              stroke-width={SOUND_OVERLAY_STROKE_PX}
              fill="none"
            />
          ) : null}
          {gainSpan !== null ? (
            <line
              x1={gainSpan.x1}
              y1={gainY}
              x2={gainSpan.x2}
              y2={gainY}
              stroke={SOUND_OVERLAY_STROKE}
              stroke-width={SOUND_OVERLAY_STROKE_PX}
            />
          ) : null}
        </g>
      </svg>
    </div>
  );
}

export function PhysicsPaintSoundClipEdges(props: PhysicsPaintSoundClipEdgesProps) {
  const clip = props.clip;
  const pitch = timelineZoom.metrics.value.pitch;
  const leftPx = soundStainLeftPx(clip.startFrame, pitch);
  const widthPx = soundStainWidthPx(clip.inFrame, clip.outFrame, pitch);
  const isSelected = props.selectedSoundId.value === clip.id;
  const selectedClass = isSelected ? ' is-selected' : '';
  // Paired element closes (not self-closing) so the source contract's
  // tag-depth matcher stays balanced. Neither bar seeks — the press stops at
  // the handle; the playhead square and the ruler own every scrub.
  return (
    <>
      <div
        ref={(element) => { props.els.edgeStart = element; }}
        class={`physics-paint-sound-edge physics-paint-sound-edge-start${selectedClass}`}
        style={{ left: `${leftPx - 3}px` }}
        title="Drag to trim clip start"
        onPointerDown={(event) => props.onPointerDown(event as unknown as PointerEvent, 'trim-start', clip)}
      ></div>
      <div
        ref={(element) => { props.els.edgeEnd = element; }}
        class={`physics-paint-sound-edge physics-paint-sound-edge-end${selectedClass}`}
        style={{ left: `${leftPx + Math.max(0, widthPx - 5)}px` }}
        title="Drag to trim clip end"
        onPointerDown={(event) => props.onPointerDown(event as unknown as PointerEvent, 'trim-end', clip)}
      ></div>
    </>
  );
}

/* ----------------------------------------------------------------------------
 * 261008-ig1 Task 3 (D-03) — the incoming-duplicate ghost. HOOK-FREE like its
 * siblings: the same stain visuals (waveform + fade/gain overlay, source-keyed
 * peaks — ONE decode serves the original and this preview) but NO handlers and
 * NO selection read — `pointer-events: none` + never `is-selected`, so exactly
 * one stain carries the selection class while the original stays put under the
 * ghost. The gesture moves it DOM-imperatively through its `els` record (no
 * per-move strip re-render — efx-preact-reactivity rule 5); it unmounts on
 * pointer-up when the committed clone renders from the store instead.
 * ------------------------------------------------------------------------- */
interface PhysicsPaintSoundDuplicateGhostProps {
  readonly clip: DocumentSoundClip;
  readonly els: SoundClipDomEls;
}

export function PhysicsPaintSoundDuplicateGhost(props: PhysicsPaintSoundDuplicateGhostProps) {
  const clip = props.clip;
  const pitch = timelineZoom.metrics.value.pitch;
  const leftPx = soundStainLeftPx(clip.startFrame, pitch);
  const widthPx = soundStainWidthPx(clip.inFrame, clip.outFrame, pitch);
  // 261010 UAT: same source-space window as the live stain — slip slides the
  // waveform under a stationary bar.
  const sourceFrames = clip.sourceFrames
    ?? audioPeaksCache.getSourceFrames(clip.sourceId)
    ?? clip.outFrame;
  const sourceWidthPx = sourceFrames * pitch;
  const inPx = (clip.inFrame + clip.slipOffset) * pitch;
  const peaks = selectSoundPeaks(audioPeaksCache.get(clip.sourceId), sourceWidthPx);
  // 261010 UAT: display-only x1..x4 amplification so subtle audio is visible.
  const waveformGain = audioWaveformGain.value;
  const pathD = peaks ? soundWaveformPathD(peaks, sourceWidthPx, waveformGain) : null;
  if (pathD === null) return null; // fail-closed: loading / missing source.
  const gainY = soundGainLineY(clip.gain);
  const gainSpan = soundGainLineSpan(clip.fadeInFrames, clip.fadeOutFrames, clip.inFrame, clip.outFrame, widthPx);
  const fadeInD = soundFadeInPathD(clip.fadeInFrames, clip.inFrame, clip.outFrame, widthPx, clip.gain, clip.fadeInCurve);
  const fadeOutD = soundFadeOutPathD(clip.fadeOutFrames, clip.inFrame, clip.outFrame, widthPx, clip.gain, clip.fadeOutCurve);
  return (
    <div
      ref={(element) => { props.els.stain = element; }}
      class="physics-paint-sound-stain physics-paint-sound-duplicate-preview"
      style={{ left: `${leftPx}px`, width: `${widthPx}px`, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <svg
        ref={(element) => { props.els.wave = element; }}
        class="physics-paint-sound-stain-wave"
        width={widthPx}
        height={SOUND_BAND_HEIGHT_PX}
        viewBox={`${inPx} 0 ${widthPx} ${SOUND_BAND_HEIGHT_PX}`}
        aria-hidden="true"
      >
        <path d={pathD} fill={SOUND_WAVEFORM_FILL} />
        <g ref={(element) => { props.els.overlay = element; }} transform={`translate(${inPx}, 0)`}>
          {fadeInD !== null ? (
            <path d={fadeInD} stroke={SOUND_OVERLAY_STROKE} stroke-width={SOUND_OVERLAY_STROKE_PX} fill="none" />
          ) : null}
          {fadeOutD !== null ? (
            <path d={fadeOutD} stroke={SOUND_OVERLAY_STROKE} stroke-width={SOUND_OVERLAY_STROKE_PX} fill="none" />
          ) : null}
          {gainSpan !== null ? (
            <line x1={gainSpan.x1} y1={gainY} x2={gainSpan.x2} y2={gainY} stroke={SOUND_OVERLAY_STROKE} stroke-width={SOUND_OVERLAY_STROKE_PX} />
          ) : null}
        </g>
      </svg>
    </div>
  );
}

/** 261008-ig1 Task 3: the ghost's `els` record key — a non-clip sentinel so
 *  the preview can never collide with a real placed-clip id (UUIDs). */
const SOUND_DUPLICATE_PREVIEW_ELS_KEY = '__sound-duplicate-preview__';
/** No-selection fallback when the host never wires a selection signal. */
const NO_SOUND_SELECTION = signal<string | null>(null);
/** Frozen empty clip list — identity-stable across renders. */
const EMPTY_DOCUMENT_AUDIOS: readonly DocumentSoundClip[] = Object.freeze([]);

/**
 * 261010-ht0 F5 — module-level timeline viewport getter registered by the
 * strip on mount. The Studio audio modal's Fit to view reads it through the
 * controller port. No signal bumped per scroll — a plain function read at
 * click time. Same content-space origin as soundStainLeftPx — it divides the
 * scroller offset by the live pitch peeked at call time.
 */
export type TimelineViewportFrames = { readonly visStart: number; readonly visEnd: number };
let timelineViewportGetter: (() => TimelineViewportFrames | null) | null = null;

export function registerTimelineViewportGetter(
  getter: (() => TimelineViewportFrames | null) | null,
): void {
  timelineViewportGetter = getter;
}

export function getTimelineViewportFrames(): TimelineViewportFrames | null {
  return timelineViewportGetter?.() ?? null;
}

/**
 * 59-12 UAT fix: the rail that OWNS a selected drawing key. A Loop Clip key
 * resolves to its clip (`loopId`); a Key Rail key resolves to its segment
 * (`firstKeyId`). Null when the key belongs to no rail. This is the motion
 * context only — the key/rail selection model itself is unchanged.
 */
export function resolveRailIdentityForSelectedKey(
  keyId: string | null,
  loopClips: readonly PhysicPaintRotoLoopClip[],
  segments: readonly KeyRailSegment[],
): RailSetIdentity | null {
  if (keyId === null) return null;
  for (const clip of loopClips) {
    if (clip.sourceKeyIds.includes(keyId)
      || (clip.frameOverrides ?? []).some((override) => override.keyId === keyId)) {
      return Object.freeze({ kind: 'loop', loopId: clip.loopId }) as RailSetIdentity;
    }
  }
  const segment = segments.find((candidate) => candidate.keyIds.includes(keyId));
  return segment === undefined
    ? null
    : Object.freeze({ kind: 'key-rail', firstKeyId: segment.firstKeyId }) as RailSetIdentity;
}

export function PhysicsPaintWorkflowStrip(props: PhysicsPaintWorkflowStripProps) {
  recordPhysicsPaintPerformanceCounter('render.workflowStrip');
  const [scrollbar, setScrollbar] = useState({ left: 0, width: 0, visible: false });
  // 47-01 UAT round 4: custom vertical scrollbar state (thumb top/height),
  // mirroring the horizontal pill design for the rows-region.
  const [verticalScrollbar, setVerticalScrollbar] = useState({ top: 0, height: 0, visible: false });
  const [rotoDragPreview, setRotoDragPreview] = useState<RotoDragPreviewState | null>(null);
  // Group Rail drag preview (plan 03): session-only publication surfaced by the
  // rail's session hook, consumed for the gap preview paint only (Pitfall 5).
  const [rotoGroupDragPreview, setRotoGroupDragPreview] = useState<GroupRailDragPreviewState | null>(null);
  const [rotoKeyRailDragPreview, setRotoKeyRailDragPreview] = useState<
    KeyRailDragPreviewState<RotoKeyRailDragPublication> | null
  >(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const timelineContentRef = useRef<HTMLDivElement>(null);
  // Phase 60 (D-05): the modifier wheel coalescer — one pending target and one
  // animation frame, flushed outside every render body.
  const wheelZoomRafRef = useRef(0);
  const pendingWheelZoomRef = useRef<{ scale: number; clientX: number } | null>(null);
  // 261010-ht0 F5: register the stable viewport getter (module-level read, no
  // per-scroll signal). Unregister on unmount so a closed Studio never leaks.
  // Phase 60 (D-12): the visible window is read in FRAMES, so it divides by the
  // LIVE pitch — the 1x constant would be off by the scale factor.
  useEffect(() => {
    registerTimelineViewportGetter(() => {
      const el = timelineScrollRef.current;
      if (!el) return null;
      const pitch = timelineZoom.metrics.peek().pitch;
      return {
        visStart: el.scrollLeft / pitch,
        visEnd: (el.scrollLeft + el.clientWidth) / pitch,
      };
    });
    return () => registerTimelineViewportGetter(null);
  }, []);
  // 47-01 header column: the pinned header-rows container and the rows-region
  // share the same vertical scroll position (D-05). The sync is a no-op while
  // the track count fits the band; it keeps header cells aligned with their
  // rows once the region overflows.
  const headerRowsRef = useRef<HTMLDivElement>(null);
  // 47-02 Task 3: the pinned header-column element itself never scrolls (D-01)
  // — the band INSIDE it carries the vertical scroll position. The strip owns
  // the ref so the pinned contract is observable (scrollTop stays 0 while the
  // rows region scrolls).
  const headerColumnRef = useRef<HTMLDivElement>(null);
  const rowsRegionRef = useRef<HTMLDivElement>(null);
  const rotoDragGestureRef = useRef<RotoDragGestureSession | null>(null);
  const rotoCellDerivationCacheRef = useRef<RotoCellDerivationCache | null>(null);
  const suppressNextRotoClickRef = useRef(false);
  const mountedRef = useRef(true);
  // 43.4 defect 6: the last focused Key Rail button and its timeline container,
  // so a Delete/Undo/Redo commit that removes the button can restore focus to
  // the stable container instead of leaving it orphaned on body.
  const lastFocusedRailRef = useRef<{ element: HTMLElement; container: HTMLElement | null } | null>(null);
  const currentFrameSignal = useSignal(props.currentFrame);
  if (currentFrameSignal.peek() !== props.currentFrame) currentFrameSignal.value = props.currentFrame;
  // Phase 60: the zoom store drives scrollLeft through this port (anchored
  // wheel, pill stepping, 100% reset). Every Studio open (and view remount inside one
  // document) restores THIS layer's remembered density (UAT 2026-11-09) and
  // never carries another layer's scale across; unregister on unmount. The
  // playhead frame is read at call time from the strip's own signal — never
  // captured at mount.
  useEffect(() => {
    timelineZoom.resetForStudioOpen(props.layerId ?? null);
    registerTimelineZoomScrollPort({
      getScrollLeft: () => timelineScrollRef.current?.scrollLeft ?? 0,
      getScrollerLeft: () => timelineScrollRef.current?.getBoundingClientRect().left ?? 0,
      getClientWidth: () => timelineScrollRef.current?.clientWidth ?? 0,
      setScrollLeft: (value: number) => {
        const el = timelineScrollRef.current;
        if (el) el.scrollLeft = value;
      },
      getPlayheadFrame: () => currentFrameSignal.peek(),
    });
    return () => registerTimelineZoomScrollPort(null);
  }, [props.layerId]);
  // 47-01 header column: the active lane's header cell shows the active
  // track's name (UI-SPEC header column layout — every row gets a label).
  // 47-01 mockup redesign: edit-in-place rename state. The header column is
  // presentational and hook-free, so the draft + active-edit track live here
  // and flow down to the matching `PhysicsPaintTrackRowHeader` as props.
  const [renamingTrackId, setRenamingTrackId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  // 47-01 UAT round 3: flexible/resizable strip height. `null` = auto (default
  // = exactly enough for all rows + Bg, capped at 270px); a number = the user's
  // session-local manual resize. Clamped to [1 row, full content height] so the
  // user can never grow the timeline beyond the number of tracks.
  const [stripHeightOverride, setStripHeightOverride] = useState<number | null>(null);
  const stripResizeStartRef = useRef<{ startY: number; startHeight: number } | null>(null);
  const trackCount = props.tracks?.length ?? 0;
  // 59-12 UAT fix: the Key Rail segments and the Loop Clip inventory are
  // derived HERE, before the motion identity, so a selected drawing key can
  // supply the rail context when no rail itself is selected.
  const rotoKeyRecords = props.rotoKeyRecords ?? [];
  const keyRailGroupOwnedKeyIds = useMemo(() => {
    const owned = new Set<string>();
    for (const clip of props.rotoLoopClips ?? []) {
      clip.sourceKeyIds.forEach((keyId) => owned.add(keyId));
      (clip.frameOverrides ?? []).forEach((override) => owned.add(override.keyId));
    }
    return owned;
  }, [props.rotoLoopClips]);
  const keyRailSegments = useMemo(() => deriveKeyRailSegments({
    orderedRealKeys: [...rotoKeyRecords]
      .sort((left, right) => left.appFrame - right.appFrame || left.keyId.localeCompare(right.keyId)),
    incomingInterpolationBreakKeyIds: new Set(props.rotoIncomingInterpolationBreakKeyIds ?? []),
    groupOwnedKeyIds: keyRailGroupOwnedKeyIds,
  }), [rotoKeyRecords, props.rotoIncomingInterpolationBreakKeyIds, keyRailGroupOwnedKeyIds]);
  // 59-11 (MUI-04): ONE session identity, read narrowly here so a chevron
  // toggle re-renders the strip's measured layout. The strip mirrors the
  // Studio's single-rail precedence (key rail first, then a lone loop clip) —
  // exactly the identity the active row's chevron toggles.
  const activeRailSetIdentity: RailSetIdentity | null = props.selectedRotoKeyRail !== undefined && props.selectedRotoKeyRail !== null
    ? { kind: 'key-rail', firstKeyId: props.selectedRotoKeyRail.firstKeyId }
    : (props.selectedRotoLoopClipIds !== undefined && props.selectedRotoLoopClipIds.length === 1
      ? { kind: 'loop', loopId: props.selectedRotoLoopClipIds[0]! }
      : null);
  // 59-12 UAT fix: a drawing-key selection clears the rail selection by design,
  // but it must NOT close the rail's motion block or hide Animate. Precedence:
  // explicit rail → the rail that owns the selected drawing key → the rail
  // whose motion block is OPEN (an open block is its own context, so no click
  // can tear the block, Animate or the canvas gizmo down).
  const expandedRailSelection = railMotionExpandedSelection.value;
  const motionRailIdentity: RailSetIdentity | null = activeRailSetIdentity
    ?? resolveRailIdentityForSelectedKey(
      props.rotoPrimarySelectedKeyId ?? null,
      props.rotoLoopClips ?? [],
      keyRailSegments,
    )
    ?? expandedRailSelection;
  // The active track's motion facts: the ONLY track whose rail can be selected
  // (only the active lane's rails are interactive), so it is the only row that
  // can carry a non-zero lane count. The revision read below subscribes the
  // strip to motion edits so a changed lane count re-measures immediately.
  if (props.layerId && props.activeTrackId) getTrackRotorRevision(props.layerId, props.activeTrackId).value;
  const activeMotionFacts: RailMotionHostFacts = props.layerId && props.activeTrackId
    ? readTrackRailMotionFacts(props.layerId, props.activeTrackId)
    : EMPTY_RAIL_MOTION_HOST_FACTS;
  const activeSelectedRailMotionId = resolveSelectedRailMotionId(activeMotionFacts.views, motionRailIdentity);
  const activeMotionRecord = resolveMotionRecordForRail(activeMotionFacts.records, activeSelectedRailMotionId);
  const activeMotionLaneCount = resolveTrackMotionLaneCount({
    views: activeMotionFacts.views,
    record: activeMotionRecord,
    expandedSelection: expandedRailSelection,
    selectedRail: motionRailIdentity,
    selectedRailMotionId: activeSelectedRailMotionId,
  });
  const activeMotionView = activeMotionRecord === null
    ? null
    : (activeMotionFacts.views.find((view) => view.railId === activeMotionRecord.railId) ?? null);
  // 261108-d5o: ONE memoized store read for the active track — the block's lanes
  // and curve sample stop-motion from exactly the list the compositor applies.
  const activeMotionSnapFrames = activeMotionRecord === null || !props.layerId || !props.activeTrackId
    ? RAIL_MOTION_SNAP_FRAMES_EMPTY
    : physicPaintStore.getRotoRailMotionSnapFrames(
      props.layerId,
      props.activeTrackId,
      activeMotionRecord.railId,
    );
  // 261107: the Animate button opens the channel menu. Its session identity is
  // the SELECTED rail view, so a rail that carries no motion record yet can
  // still open it — picking a channel there creates the record.
  const activeSelectedRailView = resolveSelectedRailView(activeMotionFacts.views, motionRailIdentity);
  const activeMotionMenuKey = activeSelectedRailView === null
    ? null
    : activeSelectedRailView.railId ?? activeSelectedRailView.anchorKeyId;
  const activeMotionChannelMenuOpen = activeMotionMenuKey !== null
    && railMotionChannelMenuRailId.value === activeMotionMenuKey;
  // 261107 (user decision): ONE gate for the Animate button. With no rail
  // context the button still renders (end-justified on the bottom action row)
  // but stays greyed out; any rail selection — or a drawing key inside one —
  // lights it up.
  const canAnimateRail = motionRailIdentity !== null && activeMotionMenuKey !== null;
  // 59-12: the lane host contract is a rail-LOCAL playhead. One conversion at
  // the hosting boundary keeps the lane's adjacency/span checks honest.
  const activeMotionLocalCursorFrame = activeMotionView === null
    ? 0
    : Math.max(0, (props.currentFrame ?? 0) - activeMotionView.startFrame);
  // 59-11 Task 2 (MUI-04/MUI-05): the ordered rail rows + the optional Bg row.
  // A motion-free (or fully collapsed) document yields one 31px entry per row,
  // byte-identical to the pre-59-11 `rowCount` product.
  const rowLayout = useMemo(() => {
    const inputs: TrackRowLayoutInput[] = [];
    if (trackCount === 0) {
      // Empty strip: one placeholder row, exactly like the old rowCount=1.
      inputs.push({ trackId: '', laneCount: 0 });
    } else {
      for (const track of props.tracks ?? []) {
        const isActive = track.id === props.activeTrackId;
        inputs.push({
          trackId: track.id,
          laneCount: isActive ? activeMotionLaneCount : 0,
        });
      }
      if (props.background) inputs.push({ trackId: props.background.id, laneCount: 0 });
    }
    return resolveTrackRowLayout(inputs);
  }, [
    props.tracks,
    props.background,
    props.activeTrackId,
    activeMotionLaneCount,
    trackCount,
  ]);
  const rowLayoutById = useMemo(() => {
    const map = new Map<string, TrackRowLayoutEntry>();
    for (const entry of rowLayout.rows) map.set(entry.trackId, entry);
    return map;
  }, [rowLayout]);
  const activeRowLayoutEntry = props.activeTrackId
    ? (rowLayoutById.get(props.activeTrackId) ?? null)
    : null;
  // The reorder gesture only targets Paint rows (the Bg row is locked, D-06),
  // so its walk stops before the trailing Bg entry — the same clamp the old
  // `paintCount - 1` applied, now expressed on the measured array.
  const reorderLayoutRows = useMemo(
    () => rowLayout.rows.slice(0, Math.max(0, trackCount)),
    [rowLayout, trackCount],
  );
  const contentHeightPx = rowLayout.totalHeight;
  const maxStripHeightPx = STRIP_CHROME_HEIGHT_PX + contentHeightPx;
  const minStripHeightPx = STRIP_CHROME_HEIGHT_PX + STRIP_MIN_ROWS * STRIP_ROW_HEIGHT_PX;
  const defaultStripHeightPx = Math.min(maxStripHeightPx, STRIP_MAX_HEIGHT_PX);
  const stripHeightPx = Math.max(minStripHeightPx, Math.min(stripHeightOverride ?? defaultStripHeightPx, maxStripHeightPx));
  const handleStripResizePointerDown = useCallback((event: PointerEvent) => {
    event.preventDefault();
    stripResizeStartRef.current = { startY: event.clientY, startHeight: stripHeightPx };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }, [stripHeightPx]);
  const handleStripResizePointerMove = useCallback((event: PointerEvent) => {
    const start = stripResizeStartRef.current;
    if (!start) return;
    // Dragging up (clientY decreases) grows the strip; down shrinks it.
    const delta = start.startY - event.clientY;
    const next = Math.max(minStripHeightPx, Math.min(start.startHeight + delta, maxStripHeightPx));
    setStripHeightOverride(next);
  }, [minStripHeightPx, maxStripHeightPx]);
  const handleStripResizePointerEnd = useCallback((event: PointerEvent) => {
    stripResizeStartRef.current = null;
    (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
  }, []);
  const handleStartRename = useCallback((trackId: string) => {
    const track = props.tracks?.find((candidate) => candidate.id === trackId);
    setRenamingTrackId(trackId);
    setRenameDraft(track?.name ?? '');
  }, [props.tracks]);
  const handleRenameDraftChange = useCallback((_trackId: string, value: string) => {
    setRenameDraft(value);
  }, []);
  // 47-02 Task 2 (T-47-02-01 / ASVS V5): the rename commit path validates
  // fail-closed BEFORE any store write — the draft is trimmed and rejected for
  // empty/whitespace-only, control characters, and over-length names (the same
  // rules the store's renameTrack applies). A rejected commit keeps the prior
  // name and publishes the rejection to the status capsule; only a valid draft
  // reaches the controller intent exactly once.
  const handleCommitRename = useCallback((trackId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed.length === 0) {
      setRenamingTrackId(null);
      props.rotoPhysicalActions?.publishStatus?.('Track names cannot be empty.');
      return;
    }
    if (TRACK_NAME_CONTROL_CHAR.test(trimmed)) {
      setRenamingTrackId(null);
      props.rotoPhysicalActions?.publishStatus?.('Track names cannot contain control characters.');
      return;
    }
    if (trimmed.length > MAX_TRACK_NAME_LENGTH) {
      setRenamingTrackId(null);
      props.rotoPhysicalActions?.publishStatus?.(`Track names are limited to ${MAX_TRACK_NAME_LENGTH} characters.`);
      return;
    }
    setRenamingTrackId(null);
    props.onRenameTrack?.(trackId, trimmed);
  }, [props.tracks, props.onRenameTrack, renameDraft, props.rotoPhysicalActions]);
  const handleCancelRename = useCallback(() => {
    setRenamingTrackId(null);
  }, []);
  // 47-02 Task 2: acknowledge-and-delete dialog state. The trash intent opens
  // the dialog with the pure `requestDeleteTrack` preview (D-17/ASVS V4); the
  // dialog's Confirm is the ONLY delete commit entry (Phase 46 D-14).
  const [deletePreview, setDeletePreview] = useState<TrackDeletePreview | null>(null);
  const handleRequestDeleteTrack = useCallback((trackId: string) => {
    const layerId = props.layerId;
    if (!layerId) return;
    const preview = requestDeleteTrack(layerId, trackId);
    if (!preview) {
      props.rotoPhysicalActions?.publishStatus?.('Could not delete track.');
      return;
    }
    setDeletePreview(preview);
  }, [props.layerId, props.rotoPhysicalActions]);
  const handleCancelDeleteTrack = useCallback(() => {
    setDeletePreview(null);
  }, []);
  const handleDeleteTrackStatus = useCallback((message: string | null) => {
    setDeletePreview(null);
    if (message) props.rotoPhysicalActions?.publishStatus?.(message);
  }, [props.rotoPhysicalActions]);
  // 47-02 Task 2: header-drag reorder (TML-05/D-08/D-18). Pointerdown on the
  // distinct grab area starts a captured session on the target; pointermove
  // recomputes the live insertion index from the pointer Y over the header-rows
  // band; release commits the order-only intent exactly once (pointercancel
  // never commits). The drag never attaches to a non-grab area and never fires
  // during a content drag.
  const [reorderDrag, setReorderDrag] = useState<{ trackId: string; index: number } | null>(null);
  // 59-11 Task 3: ONE authority for the insertion index — the live preview and
  // the release commit both call this exact function, which resolves over the
  // measured layout so a point inside an open block lands on that block's rail.
  const computeReorderInsertionIndex = useCallback((clientY: number): number => {
    const band = headerRowsRef.current;
    if (!band || reorderLayoutRows.length === 0) return 0;
    const rect = band.getBoundingClientRect();
    return resolveReorderInsertionIndex(
      clientY,
      { top: rect.top, scrollTop: band.scrollTop },
      reorderLayoutRows,
    );
  }, [reorderLayoutRows]);
  const handleGripPointerDown = useCallback((event: PointerEvent, trackId: string) => {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    target.setPointerCapture?.(event.pointerId);
    setReorderDrag({ trackId, index: computeReorderInsertionIndex(event.clientY) });
    const handlePointerMove = (moveEvent: PointerEvent) => {
      setReorderDrag((current) => (
        current ? { ...current, index: computeReorderInsertionIndex(moveEvent.clientY) } : current
      ));
    };
    const handlePointerUp = (upEvent: PointerEvent) => {
      target.releasePointerCapture?.(upEvent.pointerId);
      target.removeEventListener('pointermove', handlePointerMove);
      target.removeEventListener('pointerup', handlePointerUp);
      target.removeEventListener('pointercancel', handlePointerCancel);
      setReorderDrag(null);
      // The release position is the committed insertion index — reorderTrack
      // writes ONLY the order field on the stable UUID (Pitfall 1).
      props.onReorderTrack?.(trackId, computeReorderInsertionIndex(upEvent.clientY));
    };
    const handlePointerCancel = (cancelEvent: PointerEvent) => {
      target.releasePointerCapture?.(cancelEvent.pointerId);
      target.removeEventListener('pointermove', handlePointerMove);
      target.removeEventListener('pointerup', handlePointerUp);
      target.removeEventListener('pointercancel', handlePointerCancel);
      setReorderDrag(null);
    };
    target.addEventListener('pointermove', handlePointerMove);
    target.addEventListener('pointerup', handlePointerUp);
    target.addEventListener('pointercancel', handlePointerCancel);
  }, [computeReorderInsertionIndex, props.onReorderTrack]);
  const interpolationEnabled = props.rotoInterpolationEnabled === true;
  const interpolationMode = props.rotoInterpolationMode ?? 'duplicate';
  const currentPhysicalCells = props.rotoPhysicalCells;
  const realKeyOrderById = useMemo(
    () => new Map([...rotoKeyRecords]
      .sort((left, right) => left.appFrame - right.appFrame || left.keyId.localeCompare(right.keyId))
      .map((record, index) => [record.keyId, index] as const)),
    [props.rotoKeyRecords],
  );
  const incomingInterpolationBreakKeyIds = props.rotoIncomingInterpolationBreakKeyIds ?? EMPTY_STRING_IDS;
  const incomingInterpolationBreakKeyIdSet = useMemo(
    () => new Set(incomingInterpolationBreakKeyIds),
    [incomingInterpolationBreakKeyIds],
  );
  const acceptedGroupDocument = useMemo<Pick<PhysicPaintRotoPhysicalDocument, 'realKeyRecords' | 'loopClips'>>(() => ({
    realKeyRecords: props.rotoKeyRecords ?? [],
    loopClips: props.rotoLoopClips ?? [],
  }), [props.rotoKeyRecords, props.rotoLoopClips]);
  const cachedRotoFrames = props.cachedRotoFrames ?? EMPTY_CACHED_ROTO_FRAMES;
  const structuralIndex = useMemo(
    () => buildRotoTimelineStructuralIndex(currentPhysicalCells, cachedRotoFrames, acceptedGroupDocument),
    [currentPhysicalCells, cachedRotoFrames, acceptedGroupDocument],
  );
  const { frameCells, physicalCellByAppFrame, generatedRotoFrames, cachedFrameByAppFrame, realCachedFrameSet, lifecycleTargetByAppFrame } = structuralIndex;
  // Phase 60 (D-12): ONE render-body read of the live horizontal metrics. The
  // pitch drives the lane extent, the cells grid, the ruler ticks and every
  // rail; the cell width rides the CSS custom property. Vertical geometry is
  // deliberately absent from `TimelineMetrics`.
  const timelineMetrics = timelineZoom.metrics.value;
  const rotoLaneWidthPx = frameCells.length * timelineMetrics.pitch;
  const rotoRulerStep = resolveRulerStep(timelineMetrics.pitch);
  const rotoRulerTickWidthPx = rotoRulerStep * timelineMetrics.pitch;
  /* 52.5-01b Task 3 (D-04/E3): the stain reads the shared peaks cache. The
     revision read subscribes the strip ONLY to cache mutations (import /
     reopen-ensure — never per frame), per efx-preact-reactivity rule 5. No
     peaks (loading, missing file, no clip) -> no stain path -> the plain band
     renders (fail-closed; the modal carries the busy/error copy). */
  peaksCacheRevision.value;
  /* 261008-ig1 Task 2: the placed clip LIST + Studio-owned selection (D-01).
     The NARROW `.value` reads live in the per-clip children — the body only
     wires the signal through (never reads it). The handler-only writes below
     route to this resolved signal (fallback when a host wires none). */
  const documentAudios = props.documentAudios ?? EMPTY_DOCUMENT_AUDIOS;
  const soundSelection = props.selectedSoundId ?? NO_SOUND_SELECTION;
  /* 261008-ig1 Task 3 (D-03): the in-flight alt+drag duplicate ghost — the
     origin clip while a `'duplicate'` session runs, null otherwise. Written
     ONLY inside the gesture handlers (never a render-body write); the body
     reads it ONCE so starting/ending a duplicate gesture re-renders the strip
     exactly twice (the ghost mounts, then unmounts — per-move preview stays
     DOM-imperative inside the ghost, never a signal write). Held in a ref so
     the instance survives re-renders in the direct-call test harness too
     (signal in useRef — the project's useSignal-breaks-the-harness idiom). */
  const soundDuplicatePreviewRef = useRef<Signal<DocumentSoundClip | null> | null>(null);
  if (soundDuplicatePreviewRef.current === null) {
    soundDuplicatePreviewRef.current = signal<DocumentSoundClip | null>(null);
  }
  const soundDuplicatePreview = soundDuplicatePreviewRef.current;
  // One body read per render (narrow-read): the ghost mounts on gesture start
  // and unmounts on release — handlers never read `.value`, they only write.
  const soundDuplicateClip = soundDuplicatePreview.value;
  // 261105-cgl UAT: the ruler tick labels follow the Frame/Seconds switch.
  const timelineUnitMode = getTimelineUnitMode();
  const rotoRulerTicks = useMemo(() => buildRulerTicks(frameCells, rotoRulerStep), [frameCells, rotoRulerStep]);
  // Phase 43 loop resolution (Pitfall 7, D-32): the lazy per-frame contract
  // is queried for exactly the represented physical extent (frameCells) — one
  // query per capacity-bounded frame, never proportional to any loop's effective range. Null
  // when no loop context is supplied (pre-43 byte-identical path).
  const loopResolutionContext = props.rotoLoopResolutionContext ?? null;
  // v2.0.1 UAT (ghost-key fix): a clip source key whose physical frame is
  // outside EVERY visible range of EVERY clip referencing it is internal source
  // payload, not a timeline key. A linked clip placed away from its source
  // cycle (or trimmed/gapped past it) left these records rendering as ordinary
  // key cells with no rail over them — "keys which do not exist". They also
  // captured clicks and parked the playhead on a frame +Key/+Rail consider
  // occupied. Paint them empty and drop them from hit-testing.
  const ghostSourceKeyIds = useMemo(() => {
    const rangesByKeyId = new Map<string, { start: number; endExclusive: number }[]>();
    for (const clip of props.rotoLoopClips ?? []) {
      const ranges = clip.visibleRanges;
      if (!ranges || ranges.length === 0) continue;
      for (const keyId of clip.sourceKeyIds) {
        const existing = rangesByKeyId.get(keyId);
        if (existing) existing.push(...ranges);
        else rangesByKeyId.set(keyId, [...ranges]);
      }
    }
    if (rangesByKeyId.size === 0) return EMPTY_KEY_ID_SET;
    const frameByKeyId = new Map((props.rotoKeyRecords ?? []).map((record) => [record.keyId, record.appFrame]));
    const ghosts = new Set<string>();
    for (const [keyId, ranges] of rangesByKeyId) {
      const frame = frameByKeyId.get(keyId);
      if (frame === undefined) continue;
      if (!ranges.some((range) => frame >= range.start && frame < range.endExclusive)) ghosts.add(keyId);
    }
    return ghosts.size === 0 ? EMPTY_KEY_ID_SET : ghosts;
  }, [props.rotoLoopClips, props.rotoKeyRecords]);
  // 43.6-03: the explicit set members in Plan 01 canonical order, passed
  // through from the Studio's set authority (D-17 — membership is never
  // re-derived in the view). The ref keeps the session ports reading the
  // current set without re-creating the hook on every selection change.
  const railSetMoveMembers = useMemo<readonly PhysicPaintRailSetMoveMember[]>(
    () => props.railSetMoveMembers ?? EMPTY_RAIL_SET_MOVE_MEMBERS,
    [props.railSetMoveMembers],
  );
  const railSetMoveMembersRef = useRef(railSetMoveMembers);
  railSetMoveMembersRef.current = railSetMoveMembers;
  // 260820-lwd: drag-routing membership is derived from the EXPLICIT movable
  // set (railSetMoveMembers), NOT the set-of-one paint classifier. Only these
  // move members hand their pointer-down (and trailing-click suppression) to
  // the batch session; a plain-selected single rail is a paint member but NOT
  // a move member, so it runs its own 43.3/43.4 drag.
  const railSetMoveMemberKeyRailIds = useMemo(
    () => railSetMoveMembers
      .filter((member): member is Extract<PhysicPaintRailSetMoveMember, { kind: 'key-rail' }> => member.kind === 'key-rail')
      .map((member) => member.firstKeyId),
    [railSetMoveMembers],
  );
  const railSetMoveMemberLoopIds = useMemo(
    () => railSetMoveMembers
      .filter((member): member is Extract<PhysicPaintRailSetMoveMember, { kind: 'loop' }> => member.kind === 'loop')
      .map((member) => member.loopId),
    [railSetMoveMembers],
  );
  // 43.4 defect 6 (GSD-52): record the focused rail button — Key Rail AND
  // Loop Clip (Motion/Static/Reveal) rail — so a commit that removes it
  // (Delete/Undo/Redo) can restore focus to the stable timeline container.
  // The restore effect fires on BOTH rail-family derivations: a key-rail
  // removal changes keyRailSegments, a loop-rail removal changes
  // loopResolutionContext (rail-set deletes can change either).
  const handleRailFocus = useCallback((element: HTMLElement) => {
    lastFocusedRailRef.current = { element, container: timelineScrollRef.current };
  }, []);
  useEffect(() => {
    const lastFocused = lastFocusedRailRef.current;
    if (lastFocused && shouldRestoreOrphanedKeyRailFocus(lastFocused.element, document.activeElement)) {
      lastFocused.container?.focus();
      lastFocusedRailRef.current = null;
    }
  }, [keyRailSegments, loopResolutionContext]);
  const visibleFrameResolutions = useMemo(
    () => loopResolutionContext === null
      ? null
      : resolveRotoVisibleFrameResolutions(loopResolutionContext, frameCells),
    [loopResolutionContext, frameCells],
  );
  const spacingProxySourceIndex = useMemo(
    () => loopResolutionContext === null ? null : buildRotoSpacingProxySourceIndex(loopResolutionContext, frameCells.length),
    [loopResolutionContext, frameCells.length],
  );
  const visibleSpacingProxies = useMemo(
    () => loopResolutionContext === null
      ? null
      : resolveRotoVisibleSpacingProxies(loopResolutionContext, frameCells, visibleFrameResolutions!, spacingProxySourceIndex!),
    [loopResolutionContext, frameCells, visibleFrameResolutions, spacingProxySourceIndex],
  );
  const loopSourceFrameCountById = useMemo(
    () => new Map((loopResolutionContext?.ranges ?? []).map((range) => [range.loopId, range.sourceFrameCount] as const)),
    [loopResolutionContext],
  );
  const loopBoundaryFrames = useMemo(() => {
    const starts = new Set<number>();
    const ends = new Set<number>();
    const extents = new Map<string, { start: number; endExclusive: number }>();
    for (const range of loopResolutionContext?.ranges ?? []) {
      const current = extents.get(range.loopId);
      const endExclusive = range.requestedEnd === 'infinity'
        ? range.effectiveEnd
        : range.requestedEnd;
      if (current) {
        current.start = Math.min(current.start, range.phaseOrigin);
        current.endExclusive = Math.max(current.endExclusive, endExclusive);
      } else {
        extents.set(range.loopId, { start: range.phaseOrigin, endExclusive });
      }
    }
    for (const extent of extents.values()) {
      if (extent.endExclusive <= extent.start) continue;
      starts.add(extent.start);
      ends.add(extent.endExclusive - 1);
    }
    return { starts, ends };
  }, [loopResolutionContext]);
  // Per-cell derivation cache update (38.1-04, Option A — 38.1-D-08 link 2,
  // RESEARCH Pattern 3). Full invalidation on ANY structural identity change
  // (the physical-cell Map or the cached-frame arrays — realCachedRotoFrames
  // is memoized from cachedRotoFrames, so its identity tracks it). On a pure
  // currentFrame change ONLY the previously-current and newly-current entries
  // are dropped: `currentFrame` reaches `getRotoCellViewModel` solely through
  // the `current` overlay (frame === currentFrame), so every other entry
  // stays byte-valid. Drag preview, selection, and saved-marker state are
  // read per-render in the cell loop below and are NOT cache inputs.
  const activeCellDerivationCache = rotoCellDerivationCacheRef.current;
  if (
    activeCellDerivationCache === null ||
    activeCellDerivationCache.physicalCellByAppFrame !== physicalCellByAppFrame ||
    activeCellDerivationCache.cachedFrameByAppFrame !== cachedFrameByAppFrame
  ) {
    rotoCellDerivationCacheRef.current = {
      physicalCellByAppFrame,
      cachedFrameByAppFrame,
      realCachedFrameSet,
      currentFrame: props.currentFrame,
      entries: new Map(),
    };
  } else if (activeCellDerivationCache.currentFrame !== props.currentFrame) {
    activeCellDerivationCache.entries.delete(activeCellDerivationCache.currentFrame);
    activeCellDerivationCache.entries.delete(props.currentFrame);
    activeCellDerivationCache.currentFrame = props.currentFrame;
  }
  const getRotoCellDerivation = (frame: number): RotoCellDerivation => {
    const cache = rotoCellDerivationCacheRef.current as RotoCellDerivationCache;
    const cached = cache.entries.get(frame);
    if (cached) return cached;
    // Byte-identical to the pre-cache cell-loop derivation: same inputs, same
    // pure helpers, same argument order — only WHEN it runs changed (D-09).
    const cachedFramesForCell = cache.cachedFrameByAppFrame;
    const vm = getRotoCellViewModel({
      frame,
      currentFrame: props.currentFrame,
      cachedFrames: cachedFramesForCell,
    });
    const fill = getRotoCellFill(frame, cache.realCachedFrameSet);
    const derivation: RotoCellDerivation = { vm, fill };
    cache.entries.set(frame, derivation);
    return derivation;
  };
  const hasGeneratedInBetweens = generatedRotoFrames.length > 0;
  const interpolationStatus = interpolationEnabled
    ? hasGeneratedInBetweens
      ? INTERPOLATION_ENABLED_STATUS
      : 'Generated in-betweens on — save at least two real Roto keys.'
    : INTERPOLATION_DISABLED_STATUS;
  const currentSemanticCell = physicalCellByAppFrame.get(props.currentFrame) ?? null;
  const currentRotoCell = getRotoCellViewModel({ frame: props.currentFrame, currentFrame: props.currentFrame, cachedFrames: cachedFrameByAppFrame });
  const isCurrentRealRotoKey = currentSemanticCell?.kind === 'real';
  const sessionKeyAvailability = props.rotoKeyState?.actionAvailability;
  const physicalActions = props.rotoPhysicalActions;
  const physicalInsertAvailable = physicalActions?.canInsertFrame.value ?? false;
  const physicalDeleteAvailable = physicalActions?.canDeleteFrame.value ?? false;
  const physicalScissorAvailable = physicalActions?.canScissor.value ?? false;
  const physicalInsertDisabledReason = physicalActions?.insertDisabledReason.value ?? null;
  const insertRotoKeyDescription = physicalActions?.insertTooltipDescription.value ?? 'Insert key before';
  const physicalDeleteDisabledReason = physicalActions?.deleteDisabledReason.value ?? null;
  const deleteRotoScopeLabel = physicalActions?.deleteScopeLabel.value ?? 'Delete Frame';
  const physicalScissorDisabledReason = physicalActions?.scissorDisabledReason.value ?? null;
  // 59-12 Task 2: the session Motion-key selection and the ONE scope resolver.
  // The strip never decides the scope inline; the command layer answers it.
  const selectedMotionKey = physicalActions?.selectedMotionKey.value ?? null;
  const selectedMotionKeyData = selectedMotionKey !== null
    && activeMotionRecord !== null
    && activeMotionRecord.railId === selectedMotionKey.railId
    ? resolveMotionKeyAtFrame(activeMotionRecord, selectedMotionKey.channelId, selectedMotionKey.frame)
    : null;
  const canSetMotionKeyAtCursor = physicalActions?.canSetMotionKeyAtCursor.value ?? false;
  const setMotionKeyAtCursorDisabledReason = physicalActions?.setMotionKeyAtCursorDisabledReason.value ?? null;
  const canRemoveMotionKeyAtCursor = physicalActions?.canRemoveMotionKeyAtCursor.value ?? false;
  const removeMotionKeyAtCursorDisabledReason = physicalActions?.removeMotionKeyAtCursorDisabledReason.value ?? null;
  // The lane's diamond is a toggle: it is available when either the add or the
  // remove command is. Every reason comes from the command layer verbatim.
  const motionLaneDisabledReasons = useMemo<Partial<Record<TimelineMotionLaneControl, string>>>(() => {
    if (canSetMotionKeyAtCursor || canRemoveMotionKeyAtCursor) return {};
    const reason = setMotionKeyAtCursorDisabledReason ?? removeMotionKeyAtCursorDisabledReason;
    return reason === null ? {} : { diamond: reason };
  }, [
    canSetMotionKeyAtCursor,
    canRemoveMotionKeyAtCursor,
    setMotionKeyAtCursorDisabledReason,
    removeMotionKeyAtCursorDisabledReason,
  ]);
  // 261107-pd8: the ACTIVE block's drag ports — ONE construction, gated on the
  // same readiness/mutation lock as every other edit surface. A rejected drop
  // publishes the COMMAND layer's sentence verbatim; this host authors none.
  const motionKeyDragPorts = useMemo<TimelineMotionKeyDragPorts | null>(() => {
    if (physicalActions === undefined || props.ready === false || props.mutationLocked) return null;
    return {
      prepare: (request) => physicalActions.prepareMotionKeyDrag(request),
      commit: (publication) => physicalActions.commitMotionKeyDrag(publication),
      onRejected: (reason) => {
        if (reason === undefined || reason === null) return;
        physicalActions.setApplyStatus?.('error');
        physicalActions.publishStatus?.(reason);
      },
    };
  }, [physicalActions, props.ready, props.mutationLocked]);
  // 261107-mkn: the ACTIVE rail's channel header bundle. It is built from the
  // SAME record/view/local-cursor the lane body consumes, so the header rows
  // and the visible lanes cannot disagree. The two nav intents move here
  // verbatim from the block invocation — the header column becomes their one
  // host while the lane body keeps only cells, curves and keys.
  // 261107 UAT: ONE selected property is the animate-mode state. It is read
  // here (never written in the render body) so the header rows highlight and
  // the canvas gizmo (which reads the same signal) agree.
  const selectedMotionChannel = railMotionSelectedChannel.value;
  const activeMotionHeader: TimelineMotionHeaderGroupProps | null = activeMotionRecord !== null
    && activeMotionLaneCount > 0
    ? {
      channels: activeMotionRecord.channels,
      view: activeMotionView,
      selected: activeRailSetIdentity !== null,
      selectedChannel: selectedMotionChannel,
      cursorFrame: activeMotionLocalCursorFrame,
      disabledReasons: motionLaneDisabledReasons,
      onSelectChannel: (channel) => {
        // 261107 UAT: the rail shows ONE active surface — selecting a property
        // retires Select and the picker instead of lighting a second tool.
        setAquarelleSelectMode(false);
        disarmAquarellePicker();
        toggleRailMotionChannelSelection(channel);
      },
      onMotionCursorStep: (direction, channelId) => {
        void (direction < 0
          ? physicalActions?.stepMotionKeyBackward?.(channelId)
          : physicalActions?.stepMotionKeyForward?.(channelId));
      },
      onToggleMotionKeyAtCursor: (channelId) => {
        const key = resolveMotionKeyAtFrame(
          activeMotionRecord,
          channelId,
          activeMotionLocalCursorFrame,
        );
        void (key === null
          ? physicalActions?.setMotionKeyAtCursor?.(channelId)
          : physicalActions?.removeMotionKeyAtCursor?.(channelId));
      },
    }
    : null;
  const forceSpacingInput = physicalActions?.forceSpacingInput.value ?? '1';
  const forceSpacingAvailable = physicalActions?.canApplyForceSpacing.value ?? false;
  const forceSpacingDisabledReason = physicalActions?.forceSpacingDisabledReason.value ?? null;
  // Set Key Space guarded action (36.15-08): the relocated bottom-row form uses
  // the same guarded-icon contract as the other row actions — no native
  // disabled/title; the submit handler keeps its verbatim mutation-lock guard.
  const canApplyForceSpacingAction = forceSpacingAvailable && props.ready !== false && !props.mutationLocked;
  const forceSpacingActionDisabledReason = canApplyForceSpacingAction
    ? null
    : forceSpacingDisabledReason ?? 'Finish the current key action before using key tools.';
  const scriptStatus = props.rotoScript?.status.value ?? null;
  // 260905-dso: the relocated buffer Apply/Clear availability — mirrors the
  // ScriptsPanel derivation exactly, reading the signals in render the same
  // way the strip already reads physicalActions?.canInsertFrame.value.
  const scriptActionMutationDisabledReason = props.rotoScriptActionMutationDisabledReason?.value ?? null;
  const scriptAvailability = props.rotoScript?.availability.value;
  const canApplyScriptAction = scriptActionMutationDisabledReason === null && (scriptAvailability?.canApply ?? false);
  const applyScriptActionDisabledReason = scriptActionMutationDisabledReason ?? (canApplyScriptAction ? null : (scriptAvailability?.applyDisabledReason ?? null));
  const canClearScriptBuffer = scriptActionMutationDisabledReason === null && (scriptAvailability?.canDiscard ?? false);
  const clearScriptBufferDisabledReason = scriptActionMutationDisabledReason ?? (canClearScriptBuffer ? null : (scriptAvailability?.discardDisabledReason ?? null));
  // 261022-ne3: the cloned Tools-popover Scripts availability — derived from the
  // same controller signals the ScriptsPanel reads, in render only. No state,
  // no effects, no writes.
  const scriptLibraryAvailability = props.rotoScriptLibraryAvailability?.value ?? null;
  // 261022-o2a UAT: Save mirrors the Living Script Copy gate — it greys out
  // until the current real key holds a script in memory (canCopy), and
  // activates as soon as painting leaves strokes there.
  const canSaveScript = scriptActionMutationDisabledReason === null
    && (scriptLibraryAvailability?.canSave ?? false)
    && (scriptAvailability?.canCopy ?? false);
  const saveScriptDisabledReason = scriptActionMutationDisabledReason
    ?? (canSaveScript
      ? null
      : (scriptLibraryAvailability?.saveDisabledReason ?? scriptAvailability?.copyDisabledReason ?? null));
  // The remaining clones mirror PhysicsPaintScriptsPanel's toolbar
  // derivation verbatim (same signals, same fallback copy). 261022-o2a: Create
  // Rail opens the whole-library picker, so it is gated by project-Script
  // availability — never by the sidebar selection or the play controller (the
  // pick itself surfaces the controller's refusal on the error channel).
  const hasProjectScripts = (props.rotoScriptLibraryRows?.value.length ?? 0) > 0;
  // 261022-o2a: Load + Apply no longer needs a sidebar selection — the picker
  // picks the row. Only the library mutation lock and the frame-level
  // replacement reason (busy / generated frame) can disable it.
  const loadAndApplyScriptDisabledReason = scriptActionMutationDisabledReason
    ?? (!hasProjectScripts
      ? 'No project Scripts yet. Save the current frame as a Script first.'
      : (scriptAvailability?.replacementApplyDisabledReason ?? null));
  const canLoadAndApplyScript = loadAndApplyScriptDisabledReason === null;
  const createRailFromScriptDisabledReason = scriptActionMutationDisabledReason
    ?? (hasProjectScripts ? null : 'No project Scripts yet. Save the current frame as a Script first.');
  const canCreateRailFromScript = createRailFromScriptDisabledReason === null;
  const canCopyScriptAction = scriptActionMutationDisabledReason === null && (scriptAvailability?.canCopy ?? false);
  const copyScriptActionDisabledReason = canCopyScriptAction
    ? null
    : (scriptActionMutationDisabledReason ?? (scriptAvailability?.copyDisabledReason ?? null));
  const keyUtilitiesDisabledByBusyState = props.ready === false || Boolean(props.mutationLocked) || Boolean(props.keyActionInFlight) || Boolean(sessionKeyAvailability?.busy) || Boolean(rotoDragPreview?.pending);
  const interpolationControlsDisabled = props.ready === false || Boolean(props.mutationLocked) || Boolean(props.rotoInterpolationPending);
  const canUseSourceRotoKey = isCurrentRealRotoKey && !keyUtilitiesDisabledByBusyState;
  const canInsertRotoKey = physicalActions ? physicalInsertAvailable && props.ready !== false : (sessionKeyAvailability ? (sessionKeyAvailability.canInsert || canUseSourceRotoKey) && props.ready !== false : canUseSourceRotoKey);
  const canDuplicateRotoKey = sessionKeyAvailability ? (sessionKeyAvailability.canDuplicate || canUseSourceRotoKey) && props.ready !== false : canUseSourceRotoKey;
  const canCopyRotoKey = sessionKeyAvailability ? (sessionKeyAvailability.canCopy || canUseSourceRotoKey) && props.ready !== false : canUseSourceRotoKey;
  const canPasteRotoKey = sessionKeyAvailability ? sessionKeyAvailability.canPaste && props.ready !== false : Boolean(props.hasCopiedRotoKey) && !keyUtilitiesDisabledByBusyState;
  const canDeleteRotoKey = physicalActions ? physicalDeleteAvailable && props.ready !== false : (sessionKeyAvailability ? (sessionKeyAvailability.canDelete || canUseSourceRotoKey) && props.ready !== false : canUseSourceRotoKey);
  const canScissorRotoKey = Boolean(physicalActions)
    && physicalScissorAvailable
    && props.ready !== false
    && !keyUtilitiesDisabledByBusyState;
  const scissorRotoKeyDisabledReason = canScissorRotoKey
    ? null
    : physicalScissorDisabledReason ?? 'Scissor is unavailable.';
  const physicalDragAvailable = physicalActions?.canDragKey.value ?? false;
  const rotoDragLocked = keyUtilitiesDisabledByBusyState || !physicalActions || !physicalDragAvailable;
  // Guarded-icon-action availability reasons (D-12): verbatim controller ports
  // via getRotoKeyUtilityDisabledMessage (which defers to physicalActions /
  // sessionKeyAvailability reasons) and scriptAvailability reason ports. The
  // view never shortens, re-derives, or infers these reasons.
  const insertRotoKeyDisabledReason = canInsertRotoKey ? null : getRotoKeyUtilityDisabledMessage('insert');
  const duplicateRotoKeyDisabledReason = canDuplicateRotoKey ? null : getRotoKeyUtilityDisabledMessage('duplicate');
  // + Key availability flows from the physical action bundle's reactive port
  // (launch, pending, current-frame occupancy) plus the shared busy lock; the
  // disabled reason stays verbatim from the controller port (D-12).
  const canAddRotoKey = Boolean(physicalActions) && physicalActions!.canAddEmptyKey.value && props.ready !== false && !keyUtilitiesDisabledByBusyState;
  const addRotoKeyDisabledReason = canAddRotoKey
    ? null
    : keyUtilitiesDisabledByBusyState || props.ready === false
      ? 'Finish the current key action before using key tools.'
      : physicalActions?.addEmptyKeyDisabledReason.value ?? 'Adding a Roto key is unavailable.';
  // + Rail (261022-cfn follow-up): a single-purpose action — create a blank key
  // that deliberately starts a NEW rail on this frame. It shares + Key's base
  // availability and additionally requires an empty current frame (not a
  // generated in-between, not a linked repeat) so it can never silently break
  // an interpolation span. Motion/Static/Reveal still live in the sidebar
  // Scripts tab's Create Rail dialog.
  const currentFrameResolution = visibleFrameResolutions?.get(props.currentFrame) ?? null;
  const isCurrentFrameGenerated = physicalCellByAppFrame.get(props.currentFrame)?.kind === 'generated';
  const isCurrentFrameLinkedRepeat = isLinkedRepeatFrameResolution(currentFrameResolution);
  const canCreateRail = canAddRotoKey && !isCurrentFrameGenerated && !isCurrentFrameLinkedRepeat;
  const railCreateDisabledReason = canCreateRail
    ? null
    : addRotoKeyDisabledReason
      ?? (isCurrentFrameLinkedRepeat
        ? 'The current frame is a linked Rail cycle — move to an empty frame to create a Rail.'
        : isCurrentFrameGenerated
          ? 'The current frame is a generated in-between — move to an empty frame to create a Rail.'
          : 'Creating a Rail is unavailable.');
  const copyRotoKeyDisabledReason = canCopyRotoKey ? null : getRotoKeyUtilityDisabledMessage('copy');
  const pasteRotoKeyDisabledReason = canPasteRotoKey ? null : getRotoKeyUtilityDisabledMessage('paste');
  const deleteRotoKeyDisabledReason = canDeleteRotoKey ? null : getRotoKeyUtilityDisabledMessage('delete');
  // Cut (quick 260731-9l0): enabled only when BOTH copy and delete
  // availability hold; the disabled tooltip shows the underlying copy or
  // delete controller reason verbatim.
  const canCutRotoKey = canCopyRotoKey && canDeleteRotoKey;
  const cutRotoKeyDisabledReason = canCutRotoKey ? null : (copyRotoKeyDisabledReason ?? deleteRotoKeyDisabledReason);
  // Quick 261124-gfy: the Raster|Script toggle governs Duplicate, Copy, Paste
  // and Cut. The strip only mirrors the Studio's session mode — every raster
  // literal above stays byte-identical; script re-points the four clipboard
  // actions at the shipped Living Script seams with no silent raster fallback.
  const isScriptClipboardMode = (props.rotoClipboardMode ?? 'raster') === 'script';
  const clipboardActionLabel = (action: string): string => `${action} ${isScriptClipboardMode ? 'script' : 'key'}`;
  const canCopyRotoAction = isScriptClipboardMode ? canCopyScriptAction : canCopyRotoKey;
  const copyRotoActionDisabledReason = isScriptClipboardMode ? copyScriptActionDisabledReason : copyRotoKeyDisabledReason;
  const canPasteRotoAction = isScriptClipboardMode ? (canApplyScriptAction && Boolean(props.rotoScript?.hasCopiedScript.value)) : canPasteRotoKey;
  const pasteRotoActionDisabledReason = isScriptClipboardMode ? applyScriptActionDisabledReason : pasteRotoKeyDisabledReason;
  const canCutRotoAction = isScriptClipboardMode ? (canCopyScriptAction && canDeleteRotoKey) : canCutRotoKey;
  const cutRotoActionDisabledReason = isScriptClipboardMode ? (canCutRotoAction ? null : (copyScriptActionDisabledReason ?? deleteRotoKeyDisabledReason)) : cutRotoKeyDisabledReason;
  // Select All guarded icon (37-04; D-03): availability flows from the 37-03
  // canSelectAllKeys / selectAllKeysDisabledReason computeds plus the shared
  // busy lock; the disabled reason stays verbatim from the controller port
  // (36.15 D-28 — aria-disabled only, never the native disabled attribute).
  const canSelectAllRotoKeys = (physicalActions?.canSelectAllKeys.value ?? false) && props.ready !== false && !keyUtilitiesDisabledByBusyState;
  const selectAllDisabledReason = canSelectAllRotoKeys
    ? null
    : keyUtilitiesDisabledByBusyState && physicalActions?.canSelectAllKeys.value
      ? ROTO_KEY_BUSY_STATUS_TEMPLATE
      : physicalActions?.selectAllKeysDisabledReason.value ?? 'Select all keys is unavailable.';
  // Directional Push tool (43.5-05): ONE Push tool as a mode toggle — no
  // selection requirement. The anchor is resolved from the rail under the
  // pointer on drag (which selects it and moves its set); the button is enabled
  // whenever editing isn't mutation-locked.
  const pushToolDisabled = keyUtilitiesDisabledByBusyState || !physicalActions;
  const pushToolDisabledReason = pushToolDisabled ? ROTO_KEY_BUSY_STATUS_TEMPLATE : null;
  const pushArmed = isPushToolArmed();
  const pushArmedClass = pushArmed ? ' physics-paint-push-tool-armed' : '';
  // The anchor is resolved per-drag from the rail under the pointer (mode
  // toggle — no selection requirement), so it is set in the pointer-down
  // handler, not at arm time.
  const armedAnchorRef = useRef<{ readonly kind: 'key' | 'loop'; readonly id: string } | null>(null);
  // The anchor to re-arm after a successful push (smoke 3). The push commit's
  // settlement is asynchronous: the parent engine acknowledges the edit and THEN
  // the store re-establishes the anchor KEY selection (clearing the RAIL) and
  // releases the mutation lease — which disarms the tool AFTER the commit
  // continuation has already run. A re-arm watchdog fires on that settlement
  // disarm, re-selects the moved anchor rail, and re-arms once.
  const rearmAnchorRef = useRef<{ readonly kind: 'key' | 'loop'; readonly id: string } | null>(null);
  // Clear the captured anchor whenever the tool is disarmed (Escape, another
  // tool, re-click, lock). With pointer-resolution a selection change no longer
  // invalidates the anchor, so this only clears on an actual disarm.
  useEffect(() => {
    if (!pushArmed) armedAnchorRef.current = null;
  }, [pushArmed]);
  // Re-arm watchdog (smoke 3): the push settlement disarms the tool async (rail
  // selection cleared + mutation lease released). When the tool is found
  // disarmed with a pending re-arm anchor, re-select the moved anchor rail and
  // re-arm once so the tool stays a mode toggle for chained pushes. The ref is
  // cleared on re-arm, so a later Escape / another-tool disarm is not undone.
  const pushArmedNow = isPushToolArmed();
  useEffect(() => {
    const anchor = rearmAnchorRef.current;
    if (anchor === null || pushArmedNow) return;
    rearmAnchorRef.current = null;
    if (anchor.kind === 'key') {
      const segment = keyRailSegments.find((s) => s.firstKeyId === anchor.id);
      if (segment) {
        props.onSelectRotoKeyRail?.({ firstKeyId: segment.firstKeyId, keyIds: segment.keyIds });
        armedAnchorRef.current = { kind: 'key', id: segment.firstKeyId };
      }
    } else {
      armedAnchorRef.current = anchor;
    }
    if (!isPushToolArmed()) togglePushTool();
  }, [pushArmedNow, keyRailSegments]);
  const insertKeyTooltip = useStyledTooltip();
  const addKeyTooltip = useStyledTooltip();
  const railCreateTooltip = useStyledTooltip();
  const duplicateKeyTooltip = useStyledTooltip();
  const copyKeyTooltip = useStyledTooltip();
  const cutKeyTooltip = useStyledTooltip();
  const scissorKeyTooltip = useStyledTooltip();
  const pasteKeyTooltip = useStyledTooltip();
  const deleteKeyTooltip = useStyledTooltip();
  const selectAllTooltip = useStyledTooltip();
  const rasterClipboardModeTooltip = useStyledTooltip();
  const scriptClipboardModeTooltip = useStyledTooltip();
  // 261022-iff IFF-01: the global Solo is a SESSION track focus, not a rail
  // playback filter — a mode toggle enabled whenever the document HAS an
  // active track (and editing isn't mutation-locked). The target is followed
  // from activeTrackId at composite time, so selecting another track while
  // armed moves the focus with no click. Armed state lives in the sibling
  // session-only module; the .value read subscribes this render to arm/disarm.
  const soloArmed = isSoloArmed();
  // 260905-d1w: Solo is now a playback-pill nav-button, so the armed visual is
  // the pill .active treatment (the physics-paint-push-tool-armed class is a
  // compound selector requiring the physics-paint-push-tool-button base class,
  // which a nav-button does not carry) — one armed visual, no new color
  // literals.
  const soloArmedClass = soloArmed ? ' active' : '';
  const soloToolDisabled = keyUtilitiesDisabledByBusyState || !props.activeTrackId;
  const soloToolDisabledReason = soloToolDisabled
    ? keyUtilitiesDisabledByBusyState
      ? ROTO_KEY_BUSY_STATUS_TEMPLATE
      : 'Select a Track to solo.'
    : null;
  const keyIdByAppFrame = useMemo(() => {
    const map = new Map<number, string>();
    for (const record of rotoKeyRecords) {
      // v2.0.1 UAT: a ghost source record must behave as an EMPTY frame on
      // click (navigate / clear selection), never select an invisible key.
      if (ghostSourceKeyIds.has(record.keyId)) continue;
      map.set(record.appFrame, record.keyId);
    }
    return map;
  }, [rotoKeyRecords, ghostSourceKeyIds]);
  // ── 43.5-05 directional Push armed-tool session wiring ─────────────────────
  // The push session is gesture + presentation only; resolver/store/model enter
  // exclusively through the session hook's injected ports (T-43.5-02). Armed
  // state lives in the sibling session-only module (D-19). pushPaintTick
  // re-renders the strip so the hook's internal presentation Signals are read
  // fresh — the hook returns .value reads, and the tick subscribes the
  // component to their changes (CLAUDE.md Preact rule: no useEffect-mirrored
  // state).
  const pushPaintTick = useSignal(0);
  // Blocked-direction verdict while a drag is live (43.5-05 design revision):
  // the dragged direction has zero valid movement (frame-0/capacity flush or
  // straddle) — the guarded tooltip shows for that direction only and the other
  // direction stays available (the tool stays armed).
  const pushDragBlocked = useSignal<{ readonly reason?: string; readonly detail?: string } | null>(null);
  // 43.5-05 Defect 2: the blocked-direction tooltip anchors to the pointer
  // position (viewport coords captured by the hook's onBlocked) — never to an
  // unrelated panel element. A zero-size anchor span is positioned here and the
  // tooltip's layout effect reads its rect.
  const pushBlockedPointer = useSignal<{ readonly x: number; readonly y: number } | null>(null);
  const pushBlockedAnchorRef = useRef<HTMLSpanElement | null>(null);
  const pushSessionRef = useRef<{
    /** Locked by the drag direction on drag start; null until then. */
    direction: PushToolDirection | null;
    anchor: { readonly kind: 'key' | 'loop'; readonly id: string } | null;
    // The moved set's rails, derived for the locked direction in clampDestination
    // from the shared pure derivation (D-17). Ghost paint translates each
    // original interval by the hook's clamped signed delta — the set membership
    // is never re-derived in the view (Pitfall 4).
    movedRails: readonly PushPreviewRail[];
    movedSetBounds: { readonly firstFrame: number; readonly lastEndExclusive: number };
    proposedSignedDelta: number;
    clampFailed: boolean;
  } | null>(null);
  const pushDragApiRef = useRef<PushDragSessionApi<RotoPushPublication> | null>(null);
  // ── 43.5-05 design revision: armed anchor pre-highlight ───────────────────
  // The anchor is the selected Rail (explicit at arm time), so the
  // pre-highlight paints as soon as armed — no per-frame hover resolution. The
  // selected Rail shows the prospective-set treatment; on drag start the
  // direction locks and the per-rail ghosts take over.
  const pushArmedAnchorRail = useMemo<PushPreviewRail | null>(() => {
    if (!pushArmed) return null;
    if (props.selectedRotoKeyRail) {
      const segment = keyRailSegments.find((s) => s.firstKeyId === props.selectedRotoKeyRail!.firstKeyId);
      if (segment) {
        return {
          kind: 'key-rail',
          id: segment.firstKeyId,
          intervalStart: segment.firstKeyFrame,
          intervalEndExclusive: segment.lastKeyFrame + 1,
        };
      }
    }
    if (props.selectedRotoLoopClipIds && props.selectedRotoLoopClipIds.length === 1) {
      const loopId = props.selectedRotoLoopClipIds[0];
      const range = loopResolutionContext?.ranges.find((r) => r.loopId === loopId);
      const clip = props.rotoLoopClips?.find((c) => c.loopId === loopId);
      if (range && clip) {
        return {
          kind: 'group',
          id: loopId,
          intervalStart: range.placementStart,
          intervalEndExclusive: range.effectiveEnd,
          clip,
        };
      }
    }
    return null;
  }, [pushArmed, props.selectedRotoKeyRail, keyRailSegments, props.selectedRotoLoopClipIds, loopResolutionContext, props.rotoLoopClips]);
  const pushDragApi = usePhysicsPaintPushDrag<RotoPushPublication>({
    projectDestination: ({ originClientX, clientX }) => {
      // Raw SIGNED frame delta (positive = right, negative = left). The hook
      // derives the drag direction from the sign and clamps to the locked
      // direction — the resolver clamp consumes frame deltas, never raw CSS
      // pixels (divide by the LIVE pitch and round). Phase 60 (ZOOM-05): the
      // handler peeks the authority so N frames of travel stay N frames at
      // every zoom level, without subscribing the drag to the zoom signal.
      return Math.round((clientX - originClientX) / timelineZoom.metrics.peek().pitch);
    },
    clampDestination: (proposedDeltaFrames, direction) => {
      const session = pushSessionRef.current;
      if (!session || session.anchor === null) return { deltaFrames: 0, blockedEdge: null };
      session.direction = direction;
      // Derive the moved set for the locked drag direction from the shared pure
      // authority (D-17). The anchor is the selected Rail (explicit at arm time).
      const setResult = derivePhysicPaintPushSet({
        ...(session.anchor.kind === 'key' ? { anchorKeyId: session.anchor.id } : { anchorLoopId: session.anchor.id }),
        direction,
        identities: [...rotoKeyRecords]
          .sort((left, right) => left.appFrame - right.appFrame || left.keyId.localeCompare(right.keyId)),
        loopRanges: loopResolutionContext?.ranges ?? [],
        loopClips: props.rotoLoopClips ?? [],
        incomingInterpolationBreakKeyIds,
      });
      if (!setResult.ok || setResult.straddle !== null) {
        session.movedRails = [];
        session.movedSetBounds = { firstFrame: 0, lastEndExclusive: 0 };
        session.clampFailed = true;
        return { deltaFrames: 0, blockedEdge: direction === 'right' ? 'right' : 'left' };
      }
      session.movedRails = setResult.movedRails;
      session.movedSetBounds = setResult.movedSetBounds;
      const outer: 'right' | 'left' = direction;
      const clampResult = clampPhysicPaintPushDestination({
        direction,
        proposedDeltaFrames,
        movedSetBounds: setResult.movedSetBounds,
        leftBoundary: setResult.leftBoundary,
        capacity: frameCells.length,
      });
      session.proposedSignedDelta = proposedDeltaFrames;
      if (!clampResult.ok) {
        // Zero valid movement: forward the PROPOSED (nonzero) delta to prepare
        // so the resolver produces the no-space copy — never the D-15
        // zero-delta no-change copy. preview-is-the-commit (D-14) still holds:
        // the resolver clamp is the single delta authority.
        session.clampFailed = true;
        return { deltaFrames: 0, blockedEdge: outer };
      }
      session.clampFailed = false;
      return {
        deltaFrames: clampResult.deltaFrames,
        blockedEdge: clampResult.deltaFrames === proposedDeltaFrames ? null : outer,
      };
    },
    prepareAtDestination: (clampedDeltaFrames, direction) => {
      const session = pushSessionRef.current;
      if (!session || session.anchor === null) return { ok: false, reason: 'push-unavailable' };
      session.direction = direction;
      const deltaToPrepare = session.clampFailed
        ? Math.abs(session.proposedSignedDelta)
        : Math.abs(clampedDeltaFrames);
      // Release returned to the origin: publish nothing (D-15). The no-op
      // sentinel is filtered by onRejected below and never surfaces as copy.
      if (!session.clampFailed && deltaToPrepare === 0) return { ok: false, reason: PUSH_DROP_NOOP };
      const anchor = session.anchor;
      const descriptor: RotoPushIntentDescriptor = {
        direction,
        deltaFrames: deltaToPrepare,
        ...(anchor.kind === 'key' ? { anchorKeyId: anchor.id } : { anchorLoopId: anchor.id }),
      };
      return physicalActions?.prepareRotoPush(descriptor) ?? { ok: false, reason: 'push-unavailable' };
    },
    onDropCommit: (publication) => {
      // Smoke 3: a successful push must not disarm the tool (chained pushes).
      // The push-commit-in-flight guard exempts the mutation-lock disarm while
      // the physical edit is in flight. On acceptance the settlement (parent
      // acknowledgement) re-establishes the anchor KEY selection (clearing the
      // RAIL) and releases the mutation lease — both disarm the tool async.
      // The re-arm watchdog below re-arms + re-selects the moved anchor rail at
      // that settlement, so the tool stays a mode toggle.
      setPushCommitInFlight(true);
      const anchor = armedAnchorRef.current;
      rearmAnchorRef.current = anchor;
      return (physicalActions?.commitRotoPush(publication) ?? Promise.resolve(false))
        .then((accepted) => {
          setPushCommitInFlight(false);
          if (!accepted) rearmAnchorRef.current = null;
          return accepted;
        })
        .catch((error: unknown) => {
          setPushCommitInFlight(false);
          rearmAnchorRef.current = null;
          throw error;
        });
    },
    onCancel: () => {
      // A cancelled drag (Escape/pointercancel/lostpointercapture) disarms the
      // tool; a rejected drop keeps it armed (UI-SPEC).
      pushDragBlocked.value = null;
      pushBlockedPointer.value = null;
      disarmPushTool();
    },
    onRejected: (reason, detail) => {
      pushDragBlocked.value = null;
      pushBlockedPointer.value = null;
      if (reason === PUSH_DROP_NOOP) return;
      props.onRotoPushDragRejected?.(reason, detail);
    },
    onBlocked: (reason, detail, pointer) => {
      // A zero-delta no-op drop is internal only (D-15): it must never surface
      // as a tooltip or status. Same filter onRejected applies below.
      if (reason === PUSH_DROP_NOOP) {
        pushDragBlocked.value = null;
        pushBlockedPointer.value = null;
        return;
      }
      // Blocked direction while the drag is live: show the guarded tooltip for
      // that direction only, anchored to the pointer (43.5-05 Defect 2). The
      // other direction stays available (tool armed).
      pushDragBlocked.value = { reason, detail };
      pushBlockedPointer.value = pointer ? { x: pointer.clientX, y: pointer.clientY } : null;
      pushPaintTick.value += 1;
    },
    onPreviewChange: (_preview) => {
      // 43.5 WR-01: a valid (non-null) preview means the drag is no longer
      // blocked in the locked direction — clear the stale blocked verdict and
      // pointer anchor so the guarded tooltip / not-allowed cursor do not
      // linger after a blocked drag becomes valid again.
      pushDragBlocked.value = null;
      pushBlockedPointer.value = null;
      pushPaintTick.value += 1;
    },
    clearClickSequence: () => {},
    windowLike: undefined,
  });
  pushDragApiRef.current = pushDragApi;
  // ── 43.6-03 batch rail-set Move session wiring ───────────────────────────
  // The batch session is gesture + presentation only; resolver/store/model
  // enter exclusively through the hook's injected ports (T-43.6-02).
  // railSetPaintTick re-renders the strip so the hook's internal presentation
  // Signals are read fresh (same pattern as pushPaintTick). The clamp port
  // forwards the PROPOSED delta for the no-space case so prepare fails with
  // the resolver's no-space rejection — never the D-13 zero-delta no-change
  // path (UI-SPEC M3: "Release with zero valid movement | rejection").
  const railSetPaintTick = useSignal(0);
  const railSetDragApiRef = useRef<RailSetDragSessionApi | null>(null);
  // 43.6 WR-01: registry of mounted Loop Clip rail click-sequence cancellers.
  // A set-member click arms a 250 ms single-click timer; the batch session's
  // clearClickSequence (called on threshold crossing) must reach every rail's
  // canceller so a click-then-drag cannot collapse or mutate the set mid-drag.
  const railClickSequenceCancellersRef = useRef(new Set<() => void>());
  const railSetDragApi = usePhysicsPaintRailSetDrag<RotoRailSetMovePublication>({
    // Phase 60 (ZOOM-05): the same pointer travel must address the same frame
    // count at every zoom level — divide by the live pitch, peeked at event
    // time so the batch drag never subscribes to the zoom signal.
    projectDelta: ({ originClientX, clientX }) => (
      Math.round((clientX - originClientX) / timelineZoom.metrics.peek().pitch)
    ),
    clampDelta: (proposedDelta) => {
      const members = railSetMoveMembersRef.current;
      if (members.length === 0) return { delta: 0, blockedEdge: null, collidingMemberId: null };
      const result = clampPhysicPaintRailSetMoveDelta({
        members,
        identities: rotoKeyRecords.map((record) => ({ keyId: record.keyId, appFrame: record.appFrame })),
        loopRanges: loopResolutionContext?.ranges ?? [],
        loopClips: props.rotoLoopClips ?? [],
        incomingInterpolationBreakKeyIds,
        proposedDelta,
        capacity: frameCells.length,
      });
      if (!result.ok) {
        // Zero valid movement: forward the PROPOSED (nonzero) delta to prepare
        // so the resolver produces the no-space copy — never the D-13
        // zero-delta no-change path. preview-is-the-commit (D-17) still holds:
        // the resolver clamp is the single delta authority.
        return {
          delta: proposedDelta,
          blockedEdge: proposedDelta > 0 ? 'right' : 'left',
          collidingMemberId: null,
        };
      }
      return {
        delta: result.delta,
        // The resolver reports the blocked edge even when unclamped; the strip
        // normalizes to null so the bar paints only on an actual clamp.
        blockedEdge: result.delta === proposedDelta ? null : result.blockedEdge,
        collidingMemberId: result.delta === proposedDelta ? null : result.collidingMemberId,
      };
    },
    prepareAtDelta: (delta) => {
      if (keyUtilitiesDisabledByBusyState) return { ok: false, reason: ROTO_KEY_BUSY_STATUS_TEMPLATE };
      const members = railSetMoveMembersRef.current;
      if (members.length === 0) return { ok: false, reason: 'Rail set move unavailable.' };
      return physicalActions?.prepareRailSetMove({ members, delta })
        ?? { ok: false, reason: 'Rail set move unavailable.' };
    },
    onDropCommit: (publication) => (
      physicalActions?.commitRailSetMove(publication) ?? Promise.resolve(false)
    ),
    onCancel: () => {},
    onRejected: (reason, detail) => {
      props.onRotoRailSetMoveRejected?.(reason, detail);
    },
    onPreviewChange: () => {
      railSetPaintTick.value += 1;
    },
    clearClickSequence: () => {
      for (const cancel of railClickSequenceCancellersRef.current) cancel();
    },
    windowLike: undefined,
  });
  railSetDragApiRef.current = railSetDragApi;
  // ── 47-05 (TML-05, D-15/D-16/D-18): the cross-track drag gesture ──────────
  // Every draggable (real keys, Key Rails, Loop Clip Rails, rail-set members)
  // can cross track rows with NO modifier key. The gesture is a passive rows
  // observer: while the pointer stays on the source row it does nothing (the
  // same-row drag owns the interaction — plain-drag preservation, D-16), and
  // it takes pointer capture on the rows-region the first time the pointer
  // crosses a row boundary — the same-row drag's source element loses capture
  // and cancels non-committing, so no same-row drag can commit to a target on
  // another row. The header reorder grab lives OUTSIDE the rows-region (the
  // pinned header column), so a grab-drag never reaches onPointerDown (D-18).
  const collectRailSetMembers = useCallback((): string[] => {
    const keys: string[] = [];
    for (const member of railSetMoveMembers) {
      if (member.kind === 'key-rail') {
        const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === member.firstKeyId);
        if (segment) keys.push(...segment.keyIds);
      } else {
        const range = loopResolutionContext?.ranges.find((candidate) => candidate.loopId === member.loopId);
        if (range) keys.push(...range.sourceKeyIds);
      }
    }
    return keys;
  }, [railSetMoveMembers, keyRailSegments, loopResolutionContext]);
  // Source resolution authority: the pressed element's data attributes map to
  // the dragged items' keyIds (D-17 — membership is never re-derived in the
  // view). A real key cell carries its identity directly; rails carry only
  // their first frame, so the strip resolves the segment/range the rail
  // belongs to. A rail-set move member hands the WHOLE explicit set over —
  // the same D-17 list the resolver validates.
  const resolveCrossTrackDragSource = useCallback((event: PointerEvent): CrossTrackDragSource | null => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return null;
    const rowElement = target.closest<HTMLElement>('[data-track-id]');
    const fromTrackId = rowElement?.dataset.trackId;
    if (!fromTrackId) return null;
    const keyCell = target.closest<HTMLElement>('[data-roto-key-id]');
    const keyId = keyCell?.dataset.rotoKeyId;
    // studio-realm-divergence: a grab inside a read-only row is a row source —
    // this hook owns the within-row slide as well as the cross-row move (the
    // row has no same-row drag of its own). The active lane (`.physics-paint-lane`)
    // keeps its own same-row drags.
    const rowSource = target.closest('.physics-paint-track-row') !== null;
    // studio-realm-divergence: a single-key grab COPIES across tracks (the key
    // is duplicated onto the destination, the origin rail stays intact); a
    // whole-rail grab MOVES (the rail leaves the source).
    if (keyId) return { fromTrackId, keyIds: [keyId], rowSource, mode: 'copy' };
    const rail = target.closest<HTMLElement>('[data-rail-first-frame]');
    if (!rail) return null;
    const firstFrame = Number(rail.dataset.railFirstFrame);
    if (!Number.isInteger(firstFrame)) return null;
    // studio-realm-divergence: a NON-active row's rail carries its full key
    // identity on the DOM (the row derives its own segments). The active
    // lane's rails carry only the first frame and resolve against the lane's
    // segments below. A press on a read-only row must resolve WITHOUT
    // activating the source track first — the whole point of the grab.
    const rowKeyIds = rail.dataset.railKeyIds;
    if (rowKeyIds !== undefined) {
      const keyIds = rowKeyIds.split(',').filter(Boolean);
      if (keyIds.length === 0) return null;
      return { fromTrackId, keyIds, rowSource: true, mode: 'move' };
    }
    if (rail.classList.contains('physics-paint-loop-clip-rail-target')) {
      const range = loopResolutionContext?.ranges.find((candidate) => candidate.placementStart === firstFrame);
      if (!range) return null;
      if (railSetMoveMemberLoopIds.includes(range.loopId)) {
        return { fromTrackId, keyIds: collectRailSetMembers(), mode: 'move' };
      }
      return { fromTrackId, keyIds: range.sourceKeyIds, mode: 'move' };
    }
    if (rail.classList.contains('physics-paint-key-rail-target')) {
      const segment = keyRailSegments.find((candidate) => candidate.firstKeyFrame === firstFrame);
      if (!segment) return null;
      if (railSetMoveMemberKeyRailIds.includes(segment.firstKeyId)) {
        return { fromTrackId, keyIds: collectRailSetMembers(), mode: 'move' };
      }
      return { fromTrackId, keyIds: segment.keyIds, mode: 'move' };
    }
    return null;
  }, [keyRailSegments, loopResolutionContext, railSetMoveMemberKeyRailIds, railSetMoveMemberLoopIds, collectRailSetMembers]);
  const crossTrackDrag = usePhysicsPaintCrossTrackDrag({
    // The hook falls back to the real window; node-env contract tests render
    // the strip without a global window (same pattern as the other drags).
    windowLike: undefined,
    // Paint-track rows only — the Bg row is never a move destination (the
    // store owns the fail-closed 'track-missing' contract for it).
    getRowBounds: () => {
      const region = rowsRegionRef.current;
      if (!region || !props.tracks || !props.activeTrackId) return [];
      const bounds: CrossTrackRowBounds[] = [];
      for (const track of props.tracks) {
        const row = region.querySelector<HTMLElement>(`[data-track-id="${track.id}"]`);
        if (!row) continue;
        const rect = row.getBoundingClientRect();
        bounds.push({ trackId: track.id, top: rect.top, bottom: rect.bottom });
      }
      return bounds;
    },
    getCaptureElement: () => rowsRegionRef.current,
    getContentLeft: () => timelineScrollRef.current?.getBoundingClientRect().left ?? 0,
    getScrollLeft: () => timelineScrollRef.current?.scrollLeft ?? 0,
    // Phase 60 (ZOOM-05, RESEARCH Pitfall 6): pass the ALREADY-scaled pitch as
    // `framePitch` and leave the hook's optional `zoom` undefined (defaults to
    // 1), so the pitch is applied exactly once — never pitch².
    framePitch: timelineZoom.metrics.peek().pitch,
    // The rows only render with a layer, so an empty fallback never commits
    // (a session cannot start without a resolved row element).
    layerId: props.layerId ?? '',
    // The single commit path (D-17): moveTrackItems owns copy-paste-delete —
    // the hook only captures the destination and calls the store (D-09). The
    // closure binds the store method (it uses `this`). A committed move also
    // activates the destination track (47 close-out UAT) through the same
    // onSelectTrack route a row click uses — the drop lands where the user
    // is looking, with the canvas and lane following the new active track.
    moveTrackItems: async (layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource) => {
      const result = physicPaintStore.moveTrackItems(layerId, fromTrackId, toTrackId, keys, destinationAppFrame, removeFromSource);
      if (!result.ok) return result;
      // 59-20 (CR-02): a two-sided merge reports what it dropped. This direct
      // store write creates no undo-ledger entry, so the notice must not promise
      // a restore — publish the report as non-undoable. A move that merged
      // nothing clears any stale row instead of leaving an unrelated one up.
      if (result.mergedDrop) {
        publishRailMotionMergeNotice(result.mergedDrop, { undoable: false });
      } else {
        dismissRailMotionMergeNotice();
      }
      props.onSelectTrack?.(toTrackId);
      // Ship the two mutated tracks to the main window before the gesture
      // returns (studio-realm-divergence). The parent's apply path awaits the
      // queued mirror, so a physical edit right after this resolves against
      // the post-move records.
      await props.publishDocumentSync?.();
      return result;
    },
    publishStatus: (message) => props.rotoPhysicalActions?.publishStatus?.(message),
    setApplyStatus: (status) => props.rotoPhysicalActions?.setApplyStatus?.(status),
    resolveSource: resolveCrossTrackDragSource,
  });
  // 49-05 Task 2 (S4): the fixed Background row's clip rails ────────────────
  // The row-local drag hook adapts the Phase 43 machinery to the single fixed
  // Bg row (row-fixed law, Phase 47 D-15): the gesture never leaves the row,
  // never enters the cross-track machinery, and never mutates the document
  // before release (release-time commit only). The resolver is the ONLY extent
  // authority — the strip derives the background resolution context once per
  // background record identity and the hook reads facts through the injected
  // ports (capsule-never-math, Pitfall 10/m2).
  const backgroundResolutionContext = useMemo(() => {
    if (!props.background) return null;
    try {
      return deriveEfxPaintBackgroundResolution(props.background, frameCells.length);
    } catch {
      // Fails closed (mirrors the store's collision verdict): a malformed
      // background never crashes the strip — the row renders skeleton cells.
      return null;
    }
  }, [props.background, frameCells.length]);
  // The current drag source, captured at pointer-down and consumed by the
  // clamp/prepare ports (the hook's prepareAtDestination receives only the
  // destination — the strip owns the clip identity).
  const backgroundDragSourceRef = useRef<{ clipId: string; startFrame: number } | null>(null);
  // Subscribes the strip to the hook's ghost/preview signal changes (the hook
  // bumps onPreviewChange on every live preview update).
  const backgroundClipPaintTick = useSignal(0);
  const backgroundClipDrag = usePhysicsPaintBackgroundClipDrag({
    windowLike: undefined,
    resolveSource: (event) => {
      const target = event.currentTarget as HTMLElement | null;
      const rail = target?.closest?.('[data-bg-clip-id]') as HTMLElement | null;
      if (!rail) return null;
      const clipId = rail.dataset.bgClipId;
      const startFrame = Number(rail.dataset.bgClipStart);
      if (!clipId || !Number.isInteger(startFrame)) return null;
      const source = { clipId, startFrame };
      backgroundDragSourceRef.current = source;
      return source;
    },
    // Row-fixed projection: horizontal pointer geometry only — vertical
    // movement can never influence the landing frame (row-fixed law). Returns
    // the DELTA in frames (current − grab), so the ghost starts at the rail's
    // CURRENT position on pointerdown (delta 0) and moves by the cursor delta —
    // the grab offset is never baked into the preview (49-06 UAT round 8: the
    // ghost used to jump 3-4 frames right before the mouse moved).
    projectDestination: ({ originClientX, clientX }) => {
      const contentLeft = timelineScrollRef.current?.getBoundingClientRect().left ?? 0;
      const scrollLeft = timelineScrollRef.current?.scrollLeft ?? 0;
      // Phase 60 (ZOOM-05): both ends of the pointer travel map through the
      // live pitch, so the delta stays in frames at any zoom.
      const pitch = timelineZoom.metrics.peek().pitch;
      const originFrame = Math.round((originClientX - contentLeft + scrollLeft) / pitch);
      const currentFrame = Math.round((clientX - contentLeft + scrollLeft) / pitch);
      return currentFrame - originFrame;
    },
    clampDestination: (proposedDelta) => {
      const source = backgroundDragSourceRef.current;
      const range = source && backgroundResolutionContext
        ? backgroundResolutionContext.ranges.find((candidate) => candidate.loopId === source.clipId)
        : null;
      // The ghost width mirrors the clip's CURRENT effective extent (a resolver
      // fact) — never recomputed loop math (capsule-never-math).
      const durationFrames = range ? Math.max(1, range.effectiveEnd - range.phaseOrigin) : 1;
      const startFrame = source?.startFrame ?? 0;
      const requested = startFrame + proposedDelta;
      const destination = Math.max(0, Math.min(frameCells.length - 1, requested));
      // Phase 60 (ZOOM-05): the ghost geometry rides the live pitch peeked at
      // event time; the one-cell floor is the live pitch too (D-12/D-13), so a
      // one-frame clip stays visible at every zoom.
      const pitch = timelineZoom.metrics.peek().pitch;
      return {
        destination,
        left: destination * pitch,
        width: Math.max(pitch, durationFrames * pitch),
        blockedEdge: destination === requested
          ? null
          : requested > destination ? 'right' : 'left',
      };
    },
    prepareAtDestination: (destination) => {
      const source = backgroundDragSourceRef.current;
      if (!source) return { ok: false, reason: 'clip-not-found' };
      return { ok: true, publication: Object.freeze({ clipId: source.clipId, landingFrame: destination }) };
    },
    // The single commit path (D-05): moveBackgroundClip owns the collision
    // verdict — the hook never computes move semantics.
    onDropCommit: (publication) => {
      if (!props.layerId) return { ok: false, reason: 'clip-not-found' };
      return moveBackgroundClip(props.layerId, publication.clipId, publication.landingFrame);
    },
    // D-04 symmetric law: the drag rejection surfaces the locked drag copy
    // through the same capsule the import path uses.
    onRejected: (reason) => {
      if (reason === 'start-collision') {
        props.rotoPhysicalActions?.setApplyStatus?.('error');
        props.rotoPhysicalActions?.publishStatus?.("Couldn't move the clip here. The landing frame is inside an existing clip. Nothing changed.");
      }
    },
    onPreviewChange: () => { backgroundClipPaintTick.value += 1; },
    clearClickSequence: () => {},
    onCancel: () => { backgroundDragSourceRef.current = null; },
  });
  // 49-06 (UAT round 2): the Bg clip RESIZE gesture — the FIRST and LAST cells
  // of each clip carry resize handles. The start edge commits through
  // resizeBackgroundClip (new start + the repeat that keeps the END fixed);
  // the end edge commits through setBackgroundClipRepeat with the repeat that
  // makes the requested end reach the dragged frame (the resolver's cycle
  // length is the only math — capsule-never-math).
  const backgroundResizeSourceRef = useRef<{
    clipId: string; edge: 'start' | 'end'; startFrame: number; endFrame: number; cycleLength: number;
  } | null>(null);
  const backgroundClipResize = usePhysicsPaintBackgroundClipResize({
    windowLike: undefined,
    resolveSource: (event) => {
      const target = event.currentTarget as HTMLElement | null;
      const cell = target?.closest?.('[data-bg-clip-id]') as HTMLElement | null;
      if (!cell) return null;
      const clipId = cell.dataset.bgClipId;
      const edge = cell.dataset.bgClipEdge;
      const startFrame = Number(cell.dataset.bgClipStart);
      if (!clipId || (edge !== 'start' && edge !== 'end') || !Number.isInteger(startFrame)) return null;
      const range = backgroundResolutionContext?.ranges.find((candidate) => candidate.loopId === clipId);
      if (!range) return null;
      const source: BackgroundClipResizeSource = {
        clipId,
        edge,
        startFrame,
        endFrame: range.effectiveEnd,
        cycleLength: Math.max(1, range.cycleLength),
      };
      backgroundResizeSourceRef.current = source;
      return source;
    },
    projectFrame: ({ clientX }) => {
      const contentLeft = timelineScrollRef.current?.getBoundingClientRect().left ?? 0;
      const scrollLeft = timelineScrollRef.current?.scrollLeft ?? 0;
      // Phase 60 (ZOOM-05): the resize handle lands on the frame under the
      // pointer at the live pitch.
      return Math.round((clientX - contentLeft + scrollLeft) / timelineZoom.metrics.peek().pitch);
    },
    clampFrame: (proposedFrame) => {
      const source = backgroundResizeSourceRef.current;
      if (!source) return { frame: proposedFrame, left: 0, width: 0, blockedEdge: null };
      // Phase 60 (ZOOM-05): both ghost branches size from the live pitch
      // peeked at event time, with a one-cell live-pitch floor (D-12/D-13).
      const pitch = timelineZoom.metrics.peek().pitch;
      if (source.edge === 'start') {
        const frame = Math.max(0, Math.min(source.endFrame - 1, proposedFrame));
        return {
          frame,
          left: frame * pitch,
          width: Math.max(pitch, (source.endFrame - frame) * pitch),
          blockedEdge: frame === proposedFrame ? null : (proposedFrame > frame ? 'right' : 'left'),
        };
      }
      const frame = Math.max(source.startFrame + 1, Math.min(frameCells.length, proposedFrame));
      return {
        frame,
        left: source.startFrame * pitch,
        width: Math.max(pitch, (frame - source.startFrame) * pitch),
        blockedEdge: frame === proposedFrame ? null : (proposedFrame > frame ? 'right' : 'left'),
      };
    },
    prepareAtFrame: (frame) => {
      const source = backgroundResizeSourceRef.current;
      if (!source) return { ok: false, reason: 'clip-not-found' };
      return { ok: true, publication: Object.freeze({ clipId: source.clipId, edge: source.edge, frame }) };
    },
    onDropCommit: (publication) => {
      if (!props.layerId) return { ok: false, reason: 'clip-not-found' };
      const source = backgroundResizeSourceRef.current;
      if (!source) return { ok: false, reason: 'clip-not-found' };
      if (publication.edge === 'start') {
        // 49-06 (UAT round 3): the START edge keeps the clip's END fixed — the
        // new start moves AND the repeat shrinks so the effective end stays at
        // the dragged-from frame. A plain moveBackgroundClip would shift the
        // whole clip (the "left frame drags the whole rail" symptom). The repeat
        // derives from the resolver's cycle length (capsule-never-math).
        const newDuration = Math.max(1, source.endFrame - publication.frame);
        const count = Math.max(1, Math.ceil(newDuration / source.cycleLength));
        return resizeBackgroundClip(props.layerId, publication.clipId, publication.frame, { mode: 'finite', count });
      }
      const duration = Math.max(1, publication.frame - source.startFrame);
      const count = Math.max(1, Math.ceil(duration / source.cycleLength));
      return setBackgroundClipRepeat(props.layerId, publication.clipId, { mode: 'finite', count });
    },
    onRejected: (reason) => {
      if (reason === 'start-collision') {
        props.rotoPhysicalActions?.setApplyStatus?.('error');
        props.rotoPhysicalActions?.publishStatus?.("Couldn't resize the clip here. The frame is inside an existing clip. Nothing changed.");
      }
    },
    onGhostChange: () => { backgroundClipPaintTick.value += 1; },
    clearClickSequence: () => {},
    onCancel: () => { backgroundResizeSourceRef.current = null; },
  });
  // Read the tick so the strip re-renders on live ghost/preview updates.
  backgroundClipPaintTick.value;
  // 260827-s52 Task 1 (NLE ruler seek): a pointer-down on the time ruler seeks
  // the playhead through the SAME cursor-only navigation port the armed-Push
  // click uses (handleLanePushClickCapture) — never selection, never the active
  // track. Past the 4px threshold the hook rAF-throttles scrub seeks to at most
  // one navigation call per animation frame (the Studio render path is already
  // rAF-batched, so flushLivePixels never runs per pointer event).
  const rulerScrub = usePhysicsPaintRulerScrub({
    frameCount: () => frameCells.length,
    // Phase 60 (ZOOM-05): the scrub maps clientX through the live pitch, so the
    // same pointer x seeks the same frame at every zoom level.
    cellWidthPx: timelineZoom.metrics.peek().pitch,
    onSeek: (frame) => props.onNavigateToSyncedFrame?.(frame),
    onScrubStart: () => props.onScrubStart?.(),
    onScrubEnd: (frame) => props.onScrubEnd?.(frame),
    // UAT round 3: the playhead's scrub handle drives the SAME session but
    // maps clientX through the ruler's rect (the handle lives on the playhead
    // bar, outside the ruler).
    getRulerElement: () => soundRulerElRef.current,
  });
  /* ---- 52.5-01b Task 3 (D-08/D-09, UI-SPEC gesture truth table, T-52.5-13)
     One gesture session for the stain body, the trim-bar middle and the two
     trim end zones. Identity is decided at pointer-down and NEVER switches
     mid-gesture:
     - stain press bubbles to the ruler (seek-on-press = the one seek a
       sub-threshold click gets); once the 4px arm threshold is crossed the
       moves stop propagation so the ruler scrub session starves — ONE
       gesture drives the playhead feed + throttled peek.
     - trim end zones stop propagation at pointer-down (the bar NEVER seeks)
       and arm at 2px; trim sessions own their begin/end idle pair.
     - sub-threshold release: exactly one seek (the press), no settle.
     - armed release: commit through the member setter + full scrub settle;
       a rejected/no-op clamp restores the prior accepted span in the DOM.
     Live preview mutates the two layer elements directly (no per-move
     strip re-render — efx-preact-reactivity rule 5). ---- */
  const soundRulerElRef = useRef<HTMLDivElement>(null);
  /* 261008-ig1 Task 2: per-clip DOM handles — one record per clip id, created
     on first sight (idempotent during render; the child ref callbacks fill
     the fields at mount). The gesture preview mutates ONLY the gesture's
     clip record — no per-move strip re-render (efx-preact-reactivity rule 5). */
  const soundClipElsRef = useRef(new Map<string, SoundClipDomEls>());
  const soundGestureRef = useRef<SoundBandGestureSession | null>(null);
  const soundBandParentEnd = (): number => props.rotoParentEndExclusive ?? frameCells.length;
  const ensureSoundClipEls = (clipId: string): SoundClipDomEls => {
    const existing = soundClipElsRef.current.get(clipId);
    if (existing) return existing;
    const fresh: SoundClipDomEls = { stain: null, wave: null, overlay: null, edgeStart: null, edgeEnd: null };
    soundClipElsRef.current.set(clipId, fresh);
    return fresh;
  };
  const applySoundBandPreview = (clipId: string, next: SoundBandValues): void => {
    const els = soundClipElsRef.current.get(clipId);
    if (!els) return;
    const pitch = timelineZoom.metrics.peek().pitch;
    const leftPx = soundStainLeftPx(next.startFrame, pitch);
    const widthPx = soundStainWidthPx(next.inFrame, next.outFrame, pitch);
    const inPx = next.inFrame * pitch;
    const left = `${leftPx}px`;
    const width = `${widthPx}px`;
    const stain = els.stain;
    if (stain) {
      stain.style.left = left;
      stain.style.width = width;
    }
    // Live trim preview (UAT round 4): window the SOURCE-space waveform to the
    // next [in, out] so the drag visibly cuts the clip instead of sliding it.
    const wave = els.wave;
    if (wave) {
      wave.setAttribute('viewBox', `${inPx} 0 ${widthPx} ${SOUND_BAND_HEIGHT_PX}`);
      wave.setAttribute('width', width);
    }
    const overlay = els.overlay;
    if (overlay) overlay.setAttribute('transform', `translate(${inPx}, 0)`);
    const edgeStart = els.edgeStart;
    if (edgeStart) edgeStart.style.left = left;
    const edgeEnd = els.edgeEnd;
    if (edgeEnd) edgeEnd.style.left = `${leftPx + Math.max(0, widthPx - 5)}px`;
  };
  const startSoundBandGesture = (
    kind: SoundBandGestureSession['kind'],
    event: PointerEvent,
    clip: DocumentSoundClip,
  ): void => {
    // The clip and its handles are NEVER scrub targets (UAT round 3): the
    // press is stopped before anything and this gesture owns the idle pairing.
    beginInteraction(event.pointerId);
    const origin: SoundBandValues = {
      startFrame: clip.startFrame,
      inFrame: clip.inFrame,
      outFrame: clip.outFrame,
    };
    const session: SoundBandGestureSession = {
      kind,
      clipId: clip.id,
      pointerId: event.pointerId,
      originX: event.clientX,
      origin,
      armed: false,
      next: origin,
      removeWindowListeners: () => {},
    };
    // Capture-phase window listeners: element-level listeners would never see
    // the moves once the ruler captures the pointer, so the session listens at
    // the window in the capture phase and owns the drag outright.
    const onMove = handleSoundGesturePointerMove;
    const onUp = handleSoundGesturePointerUp;
    const onCancel = handleSoundGesturePointerCancel;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    session.removeWindowListeners = () => {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
    };
    soundGestureRef.current = session;
  };
  const handleSoundGesturePointerMove = (event: PointerEvent): void => {
    const session = soundGestureRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    markInteractionActive();
    const dx = event.clientX - session.originX;
    // 261008-ig1 Task 3: a duplicate session repositions exactly like a stain
    // (same 4px arm, same reposition clamp) — only its settle intent differs.
    const isReposition = session.kind === 'stain' || session.kind === 'duplicate';
    const armPx = isReposition ? SOUND_STAIN_ARM_PX : SOUND_TRIM_ARM_PX;
    if (!session.armed) {
      if (Math.abs(dx) <= armPx) return;
      session.armed = true;
    }
    event.stopPropagation();
    // Phase 60 (ZOOM-05): the sound gesture's frame delta divides by the live
    // pitch too — a 36px drag is two frames at 1x and one frame at 2x.
    const delta = Math.round(dx / timelineZoom.metrics.peek().pitch);
    if (isReposition) {
      // UAT round 5: the reposition bound is the START (the body may overhang
      // the parent end) — a full-width clip used to be pinned at frame 0.
      const nextStart = clampSoundRepositionStart(session.origin.startFrame, delta, soundBandParentEnd());
      session.next = { ...session.origin, startFrame: nextStart };
    } else if (session.kind === 'trim-start') {
      session.next = {
        ...session.origin,
        ...applyTrimStartSound(session.origin.startFrame, session.origin.inFrame, session.origin.outFrame, delta, soundBandParentEnd()),
      };
    } else {
      session.next = {
        ...session.origin,
        ...applyTrimEndSound(session.origin.startFrame, session.origin.inFrame, session.origin.outFrame, delta, soundBandParentEnd()),
      };
    }
    // Task 3: a duplicate drags the GHOST (the original stain stays put);
    // move/trim keep previewing their own clip record.
    applySoundBandPreview(
      session.kind === 'duplicate' ? SOUND_DUPLICATE_PREVIEW_ELS_KEY : session.clipId,
      session.next,
    );
    // UAT round 3: a clip drag NEVER scrubs — no playhead navigation, no audio
    // peek. The playhead handle and the ruler own every seek.
  };
  const handleSoundGesturePointerUp = (event: PointerEvent): void => {
    const session = soundGestureRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    session.removeWindowListeners();
    soundGestureRef.current = null;
    endInteraction(session.pointerId);
    // Task 3: retract the ghost in BOTH release paths (armed or sub-threshold)
    // — the committed clone renders from the store, the original never moved.
    if (session.kind === 'duplicate') soundDuplicatePreview.value = null;
    if (!session.armed) {
      // Sub-threshold release: the press only selected the clip — no commit,
      // no settle (the truth-table "tap" row).
      return;
    }
    // Settle-on-release only: NO store write happens during the drag (the
    // gesture identity stamped at pointer-down rides the patch — D-02/D-03).
    const committed = props.onDocumentSoundSettle?.({ clipId: session.clipId, kind: session.kind, ...session.next }) ?? false;
    if (session.kind === 'duplicate') return;
    // Canonical geometry in the DOM either way: committed values match the
    // coming re-render, rejected clamps restore the prior accepted span (E4).
    applySoundBandPreview(session.clipId, committed ? session.next : session.origin);
  };
  const handleSoundGesturePointerCancel = (event: PointerEvent): void => {
    const session = soundGestureRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    session.removeWindowListeners();
    soundGestureRef.current = null;
    endInteraction(session.pointerId);
    if (session.kind === 'duplicate') {
      // Ghost retracts — nothing on the original to restore.
      soundDuplicatePreview.value = null;
      return;
    }
    applySoundBandPreview(session.clipId, session.origin);
  };
  const handleSoundStainPointerDown = (event: PointerEvent, clip: DocumentSoundClip): void => {
    if (!event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (soundGestureRef.current) return;
    // UAT round 3: the clip is a selection/drag target, NEVER a scrub target —
    // the press stops here so the ruler seek never sees it.
    event.stopPropagation();
    // 261008-ig1 Task 2: press = select THAT clip (handler-written, never a
    // render-body write; the narrow reads live in the per-clip children).
    soundSelection.value = clip.id;
    // 261008-ig1 Task 3 (D-03): BARE alt duplicates. The meta/ctrl/shift
    // exclusions above run FIRST, so cmd/ctrl/shift+alt can never clone; the
    // gesture kind is stamped HERE and never re-decided mid-move.
    if (event.altKey) {
      soundDuplicatePreview.value = clip;
      startSoundBandGesture('duplicate', event, clip);
      return;
    }
    startSoundBandGesture('stain', event, clip);
  };
  const handleSoundStainDblClick = (event: MouseEvent, clip: DocumentSoundClip): void => {
    // UAT round 6 / 261008-ig1: double-clicking the clip opens THAT clip's
    // modal through the clip port (never the header launcher port).
    event.stopPropagation();
    props.onDocumentSoundDblClick?.(clip.id);
  };
  const handleSoundTrimZonePointerDown = (
    event: PointerEvent,
    kind: Extract<SoundBandGestureSession['kind'], 'trim-start' | 'trim-end'>,
    clip: DocumentSoundClip,
  ): void => {
    // Trim handles never seek either — the press is stopped before any guard.
    event.stopPropagation();
    if (!event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (soundGestureRef.current) return;
    soundSelection.value = clip.id;
    // 261008-ig1 Task 3 truth-table row: trim gains NO alt branch — a trim
    // handle always trims, whatever modifiers are held (no duplicate from a
    // trim). Gesture kind stays the `kind` stamped by the handle itself.
    startSoundBandGesture(kind, event, clip);
  };
  // 43.5-05 Task 2 drag preview reads (T5/T6) ─────────────────────────────
  // The hook's ghost/preview Signals are read fresh on every render; the
  // pushPaintTick signal (bumped in onPreviewChange) subscribes the component
  // to their changes. Ghost destination is NEVER recomputed here — the hook's
  // clamped signed delta is the single authority (D-14, preview-is-the-commit).
  const pushDragGhost = pushDragApiRef.current?.ghost ?? PUSH_GHOST_INACTIVE;
  const pushDragPreview = pushDragApiRef.current?.preview ?? null;
  // Gap preview (T5): the retained publication's opened-gap interval previews
  // as ordinary roto-fill-empty cells, byte-identical to the 43.2/43.3/43.4 gap
  // treatment. Class application only — no new DOM nodes.
  const pushGapPreviewAppFrames = useMemo(() => {
    const preview = pushDragApiRef.current?.preview ?? null;
    if (preview === null || preview.publication.gapInterval === null) return EMPTY_PUSH_GAP_PREVIEW_FRAMES;
    const frames = new Set<number>();
    for (let frame = preview.publication.gapInterval.firstFrame; frame <= preview.publication.gapInterval.lastFrame; frame += 1) {
      frames.add(frame);
    }
    return frames;
  }, [pushPaintTick.value]);
  // Live drag readout (T6): the single product-reason mapper owns the string
  // (D-15) — no copy literal duplicated in the strip. Published to the status
  // capsule ONLY during the drag (ghost.active); hover produces no status-line
  // change (D-13).
  const pushDragFeedback = pushDragGhost.active && pushDragPreview !== null
    ? mapRotoPushProductReason({
        kind: 'live',
        direction: pushDragPreview.publication.intent.direction,
        signedDeltaFrames: pushDragPreview.publication.clampedDeltaFrames,
        beforeRange: pushDragPreview.publication.beforeRange,
        afterRange: pushDragPreview.publication.afterRange,
        gapInterval: pushDragPreview.publication.gapInterval,
      })
    : null;
  // ── 43.6-03 Task 2 drag preview reads ────────────────────────────────────
  // The hook's set-level preview is read fresh on every render; railSetPaintTick
  // (bumped in onPreviewChange) subscribes the component to its changes.
  // Per-member ghost geometry is derived here from the member intervals + the
  // hook's clamped delta — the hook owns the set-level result only (D-09).
  const railSetDragPreview = railSetDragApiRef.current?.preview ?? null;
  // Per-member ghost geometry (UI-SPEC M3): every set member ghosts at the
  // clamped destination with its exact geometry, in its kind base color at
  // 55% opacity. Derived from the same canonical segments/ranges the rails
  // paint — never re-derived membership (D-17).
  const railSetMoveGhostRails = useMemo(() => {
    const rails: {
      readonly id: string;
      readonly kind: 'key-rail' | 'loop';
      readonly mode: 'motion' | 'static' | 'progressive' | null;
      readonly railKind: RotoRailKind | null;
      readonly intervalStart: number;
      readonly intervalEndExclusive: number;
    }[] = [];
    for (const member of railSetMoveMembers) {
      if (member.kind === 'key-rail') {
        const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === member.firstKeyId);
        if (segment === undefined) continue;
        rails.push({
          id: segment.firstKeyId,
          kind: 'key-rail',
          mode: null,
          railKind: null,
          intervalStart: segment.firstKeyFrame,
          intervalEndExclusive: segment.lastKeyFrame + 1,
        });
      } else {
        const range = loopResolutionContext?.ranges.find((candidate) => candidate.loopId === member.loopId);
        if (range === undefined) continue;
        const clip = props.rotoLoopClips?.find((candidate) => candidate.loopId === member.loopId);
        rails.push({
          id: member.loopId,
          kind: 'loop',
          mode: clip?.mode ?? 'motion',
          // 261031-vbo (Quick C1): a merged Standard Rail keeps `mode`; the
          // classification is what paints its ghost gray instead of purple/cyan.
          railKind: classifyLoopClipRailKind(clip),
          intervalStart: range.placementStart,
          intervalEndExclusive: range.effectiveEnd,
        });
      }
    }
    return rails;
  }, [railSetMoveMembers, keyRailSegments, loopResolutionContext, props.rotoLoopClips]);
  // The set's inclusive product before-range for the live readout, derived
  // from the member intervals + the same canonical segments/ranges the rails
  // paint (the hook preview carries only the set-level result; the
  // publication's facts are retained for commit, never read here).
  const railSetMoveBeforeRange = useMemo(() => {
    if (railSetMoveMembers.length === 0) return null;
    let firstFrame = Number.POSITIVE_INFINITY;
    let lastEndExclusive = Number.NEGATIVE_INFINITY;
    for (const member of railSetMoveMembers) {
      if (member.kind === 'key-rail') {
        const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === member.firstKeyId);
        if (segment === undefined) continue;
        firstFrame = Math.min(firstFrame, segment.firstKeyFrame);
        lastEndExclusive = Math.max(lastEndExclusive, segment.lastKeyFrame + 1);
      } else {
        const range = loopResolutionContext?.ranges.find((candidate) => candidate.loopId === member.loopId);
        if (range === undefined) continue;
        firstFrame = Math.min(firstFrame, range.placementStart);
        lastEndExclusive = Math.max(lastEndExclusive, range.effectiveEnd);
      }
    }
    if (!Number.isFinite(firstFrame)) return null;
    return { firstFrame, lastFrame: lastEndExclusive - 1 };
  }, [railSetMoveMembers, keyRailSegments, loopResolutionContext]);
  // Gap preview (UI-SPEC M3): the would-open gap intervals preview as ordinary
  // roto-fill-empty cells, byte-identical to the 43.2-43.5 gap treatment.
  // Class application only — no new DOM nodes.
  const railSetGapPreviewAppFrames = useMemo(() => {
    const preview = railSetDragApiRef.current?.preview ?? null;
    if (preview === null) return EMPTY_RAIL_SET_GAP_PREVIEW_FRAMES;
    const frames = new Set<number>();
    for (const interval of preview.gapIntervals) {
      for (let frame = interval.start; frame < interval.end; frame += 1) frames.add(frame);
    }
    return frames;
  }, [railSetPaintTick.value]);
  // Live drag readout (D-09): the single product-reason mapper owns the string
  // (D-15) — no copy literal duplicated in the strip. Published to the status
  // capsule ONLY during the drag; hover produces no status-line change (D-13).
  const railSetDragFeedback = railSetDragPreview !== null && railSetMoveBeforeRange !== null
    ? mapRotoRailSetMoveProductReason({
        kind: 'live',
        signedDeltaFrames: railSetDragPreview.delta,
        beforeRange: railSetMoveBeforeRange,
        afterRange: {
          firstFrame: railSetMoveBeforeRange.firstFrame + railSetDragPreview.delta,
          lastFrame: railSetMoveBeforeRange.lastFrame + railSetDragPreview.delta,
        },
        gapIntervals: railSetDragPreview.gapIntervals,
      })
    : null;
  // Lane capture-phase pointer-down: the armed push session wins over the
  // cell/rail drag handlers below it (PUSH-08 — push originates exclusively
  // from armed state). Resolution is UI-derived anchor only; set membership,
  // attachment, and straddle derive from canonical facts in the resolver
  // (T-43.5-02, Pitfall 4/6).
  const handleLanePushPointerDownCapture = useCallback((event: PointerEvent) => {
    if (!isPushToolArmed()) return;
    if (!event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    // While armed, the push gesture owns the lane — stop propagation so
    // cell/rail pointer-down handlers (selection, drags, Scissor arming) never
    // fire. Plain clicks still navigate via the click capture handler below.
    event.stopPropagation();
    const laneElement = timelineContentRef.current;
    if (!laneElement || frameCells.length === 0) return;
    // The pointer must have landed INSIDE the lane — never the sibling ruler or
    // any chrome above it. A pointer-down on the ruler must never start a push.
    if (!(event.target instanceof Element) || !laneElement.contains(event.target)) return;
    // Mode toggle: the anchor is resolved from the rail under the pointer (any
    // rail — no selection requirement). The direction is chosen by the drag on
    // drag start.
    const keyRailTarget = event.target.closest('.physics-paint-key-rail-target');
    const loopRailTarget = event.target.closest('.physics-paint-loop-clip-rail-target');
    let anchor: { readonly kind: 'key' | 'loop'; readonly id: string } | null = null;
    if (keyRailTarget) {
      const firstFrame = Number(keyRailTarget.getAttribute('data-rail-first-frame'));
      const segment = keyRailSegments.find((s) => s.firstKeyFrame === firstFrame);
      if (segment) anchor = { kind: 'key', id: segment.firstKeyId };
    } else if (loopRailTarget) {
      const firstFrame = Number(loopRailTarget.getAttribute('data-rail-first-frame'));
      const range = loopResolutionContext?.ranges.find((r) => r.placementStart === firstFrame);
      if (range) anchor = { kind: 'loop', id: range.loopId };
    }
    if (anchor === null) return;
    armedAnchorRef.current = anchor;
    // Select the anchor rail so it reads as the reference (capsule + highlight).
    if (anchor.kind === 'key') {
      const segment = keyRailSegments.find((s) => s.firstKeyId === anchor.id);
      if (segment) props.onSelectRotoKeyRail?.({ firstKeyId: segment.firstKeyId, keyIds: segment.keyIds });
    } else {
      props.onSelectRotoLoopClip?.(anchor.id, 'plain');
    }
    pushSessionRef.current = {
      direction: null,
      anchor,
      movedRails: [],
      movedSetBounds: { firstFrame: 0, lastEndExclusive: 0 },
      proposedSignedDelta: 0,
      clampFailed: false,
    };
    pushDragApiRef.current?.onPointerDown(event);
  }, [isPushToolArmed, armedAnchorRef, frameCells, keyRailSegments, loopResolutionContext, props.onSelectRotoKeyRail, props.onSelectRotoLoopClip]);

  const handleLanePushClickCapture = useCallback((event: MouseEvent) => {
    const armed = isPushToolArmed();
    const suppressed = pushDragApiRef.current?.consumeClickSuppression() ?? false;
    if (!armed && !suppressed) return;
    event.preventDefault();
    event.stopPropagation();
    // Smoke contract revision: while armed, a plain click moves the playback
    // cursor ONLY — never selection. The click is swallowed so cell/rail click
    // handlers (selection gestures) never fire; the cursor navigates to the
    // clicked frame. A post-drop click (suppression armed past the 4px
    // threshold) is swallowed without navigation (D-09).
    if (armed && !suppressed) {
      const laneElement = timelineContentRef.current;
      if (laneElement && frameCells.length > 0) {
        const relativeX = event.clientX - laneElement.getBoundingClientRect().left;
        // Phase 60 (ZOOM-05): the armed-click seek lands on the frame under the
        // pointer at the live pitch (floored, unchanged rounding direction).
        const frame = Math.floor(relativeX / timelineZoom.metrics.peek().pitch);
        if (frame >= 0 && frame < frameCells.length) {
          props.onNavigateToSyncedFrame?.(frame);
        }
      }
    }
  }, [frameCells, props.onNavigateToSyncedFrame]);
  // Controller-owned selection set (37-02; D-05): read-only here, never
  // reordered, never derived from frames or DOM order.
  const rotoSelectedKeyIdSet = useMemo(() => new Set(props.rotoSelectedKeyIds ?? []), [props.rotoSelectedKeyIds]);
  const rotoSpacingSelectedSourceKeyIdSet = useMemo(
    () => new Set(props.rotoSpacingSelection?.selectedSourceKeyIds ?? []),
    [props.rotoSpacingSelection],
  );
  // Structural memo (38.1-04, 38.1-D-08 link 2): the O(N) template-string
  // build now recomputes only when one of the five values it interpolates
  // changes identity — never on unrelated renders (drag preview ticks,
  // scrollbar updates). The produced string is byte-identical to the
  // pre-memo construction; effect/callback deps compare it by value as
  // before.
  const rotoDragValidityKey = useMemo(
    () => `${props.rotoDragContextKey ?? 'none'}:${frameCells[0] ?? -1}:${frameCells[frameCells.length - 1] ?? -1}:${currentPhysicalCells.map((cell) => `${cell.kind}@${cell.appFrame}`).join(',')}:${rotoDragLocked ? 1 : 0}:${rotoKeyRecords.map((record) => `${record.keyId}@${record.appFrame}`).join(',')}`,
    [props.rotoDragContextKey, frameCells, currentPhysicalCells, rotoDragLocked, rotoKeyRecords],
  );
  const rotoDragFeedback = getRotoDragFeedback(rotoDragPreview);
  const resolverApprovedGeneratedTarget = Boolean(rotoDragPreview?.candidateValid && rotoDragPreview.candidateKind === 'generated');
  const rotoDragPreviewViewModel: RotoDragPreviewViewModel | null = rotoDragPreview?.publication
    ? getRotoDragPreviewViewModel(rotoDragPreview.publication.proposal, { committing: rotoDragPreview.pending })
    : null;
  const rotoDragVacatedAppFrames = useMemo(() => {
    if (!rotoDragPreview?.publication) return new Set<number>();
    return collectRotoDragVacatedAppFrames(currentPhysicalCells, rotoDragPreview.publication.proposal);
  }, [currentPhysicalCells, rotoDragPreview]);
  // Group-drag clamp inputs (plan 03, D-05): the static facts the plan-02 pure
  // clamp authority needs, derived from canonical document facts only — never a
  // UI-supplied attachment flag (Pitfall 4). The session hook fills in the live
  // proposed destination and calls the shared clamp so preview-is-the-commit
  // holds by construction.
  const getRotoGroupDragClampInput = useCallback((
    loopId: string,
  ): Omit<PhysicPaintRotoGroupDragClampInput, 'proposedDestinationPlacementStart'> | null => {
    if (loopResolutionContext === null) return null;
    const clip = props.rotoLoopClips?.find((candidate) => candidate.loopId === loopId);
    if (!clip) return null;
    const draggedRanges = loopResolutionContext.ranges.filter((range) => range.loopId === loopId);
    const phaseOrigin = clip.phaseOrigin ?? clip.placementStart;
    const effectiveEnd = resolvePhysicPaintRotoGroupEffectiveEnd(clip, draggedRanges);
    return {
      clip,
      draggedInterval: { phaseOrigin, effectiveEnd },
      identities: rotoKeyRecords.map((record) => ({ keyId: record.keyId, appFrame: record.appFrame })),
      loopRanges: loopResolutionContext.ranges,
      capacity: currentPhysicalCells.length,
    };
  }, [loopResolutionContext, props.rotoLoopClips, rotoKeyRecords, currentPhysicalCells]);
  // Group-drag gap preview (UI-SPEC G3): vacated + destination-gap frames from
  // the rail session's retained publication, painted as ordinary roto-fill-empty
  // cells byte-identical to the 43.2 deleted-Group-gap treatment (D-02).
  const rotoGroupDragGapPreviewAppFrames = useMemo(() => {
    if (!rotoGroupDragPreview) return new Set<number>();
    const clip = props.rotoLoopClips?.find((candidate) => candidate.loopId === rotoGroupDragPreview.publication.loopId);
    if (!clip) return new Set<number>();
    return collectRotoGroupDragGapPreviewAppFrames(
      currentPhysicalCells,
      rotoGroupDragPreview.publication.proposal,
      clip,
    );
  }, [rotoGroupDragPreview, props.rotoLoopClips, currentPhysicalCells]);
  const getRotoKeyRailDragClampInput = useCallback((
    segment: KeyRailSegment,
  ): Omit<PhysicPaintRotoKeyRailDragClampInput, 'proposedDestinationFirstKeyAppFrame'> => ({
    memberKeyIds: segment.keyIds,
    firstKeyFrame: segment.firstKeyFrame,
    lastKeyFrame: segment.lastKeyFrame,
    identities: rotoKeyRecords.map((record) => ({ keyId: record.keyId, appFrame: record.appFrame })),
    loopRanges: loopResolutionContext?.ranges ?? [],
    capacity: currentPhysicalCells.length,
  }), [rotoKeyRecords, loopResolutionContext, props.rotoParentEndExclusive, currentPhysicalCells.length]);
  // Key Rail gap preview is presentation-only. The retained publication owns
  // both the vacated edge and the exact accepted destination; null preview from
  // commit, cancel, or rejection synchronously clears this entire Set.
  const rotoKeyRailDragGapPreviewAppFrames = useMemo(() => {
    if (!rotoKeyRailDragPreview) return new Set<number>();
    const frames = new Set<number>();
    const publication = rotoKeyRailDragPreview.publication;
    const vacated = rotoKeyRailDragPreview.publication.vacatedInterval;
    if (vacated) {
      for (let frame = vacated.phaseOrigin; frame < vacated.effectiveEnd; frame += 1) frames.add(frame);
    }
    const movedFrame = rotoKeyRailDragPreview.publication.destinationFirstKeyAppFrame;
    const occupied = publication.proposal.cells
      .filter((cell) => cell.kind === 'real' || cell.kind === 'generated')
      .map((cell) => cell.appFrame);
    let predecessor = -1;
    for (const frame of occupied) {
      if (frame < movedFrame && frame > predecessor) predecessor = frame;
    }
    if (predecessor >= 0) {
      for (let frame = predecessor + 1; frame < movedFrame; frame += 1) frames.add(frame);
    }
    return frames;
  }, [rotoKeyRailDragPreview]);
  // Header status capsule (D-15/D-18/D-19): one prioritized line derived
  // render-time from EXISTING props/signal reads only — no new controller
  // state, no effect copying props into local state (key_links). The ambient
  // feed (Phase 38 D-09) is the same kind of direct derivation: the locked
  // current-cell context line from `currentSemanticCell` + `props.currentFrame`
  // via the pure helper — no signal, no memo, no effect. Feedback
  // recency is static wiring metadata: playback status reflects the latest
  // transport interaction, then script apply status, then the generated-frame
  // guard hint; the pure selector owns the priority grammar itself.
  const generatedGuardStatus = !resolverApprovedGeneratedTarget && (currentRotoCell.baseMeaning === 'generated' || currentRotoCell.isEditableTarget === false)
    ? getGeneratedRotoDisabledStatus(currentRotoCell.frame)
    : null;
  // 43.6 D-27: the persistent set copy is derived render-time from the set
  // membership + the same canonical segments/ranges the rails paint — one
  // mapper owns the wording, no per-component string assembly. The empty set
  // contributes nothing (capsule returns to its resting state).
  const railSetCopy = useMemo(() => {
    const memberLoopIds = props.railSetMemberLoopIds ?? [];
    const memberKeyRailIds = props.railSetMemberKeyRailIds ?? [];
    if (memberLoopIds.length === 0 && memberKeyRailIds.length === 0) return null;
    const members: RailSetCopyMember[] = [];
    for (const firstKeyId of memberKeyRailIds) {
      const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === firstKeyId);
      if (segment) {
        members.push({
          kind: 'key-rail',
          firstFrame: segment.firstKeyFrame,
          effectiveEndExclusive: segment.lastKeyFrame + 1,
        });
      }
    }
    for (const loopId of memberLoopIds) {
      const range = loopResolutionContext?.ranges.find((candidate) => candidate.loopId === loopId);
      const clip = props.rotoLoopClips?.find((candidate) => candidate.loopId === loopId);
      if (range && clip) {
        members.push({
          kind: 'loop',
          firstFrame: range.placementStart,
          effectiveEndExclusive: range.effectiveEnd,
          mode: clip.mode,
          // 261031-vbo: a merged Standard Rail keeps `mode`; the presentation
          // classification is the only way the copy mapper can tell.
          railKind: classifyLoopClipRailKind(clip),
        });
      }
    }
    return buildRailSetCopy(members);
  }, [keyRailSegments, loopResolutionContext, props.railSetMemberKeyRailIds, props.railSetMemberLoopIds, props.rotoLoopClips]);
  // 261022-iff IFF-01/IFF-03: the armed capsule line projects render-time
  // from the arm signal + the ACTIVE track — never a status event stream
  // (Pitfall 7). The target is selection-followed, so selecting another track
  // while armed updates this line with no click. Disarmed (or no resolvable
  // active track) contributes nothing (capsule resting state).
  const soloCapsuleLine = useMemo(() => {
    if (!soloArmed) return null;
    const track = props.tracks?.find((candidate) => candidate.id === props.activeTrackId);
    if (!track) return null;
    return `Solo - ${track.name}.`;
  }, [soloArmed, props.tracks, props.activeTrackId]);
  const railSetSize = (props.railSetMemberLoopIds?.length ?? 0) + (props.railSetMemberKeyRailIds?.length ?? 0);
  const capsuleText = getRotoStatusCapsuleViewModel({
    pendingOperation: pushDragFeedback ?? railSetDragFeedback ?? rotoDragFeedback ?? (keyUtilitiesDisabledByBusyState ? getRotoKeyBusyStatus(props.currentFrame) : null),
    savingIndicator: props.statusMessage ?? null,
    operationResult: props.operationResult ?? null,
    feedback: [
      { text: props.rotoCachedPlaybackStatus ?? null, recency: 2 },
      { text: scriptStatus, recency: 1 },
      { text: generatedGuardStatus, recency: 0 },
    ],
    soloLine: soloCapsuleLine,
    setCopy: railSetCopy,
    ambient: getRotoStatusCapsuleIdleContext({
      cellKind: currentSemanticCell?.kind ?? null,
      frame: props.currentFrame,
    }),
  });
  const capsuleTextSignal = useSignal(capsuleText);
  if (capsuleTextSignal.peek() !== capsuleText) capsuleTextSignal.value = capsuleText;
  // 43.5-02 Task 2: the relocated Key Spacing form lives inside the memoized
  // static chrome, so the handlers it wires must keep stable identity (same
  // guard bodies as the bottom-row version — byte-identical behavior).
  const handleForceSpacingInput = useCallback((value: string) => {
    physicalActions?.setForceSpacingInput(value);
  }, [physicalActions]);

  const handleForceSpacingSubmit = useCallback((event: Event) => {
    event.preventDefault();
    if (props.ready === false || props.mutationLocked || !forceSpacingAvailable) return;
    void physicalActions?.applyForceSpacing();
  }, [physicalActions, forceSpacingAvailable, props.ready, props.mutationLocked]);

  const rotoCellClickStateRef = useRef({
    keyIdByAppFrame,
    rotoSelectedKeyIdSet,
    spacingProxyByAppFrame: visibleSpacingProxies ?? EMPTY_SPACING_PROXIES,
    onNavigateToSyncedFrame: props.onNavigateToSyncedFrame,
    onSelectRotoSpacingProxy: props.onSelectRotoSpacingProxy,
    onClearRotoSpacingSelection: props.onClearRotoSpacingSelection,
    onClearRotoKeySelection: props.onClearRotoKeySelection,
    onSelectRotoLoopClip: props.onSelectRotoLoopClip,
    onToggleRotoKeySelection: props.onToggleRotoKeySelection,
    onExtendRotoKeySelection: props.onExtendRotoKeySelection,
    onCollapseRotoSelectionToKey: props.onCollapseRotoSelectionToKey,
    selectMotionKey: physicalActions?.selectMotionKey,
  });
  rotoCellClickStateRef.current = {
    keyIdByAppFrame,
    rotoSelectedKeyIdSet,
    spacingProxyByAppFrame: visibleSpacingProxies ?? EMPTY_SPACING_PROXIES,
    onNavigateToSyncedFrame: props.onNavigateToSyncedFrame,
    onSelectRotoSpacingProxy: props.onSelectRotoSpacingProxy,
    onClearRotoSpacingSelection: props.onClearRotoSpacingSelection,
    onClearRotoKeySelection: props.onClearRotoKeySelection,
    onSelectRotoLoopClip: props.onSelectRotoLoopClip,
    onToggleRotoKeySelection: props.onToggleRotoKeySelection,
    onExtendRotoKeySelection: props.onExtendRotoKeySelection,
    onCollapseRotoSelectionToKey: props.onCollapseRotoSelectionToKey,
    selectMotionKey: physicalActions?.selectMotionKey,
  };
  const handleRotoTimelineCellClick = useCallback((frame: number, vm: RotoCellViewModel, event: MouseEvent) => {
    if (suppressNextRotoClickRef.current) {
      suppressNextRotoClickRef.current = false;
      return;
    }
    const current = rotoCellClickStateRef.current;
    current.onSelectRotoLoopClip?.(null);
    // MOTN-11: selecting/navigating a drawing-key cell ends the motion-key
    // scope. The rail set is untouched (this handler never clears it).
    current.selectMotionKey?.(null);
    const spacingProxy = current.spacingProxyByAppFrame.get(frame) ?? null;
    if (spacingProxy !== null) {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey) {
        current.onSelectRotoSpacingProxy?.(spacingProxy, 'toggle');
        return;
      }
      if (event.shiftKey && !event.metaKey && !event.ctrlKey) {
        current.onSelectRotoSpacingProxy?.(spacingProxy, 'range');
        return;
      }
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
        current.onSelectRotoSpacingProxy?.(spacingProxy, 'plain');
        current.onNavigateToSyncedFrame(frame);
        return;
      }
    }
    if (vm.baseMeaning === 'generated' || vm.isEditableTarget === false) {
      // 47 close-out UAT round 11: selecting an interpolated frame owns the
      // selection — a previously selected key clears, never two orange cells.
      current.onClearRotoKeySelection?.();
      current.onClearRotoSpacingSelection?.();
      current.onNavigateToSyncedFrame(frame);
      return;
    }
    // Selection gestures (D-01/D-02; Pitfall 6): real-key cells only —
    // generated/empty cells already returned above. Modifier branches never
    // steal navigation and never arm a drag session (the pointer-down guard
    // rejects modifier presses, so a modifier-click is selection-only).
    const cellKeyId = current.keyIdByAppFrame.get(frame) ?? null;
    if (cellKeyId === null) {
      current.onClearRotoKeySelection?.();
      current.onClearRotoSpacingSelection?.();
      current.onNavigateToSyncedFrame(frame);
      return;
    }
    current.onClearRotoSpacingSelection?.();
    if (cellKeyId !== null && (event.metaKey || event.ctrlKey) && !event.shiftKey) {
      current.onToggleRotoKeySelection?.(cellKeyId);
      return;
    }
    if (cellKeyId !== null && event.shiftKey && !event.metaKey && !event.ctrlKey) {
      current.onExtendRotoKeySelection?.(cellKeyId);
      return;
    }
    if (cellKeyId !== null && !event.metaKey && !event.ctrlKey && !event.shiftKey && current.rotoSelectedKeyIdSet.size >= 2) {
      current.onCollapseRotoSelectionToKey?.(cellKeyId);
    }
    current.onNavigateToSyncedFrame(frame);
  }, []);

  function getGeneratedRotoTitle(frame: number): string {
    return GENERATED_ROTO_TITLE_TEMPLATE.replace('{frame}', String(frame));
  }

  function getGeneratedRotoDisabledStatus(frame: number): string {
    return GENERATED_ROTO_DISABLED_STATUS_TEMPLATE.replace('{frame}', String(frame));
  }

  function getRotoKeyBusyStatus(frame: number): string {
    return ROTO_KEY_BUSY_STATUS_TEMPLATE.replace('{frame}', String(frame));
  }

  function getRotoKeyUtilityDisabledMessage(action: RotoKeyUtilityAction): string {
    if (action === 'insert' && physicalActions) return physicalInsertDisabledReason ?? 'Insert is unavailable.';
    if (action === 'delete' && physicalActions) return physicalDeleteDisabledReason ?? 'Delete is unavailable.';
    if (sessionKeyAvailability?.busy) return sessionKeyAvailability.disabledReason ?? 'Finish the current key action before using key tools.'.replace('{frame}', String(props.currentFrame));
    if (keyUtilitiesDisabledByBusyState) return 'Finish the current key action before using key tools.'.replace('{frame}', String(props.currentFrame));
    if (currentRotoCell.baseMeaning === 'generated' || currentRotoCell.isEditableTarget === false) return 'Generated frame {frame} is render-only. Use timeline navigation or playback; edit a real Roto key to paint.'.replace('{frame}', String(currentRotoCell.frame));
    if (action === 'paste') return sessionKeyAvailability?.pasteDisabledReason ?? 'Copy a real Roto key before pasting.';
    if (action === 'insert') return 'Select a real Roto key to insert.';
    if (action === 'duplicate') return 'Select a real Roto key to duplicate.';
    if (action === 'copy') return 'Select a real Roto key to copy.';
    return 'Select a real Roto key to delete.';
  }

  const updateScrollbar = useCallback(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const { clientWidth, scrollLeft, scrollWidth } = el;
    const visible = scrollWidth > clientWidth + 1;
    if (!visible) {
      setScrollbar({ left: 0, width: 0, visible: false });
      return;
    }
    const thumbWidth = Math.max(120, (clientWidth / scrollWidth) * clientWidth);
    const thumbRange = clientWidth - thumbWidth;
    const scrollRange = scrollWidth - clientWidth;
    setScrollbar({
      left: scrollRange > 0 ? (scrollLeft / scrollRange) * thumbRange : 0,
      width: thumbWidth,
      visible,
    });
  }, []);

  // 47-01 UAT round 4: custom vertical scrollbar thumb state, mirroring
  // updateScrollbar for the rows-region's vertical axis (top/height/visible).
  const updateVerticalScrollbar = useCallback(() => {
    const el = rowsRegionRef.current;
    if (!el) return;
    const { clientHeight, scrollTop, scrollHeight } = el;
    const visible = scrollHeight > clientHeight + 1;
    if (!visible) {
      setVerticalScrollbar({ top: 0, height: 0, visible: false });
      return;
    }
    const thumbHeight = Math.max(40, (clientHeight / scrollHeight) * clientHeight);
    const thumbRange = clientHeight - thumbHeight;
    const scrollRange = scrollHeight - clientHeight;
    setVerticalScrollbar({
      top: scrollRange > 0 ? (scrollTop / scrollRange) * thumbRange : 0,
      height: thumbHeight,
      visible,
    });
  }, []);

  // 47-01 header-column sync (D-05): the header rows and the rows-region share
  // one vertical scroll position. Each handler mirrors the other container's
  // scrollTop; the equality guard prevents a ping-pong loop (setting scrollTop
  // to the same value fires no scroll event).
  const syncHeaderScroll = useCallback(() => {
    if (headerRowsRef.current && rowsRegionRef.current && headerRowsRef.current.scrollTop !== rowsRegionRef.current.scrollTop) {
      rowsRegionRef.current.scrollTop = headerRowsRef.current.scrollTop;
    }
  }, []);

  const syncRowsScroll = useCallback(() => {
    if (headerRowsRef.current && rowsRegionRef.current && headerRowsRef.current.scrollTop !== rowsRegionRef.current.scrollTop) {
      headerRowsRef.current.scrollTop = rowsRegionRef.current.scrollTop;
    }
  }, []);

  // Rows-region scroll handler: keeps the header band in lockstep AND the
  // header pill scrollbar thumb in sync (single path — no double derivation).
  const handleRowsRegionScroll = useCallback(() => {
    syncRowsScroll();
    updateVerticalScrollbar();
  }, [syncRowsScroll, updateVerticalScrollbar]);

  // 47-02 Task 3 (TML-03/D-05): ensure-active-row-visible. When the active
  // track changes (row click, undo auto-activation, keyboard navigation) the
  // rows-region scrolls so the active row enters view; the band follows
  // through the existing syncRowsScroll path and the pill thumb re-derives.
  // The pure computeEnsureRowScrollDelta handles the direction + the
  // taller-than-viewport clamp; the scroll extent clamp is applied here.
  const ensureActiveRowVisible = useCallback(() => {
    const region = rowsRegionRef.current;
    const activeTrackId = props.activeTrackId;
    if (!region || !activeTrackId) return;
    const row = region.querySelector<HTMLElement>(`[data-track-id="${activeTrackId}"]`);
    if (!row) return;
    const regionRect = region.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const viewportTop = region.scrollTop;
    const viewportBottom = viewportTop + region.clientHeight;
    const delta = computeEnsureRowScrollDelta(
      viewportTop + (rowRect.top - regionRect.top),
      viewportTop + (rowRect.bottom - regionRect.top),
      viewportTop,
      viewportBottom,
    );
    if (delta === 0) return;
    const maxScrollTop = Math.max(0, region.scrollHeight - region.clientHeight);
    region.scrollTop = Math.min(maxScrollTop, Math.max(0, region.scrollTop + delta));
    syncRowsScroll();
    updateVerticalScrollbar();
  }, [props.activeTrackId, syncRowsScroll, updateVerticalScrollbar]);

  useEffect(() => {
    ensureActiveRowVisible();
  }, [ensureActiveRowVisible]);

  // 260922-qad: one-shot viewport positioning on the Studio-open frame.
  // TERMINATION CONDITION (written): timelineOpenPositionedRef flips true
  // exactly once, on the first successful positioning; nothing else in the
  // strip writes it, no re-arm exists, so the effect can never move the
  // viewport again this mount — in-session navigation and manual scrolling
  // are never overridden.
  const timelineOpenPositionedRef = useRef(false);
  useEffect(() => {
    if (timelineOpenPositionedRef.current) return;
    const frame = props.timelineOpenFrame;
    // A launch may still arrive (null → N): park WITHOUT flipping the guard
    // so the cells-length dep below can retry; leg (vi) stays parked too.
    if (frame === null || frame === undefined || !Number.isInteger(frame) || frame < 0) return;
    const scroller = timelineScrollRef.current;
    if (!scroller) return;
    // Content not yet covering the frame: park WITHOUT flipping the guard —
    // the rotoPhysicalCells.length dep retries once the extent grows.
    // Peeked, never subscribed: the deps stay zoom-free (Pitfall 13).
    const pitch = timelineZoom.metrics.peek().pitch;
    if (scroller.scrollWidth < (frame + 1) * pitch) return;
    const target = frame * pitch + pitch / 2 - scroller.clientWidth / 2;
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    scroller.scrollLeft = Math.min(Math.max(0, target), maxScroll);
    updateScrollbar();
    timelineOpenPositionedRef.current = true;
  }, [props.timelineOpenFrame, props.rotoPhysicalCells.length, updateScrollbar]);

  // 261008-ig1 Task 2: reveal — a modal list-row click issues {frame, nonce};
  // the viewport repositions ONCE per nonce on the qad target math (identity-
  // stable dep = the nonce alone, so a manual scroll is never snapped back
  // until a NEW request arrives). Termination: the handled-nonce guard flips
  // once per nonce and no other writer exists, so the effect can never move
  // the viewport twice for one request. Park (no write) while the content
  // extent is shorter than the reveal frame (fail-closed).
  const revealHandledNonceRef = useRef<number | null>(null);
  useEffect(() => {
    const request = props.revealRequest;
    if (!request) return;
    if (revealHandledNonceRef.current === request.nonce) return;
    const frame = request.frame;
    if (!Number.isInteger(frame) || frame < 0) return;
    const scroller = timelineScrollRef.current;
    if (!scroller) return;
    // Peeked, never subscribed: the deps stay zoom-free (Pitfall 13).
    const pitch = timelineZoom.metrics.peek().pitch;
    if (scroller.scrollWidth < (frame + 1) * pitch) return;
    const target = frame * pitch + pitch / 2 - scroller.clientWidth / 2;
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    scroller.scrollLeft = Math.min(Math.max(0, target), maxScroll);
    revealHandledNonceRef.current = request.nonce;
    updateScrollbar();
  }, [props.revealRequest?.nonce, updateScrollbar]);

  const classifyRotoDragTarget = useCallback((clientX: number, clientY: number, movedKeyId: string, sourceAppFrame: number): {
    target: RotoDragTarget | null;
    kind: RotoDragCandidateKind;
    valid: boolean;
    error: string | null;
  } => {
    const invalid = (kind: RotoDragCandidateKind, error: string): { target: null; kind: RotoDragCandidateKind; valid: false; error: string | null } => ({ target: null, kind, valid: false, error });
    const scroller = timelineScrollRef.current;
    if (!scroller || rotoDragLocked) return invalid('locked', physicalActions?.dragDisabledReason.value ?? 'Finish the current key action before moving a Roto key.');
    const rect = scroller.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return invalid('outside', 'Move the Roto key onto a visible timeline frame.');
    const hit = document.elementFromPoint(clientX, clientY);
    const cell = hit instanceof Element ? hit.closest<HTMLElement>('[data-roto-app-frame]') : null;
    if (!cell || !scroller.contains(cell)) return invalid('outside', 'Move the Roto key onto a visible timeline frame.');
    const appFrameAttr = cell.dataset.rotoAppFrame;
    const appFrame = Number(appFrameAttr);
    if (!Number.isInteger(appFrame) || appFrame < 0) return invalid('outside', 'Move the Roto key onto a visible timeline frame.');
    const cellKind = cell.dataset.rotoKind === 'generated' ? 'generated' : cell.dataset.rotoKind === 'real-key' ? 'real-key' : 'empty';
    if (cellKind === 'real-key') {
      const targetKeyId = cell.dataset.rotoKeyId;
      if (!targetKeyId) return invalid('real-key', 'The occupied Roto key identity is unavailable.');
      if (targetKeyId === movedKeyId) {
        // Self-target: resolver would return changed:false; do not publish.
        return invalid('real-key', 'Move the Roto key to a different position.');
      }
      // Occupied before/after boundary: compare pointer X with the cell's
      // midpoint. The resolver converts the stable target identity into the
      // adjacent physical anchor required by the active move operation.
      const cellRect = cell.getBoundingClientRect();
      const midpoint = cellRect.left + cellRect.width / 2;
      const boundary: 'before-key' | 'after-key' = clientX <= midpoint ? 'before-key' : 'after-key';
      return {
        target: { kind: boundary, targetKeyId },
        kind: 'real-key',
        valid: true,
        error: null,
      };
    }
    // Empty/generated whole-cell target (D-23).
    if (appFrame === sourceAppFrame) {
      // Self-target via physical-cell: resolver would return changed:false.
      return invalid('empty', 'Move the Roto key to a different position.');
    }
    return {
      target: { kind: 'physical-cell', appFrame },
      kind: cellKind === 'generated' ? 'generated' : 'empty',
      valid: true,
      error: null,
    };
  }, [frameCells, keyIdByAppFrame, physicalActions, rotoDragLocked]);

  const updateRotoDragCandidate = useCallback((session: RotoDragGestureSession) => {
    const candidate = classifyRotoDragTarget(session.latestX, session.latestY, session.movedKeyId, session.sourceAppFrame);
    session.candidateTarget = candidate.target;
    session.candidateKind = candidate.kind;
    session.candidateValid = candidate.valid;
    session.candidateError = candidate.valid ? null : candidate.error;
    session.candidateConflicts = null;
    session.candidateDetail = null;
    session.publication = null;
    if (candidate.valid && candidate.target && physicalActions) {
      const preparation: RotoDragPreparationResult = session.groupDrag
        ? physicalActions.prepareRotoKeyGroupDrag(session.movedKeyId, candidate.target)
        : physicalActions.prepareRotoKeyDrag(session.movedKeyId, candidate.target);
      if (preparation.ok) {
        session.publication = preparation.publication;
      } else {
        session.candidateValid = false;
        session.candidateError = preparation.reason;
        // Group-preparation failure detail (D-07/D-08): retained for the
        // blocked-target preview and the release-time reject publication.
        // Hover re-runs publish nothing (37-03 contract).
        if (session.groupDrag) {
          session.candidateConflicts = preparation.conflictingAppFrames ?? null;
          session.candidateDetail = preparation.detail ?? null;
        }
      }
    }
    if (!session.started) return;
    setRotoDragPreview({
      movedKeyId: session.movedKeyId,
      sourceAppFrame: session.sourceAppFrame,
      publication: session.publication,
      candidateKind: session.candidateKind,
      candidateValid: session.candidateValid,
      error: session.candidateError,
      pending: false,
      groupDrag: session.groupDrag,
      conflictingAppFrames: session.candidateConflicts,
    });
  }, [classifyRotoDragTarget, physicalActions]);

  const startRotoEdgeScroll = useCallback((session: RotoDragGestureSession) => {
    if (session.rafId !== null) return;
    const tick = (timestamp: number) => {
      const active = rotoDragGestureRef.current;
      if (!active || active !== session || !active.started) return;
      const scroller = timelineScrollRef.current;
      if (!scroller) {
        active.cleanup();
        return;
      }
      const rect = scroller.getBoundingClientRect();
      const leftDepth = Math.max(0, Math.min(ROTO_EDGE_SCROLL_ZONE_PX, rect.left + ROTO_EDGE_SCROLL_ZONE_PX - active.latestX));
      const rightDepth = Math.max(0, Math.min(ROTO_EDGE_SCROLL_ZONE_PX, active.latestX - (rect.right - ROTO_EDGE_SCROLL_ZONE_PX)));
      const direction = leftDepth > 0 ? -1 : rightDepth > 0 ? 1 : 0;
      const depth = Math.max(leftDepth, rightDepth);
      const previousTime = active.lastRafTime ?? timestamp;
      active.lastRafTime = timestamp;
      if (direction !== 0 && depth > 0) {
        const ratio = depth / ROTO_EDGE_SCROLL_ZONE_PX;
        const speed = ROTO_EDGE_SCROLL_MIN_PX_PER_SECOND + (ROTO_EDGE_SCROLL_MAX_PX_PER_SECOND - ROTO_EDGE_SCROLL_MIN_PX_PER_SECOND) * ratio;
        const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
        const nextScroll = Math.max(0, Math.min(maxScroll, scroller.scrollLeft + direction * speed * Math.min(0.05, (timestamp - previousTime) / 1000)));
        if (nextScroll !== scroller.scrollLeft) {
          scroller.scrollLeft = nextScroll;
          updateScrollbar();
          updateRotoDragCandidate(active);
        }
      }
      active.rafId = window.requestAnimationFrame(tick);
    };
    session.rafId = window.requestAnimationFrame(tick);
  }, [updateRotoDragCandidate, updateScrollbar]);

  const handleRotoCellPointerDownCurrent = useCallback((event: PointerEvent, sourceAppFrame: number, movedKeyId: string) => {
    // Modifier presses never arm a drag session (Pitfall 6): Cmd/Ctrl/Shift
    // clicks are selection gestures handled by handleRotoCellClick.
    if (!event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || rotoDragLocked || !physicalActions || rotoDragGestureRef.current) return;
    const sourceElement = event.currentTarget as HTMLButtonElement;
    // Group drag arming (D-06): grabbing a real key that is part of a
    // >= 2 selection starts a group session; grabbing an unselected real
    // key while a multi-selection exists first collapses the selection to
    // that key and follows the unchanged single-key path (UI-SPEC).
    const selectedSet = new Set(props.rotoSelectedKeyIds ?? []);
    const groupDrag = selectedSet.size >= 2 && selectedSet.has(movedKeyId);
    if (!groupDrag && selectedSet.size >= 2 && !selectedSet.has(movedKeyId)) {
      props.onCollapseRotoSelectionToKey?.(movedKeyId);
    }
    let active = true;
    const session: RotoDragGestureSession = {
      pointerId: event.pointerId,
      movedKeyId,
      sourceAppFrame,
      sourceElement,
      originX: event.clientX,
      originY: event.clientY,
      latestX: event.clientX,
      latestY: event.clientY,
      started: false,
      groupDrag,
      candidateTarget: null,
      candidateKind: 'outside',
      candidateValid: false,
      candidateError: null,
      candidateConflicts: null,
      candidateDetail: null,
      publication: null,
      rafId: null,
      lastRafTime: null,
      validityKey: rotoDragValidityKey,
      cleanup: () => {},
    };
    const clearSuppressionSoon = () => window.setTimeout(() => { suppressNextRotoClickRef.current = false; }, 0);
    // Focus restoration helpers (D-24). On cancellation or failed settlement,
    // restore focus to the source keyId when it still exists after rollback;
    // if it no longer exists (launch replaced), leave focus on the timeline
    // container rather than guessing a nearest frame.
    const restoreSourceFocus = () => {
      if (!mountedRef.current) return;
      const scroller = timelineScrollRef.current;
      if (!scroller) return;
      const sourceCell = findRotoKeyCellByKeyId(scroller, session.movedKeyId);
      if (sourceCell) {
        sourceCell.focus();
      } else {
        // Source identity no longer mounted (launch replaced/disposed). Leave
        // focus on the stable timeline container rather than guessing.
        scroller.focus();
      }
    };
    const cleanup = () => {
      if (!active) return;
      active = false;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('keydown', handleEscape, true);
      sourceElement.removeEventListener('lostpointercapture', handleLostPointerCapture);
      if (session.rafId !== null) window.cancelAnimationFrame(session.rafId);
      session.rafId = null;
      if (sourceElement.hasPointerCapture(session.pointerId)) sourceElement.releasePointerCapture(session.pointerId);
      if (rotoDragGestureRef.current === session) rotoDragGestureRef.current = null;
      // Always clear the transient preview on cleanup. The valid-release
      // pointer-up path sets its pending preview AFTER cleanup so the
      // committing state survives. Every other path (invalid release,
      // Escape, pointercancel, lostpointercapture, validity-key change,
      // unmount) clears the preview here. Idempotent across repeat calls.
      if (mountedRef.current) setRotoDragPreview(null);
    };
    const beginDrag = () => {
      if (session.started) return;
      session.started = true;
      try {
        sourceElement.setPointerCapture(session.pointerId);
      } catch {
        session.started = false;
        cleanup();
        return;
      }
      suppressNextRotoClickRef.current = true;
      updateRotoDragCandidate(session);
      startRotoEdgeScroll(session);
    };
    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== session.pointerId || rotoDragGestureRef.current !== session) return;
      session.latestX = moveEvent.clientX;
      session.latestY = moveEvent.clientY;
      if (!session.started && Math.hypot(session.latestX - session.originX, session.latestY - session.originY) >= ROTO_DRAG_THRESHOLD_PX) beginDrag();
      if (session.started) {
        moveEvent.preventDefault();
        updateRotoDragCandidate(session);
      }
    };
    const handlePointerUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== session.pointerId || rotoDragGestureRef.current !== session) return;
      session.latestX = upEvent.clientX;
      session.latestY = upEvent.clientY;
      if (!session.started) {
        cleanup();
        return;
      }
      upEvent.preventDefault();
      // Re-hit-test the release target and require signature equality with
      // the retained publication (D-09). A changed, missing, invalid, or
      // stale release target cancels rather than committing an unseen
      // proposal.
      const release = classifyRotoDragTarget(session.latestX, session.latestY, session.movedKeyId, session.sourceAppFrame);
      const retainedPublication = session.publication;
      const releaseMatchesRetained = release.valid && release.target !== null && retainedPublication !== null && targetSignaturesEqual(release.target, retainedPublication.targetSignature);
      if (!releaseMatchesRetained) {
        cleanup();
        // 47 close-out: clear the click suppression SYNCHRONOUSLY. The old
        // setTimeout(0) clear ran AFTER the click event, so any click whose
        // pointer wobbled >= ROTO_DRAG_THRESHOLD_PX armed the drag and then
        // had its click swallowed even though no key moved — the 2-click bug.
        suppressNextRotoClickRef.current = false;
        // Release-time group-drag reject publication (D-07/D-09, 37-03
        // contract): fires exactly once per rejected group release and only
        // for resolver-level failures (candidateDetail non-null).
        // Classification-level invalids (outside/locked) and single-key
        // releases stay silent exactly as before.
        if (session.groupDrag && session.candidateDetail !== null) {
          props.onRotoGroupDragRejected?.(session.candidateError ?? 'Move rejected — key in the way', session.candidateDetail);
        }
        // Restore focus to the source identity (D-24). No coordinator call.
        restoreSourceFocus();
        return;
      }
      // Keep the exact complete proposal visible as committing while the
      // coordinator acknowledges the mutation (D-09/D-24). Set the pending
      // preview AFTER cleanup so it survives cleanup's preview clear.
      cleanup();
      if (mountedRef.current) {
        setRotoDragPreview({
          movedKeyId: session.movedKeyId,
          sourceAppFrame: session.sourceAppFrame,
          publication: retainedPublication,
          candidateKind: session.candidateKind,
          candidateValid: true,
          error: null,
          pending: true,
          groupDrag: session.groupDrag,
          conflictingAppFrames: session.candidateConflicts,
        });
      }
      clearSuppressionSoon();
      const commitPublication = session.groupDrag
        ? physicalActions!.commitRotoKeyGroupDrag(retainedPublication!)
        : physicalActions!.commitRotoKeyDrag(retainedPublication!);
      void commitPublication.then((accepted) => {
        if (!mountedRef.current) return;
        setRotoDragPreview(null);
        if (!accepted) {
          // Failed settlement: restore focus to the source identity after
          // complete rollback (D-24). No history command is recorded.
          restoreSourceFocus();
          return;
        }
        // Focus follows the moved identity at its accepted appFrame (D-24).
        // The proposal IS the accepted state (coordinator revalidates and
        // accepts it unchanged), so proposal.mapping is authoritative.
        const movedAppFrame = retainedPublication!.proposal.mapping.get(session.movedKeyId) ?? null;
        if (movedAppFrame === null) return;
        const scroller = timelineScrollRef.current;
        const targetCell = scroller ? findRotoKeyCellByKeyId(scroller, session.movedKeyId) : null;
        if (targetCell) {
          targetCell.focus();
        } else {
          // Fallback: focus the cell at the accepted appFrame.
          timelineScrollRef.current?.querySelector<HTMLElement>(`[data-roto-app-frame="${movedAppFrame}"]`)?.focus();
        }
      }).catch(() => {
        if (mountedRef.current) {
          setRotoDragPreview(null);
          restoreSourceFocus();
        }
      });
    };
    const handlePointerCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId !== session.pointerId) return;
      cleanup();
      clearSuppressionSoon();
      // pointercancel is a non-committing cancellation (D-24).
      restoreSourceFocus();
    };
    const handleLostPointerCapture = () => {
      if (rotoDragGestureRef.current !== session) return;
      cleanup();
      clearSuppressionSoon();
      // lostpointercapture is a non-committing cancellation (D-24).
      restoreSourceFocus();
    };
    const handleEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key !== 'Escape' || rotoDragGestureRef.current !== session || !session.started) return;
      keyEvent.preventDefault();
      keyEvent.stopImmediatePropagation();
      cleanup();
      clearSuppressionSoon();
      // Escape is a non-committing cancellation (D-24).
      restoreSourceFocus();
    };
    session.cleanup = cleanup;
    rotoDragGestureRef.current = session;
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', handleEscape, true);
    sourceElement.addEventListener('lostpointercapture', handleLostPointerCapture);
  }, [classifyRotoDragTarget, physicalActions, props.rotoSelectedKeyIds, props.onCollapseRotoSelectionToKey, props.onRotoGroupDragRejected, rotoDragLocked, rotoDragValidityKey, startRotoEdgeScroll, updateRotoDragCandidate]);
  const rotoCellPointerDownRef = useRef(handleRotoCellPointerDownCurrent);
  rotoCellPointerDownRef.current = handleRotoCellPointerDownCurrent;
  const handleRotoTimelineCellPointerDown = useCallback((event: PointerEvent, frame: number, keyId: string) => {
    rotoCellPointerDownRef.current(event, frame, keyId);
  }, []);

  useEffect(() => {
    const active = rotoDragGestureRef.current;
    if (active && active.validityKey !== rotoDragValidityKey) active.cleanup();
  }, [rotoDragValidityKey]);

  useEffect(() => () => {
    mountedRef.current = false;
    rotoDragGestureRef.current?.cleanup();
  }, []);

  useEffect(() => {
    const el = timelineScrollRef.current;
    const content = timelineContentRef.current;
    const rows = rowsRegionRef.current;
    updateScrollbar();
    updateVerticalScrollbar();
    const refresh = () => {
      updateScrollbar();
      updateVerticalScrollbar();
    };
    const observer = new ResizeObserver(refresh);
    if (el) observer.observe(el);
    if (content) observer.observe(content);
    if (rows) observer.observe(rows);
    recordPhysicsPaintPerformanceCounter('observer.timeline.resize.install');
    return () => {
      recordPhysicsPaintPerformanceCounter('observer.timeline.resize.cleanup');
      observer.disconnect();
    };
  }, [updateScrollbar, updateVerticalScrollbar]);

  useLayoutEffect(() => {
    updateScrollbar();
    updateVerticalScrollbar();
  }, [frameCells, currentPhysicalCells, updateScrollbar, updateVerticalScrollbar]);

  // Plain-wheel horizontal scrolling (38-10, 38.1-06 deferred follow-up #2):
  // a vertical wheel delta over the timeline scroller drives scrollLeft.
  // Guards, in order: Shift+wheel returns immediately (the browser's native
  // shift-wheel horizontal mapping keeps working byte-identically); a
  // horizontally dominant delta returns immediately (trackpad two-finger pans
  // keep fully native behavior — no preventDefault, no writes). Line-mode
  // wheels (e.g. Firefox) are normalized at 16px per line. The
  // handler writes DOM scrollLeft ONLY — never a state setter — so the custom
  // thumb follows through the existing native scroll -> onScroll ->
  // updateScrollbar path (single sync path, no double derivation, no rAF
  // throttle, zero render-path timing change per 38.1 D-04). Wheel events at
  // the scroll extremes are still consumed while hovering the strip: page
  // scroll-while-hovering-the-strip would be surprising. Listener discipline
  // matches the styled-tooltip Escape listener (38-05): one registration on
  // the scroller element only, removed in cleanup, mountedRef-guarded.
  useLayoutEffect(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    // Phase 60 (D-05/D-08): the modifier wheel coalesces into ONE animation
    // frame — accumulate from the previously queued target (never the live
    // scale twice), then flush a single anchored write. Mirrors the shipped
    // canvas viewport coalescer. The flush never runs from a render body.
    const flushTimelineZoom = () => {
      wheelZoomRafRef.current = 0;
      const job = pendingWheelZoomRef.current;
      pendingWheelZoomRef.current = null;
      if (job !== null) timelineZoom.setScaleAtCursor(job.scale, job.clientX);
    };
    const queueTimelineZoom = (event: WheelEvent) => {
      const base = pendingWheelZoomRef.current?.scale ?? timelineZoom.scale.peek();
      const next = nextTimelineZoomWheelScale(base, event.deltaY, event.deltaMode);
      pendingWheelZoomRef.current = { scale: next, clientX: event.clientX };
      if (wheelZoomRafRef.current !== 0) return;
      wheelZoomRafRef.current = window.requestAnimationFrame(flushTimelineZoom);
    };
    const handleTimelineWheel = (event: WheelEvent) => {
      if (!mountedRef.current) return;
      // Phase 60 (D-07): Cmd/Ctrl+wheel (and the trackpad pinch that arrives as
      // a ctrlKey wheel) zooms the timeline around the cursor.
      if (event.metaKey || event.ctrlKey) {
        event.preventDefault();
        queueTimelineZoom(event);
        return;
      }
      if (event.shiftKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    };
    el.addEventListener('wheel', handleTimelineWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleTimelineWheel);
      if (wheelZoomRafRef.current !== 0) {
        window.cancelAnimationFrame(wheelZoomRafRef.current);
        wheelZoomRafRef.current = 0;
      }
      pendingWheelZoomRef.current = null;
    };
  }, []);

  function handleTimelineScrollbarPointerDown(event: PointerEvent) {
    const el = timelineScrollRef.current;
    const target = event.currentTarget as HTMLElement;
    if (!el) return;
    const rect = target.getBoundingClientRect();
    const thumbLeft = scrollbar.left;
    const thumbRight = scrollbar.left + scrollbar.width;
    const pointerX = event.clientX - rect.left;
    const thumbOffset = pointerX >= thumbLeft && pointerX <= thumbRight ? pointerX - thumbLeft : scrollbar.width / 2;
    const scrollFromPointer = (clientX: number) => {
      const x = Math.max(0, Math.min(rect.width - scrollbar.width, clientX - rect.left - thumbOffset));
      const maxScroll = el.scrollWidth - el.clientWidth;
      const maxThumb = rect.width - scrollbar.width;
      el.scrollLeft = maxThumb > 0 ? (x / maxThumb) * maxScroll : 0;
      updateScrollbar();
    };
    target.setPointerCapture(event.pointerId);
    scrollFromPointer(event.clientX);
    const handlePointerMove = (moveEvent: PointerEvent) => scrollFromPointer(moveEvent.clientX);
    const handlePointerUp = (upEvent: PointerEvent) => {
      target.releasePointerCapture(upEvent.pointerId);
      target.removeEventListener('pointermove', handlePointerMove);
      target.removeEventListener('pointerup', handlePointerUp);
      target.removeEventListener('pointercancel', handlePointerUp);
    };
    target.addEventListener('pointermove', handlePointerMove);
    target.addEventListener('pointerup', handlePointerUp);
    target.addEventListener('pointercancel', handlePointerUp);
  }

  // 47-01 UAT round 5: vertical pill scrollbar drag/click-to-scroll handler,
  // mirroring handleTimelineScrollbarPointerDown for the rows-region's vertical
  // axis. The scrollbar lives in the SIDEBAR (header column). Thumb drag
  // scrolls the rows-region (the pinned header-rows band follows through the
  // existing syncRowsScroll path).
  function handleVerticalScrollbarPointerDown(event: PointerEvent) {
    const el = rowsRegionRef.current;
    const target = event.currentTarget as HTMLElement;
    if (!el) return;
    const rect = target.getBoundingClientRect();
    const thumbTop = verticalScrollbar.top;
    const thumbBottom = verticalScrollbar.top + verticalScrollbar.height;
    const pointerY = event.clientY - rect.top;
    const thumbOffset = pointerY >= thumbTop && pointerY <= thumbBottom ? pointerY - thumbTop : verticalScrollbar.height / 2;
    const scrollFromPointer = (clientY: number) => {
      const y = Math.max(0, Math.min(rect.height - verticalScrollbar.height, clientY - rect.top - thumbOffset));
      const maxScroll = el.scrollHeight - el.clientHeight;
      const maxThumb = rect.height - verticalScrollbar.height;
      el.scrollTop = maxThumb > 0 ? (y / maxThumb) * maxScroll : 0;
      updateVerticalScrollbar();
    };
    target.setPointerCapture(event.pointerId);
    scrollFromPointer(event.clientY);
    const handlePointerMove = (moveEvent: PointerEvent) => scrollFromPointer(moveEvent.clientY);
    const handlePointerUp = (upEvent: PointerEvent) => {
      target.releasePointerCapture(upEvent.pointerId);
      target.removeEventListener('pointermove', handlePointerMove);
      target.removeEventListener('pointerup', handlePointerUp);
      target.removeEventListener('pointercancel', handlePointerUp);
    };
    target.addEventListener('pointermove', handlePointerMove);
    target.addEventListener('pointerup', handlePointerUp);
    target.addEventListener('pointercancel', handlePointerUp);
  }

  // Blocked-direction verdict while a drag is live: the dragged direction has
  // zero valid movement — the not-allowed cursor + guarded tooltip show for
  // that direction only, and the other direction stays available (tool armed).
  const pushHoverInvalid = pushDragBlocked.value !== null;
  const pushHoverGuardCopy = pushDragBlocked.value?.reason ?? '';
  // 261031-vbo (Quick C1): a merged Standard Rail previews neutral gray — the
  // stored `mode` class is kept (it still drives the typed rails) and the
  // standard class is appended so the gray CSS rule wins.
  const pushHoverRailKindClass = (rail: PushPreviewRail): string => {
    if (rail.kind === 'key-rail') return ' key-rail';
    const standard = classifyLoopClipRailKind(rail.clip) === 'standard' ? ' rail-kind-standard' : '';
    const reveal = classifyLoopClipRailKind(rail.clip) === 'reveal' ? ' rail-kind-reveal' : '';
    return `${rail.clip?.mode === 'static' ? ' mode-static' : ''}${standard}${reveal}`;
  };
  const pushGhostRailKindClass = (rail: PushPreviewRail): string => {
    if (rail.kind === 'key-rail') return ' key-rail';
    const standard = classifyLoopClipRailKind(rail.clip) === 'standard' ? ' rail-kind-standard' : '';
    const reveal = classifyLoopClipRailKind(rail.clip) === 'reveal' ? ' rail-kind-reveal' : '';
    return `${rail.clip?.mode === 'static' ? ' mode-static' : ''}${standard}${reveal}`;
  };
  // 43.6-03: batch Move ghost kind class — Key Rail gray, Static cyan,
  // Motion purple (UI-SPEC M3 kind base colors at 55% opacity). A merged
  // Standard Rail appends its gray classification over the stored mode.
  const railSetGhostRailKindClass = (rail: {
    readonly kind: 'key-rail' | 'loop';
    readonly mode: 'motion' | 'static' | 'progressive' | null;
    readonly railKind: RotoRailKind | null;
  }): string => {
    if (rail.kind === 'key-rail') return ' key-rail';
    const standard = rail.railKind === 'standard' ? ' rail-kind-standard' : '';
    const reveal = rail.railKind === 'reveal' ? ' rail-kind-reveal' : '';
    return `${rail.mode === 'static' ? ' mode-static' : ''}${standard}${reveal}`;
  };
  // 43.6-03: the blocked-edge bar paints on the colliding member's ghost
  // blocked edge — left edge of the leftmost blocked ghost for leftward,
  // right edge of the rightmost for rightward (UI-SPEC M3 direction rule).
  const railSetBlockedEdgeLeftPx = ((): number | null => {
    const preview = railSetDragPreview;
    if (preview === null || preview.blockedEdge === null || preview.collidingMemberId === null) return null;
    const rail = railSetMoveGhostRails.find((candidate) => candidate.id === preview.collidingMemberId);
    if (rail === undefined) return null;
    // Phase 60 (ZOOM-05): the bar rides the same live render-body pitch as the
    // ghost it annotates, with the one-cell live-pitch floor (D-12/D-13).
    const ghostLeft = (rail.intervalStart + preview.delta - frameCells[0]) * timelineMetrics.pitch;
    const ghostWidth = Math.max(timelineMetrics.pitch, (rail.intervalEndExclusive - rail.intervalStart) * timelineMetrics.pitch);
    return preview.blockedEdge === 'left' ? ghostLeft : ghostLeft + ghostWidth - 2;
  })();
  /**
   * 47-01 mockup redesign: the active track's rich lane is re-usable. It
   * renders at its DOCUMENT position among the presentational rows (the
   * mockup highlights the active row in place), and alone when the strip
   * has no multi-track bundle (pre-47 single-lane DOM contract). Every
   * value it reads stays in the component body — this function captures
   * the full closure scope, so the lane can be mounted at any row index.
   */
  // 47-01 hide: the active lane dims as a whole when its track is hidden —
  // every cell stays rendered, only the fade changes (TML-04 presentation).
  const activeTrackHidden = props.tracks?.find((candidate) => candidate.id === props.activeTrackId)?.visible === false;
  /* v2.0.1 (README §2/§4): the active lane's rail ownership maps, derived once
     per render — the selected rail type (header accent + bright palette), the
     union of frames owned by the selected / rail-set rails, the per-frame loop
     rail type (the same continuous extents the Loop Clip rail paints:
     phaseOrigin → resolvedEnd, clipped to the visible window, first write
     wins), and the key-rail-covered frames. Rail-set membership is part of the
     predicate on purpose: the bright rail paint already treats set members as
     selected, so the header accent and the cell palettes stay in step. */
  const railDesign = useMemo(() => {
    const selectedKeyRailId = props.selectedRotoKeyRail?.firstKeyId ?? null;
    const memberKeyRailIds = props.railSetMemberKeyRailIds ?? [];
    const selectedLoopIds = props.selectedRotoLoopClipIds ?? [];
    const memberLoopIds = props.railSetMemberLoopIds ?? [];
    const presentations = props.rotoLoopPresentations ?? EMPTY_LOOP_PRESENTATIONS;
    const keyRailCoveredFrames = new Set<number>();
    const selectedRailFrames = new Set<number>();
    let selectedRailType: TimelineRailType | null = null;
    for (const segment of keyRailSegments) {
      const isSelected = selectedKeyRailId !== null && segment.firstKeyId === selectedKeyRailId;
      const isSetMember = memberKeyRailIds.includes(segment.firstKeyId);
      for (let frame = segment.firstKeyFrame; frame <= segment.lastKeyFrame; frame += 1) {
        keyRailCoveredFrames.add(frame);
        if (isSelected || isSetMember) selectedRailFrames.add(frame);
      }
      if (selectedRailType === null && (isSelected || isSetMember)) selectedRailType = 'standard';
    }
    const loopExtents = new Map<string, { start: number; endExclusive: number }>();
    for (const range of loopResolutionContext?.ranges ?? []) {
      const current = loopExtents.get(range.loopId);
      if (current === undefined) {
        loopExtents.set(range.loopId, { start: range.phaseOrigin, endExclusive: range.effectiveEnd });
      } else {
        current.endExclusive = Math.max(current.endExclusive, range.effectiveEnd);
      }
    }
    const visibleStart = frameCells.length > 0 ? frameCells[0]! : 0;
    const visibleEndExclusive = frameCells.length > 0 ? frameCells[frameCells.length - 1]! + 1 : 0;
    const loopRailTypeByFrame = new Map<number, TimelineRailType>();
    for (const [loopId, extent] of loopExtents) {
      const start = Math.max(extent.start, visibleStart);
      const endExclusive = Math.min(extent.endExclusive, visibleEndExclusive);
      const isSelected = selectedLoopIds.includes(loopId) || memberLoopIds.includes(loopId);
      if (isSelected) {
        for (let frame = start; frame < endExclusive; frame += 1) selectedRailFrames.add(frame);
      }
      const presentation = presentations.get(loopId);
      if (presentation === undefined) continue;
      const railType = resolveTimelineRailType(presentation.railKind, presentation.mode);
      for (let frame = start; frame < endExclusive; frame += 1) {
        if (!loopRailTypeByFrame.has(frame)) loopRailTypeByFrame.set(frame, railType);
      }
      if (isSelected && selectedRailType === null) selectedRailType = railType;
    }
    return { selectedRailType, selectedRailFrames, loopRailTypeByFrame, keyRailCoveredFrames };
  }, [
    keyRailSegments,
    loopResolutionContext,
    props.rotoLoopPresentations,
    props.selectedRotoKeyRail,
    props.railSetMemberKeyRailIds,
    props.selectedRotoLoopClipIds,
    props.railSetMemberLoopIds,
    frameCells,
  ]);
  const renderActiveLane = (): ComponentChildren => (
              <div
                ref={timelineContentRef}
                class={`physics-paint-lane${activeTrackHidden ? ' physics-paint-lane-hidden' : ''}`}
                data-track-id={props.activeTrackId || undefined}
                data-push-armed={pushArmed ? 'true' : undefined}
                data-push-hover-invalid={pushHoverInvalid ? 'true' : undefined}
                onPointerDownCapture={handleLanePushPointerDownCapture}
                onClickCapture={handleLanePushClickCapture}
                style={{
                  width: `${rotoLaneWidthPx}px`,
                  minWidth: `${rotoLaneWidthPx}px`,
                  gridTemplateColumns: `${rotoLaneWidthPx}px`,
                }}
              >
                {keyRailSegments.length > 0 ? (
                  <PhysicsPaintKeyRail
                    segments={keyRailSegments}
                    visibleFrameWindow={{ startFrame: frameCells[0]!, endFrameExclusive: frameCells[frameCells.length - 1]! + 1 }}
                    framePitch={timelineMetrics.pitch}
                    frameGap={timelineMetrics.cellGap}
                    selectedKeyRail={props.selectedRotoKeyRail ?? null}
                    railSetMemberKeyRailIds={props.railSetMemberKeyRailIds ?? []}
                    railSetMoveMemberKeyRailIds={railSetMoveMemberKeyRailIds}
                    railSetAnchorKeyRailId={props.railSetAnchorKeyRailId ?? null}
                    railSetSize={railSetSize}
                    onSelectKeyRail={props.onSelectRotoKeyRail ?? NOOP_KEY_RAIL_SELECTION}
                    onOpenKeyRailCycleEdit={props.onOpenKeyRailCycleEdit}
                    prepareKeyRailDrag={physicalActions?.prepareKeyRailDrag}
                    commitKeyRailDrag={physicalActions?.commitKeyRailDrag}
                    getClampInput={getRotoKeyRailDragClampInput}
                    onKeyRailDragRejected={props.onRotoKeyRailDragRejected}
                    onPreviewChange={setRotoKeyRailDragPreview}
                    dragUnavailableReason={keyUtilitiesDisabledByBusyState
                      ? ROTO_KEY_BUSY_STATUS_TEMPLATE
                      : undefined}
                    deleteUnavailableReason={deleteRotoKeyDisabledReason}
                    busy={keyUtilitiesDisabledByBusyState}
                    onRailFocus={handleRailFocus}
                    onRailSetDragPointerDown={railSetDragApiRef.current?.onPointerDown}
                    onRailSetDragClickSuppressed={railSetDragApiRef.current?.consumeClickSuppression}
                    suppressTooltip={crossTrackDrag.isCrossing.value}
                  />
                ) : null}
                {loopResolutionContext !== null
                  && loopResolutionContext.ranges.length > 0
                  && props.onSelectRotoLoopClip
                  && props.onOpenRotoLoopEdit ? (
                  <PhysicsPaintLoopClipRail
                    ranges={loopResolutionContext.ranges}
                    presentations={props.rotoLoopPresentations ?? EMPTY_LOOP_PRESENTATIONS}
                    visibleFrameWindow={{ startFrame: frameCells[0]!, endFrameExclusive: frameCells[frameCells.length - 1]! + 1 }}
                    framePitch={timelineMetrics.pitch}
                    frameGap={timelineMetrics.cellGap}
                    selectedLoopClipIds={props.selectedRotoLoopClipIds ?? []}
                    railSetMemberLoopIds={props.railSetMemberLoopIds ?? []}
                    railSetMoveMemberLoopIds={railSetMoveMemberLoopIds}
                    railSetAnchorLoopId={props.railSetAnchorLoopId ?? null}
                    railSetSize={railSetSize}
                    linkedLoopClipIds={props.linkedRotoLoopClipIds ?? []}
                    linkedActionName={props.linkedRotoActionName ?? null}
                    onSelectLoopClip={props.onSelectRotoLoopClip}
                    onOpenLoopEdit={props.onOpenRotoLoopEdit}
                    prepareRotoGroupDrag={physicalActions?.prepareRotoGroupDrag}
                    commitRotoGroupDrag={physicalActions?.commitRotoGroupDrag}
                    getClampInput={getRotoGroupDragClampInput}
                    onRotoGroupDragRejected={(reason, detail) => props.onRotoGroupDragRejected?.(reason, detail ?? '')}
                    onPreviewChange={setRotoGroupDragPreview}
                    onRailSetDragPointerDown={railSetDragApiRef.current?.onPointerDown}
                    onRailSetDragClickSuppressed={railSetDragApiRef.current?.consumeClickSuppression}
                    suppressTooltip={crossTrackDrag.isCrossing.value}
                    registerClickSequenceCanceller={(canceller) => {
                      railClickSequenceCancellersRef.current.add(canceller);
                      return () => {
                        railClickSequenceCancellersRef.current.delete(canceller);
                      };
                    }}
                    onRailFocus={handleRailFocus}
                  />
                ) : null}
                <div
                  class="physics-paint-roto-cells"
                  role="row"
                  style={{
                    gridTemplateColumns: `repeat(${frameCells.length}, ${timelineMetrics.pitch}px)`,
                    '--timeline-cell-width': `${timelineMetrics.cellWidth}px`,
                  }}
                >
                  {frameCells.map(frame => {
                    const semanticCell = physicalCellByAppFrame.get(frame) ?? null;
                    const isGenerated = semanticCell?.kind === 'generated';
                    // Phase 43: lazy per-frame resolution for this visible cell
                    // (null when no loop context is supplied). Exhaustive mappers
                    // gate every virtual linked occurrence out of selection/drag
                    // (D-11/D-23) while preserving the existing cell-state fill
                    // (D-18). The local badge/aria predicate intentionally groups
                    // the four linked variants as presentation-only occurrences.
                    const frameResolution = visibleFrameResolutions?.get(frame) ?? null;
                    const spacingProxy = visibleSpacingProxies?.get(frame) ?? null;
                    const isSpacingProxySelected = spacingProxy !== null
                      && props.rotoSpacingSelection?.sourceCycleId === spacingProxy.sourceCycleId
                      && rotoSpacingSelectedSourceKeyIdSet.has(spacingProxy.sourceKeyId);
                    const isLoopBoundaryStart = loopBoundaryFrames.starts.has(frame);
                    const isLoopBoundaryEnd = loopBoundaryFrames.ends.has(frame);
                    const hasLinkedLoopBadge = frameResolution?.kind === 'linked'
                      || frameResolution?.kind === 'linked-generated'
                      || frameResolution?.kind === 'linked-gap'
                      || frameResolution?.kind === 'linked-unresolved';
                    const isLinkedRepeat = frameResolution?.kind === 'linked-unresolved'
                      || ((frameResolution?.kind === 'linked'
                        || frameResolution?.kind === 'linked-generated'
                        || frameResolution?.kind === 'linked-gap')
                        && frameResolution.repeatInstance > 0);
                    const isLinkedRepeatSourceKey = frameResolution?.kind === 'linked'
                      && frameResolution.repeatInstance > 0
                      && !isGenerated;
                    const linkedLoopClass = isLinkedRepeat
                      ? isLinkedRepeatSourceKey ? 'roto-linked-repeat roto-linked-repeat-source-key' : 'roto-linked-repeat'
                      : frameResolution?.kind === 'linked-generated' || (frameResolution?.kind === 'linked' && isGenerated)
                        ? 'roto-linked-source-generated'
                        : frameResolution?.kind === 'linked' ? 'roto-linked-source-key'
                          : frameResolution?.kind === 'linked-gap' ? 'roto-linked-source-gap'
                            : '';
                    const frameInteraction = frameResolution === null ? null : getRotoFrameKeyInteraction(frameResolution);
                    // Cached per-cell derivation (38.1-04, Option A): recomputed
                    // for at most the previous+new current cells on a pure frame
                    // change; the value is byte-identical to the pre-cache
                    // inline derivation.
                    const { vm, fill } = getRotoCellDerivation(frame);
                    const rawIsPhysicalRealKey = semanticCell?.kind === 'real';
                    const rawCellKeyId = rawIsPhysicalRealKey ? semanticCell.keyId : keyIdByAppFrame.get(frame) ?? null;
                    // v2.0.1 UAT: ghost source records are internal clip payload
                    // — they paint and behave as empty frames (no key fill, no
                    // drag, no selection, no "already has a key" tooltip).
                    const isGhostSourceKey = rawCellKeyId !== null && ghostSourceKeyIds.has(rawCellKeyId);
                    const isPhysicalRealKey = rawIsPhysicalRealKey && !isGhostSourceKey;
                    const lifecycleTarget = lifecycleTargetByAppFrame.get(frame)!;
                    const fillClass = getRotoAcceptedCellFillClass({
                      lifecycleTargetKind: lifecycleTarget.kind,
                      resolutionKind: frameResolution?.kind ?? 'empty',
                      isPhysicalRealKey,
                      fill,
                      viewModelFillClass: vm.fillClass,
                    });
                    const isOccupiedRealKey = isPhysicalRealKey;
                    const semanticKind = isGenerated ? 'generated' : isOccupiedRealKey ? 'real-key' : 'empty';
                    const generatedTitle = isGenerated ? getGeneratedRotoTitle(frame) : null;
                    const cellKeyId = isGhostSourceKey ? null : rawCellKeyId;
                    // 58: a Loop Clip source key keeps its Key Spacing proxy, but
                    // it is still a real key — it must stay draggable so the rail
                    // can be retimed by drag (interior spacing and band ends).
                    const dragEligible = isPhysicalRealKey && !rotoDragLocked && frameInteraction?.dragEligible !== false;
                    // Identity-based Drag preview (D-07/D-21/D-22/D-23/D-24).
                    const previewCell = rotoDragPreviewViewModel?.cellsByAppFrame.get(frame) ?? null;
                    const isDragSource = rotoDragPreview?.sourceAppFrame === frame && rotoDragPreview?.movedKeyId === cellKeyId;
                    const isDragMoved = previewCell?.role === 'moved';
                    const isDragShifted = previewCell?.role === 'shifted';
                    const isDragTarget = previewCell?.role === 'target';
                    const isDragGenerated = previewCell?.role === 'generated';
                    const isDragVacated = rotoDragVacatedAppFrames.has(frame);
                    const isDragCommitting = Boolean(rotoDragPreview?.pending && rotoDragPreviewViewModel);
                    const hasTargetFeedback = Boolean(rotoDragFeedback && (isDragMoved || isDragShifted || isDragTarget || isDragGenerated || isDragVacated || isDragSource));
                    const dragLabel = hasTargetFeedback
                      ? (previewCell?.ariaLabel ?? rotoDragFeedback ?? vm.ariaLabel)
                      : dragEligible ? `${vm.ariaLabel} Drag this real Roto key to an empty frame.` : generatedTitle ?? vm.ariaLabel;
                    const existingCellTooltipKind: RotoCellSemanticTooltipKind = isPhysicalRealKey
                      ? 'real-key'
                      : isGenerated
                        ? 'generated'
                        : vm.baseMeaning === 'cached'
                          ? 'cached'
                          : vm.baseMeaning === 'background-only'
                            ? 'background-only'
                            : 'empty';
                    // D-18: linked cells keep their existing cell-state fill,
                    // while tooltip/aria copy comes from the typed resolution and
                    // the one compact loopId → source-frame-count index above.
                    const cellTooltipKind: RotoCellSemanticTooltipKind = frameResolution === null
                      ? existingCellTooltipKind
                      : getRotoResolutionCellTooltipKind(frameResolution, existingCellTooltipKind);
                    const baseCellTooltipCopy = frameResolution === null
                      ? getRotoCellStateTooltipCopy(existingCellTooltipKind)
                      : getRotoResolutionCellTooltipCopy(frameResolution, existingCellTooltipKind, loopSourceFrameCountById);
                    // Real keys use primary-versus-complete selection treatment;
                    // non-real cells keep the cursor unless Select All owns selection.
                    const isCurrentFrame = vm.overlays.includes('current');
                    const isPrimarySelected = !isSpacingProxySelected
                      && cellKeyId !== null
                      && props.rotoPrimarySelectedKeyId === cellKeyId;
                    const isSecondarySelected = !isSpacingProxySelected
                      && cellKeyId !== null
                      && rotoSelectedKeyIdSet.has(cellKeyId)
                      && rotoSelectedKeyIdSet.size >= 2
                      && !isPrimarySelected;
                    // 47 close-out: the current-frame cell paints orange even
                    // when it is a real key — real keys previously painted ONLY
                    // via the primary-selection match, so a key at the playhead
                    // stayed dark when that match didn't land (the persistent
                    // "real keys never turn orange" bug). The selection match
                    // still applies for non-current selected keys.
                    // v2.0.1 UAT: the playhead frame ALWAYS carries the current
                    // treatment. Suppressing it behind a multi-selection made
                    // every click look like "the highlight comes and disappears"
                    // whenever a rail/spacing proxy owned ≥2 keys with no
                    // primary — the clicked cell was never the highlighted one.
                    const hasCurrentTreatment = isCurrentFrame || isPrimarySelected;
                    const cellBaseTooltipCopy = isSpacingProxySelected
                      ? projectPhysicsPaintGroupProductReason('spacing-source-selected')
                      : isSecondarySelected
                        ? getRotoCellSelectedTooltipCopy(cellTooltipKind)
                        : baseCellTooltipCopy;
                    const cellBaseAriaLabel = isSpacingProxySelected
                      ? `${baseCellTooltipCopy} · Frame ${frame}. ${projectPhysicsPaintGroupProductReason('spacing-source-selected')}`
                      : hasLinkedLoopBadge
                        ? `${baseCellTooltipCopy} · Frame ${frame}`
                        : isSecondarySelected
                          ? `${dragLabel} Selected.`
                          : dragLabel;
                    const cellPresentation = getRotoCellPresentationViewModel({
                      kind: hasLinkedLoopBadge ? 'linked' : isPhysicalRealKey ? 'real' : isGenerated ? 'generated' : 'empty',
                      keyId: cellKeyId,
                      orderedRealKeyIds: realKeyOrderById,
                      incomingInterpolationBreakKeyIds: incomingInterpolationBreakKeyIdSet,
                      baseCopy: cellBaseTooltipCopy,
                      ariaLabel: cellBaseAriaLabel,
                    });
                    const cellAriaLabel = cellPresentation.ariaLabel;
                    const cellTooltipCopy = cellPresentation.tooltipCopy;
                    // v2.0.1 (README §4): the v7 cell matrix. The owning rail
                    // comes from the shared cascade (selected > loop clip >
                    // key-rail segment > none); the cell state then classifies
                    // as key / interp / cycle / empty. Named railCellPresentation
                    // because cellPresentation above is the copy view model.
                    const railOwnership = resolveFrameRail({
                      selectedRailType: railDesign.selectedRailType,
                      selectedRailCoversFrame: railDesign.selectedRailFrames.has(frame),
                      loopRailType: railDesign.loopRailTypeByFrame.get(frame) ?? null,
                      loopRailCoversFrame: railDesign.loopRailTypeByFrame.has(frame),
                      keyRailCoversFrame: railDesign.keyRailCoveredFrames.has(frame),
                    });
                    const railType: TimelineRailType = railOwnership?.railType ?? 'standard';
                    // v2.0.1 UAT: three brightness tiers — the selected rail
                    // is the brightest, every other rail on the active track
                    // one step brighter than an inactive track's base.
                    const railSelected = railOwnership?.selected ?? false;
                    // v2.0.1 UAT: a deleted Rail phase is a lifecycle GAP —
                    // the key record survives as the clip's source, but the
                    // frame must read EMPTY exactly like the pre-v7 fill did.
                    const isLifecycleGap = lifecycleTarget.kind === 'group-gap'
                      || frameResolution?.kind === 'linked-gap';
                    const railCellPresentation = isLifecycleGap
                      ? { kind: 'empty' as const }
                      : resolveTimelineCellPresentation({
                          inRail: railOwnership !== null
                            || isPhysicalRealKey
                            || isGenerated,
                          repeatInstance: frameResolution !== null && 'repeatInstance' in frameResolution
                            ? frameResolution.repeatInstance
                            : 0,
                          isRealKey: isPhysicalRealKey,
                          isGenerated,
                          // v2.0.1 UAT: stale cached pixels left by a deleted
                          // key must read EMPTY, not interp — cached-only is
                          // not a rail state.
                          isCachedOnly: false,
                        });
                    // UI-SPEC G3: Group-drag gap-preview frames paint as ordinary
                    // roto-fill-empty cells, byte-identical to the 43.2 deleted-Group
                    // gap treatment (D-02). Class application only — no new DOM nodes.
                    const isRotoGroupDragGapPreview = rotoGroupDragGapPreviewAppFrames.has(frame);
                    const isRotoKeyRailDragGapPreview = rotoKeyRailDragGapPreviewAppFrames.has(frame);
                    // 43.5-05 Task 2 (T5): the push would-open gap previews as
                    // ordinary roto-fill-empty cells, byte-identical to the
                    // 43.2/43.3/43.4 gap treatment (D-12 preview obligation).
                    const isPushGapPreview = pushGapPreviewAppFrames.has(frame);
                    // 43.6-03 (UI-SPEC M3): the batch Move would-open gaps
                    // preview as ordinary roto-fill-empty cells, byte-identical
                    // to the 43.2-43.5 gap treatment (D-09).
                    const isRailSetGapPreview = railSetGapPreviewAppFrames.has(frame);
                    const effectiveFillClass = isRotoGroupDragGapPreview || isRotoKeyRailDragGapPreview || isPushGapPreview || isRailSetGapPreview || isGhostSourceKey
                      ? 'roto-fill-empty' : fillClass;
                    const cellClass = `physics-paint-roto-cell ${effectiveFillClass} ${hasLinkedLoopBadge ? `roto-linked-loop-badge ${linkedLoopClass}` : ''} ${cellPresentation.startsInterpolationSegment ? 'starts-interpolation-segment' : ''} ${isLoopBoundaryStart ? 'roto-loop-boundary-start' : ''} ${isLoopBoundaryEnd ? 'roto-loop-boundary-end' : ''} ${isOccupiedRealKey ? 'occupied' : ''} ${isPhysicalRealKey || isSavedFrame(props.savedRotoFrames, frame) ? 'saved' : ''} ${vm.overlays.includes('dirty') ? 'dirty' : ''} ${vm.overlays.includes('pending') ? 'pending' : ''} ${hasCurrentTreatment ? 'current' : ''} ${isSecondarySelected ? 'selected' : ''} ${isSpacingProxySelected ? 'roto-spacing-proxy-selected' : ''} ${dragEligible ? 'roto-drag-eligible' : ''} ${isDragSource ? 'roto-drag-source' : ''} ${isDragMoved ? 'roto-drag-moved' : ''} ${isDragShifted ? 'roto-drag-shifted' : ''} ${isDragTarget ? 'roto-drag-target' : ''} ${isDragGenerated ? 'roto-drag-generated' : ''} ${isDragVacated ? 'roto-drag-vacated' : ''} ${isDragTarget && previewCell?.targetBoundary === 'before' ? 'roto-drag-target-before' : ''} ${isDragTarget && previewCell?.targetBoundary === 'after' ? 'roto-drag-target-after' : ''} ${rotoDragPreview && !rotoDragPreview.candidateValid && rotoDragPreview.publication === null && (isDragMoved || isDragSource) ? 'roto-drag-target-invalid' : ''} ${rotoDragPreview?.groupDrag && rotoDragPreview.conflictingAppFrames?.includes(frame) ? 'roto-drag-target-blocked' : ''} ${rotoDragPreview?.groupDrag && !rotoDragPreview.candidateValid && isDragSource ? 'roto-drag-cannot-drop' : ''} ${isDragCommitting ? 'roto-drag-committing' : ''}`;
                    return (
                      <RotoTimelineCellButton
                        key={frame}
                        frame={frame}
                        vm={vm}
                        cellClass={cellClass}
                        semanticKind={semanticKind}
                        cellKeyId={cellKeyId}
                        dragEligible={dragEligible}
                        startsInterpolationSegment={cellPresentation.startsInterpolationSegment}
                        ariaLabel={cellAriaLabel}
                        ariaSelected={isSpacingProxySelected || isSecondarySelected}
                        tooltipCopy={cellTooltipCopy}
                        railCellKind={railCellPresentation.kind}
                        railCellCycle={railCellPresentation.cycle}
                        railType={railType}
                        railSelected={railSelected}
                        onCellPointerDown={handleRotoTimelineCellPointerDown}
                        onCellClick={handleRotoTimelineCellClick}
                      />
                    );
                  })}
                </div>
                {/* v2.0.1 UAT: the current-frame marker is its OWN white
                    overlay, not a per-cell class — selection bookkeeping can
                    never remove it, and it reads white on key, in-between and
                    empty frames alike. */}
                {props.currentFrame >= frameCells[0]!
                  && props.currentFrame <= frameCells[frameCells.length - 1]! ? (
                  <div
                    class="physics-paint-current-frame-outline"
                    // Phase 60 (ZOOM-05): the marker scales with the cell it rings —
                    // a fixed 16px covers a quarter cell at 4x and 3.5 frames at 0.25x.
                    style={{
                      left: `${(props.currentFrame - frameCells[0]!) * timelineMetrics.pitch}px`,
                      width: `${timelineMetrics.cellWidth}px`,
                    }}
                    aria-hidden="true"
                  />
                ) : null}
                {/* 43.5-05 design revision: armed anchor pre-highlight — the
                    selected Rail shows the prospective-set treatment as soon as
                    armed (the direction is chosen by the drag, so no pivot tick
                    until the drag locks it). On drag start the per-rail ghosts
                    take over. */}
                {pushArmedAnchorRail !== null && !pushDragGhost.active ? (
                  <div class="physics-paint-push-hover-layer" aria-hidden="true">
                    <span
                      class={`physics-paint-push-hover-rail${pushHoverRailKindClass(pushArmedAnchorRail)}`}
                      style={{
                        left: `${(pushArmedAnchorRail.intervalStart - frameCells[0]) * timelineMetrics.pitch}px`,
                        width: `${Math.max(timelineMetrics.pitch, (pushArmedAnchorRail.intervalEndExclusive - pushArmedAnchorRail.intervalStart) * timelineMetrics.pitch)}px`,
                      }}
                    />
                  </div>
                ) : null}
                {/* 43.5-05 Task 2 push ghost layer (T5): every moved-set rail
                    ghosts at 55% kind-color opacity at the clamped destination
                    (original interval + the hook's clamped signed delta — rigid
                    translation, never recomputed here); the clamped blocked edge
                    paints the 2x12px #FF6B6B bar on the set's outermost ghost
                    edge. Originals stay at 100% until exact parent
                    acknowledgement (Pitfall 9). */}
                {pushDragGhost.active ? (
                  <div class="physics-paint-push-ghost-layer" aria-hidden="true">
                    {pushSessionRef.current?.movedRails.map((rail) => {
                      const left = (rail.intervalStart + pushDragGhost.deltaFrames - frameCells[0]) * timelineMetrics.pitch;
                      const width = Math.max(timelineMetrics.pitch, (rail.intervalEndExclusive - rail.intervalStart) * timelineMetrics.pitch);
                      return (
                        <span
                          key={rail.id}
                          class={`physics-paint-push-ghost${pushGhostRailKindClass(rail)}`}
                          style={{ left: `${left}px`, width: `${width}px` }}
                        />
                      );
                    })}
                    {pushDragGhost.blockedEdge !== null && pushSessionRef.current !== null ? (
                      <span
                        class="physics-paint-push-blocked-edge"
                        style={{
                          left: `${(pushDragGhost.blockedEdge === 'left'
                            ? pushSessionRef.current.movedSetBounds.firstFrame
                            : pushSessionRef.current.movedSetBounds.lastEndExclusive) * timelineMetrics.pitch
                            + pushDragGhost.deltaFrames * timelineMetrics.pitch
                            - (pushDragGhost.blockedEdge === 'right' ? 2 : 0)
                            - frameCells[0] * timelineMetrics.pitch}px`,
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
                {/* 43.6-03 Task 2 batch Move ghost layer (UI-SPEC M3): every set
                    member ghosts at 55% kind-color opacity at the clamped
                    destination (original interval + the hook's clamped delta —
                    rigid translation, never recomputed here); the clamped
                    blocked edge paints the 2x12px #FF6B6B bar on the colliding
                    member's ghost blocked edge. Originals stay at 100% with
                    their orange selection lines for the whole drag. */}
                {railSetDragPreview !== null ? (
                  <div class="physics-paint-rail-set-ghost-layer" aria-hidden="true">
                    {railSetMoveGhostRails.map((rail) => (
                      <span
                        key={rail.id}
                        class={`physics-paint-rail-set-ghost${railSetGhostRailKindClass(rail)}`}
                        style={{
                          left: `${(rail.intervalStart + railSetDragPreview.delta - frameCells[0]) * timelineMetrics.pitch}px`,
                          width: `${Math.max(timelineMetrics.pitch, (rail.intervalEndExclusive - rail.intervalStart) * timelineMetrics.pitch)}px`,
                        }}
                      />
                    ))}
                    {railSetBlockedEdgeLeftPx !== null ? (
                      <span
                        class="physics-paint-rail-set-blocked-edge"
                        style={{ left: `${railSetBlockedEdgeLeftPx}px` }}
                      />
                    ) : null}
                  </div>
                ) : null}
                {/* 43.5-05 smoke revision: the anchor Rail's orange capsule always
                    renders ABOVE the hover pre-highlight (7) and the ghosts (8),
                    so the anchor reference stays fully visible while armed and
                    during the whole drag. Pre-highlight and ghosts complement it;
                    they never replace the anchor's selection visual. On commit
                    the anchor re-binds to its new position and stays selected. */}
                {pushArmedAnchorRail !== null ? (
                  <span
                    class="physics-paint-push-anchor-capsule"
                    aria-hidden="true"
                    style={{
                      left: `${(pushArmedAnchorRail.intervalStart - frameCells[0]) * timelineMetrics.pitch}px`,
                      width: `${Math.max(timelineMetrics.pitch, (pushArmedAnchorRail.intervalEndExclusive - pushArmedAnchorRail.intervalStart) * timelineMetrics.pitch)}px`,
                    }}
                  />
                ) : null}
              </div>
  );

  return (
    <section
      class={`physics-paint-workflow-strip${pushArmed ? ' physics-paint-push-armed' : ''}`}
      data-push-paint-tick={pushPaintTick.value}
      data-rail-set-paint-tick={railSetPaintTick.value}
      aria-label="Physics Paint workflow strip"
      style={{ height: `${stripHeightPx}px` }}
    >
      {/* 47-01 UAT round 3: the timeline's top-edge resize handle. Dragging up
          grows the strip (up to the full content height), down shrinks it
          (the rows-region + header-rows band scroll). */}
      <div
        class="physics-paint-strip-resize-handle"
        aria-hidden="true"
        onPointerDown={handleStripResizePointerDown}
        onPointerMove={handleStripResizePointerMove}
        onPointerUp={handleStripResizePointerEnd}
        onPointerCancel={handleStripResizePointerEnd}
      />
      <PhysicsPaintWorkflowStaticChrome
        currentFrame={currentFrameSignal}
        capsuleText={capsuleTextSignal}
        capsuleIsError={Boolean(props.statusIsError)}
        warmProgress={props.warmProgress}
        ready={props.ready !== false}
        playbackAvailable={Boolean(props.rotoCachedPlaybackAvailable)}
        playbackActive={Boolean(props.isRotoCachedPlaybackActive)}
        onRasterKey={props.onRasterKey}
        frameScriptOwner={props.frameScriptOwner}
        onRasterRail={props.onRasterRail}
        rasterRailTarget={props.rasterRailTarget}
        playbackTick={props.rotoCachedPlaybackTick}
        playbackLoop={Boolean(props.rotoCachedPlaybackLoop)}
        playbackFps={props.rotoCachedPlaybackFps ?? 0}
        projectFps={props.projectFps ?? 1}
        lastFrame={Math.max(0, frameCells.length - 1)}
        onGoToFrame={props.onNavigateToSyncedFrame}
        interpolationEnabled={interpolationEnabled}
        interpolationMode={interpolationMode}
        interpolationPending={Boolean(props.rotoInterpolationPending)}
        interpolationControlsDisabled={interpolationControlsDisabled}
        interpolationStatus={interpolationStatus}
        onTogglePlayback={props.onToggleRotoPlayback}
        onPlaybackLoopChange={props.onRotoPlaybackLoopChange}
        onPlaybackFpsChange={props.onRotoPlaybackFpsChange}
        audioPreviewEnabled={props.audioPreviewEnabled}
        onAudioPreviewToggle={props.onAudioPreviewToggle}
        soloArmed={soloArmed}
        soloArmedClass={soloArmedClass}
        soloToolDisabled={soloToolDisabled}
        soloToolDisabledReason={soloToolDisabledReason}
        pushArmed={pushArmed}
        pushArmedClass={pushArmedClass}
        pushToolDisabled={pushToolDisabled}
        pushToolDisabledReason={pushToolDisabledReason}
        onInterpolationModeChange={props.onRotoInterpolationModeChange}
        onGoToFirstFrame={props.onGoToFirstFrame}
        onGoToPreviousFrame={props.onGoToPreviousFrame}
        onGoToNextFrame={props.onGoToNextFrame}
        onGoToLastFrame={props.onGoToLastFrame}
        onClose={props.onClose}
        mutationLocked={Boolean(props.mutationLocked)}
        forceSpacingInput={forceSpacingInput}
        forceSpacingControlsPresent={Boolean(physicalActions)}
        canApplyForceSpacing={canApplyForceSpacingAction}
        forceSpacingActionDisabledReason={forceSpacingActionDisabledReason}
        forceSpacingScopeLine={railSetCopy}
        onForceSpacingInput={handleForceSpacingInput}
        onForceSpacingSubmit={handleForceSpacingSubmit}
        onApplyScript={props.onApplyScript}
        onDiscardScript={props.onDiscardScript}
        canApplyScriptAction={canApplyScriptAction}
        applyScriptActionDisabledReason={applyScriptActionDisabledReason}
        canClearScriptBuffer={canClearScriptBuffer}
        clearScriptBufferDisabledReason={clearScriptBufferDisabledReason}
        onSaveScript={props.onSaveScript}
        canSaveScript={canSaveScript}
        saveScriptDisabledReason={saveScriptDisabledReason}
        onOpenScriptPicker={props.onOpenScriptPicker}
        canLoadAndApplyScript={canLoadAndApplyScript}
        loadAndApplyScriptDisabledReason={loadAndApplyScriptDisabledReason}
        canCreateRailFromScript={canCreateRailFromScript}
        createRailFromScriptDisabledReason={createRailFromScriptDisabledReason}
        onCopyScript={props.onCopyScript}
        canCopyScriptAction={canCopyScriptAction}
        copyScriptActionDisabledReason={copyScriptActionDisabledReason}
        onStripResizePointerDown={handleStripResizePointerDown}
        onStripResizePointerMove={handleStripResizePointerMove}
        onStripResizePointerEnd={handleStripResizePointerEnd}
      />

      <div class="physics-paint-timeline" aria-label="Physics Paint timeline">
        <div class="physics-paint-timeline-body">
          {/* 47-01/47-02 pinned header column (UI-SPEC D-01/D-05, Task 1): the
              hook-free `physicsPaintTrackHeaderColumn` renders the fixed
              185px column OUTSIDE the horizontal scroller, listing every row's
              track name plus the locked 'Bg' row; its header-rows band shares the
              rows-region's vertical scroll position
              (syncHeaderScroll/syncRowsScroll). The strip owns the interactive
              state (rename draft, tools panel, vertical scrollbar geometry,
              delete preview, reorder drag) and flows it down as props.
              Invoked as a plain function (hook-free by contract) so the
              rendered DOM appears directly in the strip's output — a lowercase
              JSX tag would compile to an intrinsic element and render nothing. */}
          {physicsPaintTrackHeaderColumn({
            tracks: props.tracks ?? [],
            activeTrackId: props.activeTrackId ?? '',
            background: props.background ?? null,
            onSelectTrack: props.onSelectTrack ?? (() => {}),
            onToggleVisible: (trackId) => {
              const track = props.tracks?.find((candidate) => candidate.id === trackId);
              props.onToggleTrackVisible?.(trackId, !track?.visible);
            },
            layerId: props.layerId,
            onToggleBlend: props.onToggleBlend ?? (() => {}),
            onAddTrack: props.onAddTrack ?? (() => {}),
            onDuplicateTrack: props.onDuplicateTrack ?? (() => {}),
            onRequestDeleteTrack: handleRequestDeleteTrack,
            onGripPointerDown: handleGripPointerDown,
            reorderDragTrackId: reorderDrag?.trackId ?? null,
            reorderDragIndex: reorderDrag?.index ?? null,
            renamingTrackId: renamingTrackId,
            renameDraft: renameDraft,
            onStartRename: handleStartRename,
            onRenameDraftChange: handleRenameDraftChange,
            onCommitRename: handleCommitRename,
            onCancelRename: handleCancelRename,
            headerRowsRef: headerRowsRef,
            headerColumnRef: headerColumnRef,
            onHeaderScroll: syncHeaderScroll,
            verticalScrollbar: verticalScrollbar,
            onVerticalScrollbarPointerDown: handleVerticalScrollbarPointerDown,
            onImportBackground: props.onImportBackground,
            // 49-06 UAT: a selected Bg clip paints the Bg row header selected
            // (like a selected track) and blanks every normal track's active
            // highlight — the Bg row reads as THE current selection.
            backgroundSelected: (props.selectedBackgroundClipId ?? null) !== null,
            // v2.0.1 (README §2): the active header's 3px left accent follows
            // the selected (or rail-set) rail's bright palette line.
            selectedRailType: railDesign.selectedRailType,
            // 59-11 (MUI-04): the header consumes the ONE measured layout and
            // the same rail identity the rows use, so a block's lane spacers
            // and its body lanes share an offset and its chevron agrees with
            // the row's. 59-12 UAT fix: the selected drawing key supplies the
            // same identity, so the chevron stays live while a key is selected.
            selectedRail: motionRailIdentity,
            rowLayout: rowLayout.rows,
            // 261107-mkn: the channel header rows + the add-channel control
            // render in the pinned column, fed by the same motion bundle the
            // body consumes.
            motionHeader: activeMotionHeader,
          })}
          <div
            ref={timelineScrollRef}
            class="physics-paint-timeline-scroll"
            tabIndex={-1}
            onScroll={updateScrollbar}
            // Phase 60 (ZOOM-05): the ONE cell-width property for everything in the
            // scroller — the ruler's half-cell offsets inherit it from here.
            style={{ '--timeline-cell-width': `${timelineMetrics.cellWidth}px` }}
          >
            {/* 260827-s52 Task 1: the ruler is interactive — pointer-down seeks
                the playhead cursor-only (usePhysicsPaintRulerScrub). No
                role="slider": without a live aria-valuenow that would be an
                ARIA violation, and wiring valuenow would re-render the strip
                per frame; the nav pill already announces the current frame. */}
            <div
              ref={soundRulerElRef}
              class="physics-paint-ruler"
              style={{ width: `${rotoLaneWidthPx}px`, minWidth: `${rotoLaneWidthPx}px` }}
              title="Seek playhead"
              onPointerDown={(event) => {
                // A band press outside every clip deselects (the clip's own
                // press stops propagation, so it never reaches here).
                // Handler write — never a render-body write.
                soundSelection.value = null;
                rulerScrub.onPointerDown(event as unknown as PointerEvent);
              }}
            >
              {/* 52.5-01b Task 3 (D-06/D-07, STUDIO-UI-01) + 261008-ig1 Task 2:
                  ONE waveform stain per placed clip (D-01), rendered FIRST —
                  behind the tick spans, so the frame numbers stay on top
                  (#eceff2, filled, no outline; the ticks are pointer-events:none
                  and the layer below receives every press). The per-clip child
                  owns the geometry AND the narrow selection read; fail-closed
                  to null without peaks (loading / missing source). */}
              {documentAudios.map((clip) => (
                <PhysicsPaintSoundClipStain
                  key={clip.id}
                  clip={clip}
                  selectedSoundId={soundSelection}
                  els={ensureSoundClipEls(clip.id)}
                  onPointerDown={handleSoundStainPointerDown}
                  onDblClick={handleSoundStainDblClick}
                />
              ))}
              {/* 261008-ig1 Task 3 (D-03): the alt+drag duplicate ghost —
                  mounted only while a `'duplicate'` session runs (the body's
                  ONE narrow read above). Handlers move it DOM-imperatively;
                  it never reads selection and never takes pointer events, so
                  the original stays put and exactly one stain keeps
                  `is-selected`. */}
              {soundDuplicateClip !== null ? (
                <PhysicsPaintSoundDuplicateGhost
                  key="sound-duplicate-preview"
                  clip={soundDuplicateClip}
                  els={ensureSoundClipEls(SOUND_DUPLICATE_PREVIEW_ELS_KEY)}
                />
              ) : null}
              {rotoRulerTicks.map(frame => (
                <span key={frame} class="physics-paint-ruler-tick" style={{ flex: `0 0 ${rotoRulerTickWidthPx}px` }}>
                  <span class="physics-paint-ruler-label">
                    {timelineUnitMode === 'seconds'
                      ? formatRulerSecondsLabel(framesToSeconds(frame, props.projectFps ?? 1))
                      : frame}
                  </span>
                </span>
              ))}
              {/* 52.5 UAT round 3 + 261008-ig1 Task 2: the vertical end bars
                  are the in/out trim handles — ONE pair per placed clip (the
                  per-clip child; paired element closes so the source
                  contract's tag-depth matcher stays balanced). Neither bar
                  seeks — the press stops at the handle. */}
              {documentAudios.map((clip) => (
                <PhysicsPaintSoundClipEdges
                  key={`sound-edge-${clip.id}`}
                  clip={clip}
                  selectedSoundId={soundSelection}
                  els={ensureSoundClipEls(clip.id)}
                  onPointerDown={handleSoundTrimZonePointerDown}
                />
              ))}
            </div>

            {/* 47-01: the active track's rich lane lives INSIDE the shared
                rows-region stacked above one presentational row per non-active
                Paint track and the fixed Background row. When no multi-track
                bundle is supplied the region holds only the lane, keeping the
                pre-47 single-lane surface's DOM contract. */}
            {/* 47-01 UAT round 2: the rows-region carries the SAME full
                frame-capacity width as the ruler and the active lane, so the
                per-track frame cells extend past the viewport and scroll with
                the ruler instead of clipping at the window width. */}
            <div
              ref={rowsRegionRef}
              class="physics-paint-rows-region"
              data-rows={props.tracks ? 'multi' : 'single'}
              onScroll={handleRowsRegionScroll}
              onPointerDownCapture={(event) => crossTrackDrag.onPointerDown(event as unknown as PointerEvent)}
              style={{ width: `${rotoLaneWidthPx}px`, minWidth: `${rotoLaneWidthPx}px` }}
            >
              {props.tracks && props.activeTrackId && props.layerId ? (
                <>
                  {props.tracks.map((track) =>
                    track.id === props.activeTrackId
                      ? (
                        // 59-11 (MUI-03/MUI-04): the active track is rendered by
                        // the strip, not by a track row, so its expanded motion
                        // block is hosted HERE — inside the layout entry's
                        // height, so the following rows start where the header
                        // says they do.
                        <Fragment key={track.id}>
                          <div
                            class="physics-paint-active-lane-group"
                            data-lane-count={activeMotionLaneCount}
                            style={activeRowLayoutEntry !== null && activeRowLayoutEntry.laneCount > 0
                              ? {
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                height: `${activeRowLayoutEntry.height}px`,
                              }
                              : undefined}
                          >
                            {renderActiveLane()}
                            {activeMotionLaneCount > 0 && activeMotionRecord !== null ? (
                              <TimelineMotionBlock
                                record={activeMotionRecord}
                                view={activeMotionView}
                                railSelected={activeRailSetIdentity !== null}
                                laneCount={activeMotionLaneCount}
                                cursorFrame={activeMotionLocalCursorFrame}
                                framePitch={timelineMetrics.pitch}
                                frameGap={timelineMetrics.cellGap}
                                snapFrames={activeMotionSnapFrames}
                                disabledReasons={motionLaneDisabledReasons}
                                selectedMotionKey={selectedMotionKeyData === null ? null : selectedMotionKey}
                                motionKeyDragPorts={motionKeyDragPorts ?? undefined}
                                onSelectMotionKey={(frame, channelId) => {
                                  // MOTN-11: the two key scopes never coexist —
                                  // selecting a Motion key clears the drawing-key
                                  // selection, while the rail set stays (block open).
                                  props.onClearRotoKeySelection?.();
                                  props.onClearRotoSpacingSelection?.();
                                  physicalActions?.selectMotionKey?.({
                                    railId: activeMotionRecord.railId,
                                    channelId,
                                    frame,
                                  });
                                }}
                                onSelectMotionRail={() => {
                                  if (motionRailIdentity === null) return;
                                  if (motionRailIdentity.kind === 'loop') {
                                    props.onSelectRotoLoopClip?.(motionRailIdentity.loopId, 'plain');
                                    return;
                                  }
                                  const segment = keyRailSegments.find(
                                    (candidate) => candidate.firstKeyId === motionRailIdentity.firstKeyId,
                                  );
                                  if (segment !== undefined) {
                                    props.onSelectRotoKeyRail?.({
                                      firstKeyId: segment.firstKeyId,
                                      keyIds: segment.keyIds,
                                    });
                                  }
                                }}
                              />
                            ) : null}
                          </div>
                        </Fragment>
                      )
                      : (
                        <PhysicsPaintTrackRow
                          key={track.id}
                          trackId={track.id}
                          layerId={props.layerId!}
                          frameCells={frameCells}
                          framePitch={timelineMetrics.pitch}
                          frameGap={timelineMetrics.cellGap}
                          visible={track.visible}
                          // 261023-bji: this row is ALWAYS a non-target track —
                          // the Solo focus is the active track, rendered by
                          // renderActiveLane above. The arm value already
                          // subscribes this component (the isSoloArmed() read
                          // in the body), so passing it down adds no new
                          // signal or effect. The Background row below never
                          // receives it: a Paint solo leaves it participating.
                          soloDimmed={soloArmed}
                          // 47-05 Task 1 (TML-05, D-16): read-only cross-track
                          // drag feedback — the destination highlight + the
                          // live insertion preview. The gesture never mutates
                          // the row; these props are presentation only.
                          crossDestination={crossTrackDrag.destinationTrackId.value === track.id && crossTrackDrag.isCrossing.value}
                          crossInsertionFrame={crossTrackDrag.destinationTrackId.value === track.id
                            && (crossTrackDrag.isCrossing.value || crossTrackDrag.isSliding.value)
                            ? crossTrackDrag.insertionFrame.value
                            : null}
                          onSelectTrack={props.onSelectTrack}
                          onNavigateToFrame={props.onNavigateToSyncedFrame}
                          onSelectTrackFrame={props.onSelectTrackFrame}
                          onSelectTrackRail={props.onSelectTrackRail}
                          consumeCrossTrackClickSuppression={crossTrackDrag.consumeClickSuppression}
                        />
                      ),
                  )}
                  {props.background ? (
                    <PhysicsPaintTrackRow
                      key={props.background.id}
                      trackId={props.background.id}
                      layerId={props.layerId!}
                      frameCells={frameCells}
                      framePitch={timelineMetrics.pitch}
                      frameGap={timelineMetrics.cellGap}
                      kind="background"
                      background={props.background}
                      backgroundResolutionContext={backgroundResolutionContext}
                      backgroundClipDrag={backgroundClipDrag}
                      backgroundClipResize={backgroundClipResize}
                      backgroundClipDragGhost={backgroundClipDrag.ghost}
                      backgroundClipDragPreview={backgroundClipDrag.preview}
                      onSelectBackgroundClip={props.onSelectBackgroundClip}
                      onSelectBackgroundFrame={props.onSelectBackgroundFrame}
                      selectedBackgroundClipId={props.selectedBackgroundClipId}
                      backgroundPlacementFrame={props.backgroundPlacementFrame}
                    />
                  ) : null}
                </>
              ) : renderActiveLane()}
            </div>
            {/* 260827-s52 Task 2: the playhead bar + its soft trail are the
                LAST children; pointer-events: none keeps every cell/rail/
                capsule/ruler gesture untouched. */}
            <PhysicsPaintPlayheadBar
              currentFrame={currentFrameSignal}
              scrubFrame={props.rotoScrubFrame}
              playbackActive={props.isPlaying}
              playbackTick={props.rotoCachedPlaybackTick}
              frameCount={frameCells.length}
              onHandlePointerDown={(event) => rulerScrub.onPointerDown(event)}
            />
          </div>
        </div>
        {/* 59-12 Task 4: the merge-drop confirmation row sits at the top of the
            action-bar region and renders only while a notice exists. */}
        <RailMotionMergeNoticeRow />
        <div
          class="physics-paint-roto-action-row"
          onClickCapture={() => {
            // D-06/D-20: ANY toolbar action disarms an armed Push tool. The
            // Push toggle moved to the Tools popover (261105-cgl), so no row
            // action owns the arm/disarm toggle any more.
            disarmPushTool();
          }}
        >
              <div class="physics-paint-roto-key-identity" role="group" aria-label={`Roto layer ${props.workflowLabel ?? 'PPaint'} key ${props.currentFrame}`}>
                <span class="physics-paint-roto-key-layer">{props.workflowLabel ?? 'PPaint'}</span>
                <span class="physics-paint-roto-key-context" aria-hidden="true">Key {props.currentFrame}</span>
              </div>
              <div class="physics-paint-roto-key-utilities" role="group" aria-label={`Roto key tools for frame ${props.currentFrame}`}>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={addKeyTooltip.onPointerEnter} onPointerLeave={addKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label="Add key"
                    aria-disabled={!canAddRotoKey ? 'true' : undefined}
                    aria-describedby={!canAddRotoKey && addRotoKeyDisabledReason ? 'roto-key-action-reason-add' : undefined}
                    onFocus={addKeyTooltip.onFocus}
                    onBlur={addKeyTooltip.onBlur}
                    onClick={() => {
                      addKeyTooltip.hide();
                      if (!canAddRotoKey) return;
                      props.onAddRotoKey?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canAddRotoKey) event.preventDefault();
                    }}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Key</span>
                  </button>
                  {!canAddRotoKey && addRotoKeyDisabledReason ? (
                    <span id="roto-key-action-reason-add" class="physics-paint-sr-only">{addRotoKeyDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={addKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy('Add key', addRotoKeyDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                {/* 261022-cfn follow-up: single-purpose + Rail — creates a blank
                    key that deliberately starts a NEW rail. No dropdown: the
                    Motion/Static/Reveal rail kinds live in the sidebar Scripts
                    tab's Create Rail dialog. */}
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={railCreateTooltip.onPointerEnter} onPointerLeave={railCreateTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label="Create rail"
                    aria-disabled={!canCreateRail ? 'true' : undefined}
                    aria-describedby={!canCreateRail && railCreateDisabledReason ? 'roto-key-action-reason-rail-create' : undefined}
                    onFocus={railCreateTooltip.onFocus}
                    onBlur={railCreateTooltip.onBlur}
                    onClick={() => {
                      railCreateTooltip.hide();
                      if (!canCreateRail) return;
                      props.onCreateRotoKeyRail?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canCreateRail) event.preventDefault();
                    }}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Rail</span>
                  </button>
                  {!canCreateRail && railCreateDisabledReason ? (
                    <span id="roto-key-action-reason-rail-create" class="physics-paint-sr-only">{railCreateDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={railCreateTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy('Create rail — start a new rail with a blank key on this frame', railCreateDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={insertKeyTooltip.onPointerEnter} onPointerLeave={insertKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label={insertRotoKeyDescription}
                    aria-disabled={!canInsertRotoKey ? 'true' : undefined}
                    aria-describedby={!canInsertRotoKey && insertRotoKeyDisabledReason ? 'roto-key-action-reason-insert' : undefined}
                    onFocus={insertKeyTooltip.onFocus}
                    onBlur={insertKeyTooltip.onBlur}
                    onClick={() => {
                      insertKeyTooltip.hide();
                      if (!canInsertRotoKey) return;
                      props.onInsertRotoFrame?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canInsertRotoKey) event.preventDefault();
                    }}
                  >
                    <BetweenVerticalStart size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Insert</span>
                  </button>
                  {!canInsertRotoKey && insertRotoKeyDisabledReason ? (
                    <span id="roto-key-action-reason-insert" class="physics-paint-sr-only">{insertRotoKeyDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={insertKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(insertRotoKeyDescription, insertRotoKeyDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={deleteKeyTooltip.onPointerEnter} onPointerLeave={deleteKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button destructive"
                    aria-label={deleteRotoScopeLabel}
                    aria-disabled={!canDeleteRotoKey ? 'true' : undefined}
                    aria-describedby={!canDeleteRotoKey && deleteRotoKeyDisabledReason ? 'roto-key-action-reason-delete' : undefined}
                    onFocus={deleteKeyTooltip.onFocus}
                    onBlur={deleteKeyTooltip.onBlur}
                    onClick={() => {
                      deleteKeyTooltip.hide();
                      if (!canDeleteRotoKey) return;
                      props.onDeleteRotoFrame?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canDeleteRotoKey) event.preventDefault();
                    }}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                  {!canDeleteRotoKey && deleteRotoKeyDisabledReason ? (
                    <span id="roto-key-action-reason-delete" class="physics-paint-sr-only">{deleteRotoKeyDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={deleteKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(deleteRotoScopeLabel, deleteRotoKeyDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                {/* Quick 261124-gfy: Duplicate / Copy / Paste / Cut are ONE
                    tonal clipboard sub-section; the Raster|Script segmented
                    toggle at its end re-points all four (and the Cmd
                    shortcuts through the same Studio wrappers). */}
                <span class="physics-paint-roto-key-clipboard-group" role="group" aria-label="Copy and paste actions">
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={duplicateKeyTooltip.onPointerEnter} onPointerLeave={duplicateKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label={clipboardActionLabel('Duplicate')}
                    aria-disabled={!canDuplicateRotoKey ? 'true' : undefined}
                    aria-describedby={!canDuplicateRotoKey && duplicateRotoKeyDisabledReason ? 'roto-key-action-reason-duplicate' : undefined}
                    onFocus={duplicateKeyTooltip.onFocus}
                    onBlur={duplicateKeyTooltip.onBlur}
                    onClick={() => {
                      duplicateKeyTooltip.hide();
                      if (!canDuplicateRotoKey) return;
                      props.onDuplicateRotoKey?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canDuplicateRotoKey) event.preventDefault();
                    }}
                  >
                    <CopyPlus size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Duplicate</span>
                  </button>
                  {!canDuplicateRotoKey && duplicateRotoKeyDisabledReason ? (
                    <span id="roto-key-action-reason-duplicate" class="physics-paint-sr-only">{duplicateRotoKeyDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={duplicateKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(clipboardActionLabel('Duplicate'), duplicateRotoKeyDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={copyKeyTooltip.onPointerEnter} onPointerLeave={copyKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label={clipboardActionLabel('Copy')}
                    aria-disabled={!canCopyRotoAction ? 'true' : undefined}
                    aria-describedby={!canCopyRotoAction && copyRotoActionDisabledReason ? 'roto-key-action-reason-copy' : undefined}
                    onFocus={copyKeyTooltip.onFocus}
                    onBlur={copyKeyTooltip.onBlur}
                    onClick={() => {
                      copyKeyTooltip.hide();
                      if (!canCopyRotoAction) return;
                      props.onCopyRotoFrame?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canCopyRotoAction) event.preventDefault();
                    }}
                  >
                    <ClipboardCopy size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Copy</span>
                  </button>
                  {!canCopyRotoAction && copyRotoActionDisabledReason ? (
                    <span id="roto-key-action-reason-copy" class="physics-paint-sr-only">{copyRotoActionDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={copyKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(clipboardActionLabel('Copy'), copyRotoActionDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={pasteKeyTooltip.onPointerEnter} onPointerLeave={pasteKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label={clipboardActionLabel('Paste')}
                    aria-disabled={!canPasteRotoAction ? 'true' : undefined}
                    aria-describedby={!canPasteRotoAction && pasteRotoActionDisabledReason ? 'roto-key-action-reason-paste' : undefined}
                    onFocus={pasteKeyTooltip.onFocus}
                    onBlur={pasteKeyTooltip.onBlur}
                    onClick={() => {
                      pasteKeyTooltip.hide();
                      if (!canPasteRotoAction) return;
                      props.onPasteRotoFrame?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canPasteRotoAction) event.preventDefault();
                    }}
                  >
                    <ClipboardPaste size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Paste</span>
                  </button>
                  {!canPasteRotoAction && pasteRotoActionDisabledReason ? (
                    <span id="roto-key-action-reason-paste" class="physics-paint-sr-only">{pasteRotoActionDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={pasteKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(clipboardActionLabel('Paste'), pasteRotoActionDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={cutKeyTooltip.onPointerEnter} onPointerLeave={cutKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label={clipboardActionLabel('Cut')}
                    aria-disabled={!canCutRotoAction ? 'true' : undefined}
                    aria-describedby={!canCutRotoAction && cutRotoActionDisabledReason ? 'roto-key-action-reason-cut' : undefined}
                    onFocus={cutKeyTooltip.onFocus}
                    onBlur={cutKeyTooltip.onBlur}
                    onClick={() => {
                      cutKeyTooltip.hide();
                      if (!canCutRotoAction) return;
                      props.onCutRotoFrame?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canCutRotoAction) event.preventDefault();
                    }}
                  >
                    <Scissors size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Cut</span>
                  </button>
                  {!canCutRotoAction && cutRotoActionDisabledReason ? (
                    <span id="roto-key-action-reason-cut" class="physics-paint-sr-only">{cutRotoActionDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={cutKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(clipboardActionLabel('Cut'), cutRotoActionDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                {/* Quick 261124-gfy: the two-state Raster|Script segmented
                    toggle closes the clipboard sub-section. Never a dropdown:
                    both options are buttons carrying aria-pressed. */}
                <span class="physics-paint-roto-key-clipboard-mode" role="group" aria-label="Copy and paste kind">
                  <button
                    type="button"
                    class="physics-paint-roto-key-clipboard-mode-option"
                    aria-pressed={isScriptClipboardMode ? 'false' : 'true'}
                    onPointerEnter={rasterClipboardModeTooltip.onPointerEnter}
                    onPointerLeave={rasterClipboardModeTooltip.onPointerLeave}
                    onFocus={rasterClipboardModeTooltip.onFocus}
                    onBlur={rasterClipboardModeTooltip.onBlur}
                    onClick={() => {
                      rasterClipboardModeTooltip.hide();
                      props.onRotoClipboardModeChange?.('raster');
                    }}
                  >Raster</button>
                  <button
                    type="button"
                    class="physics-paint-roto-key-clipboard-mode-option"
                    aria-pressed={isScriptClipboardMode ? 'true' : 'false'}
                    onPointerEnter={scriptClipboardModeTooltip.onPointerEnter}
                    onPointerLeave={scriptClipboardModeTooltip.onPointerLeave}
                    onFocus={scriptClipboardModeTooltip.onFocus}
                    onBlur={scriptClipboardModeTooltip.onBlur}
                    onClick={() => {
                      scriptClipboardModeTooltip.hide();
                      props.onRotoClipboardModeChange?.('script');
                    }}
                  >Script</button>
                  <PhysicsPaintStyledTooltip visible={rasterClipboardModeTooltip.visible} region="bottom">
                    Raster — Duplicate, Copy, Paste and Cut move painted keys.
                  </PhysicsPaintStyledTooltip>
                  <PhysicsPaintStyledTooltip visible={scriptClipboardModeTooltip.visible} region="bottom">
                    Script — they move the key's watercolor script instead of its pixels.
                  </PhysicsPaintStyledTooltip>
                </span>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={scissorKeyTooltip.onPointerEnter} onPointerLeave={scissorKeyTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label="Split Key Rail"
                    aria-disabled={!canScissorRotoKey ? 'true' : undefined}
                    aria-describedby={!canScissorRotoKey && scissorRotoKeyDisabledReason ? 'roto-key-action-reason-scissor' : undefined}
                    onFocus={scissorKeyTooltip.onFocus}
                    onBlur={scissorKeyTooltip.onBlur}
                    onClick={() => {
                      scissorKeyTooltip.hide();
                      if (!canScissorRotoKey) return;
                      props.onScissorKeyRail?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canScissorRotoKey) event.preventDefault();
                    }}
                  >
                    <SquareSplitHorizontal size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">Scissor</span>
                  </button>
                  {!canScissorRotoKey && scissorRotoKeyDisabledReason ? (
                    <span id="roto-key-action-reason-scissor" class="physics-paint-sr-only">{scissorRotoKeyDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={scissorKeyTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy(physicalActions?.scissorTooltipDescription.value ?? 'Split the Key Rail before this key.', scissorRotoKeyDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
                <span class="physics-paint-roto-key-icon-action" onPointerEnter={selectAllTooltip.onPointerEnter} onPointerLeave={selectAllTooltip.onPointerLeave}>
                  <button
                    type="button"
                    class="physics-paint-roto-key-icon-button"
                    aria-label="Select all keys"
                    aria-disabled={!canSelectAllRotoKeys ? 'true' : undefined}
                    aria-describedby={!canSelectAllRotoKeys && selectAllDisabledReason ? 'roto-key-action-reason-select-all' : undefined}
                    onFocus={selectAllTooltip.onFocus}
                    onBlur={selectAllTooltip.onBlur}
                    onClick={() => {
                      selectAllTooltip.hide();
                      if (!canSelectAllRotoKeys) return;
                      // MOTN-11: a drawing-key selection ends the motion-key scope.
                      physicalActions?.selectMotionKey?.(null);
                      props.onSelectAllRotoKeys?.();
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !canSelectAllRotoKeys) event.preventDefault();
                    }}
                  >
                    <ListChecks size={18} aria-hidden="true" />
                    <span class="physics-paint-roto-key-icon-label">All</span>
                  </button>
                  {!canSelectAllRotoKeys && selectAllDisabledReason ? (
                    <span id="roto-key-action-reason-select-all" class="physics-paint-sr-only">{selectAllDisabledReason}</span>
                  ) : null}
                  <PhysicsPaintStyledTooltip visible={selectAllTooltip.visible} region="bottom">
                    {buildGuardedActionTooltipCopy('Select all keys', selectAllDisabledReason)}
                  </PhysicsPaintStyledTooltip>
                </span>
              </div>
              {/* 261107 (user decision): Animate is the channel menu,
                  end-justified on the bottom action row. It stays mounted and
                  greys out until a rail is selected (a rail, a drawing key
                  inside one, or an open motion block). Picking a channel makes
                  the rail animatable on it — there is no default Position
                  channel and no separate animate step. A present channel
                  toggles off. */}
              <span class="physics-paint-roto-key-icon-action physics-paint-roto-animate-action">
                <button
                  type="button"
                  class="physics-paint-roto-key-icon-button"
                  aria-label="Animate — motion channels"
                  aria-haspopup="menu"
                  aria-expanded={activeMotionChannelMenuOpen ? 'true' : 'false'}
                  aria-disabled={canAnimateRail ? undefined : 'true'}
                  onClick={(event) => {
                    if (!canAnimateRail || activeMotionMenuKey === null) return;
                    const rect = event?.currentTarget?.getBoundingClientRect?.();
                    toggleRailMotionChannelMenu(
                      activeMotionMenuKey,
                      rect === undefined ? { x: 0, y: 0 } : { x: rect.left, y: rect.bottom },
                    );
                  }}
                >
                  <Play size={18} aria-hidden="true" />
                  <span class="physics-paint-roto-key-icon-label">Animate</span>
                </button>
              </span>
              {activeMotionChannelMenuOpen ? (
                <TimelineMotionChannelMenuOverlay
                  anchor={railMotionChannelMenuAnchor.value}
                  channels={activeMotionRecord?.channels ?? []}
                  onToggleChannel={(channelId, present) => {
                    if (present) {
                      void physicalActions?.removeMotionChannel?.(channelId);
                      return;
                    }
                    // Adding a channel is what opens the editing context:
                    // expand a collapsed block so the new lane and its canvas
                    // box are visible immediately. The id argument only gates
                    // the "has motion" branch; the add we just started is
                    // what gives this rail its motion.
                    if (motionRailIdentity !== null
                      && railMotionExpandedSelection.peek() === null
                      && activeSelectedRailView !== null) {
                      toggleRailMotionExpansion(
                        motionRailIdentity,
                        activeSelectedRailView.railId ?? activeSelectedRailView.anchorKeyId,
                      );
                    }
                    void physicalActions?.addMotionChannel?.(channelId);
                  }}
                  onClose={() => dismissRailMotionChannelMenu()}
                />
              ) : null}
            </div>
        <div class="physics-paint-timeline-scrollbar" onPointerDown={(event) => handleTimelineScrollbarPointerDown(event as unknown as PointerEvent)}>
          {scrollbar.visible ? (
            <span
              class="physics-paint-timeline-scrollbar-thumb"
              style={{ left: `${scrollbar.left}px`, width: `${scrollbar.width}px` }}
            />
          ) : null}
        </div>
      </div>

      {/* 43.5-05 design revision: blocked-direction guard tooltip — while a
          drag is live in a blocked direction (frame-0/capacity flush or
          straddle) the mapped reason shows verbatim (one copy owner —
          mapRotoPushProductReason). Anchored to the pointer position
          (43.5-05 Defect 2) via a zero-size viewport-fixed span, never to an
          unrelated panel element. Portaled to document.body so the timeline
          scroller cannot clip it. */}
      <span
        ref={pushBlockedAnchorRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: `${pushBlockedPointer.value?.x ?? 0}px`,
          top: `${pushBlockedPointer.value?.y ?? 0}px`,
          width: 0,
          height: 0,
        }}
      />
      <PhysicsPaintStyledTooltip visible={pushDragBlocked.value !== null} region="bottom" anchorRef={pushBlockedAnchorRef} topmost>
        {pushHoverGuardCopy}
      </PhysicsPaintStyledTooltip>

      {/* 47-02 Task 2: the acknowledge-and-delete dialog — mounted only while a
          requestDeleteTrack preview is open; the Confirm is the ONLY delete
          commit entry in the strip surface (D-17, Phase 46 D-14). */}
      {deletePreview ? (
        <PhysicsPaintDeleteTrackDialog
          layerId={props.layerId!}
          trackName={props.tracks?.find((track) => track.id === deletePreview.trackId)?.name ?? 'this track'}
          preview={deletePreview}
          onCancel={handleCancelDeleteTrack}
          onStatus={handleDeleteTrackStatus}
        />
      ) : null}
   </section>
  );
}
